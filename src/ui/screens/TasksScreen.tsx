import { useEffect, useMemo, useState } from 'react';
import { useProfile } from '../../state/useProfile';
import { usePlan } from '../../state/usePlan';
import { useTasks } from '../../state/useTasks';
import type { Task } from '../../domain/types';
import { Button, Segmented } from '../components/ui';
import { PlanNotices } from './today/PlanNotices';
import { QuickAdd } from './tasks/QuickAdd';
import { TaskForm } from './tasks/TaskForm';
import { TaskRow } from './tasks/TaskRow';
import { Matrix } from './tasks/Matrix';

type Filter = 'open' | 'pending' | 'in_progress' | 'done';
const ORDER = (a: Task, b: Task) => a.priority - b.priority
  || (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999');

export function TasksScreen() {
  const { categories } = useProfile();
  const { tasks, load, update, remove, setStatus } = useTasks();
  const { blocks, last, generate, load: loadPlan } = usePlan();
  const [filter, setFilter] = useState<Filter>('open');
  const [cat, setCat] = useState('');
  const [view, setView] = useState<'list' | 'matrix'>('list');
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { void load(); void loadPlan(); }, [load, loadPlan]);

  const scheduled = useMemo(() => new Set(blocks.filter((b) => b.source === 'task')
    .map((b) => b.refId)), [blocks]);
  const shown = tasks.filter((t) => (cat ? t.categoryId === cat : true)
    && (filter === 'open' ? t.status !== 'done' : t.status === filter)).sort(ORDER);
  const unscheduled = tasks.filter((t) => t.status !== 'done' && !scheduled.has(t.id)).length;
  const edit = tasks.find((t) => t.id === editing);
  const fit = async () => { setBusy(true); await generate(); setBusy(false); };

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold">Tareas</h1>
      <QuickAdd />
      {unscheduled > 0 && (
        <div className="mb-4 flex items-center gap-3 rounded-xl bg-sky-50 p-3 text-sm text-sky-900
          dark:bg-sky-950 dark:text-sky-100">
          <span className="flex-1">
            {unscheduled} sin hueco en tu semana todavía.
          </span>
          <Button onClick={() => void fit()}>
            {busy ? 'Encajando…' : 'Encajar en mi semana'}
          </Button>
        </div>
      )}
      <PlanNotices result={last} />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Segmented value={view} onChange={setView}
          options={[['list', 'Lista'], ['matrix', 'Matriz']]} />
        {view === 'list' && (
          <Segmented value={filter} onChange={setFilter} options={[['open', 'Abiertas'],
            ['pending', 'Pendientes'], ['in_progress', 'En curso'], ['done', 'Hechas']]} />
        )}
        <select value={cat} onChange={(e) => setCat(e.target.value)}
          aria-label="Filtrar categoría">
          <option value="">Todas las categorías</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      {view === 'matrix' ? (
        <Matrix tasks={tasks.filter((t) => !cat || t.categoryId === cat)}
          onEdit={(t) => { setEditing(t.id); setView('list'); setFilter('open'); }} />
      ) : (
        <div className="space-y-2">
          {shown.map((t) => edit?.id === t.id ? (
            <div key={t.id} className="space-y-2">
              <TaskForm task={t} categories={categories} onCancel={() => setEditing(null)}
                onSave={(x) => { void update(x); setEditing(null); }} />
              <Button variant="danger" onClick={() => { void remove(t.id); setEditing(null); }}>
                Eliminar tarea
              </Button>
            </div>
          ) : (
            <TaskRow key={t.id} task={t} categories={categories} scheduled={scheduled.has(t.id)}
              onStatus={(s) => void setStatus(t.id, s)} onEdit={() => setEditing(t.id)} />
          ))}
          {shown.length === 0 && (
            <p className="py-6 text-center text-sm text-stone-500">
              {tasks.length ? 'No hay tareas con este filtro.'
                : 'Escribe una frase arriba para crear tu primera tarea.'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
