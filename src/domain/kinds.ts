import { CategoryKind, type Category } from './types';

/** Categorías de concentración: van en horas de energía y no en días de descanso. */
export const FOCUS_KINDS: CategoryKind[] = ['work', 'study', 'project', 'learning'];

export function kindOf(categoryId: string, categories?: Category[]): CategoryKind {
  const k = categories?.find((c) => c.id === categoryId)?.kind ?? categoryId.replace(/^cat_/, '');
  return (CategoryKind.options as readonly string[]).includes(k) ? (k as CategoryKind) : 'custom';
}

export const isFocus = (k: CategoryKind) => FOCUS_KINDS.includes(k);
