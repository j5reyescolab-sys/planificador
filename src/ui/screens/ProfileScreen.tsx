import { useProfile } from '../../state/useProfile';
import { Button } from '../components/ui';
import { ScheduleSection } from './profile/ScheduleSection';
import { PreferencesSection } from './profile/PreferencesSection';
import { FixedSection } from './profile/FixedSection';
import { CategoriesSection } from './profile/CategoriesSection';
import { CapacitySection } from './profile/CapacitySection';
import { AppSection } from './profile/AppSection';
import { RemindersSection } from './profile/RemindersSection';
import { GoalsSection } from './profile/GoalsSection';

export function ProfileScreen() {
  const { profile, updateProfile, reset } = useProfile();
  const redo = () => void updateProfile({ onboarded: false });
  if (!profile) return null;
  const onReset = () => {
    if (confirm('¿Borrar todos tus datos de este dispositivo?')) void reset();
  };
  return (
    <div>
      <h1 className="mb-1 text-2xl font-semibold">Perfil</h1>
      <p className="mb-5 text-sm text-stone-500">
        Los cambios se guardan al momento en este dispositivo.
      </p>
      <section className="mb-5">
        <input className="w-full text-base" placeholder="Tu nombre" value={profile.name}
          onChange={(e) => void updateProfile({ name: e.target.value })} />
      </section>
      <CapacitySection />
      <GoalsSection />
      <ScheduleSection />
      <FixedSection />
      <PreferencesSection />
      <RemindersSection />
      <AppSection />
      <CategoriesSection />
      <div className="flex gap-2">
        <Button variant="ghost" onClick={redo}>Repetir configuración inicial</Button>
        <Button variant="danger" onClick={onReset}>Restablecer datos</Button>
      </div>
    </div>
  );
}
