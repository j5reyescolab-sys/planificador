import { z } from 'zod';
import { CalendarEvent, DayLimit, ISODate, PlanBlock } from './types';

const Slot = z.object({ date: ISODate, start: z.string(), end: z.string() });

/** Un cambio concreto (lo que se muestra al usuario: antes → después). */
export const Change = z.discriminatedUnion('type', [
  z.object({ type: z.literal('move'), title: z.string(), from: Slot, to: Slot }),
  z.object({ type: z.literal('add'), title: z.string(), to: Slot }),
  z.object({ type: z.literal('remove'), title: z.string(), from: Slot }),
]);

/**
 * Propuesta de reorganización: nada se toca hasta que el usuario la acepta.
 * Se guarda el resultado completo para aplicarlo de una vez (y poder deshacerlo).
 */
export const Proposal = z.object({
  id: z.string(),
  createdAt: z.string(),
  origin: z.enum(['engine', 'user', 'assistant']),
  reason: z.string(),
  status: z.enum(['pending', 'accepted', 'rejected', 'stale']),
  changes: z.array(Change),
  /** Bloques actuales que desaparecen al aceptar (se guardan para deshacer). */
  removed: z.array(PlanBlock),
  /** Bloques resultantes. */
  blocks: z.array(PlanBlock),
  addEvents: z.array(CalendarEvent),
  removeEventIds: z.array(z.string()),
  addLimits: z.array(DayLimit).default([]),
  unplaced: z.array(z.string()),
  warnings: z.array(z.string()),
  /** Huella del plan en el momento de calcularla: si cambia, la propuesta caduca. */
  baseHash: z.string(),
});

export type Change = z.infer<typeof Change>;
export type Proposal = z.infer<typeof Proposal>;
