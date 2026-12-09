import { useProfile } from './useProfile';
import { buildFromPreset } from '../domain/applyPreset';
import { resetAll } from '../data/repos';

describe('useProfile', () => {
  beforeEach(async () => { await resetAll(); await useProfile.getState().load(); });

  it('completa el onboarding con un perfil base y lo persiste', async () => {
    const s = useProfile.getState();
    expect(s.profile?.onboarded).toBe(false);
    await s.completeOnboarding(buildFromPreset(s.profile!, 'employee'));
    await useProfile.getState().load(); // relee de IndexedDB
    const after = useProfile.getState();
    expect(after.profile?.onboarded).toBe(true);
    expect(after.profile?.persona).toBe('employee');
    expect(after.fixed).toHaveLength(1);
    expect(after.goals.length).toBeGreaterThan(3);
  });
  it('repetir el onboarding reemplaza fijos y objetivos', async () => {
    const s = useProfile.getState();
    await s.completeOnboarding(buildFromPreset(s.profile!, 'employee'));
    await useProfile.getState().completeOnboarding(
      buildFromPreset(useProfile.getState().profile!, 'custom'));
    expect(useProfile.getState().fixed).toHaveLength(0);
    expect(useProfile.getState().goals).toHaveLength(0);
  });
});
