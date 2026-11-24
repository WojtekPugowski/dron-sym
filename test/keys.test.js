import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { KeyboardSource, hasShortcutModifier } from '../src/input/keyboard.js';
import { handleSimKey, fPositionButtons } from '../src/sim/keys.js';
import { PROFILES } from '../src/profiles.js';
import { FlightSession, sessionStartOptions } from '../src/sim/session.js';

/** Minimalny cel zdarzeń (bez DOM). */
function fakeTarget() {
  const h = {};
  return {
    addEventListener: (t, f) => ((h[t] ??= []).push(f)),
    removeEventListener: () => {},
    fire(type, init = {}) {
      const e = { code: '', repeat: false, metaKey: false, ctrlKey: false, altKey: false, target: null, defaultPrevented: false, stopped: false, ...init };
      e.preventDefault = () => (e.defaultPrevented = true);
      e.stopPropagation = () => (e.stopped = true);
      for (const f of h[type] ?? []) f(e);
      return e;
    },
  };
}

describe('klawiatura – skróty przeglądarki (błąd z testu ręcznego 23.11.2026)', () => {
  it('Cmd+R / Ctrl+R / Alt+R: nie trafia do symulatora i nie jest blokowane (bez preventDefault)', () => {
    for (const mod of ['metaKey', 'ctrlKey', 'altKey']) {
      const t = fakeTarget();
      const kb = new KeyboardSource({ target: t });
      const e = t.fire('keydown', { code: 'KeyR', [mod]: true });
      expect(e.defaultPrevented, mod).toBe(false);
      expect(kb.getState().gimbal, mod).toBe(0);
      expect(hasShortcutModifier(e)).toBe(true);
    }
  });

  it('bez modyfikatora R/F nadal sterują gimbalem i są blokowane', () => {
    const t = fakeTarget();
    const kb = new KeyboardSource({ target: t });
    expect(t.fire('keydown', { code: 'KeyR' }).defaultPrevented).toBe(true);
    expect(kb.getState().gimbal).toBe(1);
    t.fire('keyup', { code: 'KeyR' });
    expect(kb.getState().gimbal).toBe(0);
  });

  it('brak „zawieszonego” R/F: przytrzymane R, potem Cmd (keyup nie dociera) → stan czyszczony; keyup z modyfikatorem zdejmuje klawisz', () => {
    const t = fakeTarget();
    const kb = new KeyboardSource({ target: t });
    t.fire('keydown', { code: 'KeyR' });
    t.fire('keydown', { code: 'MetaLeft', metaKey: true });
    expect(kb.getState().gimbal).toBe(0);
    t.fire('keydown', { code: 'KeyF' });
    t.fire('keyup', { code: 'KeyF', metaKey: true });
    expect(kb.getState().gimbal).toBe(0);
  });

  it('klawisze sterowania dronem z modyfikatorem też są ignorowane (Cmd+W, Cmd+S, Cmd+A)', () => {
    const t = fakeTarget();
    const kb = new KeyboardSource({ target: t });
    for (const code of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'KeyZ', 'KeyX']) expect(t.fire('keydown', { code, metaKey: true }).defaultPrevented).toBe(false);
    expect(kb.getState()).toEqual({ roll: 0, pitch: 0, yaw: 0, throttle: 0, gimbal: 0, zoom: 0 });
  });
});

describe('klawisze symulatora (C, T, 1/2/3)', () => {
  const run = (e, typing) => {
    const calls = [];
    const actions = { Digit1: () => calls.push('1'), KeyT: () => calls.push('T') };
    const ev = { code: 'Digit1', repeat: false, metaKey: false, ctrlKey: false, altKey: false, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {}, ...e };
    const handled = handleSimKey(ev, actions, typing);
    return { calls, handled, ev };
  };

  it('jedno naciśnięcie = jedna akcja, klawisz blokowany', () => {
    const r = run({});
    expect(r.calls).toEqual(['1']);
    expect(r.handled).toBe(true);
    expect(r.ev.defaultPrevented).toBe(true);
  });

  it('event.repeat (przytrzymanie): bez ponownej zmiany, ale klawisz nie trafia do KeyboardSource', () => {
    const r = run({ repeat: true });
    expect(r.calls).toEqual([]);
    expect(r.handled).toBe(true);
  });

  it('z Cmd / Ctrl / Alt albo w polu tekstowym: ignorowane i niezablokowane', () => {
    for (const m of ['metaKey', 'ctrlKey', 'altKey']) {
      const r = run({ [m]: true });
      expect(r.calls, m).toEqual([]);
      expect(r.handled).toBe(false);
      expect(r.ev.defaultPrevented).toBe(false);
    }
    const r = run({}, true);
    expect(r.calls).toEqual([]);
    expect(r.ev.defaultPrevented).toBe(false);
  });

  it('nieobsługiwany klawisz i klucze z prototypu (np. „constructor”) – nie obsługiwane', () => {
    expect(run({ code: 'KeyZ' }).handled).toBe(false);
    expect(run({ code: 'constructor' }).handled).toBe(false);
  });

  it('app.js obsługuje klawisze przez handleSimKey (bez własnej kopii logiki)', () => {
    const app = readFileSync('src/sim/app.js', 'utf8');
    expect(app).toContain("import { handleSimKey, fPositionButtons, createSimActions } from './keys.js'");
    expect(app).toMatch(/handleSimKey\(e, \{[^}]*Digit1: switchAt\(0\)/);
  });
});

describe('jedno naciśnięcie = jedna zmiana (przypadek a: odświeżanie interfejsu)', () => {
  const start = (o = {}) => {
    const s = new FlightSession({ profiles: PROFILES });
    s.start(sessionStartOptions({ profileId: 'm4t', flightCategory: 'otwarta', seed: 3, ...o }));
    return s;
  };

  it('przełącznik: zmiana obowiązuje po następnym kroku; do tego czasu cel (targetSwitchPos) jest już nowy', () => {
    const s = start();
    expect(s.loop.switchPos).toBe('N');
    if (s.loop.targetSwitchPos !== 'S') s.loop.setSwitch('S');
    expect(s.loop.switchPos).toBe('N'); // stan sesji jeszcze stary – interfejs musi odświeżyć po kroku
    expect(s.loop.targetSwitchPos).toBe('S');
    s.stepTick({});
    expect(s.loop.switchPos).toBe('S');
    expect(s.loop.model.mode).toBe('S');
  });

  it('dwa naciśnięcia tej samej pozycji przed krokiem (klik + klik) = jeden wpis w settings', () => {
    const s = start();
    for (let i = 0; i < 2; i++) if (s.loop.targetSwitchPos !== 'S') s.loop.setSwitch('S');
    s.stepTick({});
    s.stepTick({});
    expect(s.loop.log.settings.filter((e) => e.key === 'switchPos')).toHaveLength(1);
    expect(s.loop.log.events.filter((e) => e.type === 'tryb.zmiana')).toHaveLength(1);
  });

  it('klawisz T: kolejne naciśnięcia przed krokiem liczą się względem ostatniej zgłoszonej pozycji (A → T → A)', () => {
    const s = start({ switchPos: 'F' });
    s.loop.setSwitch('F');
    s.stepTick({});
    expect(s.toggleFPosition().position).toBe('T');
    expect(s.toggleFPosition().position).toBe('A');
    s.stepTick({});
    expect(s.loop.fPosition).toBe('A');
    expect(s.toggleFPosition().position).toBe('T');
    s.stepTick({});
    expect(s.loop.fPosition).toBe('T');
    expect(s.loop.log.settings.filter((e) => e.key === 'fPosition').map((e) => e.value)).toEqual(['T', 'A', 'T']);
  });

  it('app.js: przyciski odświeżane po każdej klatce ze stanu sesji (syncControls), nie tylko w obsłudze klawisza', () => {
    const app = readFileSync('src/sim/app.js', 'utf8');
    expect(app).toMatch(/session\.advance\(.*\);[\s\S]{0,200}syncControls\(\)/);
    expect(readFileSync('src/sim/keys.js', 'utf8')).toContain('targetSwitchPos'); // wspólna tabela akcji (klawisze i pad)
    expect(app).toContain('fPositionButtons(session.loop.switchPos, session.loop.fPosition)');
  });
});

describe('przyciski T/A: stan z sesji (decyzja 23.11.2026)', () => {
  it('N / S: nieaktywne, niepodświetlone, z podpisem; F: aktywne, podświetlona bieżąca pozycja', () => {
    for (const sw of ['N', 'S']) for (const f of ['T', 'A']) expect(fPositionButtons(sw, f)).toEqual({ active: false, on: { T: false, A: false }, noteVisible: true });
    expect(fPositionButtons('F', 'T')).toEqual({ active: true, on: { T: true, A: false }, noteVisible: false });
    expect(fPositionButtons('F', 'A')).toEqual({ active: true, on: { T: false, A: true }, noteVisible: false });
  });

  it('interfejs: podpis „Dostępne tylko w pozycji F przełącznika”, etykieta bez zmian, przyciski ze stanu sesji', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain('id="fpos-note" hidden>Dostępne tylko w pozycji F przełącznika</p>');
    expect(html).toContain('Pozycja F: T / A <span class="muted small">(domyślnie A), klawisz T</span>');
    const app = readFileSync('src/sim/app.js', 'utf8');
    expect(app).toContain('fPositionButtons(session.loop.switchPos, session.loop.fPosition)');
    expect(app).toMatch(/\$\('fpos-note'\)\.hidden = !fb\.noteVisible/);
  });
});
