import { db } from './db';
import { exportBackup, importBackup } from './backup';

describe('copia de seguridad', () => {
  it('exporta e importa sin perder datos y rechaza archivos ajenos', async () => {
    await db.tasks.put({ id: 't1', title: 'A', categoryId: 'c', durationMin: 30, priority: 2,
      status: 'pending', splittable: true, createdAt: '2026-01-01' });
    const json = await exportBackup();
    await db.tasks.clear();
    await importBackup(json);
    expect((await db.tasks.get('t1'))?.title).toBe('A');
    await expect(importBackup('{"kind":"otra"}')).rejects.toThrow();
    expect((await db.tasks.get('t1'))?.title).toBe('A');
  });
});
