// P17 etap 2 (05.12.2026): scena z plikiem obiektów obszaru – bryły obszaru testowego jak przed zmianą (wzorzec
// test/fixtures/scena-testowa-bryly.json, zrzut z commita 0d660d6), pachołki w miejscach z conePositions i w obrębie brył
// kolizji, kamery wg obszaru (nic nie zostaje z poprzedniego). Tylko geometria three.js w Node – bez renderowania.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createWorld, buildObstacles, CONE_LOOK } from '../src/sim/scene.js';
import { CameraRig, configureCameras, DEFAULT_PILOT_POS, DEFAULT_OBSERVER } from '../src/sim/cameras.js';
import { AREAS, OBJECT_FILES } from '../src/areas/loader.js';
import { conePositions, testAreaBoxes, trainingAreaObjects, trainingAreaWorld } from '../src/sim/terrain.js';

const training = OBJECT_FILES.szkoleniowy.data;

// zastępnik DOM tylko dla tekstur z napisami (lądowisko H, litery kierunków)
const ctx = new Proxy({}, { get: () => () => {}, set: () => true });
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
    expect(rig.clearance).toBeNull();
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
