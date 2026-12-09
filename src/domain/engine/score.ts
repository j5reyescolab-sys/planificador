import { DAY_MIN } from '../time';
import type { UserProfile } from '../types';
import { endOf, type DayState } from './grid';
import type { Job } from './types';

const gauss = (h: number, c: number, s: number) => Math.exp(-((h - c) ** 2) / (2 * s * s));

/** Energía 0..1 según la hora y el cronotipo. */
export function energy(minute: number, chrono: UserProfile['chronotype']): number {
  const h = minute / 60;
  if (chrono === 'morning') return gauss(h, 10, 2.8);
  if (chrono === 'evening') return gauss(h, 18.5, 2.8);
  return Math.max(gauss(h, 10.5, 2.2), 0.8 * gauss(h, 16.5, 2.2));
}

function inWindow(minute: number, w: Job['window']): boolean {
  if (w === 'morning') return minute < 12 * 60;
  if (w === 'afternoon') return minute >= 12 * 60 && minute < 19 * 60;
  if (w === 'evening') return minute >= 19 * 60;
  return true;
}

/**
 * Puntuación de un hueco: energía (según el tipo de actividad) + franja preferida
 * + continuidad con la actividad anterior − hora tardía si es urgente.
 */
export function slotScore(
  day: DayState, start: number, len: number, job: Job, chrono: UserProfile['chronotype'],
): number {
  const mid = start + len / 2;
  const h = mid / 60;
  let sc = 0;
  if (job.style === 'focus') sc += 3 * energy(mid, chrono);
  else if (job.style === 'relax') sc += 2 * gauss(h, 19, 3);
  else if (job.style === 'sport') sc += 0.8 + 0.5 * Math.max(gauss(h, 8, 2), gauss(h, 18, 2));
  else sc += 1.5 * (1 - energy(mid, chrono));
  if (job.window !== 'any') sc += inWindow(mid, job.window) ? 2 : -1;
  sc -= job.urgency * (start / DAY_MIN);
  const prev = day.blocks.find((b) => b.source !== 'break' && endOf(b) === start);
  if (prev && prev.categoryId === job.categoryId) sc += 0.4;
  return sc;
}
