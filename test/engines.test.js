// P12 część 3: rozruch silników drążkami (src/input/engines.js), dźwięk (src/sim/sound.js) i obroty śmigieł.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { EngineGate, isStartCombo, ENGINE_START, ENGINE_STOP } from '../src/input/engines.js';
import { DroneSound, soundLoad, soundParams } from '../src/sim/sound.js';
import { stepRpm } from '../src/sim/motorSpin.js';
import { stateMessage } from '../src/sim/screenLogic.js';
import { FlightSession } from '../src/sim/session.js';
import { exportLog, importLog } from '../src/sim/core/flightLog.js';
import { replay } from '../src/sim/core/loop.js';
import { PROFILES } from '../src/profiles.js';

const read = (f) => readFileSync(f, 'utf8');
const FPS = 60;
const DT = 1 / FPS;
const frame = (o = {}) => ({ roll: 0, pitch: 0, yaw: 0, throttle: 0, gimbal: 0, zoom: 0, ...o });
const INWARD = frame({ throttle: -1, yaw: 1, pitch: -1, roll: -1 });
const OUTWARD = frame({ throttle: -1, yaw: -1, pitch: -1, roll: 1 });
const UP = frame({ throttle: 1 });
const DOWN = frame({ throttle: -1 });
const CENTER = frame();
const ground = { landed: true };

/** Trzyma wejście przez `s` sekund; zwraca ostatnie wejście dla symulacji. */
function hold(gate, input, s, state = ground) {
  let out;
  for (let i = 0; i < Math.round(s * FPS); i++) out = gate.update(input, DT, state);
  return out;
}
const started = () => {
  const g = new EngineGate();
  hold(g, INWARD, 1);
  hold(g, CENTER, 0.1);
  return g;
};

describe('rozruch drążkami', () => {
  it('wartości ILUSTRACYJNE: próg 60 %, 1 s; zatrzymanie poniżej −50 % przez 1 s', () => {
    expect(ENGINE_START).toEqual({ threshold: 0.6, holdS: 1 });
    expect(ENGINE_STOP).toMatchObject({ throttle: -0.5, holdS: 1 });
  });

  it('oba warianty: do środka i na zewnątrz, po 1 s przytrzymania', () => {
    for (const combo of [INWARD, OUTWARD]) {
      const g = new EngineGate();
      hold(g, combo, 0.9);
      expect(g.running).toBe(false);
      expect(g.progress).toBeCloseTo(0.9, 6);
      hold(g, combo, 0.1);
      expect(g.running).toBe(true);
      expect(g.progress).toBe(0);
    }
  });

  it('inne układy nie są kombinacją: drążki w tę samą stronę, jeden drążek, gaz albo pochylenie w górę', () => {
    expect(isStartCombo(frame({ throttle: -1, yaw: 1, pitch: -1, roll: 1 }))).toBe(false);
    expect(isStartCombo(frame({ throttle: -1, yaw: -1, pitch: -1, roll: -1 }))).toBe(false);
    expect(isStartCombo(frame({ throttle: -1, yaw: 1 }))).toBe(false);
    expect(isStartCombo({ ...INWARD, throttle: 1 })).toBe(false);
    expect(isStartCombo({ ...INWARD, pitch: 1 })).toBe(false);
  });

  it('przerwane przytrzymanie liczy od zera', () => {
    const g = new EngineGate();
    hold(g, INWARD, 0.8);
    g.update(CENTER, DT, ground);
    expect(g.progress).toBe(0);
    hold(g, INWARD, 0.8);
    expect(g.running).toBe(false);
  });

  it('wychylenie poniżej progu w dowolnej osi nie włącza silników', () => {
    for (const axis of ['throttle', 'yaw', 'pitch', 'roll']) {
      const g = new EngineGate();
      hold(g, { ...INWARD, [axis]: INWARD[axis] * 0.55 }, 3);
      expect(g.running, axis).toBe(false);
    }
  });

  it('sam gaz w górę nie startuje: wejście dla symulacji ma gaz ≤ 0, drążki bez zmian', () => {
    const g = new EngineGate();
    const input = frame({ throttle: 1, roll: 0.3, gimbal: 0.5 });
    const out = hold(g, input, 3);
    expect(out).toEqual({ ...input, throttle: 0 });
    expect(input.throttle).toBe(1);
  });

  it('po rozruchu gaz przechodzi bez zmian', () => {
    const g = started();
    expect(g.update(UP, DT, ground)).toEqual(UP);
  });
});

describe('zatrzymanie silników na ziemi', () => {
  it('gaz w dół przez 1 s; krócej albo powyżej progu – pracują', () => {
    const g = started();
    hold(g, DOWN, 0.9);
    expect(g.running).toBe(true);
    hold(g, CENTER, 0.1);
    hold(g, frame({ throttle: -0.45 }), 3);
    expect(g.running).toBe(true);
    hold(g, DOWN, 1);
    expect(g.running).toBe(false);
  });

  it('po rozruchu liczy się dopiero po powrocie gazu do środka', () => {
    const g = new EngineGate();
    hold(g, INWARD, 5); // ta sama kombinacja trzymana dalej nie wyłącza silników
    expect(g.running).toBe(true);
    hold(g, DOWN, 3);
    expect(g.running).toBe(true);
    hold(g, CENTER, 0.1);
    hold(g, DOWN, 1);
    expect(g.running).toBe(false);
  });

  it('po zatrzymaniu trzymana kombinacja nie włącza silników od razu – najpierw gaz do środka', () => {
    const g = started();
    hold(g, INWARD, 1);
    expect(g.running).toBe(false);
    hold(g, INWARD, 3);
    expect(g.running).toBe(false);
    hold(g, CENTER, 0.1);
    hold(g, INWARD, 1);
    expect(g.running).toBe(true);
  });

  it('po lądowaniu z puszczonym drążkiem silniki pracują i można wystartować bez kombinacji', () => {
    const g = started();
    hold(g, UP, 1, { landed: false });
    hold(g, DOWN, 3, { landed: false }); // w locie blokada nie działa
    expect(g.running).toBe(true);
    hold(g, DOWN, 0.5); // przyziemienie i puszczenie
    hold(g, CENTER, 5);
    expect(g.running).toBe(true);
    expect(g.update(UP, DT, ground)).toEqual(UP);
  });

  it('gaz trzymany w dół po przyziemieniu zatrzymuje silniki po 1 s', () => {
    const g = started();
    hold(g, DOWN, 2, { landed: false });
    hold(g, DOWN, 1);
    expect(g.running).toBe(false);
  });
});

describe('silniki wyłączone po zdarzeniach', () => {
  it('reset i nowa sesja, zmiana źródła (off)', () => {
    const g = started();
    g.off();
    expect(g.running).toBe(false);
    expect(g.update(UP, DT, ground).throttle).toBe(0);
    const app = read('src/sim/app.js');
    const start = app.slice(app.indexOf('function startSession'), app.indexOf('// ---------- UI: zakładki'));
    expect(start).toContain('engines.off();');
    expect(start).toContain('rpm = 0;');
    const change = app.slice(app.indexOf("$('source').addEventListener"), app.indexOf("$('btn-connect')"));
    expect(change).toContain('engines.off();');
  });

  it('rozbicie (także w powietrzu)', () => {
    const g = started();
    g.update(UP, DT, { landed: false, crashed: true });
    expect(g.running).toBe(false);
  });

  it('utrata połączenia na ziemi – wyłączone i bez rozruchu z zawieszonych osi; w locie bez zmian', () => {
    const g = started();
    g.update(CENTER, DT, { landed: true, connected: false });
    expect(g.running).toBe(false);
    hold(g, INWARD, 3, { landed: true, connected: false });
    expect(g.running).toBe(false);
    const flying = started();
    flying.update(UP, DT, { landed: false, connected: false });
    expect(flying.running).toBe(true);
  });
});

describe('klawiatura i scenariusze – bez kombinacji', () => {
  it('app.js: blokada tylko przy padzie i pilocie USB, nie w scenariuszu; podgląd drążków z urządzenia', () => {
    const app = read('src/sim/app.js');
    expect(app).toContain("const comboSource = !scenario && sourceName !== 'keyboard';");
    expect(app).toContain('const motorsOn = !m.crash && (comboSource ? engines.running : !m.landed);');
    expect(app).toContain('screen.sticks = deviceRaw;');
  });

  it('pasek stanu: bez stanu silników jak dotąd; z nim teksty rozruchu tylko na ziemi', () => {
    const msg = (engine, o = {}) => stateMessage({ landed: true, crashed: false, exerciseNumber: 1, engine, ...o });
    expect(msg(null)).toEqual({ kind: 'ziemia', text: 'Na ziemi – ćwiczenie 1' });
    expect(msg('off')).toEqual({ kind: 'ziemia', text: 'Silniki wyłączone' });
    expect(msg('arming')).toEqual({ kind: 'rozruch', text: 'Trzymaj drążki…' });
    expect(msg('on')).toEqual({ kind: 'silniki', text: 'Silniki włączone – gaz w górę' });
    expect(msg('on', { landed: false }).text).toBe('W locie – ćwiczenie 1');
    expect(msg('off', { crashed: true }).text).toBe('Rozbicie – ćwiczenie 1');
    const catalogue = read('docs/wiedza/komunikaty.md');
    for (const t of [msg('off').text, msg('arming').text, msg('on').text, 'Rozruch: oba drążki w dół i do środka, przytrzymaj']) {
      expect(catalogue, t).toContain(`„${t}”`);
    }
  });
});

describe('dziennik: lot po rozruchu odtwarza się bit w bit', () => {
  it('wejście po blokadzie w dzienniku; skrót odtworzenia = skrót lotu', () => {
    const s = new FlightSession({ profiles: PROFILES });
    s.start({ profileId: 'm4t', flightCategory: 'otwarta', seed: 7, controller: 'pad' });
    const gate = new EngineGate();
    const phases = [[UP, 1], [INWARD, 1.2], [CENTER, 0.3], [UP, 2], [frame({ pitch: 0.5, yaw: 0.2 }), 2], [DOWN, 6], [CENTER, 0.3], [DOWN, 1.2], [UP, 1]];
    let maxAlt = 0;
    for (const [input, seconds] of phases) {
      for (let i = 0; i < Math.round(seconds * FPS); i++) {
        s.advance(DT, gate.update(input, DT, { landed: s.loop.model.landed }));
        maxAlt = Math.max(maxAlt, s.loop.model.pos.y);
      }
    }
    expect(maxAlt).toBeGreaterThan(1);
    expect(s.loop.model.landed).toBe(true); // po zatrzymaniu silników sam gaz w górę nie startuje
    expect(gate.running).toBe(false);
    expect(s.loop.log.inputs[0].frame.throttle).toBe(0); // gaz sprzed rozruchu zablokowany
    const log = s.finish({ savedAt: null });
    const r = replay(importLog(exportLog(log)), { profiles: PROFILES });
    expect(r.mismatches).toEqual([]);
    expect(r.finalHash).toBe(log.end.hash);
    expect(r.loop.model.pos).toEqual(s.loop.model.pos);
    expect(log.samples.length).toBeGreaterThan(5);
  });
});

describe('dźwięk', () => {
  it('obciążenie: na ziemi 0; w locie rośnie z gazem i prędkością, w granicach 0…1', () => {
    expect(soundLoad({ airborne: false, throttle: 1, speed: 20 })).toBe(0);
    expect(soundLoad({ airborne: true })).toBeCloseTo(0.35, 12);
    expect(soundLoad({ airborne: true, throttle: 0.5 })).toBeGreaterThan(soundLoad({ airborne: true }));
    expect(soundLoad({ airborne: true, speed: 5 })).toBeGreaterThan(soundLoad({ airborne: true }));
    expect(soundLoad({ airborne: true, throttle: 1, speed: 50 })).toBe(1);
    expect(soundLoad({ airborne: true, throttle: -1 })).toBe(0);
  });

  it('parametry: cisza przy stojących silnikach i suwaku 0; ton i głośność rosną z obciążeniem', () => {
    expect(soundParams({ rpm: 0, volume: 100 })).toMatchObject({ gain: 0, noiseGain: 0 });
    expect(soundParams({ rpm: 1, load: 1, volume: 0 }).gain).toBe(0);
    const idle = soundParams({ rpm: 1, load: 0, volume: 60 });
    const flight = soundParams({ rpm: 1, load: 0.8, volume: 60 });
    expect(idle.freqHz).toBe(140);
    expect(flight.freqHz).toBeGreaterThan(idle.freqHz);
    expect(flight.gain).toBeGreaterThan(idle.gain);
    expect(idle.gain).toBeCloseTo(0.6 * 0.65, 12);
    expect(soundParams({ rpm: 1, load: 1, volume: 500 }).gain).toBe(1);
  });

  it('brak Web Audio albo błąd przy tworzeniu – bez wyjątku', () => {
    const none = new DroneSound({ AudioContextClass: null, doc: null });
    none.unlock();
    none.update({ rpm: 1, load: 0, volume: 60 });
    const warn = console.warn;
    console.warn = () => {};
    try {
      const broken = new DroneSound({ AudioContextClass: class { constructor() { throw new Error('brak'); } }, doc: null });
      broken.unlock();
      broken.update({ rpm: 1, load: 0, volume: 60 });
      expect(broken.failed).toBe(true);
    } finally {
      console.warn = warn;
    }
  });

  it('kontekst powstaje dopiero po unlock; karta w tle – wstrzymany', () => {
    const calls = [];
    const param = () => ({ value: 0, setTargetAtTime() {} });
    const node = () => ({ gain: param(), frequency: param(), Q: param(), connect: (n) => n, start() {} });
    class Ctx {
      constructor() {
        calls.push('new');
        this.state = 'running';
        this.sampleRate = 8;
      }
      createGain() { return node(); }
      createBiquadFilter() { return node(); }
      createDynamicsCompressor() { return node(); }
      createOscillator() { return node(); }
      createBufferSource() { return node(); }
      createBuffer(_c, length) { return { getChannelData: () => new Float32Array(length) }; }
      suspend() { calls.push('suspend'); }
      resume() { calls.push('resume'); }
    }
    let onVisibility;
    const doc = { hidden: false, addEventListener: (_t, f) => { onVisibility = f; } };
    const s = new DroneSound({ AudioContextClass: Ctx, doc });
    s.update({ rpm: 1, load: 0, volume: 60 });
    expect(calls).toEqual([]);
    s.unlock();
    s.update({ rpm: 1, load: 0, volume: 60 });
    doc.hidden = true;
    onVisibility();
    doc.hidden = false;
    onVisibility();
    expect(calls).toEqual(['new', 'suspend', 'resume']);
    expect(s.failed).toBe(false);
  });

  it('suwak „Dźwięk” 0–100, domyślnie 60, w panelu dolnym i zapamiętywany; dźwięk poza symulacją', () => {
    const html = read('index.html');
    const dock = html.slice(html.indexOf('id="panel-dock"'), html.indexOf('<script'));
    expect(dock).toContain('<span>Dźwięk</span> <input type="range" id="volume" min="0" max="100" step="1" value="60"');
    expect(read('src/sim/app.js')).toContain('settings.volume = volume;');
    for (const f of ['src/sim/session.js', 'src/sim/core/loop.js', 'src/training/sesja.js']) expect(read(f), f).not.toMatch(/sound\.js|motorSpin|engines\.js/);
  });
});

describe('obroty śmigieł', () => {
  it('płynny rozruch i zatrzymanie, na końcu dokładnie 0', () => {
    let r = 0;
    r = stepRpm(r, true, DT);
    expect(r).toBeGreaterThan(0);
    expect(r).toBeLessThan(0.1);
    for (let i = 0; i < 5 * FPS; i++) r = stepRpm(r, true, DT);
    expect(r).toBeGreaterThan(0.99);
    r = stepRpm(r, false, DT);
    expect(r).toBeGreaterThan(0.9);
    for (let i = 0; i < 10 * FPS; i++) r = stepRpm(r, false, DT);
    expect(r).toBe(0);
    expect(stepRpm(0, true, -1)).toBe(0);
  });
});
