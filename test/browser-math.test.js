// Scenariusz „jak w przeglądarce” (błąd z testu ręcznego P3, krok 14 – 23.11.2026): lot nagrany w Chrome nie
// odtwarzał się w Node, bo Math.sin/cos/atan2 różnią się w ostatnim bicie między silnikami. Test nagrywa ten sam
// lot przy różnych wariantach funkcji Math.* (natywne Node, zaburzone o ±1 ulp, poprawnie zaokrąglone – jak
// w Chrome) i odtwarza każdy dziennik przy każdym wariancie: skróty wszystkich próbek i skrót końcowy muszą być
// identyczne. Przechodzi tylko wtedy, gdy symulacja nie korzysta z Math.* (src/sim/core/dmath.js).
import { describe, it, expect } from 'vitest';
import { PROFILES } from '../src/profiles.js';
import { PHYS_HZ } from '../src/sim/flightModel.js';
import { exportLog, importLog } from '../src/sim/core/flightLog.js';
import { replay } from '../src/sim/core/loop.js';
import { FlightSession, gimbalFromLog } from '../src/sim/session.js';
import * as X from '../tools/exact-math.mjs';

const FNS = ['sin', 'cos', 'tan', 'atan', 'atan2', 'exp', 'hypot', 'pow'];
const NATIVE = Object.fromEntries(FNS.map((k) => [k, Math[k]]));
const nudged = (n) => Object.fromEntries(FNS.map((k) => [k, (...a) => X.nudgeUlp(NATIVE[k](...a), n)]));
const VARIANTS = {
  'natywne (Node)': {},
  'zaburzone +1 ulp': nudged(1),
  'zaburzone −1 ulp': nudged(-1),
  'poprawnie zaokrąglone (jak Chrome)': { sin: X.exactSin, cos: X.exactCos, atan2: X.exactAtan2, exp: X.exactExp, hypot: X.exactHypot },
};

/** Uruchamia fn z podmienionymi funkcjami Math.*; przywraca natywne także po błędzie. */
function withMath(variant, fn) {
  Object.assign(Math, NATIVE, variant);
  try {
    return fn();
  } finally {
    Object.assign(Math, NATIVE);
  }
}

/**
 * Lot jak w teście ręcznym (dziennik ~/lot-p3.json): „4T” z akcesoriami, pozycja F = T, zmienny czas klatki,
 * start, lot do przodu, S, F (T/A kilka razy w locie), obroty, gimbal R/F i tryb „kąt”, lądowanie, ponowny
 * start i lądowanie. Zwraca dziennik (tekst JSON) i kąt gimbala w chwili zakończenia.
 */
function recordFlight() {
  const s = new FlightSession({ profiles: PROFILES });
  s.start({ profileId: 'm4t', flightCategory: 'otwarta', seed: 4294747078, fPosition: 'T', withAccessories: true });
  let lcg = 7;
  const rnd = () => (lcg = (lcg * 1103515245 + 12345) % 2147483648) / 2147483648;
  const done = new Set();
  const at = (sec, key, fn) => {
    if (s.loop.tick / PHYS_HZ >= sec && !done.has(key)) {
      done.add(key);
      fn();
    }
  };
  let landedAgain = false;
  while (s.loop.tick < 52 * PHYS_HZ) {
    const sec = s.loop.tick / PHYS_HZ;
    const input = { throttle: 0, pitch: 0, yaw: 0, roll: 0, gimbal: 0 };
    if (sec > 1 && sec < 6) input.throttle = 1;
    if (sec > 5.5 && sec < 7.5) input.yaw = -1;
    if (sec > 9 && sec < 29) input.pitch = 1;
    if (sec > 19.5 && sec < 21) input.yaw = -1;
    if (sec > 22 && sec < 22.6) input.yaw = 1;
    if (sec > 23 && sec < 25) input.gimbal = 1;
    if (sec > 25.5 && sec < 26.5) input.gimbal = -1;
    if (sec > 29 && sec < 36) input.roll = sec < 32 ? -1 : 1;
    if (sec > 36 && sec < 44 && !landedAgain) input.throttle = -1;
    if (sec > 44 && sec < 45.2) input.throttle = 1;
    if (sec > 45.5) input.throttle = -1;
    if (sec > 44 && !s.loop.model.landed) landedAgain = true;
    at(9.85, 'swS', () => s.loop.setSwitch('S'));
    at(11, 'swF', () => s.loop.setSwitch('F'));
    at(15.5, 'fA', () => s.setFPosition('A'));
    at(16.7, 'fT', () => s.setFPosition('T'));
    at(17.9, 'fA2', () => s.setFPosition('A'));
    at(18.8, 'fT2', () => s.setFPosition('T'));
    at(24, 'gAngle', () => s.setGimbalMode('angle'));
    at(27.9, 'fA3', () => s.setFPosition('A'));
    at(33, 'swN', () => s.loop.setSwitch('N'));
    const r = rnd();
    s.advance(r < 0.03 ? 0.4 : 0.004 + r * 0.03, input); // zwykłe klatki 4–34 ms, czasem przerwa > 0,25 s
  }
  const pitch = s.gimbal.pitch;
  const log = s.finish({ savedAt: '2026-11-23T12:00:00.000Z' });
  return { json: exportLog(log), pitch };
}

describe('Chrome = Node: lot nagrany i odtworzony przy różnych wariantach Math.*', () => {
  const recordings = Object.fromEntries(Object.entries(VARIANTS).map(([name, v]) => [name, withMath(v, recordFlight)]));
  const ref = importLog(recordings['natywne (Node)'].json);

  it('scenariusz zawiera to, co dziennik z testu ręcznego (dwa starty, F/N/S, T/A w locie, gimbal)', () => {
    expect(ref.events.filter((e) => e.type === 'lot.start')).toHaveLength(2);
    expect(ref.events.filter((e) => e.type === 'lot.przyziemienie')).toHaveLength(2);
    expect(ref.settings.filter((e) => e.key === 'fPosition').length).toBeGreaterThanOrEqual(5);
    expect(ref.settings.some((e) => e.key === 'switchPos' && e.value === 'S')).toBe(true);
    expect(ref.inputs.some((e) => e.frame.gimbal !== 0)).toBe(true);
    expect(ref.samples.length).toBeGreaterThan(40);
  });

  it('nagranie: identyczne skróty wszystkich próbek, skrót końcowy i kąt gimbala w każdym wariancie', () => {
    for (const [name, rec] of Object.entries(recordings)) {
      const log = importLog(rec.json);
      expect(log.samples.map((s) => s.hash), name).toEqual(ref.samples.map((s) => s.hash));
      expect(log.end.hash, name).toBe(ref.end.hash);
      expect(rec.pitch, name).toBe(recordings['natywne (Node)'].pitch);
    }
  });

  it('odtworzenie każdego dziennika przy każdym wariancie: bez rozbieżności', () => {
    for (const [recName, rec] of Object.entries(recordings)) {
      for (const [repName, v] of Object.entries(VARIANTS)) {
        const r = withMath(v, () => replay(importLog(rec.json), { profiles: PROFILES }));
        expect(r.mismatches, `nagranie: ${recName}, odtworzenie: ${repName}`).toEqual([]);
        expect(r.finalHash).toBe(ref.end.hash);
        expect(withMath(v, () => gimbalFromLog(importLog(rec.json)))).toBe(rec.pitch);
      }
    }
  });
});
