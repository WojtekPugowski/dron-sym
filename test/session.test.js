import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { PROFILES } from '../src/profiles.js';
import { DT, PHYS_HZ } from '../src/sim/flightModel.js';
import { createRng } from '../src/sim/core/rng.js';
import { exportLog, importLog } from '../src/sim/core/flightLog.js';
import { replay } from '../src/sim/core/loop.js';
import { FlightSession, KEEP_LOGS, DEFAULT_AREA, gimbalFromLog, sessionStartOptions } from '../src/sim/session.js';

const opts = (o = {}) => ({ profileId: 'm4t', flightCategory: 'otwarta', seed: 11, ...o });
const newSession = (o) => {
  const s = new FlightSession({ profiles: PROFILES });
  s.start(opts(o));
  return s;
};
/** Start i krótki lot (zdarzenie lot.start). */
const fly = (s, ticks = 60) => {
  for (let i = 0; i < ticks; i++) s.stepTick({ throttle: 1 });
};

describe('sesja – pętla i gimbal na krok symulacji', () => {
  it('nagłówek: profil, kategoria, obszar test-1x1, ziarno; tryb gimbala w init', () => {
    const s = newSession({ gimbalMode: 'angle' });
    expect(s.loop.log.meta).toMatchObject({ seed: 11, exercise: { profileId: 'm4t', flightCategory: 'otwarta', areaId: DEFAULT_AREA } });
    expect(DEFAULT_AREA).toBe('test-1x1');
    expect(s.loop.log.meta.init.gimbalMode).toBe('angle');
    expect(s.gimbal.mode).toBe('angle');
  });

  it('gimbal niezależny od podziału na klatki (ta sama liczba kroków → ten sam kąt i skrót)', () => {
    const a = newSession(), b = newSession();
    const input = { throttle: 1, gimbal: 0.25 };
    let na = 0, nb = 0;
    for (let i = 0; i < 240; i++) na += a.advance(1 / 120, input);
    for (let i = 0; i < 80; i++) nb += b.advance(3 / 120, input);
    expect(na).toBe(240);
    expect(nb).toBe(240);
    expect(b.gimbal.pitch).toBe(a.gimbal.pitch);
    expect(b.loop.hash()).toBe(a.loop.hash());
    // tryb „prędkość”: kąt = wejście · maks. prędkość · liczba kroków · DT (4T: 100 °/s, ograniczenie +70°)
    expect(a.gimbal.pitch).toBeCloseTo(Math.min(70, 0.25 * 100 * 240 * DT), 9);
  });

  it('gimbal liczony PO stepTick, z tą samą ramką i krokiem DT', () => {
    const s = newSession();
    s.stepTick({ gimbal: 1 });
    expect(s.gimbal.pitch).toBeCloseTo(100 * DT, 12);
    expect(s.loop.log.inputs[0].frame.gimbal).toBe(1);
    // kąt gimbala poza skrótem stanu (w skrócie jest tylko ramka wejścia – P1)
    const snap = s.loop.snapshot();
    expect(Object.keys(snap)).not.toContain('gimbal');
    expect(JSON.stringify(snap)).not.toContain(String(s.gimbal.pitch));
  });

  it('wejście bez zoomu → oś zoomu 0 w dzienniku, krotność 1× (P4 etap 3 – test/zoom.test.js)', () => {
    const s = newSession();
    s.stepTick({ throttle: 1 });
    expect(s.loop.log.inputs[0].frame.zoom).toBe(0);
    expect(s.zoom.factor).toBe(1);
  });

  it('limit nadrabiania: maks. 30 kroków na klatkę (MAX_FRAME_DT = 0,25 s)', () => {
    const s = newSession();
    expect(s.advance(10, {})).toBe(30);
    expect(s.advance(0.25, {})).toBe(30);
    expect(s.advance(0.001, {})).toBe(0);
    expect(s.loop.tick).toBe(60);
  });

  it('zmiana trybu gimbala przez ustawienia – od następnego kroku, zapis w settings', () => {
    const s = newSession();
    s.setGimbalMode('angle');
    expect(s.gimbal.mode).toBe('rate');
    s.stepTick({ gimbal: 1 });
    expect(s.gimbal.mode).toBe('angle');
    expect(s.gimbal.pitch).toBe(70); // tryb „kąt”: wejście 1 → górna granica
    expect(s.loop.log.settings.at(-1)).toMatchObject({ t: 1, key: 'gimbalMode', value: 'angle' });
  });
});

describe('sesja – cykl życia i przechowywanie dzienników', () => {
  it('sesja bez startu – dziennik pominięty; z lotem – zachowany z savedAt podanym z zewnątrz', () => {
    const s = newSession();
    s.advance(1, {});
    expect(s.finish({ savedAt: 'x' })).toBeNull();
    expect(s.logs).toEqual([]);
    expect(s.running).toBe(false);
    expect(s.advance(1, {})).toBe(0);

    s.start(opts());
    fly(s);
    const log = s.finish({ savedAt: '2026-11-23T10:00:00.000Z' });
    expect(log.meta.savedAt).toBe('2026-11-23T10:00:00.000Z');
    expect(log.end).not.toBeNull();
    expect(s.logs).toEqual([log]);
    expect(s.finish({ savedAt: 'y' })).toBeNull(); // już zamknięta
  });

  it('savedAt poza rdzeniem i sesją: bez podania – null; sesja nie czyta zegara', () => {
    const s = newSession();
    fly(s);
    expect(s.finish().meta.savedAt).toBeNull();
    const code = readFileSync('src/sim/session.js', 'utf8').replace(/\/\/.*$/gm, '');
    expect(code).not.toMatch(/Date|performance|Math\.random|crypto/);
  });

  it('reset (nowa sesja) i zmiana profilu zamykają poprzednią sesję z savedAt', () => {
    const s = newSession();
    fly(s);
    s.start(opts(), { savedAt: 'reset' }); // reset na punkt startu
    expect(s.logs.map((l) => l.meta.savedAt)).toEqual(['reset']);
    expect(s.loop.tick).toBe(0);
    expect(s.loop.model.landed).toBe(true);
    fly(s);
    s.start(opts({ profileId: 'mini4pro', seed: 12 }), { savedAt: 'profil' });
    expect(s.logs.map((l) => l.meta.savedAt)).toEqual(['profil', 'reset']);
    expect(s.logs[0].meta.exercise.profileId).toBe('m4t');
    expect(s.loop.model.profile.id).toBe('mini4pro');
    expect(s.gimbal.profileName).toBe('mini4pro');
  });

  it(`ostatnie ${KEEP_LOGS} dzienników (ILUSTRACYJNE), od najnowszego; logJson(i) – tekst do importu`, () => {
    expect(KEEP_LOGS).toBe(5);
    const s = new FlightSession({ profiles: PROFILES });
    for (let k = 1; k <= 7; k++) {
      s.start(opts({ seed: k }), { savedAt: `s${k - 1}` });
      fly(s, 10);
    }
    s.finish({ savedAt: 's7' });
    expect(s.logs.map((l) => l.meta.seed)).toEqual([7, 6, 5, 4, 3]);
    expect(importLog(s.logJson(0)).meta.seed).toBe(7);
    expect(() => s.logJson(5)).toThrow(/Brak dziennika nr 5/);
  });

  it('kilka startów w jednej sesji (wymiana baterii po wylądowaniu) – jeden dziennik', () => {
    const s = newSession();
    fly(s, 120);
    for (let i = 0; i < 20 * PHYS_HZ && !s.loop.model.landed; i++) s.stepTick({ throttle: -1 });
    fly(s, 60);
    const log = s.finish({ savedAt: 'z' });
    expect(log.events.filter((e) => e.type === 'lot.start')).toHaveLength(2);
    expect(log.events.filter((e) => e.type === 'lot.przyziemienie')).toHaveLength(1);
  });
});

describe('sesja – nagranie jak w przeglądarce → eksport → import → odtworzenie', () => {
  it('zmienny czas klatki, F/N/S, T/A na ziemi, gimbal, start, lądowanie, ponowny start – te same skróty i kąt gimbala', () => {
    const s = new FlightSession({ profiles: PROFILES });
    s.start({ profileId: 'm4t', flightCategory: 'otwarta', seed: 4242, gimbalMode: 'rate' });
    const rng = createRng(31337); // czas klatki z ziarna (nie losowość symulacji)
    const done = new Set();
    const once = (k, fn) => {
      if (!done.has(k)) {
        done.add(k);
        fn();
      }
    };
    let phase = 'ziemia';
    let frames = 0;
    while (s.loop.tick < 40 * PHYS_HZ) {
      const t = s.loop.tick;
      const m = s.loop.model;
      const sec = t / PHYS_HZ;
      let input = {};
      if (phase === 'ziemia') {
        once('swF', () => s.loop.setSwitch('F'));
        once('fT', () => expect(s.loop.setFPosition('T').ok).toBe(true));
        if (sec > 1) phase = 'lot1';
      } else if (phase === 'lot1') {
        input = { throttle: sec < 4 ? 1 : 0, pitch: sec > 4 && sec < 9 ? 0.8 : 0, yaw: sec > 5 && sec < 7 ? 0.5 : 0, gimbal: Math.sin(sec) * 0.6 };
        if (sec > 5) once('fInFlight', () => expect(s.loop.setFPosition('A').ok).toBe(true)); // w locie, przełącznik w F → T→A
        if (sec > 6) once('swS', () => s.loop.setSwitch('S'));
        if (sec > 8) once('gAngle', () => s.setGimbalMode('angle'));
        if (sec > 9) once('swN', () => s.loop.setSwitch('N'));
        if (sec > 10) phase = 'ladowanie';
      } else if (phase === 'ladowanie') {
        input = { throttle: -1, gimbal: -0.3 };
        if (m.landed) phase = 'ziemia2';
      } else if (phase === 'ziemia2') {
        once('swF2', () => s.loop.setSwitch('F'));
        once('fA', () => expect(s.loop.setFPosition('A').ok).toBe(true));
        once('gRate', () => s.setGimbalMode('rate'));
        input = { gimbal: 0.4 };
        phase = 'lot2';
      } else {
        input = { throttle: 0.7, roll: -0.5, gimbal: Math.cos(sec) * 0.5 };
      }
      const r = rng.next();
      const dt = r < 0.05 ? 0.4 : 0.004 + r * 0.03; // zwykłe klatki 4–34 ms, czasem przerwa > 0,25 s
      s.advance(dt, input);
      frames++;
    }
    const pitch = s.gimbal.pitch;
    const log = s.finish({ savedAt: '2026-11-23T12:00:00.000Z' });
    expect(frames).toBeGreaterThan(1000);
    expect(log.events.filter((e) => e.type === 'lot.start')).toHaveLength(2);
    expect(log.events.filter((e) => e.type === 'lot.przyziemienie')).toHaveLength(1);
    expect(log.events.filter((e) => e.type === 'tryb.zmiana').map((e) => e.data.do)).toEqual(['A', 'T', 'A', 'S', 'N', 'A']); // F (A), pozycja T, w locie T→A, S, N, ponowne F (A)
    expect(log.settings.map((e) => e.key)).toEqual(['switchPos', 'fPosition', 'fPosition', 'switchPos', 'gimbalMode', 'switchPos', 'switchPos', 'fPosition', 'gimbalMode']);

    const back = importLog(exportLog(log));
    expect(back.meta.savedAt).toBe('2026-11-23T12:00:00.000Z');
    const r = replay(back, { profiles: PROFILES });
    expect(r.mismatches).toEqual([]);
    expect(r.loop.log.samples.map((x) => x.hash)).toEqual(log.samples.map((x) => x.hash));
    expect(r.finalHash).toBe(log.end.hash);
    expect(r.loop.log.events).toEqual(log.events);
    expect(gimbalFromLog(back)).toBe(pitch);
  });
});

describe('sesja – zmiana ćwiczenia i pozycji F (interfejs, bez DOM)', () => {
  it('kategoria lotu w nagłówku z wyboru użytkownika (bez automatycznej zmiany dla m4t-c5)', () => {
    const s = new FlightSession({ profiles: PROFILES });
    expect(() => s.start(opts({ profileId: 'm4t-c5', flightCategory: 'otwarta' }))).toThrow(/tylko kategoria szczególna/);
    s.start(opts({ profileId: 'm4t-c5', flightCategory: 'szczegolna' }));
    expect(s.loop.log.meta.exercise).toMatchObject({ profileId: 'm4t-c5', flightCategory: 'szczegolna' });
  });

  it('canChangeExercise: na ziemi tak, w locie nie, po lądowaniu znów tak', () => {
    const s = newSession();
    expect(s.canChangeExercise()).toBe(true);
    fly(s, 60);
    expect(s.loop.model.landed).toBe(false);
    expect(s.canChangeExercise()).toBe(false);
    for (let i = 0; i < 20 * PHYS_HZ && !s.loop.model.landed; i++) s.stepTick({ throttle: -1 });
    expect(s.canChangeExercise()).toBe(true);
    s.finish();
    expect(s.canChangeExercise()).toBe(true);
  });

  const inF = (o) => {
    const s = newSession(o);
    s.loop.setSwitch('F');
    s.stepTick({});
    return s;
  };

  it('pozycja F przy przełączniku w F, na ziemi: przyjęta od następnego kroku; klawisz T przełącza T↔A', () => {
    const s = inF();
    expect(s.toggleFPosition()).toEqual({ ok: true, position: 'T' });
    expect(s.loop.fPosition).toBe('A');
    s.stepTick({});
    expect(s.loop.fPosition).toBe('T');
    expect(s.toggleFPosition()).toEqual({ ok: true, position: 'A' });
    s.stepTick({});
    expect(s.loop.fPosition).toBe('A');
  });

  it('pozycja F w locie przy F: przyjęta od następnego kroku (decyzja 23.11.2026), klawisz T działa w locie', () => {
    const s = inF();
    fly(s, 60);
    expect(s.loop.model.landed).toBe(false);
    expect(s.toggleFPosition()).toEqual({ ok: true, position: 'T' });
    expect(s.loop.fPosition).toBe('A');
    s.stepTick({ throttle: 1 });
    expect(s.loop.fPosition).toBe('T');
    expect(s.setFPosition('A')).toEqual({ ok: true, position: 'A' });
    s.stepTick({ throttle: 1 });
    expect(s.loop.fPosition).toBe('A');
  });

  it('przełącznik w N / S: T/A i klawisz T ignorowane (bez zmiany stanu, bez dziennika, bez komunikatu); po F obowiązuje zapamiętana pozycja', () => {
    for (const sw of ['N', 'S']) {
      const s = newSession({ switchPos: sw });
      fly(s, 60);
      const before = s.loop.hash();
      const n = s.loop.log.settings.length;
      expect(s.toggleFPosition()).toEqual({ ok: false, position: null });
      expect(s.setFPosition('T')).toEqual({ ok: false, position: null });
      expect(s.loop.hash()).toBe(before);
      s.stepTick({ throttle: 1 });
      expect(s.loop.fPosition).toBe('A');
      expect(s.loop.log.settings.length).toBe(n);
      s.loop.setSwitch('F');
      s.stepTick({ throttle: 1 });
      expect(s.loop.model.mode).toBe('A');
    }
  });

  it('„Mini4”: klawisz T nic nie robi (bez zmiany)', () => {
    const s = newSession({ profileId: 'mini4pro' });
    const before = s.loop.hash();
    expect(s.toggleFPosition()).toEqual({ ok: false, position: null });
    expect(s.setFPosition('T')).toEqual({ ok: false, position: null });
    expect(s.loop.hash()).toBe(before);
    fly(s, 30);
    expect(s.toggleFPosition().ok).toBe(false);
  });

  it('zmiana kategorii/profilu na ziemi = nowa sesja z resetem; zamknięta sesja z lotem trafia do dzienników', () => {
    const s = newSession();
    fly(s, 60);
    for (let i = 0; i < 20 * PHYS_HZ && !s.loop.model.landed; i++) s.stepTick({ throttle: -1 });
    expect(s.canChangeExercise()).toBe(true);
    s.start(opts({ profileId: 'm4t-c5', flightCategory: 'szczegolna', seed: 99 }), { savedAt: 'zmiana' });
    expect(s.logs.map((l) => l.meta.savedAt)).toEqual(['zmiana']);
    expect(s.loop.tick).toBe(0);
    expect(s.loop.model.landed).toBe(true);
    expect(s.loop.log.meta.exercise.flightCategory).toBe('szczegolna');
  });
});

describe('start sesji zawsze w N (błąd z testu ręcznego 23.11.2026)', () => {
  const stored = (sw, extra = {}) => ({ switchPos: sw, mode: sw, ...extra }); // jak stare wartości z localStorage
  const startFrom = (s, o) => s.start(sessionStartOptions({ profileId: 'm4t', flightCategory: 'otwarta', seed: 5, ...o }));

  it('po załadowaniu strony: zapisany tryb A albo S nie wpływa na start (switchPos === N)', () => {
    for (const sw of ['A', 'S']) {
      for (const profileId of ['mini4pro', 'm4t']) {
        const s = new FlightSession({ profiles: PROFILES });
        startFrom(s, { profileId, ...stored(sw) });
        expect(s.loop.log.meta.init.switchPos, `${profileId}/${sw}`).toBe('N');
        expect(s.loop.switchPos).toBe('N');
        expect(s.loop.model.mode).toBe('N');
      }
    }
  });

  it('po resecie: przełącznik w S w poprzedniej sesji → nowa sesja w N', () => {
    const s = newSession();
    s.loop.setSwitch('S');
    fly(s, 10);
    expect(s.loop.switchPos).toBe('S');
    startFrom(s, {});
    expect(s.loop.log.meta.init.switchPos).toBe('N');
    expect(s.loop.switchPos).toBe('N');
  });

  it('po zmianie profilu: „Mini4” w A → „4T” oraz „4T” w S → „Mini4” – zawsze N', () => {
    const s = new FlightSession({ profiles: PROFILES });
    startFrom(s, { profileId: 'mini4pro' });
    s.loop.setSwitch('A');
    startFrom(s, { profileId: 'm4t' });
    expect(s.loop.log.meta.init.switchPos).toBe('N');
    s.loop.setSwitch('S');
    startFrom(s, { profileId: 'mini4pro' });
    expect(s.loop.log.meta.init.switchPos).toBe('N');
  });

  it('po zmianie kategorii: N (także gdy poprzednio S)', () => {
    const s = newSession({ profileId: 'm4t', flightCategory: 'otwarta' });
    s.loop.setSwitch('S');
    startFrom(s, { profileId: 'm4t', flightCategory: 'szczegolna' });
    expect(s.loop.log.meta.init.switchPos).toBe('N');
  });

  it('sessionStartOptions nie przenosi przełącznika, ale zachowuje pozycję F (ustawienie urządzenia)', () => {
    const o = sessionStartOptions({ profileId: 'm4t', switchPos: 'S', mode: 'A', fPosition: 'T' });
    expect(o).not.toHaveProperty('switchPos');
    expect(o).not.toHaveProperty('mode');
    expect(o.fPosition).toBe('T');
    const s = new FlightSession({ profiles: PROFILES });
    s.start(sessionStartOptions({ profileId: 'm4t', flightCategory: 'otwarta', seed: 5, switchPos: 'S', fPosition: 'T' }));
    expect(s.loop.fPosition).toBe('T');
    expect(s.loop.switchPos).toBe('N');
  });

  it('stan przycisków i HUD pochodzi z sesji: app.js nie ma własnej zmiennej przełącznika ani zapisu w localStorage', () => {
    const code = readFileSync('src/sim/app.js', 'utf8').replace(/\/\/.*$/gm, '');
    expect(code).not.toMatch(/\blet switchPos\b/);
    expect(code).not.toMatch(/settings\.switchPos\s*=/);
    expect(code).not.toMatch(/switchPos,\s*\n/);
    expect(code).toMatch(/=== session\.loop\.switchPos/);
  });
});
