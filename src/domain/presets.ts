import type { FixedSchedule, Goal, UserProfile } from './types';

export type Persona = UserProfile['persona'];

export interface Preset {
  label: string;
  description: string;
  icon: string;
  profile: Partial<UserProfile>;
  fixed: Array<Omit<FixedSchedule, 'id'>>;
  goals: Array<Omit<Goal, 'id'>>;
}

const g = (
  title: string, kind: string, minutesPerSession: number, sessionsPerWeek: number,
  extra: Partial<Goal> = {},
): Omit<Goal, 'id'> => ({
  title, categoryId: `cat_${kind}`, minutesPerSession, sessionsPerWeek,
  preferredWindow: 'any', essential: false, protected: false, active: true, ...extra,
});

const weekdays = [0, 1, 2, 3, 4];

/** Perfiles base del onboarding. Todo es editable después. */
export const PRESETS: Record<Persona, Preset> = {
  student: {
    label: 'Estudiante', icon: '🎓', description: 'Clases, estudio y vida social',
    profile: { wakeTime: '07:30', sleepTime: '23:30', restDays: [6] },
    fixed: [{ title: 'Clases', categoryId: 'cat_study', days: weekdays,
      start: '09:00', end: '14:00', commuteMin: 20 }],
    goals: [
      g('Estudiar', 'study', 90, 5, { essential: true }),
      g('Entrenar', 'sport', 60, 3, { protected: true }),
      g('Leer', 'learning', 30, 5),
      g('Quedar con amigos', 'social', 120, 2),
      g('Ocio', 'leisure', 90, 5),
    ],
  },
  employee: {
    label: 'Trabajo por cuenta ajena', icon: '💼', description: 'Horario fijo de oficina',
    profile: { wakeTime: '07:00', sleepTime: '23:00', restDays: [5, 6] },
    fixed: [{ title: 'Trabajo', categoryId: 'cat_work', days: weekdays,
      start: '09:00', end: '17:00', commuteMin: 30 }],
    goals: [
      g('Entrenar', 'sport', 60, 3, { protected: true, preferredWindow: 'evening' }),
      g('Proyecto personal', 'project', 60, 3),
      g('Leer', 'learning', 30, 5),
      g('Tareas de casa', 'home', 45, 3),
      g('Ocio', 'leisure', 90, 5),
    ],
  },
  freelancer: {
    label: 'Autónomo / creador', icon: '🎬',
    description: 'Clientes, contenido, edición, reuniones y viajes',
    profile: { wakeTime: '07:30', sleepTime: '00:00', restDays: [6],
      chronotype: 'morning', planningMode: 'flexible' },
    fixed: [],
    goals: [
      g('Trabajo con clientes', 'work', 240, 5, { essential: true, preferredWindow: 'morning' }),
      g('Creación de contenido', 'project', 90, 4),
      g('Edición de vídeo', 'project', 120, 3),
      g('Entrenar', 'sport', 60, 4, { protected: true }),
      g('Vida social', 'social', 120, 2),
      g('Ocio y desconexión', 'leisure', 60, 6),
    ],
  },
  custom: {
    label: 'Personalizado', icon: '✨', description: 'Empiezo desde cero',
    profile: {}, fixed: [], goals: [],
  },
};
