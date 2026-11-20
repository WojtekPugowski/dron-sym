import { describe, it, expect } from 'vitest';
import {
  normalizeAxis,
  Calibration,
  CalibrationSession,
  DEFAULT_CALIBRATION,
  channelsToState,
  STORAGE_KEY,
} from '../src/input/calibration.js';

class MemStorage {
  constructor() {
    this.m = new Map();
  }
  getItem(k) {
    return this.m.has(k) ? this.m.get(k) : null;
  }
  setItem(k, v) {
    this.m.set(k, String(v));
  }
  removeItem(k) {
    this.m.delete(k);
  }
}

const throwing = {
  getItem() {
    throw new Error('SecurityError');
  },
  setItem() {
    throw new Error('QuotaExceeded');
  },
  removeItem() {
    throw new Error('SecurityError');
  },
};

describe('normalizeAxis', () => {
  const cfg = { min: 364, center: 1024, max: 1684, deadzone: 0, invert: false };

  it('min/center/max → -1/0/+1', () => {
    expect(normalizeAxis(364, cfg)).toBe(-1);
    expect(normalizeAxis(1024, cfg)).toBe(0);
    expect(normalizeAxis(1684, cfg)).toBe(1);
  });

  it('połówki liczone osobno (asymetryczny zakres)', () => {
    const c = { min: 400, center: 1000, max: 1200, deadzone: 0 };
    expect(normalizeAxis(700, c)).toBeCloseTo(-0.5);
    expect(normalizeAxis(1100, c)).toBeCloseTo(0.5);
  });

  it('przycina poza zakresem', () => {
    expect(normalizeAxis(100, cfg)).toBe(-1);
    expect(normalizeAxis(2000, cfg)).toBe(1);
  });

  it('deadzone zeruje okolice środka i przeskalowuje bez skoku', () => {
    const c = { ...cfg, deadzone: 0.1 };
    expect(normalizeAxis(1024 + 60, c)).toBe(0); // 0.0909 < 0.1
    expect(normalizeAxis(1684, c)).toBe(1);
    expect(normalizeAxis(1024 + 66 + 1, c)).toBeGreaterThan(0);
    expect(normalizeAxis(1024 + 66 + 1, c)).toBeLessThan(0.01);
  });

  it('invert', () => {
    expect(normalizeAxis(1684, { ...cfg, invert: true })).toBe(-1);
    expect(Object.is(normalizeAxis(1024, { ...cfg, invert: true }), -0)).toBe(false);
  });

  it('CAM: domyślny max 1660, większa strefa martwa (3%) niż drążki', () => {
    const cam = DEFAULT_CALIBRATION.CAM;
    expect(cam.max).toBe(1660);
    expect(cam.center).toBe(1024);
    expect(cam.deadzone).toBe(0.03);
    expect(cam.deadzone).toBeGreaterThan(DEFAULT_CALIBRATION.RX.deadzone);
    expect(normalizeAxis(1660, cam)).toBe(1);
    // kółko wraca np. na 1036 (12/636 = 1.9%) → 0
    expect(normalizeAxis(1036, cam)).toBe(0);
  });
});

describe('Calibration (localStorage)', () => {
  it('zapis i odczyt', () => {
    const s = new MemStorage();
    const a = new Calibration({ storage: s });
    a.set('RX', { invert: true, deadzone: 0.05 });
    const b = new Calibration({ storage: s });
    expect(b.axes.RX.invert).toBe(true);
    expect(b.axes.RX.deadzone).toBe(0.05);
    expect(b.axes.RY).toEqual(DEFAULT_CALIBRATION.RY);
  });

  it('ignoruje uszkodzone dane', () => {
    const s = new MemStorage();
    s.setItem(STORAGE_KEY, '{nie json');
    const c = new Calibration({ storage: s });
    expect(c.axes.CAM).toEqual(DEFAULT_CALIBRATION.CAM);
  });

  it('nie wywraca się, gdy storage rzuca wyjątki', () => {
    const c = new Calibration({ storage: throwing });
    expect(c.save()).toBe(false);
    expect(() => c.set('LX', { invert: true })).not.toThrow();
    expect(() => c.reset()).not.toThrow();
  });

  it('reset przywraca domyślne', () => {
    const s = new MemStorage();
    const c = new Calibration({ storage: s });
    c.set('LY', { min: 500 });
    c.reset();
    expect(c.axes.LY.min).toBe(364);
    expect(s.getItem(STORAGE_KEY)).toBeNull();
  });
});

describe('CalibrationSession', () => {
  it('zbiera min/max przez 10 s, potem przestaje', () => {
    let t = 0;
    const sess = new CalibrationSession({ now: () => t });
    sess.start();
    sess.sample({ RX: 1024, RY: 1024, LX: 1024, LY: 1024, CAM: 1024 });
    t = 3000;
    sess.sample({ RX: 370, RY: 1690, LX: 1024, LY: 1024, CAM: 1650 });
    t = 6000;
    sess.sample({ RX: 1680, RY: 360, LX: 1024, LY: 1024, CAM: 380 });
    expect(sess.progress).toBeCloseTo(0.6);
    expect(sess.done).toBe(false);
    t = 10000;
    expect(sess.done).toBe(true);
    sess.sample({ RX: 0 }); // po czasie – ignorowane
    const r = sess.result();
    expect(r.RX).toEqual({ min: 370, max: 1680 });

    const cal = new Calibration({ storage: new MemStorage() });
    const skipped = cal.applySession(r);
    expect(skipped).toEqual(['LX', 'LY']); // nie ruszane – zostają domyślne
    expect(cal.axes.RX).toMatchObject({ min: 370, center: 1024, max: 1680 });
    expect(cal.axes.CAM).toMatchObject({ min: 380, max: 1650 });
    expect(cal.axes.LX.min).toBe(364);
  });
});

describe('channelsToState (Mode 2)', () => {
  it('RX→roll, RY→pitch, LX→yaw, LY→throttle, CAM→gimbal', () => {
    expect(channelsToState({ RX: 0.1, RY: 0.2, LX: 0.3, LY: 0.4, CAM: 0.5 })).toEqual({
      roll: 0.1,
      pitch: 0.2,
      yaw: 0.3,
      throttle: 0.4,
      gimbal: 0.5,
    });
  });
});
