import { z } from 'zod';

/** Hora del día "HH:MM" (00:00–23:59). */
export const HHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Formato HH:MM');
/** Día de la semana: 0 = lunes … 6 = domingo. */
export const Weekday = z.number().int().min(0).max(6);
/** Fecha ISO "YYYY-MM-DD". */
export const ISODate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const CategoryKind = z.enum([
  'work', 'study', 'project', 'sport', 'health', 'social',
  'leisure', 'learning', 'home', 'rest', 'custom',
]);

export const Category = z.object({
  id: z.string(),
  name: z.string().min(1).max(40),
  kind: CategoryKind,
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  icon: z.string().max(4),
  archived: z.boolean().default(false),
});

export const Meal = z.object({
  name: z.string(), start: HHMM, durationMin: z.number().int().min(5),
});

export const UserProfile = z.object({
  id: z.literal('me'),
  name: z.string().max(40),
  persona: z.enum(['student', 'employee', 'freelancer', 'custom']),
  wakeTime: HHMM,
  sleepTime: HHMM,
  chronotype: z.enum(['morning', 'evening', 'neutral']),
  blockStyle: z.enum(['long', 'short']),
  breakMin: z.number().int().min(0).max(60),
  planningMode: z.enum(['strict', 'flexible']),
  /** % del tiempo libre que se reserva para imprevistos. */
  slackPercent: z.number().int().min(0).max(50),
  meals: z.array(Meal),
  restDays: z.array(Weekday),
  onboarded: z.boolean(),
  /** Avisos del navegador (solo con la app abierta) cuando toca o termina algo. */
  reminders: z.boolean().default(false),
});

export const FixedSchedule = z.object({
  id: z.string(),
  title: z.string().min(1).max(60),
  categoryId: z.string(),
  days: z.array(Weekday).min(1),
  start: HHMM,
  end: HHMM,
  commuteMin: z.number().int().min(0).max(240).default(0),
});

export const Goal = z.object({
  id: z.string(),
  title: z.string().min(1).max(60),
  categoryId: z.string(),
  minutesPerSession: z.number().int().min(5).max(720),
  sessionsPerWeek: z.number().int().min(1).max(14),
  preferredWindow: z.enum(['morning', 'afternoon', 'evening', 'any']).default('any'),
  essential: z.boolean().default(false),
  /** No se toca al replanificar (p. ej. entrenamientos). */
  protected: z.boolean().default(false),
  active: z.boolean().default(true),
});

/** 1 urgente+importante · 2 importante · 3 urgente · 4 ninguno. */
export const Priority = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]);

export const Recurrence = z.object({
  freq: z.enum(['daily', 'weekly', 'monthly']),
  interval: z.number().int().min(1).default(1),
  byWeekday: z.array(Weekday).optional(),
  until: ISODate.optional(),
});

export const Task = z.object({
  id: z.string(),
  title: z.string().min(1).max(120),
  description: z.string().max(2000).optional(),
  categoryId: z.string(),
  goalId: z.string().optional(),
  durationMin: z.number().int().min(5).max(1440),
  deadline: ISODate.optional(),
  priority: Priority,
  recurrence: Recurrence.optional(),
  status: z.enum(['pending', 'in_progress', 'done']),
  splittable: z.boolean().default(true),
  /** No colocarla antes de esta fecha (p. ej. «pásalo al viernes»). */
  notBefore: ISODate.optional(),
  createdAt: z.string(),
  doneAt: z.string().optional(),
});

export const CalendarEvent = z.object({
  id: z.string(),
  title: z.string().min(1).max(120),
  categoryId: z.string(),
  date: ISODate,
  start: HHMM,
  end: HHMM,
});

/** Límite de un día concreto: lo que exige concentración no puede acabar después de `time`. */
export const DayLimit = z.object({
  id: z.string(),
  date: ISODate,
  /** focusEnd: el trabajo acaba antes de `time`. mealAt: esa comida es a `time` solo ese día. */
  kind: z.enum(['focusEnd', 'mealAt']),
  time: HHMM,
  meal: z.string().optional(),
});

export const PlanBlock = z.object({
  id: z.string(),
  date: ISODate,
  start: HHMM,
  end: HHMM,
  source: z.enum([
    'goal', 'task', 'event', 'fixed', 'break', 'commute', 'meal', 'sleep', 'free',
  ]),
  refId: z.string().optional(),
  categoryId: z.string().optional(),
  locked: z.boolean().default(false),
  status: z.enum(['planned', 'done', 'skipped', 'partial']).default('planned'),
  actualMin: z.number().int().min(0).optional(),
});

export type Meal = z.infer<typeof Meal>;
export type Category = z.infer<typeof Category>;
export type CategoryKind = z.infer<typeof CategoryKind>;
export type UserProfile = z.infer<typeof UserProfile>;
export type FixedSchedule = z.infer<typeof FixedSchedule>;
export type Goal = z.infer<typeof Goal>;
export type Priority = z.infer<typeof Priority>;
export type Recurrence = z.infer<typeof Recurrence>;
export type Task = z.infer<typeof Task>;
export type CalendarEvent = z.infer<typeof CalendarEvent>;
export type PlanBlock = z.infer<typeof PlanBlock>;
export type DayLimit = z.infer<typeof DayLimit>;
