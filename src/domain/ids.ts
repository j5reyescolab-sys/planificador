export function newId(prefix = ''): string {
  const rnd = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
  return prefix ? `${prefix}_${rnd}` : rnd;
}
