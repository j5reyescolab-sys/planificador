import { buildFromPreset } from './applyPreset';
import { defaultCategories, defaultProfile } from './defaults';
import { planWithRelief } from './relax';

const cats = defaultCategories();

describe('recortar la semana si no cabe', () => {
  const b = buildFromPreset(defaultProfile(), 'freelancer');
  const input = (goals = b.goals) => ({ ...b, goals, tasks: [], events: [], categories: cats,
    weekStart: '2026-12-07', now: { date: '2026-12-07', minute: 0 }, keep: [] });

  it('recorta lo flexible hasta que quepa y no toca lo imprescindible', () => {
    const extra = { ...b.goals[0], id: 'x', title: 'Extra', minutesPerSession: 480,
      sessionsPerWeek: 7, essential: false, protected: false };
    const r = planWithRelief(input([...b.goals, extra]), cats);
    expect(r.result.status).toBe('ok');
    expect(r.notes.some((n) => n.includes('«Extra»'))).toBe(true);
    for (const g of b.goals.filter((x) => x.essential || x.protected)) {
      expect(r.notes.some((n) => n.includes(`«${g.title}»`))).toBe(false);
    }
  });
  it('si cabe, no recorta nada', () => {
    expect(planWithRelief(input(), cats).notes).toEqual([]);
  });
});
