/** Minúsculas sin tildes, conservando la longitud (para localizar y recortar el original). */
export function fold(s: string): string {
  return s.toLowerCase()
    .replace(/[áàä]/g, 'a').replace(/[éèë]/g, 'e').replace(/[íìï]/g, 'i')
    .replace(/[óòö]/g, 'o').replace(/[úùü]/g, 'u').replace(/ñ/g, 'n');
}

/** Texto del que se van extrayendo fragmentos reconocidos. */
export class Cutter {
  raw: string;
  folded: string;
  constructor(text: string) { this.raw = text; this.folded = fold(text); }
  take(re: RegExp): RegExpExecArray | null {
    const m = re.exec(this.folded);
    if (!m) return null;
    const pad = ' '.repeat(m[0].length);
    this.raw = this.raw.slice(0, m.index) + pad + this.raw.slice(m.index + m[0].length);
    this.folded = this.folded.slice(0, m.index) + pad + this.folded.slice(m.index + m[0].length);
    return m;
  }
}
