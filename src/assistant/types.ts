import type { CategoryKind, DayLimit, Priority, Recurrence } from '../domain/types';

/** Tarea detectada, aún sin crear: el usuario la acepta, edita o descarta. */
export interface Draft {
  key: string;
  title: string;
  durationMin: number;
  deadline?: string;
  /** Si se dijo un día concreto («mañana»), no se coloca antes. */
  notBefore?: string;
  priority: Priority;
  kind: CategoryKind;
  recurrence?: Recurrence;
}

export interface EventDraft { title: string; date: string; start: string; end: string;
  kind: CategoryKind }

/** Acciones reales que ejecuta la app (las mismas que haría la interfaz). */
export type Effect =
  | { type: 'createTasks'; drafts: Draft[]; limits: Omit<DayLimit, 'id'>[] }
  | { type: 'createEvent'; event: EventDraft }
  | { type: 'createEvents'; events: EventDraft[] }
  | { type: 'createGoal'; title: string; kind: CategoryKind; minutes: number; perWeek: number;
    protected: boolean }
  | { type: 'goalTime'; goalId: string; perWeek: number; protectOthers: boolean }
  | { type: 'rescheduleTask'; taskIds: string[]; notBefore: string }
  | { type: 'extendTask'; taskIds: string[]; extraMin: number }
  | { type: 'completeTask'; taskIds: string[] }
  | { type: 'completeGoalToday'; goalId: string }
  | { type: 'deleteTask'; taskIds: string[] }
  | { type: 'reorganize'; lostMin?: number };

export type Card =
  | { kind: 'drafts'; drafts: Draft[]; limits: Omit<DayLimit, 'id'>[]; status: 'open' | 'done' | 'no' }
  | { kind: 'proposal' };

export interface Message {
  id: string;
  from: 'user' | 'bot';
  text: string;
  card?: Card;
  /** Opciones rápidas de respuesta. */
  quick?: string[];
}

/** Lo que el asistente espera como siguiente respuesta. */
export type Pending =
  | { kind: 'confirm'; effect: Effect; yes: string }
  | { kind: 'pick'; options: Array<{ label: string; effect: Effect }> }
  | { kind: 'eventTime'; title: string; date: string; ekind: CategoryKind }
  | { kind: 'weekMissing'; ready: EventDraft[]; missing: Array<{ title: string; date: string;
    kind: CategoryKind }> }
  | { kind: 'goalDetails'; title: string; ekind: CategoryKind; perWeek: number };

export interface Context {
  lastTaskIds: string[];
  lastDate?: string;
  lastGoalId?: string;
  pending: Pending | null;
}

export interface Reply { text: string; card?: Card; quick?: string[]; effect?: Effect;
  pending?: Pending | null; ctx?: Partial<Context> }
