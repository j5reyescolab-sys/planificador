import { awakeMin, sleepMin, spanMin, toHHMM, toMin } from './time';

describe('time', () => {
  it('convierte HH:MM ↔ minutos', () => {
    expect(toMin('07:30')).toBe(450);
    expect(toHHMM(450)).toBe('07:30');
    expect(toHHMM(-30)).toBe('23:30');
  });
  it('calcula tramos que cruzan la medianoche', () => {
    expect(spanMin('09:00', '17:00')).toBe(480);
    expect(spanMin('22:00', '02:00')).toBe(240);
    expect(sleepMin('23:30', '07:30')).toBe(480);
    expect(awakeMin('07:30', '23:30')).toBe(960);
  });
});
