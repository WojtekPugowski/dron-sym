// P4 etap 3: powiększenie kamery gimbala – ZoomController (src/sim/zoom.js), obiektyw i FOV (src/sim/optics.js),
// zoom w sesji i odtwarzaniu (src/sim/session.js), klawisze Z / X, HUD.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { ZoomController } from '../src/sim/zoom.js';
import { zoomOptics, LENS_LABELS } from '../src/sim/optics.js';
import { PROFILES } from '../src/profiles.js';
import { DT, PHYS_HZ } from '../src/sim/flightModel.js';
import { FlightSession, zoomFromLog, gimbalFromLog } from '../src/sim/session.js';
import { exportLog, importLog, LOG_FORMAT } from '../src/sim/core/flightLog.js';
import { replay } from '../src/sim/core/loop.js';
import { KeyboardSource } from '../src/input/keyboard.js';
import { combineInputs } from '../src/input/combine.js';

const run = (z, input, seconds) => {
  for (let i = 0; i < Math.round(seconds * PHYS_HZ); i++) z.update(input, DT);
  return z.factor;
};
const deg = (r) => (r * 180) / Math.PI;
const fovAt = (lensFov, k) => 2 * deg(Math.atan(Math.tan((lensFov * Math.PI) / 360) / k));

describe('ZoomController', () => {
  it('start 1×; pełne wychylenie = ×2 na sekundę (ILUSTRACYJNE); powrót do 1×', () => {
    const z = new ZoomController(PROFILES.m4t.camera);
    expect(z.factor).toBe(1);
    expect(z.enabled).toBe(true);
    expect(run(z, 1, 1)).toBeCloseTo(2, 10);
    expect(run(z, 1, 1)).toBeCloseTo(4, 9);
    expect(run(z, 0.5, 2)).toBeCloseTo(8, 9); // pół wychylenia: ×2 na 2 s
    expect(run(z, -1, 3)).toBeCloseTo(1, 9);
  });

  it('przycięcie do zakresu profilu „4T”: 1…112×', () => {
    const z = new ZoomController(PROFILES.m4t.camera);
    expect(run(z, -1, 2)).toBe(1);
    expect(run(z, 1, 10)).toBe(112); // 2^10 > 112
    expect(run(z, 1, 1)).toBe(112);
    expect(run(z, 0, 1)).toBe(112);
  });

  it('„Mini4”: zoom wyłączony – stałe 1× (do uzupełnienia); „4T + zestaw C5” – kamera jak „4T”', () => {
    const z = new ZoomController(PROFILES.mini4pro.camera);
    expect(z.enabled).toBe(false);
    expect(run(z, 1, 5)).toBe(1);
    expect(PROFILES['m4t-c5'].camera).toEqual(PROFILES.m4t.camera);
  });

  it('wejście 0, NaN i poza zakresem; brak danych kamery → 1×', () => {
    const z = new ZoomController(PROFILES.m4t.camera);
    expect(z.update(0, DT)).toBe(1);
    expect(z.update(NaN, DT)).toBe(1);
    const a = new ZoomController(PROFILES.m4t.camera);
    const b = new ZoomController(PROFILES.m4t.camera);
    run(a, 5, 1);
    run(b, 1, 1);
    expect(a.factor).toBe(b.factor); // przycięte do ±1
    expect(new ZoomController(undefined).enabled).toBe(false);
  });

  it('deterministyczny: ten sam ciąg wejść → bitowo ta sama krotność', () => {
    const seq = Array.from({ length: 2000 }, (_, i) => ((i * 7919) % 200) / 100 - 1);
    const a = new ZoomController(PROFILES.m4t.camera);
    const b = new ZoomController(PROFILES.m4t.camera);
    for (const v of seq) a.update(v, DT);
    for (const v of seq) b.update(v, DT);
    expect(Object.is(a.factor, b.factor)).toBe(true);
  });
});

describe('obiektyw i FOV (zoomOptics, renderowanie)', () => {
  const cam = PROFILES.m4t.camera;

  it('dane „4T” z bsp-4t.md (spec., 21.11.2026): 82° / 35° / 15°, ekw. 24 / 70 / 168 mm, maks. 112×', () => {
    expect(cam.lenses.map((l) => [l.id, l.fovDeg, l.focalEqMm])).toEqual([['szeroka', 82, 24], ['sredni-tele', 35, 70], ['tele', 15, 168]]);
    expect(cam.zoomMax).toBe(112);
    expect(cam.zoomDoublingsPerS).toBe(1);
  });

  it('1× – obiektyw szeroki, FOV 82°', () => {
    expect(zoomOptics(cam, 1)).toEqual({ lensId: 'szeroka', lensFactor: 1, fovDiagDeg: expect.closeTo(82, 10) });
    expect(zoomOptics(cam, 0.5).fovDiagDeg).toBeCloseTo(82, 10);
  });

  it('próg ok. 2,92× (70/24): poniżej szeroki z powiększeniem cyfrowym, od progu średni tele 35°', () => {
    const below = zoomOptics(cam, 2.9);
    expect(below.lensId).toBe('szeroka');
    expect(below.fovDiagDeg).toBeCloseTo(fovAt(82, 2.9), 10);
    const at = zoomOptics(cam, 70 / 24);
    expect(at.lensId).toBe('sredni-tele');
    expect(at.fovDiagDeg).toBeCloseTo(35, 10);
  });

  it('próg 7× (168/24): tele 15°; 112× – tele z powiększeniem cyfrowym 16×', () => {
    expect(zoomOptics(cam, 6.99).lensId).toBe('sredni-tele');
    expect(zoomOptics(cam, 7)).toMatchObject({ lensId: 'tele', fovDiagDeg: expect.closeTo(15, 10) });
    const max = zoomOptics(cam, 112);
    expect(max.lensId).toBe('tele');
    expect(max.fovDiagDeg).toBeCloseTo(fovAt(15, 16), 10);
  });

  it('FOV maleje monotonicznie w obrębie obiektywu', () => {
    let prev = Infinity;
    for (let k = 1; k < 2.9; k += 0.1) {
      const f = zoomOptics(cam, k).fovDiagDeg;
      expect(f).toBeLessThan(prev);
      prev = f;
    }
  });

  it('„Mini4”: zawsze obiektyw szeroki 82,1°; nazwy obiektywów po polsku', () => {
    expect(zoomOptics(PROFILES.mini4pro.camera, 5)).toEqual({ lensId: 'szeroka', lensFactor: 1, fovDiagDeg: expect.closeTo(fovAt(82.1, 5), 10) });
    expect(zoomOptics(PROFILES.mini4pro.camera, 1).fovDiagDeg).toBeCloseTo(82.1, 10);
    expect(LENS_LABELS).toEqual({ szeroka: 'szeroki', 'sredni-tele': 'średni tele', tele: 'tele' });
  });
});

describe('zoom w sesji i odtwarzaniu', () => {
  const opts = (o = {}) => ({ profileId: 'm4t', flightCategory: 'otwarta', seed: 21, ...o });
  const newSession = (o) => {
    const s = new FlightSession({ profiles: PROFILES });
    s.start(opts(o));
    return s;
  };

  it('zoom liczony w kroku po gimbalu, z tą samą ramką; poza stanem symulacji', () => {
    const s = newSession();
    s.stepTick({ zoom: 1 });
    expect(s.zoom.factor).toBeCloseTo(2 ** DT, 14);
    expect(s.loop.log.inputs[0].frame.zoom).toBe(1);
    // krotność poza skrótem stanu (w skrócie jest tylko ramka wejścia – P1)
    const snap = s.loop.snapshot();
    expect(Object.keys(snap)).not.toContain('zoom');
    expect(JSON.stringify(snap)).not.toContain(String(s.zoom.factor));
  });

  it('zoom nie zmienia wyników modelu (te same pozycje i telemetria z ruchem zoomu i bez)', () => {
    const a = newSession();
    const b = newSession();
    for (let i = 0; i < 3 * PHYS_HZ; i++) {
      a.stepTick({ throttle: 1, pitch: 0.5 });
      b.stepTick({ throttle: 1, pitch: 0.5, zoom: i % 240 < 120 ? 1 : -0.4 });
    }
    expect(b.zoom.factor).toBeGreaterThan(1);
    expect(b.loop.model.pos).toEqual(a.loop.model.pos);
    expect(b.loop.model.telemetry()).toEqual(a.loop.model.telemetry());
  });

  it('niezależny od podziału na klatki (ta sama liczba kroków → ta sama krotność)', () => {
    const a = newSession();
    const b = newSession();
    for (let i = 0; i < 240; i++) a.stepTick({ zoom: 0.7 });
    for (let i = 0; i < 8; i++) b.advance(30 * DT, { zoom: 0.7 });
    expect(b.loop.tick).toBe(240);
    expect(Object.is(a.zoom.factor, b.zoom.factor)).toBe(true);
  });

  it('reset, nowa sesja, zmiana profilu lub kategorii → 1×', () => {
    const s = newSession();
    for (let i = 0; i < 120; i++) s.stepTick({ zoom: 1 });
    expect(s.zoom.factor).toBeCloseTo(2, 10);
    s.start(opts(), { savedAt: 'reset' });
    expect(s.zoom.factor).toBe(1);
    for (let i = 0; i < 120; i++) s.stepTick({ zoom: 1 });
    s.start(opts({ profileId: 'm4t-c5', flightCategory: 'szczegolna' }));
    expect(s.zoom.factor).toBe(1);
    s.start(opts({ profileId: 'mini4pro' }));
    for (let i = 0; i < 120; i++) s.stepTick({ zoom: 1 });
    expect(s.zoom.factor).toBe(1); // „Mini4” – zoom wyłączony
  });

  it('nagranie → eksport → import → zoomFromLog = krotność na żywo; skróty zgodne; format dziennika 3', () => {
    const s = newSession({ seed: 777 });
    let frames = 0;
    while (s.loop.tick < 12 * PHYS_HZ) {
      const sec = s.loop.tick / PHYS_HZ;
      const input = {
        throttle: sec < 3 ? 1 : 0,
        pitch: sec > 3 && sec < 7 ? 0.6 : 0,
        gimbal: Math.sin(sec) * 0.5,
        zoom: sec < 2 ? 0 : sec < 6 ? 1 : sec < 8 ? -0.7 : sec < 9 ? 0.3 : 0,
      };
      s.advance(0.004 + (frames % 7) * 0.004, input);
      frames++;
    }
    const factor = s.zoom.factor;
    const pitch = s.gimbal.pitch;
    expect(factor).toBeGreaterThan(1);
    const log = s.finish({ savedAt: '2026-11-24T12:00:00.000Z' });
    expect(log.format).toBe(3);
    expect(LOG_FORMAT).toBe(3);
    const back = importLog(exportLog(log));
    expect(Object.is(zoomFromLog(back), factor)).toBe(true);
    expect(gimbalFromLog(back)).toBe(pitch);
    const r = replay(back, { profiles: PROFILES });
    expect(r.mismatches).toEqual([]);
    expect(r.finalHash).toBe(log.end.hash);
  });

  it('zoomFromLog: dziennik bez ruchu zoomu (np. wzorzec z P3) → 1×', () => {
    const log = JSON.parse(readFileSync('test/fixtures/dziennik-p3-bez-zoomu.json', 'utf8'));
    expect(log.inputs.every((e) => e.frame.zoom === 0)).toBe(true);
    expect(zoomFromLog(log)).toBe(1);
  });
});

describe('wejście zoomu: klawisze Z / X i łączenie źródeł', () => {
  function fakeTarget() {
    const h = {};
    return {
      addEventListener: (t, f) => ((h[t] ??= []).push(f)),
      removeEventListener: () => {},
      fire(type, init = {}) {
        const e = { code: '', repeat: false, metaKey: false, ctrlKey: false, altKey: false, target: null, defaultPrevented: false, ...init };
        e.preventDefault = () => (e.defaultPrevented = true);
        for (const f of h[type] ?? []) f(e);
        return e;
      },
    };
  }

  it('Z przybliża (+1), X oddala (−1), przytrzymanie = ciągły zoom; Z + X razem = 0', () => {
    const t = fakeTarget();
    const kb = new KeyboardSource({ target: t });
    expect(t.fire('keydown', { code: 'KeyZ' }).defaultPrevented).toBe(true);
    expect(kb.getState().zoom).toBe(1);
    t.fire('keydown', { code: 'KeyZ', repeat: true });
    expect(kb.getState().zoom).toBe(1);
    t.fire('keydown', { code: 'KeyX' });
    expect(kb.getState().zoom).toBe(0);
    t.fire('keyup', { code: 'KeyZ' });
    expect(kb.getState().zoom).toBe(-1);
    t.fire('keyup', { code: 'KeyX' });
    expect(kb.getState().zoom).toBe(0);
  });

  it('Cmd+Z / Ctrl+Z / Alt+X – ignorowane i nieblokowane (skróty przeglądarki)', () => {
    for (const [code, mod] of [['KeyZ', 'metaKey'], ['KeyZ', 'ctrlKey'], ['KeyX', 'altKey']]) {
      const t = fakeTarget();
      const kb = new KeyboardSource({ target: t });
      expect(t.fire('keydown', { code, [mod]: true }).defaultPrevented).toBe(false);
      expect(kb.getState().zoom).toBe(0);
    }
  });

  it('jak w app.js: RC-N1 (zoom 0) + klawisz Z → przybliżanie; przycisk ekranowy „−” silniej niż pad', () => {
    const rc = { roll: 0, pitch: 0, yaw: 0, throttle: 0, gimbal: 0.3, zoom: 0 };
    const aux = (kb, screen) => combineInputs({ zoom: kb }, { zoom: screen }).zoom;
    expect(combineInputs(rc, { zoom: aux(1, 0) })).toEqual({ ...rc, zoom: 1 });
    expect(combineInputs({ ...rc, zoom: 0.4 }, { zoom: aux(0, -1) }).zoom).toBe(-1);
  });
});

describe('HUD: „Powiększenie 2,0×”', () => {
  it('etykieta po polsku, przecinek dziesiętny, bez „ZOOM”', () => {
    const hud = readFileSync('src/sim/hud.js', 'utf8');
    expect(hud).toContain('<span>Powiększenie</span>');
    expect(hud).not.toMatch(/>ZOOM</);
    expect(hud).toContain("f.toFixed(1).replace('.', ',')");
    // ta sama formuła co formatZoom (hud.js importuje three.js – sprawdzenie bez importu)
    const formatZoom = (f) => `${f.toFixed(1).replace('.', ',')}×`;
    expect(formatZoom(2)).toBe('2,0×');
    expect(formatZoom(112)).toBe('112,0×');
    expect(hud).toContain("'do uzupełnienia'");
  });
});
