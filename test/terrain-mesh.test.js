// P5 etap 3A – siatka obrazu terenu (src/sim/terrainMesh.js) i ładowanie danych obszaru (src/areas/loader.js).
// Teren syntetyczny; test na prawdziwych danych pomijany z ostrzeżeniem, gdy brak plików.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { buildTerrainMesh, MESH_STEP_M, PAD_RADIUS_M, PAD_BLEND_M, OBSTACLE_THRESHOLD_M, WALL_SHADE } from '../src/sim/terrainMesh.js';
import { createTerrain } from '../src/sim/terrain.js';
import { AREAS, loadAreaData, areaLayers, AreaDataError, sha256Hex } from '../src/areas/loader.js';
import { createHash } from 'node:crypto';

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
const T = m.terrain, O = m.obstacles;
const nmtT = createTerrain({ layer: L, nmt });

describe('teren z NMT (syntetyczny)', () => {
  it('liczba wierzchołków i trójkątów: krok 2 m, wierzchołki także na granicach kwadratu', () => {
    expect(MESH_STEP_M).toBe(2);
    expect(T.vertsX).toBe(21);
    expect(T.vertsZ).toBe(21);
    expect(T.positions.length).toBe(21 * 21 * 3);
    expect(T.uvs.length).toBe(21 * 21 * 2);
    expect(T.indices.length).toBe(20 * 20 * 6);
    expect(Math.max(...T.indices)).toBe(21 * 21 - 1);
    expect(T.stepX).toBeCloseTo(2, 12);
  });

  it('pełne pokrycie bounds: skrajne wierzchołki leżą na granicach (układ sceny = obszar − start)', () => {
    const xs = [], zs = [];
    for (let k = 0; k < T.positions.length; k += 3) { xs.push(T.positions[k]); zs.push(T.positions[k + 2]); }
    expect(Math.min(...xs)).toBeCloseTo(L.bounds.minX - start.x, 5);
    expect(Math.max(...xs)).toBeCloseTo(L.bounds.maxX - start.x, 5);
    expect(Math.min(...zs)).toBeCloseTo(L.bounds.minZ - start.z, 5);
    expect(Math.max(...zs)).toBeCloseTo(L.bounds.maxZ - start.z, 5);
  });

  it('wysokości = heightAt NMT − NMT startu (poza strefą lądowiska); budynek NIE podnosi terenu', () => {
    expect(m.startHeightAmsl).toBe(nmtT.heightAt(start.x, start.z));
    let checked = 0;
    for (let j = 0; j < T.vertsZ; j++) {
      for (let i = 0; i < T.vertsX; i++) {
        const k = j * T.vertsX + i;
        const x = T.positions[k * 3] + start.x, z = T.positions[k * 3 + 2] + start.z;
        if (Math.hypot(x - start.x, z - start.z) < m.padFlatRadiusM + PAD_BLEND_M) continue;
        expect(T.positions[k * 3 + 1]).toBeCloseTo(nmtT.heightAt(x, z) - m.startHeightAmsl, 4);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(300);
  });

  it('wyrównanie pod lądowiskiem: w promieniu lądowiska + przekątnej komórki y = 0; dalej płynne przejście do NMT', () => {
    expect(m.padFlatRadiusM).toBeCloseTo(PAD_RADIUS_M + 2 * Math.SQRT2, 12);
    let flat = 0, blended = 0;
    for (let j = 0; j < T.vertsZ; j++) {
      for (let i = 0; i < T.vertsX; i++) {
        const k = j * T.vertsX + i;
        const x = T.positions[k * 3] + start.x, z = T.positions[k * 3 + 2] + start.z;
        const d = Math.hypot(x - start.x, z - start.z);
        const y = T.positions[k * 3 + 1];
        const g = nmtT.heightAt(x, z) - m.startHeightAmsl;
        if (d <= m.padFlatRadiusM) { expect(y).toBe(0); flat++; }
        else if (d < m.padFlatRadiusM + PAD_BLEND_M) { expect(Math.abs(y)).toBeLessThanOrEqual(Math.abs(g) + 1e-6); blended++; }
      }
    }
    expect(flat).toBeGreaterThan(0);
    expect(blended).toBeGreaterThan(0);
    // lądowisko (koło o promieniu 2 m) leży na płaskim fragmencie: teren w każdym punkcie koła = 0
    for (let a = 0; a < 16; a++) {
      const ang = (a * Math.PI) / 8;
      expect(m.terrainAt(PAD_RADIUS_M * Math.cos(ang), PAD_RADIUS_M * Math.sin(ang))).toBeCloseTo(0, 6);
    }
    expect(m.terrainAt(0, 0)).toBeCloseTo(0, 6);
  });

  it('UV: narożniki = narożniki ortofotomapy, wiersze od północy (v = 1 na północy, u = 0 na zachodzie)', () => {
    const uv = (i, j) => [T.uvs[(j * T.vertsX + i) * 2], T.uvs[(j * T.vertsX + i) * 2 + 1]];
    expect(uv(0, 0)).toEqual([0, 1]);
    expect(uv(T.vertsX - 1, 0)).toEqual([1, 1]);
    expect(uv(0, T.vertsZ - 1)).toEqual([0, 0]);
    expect(uv(T.vertsX - 1, T.vertsZ - 1)).toEqual([1, 0]);
    expect(uv(10, 10)[0]).toBeCloseTo(0.5, 12);
  });

  it('trójkąty terenu skierowane w górę (normalna +y)', () => {
    const flat = buildTerrainMesh({ layer: L, nmt: gridOf(L, () => 300), obstacles: gridOf(L, () => 0), start });
    const p = flat.terrain.positions, ix = flat.terrain.indices;
    const v = (i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
    for (let t = 0; t < ix.length; t += 3) {
      const [a, b, c] = [v(ix[t]), v(ix[t + 1]), v(ix[t + 2])];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      expect(u[2] * w[0] - u[0] * w[2]).toBeGreaterThan(0);
    }
    expect(flat.obstacles.pillars).toBe(0);
  });

  it('błędy po polsku: brak NMPT − NMT, zły start, start poza danymi, inny rozmiar, zły krok', () => {
    expect(() => buildTerrainMesh({ layer: L, nmt, obstacles: null, start })).toThrow(/wymaga danych NMPT − NMT/);
    expect(() => buildTerrainMesh({ layer: L, nmt, obstacles: obs, start: {} })).toThrow(/Punkt startu/);
    expect(() => buildTerrainMesh({ layer: L, nmt, obstacles: obs, start: { x: 500, z: 0 } })).toThrow(/poza danymi terenu/);
    expect(() => buildTerrainMesh({ layer: L, nmt, obstacles: new ArrayBuffer(16), start })).toThrow(/inny rozmiar/);
    expect(() => buildTerrainMesh({ layer: L, nmt, obstacles: obs, start, stepM: 3 })).toThrow(/wielokrotnością/);
  });
});

// geometria przeszkód – pomocnicze
const vertOf = (G, i) => [G.positions[i * 3], G.positions[i * 3 + 1], G.positions[i * 3 + 2]];
function triangles(G) {
  const out = [];
  for (let t = 0; t < G.indices.length; t += 3) out.push([G.indices[t], G.indices[t + 1], G.indices[t + 2]]);
  return out;
}
const cross = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

describe('przeszkody jako słupy (wariant b)', () => {
  it('słup tylko powyżej progu 2 m; wysokość słupa = maksimum NMPT − NMT z 4 komórek 1 m', () => {
    expect(OBSTACLE_THRESHOLD_M).toBe(2);
    // budynek x ∈ [4, 10), z ∈ [−3, 3) → komórki 2 m wyrównane do minX = −20,3: kolumny pełne i połowiczne – słupy tam, gdzie
    // choć jedna z 4 próbek 1 m ma przeszkodę 12 m (maksimum z 4 komórek = 12)
    expect(O.pillars).toBeGreaterThan(0);
    for (let cj = 0; cj < O.cellsZ; cj++) {
      for (let ci = 0; ci < O.cellsX; ci++) {
        let hMax = 0;
        for (let jj = 0; jj < 2; jj++) for (let ii = 0; ii < 2; ii++) {
          const x = L.bounds.minX + 0.5 + ci * 2 + ii, z = L.bounds.minZ + 0.5 + cj * 2 + jj;
          hMax = Math.max(hMax, building(x, z));
        }
        const top = O.top[cj * O.cellsX + ci];
        if (hMax > 2) {
          expect(top === top).toBe(true); // jest słup
          // wierzch ≥ NMT + 12 w każdym punkcie komórki (nigdy niżej niż NMPT w rastrze 1 m)
          const cx = L.bounds.minX + ci * 2 + 1 - start.x, cz = L.bounds.minZ + cj * 2 + 1 - start.z;
          expect(top).toBeGreaterThanOrEqual(nmtT.heightAt(cx + start.x, cz + start.z) - m.startHeightAmsl + 12 - 1e-4);
        } else {
          expect(top !== top).toBe(true); // brak słupa
        }
      }
    }
  });

  it('poniżej progu – brak słupa (przeszkoda 1,9 m); powyżej progu – jest (2,1 m)', () => {
    for (const [h, expected] of [[1.9, 0], [2.1, 1]]) {
      const mm = buildTerrainMesh({ layer: L, nmt, obstacles: gridOf(L, (x, z) => (Math.abs(x - 0.2) < 1e-3 && Math.abs(z - 0.6) < 1e-3 ? h : 0)), start });
      expect(mm.obstacles.pillars).toBe(expected);
    }
  });

  it('tylko odsłonięte ściany: dwa sąsiednie słupy tej samej wysokości – bez ściany wewnętrznej; różnica wysokości – ściana od wierzchu niższego', () => {
    // dwa słupy obok siebie (komórki 2 m): x ∈ [−0,3; 3,7) – szerokość 4 m, z ∈ [−3,9; −1,9) – jedna komórka w z
    const two = (hLeft, hRight) => buildTerrainMesh({
      layer: L, nmt: gridOf(L, () => 300), start,
      obstacles: gridOf(L, (x, z) => (z > -3.9 && z < -1.9 ? (x < 1.7 && x > -0.3 ? hLeft : x < 3.7 && x >= 1.7 ? hRight : 0) : 0)),
    });
    const same = two(10, 10).obstacles;
    expect(same.pillars).toBe(2);
    expect(same.walls).toBe(2 * 3); // 2 słupy × 3 odsłonięte boki (bez wspólnej ściany)
    const diff = two(10, 6).obstacles;
    expect(diff.pillars).toBe(2);
    expect(diff.walls).toBe(2 * 3 + 1); // + ściana wyższego słupa od wierzchu niższego
    // ściana między słupami: dół = wierzch niższego, góra = wierzch wyższego (6 m nad terenem 300 → dół wyżej niż teren)
    const tops = [...diff.top].filter((t) => t === t).sort((a, b) => a - b);
    expect(tops[1] - tops[0]).toBeGreaterThan(3.9);
    const interior = [];
    for (let i = 0; i < diff.positions.length / 3; i += 4) {
      const ys = [0, 1, 2, 3].map((q) => diff.positions[(i + q) * 3 + 1]);
      if (diff.normals[i * 3 + 1] === 0 && Math.abs(ys[0] - tops[0]) < 1e-5 && Math.abs(Math.max(...ys) - tops[1]) < 1e-5) interior.push(i);
    }
    expect(interior.length).toBe(1);
  });

  it('brak szczelin u podstawy: dół ściany leży na wierzchołkach siatki terenu albo na wierzchu niższego sąsiada', () => {
    const f = (x, y, z) => `${x.toFixed(4)}|${y.toFixed(4)}|${z.toFixed(4)}`;
    const verts = new Set();
    for (let k = 0; k < T.positions.length; k += 3) verts.add(f(T.positions[k], T.positions[k + 1], T.positions[k + 2]));
    const tops = new Set([...O.top].filter((t) => t === t).map((t) => Math.fround(t).toFixed(4)));
    let onTerrain = 0, onNeighbour = 0;
    for (let i = 0; i < O.positions.length / 3; i += 4) {
      if (O.normals[i * 3 + 1] !== 0) continue; // wierzch
      for (const q of [0, 1]) { // dwa pierwsze wierzchołki czworokąta ściany = dół
        const [x, y, z] = vertOf(O, i + q);
        if (verts.has(f(x, y, z))) onTerrain++;
        else { expect(tops.has(y.toFixed(4))).toBe(true); onNeighbour++; }
      }
    }
    expect(onTerrain).toBeGreaterThan(0);
    expect(onTerrain + onNeighbour).toBe(2 * O.walls);
    // wierzch słupa nie niżej niż jakikolwiek wierzchołek terenu jego komórki
    for (let cj = 0; cj < O.cellsZ; cj++) for (let ci = 0; ci < O.cellsX; ci++) {
      const t = O.top[cj * O.cellsX + ci];
      if (t !== t) continue;
      for (const [di, dj] of [[0, 0], [1, 0], [0, 1], [1, 1]]) expect(t).toBeGreaterThan(T.positions[((cj + dj) * T.vertsX + ci + di) * 3 + 1]);
    }
  });

  it('ściany skierowane na zewnątrz (normalna z iloczynu wektorowego zgodna z normalną wierzchołka), wierzchy – w górę', () => {
    for (const [a, b, c] of triangles(O)) {
      const n = cross(sub(vertOf(O, b), vertOf(O, a)), sub(vertOf(O, c), vertOf(O, a)));
      const given = [O.normals[a * 3], O.normals[a * 3 + 1], O.normals[a * 3 + 2]];
      expect(n[0] * given[0] + n[1] * given[1] + n[2] * given[2]).toBeGreaterThan(0);
    }
  });

  it('kolory: wierzch 255, ściany ciemniejsze (WALL_SHADE); UV z położenia jak teren', () => {
    expect(WALL_SHADE).toBe(0.6);
    for (let i = 0; i < O.positions.length / 3; i++) {
      const wall = O.normals[i * 3 + 1] === 0;
      expect(O.colors[i * 3]).toBe(wall ? Math.round(0.6 * 255) : 255);
      const x = O.positions[i * 3] + start.x, z = O.positions[i * 3 + 2] + start.z;
      expect(O.uvs[i * 2]).toBeCloseTo((x - L.bounds.minX) / 40, 5);
      expect(O.uvs[i * 2 + 1]).toBeCloseTo(1 - (z - L.bounds.minZ) / 40, 5);
    }
  });

  it('powierzchnia obrazu (kamery): teren z wyrównaniem, wierzch słupa nad terenem, poza obszarem – płaszczyzna za kwadratem', () => {
    const cx = 7 - start.x, cz = 0 - start.z; // środek budynku (x = 7, z = 0)
    expect(m.surfaceAt(cx, cz)).toBeGreaterThan(m.terrainAt(cx, cz) + 11.9);
    expect(m.surfaceAt(10.0, cz)).toBeLessThan(m.terrainAt(10.0, cz) + 1); // 0,5 m za ścianą – teren
    expect(m.surfaceMaxAround(10.0, cz, 1)).toBeGreaterThan(m.terrainAt(10.0, cz) + 11.9); // ale słup w promieniu 1 m
    expect(m.surfaceAt(-15, -15)).toBeCloseTo(m.terrainAt(-15, -15), 6);
    expect(m.surfaceAt(1000, 1000)).toBe(m.edgeMeanY);
    expect(m.terrainAt(1000, 1000)).toBeNull();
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
  // pliki zastępcze (zera) – opis obszaru z sumami SHA-256 tych zer (sumy prawdziwych plików – test niżej, na danych)
  const zeroSha = (n) => createHash('sha256').update(new Uint8Array(n)).digest('hex');
  const areaZeros = structuredClone(area);
  for (const l of areaZeros.layers) l.sha256 = zeroSha(l.rozmiarB);
  it('kontrola rozmiaru: poprawne rozmiary – dane; zły rozmiar i brak pliku – błąd po polsku', async () => {
    const ok = { 'nmt-1m.f32': layers.nmt.rozmiarB, 'nmpt-minus-nmt-1m.f32': layers.obstacles.rozmiarB, 'orto-0625m.jpg': layers.ortofoto.rozmiarB };
    const d = await loadAreaData(areaZeros, { fetchFn: fakeFetch(ok), baseUrl: '/' });
    expect(d.nmt.byteLength).toBe(25000000);
    expect(d.sha256).toEqual({ nmt: zeroSha(layers.nmt.rozmiarB), obstacles: zeroSha(layers.obstacles.rozmiarB) });
    expect(d.sha256Ms).toBeGreaterThanOrEqual(0);
    await expect(loadAreaData(area, { fetchFn: fakeFetch({ ...ok, 'nmt-1m.f32': 100 }), baseUrl: '/' })).rejects.toThrow(/Zły rozmiar pliku danych obszaru: NMT 1 m/);
    const { 'orto-0625m.jpg': _o, ...bezOrto } = ok;
    const e = await loadAreaData(area, { fetchFn: fakeFetch(bezOrto), baseUrl: '/' }).catch((x) => x);
    expect(e).toBeInstanceOf(AreaDataError);
    expect(e.message).toMatch(/Brak pliku danych obszaru: ortofotomapa.*404.*prepare-area/);
    await expect(loadAreaData({ id: 'x', layers: [] }, { fetchFn: fakeFetch(ok) })).rejects.toThrow(/nie ma warstwy nmt/);
  });
  // odpowiedź z treścią i (opcjonalnie) nagłówkiem Content-Type; pozostałe warstwy – poprawne zera
  const withResponse = (name, body, type) => {
    const base = fakeFetch({ 'nmt-1m.f32': layers.nmt.rozmiarB, 'nmpt-minus-nmt-1m.f32': layers.obstacles.rozmiarB, 'orto-0625m.jpg': layers.ortofoto.rozmiarB });
    return async (url) => (url.endsWith(name)
      ? { ok: true, status: 200, headers: new Headers(type ? { 'content-type': type } : {}), arrayBuffer: async () => body.slice(0) }
      : base(url));
  };
  const WARSTWY = [['nmt-1m.f32', 'NMT 1 m'], ['nmpt-minus-nmt-1m.f32', 'NMPT − NMT 1 m'], ['orto-0625m.jpg', 'ortofotomapa']];
  const html = new TextEncoder().encode('<!DOCTYPE html>\n<html lang="pl"><head></head><body></body></html>').buffer;

  it.each(WARSTWY)('strona HTML z kodem 200 zamiast %s – „Brak pliku danych obszaru” (nagłówek albo treść)', async (name, nazwa) => {
    for (const [body, type] of [[html, 'text/html; charset=utf-8'], [html, null], [new ArrayBuffer(8), 'text/html']]) {
      const e = await loadAreaData(areaZeros, { fetchFn: withResponse(name, body, type), baseUrl: '/' }).catch((x) => x);
      expect(e).toBeInstanceOf(AreaDataError);
      expect(e.message).toContain(`Brak pliku danych obszaru: ${nazwa} (`);
      expect(e.message).toMatch(/odpowiedź 200 – przyszła strona HTML zamiast pliku\).*prepare-area/);
    }
  });
  it.each(WARSTWY)('prawdziwy plik o złym rozmiarze (%s) – nadal „Zły rozmiar pliku”', async (name, nazwa) => {
    const e = await loadAreaData(areaZeros, { fetchFn: withResponse(name, new ArrayBuffer(100), 'application/octet-stream'), baseUrl: '/' }).catch((x) => x);
    expect(e).toBeInstanceOf(AreaDataError);
    expect(e.message).toContain(`Zły rozmiar pliku danych obszaru: ${nazwa} (`);
  });
  it('suma SHA-256 (format dziennika 3): niezgodna z opisem – AreaDataError jak przy braku plików (powrót do obszaru testowego)', async () => {
    const ok = { 'nmt-1m.f32': layers.nmt.rozmiarB, 'nmpt-minus-nmt-1m.f32': layers.obstacles.rozmiarB, 'orto-0625m.jpg': layers.ortofoto.rozmiarB };
    const e = await loadAreaData(area, { fetchFn: fakeFetch(ok), baseUrl: '/' }).catch((x) => x); // zera ≠ prawdziwe sumy
    expect(e).toBeInstanceOf(AreaDataError);
    expect(e.message).toMatch(/^Niezgodna suma SHA-256 pliku danych obszaru: NMT 1 m .*prepare-area/);
    const bad = structuredClone(areaZeros);
    areaLayers(bad).obstacles.sha256 = '0'.repeat(64);
    await expect(loadAreaData(bad, { fetchFn: fakeFetch(ok), baseUrl: '/' })).rejects.toThrow(/Niezgodna suma SHA-256 pliku danych obszaru: NMPT − NMT 1 m/);
    // sha256Hex = node:crypto (ten sam algorytm co Web Crypto w przeglądarce)
    expect(await sha256Hex(new TextEncoder().encode('abc').buffer)).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});

const DIR = 'public/obszary/przybyslawice/';
const area1 = AREAS.przybyslawice;
const files = area1.layers.map((l) => l.file.replace('obszary/przybyslawice/', ''));
const missing = files.filter((f) => !existsSync(DIR + f));
if (missing.length) console.warn(`[terrain-mesh] OSTRZEŻENIE: brak plików danych obszaru 1 (${missing.join(', ')}) – test siatki na prawdziwych danych pominięty.`);

describe.skipIf(missing.length > 0)('siatka obrazu na danych obszaru 1', () => {
  const buf = (f) => { const b = readFileSync(DIR + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  it('teren 1251 × 1251, słupy z NMPT − NMT, start w y = 0; liczby i czas budowy (tylko wypisanie)', () => {
    const layers = areaLayers(area1);
    const s = area1.takeoffPoints[0].pos;
    const nmtB = buf('nmt-1m.f32'), obsB = buf('nmpt-minus-nmt-1m.f32');
    const t0 = performance.now();
    const mesh = buildTerrainMesh({ layer: layers.nmt, nmt: nmtB, obstacles: obsB, start: s });
    const ms = performance.now() - t0;
    const T = mesh.terrain, O = mesh.obstacles;
    const nearStart = [];
    for (let cj = 0; cj < O.cellsZ; cj++) for (let ci = 0; ci < O.cellsX; ci++) {
      if (O.top[cj * O.cellsX + ci] !== O.top[cj * O.cellsX + ci]) continue;
      const cx = layers.nmt.bounds.minX + ci * 2 + 1 - s.x, cz = layers.nmt.bounds.minZ + cj * 2 + 1 - s.z;
      if (Math.hypot(cx, cz) < 6) nearStart.push([cx.toFixed(1), cz.toFixed(1)]);
    }
    console.log(`[terrain-mesh] obszar 1: teren ${T.vertsX} × ${T.vertsZ} = ${T.vertsX * T.vertsZ} wierzchołków, ${T.indices.length / 3} trójkątów; `
      + `przeszkody: ${O.pillars} słupów (${O.walls} odsłoniętych ścian), ${O.positions.length / 3} wierzchołków, ${O.indices.length / 3} trójkątów; `
      + `razem ${(T.indices.length + O.indices.length) / 3} trójkątów; czas budowy ${ms.toFixed(0)} ms (Node ${process.version}); `
      + `wysokość startu (NMT) ${mesh.startHeightAmsl.toFixed(4)} m; słupy w promieniu 6 m od startu: ${nearStart.length}${nearStart.length ? ' – ' + JSON.stringify(nearStart) : ''}`);
    expect(T.vertsX).toBe(1251);
    expect(T.vertsZ).toBe(1251);
    expect(T.vertsX * T.vertsZ).toBe(1565001);
    expect(O.pillars).toBeGreaterThan(1000);
    expect(mesh.terrainAt(0, 0)).toBeCloseTo(0, 6);
    expect(mesh.surfaceAt(0, 0)).toBeCloseTo(0, 6);
    expect(mesh.ground.heightAt(s.x, s.z) - mesh.startHeightAmsl).toBe(0);
    expect(mesh.start).toEqual(s);
    expect(T.positions[0]).toBeCloseTo(layers.nmt.bounds.minX - s.x, 3);
    expect(T.positions[(T.vertsX * T.vertsZ - 1) * 3]).toBeCloseTo(layers.nmt.bounds.maxX - s.x, 3);
    // każdy słup nie niżej niż NMPT w rastrze 1 m (kolizje etapu 4): wierzch ≥ NMT + (NMPT − NMT) w próbkach komórki
    const a = new Float32Array(nmtB), o = new Float32Array(obsB);
    const W = layers.nmt.width;
    let bad = 0;
    for (let cj = 0; cj < O.cellsZ; cj += 3) for (let ci = 0; ci < O.cellsX; ci += 3) {
      const top = O.top[cj * O.cellsX + ci];
      for (let jj = 0; jj < 2; jj++) for (let ii = 0; ii < 2; ii++) {
        const k = (cj * 2 + jj) * W + ci * 2 + ii;
        if (o[k] > OBSTACLE_THRESHOLD_M && !(top >= a[k] + o[k] - mesh.startHeightAmsl - 1e-3)) bad++;
      }
    }
    expect(bad).toBe(0);
  }, 120000);
});

// ---------- P5 etap 4A: wyrównanie pod lądowiskiem przeniesione do terrain.js – obraz bez zmian ----------
// Skróty SHA-256 siatki obrazu policzone 27.11.2026 na kodzie sprzed przeniesienia (commit f0c85f7): wszystkie tablice
// terenu i słupów oraz edgeMeanY, padFlatRadiusM, startHeightAmsl, liczby słupów i ścian.
describe('siatka obrazu identyczna jak przed przeniesieniem wyrównania do terrain.js (4A)', () => {
  const meshHash = async (m) => {
    const { createHash } = await import('node:crypto');
    const c = createHash('sha256');
    for (const a of [m.terrain.positions, m.terrain.uvs, m.terrain.indices, m.obstacles.positions, m.obstacles.uvs, m.obstacles.normals, m.obstacles.colors, m.obstacles.indices, m.obstacles.top]) {
      c.update(Buffer.from(a.buffer, a.byteOffset, a.byteLength));
    }
    c.update(String([m.edgeMeanY, m.padFlatRadiusM, m.startHeightAmsl, m.obstacles.pillars, m.obstacles.walls]));
    return c.digest('hex');
  };
  it('teren syntetyczny (pofalowany, z budynkiem)', async () => {
    const L4 = layerOf(40, 40, 1, -20.3, -19.9);
    const mm = buildTerrainMesh({
      layer: L4,
      nmt: gridOf(L4, (x, z) => 300 + 0.1 * x + 0.05 * z + 0.37 * Math.sin(x * 0.7) * Math.cos(z * 0.3)),
      obstacles: gridOf(L4, building),
      start: { x: 0.2, z: -0.4 },
    });
    expect(await meshHash(mm)).toBe('8fb46e143e88a7839b5d2f142803b31b03df64ff887c9b6ead4b790903b9ce97');
  });
  const DIR4 = 'public/obszary/przybyslawice/';
  it.skipIf(!existsSync(`${DIR4}nmt-1m.f32`) || !existsSync(`${DIR4}nmpt-minus-nmt-1m.f32`))('dane obszaru 1 (pomijany bez plików)', async () => {
    const buf = (f) => { const b = readFileSync(DIR4 + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
    const a = AREAS.przybyslawice;
    const mm = buildTerrainMesh({ layer: areaLayers(a).nmt, nmt: buf('nmt-1m.f32'), obstacles: buf('nmpt-minus-nmt-1m.f32'), start: a.takeoffPoints[0].pos });
    expect(await meshHash(mm)).toBe('cb5e008bf3fd70b7317c3be71ae04443c19bd24e48cf420f3851c3ed58ff2455');
  }, 120000);
});
