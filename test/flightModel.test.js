import { describe, it, expect } from 'vitest';
import { FlightModel, resolveLimits, clipBody, DT, PHYS_HZ, LAND_ALT } from '../src/sim/flightModel.js';
import { PROFILES, gimbalProfiles } from '../src/profiles.js';
import { verticalFovFromDiagonal } from '../src/sim/optics.js';

const NONE = { roll: 0, pitch: 0, yaw: 0, throttle: 0, gimbal: 0 };
const input = (o) => ({ ...NONE, ...o });

/** Model w powietrzu na wysokości h (start + wznoszenie). */
function airborne(profile, mode = 'N', h = 20, opts = {}) {
  const m = new FlightModel({ profile, mode, ...opts });
  m.step(input({ throttle: 1 })); // start z ziemi
  m.pos.y = h;
  m.vel = { x: 0, y: 0, z: 0 };
  return m;
}

const run = (m, inp, seconds) => {
  for (let i = 0; i < Math.round(seconds * PHYS_HZ); i++) m.step(inp);
};
const hSpeed = (m) => Math.hypot(m.vel.x, m.vel.z);

describe('resolveLimits', () => {
  it('Mini4: A/N/S bez podziału na kierunki; A = górny limit N (ilustracyjne); brak trybu C', () => {
    const p = PROFILES.mini4pro;
    expect(resolveLimits(p, 'A')).toMatchObject({ forward: 12, backward: 12, sideways: 12, up: 5, down: 5, fallback: [] });
    expect(resolveLimits(p, 'N')).toMatchObject({ forward: 12, up: 5, down: 5 });
    expect(resolveLimits(p, 'S')).toMatchObject({ forward: 16, backward: 16, sideways: 16, up: 5, down: 5 });
    expect(() => resolveLimits(p, 'C')).toThrow(/Tryb C nie istnieje/);
    expect(() => resolveLimits(p, 'T')).toThrow(/Tryb T nie istnieje/);
  });

  it('4T: kierunkowe w S, brak danych w N → wartości S i flaga fallback', () => {
    const p = PROFILES.m4t;
    expect(resolveLimits(p, 'S')).toMatchObject({ forward: 21, backward: 18, sideways: 19, up: 10, down: 8, fallback: [] });
    const n = resolveLimits(p, 'N');
    expect(n).toMatchObject({ forward: 21, backward: 18, sideways: 19 });
    expect(n.fallback).toEqual(['horizontal', 'ascent', 'descent']);
  });

  it('4T T: 2,8 m/s we wszystkich kierunkach, pion wg N → brak danych N → S z flagą', () => {
    const t = resolveLimits(PROFILES.m4t, 'T');
    expect(t).toMatchObject({ forward: 2.8, backward: 2.8, sideways: 2.8, up: 10, down: 8 });
    expect(t.fallback).toEqual(['ascent', 'descent']);
  });

  it('4T T: pion bierze N, gdy N ma dane (bez flagi)', () => {
    const p = structuredClone(PROFILES.m4t);
    p.ascent.N = 4;
    p.descent.N = 3;
    expect(resolveLimits(p, 'T')).toMatchObject({ forward: 2.8, up: 4, down: 3, fallback: [] });
  });

  it('4T A: brak danych → S (ilustracyjne) z flagą', () => {
    const a = resolveLimits(PROFILES.m4t, 'A');
    expect(a).toMatchObject({ forward: 21, backward: 18, sideways: 19, up: 10, down: 8 });
    expect(a.fallback).toEqual(['horizontal', 'ascent', 'descent']);
  });

  it('M4T z akcesoriami: wznoszenie/opadanie 6 m/s', () => {
    expect(resolveLimits(PROFILES.m4t, 'S', { withAccessories: true })).toMatchObject({ up: 6, down: 6, forward: 21 });
    expect(resolveLimits(PROFILES.mini4pro, 'S', { withAccessories: true })).toMatchObject({ up: 5 }); // Mini nie ma flagi
  });
});

describe('clipBody', () => {
  const lim = { forward: 21, backward: 18, sideways: 19 };
  it('wewnątrz elipsy bez zmian, poza – rzut na elipsę', () => {
    expect(clipBody(10, 5, lim)).toEqual([10, 5]);
    const [f, r] = clipBody(21, 19, lim);
    expect(Math.hypot(f / 21, r / 19)).toBeCloseTo(1, 9);
    const [b] = clipBody(-30, 0, lim);
    expect(b).toBeCloseTo(-18, 9);
  });
});

describe('FlightModel – przycinanie prędkości', () => {
  it('Mini 4 Pro N: pełny drążek do przodu → 12 m/s, po przekątnej nie więcej niż 12', () => {
    const m = airborne(PROFILES.mini4pro, 'N');
    run(m, input({ pitch: 1 }), 10);
    expect(m.bodyVelocity().forward).toBeCloseTo(12, 3);
    const d = airborne(PROFILES.mini4pro, 'N');
    run(d, input({ pitch: 1, roll: 1 }), 10);
    expect(hSpeed(d)).toBeCloseTo(12, 3);
    expect(hSpeed(d)).toBeLessThanOrEqual(12 + 1e-9);
  });

  it('Mini4 S: 16 m/s; A: 12 m/s', () => {
    const s = airborne(PROFILES.mini4pro, 'S');
    run(s, input({ pitch: 1 }), 10);
    expect(hSpeed(s)).toBeCloseTo(16, 3);
    const a = airborne(PROFILES.mini4pro, 'A');
    run(a, input({ pitch: 1 }), 10);
    expect(hSpeed(a)).toBeCloseTo(12, 3);
  });

  it('4T T: pełny drążek do przodu i po przekątnej → 2,8 m/s', () => {
    const f = airborne(PROFILES.m4t, 'T');
    run(f, input({ pitch: 1 }), 10);
    expect(f.bodyVelocity().forward).toBeCloseTo(2.8, 3);
    const d = airborne(PROFILES.m4t, 'T');
    run(d, input({ pitch: -1, roll: 1 }), 10);
    expect(hSpeed(d)).toBeCloseTo(2.8, 3);
    expect(hSpeed(d)).toBeLessThanOrEqual(2.8 + 1e-9);
  });

  it('prędkość nigdy nie przekracza limitu w trakcie rozpędzania', () => {
    const m = airborne(PROFILES.mini4pro, 'S');
    for (let i = 0; i < 5 * PHYS_HZ; i++) {
      m.step(input({ pitch: 1, roll: -1 }));
      expect(hSpeed(m)).toBeLessThanOrEqual(16 + 1e-9);
    }
  });

  it('pionowo: Mini4 N wznoszenie 5, opadanie 5; Mini4 A 5', () => {
    const m = airborne(PROFILES.mini4pro, 'N', 200);
    run(m, input({ throttle: 1 }), 10);
    expect(m.vel.y).toBeCloseTo(5, 3);
    run(m, input({ throttle: -1 }), 10);
    expect(m.vel.y).toBeCloseTo(-5, 3);
    const a = airborne(PROFILES.mini4pro, 'A', 200);
    run(a, input({ throttle: 1 }), 10);
    expect(a.vel.y).toBeCloseTo(5, 3);
  });
});

describe('FlightModel – kierunkowe limity M4T (S)', () => {
  it('przód 21, tył 18, bok 19 m/s', () => {
    const f = airborne(PROFILES.m4t, 'S');
    run(f, input({ pitch: 1 }), 10);
    expect(f.bodyVelocity().forward).toBeCloseTo(21, 3);
    const b = airborne(PROFILES.m4t, 'S');
    run(b, input({ pitch: -1 }), 10);
    expect(b.bodyVelocity().forward).toBeCloseTo(-18, 3);
    const r = airborne(PROFILES.m4t, 'S');
    run(r, input({ roll: 1 }), 10);
    expect(r.bodyVelocity().right).toBeCloseTo(19, 3);
    const l = airborne(PROFILES.m4t, 'S');
    run(l, input({ roll: -1 }), 10);
    expect(l.bodyVelocity().right).toBeCloseTo(-19, 3);
  });

  it('po przekątnej (przód + bok) – na elipsie 21×19', () => {
    const m = airborne(PROFILES.m4t, 'S');
    run(m, input({ pitch: 1, roll: 1 }), 10);
    const v = m.bodyVelocity();
    expect(Math.hypot(v.forward / 21, v.right / 19)).toBeCloseTo(1, 3);
  });

  it('obrót o 90° przy 21 m/s do przodu → prędkość boczna nie przekracza 19', () => {
    const m = airborne(PROFILES.m4t, 'S');
    run(m, input({ pitch: 1 }), 10);
    m.heading += 90; // nagły obrót: dotychczasowy wektor prędkości jest teraz "w lewo"
    m.step(input());
    const v = m.bodyVelocity();
    expect(Math.hypot(v.forward / 21, v.right / 19)).toBeLessThanOrEqual(1 + 1e-9);
  });

  it('wznoszenie 10 m/s, z akcesoriami 6 m/s', () => {
    const m = airborne(PROFILES.m4t, 'S', 200);
    run(m, input({ throttle: 1 }), 10);
    expect(m.vel.y).toBeCloseTo(10, 3);
    const a = airborne(PROFILES.m4t, 'S', 200, { withAccessories: true });
    run(a, input({ throttle: 1 }), 10);
    expect(a.vel.y).toBeCloseTo(6, 3);
    run(a, input({ throttle: -1 }), 10);
    expect(a.vel.y).toBeCloseTo(-6, 3);
  });
});

describe('FlightModel – hamowanie do zawisu', () => {
  it('puszczone drążki → prędkość dokładnie 0, pozycja się zatrzymuje', () => {
    const m = airborne(PROFILES.mini4pro, 'S');
    run(m, input({ pitch: 1, roll: 0.5, throttle: 0.7, yaw: 0.4 }), 5);
    run(m, input(), 15);
    expect(m.vel).toEqual({ x: 0, y: 0, z: 0 });
    expect(m.yawRate).toBeCloseTo(0, 6);
    const p = { ...m.pos };
    run(m, input(), 1);
    expect(m.pos).toEqual(p);
    expect(Math.abs(m.tilt.pitch)).toBeLessThan(1e-3);
  });

  it('hamowanie ze stałą tauBrake (po τ zostaje ok. 1/e prędkości)', () => {
    const m = airborne(PROFILES.mini4pro, 'S');
    run(m, input({ pitch: 1 }), 10);
    const v0 = hSpeed(m);
    run(m, input(), m.params.tauBrake);
    expect(hSpeed(m) / v0).toBeCloseTo(Math.exp(-1), 2);
  });

  it('pochylenie wizualne nie przekracza maxTilt; przyspieszanie do przodu = nos w dół', () => {
    for (const prof of [PROFILES.mini4pro, PROFILES.m4t]) {
      const m = airborne(prof, 'S');
      m.step(input({ pitch: 1 }));
      m.step(input({ pitch: 1 }));
      expect(m.tilt.pitch).toBeLessThan(0);
      for (let i = 0; i < 3 * PHYS_HZ; i++) {
        m.step(input({ pitch: i % 60 < 30 ? 1 : -1, roll: 1 }));
        expect(Math.hypot(m.tilt.pitch, m.tilt.roll)).toBeLessThanOrEqual(prof.maxTiltDeg + 1e-9);
      }
    }
  });
});

describe('FlightModel – ziemia', () => {
  it('na starcie: wylądowany, drążki poziome ignorowane', () => {
    const m = new FlightModel({ profile: PROFILES.mini4pro });
    run(m, input({ pitch: 1, roll: 1, yaw: 1 }), 2);
    expect(m.landed).toBe(true);
    expect(m.pos).toEqual({ x: 0, y: 0, z: 0 });
    expect(m.heading).toBe(0);
  });

  it('opadanie z 10 m: wysokość nigdy < 0, lądowanie, prędkość 0', () => {
    const m = airborne(PROFILES.mini4pro, 'N', 10);
    let minY = Infinity;
    for (let i = 0; i < 6 * PHYS_HZ; i++) {
      m.step(input({ throttle: -1, pitch: 0.5 }));
      minY = Math.min(minY, m.pos.y);
    }
    expect(minY).toBeGreaterThanOrEqual(0);
    expect(m.landed).toBe(true);
    expect(m.pos.y).toBe(0);
    expect(m.vel).toEqual({ x: 0, y: 0, z: 0 });
  });

  it('poniżej 0,3 m z throttle w dół poziome drążki są wygaszane', () => {
    const m = airborne(PROFILES.mini4pro, 'N', LAND_ALT - 0.05);
    m.step(input({ throttle: -1, pitch: 1 }));
    expect(m.bodyVelocity().forward).toBe(0);
  });

  it('lekki throttle w dół przy ziemi (powyżej progu lądowania) – nie przebija ziemi, nie ląduje', () => {
    const m = airborne(PROFILES.mini4pro, 'N', 0.2);
    run(m, input({ throttle: -0.3 }), 3);
    expect(m.pos.y).toBe(0);
    expect(m.vel.y).toBe(0);
    expect(m.landed).toBe(false);
  });

  it('start: throttle w górę odrywa od ziemi', () => {
    const m = new FlightModel({ profile: PROFILES.mini4pro });
    run(m, input({ throttle: 1 }), 2);
    expect(m.landed).toBe(false);
    expect(m.pos.y).toBeGreaterThan(1);
  });

  it('reset wraca na punkt startu', () => {
    const m = airborne(PROFILES.mini4pro, 'S', 30);
    run(m, input({ pitch: 1, yaw: 1 }), 3);
    m.reset();
    expect(m.pos).toEqual({ x: 0, y: 0, z: 0 });
    expect(m.heading).toBe(0);
    expect(m.landed).toBe(true);
  });
});

describe('FlightModel – stały krok 120 Hz', () => {
  it('advance() wykonuje kroki 1/120 s niezależnie od podziału na klatki', () => {
    const a = airborne(PROFILES.mini4pro, 'S');
    const b = airborne(PROFILES.mini4pro, 'S');
    const inp = input({ pitch: 0.8, roll: -0.3, yaw: 0.5, throttle: 0.2 });
    expect(a.advance(inp, 1.0 / 4)).toBe(30);
    let n = 0;
    for (let i = 0; i < 15; i++) n += b.advance(inp, 1 / 60);
    expect(n).toBe(30);
    expect(b.pos.x).toBeCloseTo(a.pos.x, 9);
    expect(b.pos.z).toBeCloseTo(a.pos.z, 9);
    expect(b.heading).toBeCloseTo(a.heading, 9);
  });

  it('niepełny krok czeka w akumulatorze; długa przerwa jest ograniczona', () => {
    const m = airborne(PROFILES.mini4pro);
    expect(m.advance(input(), DT / 2)).toBe(0);
    expect(m.advance(input(), DT / 2)).toBe(1);
    expect(m.advance(input(), 5)).toBe(30); // MAX_FRAME_DT = 0.25 s
  });

  it('yaw: pełne wychylenie → yawRateDeg (90°/s ilustracyjnie), kurs 0..360', () => {
    const m = airborne(PROFILES.mini4pro);
    run(m, input({ yaw: 1 }), 3);
    expect(m.yawRate).toBeCloseTo(m.params.yawRateDeg, 3);
    run(m, input({ yaw: -1 }), 10);
    expect(m.heading).toBeGreaterThanOrEqual(0);
    expect(m.heading).toBeLessThan(360);
  });

  it('kurs 90° = lot na wschód (+x)', () => {
    const m = airborne(PROFILES.mini4pro, 'N');
    m.heading = 90;
    run(m, input({ pitch: 1 }), 5);
    expect(m.vel.x).toBeGreaterThan(11);
    expect(Math.abs(m.vel.z)).toBeLessThan(1e-9);
  });
});

describe('profile i optyka', () => {
  it('wartości ilustracyjne oznaczone verified: false, sprzeczny gimbal M4T też', () => {
    for (const p of Object.values(PROFILES)) {
      for (const k of ['yawRateDeg', 'tauAccel', 'tauBrake']) expect(p.verified[k]).toBe(false);
    }
    expect(PROFILES.m4t.verified.gimbalTilt).toBe(false);
    expect(PROFILES.m4t.notes.gimbalTilt).toMatch(/35 vs 70/);
  });

  it('gimbalProfiles() w formacie GimbalController', () => {
    expect(gimbalProfiles().mini4pro).toMatchObject({ pitchMin: -90, pitchMax: 60, maxRate: 100 });
    expect(gimbalProfiles().m4t).toMatchObject({ pitchMin: -90, pitchMax: 70, maxRate: 100 });
  });

  it('FOV po przekątnej → pionowy', () => {
    // aspekt 0 → pion = przekątna; 4:3 → tan(v/2) = tan(d/2)·3/5
    expect(verticalFovFromDiagonal(82.1, 0)).toBeCloseTo(82.1, 9);
    const v = verticalFovFromDiagonal(82.1, 4 / 3);
    expect(Math.tan((v * Math.PI) / 360)).toBeCloseTo(Math.tan((82.1 * Math.PI) / 360) * 0.6, 9);
  });
});
