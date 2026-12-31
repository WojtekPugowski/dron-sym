// P17 etap 2 (05.12.2026): scena z plikiem obiektów obszaru – bryły obszaru testowego jak przed zmianą (wzorzec
// test/fixtures/scena-testowa-bryly.json, zrzut z commita 0d660d6), pachołki w miejscach z conePositions i w obrębie brył
// kolizji, kamery wg obszaru (nic nie zostaje z poprzedniego). Tylko geometria three.js w Node – bez renderowania.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createWorld, buildObstacles, CONE_LOOK, CONE_LABEL_LOOK } from '../src/sim/scene.js';
import { YARD_LOOK } from '../src/sim/yardLook.js';
import { CameraRig, configureCameras, DEFAULT_PILOT_POS, DEFAULT_OBSERVER } from '../src/sim/cameras.js';
import { AREAS, OBJECT_FILES } from '../src/areas/loader.js';
import { FlightModel } from '../src/sim/flightModel.js';
import { PROFILES } from '../src/profiles.js';
import { conePositions, testAreaBoxes, trainingAreaObjects, trainingAreaWorld } from '../src/sim/terrain.js';

const training = OBJECT_FILES.szkoleniowy.data;

// zastępnik DOM tylko dla tekstur (lądowisko H, napisy, trawa i drzewa obszaru szkoleniowego)
const noop = () => ({ addColorStop() {} });
const ctx = new Proxy({}, { get: () => noop, set: () => true });
let previousDocument;
beforeAll(() => {
  previousDocument = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
});
afterAll(() => {
  globalThis.document = previousDocument;
});

const rows = (obstacles) => obstacles.map(({ kind, mesh }) => [
  kind, mesh.position.x, mesh.position.y, mesh.position.z, mesh.scale.x, mesh.geometry.type,
  Object.values(mesh.geometry.parameters).slice(0, 4).join('/'), mesh.material.color.getHex(),
]);

describe('scena obszaru testowego – jak przed P17 etapem 2', () => {
  it('liczba, położenia, skale, wymiary i kolory brył zgodne z wzorcem', () => {
    const expected = JSON.parse(readFileSync('test/fixtures/scena-testowa-bryly.json', 'utf8'));
    const w = createWorld({ shadowMap: {} }, null, OBJECT_FILES['test-1x1'].data);
    expect(rows(w.obstacles)).toEqual(expected);
  });

  it('bez pliku obiektów – błąd (nie cudze przeszkody po cichu)', () => {
    expect(() => createWorld({ shadowMap: {} }, null)).toThrow(/pliku obiektów/);
  });
});

describe('scena obszaru szkoleniowego – pachołki', () => {
  const build = () => createWorld({ shadowMap: {} }, null, training);

  it('same pachołki K1–K6 (bez drzew, budynku i masztu), położenia z conePositions', () => {
    const w = build();
    expect(w.obstacles.map((o) => o.kind)).toEqual(Array(6).fill('pacholek'));
    expect(w.obstacles.map(({ mesh }) => ({ id: mesh.name, x: mesh.position.x, z: mesh.position.z, y0: mesh.position.y })))
      .toEqual(conePositions(training));
    expect(w.area).toBeNull();
    w.dispose();
  });

  it('obraz nie wystaje poza bryłę kolizji; wysokość i podstawa równe bryle', () => {
    const w = build();
    w.scene.updateMatrixWorld(true);
    const boxes = testAreaBoxes(trainingAreaObjects(training));
    expect(trainingAreaWorld(training).boxes).toEqual(boxes);
    const eps = 1e-6; // wierzchołki three.js w Float32
    w.obstacles.forEach(({ mesh }, i) => {
      const b = boxes[i];
      expect(mesh.name).toBe(b.id);
      const v = new THREE.Vector3();
      const min = new THREE.Vector3(Infinity, Infinity, Infinity);
      const max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
      mesh.traverse((o) => {
        if (!o.isMesh) return;
        const p = o.geometry.getAttribute('position');
        for (let k = 0; k < p.count; k++) {
          v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld);
          min.min(v);
          max.max(v);
        }
      });
      for (const [axis, lo, hi] of [['x', b.minX, b.maxX], ['y', b.minY, b.maxY], ['z', b.minZ, b.maxZ]]) {
        expect(Math.abs(min[axis] - lo), `${b.id} min ${axis}`).toBeLessThan(eps);
        expect(Math.abs(max[axis] - hi), `${b.id} max ${axis}`).toBeLessThan(eps);
      }
    });
  });

  it('stożek ścięty na kwadratowej podstawie z dwoma jasnoszarymi pasami, bez tekstur', () => {
    const scene = new THREE.Scene();
    const [first] = buildObstacles(scene, training);
    const [base, ...cone] = first.mesh.children;
    expect(base.geometry.type).toBe('BoxGeometry');
    expect(base.geometry.parameters.height).toBe(CONE_LOOK.baseThicknessM);
    expect(cone.every((m) => m.geometry.type === 'CylinderGeometry' && !m.material.map)).toBe(true);
    expect(cone).toHaveLength(5); // pomarańczowy, pas, pomarańczowy, pas, pomarańczowy
    expect(cone[1].material.color.getHex()).toBe(cone[3].material.color.getHex());
    expect(cone[1].material.color.getHex()).not.toBe(cone[0].material.color.getHex());
    expect(cone.at(-1).geometry.parameters.radiusTop).toBeCloseTo(training.pacholek.promienGora, 12);
  });

  it('pomiar w terenie (x, z w pliku) przesuwa pachołek także w obrazie', () => {
    const data = { ...training, pacholki: training.pacholki.map((p) => (p.id === 'K1' ? { ...p, x: -9.5, z: -4 } : p)) };
    const [k1] = buildObstacles(new THREE.Scene(), data);
    expect([k1.mesh.position.x, k1.mesh.position.z]).toEqual([-9.5, -4]);
  });
});

describe('podpisy pachołków K1–K6', () => {
  const build = (data) => createWorld({ shadowMap: {} }, null, data);
  const sprites = (w) => w.scene.children.filter((o) => o.name.startsWith('podpis-'));

  it('6 podpisów z id z pliku (także jako tekst napisu), nad pachołkami z conePositions', () => {
    const texts = [];
    const stub = globalThis.document;
    const recording = new Proxy({}, { get: (_, k) => (k === 'fillText' ? (t) => texts.push(t) : noop), set: () => true });
    globalThis.document = { createElement: () => ({ getContext: () => recording }) };
    const w = build(training);
    globalThis.document = stub;
    const cones = conePositions(training);
    const ids = ['K1', 'K2', 'K3', 'K4', 'K5', 'K6'];
    expect(cones.map((c) => c.id)).toEqual(ids);
    expect(texts.filter((t) => /^K\d$/.test(t))).toEqual(ids);
    expect(sprites(w)).toEqual(w.coneLabels);
    expect(w.coneLabels.map((s) => [s.name, s.isSprite, s.position.x, s.position.z]))
      .toEqual(cones.map((c) => [`podpis-${c.id}`, true, c.x, c.z]));
    for (const s of w.coneLabels) {
      // dolna krawędź napisu nad wierzchołkiem pachołka
      expect(s.position.y - CONE_LABEL_LOOK.sizeM / 2).toBeGreaterThan(training.pacholek.wysokosc);
    }
    w.dispose();
  });

  it('napisy K: bok 0,8 m, litery w pełnym kryciu; litery kierunków: bok 14 m, 40 m nad ziemią', () => {
    expect([CONE_LABEL_LOOK.sizeM, CONE_LABEL_LOOK.opacity]).toEqual([0.8, 1]);
    const w = build(training);
    for (const s of w.coneLabels) {
      expect([s.scale.x, s.scale.y, s.material.opacity, s.material.transparent]).toEqual([0.8, 0.8, 1, true]);
    }
    const directions = w.scene.children.filter((o) => o.isSprite && !o.name.startsWith('podpis-'));
    expect(directions.map((s) => [s.scale.x, s.scale.y, s.position.y, s.material.opacity])).toEqual(Array(4).fill([14, 14, 40, 1]));
    w.dispose();
  });

  const label = (w, id) => w.coneLabels.find((s) => s.name === `podpis-${id}`);
  const fly = (w, y) => w.updateDrone({ pos: { x: 0, y, z: 0 }, heading: 0, tilt: { pitch: 0, roll: 0 }, landed: y === 0 }, 1, 0.016);
  const baseY = training.pacholek.wysokosc + CONE_LABEL_LOOK.gapM + CONE_LABEL_LOOK.sizeM / 2;
  const upY = baseY + CONE_LABEL_LOOK.lift.heightM;
  const T = CONE_LABEL_LOOK.lift.durationS;
  /** `seconds` lotu na wysokości `y` w `frames` równych klatkach. */
  const hold = (w, y, seconds, frames = 1) => {
    for (let i = 0; i < frames; i++) w.updateDrone({ pos: { x: 0, y, z: 0 }, heading: 0, tilt: { pitch: 0, roll: 0 }, landed: y === 0 }, 1, seconds / frames);
  };

  it('kamera „Pilot”, dron nad H od ziemi do 1 m: litery K6 w całości nad literami K5', () => {
    // wiersze liter na płótnie 128 px (czcionka 96 px, środek w wierszu 70) – z zapasem na różne czcionki
    const TOP = 28, BOTTOM = 106;
    const w = build(training);
    for (const aspect of [4 / 3, 16 / 9]) {
      for (const height of [0, 0.25, 0.5, 0.75, 1]) {
        fly(w, height);
        const rig = new CameraRig({ aspect });
        rig.setPilotPos(AREAS.szkoleniowy.kamery.pilot);
        rig.update({ pos: { x: 0, y: height, z: 0 }, heading: 0 }, 0, 1, new THREE.Vector3(), 0.016);
        rig.pilot.updateMatrixWorld(true);
        const screenY = (s, row) => {
          const v = s.position.clone().applyMatrix4(rig.pilot.matrixWorldInverse);
          v.y += (0.5 - row / 128) * s.scale.y;
          return v.applyMatrix4(rig.pilot.projectionMatrix).y;
        };
        expect(screenY(label(w, 'K6'), BOTTOM), `proporcje ${aspect}, ${height} m`)
          .toBeGreaterThan(screenY(label(w, 'K5'), TOP));
      }
    }
    w.dispose();
  });

  it('K6 podniesiony przy ziemi: obniżenie powyżej 1,0 m, podniesienie poniżej 0,9 m; reszta bez zmian', () => {
    expect(CONE_LABEL_LOOK.lift).toEqual({ id: 'K6', heightM: 0.35, aglM: 1, marginM: 0.1, durationS: 1.5 });
    const w = build(training);
    const k6 = label(w, 'K6');
    const [x, z] = [k6.position.x, k6.position.z];
    expect(k6.position.y).toBeCloseTo(upY, 12); // nowa scena
    for (const [height, y] of [
      [0, upY], [0.5, upY],
      [0.95, upY], [1.0, upY], // pasmo marginesu w górę – zostaje podniesiony
      [1.01, baseY], [20, baseY],
      [1.0, baseY], [0.95, baseY], [0.9, baseY], // pasmo w dół – zostaje na dole
      [0.89, upY], [0.95, upY],
    ]) {
      hold(w, height, T);
      expect(k6.position.y, `${height} m`).toBeCloseTo(y, 12);
      expect([k6.position.x, k6.position.z]).toEqual([x, z]);
      for (const s of w.coneLabels) if (s !== k6) expect(s.position.y, s.name).toBeCloseTo(baseY, 12);
    }
    w.dispose();
  });

  it('płynne przejście w obie strony (smoothstep): łagodny początek i koniec', () => {
    const w = build(training);
    const k6 = label(w, 'K6');
    const h = CONE_LABEL_LOOK.lift.heightM;
    for (const [height, from, to] of [[5, upY, baseY], [0, baseY, upY]]) {
      const ys = [k6.position.y];
      for (let i = 0; i < 90; i++) {
        hold(w, height, T / 90);
        ys.push(k6.position.y);
      }
      expect(ys[0]).toBeCloseTo(from, 12);
      expect(ys[45]).toBeCloseTo((from + to) / 2, 9);
      expect(ys[90]).toBeCloseTo(to, 9);
      const d = ys.slice(1).map((y, i) => (y - ys[i]) * Math.sign(to - from));
      expect(Math.min(...d)).toBeGreaterThan(0); // monotonicznie
      expect(Math.max(...d)).toBeLessThan((1.6 * h) / 90); // bez skoku
      expect(Math.max(d[0], d[89])).toBeLessThan(d[45] / 10); // łagodne końce
    }
    w.dispose();
  });

  it('zawrócenie w połowie: od bieżącego położenia, bez skoku, w obie strony', () => {
    const w = build(training);
    const k6 = label(w, 'K6');
    hold(w, 5, T / 2, 30);
    const mid = k6.position.y;
    expect(mid).toBeCloseTo((upY + baseY) / 2, 9);
    hold(w, 0, 0.016);
    expect(k6.position.y).toBeGreaterThan(mid);
    expect(k6.position.y - mid).toBeLessThan(0.01);
    const turn = k6.position.y;
    hold(w, 5, 0.016);
    expect(k6.position.y).toBeCloseTo(mid, 9);
    expect(k6.position.y).toBeLessThan(turn);
    hold(w, 0, T / 2, 30);
    expect(k6.position.y).toBeCloseTo(upY, 9);
    w.dispose();
  });

  it('zależy od czasu, nie od liczby klatek; długa przerwa (dt ≤ 0,25 s) i dt ≤ 0 bez skoku do końca', () => {
    const at = (frames) => {
      const w = build(training);
      hold(w, 5, 0.6, frames);
      const y = label(w, 'K6').position.y;
      w.dispose();
      return y;
    };
    const y = at(1);
    expect(y).toBeLessThan(upY);
    expect(y).toBeGreaterThan(baseY);
    for (const frames of [18, 36, 144]) expect(at(frames), `${frames} klatek`).toBeCloseTo(y, 9);
    const w = build(training);
    const k6 = label(w, 'K6');
    hold(w, 5, 0);
    hold(w, 5, -0.01);
    expect(k6.position.y).toBeCloseTo(upY, 12);
    hold(w, 5, 0.25); // pierwsza klatka po powrocie do karty (limit w pętli app.js)
    expect(k6.position.y).toBeGreaterThan((upY + baseY) / 2);
    w.dispose();
  });

  it('reset i nowa scena: napis od razu wyżej, bez animacji (także w połowie przejścia)', () => {
    const w = build(training);
    const k6 = label(w, 'K6');
    const model = new FlightModel({ profile: Object.values(PROFILES)[0] });
    for (const seconds of [T / 2, T]) {
      hold(w, 15, seconds);
      model.reset();
      w.resetLabelLift();
      expect(k6.position.y).toBeCloseTo(upY, 12);
      w.updateDrone(model, 1, 0.016);
      expect(k6.position.y).toBeCloseTo(upY, 12);
    }
    hold(w, 15, T);
    const next = build(training);
    expect(label(next, 'K6').position.y).toBeCloseTo(upY, 12);
    next.dispose();
    w.dispose();
    // podłączenie w aplikacji: każda nowa sesja (app.js nie uruchamia się w Node)
    const app = readFileSync(new URL('../src/sim/app.js', import.meta.url), 'utf8');
    expect(app.slice(app.indexOf('function startSession'), app.indexOf('function renderTabs'))).toContain('world.resetLabelLift()');
  });

  it('przełącznik ukrywa i pokazuje podpisy, bryły bez zmian', () => {
    const w = build(training);
    const before = rows(w.obstacles.map((o) => ({ ...o, mesh: o.mesh.children[0] })));
    expect(w.coneLabels.every((s) => s.visible)).toBe(true);
    w.setConeLabels(false);
    expect(w.coneLabels.every((s) => !s.visible)).toBe(true);
    expect(w.obstacles.every((o) => o.mesh.visible && o.mesh.children.every((m) => m.isMesh))).toBe(true);
    w.setConeLabels(true);
    expect(w.coneLabels.every((s) => s.visible)).toBe(true);
    expect(rows(w.obstacles.map((o) => ({ ...o, mesh: o.mesh.children[0] })))).toEqual(before);
    w.dispose();
  });

  it('przełączanie obszarów: w testowym brak podpisów, po powrocie znów dokładnie 6', () => {
    build(training).dispose();
    const test = build(OBJECT_FILES['test-1x1'].data);
    expect(test.coneLabels).toEqual([]);
    expect(sprites(test)).toEqual([]);
    expect(() => test.setConeLabels(true)).not.toThrow();
    expect(sprites(build(training))).toHaveLength(6);
  });
});

// ---------- wygląd placu (P12 część 2) ----------
describe('wygląd obszaru szkoleniowego', () => {
  const build = (data) => createWorld({ shadowMap: {} }, null, data);
  const byName = (w, name) => w.scene.children.find((o) => o.name === name);

  it('niebo, trawa i drzewa w tle tylko w obszarze szkoleniowym; obszar testowy jak dotąd', () => {
    const w = build(training);
    for (const n of ['niebo', 'trawa', 'siatka', 'drzewa-w-tle']) expect(byName(w, n), n).toBeDefined();
    expect(w.scene.background.getHex()).toBe(0xd5e4e8);
    expect(w.scene.fog.color.getHex()).toBe(0xd5e4e8);
    w.dispose();
    const t = build(OBJECT_FILES['test-1x1'].data);
    for (const n of ['niebo', 'trawa', 'siatka', 'drzewa-w-tle']) expect(byName(t, n), n).toBeUndefined();
    expect(t.scene.background.getHex()).toBe(0xbfd4e6);
    expect([t.home.limit.visible, t.home.edges.visible]).toEqual([true, true]);
    t.dispose();
  });

  it('drzewa idą za kamerą w poziomie (każdy render osobno), niebo także w pionie; nie są bryłami', () => {
    const w = build(training);
    const trees = byName(w, 'drzewa-w-tle'), sky = byName(w, 'niebo');
    const y = trees.position.y;
    for (const [px, py, pz] of [[0, 1.7, 6], [250, 90, -400]]) {
      const camera = new THREE.PerspectiveCamera();
      camera.position.set(px, py, pz);
      trees.onBeforeRender(null, w.scene, camera);
      sky.onBeforeRender(null, w.scene, camera);
      expect(trees.position.toArray()).toEqual([px, y, pz]);
      expect(sky.position.toArray()).toEqual([px, py, pz]);
      expect([trees.matrixWorld.elements[12], trees.matrixWorld.elements[14]]).toEqual([px, pz]);
    }
    for (const m of [trees, sky]) {
      expect([m.frustumCulled, m.castShadow, m.receiveShadow, m.material.depthWrite, m.material.depthTest]).toEqual([false, false, false, false, false]);
    }
    // kolejność: niebo, trawa, siatka, drzewa, a potem wszystko inne (renderOrder 0)
    const order = ['niebo', 'trawa', 'siatka', 'drzewa-w-tle'].map((n) => byName(w, n).renderOrder);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(order.at(-1)).toBeLessThan(0);
    for (const n of ['trawa', 'siatka', 'drzewa-w-tle']) expect(byName(w, n).material.transparent, n).toBe(false);
    expect(w.obstacles).toHaveLength(6);
    w.dispose();
  });

  it('płaszczyzna 120 m i krawędzie widoczne dopiero powyżej 100 m nad startem', () => {
    const w = build(training);
    const seen = () => [w.home.limit.visible, w.home.edges.visible];
    expect(seen()).toEqual([false, false]);
    for (const [height, visible] of [[0, false], [100, false], [100.1, true], [125, true], [99, false]]) {
      w.updateDrone({ pos: { x: 0, y: height, z: 0 }, heading: 0, tilt: { pitch: 0, roll: 0 }, landed: false }, 1, 0.016);
      expect(seen(), `${height} m`).toEqual([visible, visible]);
    }
    w.dispose();
  });

  it('tekstury powtarzalne – dwa razy te same wywołania rysowania', () => {
    const stub = globalThis.document;
    const run = () => {
      const calls = [];
      const log = new Proxy({}, {
        get: (_, k) => (...a) => {
          calls.push(`${String(k)}(${a.join(',')})`);
          return { addColorStop: (...s) => calls.push(s.join(',')) };
        },
        set: (_, k, v) => (calls.push(`${String(k)}=${typeof v === 'string' ? v : ''}`), true),
      });
      globalThis.document = { createElement: () => ({ getContext: () => log }) };
      build(training).dispose();
      globalThis.document = stub;
      return calls;
    };
    const a = run();
    expect(a.length).toBeGreaterThan(1000);
    expect(run()).toEqual(a);
  });

  it('kamera gimbala na ziemi: pola napisów K5 i K6 nie nakładają się (oba profile)', () => {
    const w = build(training);
    const box = YARD_LOOK.label.box;
    for (const scale of [1, 1.6]) {
      w.updateDrone({ pos: { x: 0, y: 0, z: 0 }, heading: 0, tilt: { pitch: 0, roll: 0 }, landed: true }, scale, 0.016);
      const rig = new CameraRig({ aspect: 1.6 });
      configureCameras(rig, { kamery, domElement: dom() });
      rig.update({ pos: { x: 0, y: 0, z: 0 }, heading: 0 }, 0, scale, new THREE.Vector3(0, -0.04, -0.13), 0.016);
      rig.fpv.updateMatrixWorld(true);
      const screenY = (id, row) => {
        const s = w.coneLabels.find((o) => o.name === `podpis-${id}`);
        const v = s.position.clone().applyMatrix4(rig.fpv.matrixWorldInverse);
        v.y += (0.5 - row / 128) * s.scale.y;
        return v.applyMatrix4(rig.fpv.projectionMatrix).y;
      };
      // K6 jest dalej, niżej na ekranie: górna krawędź jego pola pod dolną krawędzią pola K5
      expect(screenY('K6', box.y), `skala ${scale}`).toBeLessThan(screenY('K5', box.y + box.h));
    }
    w.dispose();
  });
});

// ---------- kamery ----------
const dom = () => {
  const el = { style: {}, addEventListener() {}, removeEventListener() {} };
  el.ownerDocument = el;
  el.getRootNode = () => el;
  return el;
};
const view = { cameraFar: 4000, clearanceAt: () => 0 };
const kamery = AREAS.szkoleniowy.kamery;
const xyz = (v) => ({ x: v.x, y: v.y, z: v.z });
const closeTo = (v, e) => { for (const a of ['x', 'y', 'z']) expect(v[a]).toBeCloseTo(e[a], 9); };

describe('kamery wg obszaru', () => {
  it('„Pilot”: obszar szkoleniowy – z opisu (start 0; 1,7; 6), inne obszary – domyślna; kąt widzenia bez zmian', () => {
    expect(kamery.pilot).toEqual({ x: 0, y: 1.7, z: 6 });
    expect(AREAS['test-1x1'].kamery).toBeUndefined();
    expect(AREAS.przybyslawice.kamery).toBeUndefined();
    const rig = new CameraRig();
    const domElement = dom();
    configureCameras(rig, { kamery: { pilot: { x: 1, y: 2, z: 3 } }, domElement }); // inna wartość niż domyślna
    expect(xyz(rig.pilot.position)).toEqual({ x: 1, y: 2, z: 3 });
    configureCameras(rig, { domElement });
    expect(xyz(rig.pilot.position)).toEqual(DEFAULT_PILOT_POS);
    expect(rig._pilotY).toBe(DEFAULT_PILOT_POS.y);
    expect(rig.pilot.fov).toBe(50);
  });

  it('„Obserwator”: przy zmianie obszaru pozycja, cel i zasięg nie zostają z poprzedniego; w testowym – brak', () => {
    const rig = new CameraRig();
    const domElement = dom();
    configureCameras(rig, { view, domElement }); // obszar z danych
    closeTo(rig.observer.position, DEFAULT_OBSERVER.position);
    expect(rig.observer.far).toBe(4000);
    rig.mode = 'observer';
    rig.observer.position.set(100, 50, 100); // użytkownik przesunął kamerę

    configureCameras(rig, { kamery, domElement }); // → szkoleniowy
    closeTo(rig.observer.position, kamery.obserwator.pozycja);
    closeTo(rig.controls.target, kamery.obserwator.cel);
    expect(rig.observer.far).toBe(3000);
    expect(rig.clearance(0, 0)).toBe(0.15); // płaska ziemia – nic z poprzedniego obszaru
    expect(rig.mode).toBe('observer');
    expect(rig.modes.filter((m) => m === 'observer')).toHaveLength(1);

    configureCameras(rig, { view, domElement }); // → obszar z danych
    closeTo(rig.observer.position, DEFAULT_OBSERVER.position);
    closeTo(rig.controls.target, DEFAULT_OBSERVER.target);
    expect(rig.observer.far).toBe(4000);

    rig.controls.dispose = () => {}; // zastępnik DOM
    configureCameras(rig, { domElement }); // → testowy
    expect(rig.observer).toBeNull();
    expect(rig.mode).toBe('chase');
    expect(rig.modes).toEqual(['chase', 'fpv', 'pilot']);
  });
});
