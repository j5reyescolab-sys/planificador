import { NavLink } from 'react-router-dom';

const ITEMS = [
  { to: '/hoy', label: 'Hoy', icon: '☀️' },
  { to: '/calendario', label: 'Calendario', icon: '🗓️' },
  { to: '/tareas', label: 'Tareas', icon: '✅' },
  { to: '/progreso', label: 'Progreso', icon: '📈' },
  { to: '/perfil', label: 'Perfil', icon: '👤' },
];

/** Barra inferior en móvil, lateral en tablet/ordenador. */
export function NavBar() {
  const cls = ({ isActive }: { isActive: boolean }) =>
    `flex flex-1 flex-col items-center gap-0.5 rounded-xl px-3 py-2 text-xs transition
     md:flex-none md:flex-row md:gap-3 md:text-sm ${isActive
      ? 'bg-stone-200/70 font-medium dark:bg-stone-800'
      : 'text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-900'}`;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 flex border-t border-stone-200 bg-stone-50/90
      p-2 backdrop-blur md:static md:w-56 md:flex-col md:gap-1 md:border-r md:border-t-0
      md:p-4 dark:border-stone-800 dark:bg-stone-950/90">
      <div className="mb-4 hidden px-3 text-lg font-semibold md:block">Planificador</div>
      {ITEMS.map((i) => (
        <NavLink key={i.to} to={i.to} className={cls}>
          <span className="text-lg md:text-base">{i.icon}</span>{i.label}
        </NavLink>
      ))}
    </nav>
  );
}
