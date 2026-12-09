import { Field, Segmented } from '../../components/ui';
import type { StepProps } from './draft';

export function StepPrefs({ draft, set }: StepProps) {
  const p = draft.profile;
  const setP = (patch: Partial<typeof p>) => set({ ...draft, profile: { ...p, ...patch } });
  return (
    <div className="space-y-4">
      <Field label="Rindo más por la">
        <Segmented value={p.chronotype} onChange={(chronotype) => setP({ chronotype })}
          options={[['morning', 'Mañana'], ['neutral', 'Igual'], ['evening', 'Tarde']]} />
      </Field>
      <Field label="Prefiero bloques">
        <Segmented value={p.blockStyle} onChange={(blockStyle) => setP({ blockStyle })}
          options={[['long', 'Largos'], ['short', 'Cortos']]} />
      </Field>
      <Field label="Quiero un plan">
        <Segmented value={p.planningMode} onChange={(planningMode) => setP({ planningMode })}
          options={[['flexible', 'Flexible'], ['strict', 'Estricto']]} />
      </Field>
      <Field label={`Descanso entre actividades: ${p.breakMin} min`}>
        <input type="range" min={0} max={30} step={5} value={p.breakMin}
          onChange={(e) => setP({ breakMin: +e.target.value })} />
      </Field>
      <Field label={`Tiempo sin planificar: ${p.slackPercent} %`}>
        <input type="range" min={0} max={40} step={5} value={p.slackPercent}
          onChange={(e) => setP({ slackPercent: +e.target.value })} />
      </Field>
      <p className="rounded-xl bg-stone-100 p-3 text-xs text-stone-600 dark:bg-stone-800
        dark:text-stone-300">
        No se trata de hacer más cosas, sino de organizar mejor el tiempo sin dejar de
        disfrutar. Ese margen libre se respeta siempre.
      </p>
    </div>
  );
}
