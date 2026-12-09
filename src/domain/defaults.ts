import type { Category, CategoryKind, UserProfile } from './types';

/** Colores suaves por tipo de categoría (legibles en claro y oscuro). */
const BASE: Array<[CategoryKind, string, string, string]> = [
  ['work', 'Trabajo', '#6b8afd', '💼'],
  ['study', 'Estudios', '#8b7cf6', '📚'],
  ['project', 'Proyecto personal', '#f59e6b', '🚀'],
  ['sport', 'Deporte', '#4fbf8b', '🏃'],
  ['health', 'Salud y bienestar', '#5cc6c0', '🧘'],
  ['social', 'Vida social', '#f28bb0', '🫶'],
  ['leisure', 'Ocio', '#f4c95d', '🎮'],
  ['learning', 'Formación', '#a3a3f5', '🧠'],
  ['home', 'Tareas domésticas', '#b5a48c', '🏠'],
  ['rest', 'Descanso', '#9ca3af', '🌙'],
];

export const KIND_ORDER = BASE.map((b) => b[0]);

export function defaultCategories(): Category[] {
  return BASE.map(([kind, name, color, icon]) => ({
    id: `cat_${kind}`, kind, name, color, icon, archived: false,
  }));
}

export function defaultProfile(): UserProfile {
  return {
    id: 'me',
    name: '',
    persona: 'custom',
    wakeTime: '07:30',
    sleepTime: '23:30',
    chronotype: 'neutral',
    blockStyle: 'long',
    breakMin: 10,
    planningMode: 'flexible',
    slackPercent: 15,
    meals: [
      { name: 'Desayuno', start: '08:00', durationMin: 20 },
      { name: 'Comida', start: '14:00', durationMin: 60 },
      { name: 'Cena', start: '21:00', durationMin: 45 },
    ],
    restDays: [6],
    onboarded: false,
    reminders: false,
  };
}
