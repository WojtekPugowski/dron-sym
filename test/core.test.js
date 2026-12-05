import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PROFILES } from '../src/profiles.js';
import { FlightModel, DT, PHYS_HZ } from '../src/sim/flightModel.js';
import { createRng } from '../src/sim/core/rng.js';
import { EventBus, EVENT_TYPES } from '../src/sim/core/events.js';
import { validateCommand } from '../src/sim/core/commands.js';
import { FixedStepClock } from '../src/sim/core/clock.js';
import { stateHash, fnv1a32, FNV_OFFSET } from '../src/sim/core/hash.js';
import { exportLog, importLog, LOG_FORMAT } from '../src/sim/core/flightLog.js';
import { SimLoop, replay, normalizeFrame, MODE_CHANGE_WAYS } from '../src/sim/core/loop.js';
import { createMemoryTransportPair, bridgeLoop } from '../src/sim/core/transport.js';

const base = { profiles: PROFILES, profileId: 'm4t', flightCategory: 'otwarta' };

/** Deterministyczny scenariusz wejść: start, wznoszenie, lot do przodu z obrotem, opadanie, lądowanie. */
function scriptedInput(tick) {
  const s = tick / PHYS_HZ;
  if (s < 3) return { throttle: 1 };
  if (s < 8) return { pitch: 0.8, yaw: 0.3, roll: Math.sin(s) * 0.4 };
  if (s < 10) return { pitch: -1 };
  return { throttle: -1 };
}

/** Polecenie testowe, które zużywa losowość (stan generatora jest w skrócie). */
const testHandlers = {
  'otoczenie.wiatr': (args, loop) => {
    if (!Number.isFinite(args.speed)) return 'prędkość wiatru musi być liczbą';
    loop.rng.next();
  },
};

function record(seed, { ticks = 16 * PHYS_HZ, extras = true } = {}) {
  const loop = new SimLoop({ ...base, seed, handlers: testHandlers });
  for (let t = 1; t <= ticks; t++) {
    if (extras && t === 200) loop.setSwitch('S');
    if (extras && t === 400) loop.enqueue({ v: 1, id: 'w1', source: 'instruktor', cmd: 'otoczenie.wiatr', args: { speed: 5, dirDeg: 90 } });
    if (extras && t === 401) loop.enqueue({ v: 1, id: 'x1', source: 'instruktor', cmd: 'nie.istnieje', args: {} });
    if (extras && t === 600) loop.setParams({ tauBrake: 0.7 });
    if (extras && t === 900) loop.enqueue({ v: 1, id: 'w2', source: 'scenariusz', cmd: 'otoczenie.wiatr', at: 10, args: { speed: 2 } });
    loop.stepTick(scriptedInput(t));
  }
  loop.finish();
  return loop;
}

describe('generator z ziarnem (xorshift32)', () => {
  it('to samo ziarno → ta sama sekwencja, inne ziarno → inna', () => {
    const a = createRng(42), b = createRng(42), c = createRng(43);
    const sa = Array.from({ length: 50 }, () => a.next());
    expect(Array.from({ length: 50 }, () => b.next())).toEqual(sa);
    expect(Array.from({ length: 50 }, () => c.next())).not.toEqual(sa);
    expect(sa.every((x) => x >= 0 && x < 1)).toBe(true);
  });
  it('ziarno 0 (także 2^32) – odrzucone z przyczyną; ziarno niecałkowite – błąd', () => {
    expect(() => createRng(0)).toThrow(/Ziarno 0 jest niedozwolone/);
    expect(() => createRng(2 ** 32)).toThrow(/Ziarno 0/);
    expect(() => new SimLoop({ ...base, seed: 0 })).toThrow(/Ziarno 0/);
    expect(() => createRng(1.5)).toThrow(/całkowitą/);
    expect(createRng(4294967295).nextUint()).not.toBe(0);
  });
  it('wartość kontrolna xorshift32(13,17,5) dla stanu 1 = 270369', () => {
    // 1 ^ (1<<13) = 8193; ^ (8193>>>17) = 8193; ^ (8193<<5) = 8193 ^ 262176 = 270369
    expect(createRng(1).nextUint()).toBe(270369);
  });
});

describe('szyna zdarzeń', () => {
  it('kolejność (t, seq), dostarczenie po flush, kopie zamrożone, błąd subskrybenta nie przerywa', () => {
    const bus = new EventBus();
    const got = [];
    bus.subscribe(() => { throw new Error('zły subskrybent'); });
    bus.subscribe((e) => got.push(e));
    bus.setTick(3);
    bus.emit('lot.start', { a: 1 });
    bus.emit('tryb.zmiana', { z: 'N', do: 'S' });
    expect(got).toHaveLength(0);
    const batch = bus.flush();
    expect(batch.map((e) => [e.t, e.seq, e.type])).toEqual([[3, 0, 'lot.start'], [3, 1, 'tryb.zmiana']]);
    expect(got.map((e) => e.seq)).toEqual([0, 1]);
    expect(Object.isFrozen(got[0].data)).toBe(true);
    expect(() => { got[0].data.a = 2; }).toThrow();
    expect(batch[0].data.a).toBe(1);
    expect(bus.subscriberErrors).toHaveLength(2);
  });
  it('nieznany typ zdarzenia – błąd; lista typów zawiera sytuacje awaryjne', () => {
    expect(() => new EventBus().emit('nie.ma')).toThrow(/Nieznany typ/);
    expect(EVENT_TYPES).toContain('awaria.start');
  });
});

describe('polecenia', () => {
  it('walidacja formatu z przyczyną po polsku', () => {
    expect(validateCommand({ v: 1, id: 'a', source: 'instruktor', cmd: 'otoczenie.wiatr', args: {} })).toBeNull();
    expect(validateCommand({ v: 2, id: 'a', source: 'instruktor', cmd: 'otoczenie.wiatr', args: {} })).toMatch(/wersja/);
    expect(validateCommand({ v: 1, id: 'a', source: 'ktoś', cmd: 'otoczenie.wiatr', args: {} })).toMatch(/źródło/);
    expect(validateCommand({ v: 1, id: 'a', source: 'system', cmd: 'otoczenie.wiatr', args: {}, after: 3 })).toMatch(/P1/);
  });
  it('polecenie bez obsługi w P1 → polecenie.odrzucone; z obsługą → przyjete + wykonane', () => {
    const loop = new SimLoop({ ...base, seed: 1, handlers: testHandlers });
    loop.enqueue({ v: 1, id: 'g', source: 'instruktor', cmd: 'otoczenie.gnss', args: { satellites: 3 } });
    loop.enqueue({ v: 1, id: 'w', source: 'instruktor', cmd: 'otoczenie.wiatr', args: { speed: 3 } });
    loop.stepTick({});
    const types = loop.log.events.filter((e) => e.t === 1).map((e) => [e.type, e.data.id]);
    expect(types).toEqual([['polecenie.odrzucone', 'g'], ['polecenie.przyjete', 'w'], ['polecenie.wykonane', 'w']]);
    expect(loop.log.events.find((e) => e.type === 'polecenie.odrzucone').data.przyczyna).toMatch(/nieobsługiwane/);
  });
  it('`at` [s] → numer kroku', () => {
    const loop = new SimLoop({ ...base, seed: 1, handlers: testHandlers });
    loop.enqueue({ v: 1, id: 'w', source: 'scenariusz', cmd: 'otoczenie.wiatr', at: 0.5, args: { speed: 1 } });
    for (let i = 0; i < 70; i++) loop.stepTick({});
    expect(loop.log.events.find((e) => e.type === 'polecenie.przyjete').t).toBe(60);
  });
});

describe('zegar stałokrokowy', () => {
  it('akumulator: 1 s → 120 kroków niezależnie od podziału klatek; limit nadrabiania', () => {
    const a = new FixedStepClock({ hz: 120, maxFrameDt: 0.25 });
    let n = 0;
    for (let i = 0; i < 60; i++) n += a.advance(1 / 60);
    expect(n).toBe(120);
    const b = new FixedStepClock({ hz: 120, maxFrameDt: 0.25 });
    expect(b.advance(5)).toBe(30);
  });
});

describe('pętla – determinizm i odtwarzanie', () => {
  it('to samo ziarno + te same wejścia → ten sam skrót (także każdej próbki)', () => {
    const a = record(7), b = record(7);
    expect(a.log.end.hash).toBe(b.log.end.hash);
    expect(a.log.samples.map((s) => s.hash)).toEqual(b.log.samples.map((s) => s.hash));
    expect(a.log.events).toEqual(b.log.events);
  });

  it('inne ziarno → inny przebieg losowości i inny skrót', () => {
    const a = record(7), b = record(8);
    expect(a.rng.getState()).not.toBe(b.rng.getState());
    expect(a.log.end.hash).not.toBe(b.log.end.hash);
    // fizyka w P1 nie używa losowości – pozycja taka sama
    expect(a.model.pos).toEqual(b.model.pos);
  });

  it('nagranie → odtworzenie → identyczny skrót końcowy i próbki, te same zdarzenia', () => {
    const rec = record(12345);
    const { finalHash, mismatches, loop } = replay(rec.log, { profiles: PROFILES, handlers: testHandlers });
    expect(mismatches).toEqual([]);
    expect(finalHash).toBe(rec.log.end.hash);
    expect(loop.log.events).toEqual(rec.log.events);
    expect(loop.log.samples).toEqual(rec.log.samples);
  });

  it('eksport → import → odtworzenie bez strat', () => {
    const rec = record(99);
    const text = exportLog(rec.log, { savedAt: '2026-11-22T12:00:00Z' });
    const back = importLog(text);
    expect(back.meta.savedAt).toBe('2026-11-22T12:00:00Z');
    expect({ ...back, meta: { ...back.meta, savedAt: null } }).toEqual(rec.log);
    const { finalHash, mismatches } = replay(back, { profiles: PROFILES, handlers: testHandlers });
    expect(mismatches).toEqual([]);
    expect(finalHash).toBe(rec.log.end.hash);
  });

  it('nagłówek dziennika: format, ziarno, profil, kategoria, wersja aplikacji', () => {
    const { meta, format } = new SimLoop({ ...base, seed: 5 }).log;
    expect(format).toBe(LOG_FORMAT);
    expect(meta).toMatchObject({ seed: 5, hz: 120, appVersion: '1.0.0', savedAt: null, exercise: { profileId: 'm4t', flightCategory: 'otwarta' } });
  });

  it('pusty dziennik: eksport/import i odtworzenie do stanu początkowego', () => {
    const loop = new SimLoop({ ...base, seed: 3, flightCategory: 'szczegolna' });
    loop.finish();
    expect(loop.log.inputs).toEqual([]);
    expect(loop.log.events.map((e) => e.type)).toEqual(['sesja.start', 'sesja.koniec']);
    const back = importLog(exportLog(loop.log));
    const { finalHash } = replay(back, { profiles: PROFILES });
    expect(finalHash).toBe(loop.log.end.hash);
    expect(back.meta.exercise.flightCategory).toBe('szczegolna');
  });

  it('import: błędy po polsku', () => {
    expect(() => importLog('{')).toThrow(/JSON/);
    expect(() => importLog('{"format":5}')).toThrow(/formatu dziennika/);
  });

  it('zapis wejść tylko przy zmianie; −0 i NaN → 0', () => {
    const loop = new SimLoop({ ...base, seed: 1 });
    for (let i = 0; i < 10; i++) loop.stepTick({ throttle: 0.2 });
    loop.stepTick({ throttle: 0.3 });
    expect(loop.log.inputs.map((e) => e.t)).toEqual([1, 11]);
    expect(normalizeFrame({ pitch: -0, roll: NaN }).pitch).toBe(0);
    expect(Object.is(normalizeFrame({ pitch: -0 }).pitch, 0)).toBe(true);
  });

  it('zdarzenia z obserwacji stanu: lot.start, tryb.zmiana, lot.przyziemienie', () => {
    const types = record(1).log.events.map((e) => e.type);
    expect(types).toContain('lot.start');
    expect(types).toContain('tryb.zmiana');
    expect(types).toContain('lot.przyziemienie');
    expect(types).toContain('ustawienia.zmiana');
  });

  it('fizyka bez zmian: pętla daje ten sam stan co bezpośrednie model.step', () => {
    const loop = new SimLoop({ ...base, seed: 1 });
    const m = new FlightModel({ profile: PROFILES.m4t, mode: 'N' });
    for (let t = 1; t <= 12 * PHYS_HZ; t++) {
      loop.stepTick(scriptedInput(t));
      m.step(normalizeFrame(scriptedInput(t)), DT);
    }
    expect(loop.model.pos).toEqual(m.pos);
    expect(loop.model.heading).toBe(m.heading);
  });

  it('subskrybent i transport nie zmieniają stanu symulacji', () => {
    const plain = record(77);
    const loop = new SimLoop({ ...base, seed: 77, handlers: testHandlers });
    const { a, b } = createMemoryTransportPair();
    const received = [];
    b.onMessage((msg) => received.push(msg));
    bridgeLoop(loop, a);
    loop.bus.subscribe((e) => { e.data.zepsuj = 1; }); // próba zmiany – kopia zamrożona
    for (let t = 1; t <= 16 * PHYS_HZ; t++) {
      if (t === 200) loop.setSwitch('S');
      if (t === 400) b.send({ kind: 'polecenie', command: { v: 1, id: 'w1', source: 'instruktor', cmd: 'otoczenie.wiatr', args: { speed: 5, dirDeg: 90 } } });
      if (t === 401) loop.enqueue({ v: 1, id: 'x1', source: 'instruktor', cmd: 'nie.istnieje', args: {} });
      if (t === 600) loop.setParams({ tauBrake: 0.7 });
      if (t === 900) loop.enqueue({ v: 1, id: 'w2', source: 'scenariusz', cmd: 'otoczenie.wiatr', at: 10, args: { speed: 2 } });
      loop.stepTick(scriptedInput(t));
    }
    loop.finish();
    expect(loop.log.end.hash).toBe(plain.log.end.hash);
    expect(received.filter((m) => m.kind === 'zdarzenie').length).toBe(loop.log.events.length - 1); // bez sesja.start (przed podłączeniem)
  });

  it('FNV-1a 32: puste wejście = 2166136261 (0x811c9dc5), „a” = 0xe40c292c, mnożenie bez utraty bitów', () => {
    expect(fnv1a32([])).toBe(2166136261);
    expect(FNV_OFFSET).toBe(0x811c9dc5);
    expect(fnv1a32([0x61])).toBe(0xe40c292c);
    // ręcznie: (0x811c9dc5 ^ 0x61) · 16777619 mod 2^32 liczone na BigInt
    const ref = Number(((0x811c9dc5n ^ 0x61n) * 16777619n) % 2n ** 32n);
    expect(fnv1a32([0x61])).toBe(ref);
  });

  it('decyzja 8: gimbal i zoom w strumieniu inputs; odtwarzanie daje te same ramki', () => {
    const loop = new SimLoop({ ...base, seed: 4 });
    for (let t = 1; t <= 240; t++) loop.stepTick({ throttle: t < 60 ? 1 : 0, gimbal: Math.sin(t / 20) * 0.5, zoom: t > 120 ? 0.7 : 0 });
    loop.finish();
    const frames = loop.log.inputs.map((e) => e.frame);
    expect(frames.some((f) => f.gimbal !== 0)).toBe(true);
    expect(frames.some((f) => f.zoom === 0.7)).toBe(true);
    const back = replay(importLog(exportLog(loop.log)), { profiles: PROFILES });
    expect(back.loop.log.inputs).toEqual(loop.log.inputs);
    expect(back.finalHash).toBe(loop.log.end.hash);
  });

  it('skrót stanu: ta sama wartość niezależnie od kolejności kluczy, różny dla −0 i 0', () => {
    expect(stateHash({ a: 1, b: [1, 2] })).toBe(stateHash({ b: [1, 2], a: 1 }));
    expect(stateHash({ a: 0 })).not.toBe(stateHash({ a: -0 }));
  });
});

describe('P3 – przełącznik F / N / S, pozycja F, gimbal, bramki', () => {
  const settle = (loop, n = 1, input = {}) => {
    for (let i = 0; i < n; i++) loop.stepTick(input);
  };
  const types = (loop) => loop.log.events.map((e) => e.type);
  const takeOff = (loop) => settle(loop, 120, { throttle: 1 });

  it('stan początkowy: przełącznik N, pozycja F = A, tryb regulatora N; init w nagłówku', () => {
    const loop = new SimLoop({ ...base, seed: 1 });
    expect(loop.switchPos).toBe('N');
    expect(loop.fPosition).toBe('A');
    expect(loop.model.mode).toBe('N');
    expect(loop.log.meta.init).toMatchObject({ switchPos: 'N', fPosition: 'A', mode: 'N', gimbalMode: 'rate', withAccessories: false });
  });

  it('przełącznik działa od następnego kroku, także w locie; tryb.zmiana z sposob: reczna', () => {
    const loop = new SimLoop({ ...base, seed: 1 });
    takeOff(loop);
    expect(loop.model.landed).toBe(false);
    loop.setSwitch('F');
    expect(loop.model.mode).toBe('N'); // jeszcze bez zmiany
    settle(loop);
    expect(loop.model.mode).toBe('A');
    const ev = loop.log.events.filter((e) => e.type === 'tryb.zmiana');
    expect(ev).toHaveLength(1);
    expect(ev[0].data).toEqual({ z: 'N', do: 'A', sposob: 'reczna', przelacznik: 'F', pozycjaF: 'A' });
    expect(ev[0].t).toBe(loop.tick);
    expect(loop.log.settings.at(-1)).toEqual({ t: loop.tick, key: 'switchPos', value: 'F' });
    expect(MODE_CHANGE_WAYS).toEqual(['reczna', 'automatyczna']);
  });

  it('pozycja F przy przełączniku w N / S: odrzucona bez zmiany stanu i dziennika; zapamiętana pozycja obowiązuje po przełączeniu na F', () => {
    for (const sw of ['N', 'S']) {
      const loop = new SimLoop({ ...base, seed: 1, switchPos: sw });
      takeOff(loop);
      const before = loop.hash();
      const nSettings = loop.log.settings.length;
      const nEvents = loop.log.events.length;
      const r = loop.setFPosition('T');
      expect(r.ok).toBe(false);
      expect(r.przyczyna).toMatch(/tylko przy przełączniku w F/);
      expect(loop.hash()).toBe(before);
      settle(loop, 1, { throttle: 1 });
      expect(loop.fPosition).toBe('A');
      expect(loop.log.settings.length).toBe(nSettings);
      expect(loop.log.events.length).toBe(nEvents);
      expect(loop.model.mode).toBe(sw);
      loop.setSwitch('F'); // zapamiętana pozycja F (domyślnie A) obowiązuje po przełączeniu na F
      settle(loop, 1, { throttle: 1 });
      expect(loop.model.mode).toBe('A');
    }
  });

  it('pozycja F z przełącznikiem w F: przyjęta od następnego kroku; limit T = 2,8 m/s; zgłoszone F w tym samym kroku liczy się (targetSwitchPos)', () => {
    const loop = new SimLoop({ ...base, seed: 1 });
    loop.setSwitch('F');
    expect(loop.setFPosition('T')).toEqual({ ok: true }); // przełącznik zgłoszony w tym samym kroku
    expect(loop.fPosition).toBe('A');
    settle(loop);
    expect(loop.fPosition).toBe('T');
    expect(loop.model.mode).toBe('T');
    expect(loop.model.limits.forward).toBe(2.8);
    loop.setSwitch('N');
    settle(loop);
    expect(loop.setFPosition('A').ok).toBe(false);
    expect(loop.fPosition).toBe('T'); // pozycja zapamiętana
  });

  it('pozycja F przy przełączniku w F, na ziemi: zmiana trybu regulatora A → T', () => {
    const loop = new SimLoop({ ...base, seed: 1, switchPos: 'F' });
    expect(loop.model.mode).toBe('A');
    loop.setFPosition('T');
    settle(loop);
    expect(loop.model.mode).toBe('T');
    expect(loop.log.events.filter((e) => e.type === 'tryb.zmiana').map((e) => e.data)).toEqual([
      { z: 'A', do: 'T', sposob: 'reczna', przelacznik: 'F', pozycjaF: 'T' },
    ]);
  });

  it('decyzja 23.11.2026 (zmiana odp. nr 2): zmiana T/A w locie przyjęta od następnego kroku; przy przełączniku w F – tryb.zmiana', () => {
    const loop = new SimLoop({ ...base, seed: 1, switchPos: 'F' });
    takeOff(loop);
    expect(loop.model.landed).toBe(false);
    expect(loop.setFPosition('T')).toEqual({ ok: true });
    expect(loop.fPosition).toBe('A'); // jeszcze nie – od następnego kroku
    expect(loop.model.mode).toBe('A');
    const tick = loop.tick;
    settle(loop, 1, { throttle: 1 });
    expect(loop.fPosition).toBe('T');
    expect(loop.model.mode).toBe('T');
    expect(loop.log.settings.at(-1)).toEqual({ t: tick + 1, key: 'fPosition', value: 'T' });
    expect(loop.log.events.filter((e) => e.type === 'tryb.zmiana').at(-1).data).toEqual({ z: 'A', do: 'T', sposob: 'reczna', przelacznik: 'F', pozycjaF: 'T' });
    // i z powrotem T → A (wartość z limitów A, w locie)
    loop.setFPosition('A');
    settle(loop, 1, { throttle: 1 });
    expect(loop.model.mode).toBe('A');
  });

  it('pozycja F po wylądowaniu nadal dozwolona przy przełączniku w F (kolejny start w tej samej sesji)', () => {
    const loop = new SimLoop({ ...base, seed: 1, switchPos: 'F' });
    takeOff(loop);
    settle(loop, 20 * PHYS_HZ, { throttle: -1 });
    expect(loop.model.landed).toBe(true);
    expect(loop.setFPosition('T').ok).toBe(true);
  });

  it('Mini4: przełącznik A / N / S, brak pozycji F; tryb A = ilustracyjny', () => {
    const loop = new SimLoop({ ...base, profileId: 'mini4pro', seed: 1 });
    loop.setSwitch('A');
    settle(loop);
    expect(loop.model.mode).toBe('A');
    expect(loop.model.limits).toMatchObject({ forward: 12, up: 5, down: 5 });
    expect(() => loop.setSwitch('F')).toThrow(/Pozycja przełącznika F nie istnieje w profilu „Mini4”/);
    expect(() => loop.setSwitch('C')).toThrow(/nie istnieje/);
    expect(loop.setFPosition('T')).toEqual({ ok: false, przyczyna: 'profil „Mini4” nie ma pozycji F' });
  });

  it('błędy po polsku: pozycja przełącznika, pozycja F, tryb gimbala, profil spoza kategorii', () => {
    expect(() => new SimLoop({ ...base, seed: 1, switchPos: 'C' })).toThrow(/Pozycja przełącznika C nie istnieje/);
    expect(() => new SimLoop({ ...base, seed: 1, fPosition: 'X' })).toThrow(/Pozycja F musi być/);
    expect(() => new SimLoop({ ...base, seed: 1, gimbalMode: 'x' })).toThrow(/Nieznany tryb gimbala/);
    expect(() => new SimLoop({ ...base, seed: 1, profileId: 'mini4pro', flightCategory: 'szczegolna' })).toThrow(/niedostępny w kategorii szczegolna: tylko kategoria otwarta/);
    expect(() => new SimLoop({ ...base, seed: 1, profileId: 'm4t-c5', flightCategory: 'otwarta' })).toThrow(/tylko kategoria szczególna \(STS-01\)/);
    expect(new SimLoop({ ...base, seed: 1, profileId: 'm4t-c5', flightCategory: 'szczegolna' }).model.profile.label).toBe('4T + zestaw C5');
    const loop = new SimLoop({ ...base, seed: 1 });
    expect(loop.setFPosition('X').przyczyna).toMatch(/„T” albo „A”/);
    expect(() => loop.setGimbalMode('x')).toThrow(/Nieznany tryb gimbala/);
  });

  it('tryb gimbala w settings i init; poza skrótem stanu modelu', () => {
    const loop = new SimLoop({ ...base, seed: 1, gimbalMode: 'angle' });
    expect(loop.log.meta.init.gimbalMode).toBe('angle');
    loop.setGimbalMode('rate');
    settle(loop);
    expect(loop.gimbalMode).toBe('rate');
    expect(loop.log.settings.at(-1)).toMatchObject({ key: 'gimbalMode', value: 'rate' });
    expect(JSON.stringify(loop.snapshot())).not.toContain('gimbalMode');
  });

  it('nagranie z przełącznikiem, pozycją F i gimbalem → odtworzenie: te same skróty, zdarzenia i ustawienia', () => {
    const rec = new SimLoop({ ...base, profileId: 'm4t-c5', flightCategory: 'szczegolna', seed: 2024, fPosition: 'T' });
    let rejectedInS = null;
    for (let t = 1; t <= 14 * PHYS_HZ; t++) {
      if (t === 2) rec.setSwitch('F');
      if (t === 3) rec.setFPosition('A');
      if (t === 300) rec.setSwitch('S');
      if (t === 500) rejectedInS = rec.setFPosition('T').ok; // w locie, przełącznik w S → odrzucone, bez wpisu
      if (t === 650) rec.setFPosition('T'); // w locie, przełącznik w F → tryb.zmiana A→T
      if (t === 760) rec.setFPosition('A'); // w locie, przełącznik w F → tryb.zmiana T→A
      if (t === 600) rec.setSwitch('F');
      if (t === 700) rec.setGimbalMode('angle');
      if (t === 800) rec.setSwitch('N');
      rec.stepTick({ ...scriptedInput(t), gimbal: Math.cos(t / 50) * 0.3 });
    }
    rec.finish();
    const back = replay(importLog(exportLog(rec.log)), { profiles: PROFILES });
    expect(back.mismatches).toEqual([]);
    expect(back.finalHash).toBe(rec.log.end.hash);
    expect(back.loop.log.events).toEqual(rec.log.events);
    expect(back.loop.log.settings).toEqual(rec.log.settings);
    expect(back.loop.log.meta.init).toEqual(rec.log.meta.init);
    expect(back.loop.gimbalMode).toBe('angle');
    expect(rejectedInS).toBe(false);
    expect(rec.log.settings.filter((s) => s.key === 'fPosition' && s.t > 3).map((s) => [s.t, s.value])).toEqual([[650, 'T'], [760, 'A']]);
    const inFlight = rec.log.events.filter((e) => e.type === 'tryb.zmiana' && e.t > 600 && e.data.przelacznik === 'F');
    expect(inFlight.map((e) => [e.data.z, e.data.do, e.data.sposob])).toEqual([['A', 'T', 'reczna'], ['T', 'A', 'reczna']]);
  });

  it('import: dziennik bez init.switchPos – błąd po polsku', () => {
    const loop = new SimLoop({ ...base, seed: 1 });
    const bad = JSON.parse(exportLog(loop.log));
    delete bad.meta.init.switchPos;
    expect(() => importLog(JSON.stringify(bad))).toThrow(/init\.switchPos/);
  });
});

describe('reguła determinizmu w kodzie symulacji', () => {
  const files = [
    ...readdirSync('src/sim/core').filter((f) => f.endsWith('.js')).map((f) => join('src/sim/core', f)),
    'src/sim/flightModel.js',
    'src/sim/session.js',
    'src/sim/zoom.js',
    // P5 etap 2A (decyzja 7 z 25.11.2026): moduł terenu pod regułą; od etapu 4A (27.11.2026) także w SIM_PATHS.
    'src/sim/terrain.js',
  ];
  const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  for (const f of files) {
    it(`${f}: bez Math.random, Date.now, performance.now, new Date`, () => {
      const code = stripComments(readFileSync(f, 'utf8'));
      expect(code).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date\b/);
    });
  }

  // Decyzja z 23.11.2026: w symulacji tylko dmath (Math.sin/cos/atan2 różnią się między Chrome a Node).
  // Obejmuje też pliki wpływające na stan lub porównywany kąt gimbala (src/input/gimbal.js, src/profiles.js)
  // i powiększenie (src/sim/zoom.js – P4 etap 3).
  const mathFiles = [...files, 'src/input/gimbal.js', 'src/profiles.js'];
  const FORBIDDEN_MATH = /Math\.(sin|cos|tan|asin|acos|atan|atan2|sinh|cosh|tanh|asinh|acosh|atanh|exp|expm1|log|log1p|log2|log10|hypot|pow|cbrt)\b|\*\*/;
  for (const f of mathFiles) {
    it(`${f}: bez Math.sin/cos/atan2/exp/hypot/pow i ** (tylko src/sim/core/dmath.js)`, () => {
      const code = stripComments(readFileSync(f, 'utf8'));
      expect(code.match(FORBIDDEN_MATH)?.[0] ?? null).toBeNull();
    });
  }

  it('dmath.js: tylko + − × ÷, Math.sqrt, Math.abs, Math.floor i stałe literalne', () => {
    const code = stripComments(readFileSync('src/sim/core/dmath.js', 'utf8'));
    const used = [...new Set(code.match(/Math\.\w+/g))].sort();
    expect(used).toEqual(['Math.abs', 'Math.floor', 'Math.sqrt']);
    expect(code).not.toMatch(/\*\*|%|\bimport\b|Number\.|parseFloat|BigInt/);
  });

  it('terrain.js: tylko + − × ÷, Math.sqrt, Math.abs, Math.floor, Math.min, Math.max i stałe literalne (decyzja 7, 25.11.2026)', () => {
    const code = stripComments(readFileSync('src/sim/terrain.js', 'utf8'));
    const used = [...new Set(code.match(/Math\.\w+/g))];
    expect(used.filter((m) => !['Math.abs', 'Math.floor', 'Math.sqrt', 'Math.min', 'Math.max'].includes(m))).toEqual([]);
    expect(code).not.toMatch(/\*\*|%|\bimport\b|Number\.|parseFloat|BigInt|\bfetch\b|\bdocument\b|\bwindow\b/);
  });

  it('terrain.js i przeszkody obszaru testowego w SIM_PATHS (P5 etap 4A, decyzja z 27.11.2026; wcześniej decyzja 12a)', async () => {
    const { SIM_PATHS } = await import('../tools/model-revision.mjs');
    expect(SIM_PATHS).toContain('src/sim/terrain.js');
    expect(SIM_PATHS).toContain('src/areas/test-1x1-przeszkody.json');
  });

  it('każdy plik .js z SIM_PATHS objęty regułą determinizmu i dmath (nowe pliki symulacji nie wypadają z reguły)', async () => {
    const { SIM_PATHS } = await import('../tools/model-revision.mjs');
    const simJs = SIM_PATHS.flatMap((p) => (p.endsWith('.js') ? [p] : p.endsWith('.json') ? [] : readdirSync(p).filter((f) => f.endsWith('.js')).map((f) => join(p, f))));
    const covered = new Set(mathFiles);
    expect(simJs.filter((f) => !covered.has(f) && f !== 'src/config.js')).toEqual([]);
  });

  it('flightModel.js korzysta z dmath', () => {
    expect(readFileSync('src/sim/flightModel.js', 'utf8')).toContain("import { sin, cos, atan2, exp, hypot } from './core/dmath.js'");
  });
});
