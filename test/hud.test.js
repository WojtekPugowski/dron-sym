// Telemetria i podpowiedź nad obrazem (01.01.2027): opisy tylko na ziemi, kolejność podpowiedzi, jedna szerokość bloku.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Hud } from '../src/sim/hud.js';
import { pilotHint, ENGINE_HINT, PILOT_HINT, PORT_NO_DATA_HINT } from '../src/sim/screenLogic.js';
import { FlightModel } from '../src/sim/flightModel.js';
import { PROFILES } from '../src/profiles.js';

const read = (f) => readFileSync(f, 'utf8');

/** Hud na atrapie DOM: tylko pola [data-k] z index.html, klasy i licznik przełączeń. */
function fakeHud() {
  const node = (k) => {
    const classes = new Set();
    const n = {
      dataset: { k }, style: { setProperty() {} }, hidden: false, textContent: '', innerHTML: '', toggles: 0, classes,
      setAttribute() {}, querySelector: () => node('svg'),
      classList: { toggle(name, on) { n.toggles++; if (on) classes.add(name); else classes.delete(name); } },
    };
    return n;
  };
  const nodes = [...read('index.html').matchAll(/data-k="(\w+)"/g)].map((m) => node(m[1]));
  const hud = new Hud({ querySelectorAll: () => nodes });
  const model = new FlightModel({ profile: PROFILES.m4t });
  const state = {
    model, gimbalPitch: 0, gimbalError: false, zoomFactor: 1, zoomEnabled: true, lensId: 'wide', profileId: 'm4t',
    cameraMode: 'fpv', exerciseNumber: null, flightTicks: 0, hz: 120, sticks: { roll: 0, pitch: 0, yaw: 0, throttle: 0 },
    engine: 'off', engineProgress: 0, needsPilot: false, needsPort: false,
  };
  return { hud, state, el: hud.el, update: (o = {}) => { Object.assign(state, o); hud.update(state); } };
}

describe('małe opisy telemetrii', () => {
  it('widoczne na ziemi, ukryte w locie; klasa zmieniana tylko przy zmianie m.landed', () => {
    const { el, state, update } = fakeHud();
    update();
    expect(el.hud.classes.has('w-locie')).toBe(false);
    state.model.landed = false;
    update();
    update();
    expect(el.hud.classes.has('w-locie')).toBe(true);
    expect(el.hud.toggles).toBe(2);
    state.model.landed = true;
    update();
    expect(el.hud.classes.has('w-locie')).toBe(false);
  });
  it('CSS ukrywa w locie tylko <small>; skróty są poza <small>', () => {
    expect(read('src/sim/sim.css')).toContain('.hud.w-locie small { display: none; }');
    const html = read('index.html');
    const hud = html.slice(html.indexOf('class="hud"'), html.indexOf('id="yard-map"')).replace(/<small>[^<]*<\/small>/g, '');
    for (const t of ['SPD', 'ALT', 'VS', 'D <span', 'WS', 'AMSL']) expect(hud, t).toContain(t);
  });
});

describe('tarcza kompasu', () => {
  it('tylko litery N, E, S, W (i H), bez liczb; kreski co 10°, dłuższe co 30°', () => {
    const svg = fakeHud().el.compass.innerHTML;
    expect([...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1])).toEqual(['N', 'E', 'S', 'W', 'H']);
    expect(svg.match(/stroke="#fff" stroke-width="1.2"/g)).toHaveLength(36);
    expect(svg.match(/y2="-43" stroke="#fff"/g)).toHaveLength(12);
    expect(svg.match(/y2="-46" stroke="#fff"/g)).toHaveLength(24);
  });
});

describe('podpowiedź nad obrazem: pilot niepołączony → zły port → rozruch', () => {
  it('kolejność', () => {
    expect(PORT_NO_DATA_HINT).toBe('Brak danych z drążków: Ustawienia → Zmień port');
    expect(pilotHint({ needsPilot: true, needsPort: true })).toBe(PILOT_HINT);
    expect(pilotHint({ needsPilot: false, needsPort: true })).toBe(PORT_NO_DATA_HINT);
    expect(pilotHint({ needsPilot: false, needsPort: false })).toBe(ENGINE_HINT);
    expect(read('docs/wiedza/komunikaty.md')).toContain(PORT_NO_DATA_HINT);
  });
  it('na ekranie: po nadejściu danych wraca rozruch; w locie nic', () => {
    const { el, state, update } = fakeHud();
    update({ needsPort: true });
    expect([el.engineHint.hidden, el.engineHint.textContent]).toEqual([false, PORT_NO_DATA_HINT]);
    update({ needsPort: false });
    expect([el.engineHint.hidden, el.engineHint.textContent]).toEqual([false, ENGINE_HINT]);
    update({ needsPort: true, engine: 'on' });
    expect(el.engineHint.hidden).toBe(false);
    update({ needsPort: false });
    expect(el.engineHint.hidden).toBe(true);
    state.model.landed = false;
    update({ needsPort: true });
    expect(el.engineHint.hidden).toBe(true);
  });
  it('app.js: zły port tylko dla połączonego pilota USB bez danych', () => {
    expect(read('src/sim/app.js')).toContain("screen.needsPort = comboSource && sourceName === 'rc' && rc.connected && rc.noData;");
  });
});

describe('szerokość bloku z jednego źródła', () => {
  const css = read('src/sim/sim.css');
  it('--hud-k zdefiniowane raz; .hud i --mid panelu dolnego liczone z tych samych zmiennych; app.js mierzy .hud', () => {
    expect(css.match(/--hud-k:/g)).toHaveLength(1);
    expect(css).toContain('--hud-k: 0.7;');
    expect(css).toContain('--hud-w: calc(56 * var(--hud-k));');
    expect(css).toContain('width: calc(var(--u) * var(--hud-w));');
    expect(css).toContain('left: min(50%, calc(100% - var(--side) - var(--u) * var(--hud-mid)));');
    expect(css).toContain('--mid: min(50vw, calc(100vw - var(--side) - min(1vw, 1.6vh) * var(--hud-mid)));');
    expect(css).not.toMatch(/\* (56|28\.5)\)/);
    expect(read('src/sim/app.js')).toContain("hudWidth: document.querySelector('.hud').offsetWidth");
  });
});
