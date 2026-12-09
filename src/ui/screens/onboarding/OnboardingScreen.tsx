import { useState } from 'react';
import { useProfile } from '../../../state/useProfile';
import { weekCapacity } from '../../../domain/availability';
import { checkFeasibility } from '../../../domain/feasibility';
import { Button } from '../../components/ui';
import type { Draft } from './draft';
import { StepWho } from './StepWho';
import { StepSchedule } from './StepSchedule';
import { StepGoals } from './StepGoals';
import { StepPrefs } from './StepPrefs';

const TITLES = ['Cuéntanos de ti', 'Tu horario', 'Tus objetivos', 'Cómo te gusta trabajar'];

/** Configuración inicial en 4 pasos. Se puede saltar; todo se edita luego en Perfil. */
export function OnboardingScreen() {
  const store = useProfile();
  const [step, setStep] = useState(0);
  const [draft, set] = useState<Draft>(() => ({
    profile: store.profile!, fixed: store.fixed, goals: store.goals,
  }));
  const feasibility = checkFeasibility(
    draft.profile, weekCapacity(draft.profile, draft.fixed), draft.goals, store.categories,
  );
  const blocked = step === 2 && !feasibility.ok;
  const last = step === TITLES.length - 1;
  const finish = () => void store.completeOnboarding(draft);

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 py-8">
      <div className="mb-6 flex items-center gap-1.5">
        {TITLES.map((t, i) => (
          <span key={t} className={`h-1.5 flex-1 rounded-full transition ${i <= step
            ? 'bg-stone-800 dark:bg-stone-200' : 'bg-stone-200 dark:bg-stone-800'}`} />
        ))}
      </div>
      <p className="text-xs text-stone-500">Paso {step + 1} de {TITLES.length}</p>
      <h1 className="mb-5 text-2xl font-semibold">{TITLES[step]}</h1>
      <div key={step} className="flex-1 animate-[fadein_.25s_ease-out]">
        {step === 0 && <StepWho draft={draft} set={set} />}
        {step === 1 && <StepSchedule draft={draft} set={set} />}
        {step === 2 && <StepGoals draft={draft} set={set} feasibility={feasibility} />}
        {step === 3 && <StepPrefs draft={draft} set={set} />}
      </div>
      {blocked && (
        <p className="mt-4 text-xs text-amber-700 dark:text-amber-300">
          Ajusta tus objetivos para que quepan en tu semana antes de continuar.
        </p>
      )}
      <div className="sticky bottom-0 mt-6 flex items-center gap-2 bg-stone-50 py-3
        dark:bg-stone-950">
        {step > 0
          ? <Button variant="ghost" onClick={() => setStep(step - 1)}>Atrás</Button>
          : <Button variant="ghost" onClick={finish}>Saltar</Button>}
        <div className="flex-1" />
        {last
          ? <Button onClick={finish}>Empezar</Button>
          : <Button onClick={() => !blocked && setStep(step + 1)}>
              {blocked ? 'No cabe todo' : 'Siguiente'}
            </Button>}
      </div>
    </div>
  );
}
