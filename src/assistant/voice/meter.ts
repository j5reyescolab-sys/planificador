/** Nivel del micrófono (0–1) para animar las ondas. En móviles que no comparten el micro
 *  entre reconocimiento y análisis, se usa una animación simulada. */
export interface Meter { stop: () => void }

export async function startMeter(onLevel: (v: number) => void): Promise<Meter> {
  let raf = 0;
  const simulate = () => {
    const t0 = performance.now();
    const tick = () => {
      const t = (performance.now() - t0) / 1000;
      onLevel(0.25 + 0.2 * Math.abs(Math.sin(t * 5)) + 0.15 * Math.abs(Math.sin(t * 2.3)));
      raf = requestAnimationFrame(tick);
    };
    tick();
    return { stop: () => cancelAnimationFrame(raf) };
  };
  const touch = /Android|iPhone|iPad/i.test(navigator.userAgent);
  if (touch || !navigator.mediaDevices?.getUserMedia) return simulate();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ctx = new AudioContext();
    const an = ctx.createAnalyser();
    an.fftSize = 256;
    ctx.createMediaStreamSource(stream).connect(an);
    const data = new Uint8Array(an.frequencyBinCount);
    const tick = () => {
      an.getByteTimeDomainData(data);
      let max = 0;
      for (const v of data) max = Math.max(max, Math.abs(v - 128));
      onLevel(Math.min(1, max / 60));
      raf = requestAnimationFrame(tick);
    };
    tick();
    return { stop: () => {
      cancelAnimationFrame(raf);
      stream.getTracks().forEach((t) => t.stop());
      void ctx.close();
    } };
  } catch { return simulate(); }
}
