import type {
  CalendarEvent, Category, DayLimit, FixedSchedule, Goal, PlanBlock, Task, UserProfile,
} from '../domain/types';

/** Foto de los datos en el momento de hablar: el asistente decide sobre datos reales. */
export interface World {
  today: string;
  nowMin: number;
  profile: UserProfile;
  categories: Category[];
  fixed: FixedSchedule[];
  goals: Goal[];
  tasks: Task[];
  events: CalendarEvent[];
  limits: DayLimit[];
  /** Bloques de la semana actual y la siguiente. */
  blocks: PlanBlock[];
  weekStart: string;
}
