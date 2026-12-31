// P12 część 1: ekran lotu – logika bez DOM (src/sim/screenLogic.js), małe okno (cameras.js) i układ (index.html, app.js).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  formatNumber, formatDegrees, formatHeading, formatFlightTime, FlightTimer, homeMarker, barTop, stickPercent,
  mapTransform, stateMessage, panelClosedAfter, sideCollapsedAtStart, profileFor,
} from '../src/sim/screenLogic.js';
import { CameraRig, configureCameras, FLAT_CLEARANCE_M } from '../src/sim/cameras.js';
import { AREAS } from '../src/areas/loader.js';
import { FlightModel } from '../src/sim/flightModel.js';
import { FlightSession } from '../src/sim/session.js';
import { handleSimKey } from '../src/sim/keys.js';
import { PROFILES } from '../src/profiles.js';
import { PHYS_HZ } from '../src/sim/flightModel.js';

const read = (f) => readFileSync(f, 'utf8');

describe('formatowanie', () => {
  it('przecinek dziesiętny, minus U+2212, bez „−0,0”', () => {
    expect(formatNumber(12.34)).toBe('12,3');
    expect(formatNumber(-1.5)).toBe('\u22121,5');
    expect(formatNumber(-0.04)).toBe('0,0');
    expect(formatNumber(0)).toBe('0,0');
    expect(formatDegrees(-10.2)).toBe('\u221210°');
    expect(formatDegrees(-0.4)).toBe('0°');
  });
  it('kurs trzycyfrowy', () => {
    expect([0, 7, 90, 359.6, -90].map(formatHeading)).toEqual(['000', '007', '090', '000', '270']);
  });
  it('paski i drążki: środek 50 %, przycięcie', () => {
    expect(barTop(0, 1.8)).toBe(50);
    expect(barTop(100, 1.8)).toBe(100);
    expect(barTop(2, -20)).toBe(10);
    expect(stickPercent(0)).toBe(50);
    expect(stickPercent(1)).toBe(85);
    expect(stickPercent(1, true)).toBe(15);
    expect(stickPercent(5)).toBe(85);
    expect(stickPercent(undefined)).toBe(50);
  });
});

describe('kompas: kierunek do H', () => {
  it('dron na północ od H z kursem 0 – H za dronem; z kursem 180 – przed dronem', () => {
    // z rośnie na południe, więc z = −10 to 10 m na północ od startu
    expect(homeMarker(0, -10, 0).bearing).toBeCloseTo(180, 10);
    expect(homeMarker(0, -10, 0).y).toBeCloseTo(11, 10);
    expect(homeMarker(0, -10, 180).bearing).toBeCloseTo(0, 10);
  });
  it('dron na wschód od H, kurs 0 – H po lewej; promień rośnie do 26; przy H ukryty', () => {
    const h = homeMarker(10, 0, 0);
    expect(h.bearing).toBeCloseTo(270, 10);
    expect(h.x).toBeCloseTo(-11, 10);
    expect(Math.hypot(homeMarker(500, 0, 0).x, homeMarker(500, 0, 0).y)).toBeCloseTo(26, 10);
    expect(homeMarker(0.5, 0, 0).visible).toBe(false);
    expect(homeMarker(2, 0, 0).visible).toBe(true);
  });
});

describe('mapa placu: skala', () => {
  it('wszystkie punkty w oknie z marginesem, jedna skala, północ u góry', () => {
    const t = mapTransform([{ x: -10, z: -25 }, { x: 10, z: -5 }, { x: 0, z: 0 }], 190, 124, 3);
    expect(t.k).toBeCloseTo(124 / 31, 10);
    expect(t.X(0)).toBeCloseTo(95, 10);
    expect(t.Z(-25)).toBeCloseTo(3 * t.k, 10);
    expect(t.Z(0)).toBeCloseTo(124 - 3 * t.k, 10);
  });
});

describe('stan i czas lotu', () => {
  it('komunikat stanu z numerem ćwiczenia', () => {
    expect(stateMessage({ landed: true, crashed: false, exerciseNumber: null })).toEqual({ kind: 'ziemia', text: 'Na ziemi' });
    expect(stateMessage({ landed: false, crashed: false, exerciseNumber: 1 })).toEqual({ kind: 'lot', text: 'W locie – ćwiczenie 1' });
    expect(stateMessage({ landed: false, crashed: true, exerciseNumber: 9 })).toEqual({ kind: 'rozbicie', text: 'Rozbicie – ćwiczenie 9' });
  });
  it('czas lotu z kroków symulacji: tylko w powietrzu, stoi po przyziemieniu, zeruje się w nowej sesji', () => {
    const s = new FlightSession({ profiles: PROFILES });
    s.start({ profileId: 'm4t', flightCategory: 'otwarta', seed: 3 });
    const timer = new FlightTimer();
    const ticks = () => timer.ticks(s.loop.log, s.loop.tick);
    for (let i = 0; i < PHYS_HZ; i++) s.stepTick({});
    expect(ticks()).toBe(0);
    for (let i = 0; i < 2 * PHYS_HZ; i++) s.stepTick({ throttle: 1 });
    const inAir = ticks();
    expect(inAir).toBeGreaterThan(PHYS_HZ);
    for (let i = 0; i < 20 * PHYS_HZ && !s.loop.model.landed; i++) s.stepTick({ throttle: -1 });
    expect(s.loop.model.landed).toBe(true);
    const landed = ticks();
    for (let i = 0; i < PHYS_HZ; i++) s.stepTick({});
    expect(ticks()).toBe(landed);
    s.start({ profileId: 'm4t', flightCategory: 'otwarta', seed: 3 });
    expect(ticks()).toBe(0);
    expect(formatFlightTime(0, PHYS_HZ)).toBe('0:00');
    expect(formatFlightTime(75 * PHYS_HZ, PHYS_HZ)).toBe('1:15');
  });
});

describe('panel dolny', () => {
  it('zamyka się przy starcie; po lądowaniu zostaje zamknięty; otwarty w locie zostaje otwarty', () => {
    expect(panelClosedAfter(false, true, true)).toBe(false);
    expect(panelClosedAfter(false, true, false)).toBe(true);
    expect(panelClosedAfter(true, false, true)).toBe(true);
    expect(panelClosedAfter(false, false, false)).toBe(false);
  });
  it('klawisz M przez handleSimKey – nie w polu tekstowym i nie z Cmd', () => {
    let n = 0;
    const ev = (o) => ({ code: 'KeyM', repeat: false, preventDefault() {}, stopPropagation() {}, ...o });
    const actions = { KeyM: () => n++ };
    handleSimKey(ev({}), actions);
    handleSimKey(ev({}), actions, true);
    handleSimKey(ev({ metaKey: true }), actions);
    handleSimKey(ev({ repeat: true }), actions);
    expect(n).toBe(1);
    expect(read('src/sim/app.js')).toContain('KeyM: toggleDock');
  });
  it('index.html: przycisk z aria-expanded, drążki, lista „Ćwiczenie”, Reset, kamera, „Ćwiczenie” i „Ustawienia”', () => {
    const html = read('index.html');
    expect(html).toMatch(/id="btn-dock" aria-expanded="true"[^>]*>Zamknij panel ▾</);
    const dock = html.slice(html.indexOf('id="panel-dock"'), html.indexOf('<script'));
    for (const t of ['data-k="stickL"', 'data-k="stickR"', 'id="exercise"', 'id="btn-reset"', 'id="btn-camera"', 'id="btn-open-exercise"', 'id="btn-open-settings"']) {
      expect(dock, t).toContain(t);
    }
    expect(html.match(/id="exercise"/g)).toHaveLength(1);
    expect(html).toMatch(/id="yard-map-toggle" checked \/> Mapa placu/);
  });
});

describe('panele i profil przy starcie (P12 część 2)', () => {
  it('rozbicie otwiera panel dolny – także zamknięty przy starcie', () => {
    expect(panelClosedAfter(true, false, false, true)).toBe(false);
    expect(panelClosedAfter(false, true, false, true)).toBe(false);
    expect(panelClosedAfter(true, false, false, false)).toBe(true);
    // app.js: boczny zostaje zwinięty, bez zmiany zapisanego wyboru
    expect(read('src/sim/app.js')).toContain('if (crashedNow) setSideCollapsed(true, { remember: false });');
  });
  it('panel boczny: bez zapisu zwinięty, zapisany wybór zostaje', () => {
    expect([undefined, true, false].map(sideCollapsedAtStart)).toEqual([true, true, false]);
  });
  it('profil: bez zapisu „4T” w obszarze szkoleniowym, „Mini4” w pozostałych; zapisany wybór zostaje', () => {
    const p = (stored, areaId, category = 'otwarta') => profileFor({ stored, areaId, category });
    expect(p(null, 'szkoleniowy')).toBe('m4t');
    expect(p(null, 'test-1x1')).toBe('mini4pro');
    expect(p(null, 'przybyslawice')).toBe('mini4pro');
    expect(p('mini4pro', 'szkoleniowy')).toBe('mini4pro');
    expect(p('m4t', 'test-1x1')).toBe('m4t');
    expect(p('nie-ma', 'szkoleniowy')).toBe('m4t');
    expect(p('mini4pro', 'szkoleniowy', 'szczegolna')).toBe('m4t');
  });
  it('brak danych trybu – w „Ustawieniach” przy profilu, nie na ekranie lotu; bez kafelka „kamera” i pola „wejście”', () => {
    const html = read('index.html');
    const screen = html.slice(html.indexOf('id="ekran"'), html.indexOf('<aside id="panel">'));
    for (const t of ['data-k="fallback"', 'data-k="camera"', 'data-k="input"', 'kamera</b>', '<small>wejście</small>']) expect(screen, t).not.toContain(t);
    expect(html.indexOf('id="spec-fallback"')).toBeGreaterThan(html.indexOf('id="spec"'));
    expect(html.indexOf('id="spec-fallback"')).toBeLessThan(html.indexOf('id="spec-notes"'));
    expect(read('src/sim/app.js')).toContain("$('spec-fallback').textContent = fallback;");
  });
  it('mapa placu: podpis nad rysunkiem', () => {
    expect(read('src/sim/sim.css')).toMatch(/#yard-map span \{[^}]*top: auto; bottom: calc\(100% \+ 2px\);/);
  });
});

describe('stała wielkość ekranu przy panelach (P12 część 3)', () => {
  const css = read('src/sim/sim.css');
  const rule = (selector) => css.match(new RegExp(`^${selector.replace(/[#.]/g, '\\$&')} \\{([^}]*)\\}`, 'm'))[1];
  it('#ekran i obraz zajmują całe okno – rozmiar, kadr i --u nie zależą od paneli', () => {
    const ekran = rule('#ekran');
    expect(ekran).toContain('--u: min(1cqw, 1.6cqh);');
    expect(ekran).toContain('top: 0; left: 0; right: 0; bottom: 0;');
    expect(ekran).not.toMatch(/--dock|--side/);
    expect(rule('#view')).toContain('inset: 0; width: 100%; height: 100%;');
    expect(css).not.toMatch(/--u:[^;]*var\(--(dock|side)/);
  });
  it('telemetria, mapa, małe okno i napis źródła przesuwają się o panel dolny; boczny między paskiem a dolnym', () => {
    for (const s of ['.hud', '.okno', '#area-source']) expect(rule(s), s).toMatch(/bottom: calc\([^;]*\+ var\(--dock\)\)/);
    const panel = rule('#panel');
    expect(panel).toContain('top: calc(min(1vw, 1.6vh) * 6);');
    expect(panel).toContain('bottom: var(--dock);');
    expect(rule('#area-messages')).toContain('right: max(var(--u) * 10, var(--side));');
    const app = read('src/sim/app.js');
    for (const f of ['function setDockClosed', 'function setSideCollapsed']) {
      const body = app.slice(app.indexOf(f), app.indexOf('\n}\n', app.indexOf(f)));
      expect(body, f).toContain('relayout();');
    }
  });
  it('czcionka systemowa, podpis małego okna wg kamery, etykieta obiektywu tylko w „Gimbal (z drona)”', () => {
    for (const f of ['src/sim/sim.css', 'src/sim/yardMap.js', 'index.html']) expect(read(f), f).not.toContain('Arial Narrow');
    expect(read('src/sim/app.js')).toContain("rig.mode === 'pilot' ? 'Widok z gimbala' : 'Widok pilota z ziemi'");
    expect(read('src/sim/hud.js')).toContain("this.el.reticle.hidden = this.el.tag.hidden = s.cameraMode !== 'fpv'");
  });
});

describe('kamery nad ziemią w obszarach płaskich (P12 część 2)', () => {
  const dom = () => {
    const el = { style: {}, addEventListener() {}, removeEventListener() {} };
    el.ownerDocument = el;
    el.getRootNode = () => el;
    return el;
  };
  it('dron stoi na ziemi: kamera gimbala i małe okno ≥ 0,15 m, powyżej lądowiska', () => {
    expect(FLAT_CLEARANCE_M).toBe(0.15);
    for (const areaId of ['szkoleniowy', 'test-1x1']) {
      for (const id of ['m4t', 'mini4pro']) {
        const rig = new CameraRig();
        configureCameras(rig, { kamery: AREAS[areaId].kamery, domElement: dom() });
        const model = new FlightModel({ profile: PROFILES[id] });
        const offset = { x: 0, y: -0.04, z: -0.13 };
        const vec = new (rig.fpv.position.constructor)(offset.x, offset.y, offset.z);
        rig.mode = 'pilot'; // małe okno = widok z gimbala
        rig.update(model, 0, PROFILES[id].visualScale, vec, 0.016);
        expect(rig.fpv.position.y, `${areaId} ${id}`).toBe(0.15);
        expect(rig.insetCamera().position.y).toBe(0.15);
      }
    }
  });
  it('w powietrzu bez zmian; obszar z danych – własna powierzchnia', () => {
    const rig = new CameraRig();
    configureCameras(rig, { domElement: dom() });
    rig.update({ pos: { x: 0, y: 5, z: 0 }, heading: 0 }, 0, 1, new (rig.fpv.position.constructor)(0, -0.04, -0.13), 0.016);
    expect(rig.fpv.position.y).toBeCloseTo(5 + 0.035 - 0.04, 12);
    const clearanceAt = () => 3;
    configureCameras(rig, { view: { cameraFar: 4000, clearanceAt }, domElement: dom() });
    expect(rig.clearance).toBe(clearanceAt);
  });
});

describe('kamera i małe okno', () => {
  it('pierwsze uruchomienie – „Gimbal (z drona)”, zapisany wybór zostaje', () => {
    expect(read('src/sim/app.js')).toContain("rig.mode = rig.modes.includes(settings.camera) ? settings.camera : 'fpv';");
  });
  it('małe okno: pilot z ziemi, a przy kamerze „Pilot” – gimbal; własne proporcje, bez zmiany kamer głównych', () => {
    const rig = new CameraRig();
    rig.setAspect(2);
    rig.setInsetAspect(1.5);
    rig.fpv.position.set(1, 2, 3);
    rig.pilot.position.set(0, 1.7, 6);
    rig.mode = 'fpv';
    const a = rig.insetCamera();
    expect(a.position.toArray()).toEqual([0, 1.7, 6]);
    expect(a.aspect).toBe(1.5);
    expect(rig.pilot.aspect).toBe(2);
    rig.mode = 'pilot';
    const b = rig.insetCamera();
    expect(b.position.toArray()).toEqual([1, 2, 3]);
    expect(b.aspect).toBe(1.5);
    expect(rig.fpv.aspect).toBe(2);
    rig.setFov(35);
    expect(b.fov).not.toBeCloseTo(rig.fpv.fov, 3); // ten sam kąt po przekątnej, inne proporcje
    rig.setFar(4000);
    expect([rig.insetPilot.far, rig.insetGimbal.far]).toEqual([4000, 4000]);
  });
});
