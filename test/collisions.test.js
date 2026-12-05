// P5 etap 4A – model kolizji (decyzje z 27.11.2026, docs/plan-p5.md, etap 4): kula drona, teren z wyrównaniem pod
// lądowiskiem, płaszczyzna poza kwadratem, obiekty z NMPT − NMT, przeszkody obszaru testowego, podkroki, rozbicie.
// Wyłącznie teren syntetyczny (bez danych rzeczywistych); dzienniki wzorcowe – odtworzenie bez zmian skrótów.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { PROFILES } from '../src/profiles.js';
import { FlightModel, DT, substeps, flatWorld, resolveLimits } from '../src/sim/flightModel.js';
import { SimLoop, replay, collisionWorldFor, TEST_AREA_ID } from '../src/sim/core/loop.js';
import { importLog, exportLog } from '../src/sim/core/flightLog.js';
import { FlightSession } from '../src/sim/session.js';
import {
  createTerrain, createAreaCollisionWorld, createBoxWorld, testAreaBoxes, createSimFrame, padFlatten, padFlatRadius,
  PAD_RADIUS_M, PAD_BLEND_M, MESH_STEP_M,
} from '../src/sim/terrain.js';
import { buildTerrainMesh } from '../src/sim/terrainMesh.js';
import TEST_OBSTACLES from '../src/areas/test-1x1-przeszkody.json';
import { OBJECT_FILES } from '../src/areas/loader.js';
import { crashMessage, MSG_CRASH_OBJECT, msgCrashTerrain, fmtSpeed } from '../src/sim/crashNotice.js';
import * as X from '../tools/exact-math.mjs';

// ---------- teren syntetyczny 200 × 200 m, krok 1 m, granice −100 … 100 ----------
// grunt 300 m; na wschód od x = 20 stok 45° (+1 m na metr); budynek 6 × 6 m, 12 m nad terenem, x ∈ [−40, −34),
// z ∈ [−3, 3); krzew 1,5 m (poniżej progu 2 m) w x ∈ [−20, −19), z ∈ [−3, 3); start w (0, 0)
const N = 200;
const layer = { width: N, height: N, resolutionM: 1, bounds: { minX: -100, minZ: -100, maxX: 100, maxZ: 100 } };
const groundFn = (x) => (x < 20 ? 300 : 300 + (x - 20));
function grid(f) {
  const a = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) a[j * N + i] = f(-100 + 0.5 + i, -100 + 0.5 + j);
  return a.buffer;
}
const nmt = grid((x) => groundFn(x));
const obs = grid((x, z) => (x >= -40 && x < -34 && z >= -3 && z < 3 ? 12 : x >= -20 && x < -19 && z >= -3 && z < 3 ? 1.5 : 0));
const terrain = createTerrain({ layer, nmt, obstacles: obs });
const start = { pos: { x: 0, z: 0 } };
const world = createAreaCollisionWorld(terrain, start);

const P = PROFILES;
const withRadius = (id, r) => {
  const p = structuredClone(P[id]);
  p.collision.promienKuliM = r;
  return p;
};
/** Kroki modelu z jednym wejściem; przerwanie po rozbiciu albo gdy `until(model)`. Zwraca liczbę kroków. */
function run(m, input, ticks, until = () => false) {
  for (let t = 0; t < ticks; t++) {
    m.step(input, DT);
    if (m.crash || until(m)) return t + 1;
  }
  return ticks;
}
const climb = (m, y) => run(m, { throttle: 1 }, 2000, (mm) => mm.pos.y >= y);

describe('kula drona i progi (profile)', () => {
  it('promień z wymiarów producenta, próg terenu = największe opadanie profilu + 1 m/s (ILUSTRACYJNE)', () => {
    expect(P.mini4pro.collision).toEqual({ promienKuliM: 0.2387, progTerenuMs: 6 });
    expect(P.m4t.collision).toEqual({ promienKuliM: 0.3843, progTerenuMs: 9 });
    expect(P['m4t-c5'].collision).toEqual(P.m4t.collision); // zestaw C5 – ten sam obrys (spec. nie podaje innego)
    // wyliczenia z wymiarów (bsp-mini4.md, bsp-4t.md, odczyt 27.11.2026)
    expect(0.5 * Math.hypot(298, 373) / 1000).toBeCloseTo(0.2387, 4);
    expect((0.5 * Math.hypot(307.0, 387.5) + (10.8 * 25.4) / 2) / 1000).toBeCloseTo(0.3843, 4);
  });

  it('promień i próg poza params – poza skrótem stanu i panelem edycji (nagłówek dziennika – format 3, 4B)', () => {
    for (const p of Object.values(P)) {
      expect(p.params).not.toHaveProperty('promienKuliM');
      expect(p.params).not.toHaveProperty('progTerenuMs');
    }
  });

  it('podkroki: 1 przy przesunięciu < r; floor(d / r) + 1 przy d ≥ r (przesunięcie w podkroku < r)', () => {
    expect(substeps(0.1, 0, 0, 0.2)).toBe(1);
    expect(substeps(0.2, 0, 0, 0.2)).toBe(2);
    expect(substeps(0.175, 0, 0, 0.02)).toBe(9);
    for (const n of [2, 5, 9]) expect(0.175 / substeps(0.175, 0, 0, 0.175 / n)).toBeLessThan(0.175 / n);
  });

  it('przy prędkości maksymalnej każdego profilu – 1 podkrok (przesunięcie w kroku < promień)', () => {
    for (const p of Object.values(P)) {
      for (const mode of p.modes.flatMap((m) => (m === 'F' ? ['T', 'A'] : [m]))) {
        const L = resolveLimits(p, mode);
        const d = Math.hypot(Math.max(L.forward, L.backward, L.sideways), Math.max(L.up, L.down)) * DT;
        expect(substeps(d, 0, 0, p.collision.promienKuliM), `${p.id} ${mode}`).toBe(1);
      }
    }
  });
});

describe('obiekty – rozbicie przy każdej prędkości', () => {
  it('przelot przez prostopadłościan (ściana na drodze) → rozbicie „obiekt”', () => {
    const w = createBoxWorld({ boxes: [{ id: 'sciana', minX: -5, minY: 0, minZ: -40.5, maxX: 5, maxY: 50, maxZ: -40 }] });
    const m = new FlightModel({ profile: P.m4t, mode: 'S', world: w });
    climb(m, 5);
    run(m, { pitch: 1 }, 2000);
    expect(m.crash?.przyczyna).toBe('obiekt');
    expect(m.crash.miejsce.z).toBeGreaterThan(-40); // przed ścianą (kula dotyka od południa)
    expect(m.crash.miejsce.z).toBeLessThanOrEqual(-40 + P.m4t.collision.promienKuliM);
    expect(m.crash.predkosc.calkowita).toBeGreaterThan(5);
    expect(m.crash.predkosc.normalna).toBeGreaterThan(5);
  });

  it('dotknięcie dachu z małą prędkością → rozbicie', () => {
    const w = createBoxWorld({ boxes: [{ id: 'dom', minX: -10, minY: 0, minZ: -40, maxX: 10, maxY: 10, maxZ: -20 }] });
    const m = new FlightModel({ profile: P.m4t, mode: 'T', world: w });
    climb(m, 12);
    run(m, { pitch: 1 }, 6000, (mm) => mm.pos.z < -30); // nad dach (2,8 m/s)
    expect(m.crash).toBeNull();
    run(m, {}, 600); // zawis
    run(m, { throttle: -0.05 }, 20000);
    expect(m.crash?.przyczyna).toBe('obiekt');
    expect(m.crash.predkosc.calkowita).toBeLessThan(0.5);
    expect(m.crash.miejsce.y).toBeCloseTo(10, 1);
  });

  it('obiekt w rastrze: komórka NMPT − NMT > 2 m = prostopadłościan od NMT do NMPT → rozbicie; poniżej progu – jak grunt', () => {
    // lot na zachód (kurs 270°) na wysokości 1 m: krzew 1,5 m (x = −20) bez rozbicia, budynek 12 m (x = −34) – rozbicie
    const m = new FlightModel({ profile: P.m4t, mode: 'S', world, homeHeading: 270 });
    climb(m, 1);
    run(m, { pitch: 0.3 }, 6000);
    expect(m.crash?.przyczyna).toBe('obiekt');
    expect(m.crash.miejsce.x).toBeGreaterThan(-34);
    expect(m.crash.miejsce.x).toBeGreaterThanOrEqual(-34 - 1e-9 - 0); // przed ścianą budynku
    expect(m.crash.miejsce.x).toBeLessThan(-34 + P.m4t.collision.promienKuliM + 0.1);
  });

  it('szybki przelot przez cienką przeszkodę → wykryty dzięki podkrokom', () => {
    // kula 2 cm, płyta 1 cm, 21 m/s: przesunięcie w kroku 0,175 m → 9 podkroków
    const profile = withRadius('m4t', 0.02);
    const plate = { id: 'plyta', minX: -5, minY: 0, minZ: -60.01, maxX: 5, maxY: 50, maxZ: -60 };
    const m = new FlightModel({ profile, mode: 'S', world: createBoxWorld({ boxes: [plate] }) });
    const free = new FlightModel({ profile, mode: 'S', world: createBoxWorld() });
    for (const x of [m, free]) climb(x, 5);
    let missedAtSteps = true;
    for (let t = 0; t < 4000 && !m.crash; t++) {
      m.step({ pitch: 1 }, DT);
      free.step({ pitch: 1 }, DT);
      // pozycje na końcu kroków (bez podkroków) nie dotykają płyty
      const c = { x: free.pos.x, y: free.pos.y + 0.02, z: free.pos.z };
      const dz = Math.max(plate.minZ - c.z, 0, c.z - plate.maxZ);
      if (dz <= 0.02) missedAtSteps = false;
    }
    expect(m.crash?.przyczyna).toBe('obiekt');
    expect(Math.abs(m.crash.predkosc.calkowita - 21)).toBeLessThan(0.5);
    expect(missedAtSteps).toBe(true);
  });
});

describe('teren – przyziemienie poniżej progu, rozbicie powyżej', () => {
  it('lądowanie na płaskim z największą prędkością opadania każdego profilu → przyziemienie (płaszczyzna i teren z danych)', () => {
    for (const p of Object.values(P)) {
      for (const w of [null, world]) {
        const m = new FlightModel({ profile: p, mode: 'S', world: w ?? undefined, home: { x: -60, y: 0, z: 40 } });
        climb(m, 60);
        let vMax = 0;
        run(m, { throttle: -1 }, 5000, (mm) => { vMax = Math.max(vMax, -mm.vel.y); return mm.landed; });
        expect(m.crash, `${p.id}`).toBeNull();
        expect(m.landed).toBe(true);
        expect(m.pos.y).toBe(0);
        expect(vMax).toBeCloseTo(Math.max(...Object.values(p.descent).filter((v) => v !== null)), 1); // filtr I rzędu – granica opadania
        expect(vMax).toBeLessThan(p.collision.progTerenuMs);
      }
    }
  });

  it('uderzenie w stok z dużą prędkością → rozbicie „teren” (składowa wzdłuż normalnej > próg)', () => {
    const m = new FlightModel({ profile: P.m4t, mode: 'S', world, homeHeading: 90 });
    climb(m, 4);
    run(m, { pitch: 1 }, 6000);
    expect(m.crash?.przyczyna).toBe('teren');
    expect(m.crash.predkosc.normalna).toBeGreaterThan(P.m4t.collision.progTerenuMs);
    const ratio = m.crash.predkosc.normalna / m.crash.predkosc.calkowita; // stok 45°: ok. cos 45° (prędkość prawie pozioma)
    expect(ratio).toBeGreaterThan(0.6);
    expect(ratio).toBeLessThan(0.8);
    expect(m.crash.miejsce.x).toBeGreaterThan(20);
  });

  it('wolny kontakt ze stokiem → przyziemienie bez ześlizgu, kula nie wnika w powierzchnię', () => {
    // start na stoku 45° (x = 40); opadanie 8 m/s → składowa normalna 5,7 m/s < 9 m/s
    const g = world.ground(40, 0, {});
    const m = new FlightModel({ profile: P.m4t, mode: 'S', world, home: { x: 40, y: g.y, z: 0 } });
    climb(m, g.y + 3);
    run(m, { throttle: -1 }, 3000, (mm) => mm.landed);
    expect(m.crash).toBeNull();
    expect(m.landed).toBe(true);
    const r = P.m4t.collision.promienKuliM;
    const q = {};
    const d2 = world.nearest(m.pos.x, m.pos.y + r, m.pos.z, r, q);
    expect(Math.sqrt(d2)).toBeGreaterThanOrEqual(r - 1e-6);
    const at = { ...m.pos };
    run(m, {}, 600); // bez drążków: stoi (bez ześlizgu)
    expect(m.pos).toEqual(at);
    expect(m.vel).toEqual({ x: 0, y: 0, z: 0 });
  });

  it('kąt stoku bez limitu: lot w poziomie wzdłuż stoku z małą prędkością – bez rozbicia', () => {
    const m = new FlightModel({ profile: P.m4t, mode: 'T', world, homeHeading: 90 });
    climb(m, 2);
    run(m, { pitch: 1 }, 12000, (mm) => mm.pos.x > 40);
    expect(m.crash).toBeNull();
    expect(m.pos.x).toBeGreaterThan(30); // wjechał na stok (wypychanie po normalnej)
  });
});

describe('powierzchnia kolizji: wyrównanie pod lądowiskiem, płaszczyzna poza kwadratem, AGL z surowego NMT', () => {
  // teren nachylony w obu osiach, żeby wyrównanie było widoczne
  const M = 60;
  const L2 = { width: M, height: M, resolutionM: 1, bounds: { minX: -30.3, minZ: -29.9, maxX: 29.7, maxZ: 30.1 } };
  const f = (x, z) => 200 + 0.2 * x - 0.1 * z;
  const g2 = new Float32Array(M * M);
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) g2[j * M + i] = f(L2.bounds.minX + 0.5 + i, L2.bounds.minZ + 0.5 + j);
  const o2 = new Float32Array(M * M);
  const st = { x: 0.2, z: -0.4 };
  const t2 = createTerrain({ layer: L2, nmt: g2.buffer, obstacles: o2.buffer });
  const w2 = createAreaCollisionWorld(t2, { pos: st });
  const mesh = buildTerrainMesh({ layer: L2, nmt: g2.buffer, obstacles: o2.buffer, start: st });

  it('ta sama funkcja i te same parametry co obraz: 4,83 m płasko + 6 m przejścia (ILUSTRACYJNE)', () => {
    expect(padFlatRadius()).toBe(PAD_RADIUS_M + MESH_STEP_M * Math.SQRT2);
    expect(padFlatRadius()).toBeCloseTo(4.83, 2);
    expect(PAD_BLEND_M).toBe(6);
    expect(mesh.padFlatRadiusM).toBe(padFlatRadius());
    expect(readFileSync('src/sim/terrainMesh.js', 'utf8')).toMatch(/import \{[^}]*padFlatten[^}]*\} from '\.\/terrain\.js'/);
  });

  it('pod lądowiskiem kolizje = obraz: płasko na wysokości startu (y = 0)', () => {
    for (let a = 0; a < 16; a++) {
      for (const d of [0, 0.5, 1, 2]) {
        const x = d * Math.cos(a), z = d * Math.sin(a);
        expect(w2.ground(x, z, {}).y).toBeCloseTo(0, 9);
        expect(mesh.terrainAt(x, z)).toBe(0);
      }
    }
  });

  it('w przejściu: wierzchołki kolizji = padFlatten(NMT − start) (ta sama funkcja co wierzchołki obrazu)', () => {
    const startH = t2.heightAt(st.x, st.z);
    let n = 0;
    for (let j = 0; j < M; j++) {
      for (let i = 0; i < M; i++) {
        const x = L2.bounds.minX + 0.5 + i, z = L2.bounds.minZ + 0.5 + j;
        const d = Math.hypot(x - st.x, z - st.z);
        if (d <= padFlatRadius() || d >= padFlatRadius() + PAD_BLEND_M) continue;
        const want = padFlatten(g2[j * M + i] - startH, x - st.x, z - st.z, padFlatRadius(), PAD_BLEND_M);
        expect(w2.ground(x - st.x, z - st.z, {}).y).toBeCloseTo(want, 9);
        n++;
      }
    }
    expect(n).toBeGreaterThan(50);
  });

  it('poza kwadratem – płaszczyzna na wysokości płaszczyzny z obrazu (edgeMeanY), normalna w górę', () => {
    for (const [x, z] of [[-40, 0], [40, 5], [0, -45], [3, 50], [-100, -100]]) {
      expect(w2.ground(x, z, {})).toEqual({ y: mesh.edgeMeanY, nx: 0, ny: 1, nz: 0 });
    }
    // przyziemienie na płaszczyźnie poza kwadratem
    const m = new FlightModel({ profile: P.mini4pro, mode: 'S', world: w2, home: { x: 50, y: mesh.edgeMeanY, z: 0 } });
    climb(m, mesh.edgeMeanY + 10);
    run(m, { throttle: -1 }, 3000, (mm) => mm.landed);
    expect(m.crash).toBeNull();
    expect(m.pos.y).toBe(mesh.edgeMeanY);
  });

  it('AGL, odległość od terenu i limit 120 m – z surowego NMT (bez wyrównania pod lądowiskiem)', () => {
    const frame = createSimFrame(t2, { pos: st });
    const p = { x: 2, y: 10, z: 1 }; // w strefie płaskiej lądowiska
    expect(w2.ground(p.x, p.z, {}).y).toBeCloseTo(0, 9);
    const rawAgl = p.y - (t2.heightAt(p.x + st.x, p.z + st.z) - frame.start.heightAmsl);
    expect(frame.aglAt(p)).toBeCloseTo(rawAgl, 9);
    expect(Math.abs(frame.aglAt(p) - p.y)).toBeGreaterThan(0.2); // różni się od wysokości nad płaskim lądowiskiem
    const a = frame.toArea(p);
    expect(t2.nearestTerrainDistance(a.x, a.y, a.z)).toEqual(t2.nearestTerrainDistanceFull(a.x, a.y, a.z));
  });
});

describe('rozbicie: zamrożenie, zdarzenie, koniec sesji', () => {
  // pętla na obszarze spoza listy (świat podany z zewnątrz): start, lot na północ w ścianę
  const wall = createBoxWorld({ boxes: [{ id: 'sciana', minX: -5, minY: 0, minZ: -30.5, maxX: 5, maxY: 50, maxZ: -30 }] });
  const crashLoop = (seed = 5) => {
    const loop = new SimLoop({ profiles: P, profileId: 'm4t', seed, flightCategory: 'otwarta', areaId: 'syntetyczny', switchPos: 'S', world: wall });
    let t = 0;
    for (; t < 150; t++) loop.stepTick({ throttle: 1 });
    while (!loop.finished && t < 20000) { loop.stepTick({ pitch: 1 }); t++; }
    return loop;
  };

  it('po rozbiciu model zamrożony – kolejne kroki nic nie zmieniają', () => {
    const w = createBoxWorld({ boxes: [{ id: 'sciana', minX: -5, minY: 0, minZ: -20.5, maxX: 5, maxY: 50, maxZ: -20 }] });
    const m = new FlightModel({ profile: P.m4t, mode: 'S', world: w });
    climb(m, 5);
    run(m, { pitch: 1 }, 2000);
    expect(m.crash).not.toBeNull();
    const before = structuredClone({ pos: m.pos, vel: m.vel, heading: m.heading, tilt: m.tilt, time: m.time, crash: m.crash, landed: m.landed });
    for (let i = 0; i < 240; i++) m.step({ throttle: 1, pitch: -1, yaw: 1 }, DT);
    expect({ pos: m.pos, vel: m.vel, heading: m.heading, tilt: m.tilt, time: m.time, crash: m.crash, landed: m.landed }).toEqual(before);
    expect(m.telemetry().crashed).toBe(true);
  });

  it('zdarzenie lot.rozbicie { przyczyna, predkosc, miejsce } i sesja.koniec w tym samym kroku', () => {
    const loop = crashLoop();
    expect(loop.finished).toBe(true);
    const ev = loop.log.events;
    const crash = ev.find((e) => e.type === 'lot.rozbicie');
    const end = ev.at(-1);
    expect(crash.data.przyczyna).toBe('obiekt');
    expect(Object.keys(crash.data.predkosc).sort()).toEqual(['calkowita', 'normalna']);
    expect(Object.keys(crash.data.miejsce).sort()).toEqual(['x', 'y', 'z']);
    expect(crash.data.miejsce).toEqual(loop.model.pos);
    expect(end.type).toBe('sesja.koniec');
    expect(end.t).toBe(crash.t);
    expect(ev.indexOf(crash)).toBe(ev.length - 2); // przyczyna końca = poprzedzające lot.rozbicie
    expect(loop.log.end.tick).toBe(crash.t);
    expect(() => loop.stepTick({})).toThrow(/Sesja zakończona/);
  });

  it('sesja: dziennik zapisany po rozbiciu, sesja nie trwa, wyjście tylko nową sesją (reset)', () => {
    const s = new FlightSession({ profiles: P });
    s.start({ profileId: 'm4t', flightCategory: 'otwarta', seed: 3, switchPos: 'S', areaId: 'syntetyczny', world: createBoxWorld({ boxes: [{ id: 'sciana', minX: -5, minY: 0, minZ: -15.5, maxX: 5, maxY: 50, maxZ: -15 }] }) });
    let n = 0;
    while (s.running && n < 5000) { s.stepTick(n < 120 ? { throttle: 1 } : { pitch: 1 }); n++; }
    expect(s.running).toBe(false);
    expect(s.logs[0]).toBe(s.loop.log);
    expect(s.lastAutoFinished).toBe(s.loop.log);
    expect(s.advance(1 / 60, { throttle: 1 })).toBe(0);
    expect(s.canChangeExercise()).toBe(true);
    s.start({ profileId: 'm4t', flightCategory: 'otwarta', seed: 4 });
    expect(s.running).toBe(true);
    expect(s.loop.model.crash).toBeNull();
  });

  it('determinizm: dwa przebiegi z rozbiciem identyczne; odtworzenie z dziennika – te same skróty', () => {
    const a = crashLoop(9), b = crashLoop(9);
    expect(exportLog(a.log)).toBe(exportLog(b.log));
    const back = replay(importLog(exportLog(a.log)), { profiles: P, world: wall });
    expect(back.mismatches).toEqual([]);
    expect(back.finalHash).toBe(a.log.end.hash);
    expect(back.loop.log.events.map((e) => e.type)).toEqual(a.log.events.map((e) => e.type));
  });
});

describe('przeszkody obszaru testowego – scena i model z jednego pliku', () => {
  it('plik danych: 9 obiektów i 24 drzewa (pień + korona) → 57 prostopadłościanów kolizji', () => {
    expect(TEST_OBSTACLES.obiekty).toHaveLength(9);
    expect(TEST_OBSTACLES.drzewa).toHaveLength(24);
    expect(testAreaBoxes(TEST_OBSTACLES)).toHaveLength(9 + 48);
    const w = collisionWorldFor(TEST_AREA_ID);
    expect(w.boxes).toHaveLength(57);
  });

  it('scena i kolizje – jedno źródło: app.js podaje scenie plik obiektów z loader.js, pętla czyta ten sam plik', () => {
    const scene = readFileSync('src/sim/scene.js', 'utf8');
    // scena nie ma własnej kopii danych ani importu na stałe – dane dostaje z zewnątrz
    expect(scene).not.toMatch(/from '\.\.\/areas\//);
    expect(readFileSync('src/sim/app.js', 'utf8')).toContain('createWorld(renderer, null, OBJECT_FILES[sel.id].data)');
    expect(readFileSync('src/areas/loader.js', 'utf8')).toContain("from './test-1x1-przeszkody.json?raw'");
    expect(OBJECT_FILES[TEST_AREA_ID].data).toEqual(TEST_OBSTACLES);
    expect(collisionWorldFor(TEST_AREA_ID).boxes).toEqual(testAreaBoxes(OBJECT_FILES[TEST_AREA_ID].data));
    expect(scene).not.toMatch(/rng\(42\)|position\.set\(-40|position\.set\(60, 9/);
    expect(readFileSync('src/sim/core/loop.js', 'utf8')).toContain("import TEST_OBSTACLES from '../../areas/test-1x1-przeszkody.json'");
  });

  it('lot w słup obszaru testowego → rozbicie „obiekt” (słup 1: x −40, z 20)', () => {
    const w = collisionWorldFor(TEST_AREA_ID);
    const m = new FlightModel({ profile: P.mini4pro, mode: 'N', world: w, home: { x: -40, y: 0, z: 40 } });
    climb(m, 5);
    run(m, { pitch: 1 }, 2000);
    expect(m.crash?.przyczyna).toBe('obiekt');
    expect(m.crash.miejsce.z).toBeGreaterThan(20.3);
    expect(m.crash.miejsce.z).toBeLessThan(20.3 + P.mini4pro.collision.promienKuliM + 0.2);
  });

  it('obszar z danych bez świata kolizji – błąd (nie płaska ziemia po cichu)', () => {
    expect(() => new SimLoop({ profiles: P, profileId: 'm4t', seed: 1, flightCategory: 'otwarta', areaId: 'przybyslawice' })).toThrow(/Brak świata kolizji/);
    expect(new SimLoop({ profiles: P, profileId: 'm4t', seed: 1, flightCategory: 'otwarta', areaId: 'x', world: flatWorld() }).model.world.kind).toBe('plaszczyzna');
  });
});

// Dzienniki wzorcowe formatu 2 (dziennik-p3-bez-zoomu.json – 114/114, 277a2472; dziennik-chrome.json – 94/94, 13eba456)
// odtwarzały się z kolizjami bit w bit w commicie b4b4c2f (P5 etap 4A) – porównania usunięte w 4B (format 3 odrzuca format 2;
// opis: test/fixtures/README.md).

describe('dziennik formatu 4 z rozbiciem: zapis → odtworzenie (teren syntetyczny)', () => {
  const SHA = { nmt: 'a'.repeat(64), obstacles: 'b'.repeat(64) }; // sumy zastępcze (teren syntetyczny bez plików)
  // sesja: start w punkcie startu, wznoszenie, zmiana kontrolera w locie, lot na zachód w budynek (x −40 … −34)
  const record = (seed) => {
    const s = new FlightSession({ profiles: P });
    s.start({ profileId: 'm4t', flightCategory: 'otwarta', seed, switchPos: 'S', areaId: 'syntetyczny', world, areaSha256: SHA, controller: 'pilot-usb' });
    let n = 0;
    while (s.running && n < 20000) {
      if (n === 200) expect(s.setController('klawiatura')).toBe(true);
      // „4T” w S: w lewo (roll −1) – zachód, prosto na ścianę budynku na wysokości 5 m
      s.stepTick(n < 150 ? { throttle: 1 } : { roll: -1 });
      n++;
    }
    return s.logs[0];
  };

  it('nagłówek i koniec: areaSha256, collision, controller; end.przyczyna = rozbicie, zgodna z lot.rozbicie', () => {
    const log = record(21);
    expect(log.format).toBe(4);
    expect(log.meta.areaSha256).toEqual(SHA);
    expect(log.meta.collision).toEqual({ promienKuliM: 0.3843, progTerenuMs: 9 });
    expect(log.meta.controller).toBe('pilot-usb');
    expect(log.settings.filter((x) => x.key === 'controller')).toEqual([{ t: 201, key: 'controller', value: 'klawiatura' }]);
    const ev = log.events;
    const crash = ev.find((e) => e.type === 'lot.rozbicie');
    expect(crash.data.przyczyna).toBe('obiekt');
    expect(ev.at(-1)).toMatchObject({ type: 'sesja.koniec', t: crash.t, data: { tick: crash.t, przyczyna: 'rozbicie' } });
    expect(log.end).toMatchObject({ tick: crash.t, przyczyna: 'rozbicie' });
    expect(ev.find((e) => e.type === 'ustawienia.zmiana' && e.data.klucz === 'kontroler')).toMatchObject({ t: 201, data: { stara: 'pilot-usb', nowa: 'klawiatura' } });
  });

  it('odtworzenie z tekstu JSON: te same skróty próbek i końcowy, to samo zdarzenie rozbicia i przyczyna końca', () => {
    const log = record(22);
    const back = importLog(exportLog(log, { savedAt: '2026-11-27T12:00:00.000Z' }));
    const r = replay(back, { profiles: P, world });
    expect(r.warnings.filter((w) => /kolizji/.test(w))).toEqual([]); // ostrzeżenie o rewizji „-dirty” możliwe przed commitem
    expect(back.samples.length).toBeGreaterThan(1);
    expect(r.mismatches).toEqual([]);
    expect(r.finalHash).toBe(log.end.hash);
    expect(r.loop.log.end).toEqual(log.end);
    expect(r.loop.log.events).toEqual(log.events);
    expect(r.loop.log.settings).toEqual(log.settings);
    expect(r.loop.log.meta.areaSha256).toEqual(SHA);
    // format 4: identyfikator obiektu tylko w danych zdarzenia (poza model.crash)
    const { obiekt, ...crash } = log.events.find((e) => e.type === 'lot.rozbicie').data;
    expect(typeof obiekt).toBe('string');
    expect(r.loop.model.crash).toEqual(crash);
    expect(r.loop.model.crash.obiekt).toBeUndefined();
  });

  it('inne parametry kolizji w dzienniku – ostrzeżenie przy odtworzeniu (nie błąd)', () => {
    const log = record(23);
    log.meta.collision.promienKuliM = 0.5;
    const r = replay(log, { profiles: P, world });
    expect(r.warnings.join(' ')).toMatch(/Parametry kolizji dziennika \(kula 0.5 m, próg 9 m\/s\) różnią się od bieżącego profilu \(kula 0.3843 m/);
  });
});

describe('komunikat o rozbiciu (P5 etap 4B) – tłumaczenie robocze z katalogu komunikaty.md', () => {
  it('treść: obiekt – bez prędkości; teren – składowa wzdłuż normalnej, przecinek dziesiętny', () => {
    expect(crashMessage(null)).toBeNull();
    expect(crashMessage({ przyczyna: 'obiekt', predkosc: { calkowita: 3, normalna: 2 } })).toBe('Rozbicie – zderzenie z przeszkodą. Lot zakończony – naciśnij Reset.');
    expect(crashMessage({ przyczyna: 'teren', predkosc: { calkowita: 12.3, normalna: 9.36 } })).toBe('Rozbicie – uderzenie w teren (9,4 m/s). Lot zakończony – naciśnij Reset.');
    expect(fmtSpeed(10)).toBe('10,0');
    expect(fmtSpeed(9.04)).toBe('9,0');
  });
  it('oba warianty w docs/wiedza/komunikaty.md jako tłumaczenie robocze; app.js pokazuje komunikat w area-notice', () => {
    const k = readFileSync('docs/wiedza/komunikaty.md', 'utf8');
    expect(k).toContain(`„${MSG_CRASH_OBJECT}” | tłumaczenie robocze`);
    expect(k).toContain(`„${msgCrashTerrain(0).replace('0,0', '{prędkość}')}”`);
    const app = readFileSync('src/sim/app.js', 'utf8');
    expect(app).toContain('if (shownCrash) showMsg(msgNotice, crashMessage(shownCrash));');
    expect(app).toContain("const msgNotice = $('area-notice');");
  });
});

describe('zgodność bitowa przy podmienionych Math.* (jak test/browser-math.test.js)', () => {
  const FNS = ['sin', 'cos', 'tan', 'atan', 'atan2', 'exp', 'hypot', 'pow'];
  const NATIVE = Object.fromEntries(FNS.map((k) => [k, Math[k]]));
  const nudged = (n) => Object.fromEntries(FNS.map((k) => [k, (...a) => X.nudgeUlp(NATIVE[k](...a), n)]));
  const VARIANTS = [{}, nudged(1), nudged(-1), { sin: X.exactSin, cos: X.exactCos, atan2: X.exactAtan2, exp: X.exactExp, hypot: X.exactHypot }];
  const scenario = () => {
    const out = [];
    // rozbicie o stok, przyziemienie na stoku, rozbicie o obiekt z rastra, lądowanie na płaszczyźnie poza kwadratem
    const a = new FlightModel({ profile: P.m4t, mode: 'S', world, homeHeading: 90 });
    climb(a, 4); run(a, { pitch: 1, yaw: 0.1 }, 6000); out.push(a.crash, a.pos);
    const g = world.ground(40, 0, {});
    const b = new FlightModel({ profile: P.m4t, mode: 'S', world, home: { x: 40, y: g.y, z: 0 } });
    climb(b, g.y + 3); run(b, { throttle: -1, roll: 0.2 }, 3000, (m) => m.landed); out.push(b.pos, b.vel);
    const c = new FlightModel({ profile: P.mini4pro, mode: 'S', world, homeHeading: 270 });
    climb(c, 1); run(c, { pitch: 0.3, yaw: 0.01 }, 6000); out.push(c.crash);
    const d = new FlightModel({ profile: P.mini4pro, mode: 'S', world, home: { x: -110, y: world.surroundY, z: 7 } });
    climb(d, world.surroundY + 5); run(d, { throttle: -1 }, 3000, (m) => m.landed); out.push(d.pos);
    return JSON.stringify(out);
  };
  it('ten sam wynik przy natywnych, zaburzonych ±1 ulp i poprawnie zaokrąglonych Math.*', () => {
    const results = VARIANTS.map((v) => {
      Object.assign(Math, NATIVE, v);
      try { return scenario(); } finally { Object.assign(Math, NATIVE); }
    });
    for (const r of results) expect(r).toBe(results[0]);
    expect(results[0]).toContain('"teren"');
    expect(results[0]).toContain('"obiekt"');
  });
});
