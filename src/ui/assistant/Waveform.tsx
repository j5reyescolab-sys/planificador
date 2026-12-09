/** Ondas que reaccionan al nivel del micro (0–1). Quietas si no se escucha. */
export function Waveform({ level, active }: { level: number; active: boolean }) {
  const bars = 21;
  return (
    <div aria-hidden className="flex h-14 items-center justify-center gap-1">
      {Array.from({ length: bars }, (_, i) => {
        const center = 1 - Math.abs(i - (bars - 1) / 2) / (bars / 2);
        const wobble = 0.55 + 0.45 * Math.sin(i * 1.7 + level * 9);
        const h = active ? 6 + 46 * center * Math.min(1, level * 1.4 + 0.08) * wobble : 6;
        return <span key={i} className="w-1 rounded-full bg-sky-500/80 transition-[height]
          duration-100" style={{ height: h }} />;
      })}
    </div>
  );
}
