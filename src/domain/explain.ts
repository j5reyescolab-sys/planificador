import { kindOf, isFocus } from './kinds';
import { blockSpan, formatHours, fromISO, toMin, weekdayOf, WEEKDAYS } from './time';
import type { Category, Goal, PlanBlock, UserProfile } from './types';

export interface Tip {
  text: string;
  /** Cambio propuesto para el objetivo (mismas horas semanales, otro formato). */
  apply?: { minutesPerSession: number; sessionsPerWeek: number };
}
export interface Insight { goalId?: string; title: string; why: string[]; tip?: Tip }

const band = (min: number) => (min < 12 * 60 ? 'por la mañana' : min < 19 * 60 ? 'por la tarde'
  : 'por la noche');
const dayName = (d: string) => WEEKDAYS[weekdayOf(fromISO(d))];

function tipFor(g: Goal, focus: boolean): Tip | undefined {
  const total = g.minutesPerSession * g.sessionsPerWeek;
  if (focus && g.minutesPerSession < 45 && g.sessionsPerWeek >= 3) {
    const n = total >= 120 ? Math.max(2, Math.round(total / 90)) : 1;
    return { text: `Sesiones de ${g.minutesPerSession} min son cortas para concentrarte a fondo `
      + `(cuesta arrancar). Con las mismas horas: ${n} de ${Math.round(total / n)} min.`,
    apply: { minutesPerSession: Math.round(total / n), sessionsPerWeek: n } };
  }
  if (focus && g.minutesPerSession > 240 && total / 180 <= 7) {
    const n = Math.ceil(total / 180);
    return { text: `Más de 4 h seguidas cansan y rinden menos. Con las mismas horas: ${n} `
      + `sesiones de ${Math.round(total / n)} min.`,
    apply: { minutesPerSession: Math.round(total / n), sessionsPerWeek: n } };
  }
  if (focus && g.sessionsPerWeek === 1 && total >= 120) {
    return { text: 'Con una sola sesión, si ese día falla pierdes toda la semana de esto. '
      + `Con las mismas horas: 2 sesiones de ${Math.round(total / 2)} min.`,
    apply: { minutesPerSession: Math.round(total / 2), sessionsPerWeek: 2 } };
  }
  return undefined;
}

/** Por qué el plan queda así: razones y consejos calculados con los bloques reales de la semana. */
export function explainPlan(
  goals: Goal[], cats: Category[], profile: UserProfile, blocks: PlanBlock[],
): Insight[] {
  const out: Insight[] = [];
  for (const g of goals.filter((x) => x.active)) {
    const mine = blocks.filter((b) => b.source === 'goal' && b.refId === g.id);
    if (!mine.length) continue;
    const focus = isFocus(kindOf(g.categoryId, cats));
    const kind = kindOf(g.categoryId, cats);
    const days = [...new Set(mine.map((b) => b.date))].sort();
    const mins = mine.reduce((a, b) => a + blockSpan(b), 0);
    const why: string[] = [`${days.length} ${days.length > 1 ? 'días' : 'día'} `
      + `(${days.map(dayName).join(', ')}) · ${formatHours(mins)} en total.`];
    if (focus) {
      why.push(`Exige concentración: la coloco en bloques de máx. `
        + `${profile.blockStyle === 'long' ? 90 : 45} min, con pausa, y evito sobrecargar un día.`);
      if (days.length > 1) {
        why.push('Repartida en varios días: estudiar espaciado se retiene mejor y, si un día '
          + 'falla, no pierdes toda la semana.');
      }
    } else if (kind === 'sport') {
      why.push('El deporte va mejor a horas estables y con descanso entre sesiones.');
    } else if (kind === 'leisure' || kind === 'rest' || kind === 'social') {
      why.push('Lo pongo tras lo exigente: recuperarte también te hace más eficiente.');
    }
    const avg = mine.reduce((a, b) => a + toMin(b.start), 0) / mine.length;
    if (g.preferredWindow !== 'any') {
      why.push(`Respeta tu franja preferida (${band(avg)}).`);
    } else if (focus && profile.chronotype !== 'neutral') {
      const peak = profile.chronotype === 'morning' ? 'mañana' : 'tarde-noche';
      why.push(`Eres de ${peak}: intento poner lo difícil en tu mejor momento.`);
    }
    if (g.protected) why.push('No se mueve al replanificar (lo marcaste como «no mover»).');
    out.push({ goalId: g.id, title: g.title, why, tip: tipFor(g, focus) });
  }
  // Mezclar muchos temas de concentración en un día cuesta cambios de contexto.
  const byDay = new Map<string, Set<string>>();
  for (const b of blocks.filter((x) => x.source === 'goal')) {
    const g = goals.find((x) => x.id === b.refId);
    if (!g || !isFocus(kindOf(g.categoryId, cats))) continue;
    byDay.set(b.date, (byDay.get(b.date) ?? new Set()).add(g.id));
  }
  const mixed = [...byDay].filter(([, s]) => s.size >= 3).map(([d]) => dayName(d));
  if (mixed.length) {
    out.push({ title: 'Días con muchos temas', why: [],
      tip: { text: `${mixed.join(', ')}: 3 o más temas de concentración el mismo día. Cada `
        + 'cambio de tema cuesta unos minutos de arranque; lo ideal son 1–2 por día.' } });
  }
  return out;
}
