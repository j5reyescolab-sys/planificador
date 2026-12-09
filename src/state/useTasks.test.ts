import { blockRepo, resetAll } from '../data/repos';
import { db } from '../data/db';
import { toISO } from '../domain/time';
import { useTasks } from './useTasks';

const draft = (o = {}) => ({
  title: 'Regar', categoryId: 'cat_home', durationMin: 15, priority: 2 as const,
  splittable: true, ...o,
});
const blk = (id: string, taskId: string, date: string) => ({
  id, date, start: '10:00', end: '10:15', source: 'task' as const, refId: taskId,
  locked: false, status: 'planned' as const,
});

describe('useTasks', () => {
  beforeEach(async () => { await resetAll(); await useTasks.getState().load(); });

  it('crea, edita y elimina (con sus bloques)', async () => {
    const t = await useTasks.getState().add(draft());
    expect(useTasks.getState().tasks).toHaveLength(1);
    await blockRepo.put(blk('b1', t.id, '2030-01-01'));
    await useTasks.getState().remove(t.id);
    expect(useTasks.getState().tasks).toHaveLength(0);
    expect(await db.planBlocks.count()).toBe(0);
  });

  it('al completar: bloques pasados → hechos, futuros → liberados', async () => {
    const t = await useTasks.getState().add(draft());
    await blockRepo.putMany([blk('p', t.id, '2020-01-01'), blk('f', t.id, '2099-01-01')]);
    await useTasks.getState().setStatus(t.id, 'done');
    expect((await blockRepo.get('p'))?.status).toBe('done');
    expect(await blockRepo.get('f')).toBeUndefined();
    expect(useTasks.getState().tasks[0].doneAt).toBeDefined();
  });

  it('si se repite, al completarla crea la siguiente pendiente', async () => {
    const t = await useTasks.getState().add(
      draft({ recurrence: { freq: 'weekly' as const, interval: 1 } }));
    await useTasks.getState().setStatus(t.id, 'done');
    const all = useTasks.getState().tasks;
    expect(all).toHaveLength(2);
    const next = all.find((x) => x.status === 'pending')!;
    expect(next.deadline! > toISO(new Date())).toBe(true);
  });

  it('volver a abrir una tarea quita la fecha de completada', async () => {
    const t = await useTasks.getState().add(draft());
    await useTasks.getState().setStatus(t.id, 'done');
    await useTasks.getState().setStatus(t.id, 'pending');
    expect(useTasks.getState().tasks[0].doneAt).toBeUndefined();
  });
});
