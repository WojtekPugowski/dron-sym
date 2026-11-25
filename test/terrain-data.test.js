// P5 etap 2B – moduł terenu na PRAWDZIWYCH danych obszaru 1 (public/obszary/przybyslawice/, poza gitem).
// Pomijany z ostrzeżeniem, gdy brak plików (świeży klon – narzędzie przygotowania: tools/prepare-area.mjs).
// Test potwierdza kolejność wierszy i kolumn siatek (wiersze od północy, kolumny od zachodu): wysokość w punkcie
// odniesienia i przeszkoda z kontroli przygotowania leżą tam, gdzie opis obszaru je umieszcza.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createTerrain, createSimFrame } from '../src/sim/terrain.js';

const area = JSON.parse(readFileSync('src/areas/przybyslawice.json', 'utf8'));
const DIR = 'public/obszary/przybyslawice/';
const files = area.layers.map((l) => l.file.replace('obszary/przybyslawice/', ''));
const missing = files.filter((f) => !existsSync(DIR + f));
if (missing.length) {
  console.warn(`[terrain-data] OSTRZEŻENIE: brak plików danych obszaru 1 (${missing.join(', ')}) – test na prawdziwych danych pominięty (tools/prepare-area.mjs).`);
}

const layerOf = (f) => area.layers.find((l) => l.file.endsWith(f));
const buf = (f) => {
  const b = readFileSync(DIR + f);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};

describe.skipIf(missing.length > 0)('moduł terenu na danych obszaru 1', () => {
  it('rozmiary i SHA-256 trzech siatek i ortofotomapy zgodne z opisem obszaru', () => {
    for (const l of area.layers) {
      const b = readFileSync(DIR + l.file.replace('obszary/przybyslawice/', ''));
      expect(b.length, l.file).toBe(l.rozmiarB);
      expect(createHash('sha256').update(b).digest('hex'), l.file).toBe(l.sha256);
      if (l.file.endsWith('.f32')) expect(b.length, l.file).toBe(l.width * l.height * 4);
    }
  });

  const nmtL = layerOf('nmt-1m.f32');
  const obsL = layerOf('nmpt-minus-nmt-1m.f32');
  const t = createTerrain({ layer: nmtL, nmt: buf('nmt-1m.f32'), obstacles: buf('nmpt-minus-nmt-1m.f32'), obstaclesLayer: obsL });
  const k = area.kontrolaPrzygotowania;

  it('NMT w punkcie odniesienia zgodny z kontrolą przygotowania (zapis 310,5 – zaokrąglenie do 0,1 m → tolerancja 0,05 m)', () => {
    const h = t.heightAt(0, 0);
    console.log(`[terrain-data] heightAt(0, 0) = ${h.toFixed(4)} m; kontrola przygotowania: ${k.punktOdniesienia.nmtM} m; różnica ${(h - k.punktOdniesienia.nmtM).toFixed(4)} m`);
    expect(Math.abs(h - k.punktOdniesienia.nmtM)).toBeLessThanOrEqual(0.05);
  });

  it('NMT min i max zgodne z kontrolą (zapis do 0,01 m + błąd Float32 ≈ 3·10⁻⁵ → tolerancja 0,006 m)', () => {
    const a = new Float32Array(buf('nmt-1m.f32'));
    let mn = Infinity, mx = -Infinity;
    for (let i = 0; i < a.length; i++) {
      if (a[i] < mn) mn = a[i];
      if (a[i] > mx) mx = a[i];
    }
    expect(Math.abs(mn - k.nmt.min)).toBeLessThanOrEqual(0.006);
    expect(Math.abs(mx - k.nmt.max)).toBeLessThanOrEqual(0.006);
  });

  it('przeszkoda z kontroli (8,24 m w x = 9,1209, z = 1,5376, 9,2 m od punktu odniesienia) – kolejność wierszy i kolumn', () => {
    const o = t.highestObstacleWithin(0, 0, 10);
    expect(o.wysokoscNadTerenem).toBeCloseTo(k.promien10m.maksNmptMinusNmtM, 2);
    expect(o.x).toBeCloseTo(k.promien10m.x, 4);
    expect(o.z).toBeCloseTo(k.promien10m.z, 4);
    expect(o.odlegloscPozioma).toBeCloseTo(k.promien10m.odlegloscM, 1);
    expect(o.wierzchAmsl).toBeCloseTo(t.heightAt(o.x, o.z) + o.wysokoscNadTerenem, 3);
  });

  it('siatka 5 m obrazu zgodna z NMT 1 m: średnia 5 × 5 m z NMT = próbka obrazu (kolejność jak w NMT)', () => {
    const l5 = layerOf('nmt-5m.f32');
    const g5 = new Float32Array(buf('nmt-5m.f32'));
    const g1 = new Float32Array(buf('nmt-1m.f32'));
    let maxD = 0;
    for (let J = 0; J < l5.height; J += 37) {
      for (let I = 0; I < l5.width; I += 41) {
        let s = 0;
        for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) s += g1[(J * 5 + j) * nmtL.width + I * 5 + i];
        maxD = Math.max(maxD, Math.abs(s / 25 - g5[J * l5.width + I]));
      }
    }
    console.log(`[terrain-data] maks. różnica średnia 5 × 5 m z NMT − nmt-5m.f32 (próbkowanie): ${maxD.toExponential(2)} m`);
    expect(maxD).toBeLessThan(0.01);
  });

  it('punkt startu z takeoffPoints: wysokość startu z NMT, przejście sym ↔ obszar', () => {
    const f = createSimFrame(t, area.takeoffPoints[0]);
    expect(f.start.heightAmsl).toBe(t.heightAt(0, 0));
    expect(f.toArea({ x: 5, y: 10, z: -3 })).toEqual({ x: 5, y: f.start.heightAmsl + 10, z: -3 });
  });

  it('pomiar czasu nearestTerrainDistance, AGL 120 m (tylko wypisanie, bez progu – decyzja Wojtka z 25.11.2026)', () => {
    const W = nmtL.width, H = nmtL.height;
    const a = new Float32Array(buf('nmt-1m.f32'));
    const x = (i) => nmtL.bounds.minX + 0.5 + i;
    const z = (j) => nmtL.bounds.minZ + 0.5 + j;
    let imn = 0, imx = 0;
    for (let i = 1; i < a.length; i++) {
      if (a[i] < a[imn]) imn = i;
      if (a[i] > a[imx]) imx = i;
    }
    // najstromszy stok: nachylenie na odcinku 10 m (±5 próbek), siatka próbkowana co 4 próbki
    let bs = 0, bi = 5, bj = 5;
    for (let j = 5; j < H - 5; j += 4) {
      for (let i = 5; i < W - 5; i += 4) {
        const dx = a[j * W + i + 5] - a[j * W + i - 5];
        const dz = a[(j + 5) * W + i] - a[(j - 5) * W + i];
        const s = Math.abs(dx) + Math.abs(dz);
        if (s > bs) { bs = s; bi = i; bj = j; }
      }
    }
    const pts = [
      ['punkt odniesienia', 0, 0],
      [`stok (najstromszy, ok. ${(bs / 20).toFixed(2)} m/m na 10 m)`, x(bi), z(bj)],
      ['dolina (najniższy punkt NMT)', x(imn % W), z(Math.floor(imn / W))],
      ['szczyt (najwyższy punkt NMT)', x(imx % W), z(Math.floor(imx / W))],
      ['narożnik północno-zachodni (5 m od granic)', nmtL.bounds.minX + 5, nmtL.bounds.minZ + 5],
      ['narożnik południowo-wschodni (5 m od granic)', nmtL.bounds.maxX - 5, nmtL.bounds.maxZ - 5],
    ];
    const lines = [];
    for (const [nazwa, px, pz] of pts) {
      const y = t.heightAt(px, pz) + 120;
      for (let r = 0; r < 20; r++) t.nearestTerrainDistance(px, y, pz); // rozgrzewka
      const ts = [];
      let res;
      for (let r = 0; r < 200; r++) {
        const s = performance.now();
        res = t.nearestTerrainDistance(px, y, pz);
        ts.push(performance.now() - s);
      }
      ts.sort((p, q) => p - q);
      const full = t.nearestTerrainDistanceFull(px, y, pz);
      expect(res).toEqual(full);
      expect(res.distance).toBeLessThanOrEqual(120);
      lines.push(`${nazwa} (x ${px.toFixed(1)}, z ${pz.toFixed(1)}, teren ${(y - 120).toFixed(1)} m): odległość ${res.distance.toFixed(3)} m, AGL ${res.agl.toFixed(3)} m, niepelne ${res.niepelne}; czas mediana ${ts[100].toFixed(4)} ms, maks. ${ts[199].toFixed(4)} ms`);
    }
    console.log(`[terrain-data] pomiar czasu (Node ${process.version}), AGL 120 m, 200 powtórzeń na punkt:\n  ${lines.join('\n  ')}`);
  }, 60000);
});
