import { useProfile } from '../../../state/useProfile';
import { weekCapacity } from '../../../domain/availability';
import { WEEKDAYS, formatHours } from '../../../domain/time';
import { Section } from '../../components/ui';

/** Horas libres reales por día: lo que el motor podrá repartir. */
export function CapacitySection() {
  const { profile, fixed } = useProfile();
  if (!profile) return null;
  const week = weekCapacity(profile, fixed);
  const totalFree = week.reduce((a, d) => a + d.free, 0);
  return (
    <Section title="Tu tiempo disponible"
      hint={`${formatHours(totalFree)} libres a la semana, sin contar sueño, horarios fijos,
        trayectos ni comidas.`}>
      <div className="flex h-32 items-end gap-2">
        {week.map((d) => (
          <div key={d.weekday} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-[10px] text-stone-500">{Math.round(d.free / 60)} h</span>
            <div className="flex w-full flex-col-reverse overflow-hidden rounded-md"
              style={{ height: `${(d.awake / (18 * 60)) * 88}px` }}>
              <div className="bg-stone-300 dark:bg-stone-700"
                style={{ height: `${((d.fixed + d.commute + d.meals) / d.awake) * 100}%` }} />
              <div className={d.isRestDay ? 'flex-1 bg-emerald-300/70' : 'flex-1 bg-sky-300/70'} />
            </div>
            <span className="text-xs">{WEEKDAYS[d.weekday]}</span>
          </div>
        ))}
      </div>
      <p className="text-xs text-stone-500">
        <span className="mr-1 inline-block h-2 w-2 rounded-sm bg-sky-300" />libre ·
        <span className="mx-1 inline-block h-2 w-2 rounded-sm bg-emerald-300" />día de descanso ·
        <span className="mx-1 inline-block h-2 w-2 rounded-sm bg-stone-300" />ocupado
      </p>
    </Section>
  );
}
