import type { Table } from 'dexie';
import type { z } from 'zod';

/**
 * Repositorio genérico: valida con zod antes de escribir, así nunca entra
 * en la base de datos un registro mal formado (venga de la UI o del asistente).
 */
export function makeRepo<T extends { id: string }, I>(
  table: () => Table<T, string>,
  schema: z.ZodType<T, I>,
) {
  return {
    all: () => table().toArray(),
    get: (id: string) => table().get(id),
    async put(item: I): Promise<T> {
      const valid = schema.parse(item);
      await table().put(valid);
      return valid;
    },
    async putMany(items: I[]): Promise<void> {
      await table().bulkPut(items.map((i) => schema.parse(i)));
    },
    remove: (id: string) => table().delete(id),
  };
}
