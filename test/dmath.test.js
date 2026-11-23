// Deterministyczna matematyka (src/sim/core/dmath.js, decyzja z 23.11.2026): dokładność względem wartości
// poprawnie zaokrąglonych (tools/exact-math.mjs, BigInt) i przypadki szczególne.
import { describe, it, expect } from 'vitest';
import * as D from '../src/sim/core/dmath.js';
import * as X from '../tools/exact-math.mjs';

/** Deterministyczny generator siatki argumentów (LCG – tylko w teście). */
function grid(seed = 20261123) {
  let s = seed;
  return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
}

/** Największy błąd w ulp na liście argumentów. */
function maxUlp(fn, ref, args) {
  let worst = { ulp: 0, arg: null };
  for (const a of args) {
    const u = X.ulpDistance(fn(...a), ref(...a));
    if (u > worst.ulp) worst = { ulp: u, arg: a };
  }
  return worst;
}

const MAX_ULP = 2; // „rzędu 1–2 ulp” (decyzja z 23.11.2026); wynik pomiaru – w raporcie i w zrodla.md

describe('dmath – dokładność na siatce (wzorzec poprawnie zaokrąglony)', () => {
  const r = grid();
  const angles = [];
  for (let i = 0; i < 1500; i++) {
    angles.push([(r() - 0.5) * 20], [(r() - 0.5) * 800], [(r() - 0.5) * 2e6], [(r() - 0.5) * 1e-3]);
    const k = Math.floor((r() - 0.5) * 2000);
    angles.push([(k * Math.PI) / 2 + (r() - 0.5) * 1e-6]); // blisko wielokrotności π/2
  }
  // kursy w radianach (heading 0…360° · π/180) – jak w modelu lotu
  for (let d = 0; d < 360; d += 0.37) angles.push([(d * Math.PI) / 180]);

  it(`sin: ≤ ${MAX_ULP} ulp`, () => {
    const w = maxUlp(D.sin, X.exactSin, angles);
    expect(w.ulp, `argument ${w.arg}`).toBeLessThanOrEqual(MAX_ULP);
  });

  it(`cos: ≤ ${MAX_ULP} ulp`, () => {
    const w = maxUlp(D.cos, X.exactCos, angles);
    expect(w.ulp, `argument ${w.arg}`).toBeLessThanOrEqual(MAX_ULP);
  });

  it(`atan2: ≤ ${MAX_ULP} ulp (wszystkie ćwiartki, różne rzędy wielkości; atan2(a, g) jak w modelu)`, () => {
    const args = [];
    const mag = () => (r() - 0.5) * 10 ** Math.floor((r() - 0.5) * 20);
    for (let i = 0; i < 3000; i++) {
      const y = mag();
      const x = mag();
      if (y !== 0 && x !== 0) args.push([y, x]);
      args.push([(r() - 0.5) * 60, 9.81]);
    }
    for (const t of [0.125, 0.375, 0.625, 0.875, 1]) args.push([t, 1], [-t, 1], [t, -1], [1, t]); // granice przedziałów
    const w = maxUlp(D.atan2, X.exactAtan2, args);
    expect(w.ulp, `argument ${w.arg}`).toBeLessThanOrEqual(MAX_ULP);
  });

  it(`exp: ≤ ${MAX_ULP} ulp (−708…700; argumenty −dt/τ z modelu)`, () => {
    const args = [];
    for (let i = 0; i < 3000; i++) args.push([(r() - 0.5) * 1400], [-r() * 0.1], [(r() - 0.5) * 2]);
    for (const tau of [0.8, 0.5, 0.15, 0.12]) args.push([-(1 / 120) / tau]);
    const w = maxUlp(D.exp, X.exactExp, args.filter(([x]) => x > -708));
    expect(w.ulp, `argument ${w.arg}`).toBeLessThanOrEqual(MAX_ULP);
  });

  it(`hypot: ≤ ${MAX_ULP} ulp (także bardzo duże i bardzo małe)`, () => {
    const args = [];
    for (let i = 0; i < 3000; i++) {
      args.push([(r() - 0.5) * 40, (r() - 0.5) * 40]);
      const e = () => 10 ** Math.floor((r() - 0.5) * 560);
      args.push([(r() - 0.5) * e(), (r() - 0.5) * e()]);
    }
    const ok = args.filter(([a, b]) => [a, b].every((v) => v === 0 || (Math.abs(v) > 1e-280 && Math.abs(v) < 1e280)));
    const w = maxUlp(D.hypot, X.exactHypot, ok);
    expect(w.ulp, `argument ${w.arg}`).toBeLessThanOrEqual(MAX_ULP);
  });
});

describe('dmath – przypadki szczególne (jak Math.* wg ECMAScript)', () => {
  const same = (a, b) => expect(Object.is(a, b), `${a} ≠ ${b}`).toBe(true);

  it('0, −0, ±π, NaN, ±Infinity', () => {
    for (const x of [0, -0, Math.PI, -Math.PI, Math.PI / 2, -Math.PI / 2, NaN, Infinity, -Infinity]) {
      same(D.sin(x), Math.sin(x));
      same(D.cos(x), Math.cos(x));
      same(D.exp(x), Math.exp(x));
    }
  });

  it('atan2: zera ze znakiem, nieskończoności, NaN', () => {
    const pairs = [
      [0, 1], [-0, 1], [0, -1], [-0, -1], [0, 0], [-0, 0], [0, -0], [-0, -0], [1, 0], [-1, 0], [1, -0],
      [Infinity, Infinity], [-Infinity, Infinity], [Infinity, -Infinity], [-Infinity, -Infinity],
      [1, Infinity], [-1, Infinity], [1, -Infinity], [-1, -Infinity], [Infinity, 1], [-Infinity, -1],
      [NaN, 1], [1, NaN], [1e-300, 1e300], [-1e-300, 1e300], [1, 1], [-1, -1],
    ];
    for (const [y, x] of pairs) same(D.atan2(y, x), Math.atan2(y, x));
  });

  it('exp: przepełnienie i niedomiar', () => {
    same(D.exp(710), Infinity);
    same(D.exp(-746), 0);
    same(D.exp(709.7827128933841), Infinity); // tuż powyżej ln(największa liczba double)
    expect(D.exp(709.78)).toBe(X.exactExp(709.78));
    expect(D.exp(-745)).toBe(5e-324);
  });

  it('hypot: 0, nieskończoność wygrywa z NaN, brak przepełnienia', () => {
    same(D.hypot(0, 0), 0);
    same(D.hypot(-0, -0), 0);
    same(D.hypot(Infinity, NaN), Infinity);
    same(D.hypot(NaN, -Infinity), Infinity);
    same(D.hypot(NaN, 1), NaN);
    same(D.hypot(3, 4), 5);
    expect(D.hypot(1e308, 1e308)).toBe(X.exactHypot(1e308, 1e308));
    expect(D.hypot(1e-300, 1e-300)).toBe(X.exactHypot(1e-300, 1e-300));
  });

  it('duże kąty (np. narastający kurs): wynik skończony, |sin| ≤ 1, sin² + cos² ≈ 1, nieparzystość/parzystość', () => {
    for (const x of [1e9, 4e9, 1e12, 1e15, 1e20, 1e300, 1.7e308]) {
      const s = D.sin(x);
      const c = D.cos(x);
      expect(Math.abs(s)).toBeLessThanOrEqual(1);
      expect(Math.abs(c)).toBeLessThanOrEqual(1);
      expect(Math.abs(s * s + c * c - 1)).toBeLessThan(1e-15);
      same(D.sin(-x), -s);
      same(D.cos(-x), c);
    }
    // do 2^28·π (ok. 8,4·10^8) – pełna dokładność; dalej deterministycznie, z mniejszą dokładnością
    expect(D.DMATH_REDUCE_LIMIT).toBeGreaterThan(8e8);
    for (const x of [1e6, 1e8, 8e8]) {
      expect(X.ulpDistance(D.sin(x), X.exactSin(x))).toBeLessThanOrEqual(MAX_ULP);
      expect(X.ulpDistance(D.cos(x), X.exactCos(x))).toBeLessThanOrEqual(MAX_ULP);
    }
  });
});
