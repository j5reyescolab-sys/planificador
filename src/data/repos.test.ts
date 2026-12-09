import { categoryRepo, ensureSeed, fixedRepo, profileRepo, resetAll } from './repos';

describe('repos (IndexedDB)', () => {
  beforeEach(resetAll);

  it('siembra perfil y categorías una sola vez', async () => {
    await ensureSeed();
    expect((await profileRepo.get('me'))?.wakeTime).toBe('07:30');
    expect(await categoryRepo.all()).toHaveLength(10);
  });
  it('rechaza datos inválidos sin escribir', async () => {
    await expect(fixedRepo.put({
      id: 'x', title: '', categoryId: 'c', days: [], start: '9', end: '10:00', commuteMin: 0,
    })).rejects.toThrow();
    expect(await fixedRepo.all()).toHaveLength(0);
  });
  it('guarda y aplica valores por defecto', async () => {
    const f = await fixedRepo.put({
      id: 'f', title: 'Clase', categoryId: 'cat_study', days: [1], start: '10:00', end: '12:00',
    });
    expect(f.commuteMin).toBe(0);
    expect((await fixedRepo.get('f'))?.title).toBe('Clase');
  });
});
