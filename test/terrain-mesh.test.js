// P5 etap 3A – siatka obrazu terenu (src/sim/terrainMesh.js) i ładowanie danych obszaru (src/areas/loader.js).
// Teren syntetyczny; test na prawdziwych danych pomijany z ostrzeżeniem, gdy brak plików.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { buildTerrainMesh, MESH_STEP_M } from '../src/sim/terrainMesh.js';
import { createTerrain } from '../src/sim/terrain.js';
import { AREAS, loadAreaData, areaLayers, AreaDataError } from '../src/areas/loader.js';

function layerOf(W, H, res, minX, minZ) {
  return { width: W, height: H, resolutionM: res, bounds: { minX, minZ, maxX: minX + W * res, maxZ: minZ + H * res } };
}
function gridOf(layer, f) {
  const { width: W, height: H, resolutionM: res, bounds } = layer;
  const a = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) a[j * W + i] = f(bounds.minX + res / 2 + i * res, bounds.minZ + res / 2 + j * res);
  return a.buffer;
}

// 40 × 40 m, krok 1 m, granice niecałkowite (jak obszar 1): minX = −20,3, minZ = −19,9
const L = layerOf(40, 40, 1, -20.3, -19.9);
const ground = (x, z) => 300 + 0.1 * x + 0.05 * z;
// budynek 6 × 6 m, 12 m nad terenem, w x ∈ [4, 10), z ∈ [−3, 3)
const building = (x, z) => (x >= 4 && x < 10 && z >= -3 && z < 3 ? 12 : 0);
const nmt = gridOf(L, ground);
const obs = gridOf(L, building);
const start = { x: 0.2, z: -0.4 };
const m = buildTerrainMesh({ layer: L, nmt, obstacles: obs, start });

describe('siatka obrazu terenu z NMPT (syntetyczna)', () => {
  it('liczba wierzchołków i trójkątów: krok 2 m, wierzchołki także na granicach kwadratu', () => {
    expect(MESH_STEP_M).toBe(2);
    expect(m.vertsX).toBe(21);
    expect(m.vertsZ).toBe(21);
    expect(m.positions.length).toBe(21 * 21 * 3);
    expect(m.uvs.length).toBe(21 * 21 * 2);
    expect(m.indices.length).toBe(20 * 20 * 6);
    expect(Math.max(...m.indices)).toBe(21 * 21 - 1);
    expect(m.stepX).toBeCloseTo(2, 12);
  });

  it('pełne pokrycie bounds: skrajne wierzchołki leżą dokładnie na granicach (układ sceny = obszar − start)', () => {
    const xs = [], zs = [];
    for (let k = 0; k < m.positions.length; k += 3) { xs.push(m.positions[k]); zs.push(m.positions[k + 2]); }
    expect(Math.min(...xs)).toBeCloseTo(L.bounds.minX - start.x, 5);
    expect(Math.max(...xs)).toBeCloseTo(L.bounds.maxX - start.x, 5);
    expect(Math.min(...zs)).toBeCloseTo(L.bounds.minZ - start.z, 5);
    expect(Math.max(...zs)).toBeCloseTo(L.bounds.maxZ - start.z, 5);
  });

  it('wysokości = heightAt powierzchni NMPT (NMT + NMPT − NMT) minus NMT w punkcie startu', () => {
    const sumBuf = new Float32Array(40 * 40);
    const a = new Float32Array(nmt), o = new Float32Array(obs);
    for (let k = 0; k < sumBuf.length; k++) sumBuf[k] = a[k] + o[k];
    const surf = createTerrain({ layer: L, nmt: sumBuf.buffer });
    const nmtT = createTerrain({ layer: L, nmt });
    expect(m.startHeightAmsl).toBe(nmtT.heightAt(start.x, start.z));
    for (let j = 0; j < m.vertsZ; j += 3) {
      for (let i = 0; i < m.vertsX; i += 2) {
        const k = j * m.vertsX + i;
        const x = m.positions[k * 3] + start.x, z = m.positions[k * 3 + 2] + start.z;
        expect(m.positions[k * 3 + 1]).toBeCloseTo(surf.heightAt(x, z) - m.startHeightAmsl, 4);
      }
    }
  });

  it('przesunięcie o NMT startu: y = 0 na gruncie w punkcie startu (nie NMPT); w układzie sceny start = (0, 0, 0)', () => {
    expect(m.surface.heightAt(start.x, start.z) - m.startHeightAmsl).toBeCloseTo(0, 4);
    // środek komórki siatki blisko startu leży na wysokości ≈ 0
    const k = Math.round((0 - -20.3 - start.x) / 2);
    expect(Math.abs(m.positions[(10 * m.vertsX + k) * 3 + 1])).toBeLessThan(0.6);
    // przesunięcie względem startu – wysokość startu z NMT: 300 + 0,1·0,2 + 0,05·(−0,4)
    expect(m.startHeightAmsl).toBeCloseTo(300 + 0.02 - 0.02, 4);
  });

  it('przeszkoda widoczna w siatce: budynek podnosi wierzchołki o ok. 12 m nad terenem', () => {
    let maxAbove = 0, count = 0;
    for (let j = 0; j < m.vertsZ; j++) {
      for (let i = 0; i < m.vertsX; i++) {
        const k = j * m.vertsX + i;
        const x = m.positions[k * 3] + start.x, z = m.positions[k * 3 + 2] + start.z;
        const above = m.positions[k * 3 + 1] - (ground(x, z) - m.startHeightAmsl);
        if (above > 11.9) count++;
        maxAbove = Math.max(maxAbove, above);
      }
    }
    expect(maxAbove).toBeGreaterThan(11.9);
    expect(maxAbove).toBeLessThan(12.1);
    expect(count).toBeGreaterThanOrEqual(4);
  });

  it('UV: narożniki = narożniki ortofotomapy, wiersze od północy (v = 1 na północy, u = 0 na zachodzie)', () => {
    const uv = (i, j) => [m.uvs[(j * m.vertsX + i) * 2], m.uvs[(j * m.vertsX + i) * 2 + 1]];
    expect(uv(0, 0)).toEqual([0, 1]); // północny zachód (minX, minZ)
    expect(uv(m.vertsX - 1, 0)).toEqual([1, 1]); // północny wschód
    expect(uv(0, m.vertsZ - 1)).toEqual([0, 0]); // południowy zachód
    expect(uv(m.vertsX - 1, m.vertsZ - 1)).toEqual([1, 0]); // południowy wschód
    expect(uv(10, 10)[0]).toBeCloseTo(0.5, 12);
  });

  it('trójkąty skierowane w górę (normalna +y) dla terenu płaskiego', () => {
    const flat = buildTerrainMesh({ layer: L, nmt: gridOf(L, () => 300), obstacles: gridOf(L, () => 0), start });
    const p = flat.positions;
    const v = (i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
    for (let t = 0; t < flat.indices.length; t += 3) {
      const [a, b, c] = [v(flat.indices[t]), v(flat.indices[t + 1]), v(flat.indices[t + 2])];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      expect(u[2] * w[0] - u[0] * w[2]).toBeGreaterThan(0); // składowa y iloczynu wektorowego
    }
  });

  it('błędy po polsku: brak NMPT − NMT, zły start, start poza danymi, inny rozmiar', () => {
    expect(() => buildTerrainMesh({ layer: L, nmt, obstacles: null, start })).toThrow(/wymaga danych NMPT − NMT/);
    expect(() => buildTerrainMesh({ layer: L, nmt, obstacles: obs, start: {} })).toThrow(/Punkt startu/);
    expect(() => buildTerrainMesh({ layer: L, nmt, obstacles: obs, start: { x: 500, z: 0 } })).toThrow(/poza danymi terenu/);
    expect(() => buildTerrainMesh({ layer: L, nmt, obstacles: new ArrayBuffer(16), start })).toThrow(/inny rozmiar/);
  });
});

describe('ładowanie danych obszaru (loader.js)', () => {
  const area = AREAS.przybyslawice;
  const layers = areaLayers(area);
  const fakeFetch = (sizes) => async (url) => {
    const name = url.split('/').pop();
    if (!(name in sizes)) return { ok: false, status: 404 };
    return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(sizes[name]) };
  };
  it('opisy: obszar testowy bez warstw, obszar 1 z NMT 1 m, NMPT − NMT i ortofotomapą', () => {
    expect(AREAS['test-1x1'].layers).toEqual([]);
    expect(layers.nmt.file).toBe('obszary/przybyslawice/nmt-1m.f32');
    expect(layers.obstacles.file).toBe('obszary/przybyslawice/nmpt-minus-nmt-1m.f32');
    expect(layers.ortofoto.file).toBe('obszary/przybyslawice/orto-0625m.jpg');
  });
  it('kontrola rozmiaru: poprawne rozmiary – dane; zły rozmiar i brak pliku – błąd po polsku', async () => {
    const ok = { 'nmt-1m.f32': layers.nmt.rozmiarB, 'nmpt-minus-nmt-1m.f32': layers.obstacles.rozmiarB, 'orto-0625m.jpg': layers.ortofoto.rozmiarB };
    const d = await loadAreaData(area, { fetchFn: fakeFetch(ok), baseUrl: '/' });
    expect(d.nmt.byteLength).toBe(25000000);
    await expect(loadAreaData(area, { fetchFn: fakeFetch({ ...ok, 'nmt-1m.f32': 100 }), baseUrl: '/' })).rejects.toThrow(/Zły rozmiar pliku danych obszaru: NMT 1 m/);
    const { 'orto-0625m.jpg': _o, ...bezOrto } = ok;
    const e = await loadAreaData(area, { fetchFn: fakeFetch(bezOrto), baseUrl: '/' }).catch((x) => x);
    expect(e).toBeInstanceOf(AreaDataError);
    expect(e.message).toMatch(/Brak pliku danych obszaru: ortofotomapa.*404.*prepare-area/);
    await expect(loadAreaData({ id: 'x', layers: [] }, { fetchFn: fakeFetch(ok) })).rejects.toThrow(/nie ma warstwy nmt/);
  });
});

const DIR = 'public/obszary/przybyslawice/';
const area1 = AREAS.przybyslawice;
const files = area1.layers.map((l) => l.file.replace('obszary/przybyslawice/', ''));
const missing = files.filter((f) => !existsSync(DIR + f));
if (missing.length) console.warn(`[terrain-mesh] OSTRZEŻENIE: brak plików danych obszaru 1 (${missing.join(', ')}) – test siatki na prawdziwych danych pominięty.`);

describe.skipIf(missing.length > 0)('siatka obrazu na danych obszaru 1', () => {
  const buf = (f) => { const b = readFileSync(DIR + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  it('1 251 × 1 251 wierzchołków, start w y = 0, pełne pokrycie; czas budowy (tylko wypisanie)', () => {
    const layers = areaLayers(area1);
    const s = area1.takeoffPoints[0].pos;
    const nmtB = buf('nmt-1m.f32'), obsB = buf('nmpt-minus-nmt-1m.f32');
    const t0 = performance.now();
    const mesh = buildTerrainMesh({ layer: layers.nmt, nmt: nmtB, obstacles: obsB, start: s });
    const ms = performance.now() - t0;
    console.log(`[terrain-mesh] siatka obszaru 1: ${mesh.vertsX} × ${mesh.vertsZ} = ${mesh.vertsX * mesh.vertsZ} wierzchołków, ${mesh.indices.length / 3} trójkątów; czas budowy ${ms.toFixed(0)} ms (Node ${process.version}); wysokość startu (NMT) ${mesh.startHeightAmsl.toFixed(4)} m; średnia wysokość krawędzi ${mesh.edgeMeanY.toFixed(2)} m względem startu`);
    expect(mesh.vertsX).toBe(1251);
    expect(mesh.vertsZ).toBe(1251);
    expect(mesh.vertsX * mesh.vertsZ).toBe(1565001);
    // wysokość NMT w punkcie startu = 0 w układzie sceny (powierzchnia NMPT w punkcie startu = NMT + przeszkoda, tu 0)
    expect(mesh.ground.heightAt(s.x, s.z) - mesh.startHeightAmsl).toBe(0);
    expect(Math.abs(mesh.surface.heightAt(s.x, s.z) - mesh.startHeightAmsl)).toBeLessThan(0.01);
    // wierzchołek najbliższy startowi (w układzie sceny ≈ (0, ?, 0)) – wysokość w granicach NMPT w komórce 2 × 2 m
    const i = Math.round((s.x - layers.nmt.bounds.minX) / mesh.stepX), j = Math.round((s.z - layers.nmt.bounds.minZ) / mesh.stepZ);
    const y = mesh.positions[(j * mesh.vertsX + i) * 3 + 1];
    expect(Math.abs(y)).toBeLessThan(2);
    expect(mesh.start).toEqual(s);
    expect(mesh.positions[0]).toBeCloseTo(layers.nmt.bounds.minX - s.x, 3);
    expect(mesh.positions[(mesh.vertsX * mesh.vertsZ - 1) * 3]).toBeCloseTo(layers.nmt.bounds.maxX - s.x, 3);
  }, 120000);
});
