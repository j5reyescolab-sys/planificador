import type { Feasibility } from '../feasibility';
import type {
  CalendarEvent, Category, DayLimit, FixedSchedule, Goal, PlanBlock, Task, UserProfile,
} from '../types';

export interface EngineInput {
  profile: UserProfile;
  fixed: FixedSchedule[];
  goals: Goal[];
  tasks: Task[];
  events: CalendarEvent[];
  /** Límites por día (p. ej. terminar de trabajar antes de las 18:00). */
  limits?: DayLimit[];
  categories: Category[];
  /** Lunes de la semana a planificar (ISO). */
  weekStart: string;
  /** Instante actual: no se coloca nada antes. */
  now: { date: string; minute: number };
  /** Bloques de objetivos/tareas que se conservan (bloqueados, hechos, saltados). */
  keep: PlanBlock[];
}

export interface Unplaced {
  kind: 'goal' | 'task';
  refId: string;
  title: string;
  missingMin: number;
  reason: string;
}

export interface PlanResult {
  /** `infeasible`: los objetivos no caben; no se genera nada y se proponen ajustes. */
  status: 'ok' | 'infeasible';
  blocks: PlanBlock[];
  unplaced: Unplaced[];
  warnings: string[];
  suggestions: string[];
  feasibility: Feasibility;
}

export type Style = 'focus' | 'relax' | 'sport' | 'light';

/** Una pieza que colocar: una sesión de objetivo o una tarea. */
export interface Job {
  kind: 'goal' | 'task';
  refId: string;
  title: string;
  categoryId: string;
  style: Style;
  /** Trozos (min) que se colocan el mismo día. */
  chunks: number[];
  window: 'morning' | 'afternoon' | 'evening' | 'any';
  /** Cuánto pesa colocarlo pronto (0 = indiferente). */
  urgency: number;
  /** Primer y último día (índice en la lista de días) en que puede ir. */
  minIdx: number;
  maxIdx: number;
  /** Puede usar parte del margen para imprevistos (imprescindible, protegido o prioridad 1). */
  relaxedCap: boolean;
  /** Prioridad 4: solo si sobra hueco. */
  lowPriority: boolean;
  restOk: boolean;
}
