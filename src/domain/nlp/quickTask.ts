import { addDaysISO } from '../time';
import type { CategoryKind, Priority, Recurrence } from '../types';
import { takeDate } from './dates';
import { Cutter, fold } from './fold';

export interface QuickTask {
  title: string;
  durationMin: number;
  deadline?: string;
  priority: Priority;
  kind: CategoryKind;
  recurrence?: Recurrence;
  /** Qué se ha detectado en la frase (para mostrarlo y dejar que el usuario lo corrija). */
  found: { duration: boolean; deadline: boolean; priority: boolean; category: boolean;
    recurrence: boolean };
}

const DAY_NAMES = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
const WORDS: Record<string, number> = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5,
  seis: 6, siete: 7, ocho: 8 };

const KEYWORDS: Array<[CategoryKind, RegExp]> = [
  ['sport', /\b(entren\w*|gimnasio|gym|correr|running|deporte|nadar|yoga|bici\w*)\b/],
  ['health', /\b(medic\w*|dentista|meditar|meditacion|fisio\w*|revision)\b/],
  ['home', /\b(compr\w+|limpi\w+|cocin\w+|lavar|lavadora|recoger|casa|ordenar|plancha\w*)\b/],
  ['study', /\b(estudi\w+|examen|clase|apuntes|deberes)\b/],
  ['learning', /\b(leer|lectura|curso|aprender|libro|podcast)\b/],
  ['social', /\b(quedar|amigos?|familia|cumple\w*|fiesta|cena con|comida con)\b/],
  ['leisure', /\b(pelicula|serie|juego\w*|jugar|ocio|descansar)\b/],
  ['project', /\b(proyecto|video\w*|editar|edicion|contenido|canal|guion|miniatura)\b/],
  ['work', /\b(trabajo|cliente\w*|reunion|factura\w*|informe|email|correo|presupuesto|llamar)\b/],
];

function takeDuration(c: Cutter): number | null {
  let m = c.take(/\bmedia hora\b/);
  if (m) return 30;
  if ((m = c.take(/\bhora y media\b/))) return 90;
  if ((m = c.take(/\b(\d+)\s*h\s*(\d{1,2})\b(?!\s*:)/))) return +m[1] * 60 + +m[2];
  if ((m = c.take(/\b(\d+(?:[.,]\d+)?)\s*(?:h|hs|horas?)\b(?:\s*y\s*(\d+)\s*(?:min\w*))?/))) {
    return Math.round(parseFloat(m[1].replace(',', '.')) * 60) + (m[2] ? +m[2] : 0);
  }
  if ((m = c.take(/\b(un|una|dos|tres|cuatro|cinco|seis|siete|ocho)\s+horas?\b/))) {
    return WORDS[m[1]] * 60;
  }
  if ((m = c.take(/\b(\d+)\s*(?:min|mins|minutos?)\b/))) return +m[1];
  return null;
}

function takeRecurrence(c: Cutter): Recurrence | null {
  let m = c.take(/\b(?:todos los dias|cada dia|a diario|diariamente)\b/);
  if (m) return { freq: 'daily', interval: 1 };
  if ((m = c.take(/\bcada (\d+) dias\b/))) return { freq: 'daily', interval: +m[1] };
  const days = DAY_NAMES.join('|');
  if ((m = c.take(new RegExp(`\\b(?:cada|todos los) (${days})\\b`)))) {
    return { freq: 'weekly', interval: 1, byWeekday: [DAY_NAMES.indexOf(m[1])] };
  }
  if ((m = c.take(/\b(?:todas las semanas|cada semana|semanalmente)\b/))) {
    return { freq: 'weekly', interval: 1 };
  }
  if ((m = c.take(/\b(?:todos los meses|cada mes|mensualmente)\b/))) {
    return { freq: 'monthly', interval: 1 };
  }
  return null;
}

function takePriority(c: Cutter): Priority | null {
  const urgent = !!c.take(/\burgente\b/);
  const important = !!c.take(/\bimportante\b/);
  if (urgent && important) return 1;
  if (important) return 2;
  if (urgent) return 3;
  if (c.take(/\b(?:cuando pueda|sin prisa|algun dia|si hay tiempo)\b/)) return 4;
  return null;
}

const FILLER = new RegExp('^[\\s,.;:-]*(?:(?:tengo que|tengo|hay que|debo|recuerdame|necesito|'
  + 'quiero|'
  + 'apuntar|anadir)\\s+)+');

/** Título limpio: sin muletillas iniciales ni conectores sueltos en los extremos. */
function cleanTitle(c: Cutter): string {
  c.take(FILLER);
  let t = c.raw.replace(/\s+/g, ' ').trim();
  const edge = /^[\s,.;:-]+|[\s,.;:-]+$/g;
  for (let i = 0; i < 3; i++) {
    t = t.replace(edge, '').replace(/^(?:y|e|de|a|que)\s+/i, '')
      .replace(/\s+(?:y|e|de|a|para|el|la|en|del|por)$/i, '');
  }
  return t ? t[0].toUpperCase() + t.slice(1) : '';
}

/** Convierte una frase ("editar el vídeo mañana 2 horas urgente") en una tarea estructurada. */
export function parseQuickTask(text: string, today: string): QuickTask {
  const c = new Cutter(text);
  const recurrence = takeRecurrence(c);
  const duration = takeDuration(c);
  const deadline = takeDate(c, today);
  const priority = takePriority(c);
  const title = cleanTitle(c);
  const hit = KEYWORDS.find(([, re]) => re.test(fold(text)));
  const soon = deadline && deadline <= addDaysISO(today, 2);
  return {
    title: title || text.trim(),
    durationMin: duration ?? 30,
    deadline: deadline ?? undefined,
    priority: priority ?? (soon ? 3 : 2),
    kind: hit?.[0] ?? 'work',
    recurrence: recurrence ?? undefined,
    found: { duration: duration !== null, deadline: deadline !== null,
      priority: priority !== null, category: !!hit, recurrence: recurrence !== null },
  };
}
