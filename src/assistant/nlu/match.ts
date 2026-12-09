import { fold } from '../../domain/nlp/fold';
import type { Goal, Task } from '../../domain/types';

const STOP = new Set(['la', 'el', 'los', 'las', 'un', 'una', 'de', 'del', 'al', 'a', 'mi', 'mis', 'tarea',
  'objetivo', 'lo', 'que', 'y', 'para', 'con', 'en', 'pasa', 'pasalo', 'borra', 'quita', 'ya', 'he',
  'marca', 'como', 'hecha', 'hecho', 'viernes', 'lunes', 'martes', 'miercoles', 'jueves', 'sabado',
  'domingo', 'manana', 'hoy', 'otra', 'hora', 'elimina', 'cancela', 'termine', 'terminado']);
const stem = (w: string) => w.replace(/(es|s)$/, '').slice(0, 6);
const words = (s: string) => fold(s).split(/[^a-zñ0-9]+/).filter((w) => w.length > 1 && !STOP.has(w))
  .map(stem);

/** Elementos cuyo título comparte palabras con lo dicho, de mayor a menor parecido. */
export function matchBy<T extends Pick<Task | Goal, 'title'>>(said: string, items: T[]): T[] {
  const w = new Set(words(said));
  return items.map((it) => ({ it, n: words(it.title).filter((x) => w.has(x)).length }))
    .filter((x) => x.n > 0).sort((a, b) => b.n - a.n).map((x) => x.it);
}

export const refersBack = (said: string) => /\b(lo|la|eso|esa|ese|esto|ultima|ultimo)\b/.test(fold(said));
