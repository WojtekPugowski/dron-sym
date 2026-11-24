// P4 etap 1: łączenie stanu urządzenia ze stanem ekranu (src/input/combine.js).
import { describe, it, expect } from 'vitest';
import { combineInputs } from '../src/input/combine.js';

describe('combineInputs', () => {
  it('drążki i gimbal tylko z urządzenia; ekran nie zmienia innych osi', () => {
    const dev = { roll: 0.1, pitch: -0.2, yaw: 0.3, throttle: -0.4, gimbal: 0.5, zoom: 0 };
    expect(combineInputs(dev, { zoom: 0, roll: 1, gimbal: -1 })).toEqual(dev);
  });

  it('zoom: wygrywa wartość większa co do modułu', () => {
    expect(combineInputs({ zoom: 0.3 }, { zoom: -1 }).zoom).toBe(-1);
    expect(combineInputs({ zoom: -0.9 }, { zoom: 0.5 }).zoom).toBe(-0.9);
    expect(combineInputs({ zoom: 0.4 }, {}).zoom).toBe(0.4);
    expect(combineInputs({}, { zoom: 1 }).zoom).toBe(1);
  });

  it('zoom: przy równym module – ekran', () => {
    expect(combineInputs({ zoom: 1 }, { zoom: -1 }).zoom).toBe(-1);
  });

  it('brakujące pola, NaN, −0 → 0; wartości przycięte do −1…1', () => {
    const s = combineInputs({ roll: NaN, pitch: -0, yaw: 3, throttle: -2 }, { zoom: Infinity });
    expect(s).toEqual({ roll: 0, pitch: 0, yaw: 1, throttle: -1, gimbal: 0, zoom: 0 });
    expect(Object.is(s.pitch, -0)).toBe(false);
    expect(combineInputs()).toEqual({ roll: 0, pitch: 0, yaw: 0, throttle: 0, gimbal: 0, zoom: 0 });
    expect(combineInputs(null, null).zoom).toBe(0);
  });

  it('RC-N1 (bez zoomu) + przyciski ekranowe → zoom z ekranu', () => {
    const rc = { roll: 0, pitch: 0, yaw: 0, throttle: 0, gimbal: 0.2, zoom: 0 };
    expect(combineInputs(rc, { zoom: 1 })).toEqual({ ...rc, zoom: 1 });
  });
});
