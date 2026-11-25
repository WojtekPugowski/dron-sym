// P5 etap 2A – moduł terenu (src/sim/terrain.js) na terenie syntetycznym, bez pobranych danych.
// Decyzje z 25.11.2026 (docs/wiedza/decyzje.md, sekcja „25.11.2026 – P5 etap 2 (decyzje)”).
import { describe, it, expect } from 'vitest';
import { createTerrain, createSimFrame, assertLittleEndian, platformIsLittleEndian, BLOK } from '../src/sim/terrain.js';
import { createRng } from '../src/sim/core/rng.js';
import * as X from '../tools/exact-math.mjs';

/** Opis warstwy: W × H próbek, krok res, granice od (minX, minZ). */
function layerOf(W, H, res, minX, minZ) {
  return { width: W, height: H, resolutionM: res, bounds: { minX, minZ, maxX: minX + W * res, maxZ: minZ + H * res } };
}

/** ArrayBuffer Float32 z wartościami f(x, z) w środkach komórek (wiersze od północy = od minZ). */
function gridOf(layer, f) {
  const { width: W, height: H, resolutionM: res, bounds } = layer;
  const a = new Float32Array(W * H);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) a[j * W + i] = f(bounds.minX + res / 2 + i * res, bounds.minZ + res / 2 + j * res, i, j);
  }
  return a.buffer;
}

/** Teren 201 × 201, krok 1 m, środki komórek w x, z = −100 … 100 (liczby całkowite). */
const L201 = layerOf(201, 201, 1, -100.5, -100.5);

describe('tworzenie i walidacja', () => {
  it('platforma testowa jest little-endian; inna kolejność bajtów – błąd po polsku', () => {
    expect(platformIsLittleEndian()).toBe(true);
    expect(() => assertLittleEndian(true)).not.toThrow();
    expect(() => assertLittleEndian(false)).toThrow(/little-endian.*inną kolejność bajtów/);
  });
  it('zły rozmiar danych, zły opis warstwy, wartość nieliczbowa, inna siatka NMPT − NMT – błędy po polsku', () => {
    const nmt = gridOf(L201, () => 300);
    expect(() => createTerrain({ layer: L201, nmt: new ArrayBuffer(16) })).toThrow(/zły rozmiar danych – 16 B, oczekiwano 161604 B/);
    expect(() => createTerrain({ layer: L201, nmt: new Float32Array(201 * 201) })).toThrow(/ArrayBuffer/);
    expect(() => createTerrain({ layer: { ...L201, width: 200.5 }, nmt })).toThrow(/liczbami całkowitymi/);
    expect(() => createTerrain({ layer: { ...L201, bounds: { ...L201.bounds, maxX: 0 } }, nmt })).toThrow(/bounds nie pasuje/);
    const bad = new Float32Array(201 * 201).fill(300);
    bad[500] = NaN;
    expect(() => createTerrain({ layer: L201, nmt: bad.buffer })).toThrow(/nieliczbowa.*próbce 500/);
    const other = layerOf(201, 201, 1, -100, -100.5);
    expect(() => createTerrain({ layer: L201, nmt, obstacles: gridOf(other, () => 0), obstaclesLayer: other })).toThrow(/tę samą siatkę/);
    expect(() => createTerrain({ layer: L201, nmt }).highestObstacleWithin(0, 0, 10)).toThrow(/Brak warstwy NMPT − NMT/);
  });
  it('opis warstwy NMT obszaru 1 (src/areas/przybyslawice.json) przechodzi walidację na danych zastępczych', async () => {
    const area = (await import('../src/areas/przybyslawice.json', { with: { type: 'json' } })).default;
    const layer = area.layers.find((l) => l.kind === 'nmt' && l.resolutionM === 1);
    const t = createTerrain({ layer, nmt: new ArrayBuffer(layer.width * layer.height * 4) });
    expect(t.heightAt(0, 0)).toBe(0);
    expect(t.heightAt(layer.bounds.maxX + 0.01, 0)).toBeNull();
  });
});

describe('powierzchnia: trójkąty na środkach komórek, przekątna NW–SE (decyzja 1b)', () => {
  // 3 × 3 próbki, krok 2 m, środki w x, z ∈ {−2, 0, 2}
  const L = layerOf(3, 3, 2, -3, -3);
  const H = [
    [0, 4, 8],
    [2, 10, 6],
    [1, 3, 5],
  ]; // H[j][i], wiersz 0 – północ
  const t = createTerrain({ layer: L, nmt: gridOf(L, (x, z, i, j) => H[j][i]) });
  it('w środkach komórek – wartość próbki', () => {
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) expect(t.heightAt(-2 + 2 * i, -2 + 2 * j)).toBe(H[j][i]);
  });
  it('w komórce: trójkąt NE (u ≥ v) z próbek (i,j), (i+1,j), (i+1,j+1); trójkąt SW z (i,j), (i,j+1), (i+1,j+1)', () => {
    // komórka (0,0): h00 = 0, h10 = 4, h01 = 2, h11 = 10
    // u = 0,75, v = 0,25 (NE): 0 + 0,75·4 + 0,25·(10 − 4) = 4,5
    expect(t.heightAt(-2 + 1.5, -2 + 0.5)).toBe(4.5);
    // u = 0,25, v = 0,75 (SW): 0 + 0,75·2 + 0,25·(10 − 2) = 3,5
    expect(t.heightAt(-2 + 0.5, -2 + 1.5)).toBe(3.5);
    // na przekątnej (u = v = 0,5) obie formuły: 5
    expect(t.heightAt(-1, -1)).toBe(5);
    // druga przekątna NE–SW przy dwuliniowym dałaby (0 + 4 + 2 + 10)/4 = 4 w środku komórki – tu 5 (NW–SE)
  });
  it('pas 0,5·res przy granicy (decyzja 2a): wysokość najbliższego środka / krawędzi; poza bounds – null', () => {
    expect(t.heightAt(-3, -3)).toBe(H[0][0]); // narożnik NW – próbka narożna
    expect(t.heightAt(3, 3)).toBe(H[2][2]);
    expect(t.heightAt(-2.6, -2.9)).toBe(H[0][0]);
    expect(t.heightAt(-3, 0)).toBe(H[1][0]); // bok zachodni na wysokości środka wiersza 1
    expect(t.heightAt(-2.8, -1)).toBe(t.heightAt(-2, -1)); // bok zachodni między środkami – jak krawędź siatki środków
    expect(t.heightAt(1, 2.7)).toBe(t.heightAt(1, 2));
    expect(t.heightAt(-3.0001, 0)).toBeNull();
    expect(t.heightAt(0, 3.0001)).toBeNull();
    expect(t.aglAt(0, 15, 0)).toBe(5);
    expect(t.aglAt(9, 15, 0)).toBeNull();
  });
});

describe('odległość od terenu (NMT)', () => {
  it('teren płaski: odległość = AGL dokładnie, punkt pod dronem', () => {
    const t = createTerrain({ layer: L201, nmt: gridOf(L201, () => 300.25) });
    for (const [x, z, agl] of [[0, 0, 50], [0.3, -0.7, 1.5], [12.5, 40.25, 59.9], [-3.1, 7.7, 0.001]]) {
      const r = t.nearestTerrainDistance(x, 300.25 + agl, z);
      expect(r.distance).toBe(300.25 + agl - 300.25);
      expect(r.agl).toBe(r.distance);
      expect(r.punkt).toEqual({ x, y: 300.25, z });
      expect(r).toMatchObject({ podTerenem: false, niepelne: false, poza: false });
    }
  });

  it('stok o nachyleniu tg α = 0,5: odległość = AGL · cos α (analitycznie), punkt na normalnej do stoku', () => {
    const t = createTerrain({ layer: L201, nmt: gridOf(L201, (x, z) => 300 + 0.5 * x) });
    const cos = 2 / Math.sqrt(5);
    const sin = 1 / Math.sqrt(5);
    for (const agl of [5, 20, 60]) {
      const r = t.nearestTerrainDistance(0, 300 + agl, 0);
      expect(r.agl).toBe(agl);
      expect(r.distance).toBeCloseTo(agl * cos, 9);
      expect(r.distance).toBeLessThan(agl);
      // stopa prostopadłej: przesunięcie pod górę (na wschód) o d·sin α, w dół o d·cos α
      expect(r.punkt.x).toBeCloseTo(r.distance * sin, 9);
      expect(r.punkt.y).toBeCloseTo(300 + agl - r.distance * cos, 9);
      expect(r.punkt.z).toBeCloseTo(0, 9);
    }
  });

  it('przykład 2 (przepisy.md) – lot pod górę: ALT względem startu > 120 m, a odległość od terenu ≤ 120 m', () => {
    // podnóże h = 300 dla x ≤ 0, stok tg α = 0,25 dla 0 … 300 m (dokładnie w Float32), wierzchowina 375
    const L = layerOf(801, 201, 1, -400.5, -100.5);
    const g = (x) => (x <= 0 ? 300 : x >= 300 ? 375 : 300 + 0.25 * x);
    const t = createTerrain({ layer: L, nmt: gridOf(L, (x) => g(x)) });
    const frame = createSimFrame(t, { pos: { x: -50, z: 0 } }); // start u podnóża
    expect(frame.start.heightAmsl).toBe(300);
    // dron nad stokiem (obszar x = 100, teren 325) na AGL 110: w układzie symulacji x = 150, y = 135
    const p = { x: 150, y: 135, z: 0 };
    const r = frame.nearestTerrainDistance(p);
    expect(p.y).toBeGreaterThan(120); // ALT względem startu (ekran pilota)
    expect(r.agl).toBeCloseTo(110, 9);
    expect(r.distance).toBeCloseTo(110 / Math.sqrt(1 + 0.0625), 9); // AGL · cos α
    expect(r.distance).toBeLessThanOrEqual(120);
    expect(r.punkt.x).toBeGreaterThan(100); // najbliższy punkt – pod górę
  });

  it('przykład 3 (przepisy.md) – ze szczytu nad doliną: ALT < 0, odległość od dna doliny', () => {
    // wierzchowina 350 (x ≤ −300), stok do dna 250 (−200 … 200), stok do 350 (x ≥ 300)
    const L = layerOf(1001, 101, 1, -500.5, -50.5);
    const g = (x) => (x <= -300 ? 350 : x < -200 ? 350 - (x + 300) : x <= 200 ? 250 : x < 300 ? 250 + (x - 200) : 350);
    const t = createTerrain({ layer: L, nmt: gridOf(L, (x) => g(x)) });
    const frame = createSimFrame(t, { pos: { x: -350, z: 0 } }); // start na szczycie
    expect(frame.start.heightAmsl).toBe(350);
    const p = { x: 350, y: -20, z: 0 }; // nad środkiem doliny (obszar x = 0), 20 m poniżej startu
    const r = frame.nearestTerrainDistance(p);
    expect(p.y).toBeLessThan(0);
    expect(r.agl).toBe(80);
    expect(r.distance).toBe(80);
    expect(r.punkt.y).toBe(250); // dno doliny
    // wyżej nad doliną: 20 m nad startem → 120 m nad dnem; odległość od dna = 120 (zbocza dalej)
    expect(frame.nearestTerrainDistance({ x: 350, y: 20, z: 0 }).distance).toBe(120);
    // nad dnem tuż przy zboczu: najbliższy punkt na zboczu, odległość < AGL
    const s = frame.nearestTerrainDistance({ x: 350 + 180, y: 20, z: 0 });
    expect(s.distance).toBeLessThan(s.agl);
    expect(s.punkt.x).toBeGreaterThan(200);
  });

  it('dron pod terenem (przenikanie do P9): agl < 0, distance = 0, podTerenem: true; na terenie – 0, false', () => {
    const t = createTerrain({ layer: L201, nmt: gridOf(L201, () => 300) });
    expect(t.nearestTerrainDistance(1, 290, 2)).toEqual({ distance: 0, punkt: { x: 1, y: 300, z: 2 }, agl: -10, podTerenem: true, niepelne: false, poza: false });
    expect(t.nearestTerrainDistance(1, 300, 2)).toMatchObject({ distance: 0, agl: 0, podTerenem: false });
  });

  it('poza bounds – null i poza: true; koło wychodzące poza dane – niepelne: true', () => {
    const t = createTerrain({ layer: L201, nmt: gridOf(L201, () => 300) });
    expect(t.nearestTerrainDistance(-101, 350, 0)).toEqual({ distance: null, punkt: null, agl: null, podTerenem: false, niepelne: true, poza: true });
    expect(t.nearestTerrainDistance(0, 350, 100.6).poza).toBe(true);
    // 5,5 m od granicy wschodniej: AGL 50 – koło wychodzi poza dane; AGL 3 – nie
    expect(t.nearestTerrainDistance(95, 350, 0)).toMatchObject({ distance: 50, niepelne: true, poza: false });
    expect(t.nearestTerrainDistance(95, 303, 0)).toMatchObject({ distance: 3, niepelne: false });
    // w pasie 0,5 m przy granicy – dane są (poza: false)
    expect(t.nearestTerrainDistance(100.4, 301, -100.4)).toMatchObject({ distance: 1, poza: false, niepelne: true });
    expect(t.nearestTerrainDistance(100.5, 301, 0).poza).toBe(false);
  });

  it('NMT, nie NMPT (decyzja 4): przeszkoda nie zmienia odległości od terenu', () => {
    const obst = gridOf(L201, (x, z) => (x === 30 && z === 0 ? 110 : 0));
    const t = createTerrain({ layer: L201, nmt: gridOf(L201, () => 300), obstacles: obst });
    expect(t.nearestTerrainDistance(30, 350, 0).distance).toBe(50);
  });
});

describe('najwyższa przeszkoda w promieniu (decyzja 5)', () => {
  // płasko 300 m; maszt 110 m w (30, 0), drugi maszt 110 m w (−40, 0), drzewo 20 m w (10, 0)
  const obst = gridOf(L201, (x, z) => (z !== 0 ? 0 : x === 30 || x === -40 ? 110 : x === 10 ? 20 : 0));
  const t = createTerrain({ layer: L201, nmt: gridOf(L201, () => 300), obstacles: obst });
  it('maszt > 105 m w promieniu 50 m – dane przeszkody (ocena wyjątku – P12/P14); remis wysokości – bliższa', () => {
    expect(t.highestObstacleWithin(0, 0, 50)).toEqual({ wysokoscNadTerenem: 110, wierzchAmsl: 410, x: 30, z: 0, odlegloscPozioma: 30 });
    expect(t.highestObstacleWithin(-5, 0, 50)).toEqual({ wysokoscNadTerenem: 110, wierzchAmsl: 410, x: -40, z: 0, odlegloscPozioma: 35 });
  });
  it('koło po środkach komórek (granica włącznie); mniejsze koło – drzewo; brak przeszkód > 0 – null', () => {
    expect(t.highestObstacleWithin(0, 0, 30).x).toBe(30);
    expect(t.highestObstacleWithin(0, 0, 29.999)).toEqual({ wysokoscNadTerenem: 20, wierzchAmsl: 320, x: 10, z: 0, odlegloscPozioma: 10 });
    expect(t.highestObstacleWithin(0, 50, 20)).toBeNull();
    expect(t.highestObstacleWithin(0, 0, 0)).toBeNull();
  });
});

describe('układ symulacji ↔ układ obszaru (decyzja 6)', () => {
  it('start poza punktem odniesienia: przesunięcie bez obrotu, y = 0 na gruncie w punkcie startu', () => {
    const t = createTerrain({ layer: L201, nmt: gridOf(L201, (x, z) => 300 + 0.5 * x + 0.25 * z) });
    const frame = createSimFrame(t, { id: 'start-x', pos: { x: 37.25, z: -12.75 } });
    expect(frame.start).toEqual({ x: 37.25, z: -12.75, heightAmsl: 300 + 18.625 - 3.1875 });
    expect(frame.toArea({ x: 0, y: 0, z: 0 })).toEqual({ x: 37.25, y: 315.4375, z: -12.75 });
    expect(frame.toArea({ x: 1, y: 2, z: 3 })).toEqual({ x: 38.25, y: 317.4375, z: -9.75 });
    expect(frame.toSim({ x: 38.25, y: 317.4375, z: -9.75 })).toEqual({ x: 1, y: 2, z: 3 });
    expect(frame.aglAt({ x: 0, y: 0, z: 0 })).toBe(0);
    expect(frame.aglAt({ x: 0, y: 10, z: 0 })).toBe(10);
    expect(frame.nearestTerrainDistance({ x: 0, y: -1, z: 0 })).toMatchObject({ distance: 0, podTerenem: true });
  });
  it('start poza danymi lub bez pos – błąd po polsku', () => {
    const t = createTerrain({ layer: L201, nmt: gridOf(L201, () => 300) });
    expect(() => createSimFrame(t, { pos: { x: 500, z: 0 } })).toThrow(/poza danymi terenu/);
    expect(() => createSimFrame(t, {})).toThrow(/pos\.x i pos\.z/);
  });
});

// Teren „pofałdowany” z generatora rdzenia (xorshift32, stałe ziarno): fale + szum + uskoki.
function roughTerrain(W, H, seed) {
  const L = layerOf(W, H, 1, -W / 2 - 0.13, -H / 2 + 0.29);
  const rng = createRng(seed);
  const buf = gridOf(L, (x, z) => 300 + 20 * Math.sin(x / 37) * Math.cos(z / 23) + 8 * rng.next() + (x > 40 ? 15 : 0));
  return { L, buf };
}

function randomQueries(L, n, seed) {
  const rng = createRng(seed);
  const b = L.bounds;
  return Array.from({ length: n }, () => [
    b.minX + rng.next() * (b.maxX - b.minX),
    rng.next(), // AGL – ustalane po wysokości terenu
    b.minZ + rng.next() * (b.maxZ - b.minZ),
  ]);
}

describe('piramida = pełne przeszukanie (decyzja 3b)', () => {
  it(`blok ${BLOK} × ${BLOK}; 600 losowych punktów (xorshift32, ziarno 20261125): ten sam wynik bit w bit`, () => {
    const { L, buf } = roughTerrain(300, 260, 20261125);
    const t = createTerrain({ layer: L, nmt: buf });
    let niepelne = 0, ukosne = 0;
    for (const [x, a, z] of randomQueries(L, 600, 7)) {
      const y = t.heightAt(x, z) + (a < 0.1 ? a * 5 : a * 150); // także bardzo nisko
      const p = t.nearestTerrainDistance(x, y, z);
      const f = t.nearestTerrainDistanceFull(x, y, z);
      expect(p).toEqual(f);
      expect(Object.is(p.distance, f.distance)).toBe(true);
      expect(p.distance).toBeLessThanOrEqual(p.agl);
      if (p.niepelne) niepelne++;
      if (p.distance < p.agl) ukosne++;
    }
    expect(niepelne).toBeGreaterThan(10); // zbiór obejmuje punkty przy granicy
    expect(ukosne).toBeGreaterThan(300); // i takie, gdzie najbliższy punkt nie leży w pionie
  });
});

describe('zgodność bitowa przy podmienionych Math.* (jak test/browser-math.test.js)', () => {
  const FNS = ['sin', 'cos', 'tan', 'atan', 'atan2', 'exp', 'hypot', 'pow'];
  const NATIVE = Object.fromEntries(FNS.map((k) => [k, Math[k]]));
  const nudged = (n) => Object.fromEntries(FNS.map((k) => [k, (...a) => X.nudgeUlp(NATIVE[k](...a), n)]));
  const VARIANTS = {
    'natywne (Node)': {},
    'zaburzone +1 ulp': nudged(1),
    'zaburzone −1 ulp': nudged(-1),
    'poprawnie zaokrąglone (jak Chrome)': { sin: X.exactSin, cos: X.exactCos, atan2: X.exactAtan2, exp: X.exactExp, hypot: X.exactHypot },
  };
  const withMath = (v, fn) => {
    Object.assign(Math, NATIVE, v);
    try {
      return fn();
    } finally {
      Object.assign(Math, NATIVE);
    }
  };
  const { L, buf } = roughTerrain(200, 200, 99);
  const obst = gridOf(L, (x, z, i, j) => ((i * 7 + j * 13) & 63) / 3);
  const queries = randomQueries(L, 150, 3);
  const run = () => {
    const t = createTerrain({ layer: L, nmt: buf.slice(0), obstacles: obst.slice(0) });
    const frame = createSimFrame(t, { pos: { x: 12.3, z: -40.7 } });
    return queries.map(([x, a, z]) => {
      const y = t.heightAt(x, z) + a * 120 - 3;
      return [t.heightAt(x, z), t.aglAt(x, y, z), t.nearestTerrainDistance(x, y, z), t.highestObstacleWithin(x, z, 50), frame.toSim({ x, y, z })];
    });
  };
  it('heightAt, aglAt, nearestTerrainDistance, highestObstacleWithin, toSim – identyczne w każdym wariancie', () => {
    const ref = withMath({}, run);
    const bits = (v) => JSON.stringify(v, (k, n) => (typeof n === 'number' ? [...new Uint8Array(new Float64Array([n]).buffer)].join('.') : n));
    for (const [name, v] of Object.entries(VARIANTS)) expect(bits(withMath(v, run)), name).toBe(bits(ref));
  });
});

describe('pomiar czasu (bez progu w CI – próg w etapie 2B)', () => {
  it('2500 × 2500, krok 1 m: najgorszy przypadek zapytania (wypisanie wyniku)', () => {
    const L = layerOf(2500, 2500, 1, -1250.3791, -1249.9624);
    const t0 = performance.now();
    const flat = createTerrain({ layer: L, nmt: gridOf(L, () => 310.5) });
    const tBuild = performance.now() - t0;
    const measure = (t, pts, fn = 'nearestTerrainDistance') => {
      for (let k = 0; k < 20; k++) t[fn](...pts[k % pts.length]); // rozgrzewka
      let max = 0, sum = 0;
      for (const p of pts) {
        const s = performance.now();
        t[fn](...p);
        const d = performance.now() - s;
        sum += d;
        if (d > max) max = d;
      }
      return `maks. ${max.toFixed(3)} ms, średnio ${(sum / pts.length).toFixed(4)} ms (${pts.length} zapytań)`;
    };
    const flatPts = (agl) => randomQueries(L, 200, 11).map(([x, , z]) => [x, 310.5 + agl, z]);
    const lines = [`budowa terenu 2500 × 2500 (z kontrolą wartości i piramidą): ${tBuild.toFixed(1)} ms`];
    for (const agl of [120, 500, 2500]) lines.push(`płasko, AGL ${agl} m – piramida: ${measure(flat, flatPts(agl))}`);
    lines.push(`płasko, AGL 120 m – pełne przeszukanie (bez piramidy): ${measure(flat, flatPts(120).slice(0, 40), 'nearestTerrainDistanceFull')}`);
    // przypadek złośliwy: „misa” – czasza kuli o promieniu 120 m wokół punktu; prawie wszystkie punkty terenu
    // w kole są w tej samej odległości, piramida niczego nie odrzuca
    const Rm = 120;
    const bowl = createTerrain({ layer: L, nmt: gridOf(L, (x, z) => { const r2 = x * x + z * z; return r2 < Rm * Rm ? 400 - Math.sqrt(Rm * Rm - r2) : 400; }) });
    lines.push(`misa R = ${Rm} m, punkt w środku – piramida: ${measure(bowl, Array.from({ length: 30 }, () => [0, 400, 0]))}`);
    console.log(`[terrain] pomiar czasu (Node ${process.version}):\n  ${lines.join('\n  ')}`);
    // trójkąty czaszy leżą nieco wewnątrz kuli (cięciwy, stromy brzeg) – odległość trochę mniejsza od R
    const r = bowl.nearestTerrainDistance(0, 400, 0);
    expect(r.distance).toBeGreaterThan(Rm - 1);
    expect(r.distance).toBeLessThanOrEqual(Rm);
    expect(r).toEqual(bowl.nearestTerrainDistanceFull(0, 400, 0));
  }, 60000);
});
