import { fold } from '../../domain/nlp/fold';

const LEAD = '(?:(?:tengo que|quiero|debo|hay que|necesito|luego|despues|tambien|ademas)\\s+)*';
const SPLIT = new RegExp(`\\s*,\\s*(?:y\\s+)?|\\s+y\\s+(?=${LEAD}[a-z]+(?:ar|er|ir)\\b)`, 'g');

/** Frases (separadas por punto) y, dentro de cada una, cláusulas ("A, B y C"). */
export function splitSentences(text: string): string[][] {
  return text.split(/[.;!?]+/).map((s) => s.trim()).filter(Boolean).map((s) => {
    const f = fold(s);
    const out: string[] = [];
    let last = 0;
    for (const m of f.matchAll(SPLIT)) {
      out.push(s.slice(last, m.index));
      last = m.index + m[0].length;
    }
    out.push(s.slice(last));
    return out.map((x) => x.trim()).filter(Boolean);
  });
}
