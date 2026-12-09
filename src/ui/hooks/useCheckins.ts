import { useCallback, useEffect, useState } from 'react';
import { db } from '../../data/db';
import { dueCheckins, startingSoon, type CheckinGroup } from '../../domain/checkin';
import { labelOf, type LabelCtx } from '../../domain/blockLabel';
import { addDaysISO, toISO } from '../../domain/time';
import type { PlanBlock } from '../../domain/types';
import { showReminder, type Reminder } from '../../notify';
import { usePlan } from '../../state/usePlan';
import { useProfile } from '../../state/useProfile';

const notified = new Set<string>();

function notify(r: Reminder) {
  if (notified.has(r.tag)) return;
  notified.add(r.tag);
  void showReminder(r);
}

/**
 * Confirmaciones pendientes (¿lo has hecho?) y avisos de «toca ahora». Se refresca cada
 * 30 s mientras la app está abierta; los avisos del navegador solo si el usuario los activó.
 */
export function useCheckins() {
  const { profile, goals, fixed, categories } = useProfile();
  const setStatus = usePlan((s) => s.setStatus);
  const [due, setDue] = useState<CheckinGroup[]>([]);
  const [ctx, setCtx] = useState<LabelCtx | null>(null);
  const remind = !!profile?.reminders;
  const ready = !!profile?.onboarded;

  const refresh = useCallback(async () => {
    if (!ready) return;
    const d = new Date();
    const now = { date: toISO(d), minute: d.getHours() * 60 + d.getMinutes() };
    const [blocks, tasks] = await Promise.all([
      db.planBlocks.where('date').between(addDaysISO(now.date, -7), now.date, true, true)
        .toArray(),
      db.tasks.toArray(),
    ]);
    const c = { goals, tasks, fixed, events: [], categories };
    const pending = dueCheckins(blocks, now);
    setDue(pending);
    setCtx(c);
    if (!remind) return;
    for (const b of startingSoon(blocks, now)) {
      notify({ title: `¿Estás preparado para «${labelOf(b, c)}»?`, startId: b.id,
        body: `Empieza a las ${b.start} (hasta las ${b.end})`, tag: `start-${b.id}` });
    }
    for (const g of pending.filter((x) => x.date === now.date)) {
      notify({ title: `¿Has hecho «${labelOf(g.first, c)}»?`, ids: g.ids,
        body: 'Responde aquí mismo: ✓ Hecho o ✗ No hecho', tag: `end-${g.key}` });
    }
  }, [ready, remind, goals, fixed, categories]);

  useEffect(() => {
    void refresh();
    const t = setInterval(() => void refresh(), 30_000);
    const onVisible = () => { if (!document.hidden) void refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVisible); };
  }, [refresh]);

  /** Responde por toda la actividad del día (todos sus trozos). */
  const answer = async (ids: string[], status: PlanBlock['status']) => {
    for (const id of ids) await setStatus(id, status);
    await refresh();
  };
  return { due, ctx, answer };
}
