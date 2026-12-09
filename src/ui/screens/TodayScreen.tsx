import { Link } from 'react-router-dom';
import { useProfile } from '../../state/useProfile';
import { dayCapacity } from '../../domain/availability';
import { formatHours, toMin, weekdayOf } from '../../domain/time';

interface Row { time: string; label: string; color?: string }

/** Esqueleto del día a partir del perfil. El planning completo llega con el motor. */
export function TodayScreen() {
  const { profile, fixed, categories } = useProfile();
  if (!profile) return null;
  const wd = weekdayOf(new Date());
  const cap = dayCapacity(profile, fixed, wd);
  const rows: Row[] = [
    { time: profile.wakeTime, label: 'Despertar' },
    ...profile.meals.map((m) => ({ time: m.start, label: m.name, color: '#d6d3d1' })),
    ...fixed.filter((f) => f.days.includes(wd)).map((f) => ({
      time: f.start, label: `${f.title} (hasta ${f.end})`,
      color: categories.find((c) => c.id === f.categoryId)?.color,
    })),
    { time: profile.sleepTime, label: 'Dormir', color: '#9ca3af' },
  ].sort((a, b) => toMin(a.time) - toMin(b.time));
  const date = new Date().toLocaleDateString('es-ES',
    { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div>
      <p className="text-sm capitalize text-stone-500">{date}</p>
      <h1 className="mb-1 text-2xl font-semibold">
        Hola{profile.name ? `, ${profile.name}` : ''}
      </h1>
      <p className="mb-6 text-sm text-stone-500">
        Hoy tienes {formatHours(cap.free)} libres
        {cap.isRestDay ? ' y es tu día de descanso.' : '.'}
      </p>
      <ol className="relative space-y-3 border-l border-stone-200 pl-5 dark:border-stone-800">
        {rows.map((r, i) => (
          <li key={i} className="relative">
            <span className="absolute -left-[26px] top-1 h-3 w-3 rounded-full ring-4
              ring-stone-50 dark:ring-stone-950" style={{ background: r.color ?? '#a8a29e' }} />
            <span className="mr-3 font-mono text-xs text-stone-400">{r.time}</span>
            <span className="text-sm">{r.label}</span>
          </li>
        ))}
      </ol>
      {fixed.length === 0 && (
        <p className="mt-6 text-sm text-stone-500">
          Añade tu trabajo o clases en <Link className="underline" to="/perfil">Perfil</Link>.
        </p>
      )}
    </div>
  );
}
