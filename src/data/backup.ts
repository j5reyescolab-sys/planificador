import { db } from './db';

const KIND = 'planificador-backup';

/** Copia de seguridad: todas las tablas en un JSON (los datos solo viven en este dispositivo). */
export async function exportBackup(): Promise<string> {
  const tables: Record<string, unknown[]> = {};
  for (const t of db.tables) tables[t.name] = await t.toArray();
  return JSON.stringify({ kind: KIND, version: 1, exportedAt: new Date().toISOString(), tables });
}

/** Restaura una copia: sustituye todos los datos actuales. Valida antes de borrar nada. */
export async function importBackup(json: string): Promise<void> {
  const data = JSON.parse(json) as { kind?: string; tables?: Record<string, unknown[]> };
  if (data.kind !== KIND || !data.tables) throw new Error('Este archivo no es una copia válida.');
  const known = new Set(db.tables.map((t) => t.name));
  for (const [name, rows] of Object.entries(data.tables)) {
    if (!known.has(name) || !Array.isArray(rows)) throw new Error('La copia está dañada.');
  }
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) {
      await t.clear();
      await t.bulkPut(data.tables![t.name] ?? []);
    }
  });
}
