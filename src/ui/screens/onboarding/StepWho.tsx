import { PRESETS, type Persona } from '../../../domain/presets';
import { buildFromPreset } from '../../../domain/applyPreset';
import type { StepProps } from './draft';

export function StepWho({ draft, set }: StepProps) {
  const choose = (persona: Persona) => {
    const built = buildFromPreset(draft.profile, persona);
    set({ ...built, profile: { ...built.profile, name: draft.profile.name } });
  };
  return (
    <div className="space-y-4">
      <input className="w-full text-base" placeholder="¿Cómo te llamas? (opcional)"
        value={draft.profile.name}
        onChange={(e) => set({ ...draft, profile: { ...draft.profile, name: e.target.value } })} />
      <p className="text-sm text-stone-500">
        Elige el perfil que más se parece a tu día. Es solo un punto de partida: lo
        ajustarás en los siguientes pasos.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {(Object.keys(PRESETS) as Persona[]).map((k) => {
          const p = PRESETS[k];
          const on = draft.profile.persona === k;
          return (
            <button key={k} type="button" onClick={() => choose(k)}
              className={`rounded-2xl border p-4 text-left transition ${on
                ? 'border-stone-800 bg-white shadow-sm dark:border-stone-200 dark:bg-stone-900'
                : 'border-stone-200 hover:border-stone-400 dark:border-stone-800'}`}>
              <div className="text-2xl">{p.icon}</div>
              <div className="mt-1 font-medium">{p.label}</div>
              <div className="text-xs text-stone-500">{p.description}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
