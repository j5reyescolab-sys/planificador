import type { Priority } from './types';

export interface PriorityInfo { label: string; short: string; hint: string; color: string }

/** Matriz de Eisenhower: 1 urgente+importante · 2 importante · 3 urgente · 4 ninguno. */
export const PRIORITIES: Record<Priority, PriorityInfo> = {
  1: { label: 'Urgente e importante', short: 'Hazlo ya', color: '#ef4444',
    hint: 'Requiere atención inmediata' },
  2: { label: 'Importante', short: 'Prográmalo', color: '#f59e0b',
    hint: 'Contribuye a tus objetivos y debe programarse' },
  3: { label: 'Urgente', short: 'Rápido', color: '#6b8afd',
    hint: 'Fecha límite próxima, menor impacto' },
  4: { label: 'Ni urgente ni importante', short: 'Cuando haya hueco', color: '#a8a29e',
    hint: 'Solo si sobra tiempo' },
};

export const PRIORITY_KEYS: Priority[] = [1, 2, 3, 4];
