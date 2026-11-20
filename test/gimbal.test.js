import { describe, it, expect } from 'vitest';
import { GimbalController, isProfileComplete } from '../src/input/gimbal.js';
import { GIMBAL } from '../src/config.js';

const profiles = {
  p: { label: 'p', unit: '', pitchMin: -2, pitchMax: 1, maxRate: 0.5 },
  empty: { label: 'e', unit: '°', pitchMin: null, pitchMax: null, maxRate: null },
};

describe('GimbalController', () => {
  it('domyślny tryb to "prędkość"', () => {
    expect(GIMBAL.defaultMode).toBe('rate');
    expect(new GimbalController().mode).toBe('rate');
  });

  it('rate: całkuje w czasie i przycina do limitów', () => {
    const g = new GimbalController({ profile: 'p', profiles, maxDt: 1 });
    g.update(1, 1); // +0.5
    expect(g.pitch).toBeCloseTo(0.5);
    g.update(1, 1); // 1.0
    g.update(1, 1); // przycięte do 1
    expect(g.pitch).toBe(1);
    g.update(0, 1); // kółko w spoczynku → pitch stoi
    expect(g.pitch).toBe(1);
    for (let i = 0; i < 10; i++) g.update(-1, 1);
    expect(g.pitch).toBe(-2);
    expect(g.rate).toBe(-1);
  });

  it('rate: krok czasu ograniczony przez maxDt', () => {
    const g = new GimbalController({ profile: 'p', profiles, maxDt: 0.1 });
    g.update(1, 5);
    expect(g.pitch).toBeCloseTo(0.05);
  });

  it('angle: położenie kółka → kąt liniowo w [min, max]', () => {
    const g = new GimbalController({ mode: 'angle', profile: 'p', profiles });
    expect(g.update(-1, 0.016)).toBe(-2);
    expect(g.update(1, 0.016)).toBe(1);
    expect(g.update(0, 0.016)).toBeCloseTo(-0.5);
  });

  it('profile Mini 4 Pro / M4T to placeholdery – kontroler zgłasza błąd zamiast zgadywać', () => {
    for (const name of ['mini4pro', 'm4t']) {
      expect(isProfileComplete(GIMBAL.profiles[name])).toBe(false);
      const g = new GimbalController({ profile: name });
      expect(g.error).toMatch(/niekompletny/);
      expect(g.update(1, 0.1)).toBe(0);
    }
  });

  it('nieznany tryb rzuca wyjątek', () => {
    const g = new GimbalController({ profile: 'p', profiles });
    expect(() => g.setMode('xyz')).toThrow();
  });
});
