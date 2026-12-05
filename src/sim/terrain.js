// Moduł terenu (P5 etap 2A; decyzje z 25.11.2026 – docs/wiedza/decyzje.md, sekcja „25.11.2026 – P5 etap 2 (decyzje)”).
// Logika bez DOM i bez pobierania plików: siatka NMT (i opcjonalnie NMPT − NMT) z ArrayBuffer, wysokość terenu,
// AGL, odległość geometryczna do najbliższego punktu terenu (NMT), najwyższa przeszkoda w promieniu, przejście
// między układem symulacji a układem obszaru.
//
// Reguła ścisła (decyzja 7): tylko + − × ÷, Math.sqrt, Math.abs, Math.floor, Math.min, Math.max i stałe literalne
// (test w test/core.test.js) – wynik bitowo ten sam w Chrome i Node. Od P5 etapu 4A (decyzje z 27.11.2026) plik
// należy do SIM_PATHS: zawiera powierzchnię kolizji (teren z wyrównaniem pod lądowiskiem, płaszczyzna poza kwadratem,
// obiekty z NMPT − NMT jako prostopadłościany 1 × 1 m, przeszkody obszaru testowego) – sekcja „Kolizje” niżej.
// P17 etap 1 (05.12.2026): kształt `pacholek` (prostopadłościan opisany: podstawa × wysokość), położenia pachołków
// K1–K6 obszaru szkoleniowego (conePositions – jedna funkcja dla kolizji i sceny) i jego świat kolizji (trainingAreaWorld).
//
// Układ obszaru: metry względem punktu odniesienia; x – wschód siatki EPSG:2180, y – w górę (AMSL, PL-EVRF2007-NH),
// z – południe siatki (północ = −z). Układ symulacji: początek w punkcie startu, y = 0 na gruncie (NMT) w punkcie
// startu, te same kierunki osi (bez obrotu) – decyzja 6.
//
// Powierzchnia terenu (decyzja 1b) – JEDNA dla heightAt i dla odległości: trójkąty rozpięte na ŚRODKACH komórek
// siatki. Próbka (i, j) leży w x = minX + res/2 + i·res, z = minZ + res/2 + j·res (przy res = 1 m: minX + 0,5 + i);
// wiersz j = 0 to wiersz północny (najmniejsze z), kolumna i = 0 – zachodnia. Każdą komórkę między czterema
// sąsiednimi środkami dzielimy STAŁĄ przekątną północny zachód – południowy wschód (od (i, j) do (i+1, j+1)):
//   trójkąt „północno-wschodni”: (i, j), (i+1, j), (i+1, j+1)   – gdy u ≥ v,
//   trójkąt „południowo-zachodni”: (i, j), (i, j+1), (i+1, j+1) – gdy u < v,
// gdzie u, v ∈ [0, 1] – położenie w komórce na wschód i na południe od środka (i, j).
// Pas 0,5·res między skrajnymi środkami a granicą `bounds` (decyzja 2a): współrzędna przycięta do skrajnego
// środka (clamp) – na bokach wysokość jak na krawędzi siatki środków w tym samym x albo z, w narożnikach – wysokość
// narożnego środka. Ta sama powierzchnia w odległości: siatka „rozszerzona” o kolumnę i wiersz na granicach
// z wysokościami skrajnych próbek (płaty w pasie są płaskie). Poza `bounds` – brak danych (null, `poza: true`).

const PL_ENDIAN = 'Moduł terenu wymaga platformy little-endian (pliki .f32 są zapisane jako Float32 little-endian); ta platforma ma inną kolejność bajtów – odczyt przez Float32Array dałby błędne wysokości';

/** Bok bloku piramidy (komórek). ILUSTRACYJNE (decyzja 3b, 25.11.2026). */
export const BLOK = 16;

// ---- Wyrównanie pod lądowiskiem – JEDNA funkcja dla obrazu (terrainMesh.js) i kolizji (decyzja z 27.11.2026) ----
/** Krok siatki obrazu terenu [m] – ILUSTRACYJNE (decyzja 4 z 25.11.2026); wyznacza promień płaskiego lądowiska. */
export const MESH_STEP_M = 2;
/** Promień lądowiska [m] – jak w scene.js (CircleGeometry(2)). */
export const PAD_RADIUS_M = 2;
/** Długość przejścia od płaskiego lądowiska do NMT [m] – ILUSTRACYJNE (decyzja 2a z 26.11.2026). */
export const PAD_BLEND_M = 6;
/** Próg NMPT − NMT [m]: słup w obrazie i obiekt w kolizjach tylko powyżej progu – ILUSTRACYJNE (26.11.2026, 27.11.2026). */
export const OBSTACLE_THRESHOLD_M = 2;

/**
 * Promień płaskiego fragmentu pod lądowiskiem: promień lądowiska + przekątna komórki siatki obrazu (stepM · √2) –
 * każdy trójkąt siatki obrazu dotykający lądowiska ma wszystkie wierzchołki na wysokości startu. Dla 2 m i 2 m: 4,83 m.
 */
export function padFlatRadius(padRadiusM = PAD_RADIUS_M, stepM = MESH_STEP_M) {
  return padRadiusM + stepM * Math.sqrt(2);
}

/**
 * Wysokość względem startu po wyrównaniu pod lądowiskiem: y – wysokość terenu względem startu, (dx, dz) – położenie
 * względem punktu startu. W odległości ≤ flatR – 0 (wysokość startu), do flatR + blendM – płynne przejście
 * (smoothstep), dalej – y bez zmian.
 */
export function padFlatten(y, dx, dz, flatR, blendM = PAD_BLEND_M) {
  const d = Math.sqrt(dx * dx + dz * dz);
  if (d <= flatR) return 0;
  if (d < flatR + blendM) {
    const t = (d - flatR) / blendM;
    return y * (t * t * (3 - 2 * t));
  }
  return y;
}

/**
 * Wysokość płaszczyzny za kwadratem obszaru (układ symulacji) – średnia wysokości wierzchołków siatki obrazu na
 * krawędziach kwadratu (cellsX × cellsZ komórek obrazu), ta sama kolejność sumowania co w terrainMesh.js; wspólna dla
 * obrazu i kolizji (decyzja z 27.11.2026: poza kwadratem płaszczyzna kolizji na wysokości płaszczyzny z obrazu).
 */
export function surroundHeight(ground, start, startHeightAmsl, cellsX, cellsZ, flatR, blendM = PAD_BLEND_M) {
  const { minX, minZ, maxX, maxZ } = ground.bounds;
  const vertsX = cellsX + 1, vertsZ = cellsZ + 1;
  const stepX = (maxX - minX) / cellsX, stepZ = (maxZ - minZ) / cellsZ;
  let sum = 0, count = 0;
  for (let j = 0; j < vertsZ; j++) {
    const z = j === vertsZ - 1 ? maxZ : minZ + j * stepZ;
    const edgeRow = j === 0 || j === vertsZ - 1;
    for (let i = 0; i < vertsX; i++) {
      if (!edgeRow && i !== 0 && i !== vertsX - 1) continue;
      const x = i === vertsX - 1 ? maxX : minX + i * stepX;
      sum += padFlatten(ground.heightAt(x, z) - startHeightAmsl, x - start.x, z - start.z, flatR, blendM);
      count++;
    }
  }
  return sum / count;
}

// ---- Kolizje (P5 etap 4A, decyzje z 27.11.2026) – wspólne narzędzia ----
// Świat kolizji (układ symulacji) – interfejs używany przez FlightModel:
//   ground(x, z, out)            → out.y – wysokość powierzchni kolizji pod (x, z); out.nx, ny, nz – normalna
//                                  powierzchni pod punktem (płasko: dokładnie 0, 1, 0);
//   nearest(cx, cy, cz, r, out)  → kwadrat odległości środka kuli od najbliższego punktu powierzchni szukanego
//                                  w kwadracie o boku 2r wokół środka (Infinity – brak); punkt w out.x, y, z;
//   objectHit(cx, cy, cz, r, out) → true, gdy kula dotyka obiektu (prostopadłościanu); najbliższy punkt bryły w out.

/** Kula–prostopadłościan: kwadrat odległości środka od bryły (najbliższy punkt przez min / max), punkt w out. */
function sphereBox(cx, cy, cz, x0, y0, z0, x1, y1, z1, out) {
  const qx = Math.min(x1, Math.max(x0, cx)), qy = Math.min(y1, Math.max(y0, cy)), qz = Math.min(z1, Math.max(z0, cz));
  out.x = qx; out.y = qy; out.z = qz;
  const dx = cx - qx, dy = cy - qy, dz = cz - qz;
  return dx * dx + dy * dy + dz * dz;
}

/**
 * Prostopadłościany kolizji przeszkód obszaru testowego z pliku danych (src/areas/test-1x1-przeszkody.json – ten sam
 * plik czyta scena): walec i stożek → prostopadłościan opisany na bryle (bok = 2 · większy promień; po stronie
 * bezpiecznej), prostopadłościan – wprost, pachołek (P17) – prostopadłościan opisany: podstawa `podstawa.x` × `podstawa.z`
 * (środek w x, z) × wysokość `wysokosc` od y0 (ścięty stożek mieści się w nim – po stronie bezpiecznej). Drzewa: pień
 * i korona z wzorca drzewa i skali; plik bez drzew (brak `drzewa` albo pusta lista) – tylko obiekty.
 * @returns {Array<{id:string, rodzaj:string, minX:number, minY:number, minZ:number, maxX:number, maxY:number, maxZ:number}>}
 */
export function testAreaBoxes(data) {
  const out = [];
  const box = (id, rodzaj, x, z, half, y0, y1) => out.push({ id, rodzaj, minX: x - half, minY: y0, minZ: z - half, maxX: x + half, maxY: y1, maxZ: z + half });
  for (const o of data.obiekty) {
    const k = o.ksztalt;
    if (k.typ === 'walec') {
      box(o.id, o.rodzaj, o.x, o.z, Math.max(k.promienGora, k.promienDol), o.y0, o.y0 + k.wysokosc);
    } else if (k.typ === 'prostopadloscian') {
      out.push({ id: o.id, rodzaj: o.rodzaj, minX: o.x - k.x / 2, minY: o.y0, minZ: o.z - k.z / 2, maxX: o.x + k.x / 2, maxY: o.y0 + k.y, maxZ: o.z + k.z / 2 });
    } else if (k.typ === 'pacholek') {
      const p = k.podstawa;
      out.push({ id: o.id, rodzaj: o.rodzaj, minX: o.x - p.x / 2, minY: o.y0, minZ: o.z - p.z / 2, maxX: o.x + p.x / 2, maxY: o.y0 + k.wysokosc, maxZ: o.z + p.z / 2 });
    } else {
      throw new Error(`Przeszkoda ${o.id}: nieznany kształt ${k.typ}`);
    }
  }
  const t = data.drzewo;
  for (const d of data.drzewa || []) {
    const s = d.skala;
    box(`${d.id}-pien`, 'drzewo', d.x, d.z, Math.max(t.pien.promienGora, t.pien.promienDol) * s, 0, t.pien.wysokosc * s);
    box(`${d.id}-korona`, 'drzewo', d.x, d.z, t.korona.promien * s, t.pien.wysokosc * s, (t.pien.wysokosc + t.korona.wysokosc) * s);
  }
  return out;
}

/**
 * Świat kolizji z płaską ziemią na wysokości groundY i listą prostopadłościanów (obszar testowy). Ziemia płaska –
 * kontakt kuli z ziemią = pozycja (podstawa kuli) ≤ groundY, więc nearest nie jest potrzebne (Infinity).
 */
export function createBoxWorld({ boxes = [], groundY = 0 } = {}) {
  const list = boxes.map((b) => ({ ...b }));
  return {
    kind: 'plaszczyzna',
    boxes: list,
    ground(x, z, out) {
      out.y = groundY; out.nx = 0; out.ny = 1; out.nz = 0;
      return out;
    },
    nearest() {
      return Infinity;
    },
    objectHit(cx, cy, cz, r, out) {
      const r2 = r * r;
      for (let k = 0; k < list.length; k++) {
        const b = list[k];
        if (sphereBox(cx, cy, cz, b.minX, b.minY, b.minZ, b.maxX, b.maxY, b.maxZ, out) <= r2) {
          out.id = b.id;
          return true;
        }
      }
      return false;
    },
  };
}

// ---- Obszar szkoleniowy (P17 etap 1) – pachołki K1–K6 ----

/** Identyfikatory pachołków liczonych z parametrów układu (plan P17 §d.1). */
export const CONE_IDS = ['K1', 'K2', 'K3', 'K4', 'K5', 'K6'];

/**
 * Położenia pachołków obszaru szkoleniowego (układ symulacji: początek w H, x – wschód, z – południe, północ = −z) –
 * JEDNA funkcja dla kolizji (trainingAreaWorld) i sceny (P17 etap 2). Z parametrów `data.uklad` (ILUSTRACYJNE do pomiaru
 * w terenie): `bokM` – bok kwadratu a, `odlegloscOdHM` – odległość H od bliższej krawędzi d (H poza kwadratem, na osi),
 * `odsuniecieSrodkowychM` – odsunięcie K5 / K6 od środka kwadratu wzdłuż osi s:
 *   K1 (−a/2, −d), K2 (−a/2, −d − a), K3 (a/2, −d − a), K4 (a/2, −d), K5 (0, −d − a/2 + s), K6 (0, −d − a/2 − s).
 * Pachołek z liczbami `x` i `z` w pliku (pomiar w terenie) – te wartości obowiązują zamiast wyliczonych. Pachołek spoza
 * K1–K6 musi mieć `x` i `z`. Wysokość podstawy `y0` – z pliku, domyślnie 0.
 * @returns {Array<{id: string, x: number, z: number, y0: number}>} – w kolejności z pliku
 */
export function conePositions(data) {
  const u = data.uklad;
  const a = u.bokM, d = u.odlegloscOdHM, s = u.odsuniecieSrodkowychM;
  const near = 0 - d, far = 0 - d - a, mid = 0 - d - a / 2, half = a / 2;
  const fromParams = {
    K1: [0 - half, near], K2: [0 - half, far], K3: [half, far], K4: [half, near], K5: [0, mid + s], K6: [0, mid - s],
  };
  return data.pacholki.map((p) => {
    let x, z;
    if (isNum(p.x) && isNum(p.z)) {
      x = p.x; z = p.z;
    } else if (fromParams[p.id]) {
      if (!isNum(a) || !isNum(d) || !isNum(s)) throw new Error(`Pachołek ${p.id}: brak parametrów układu (uklad.bokM, odlegloscOdHM, odsuniecieSrodkowychM)`);
      x = fromParams[p.id][0]; z = fromParams[p.id][1];
    } else {
      throw new Error(`Pachołek ${p.id}: brak położenia (x, z) – liczone z parametrów są tylko ${CONE_IDS.join(', ')}`);
    }
    return { id: p.id, x, z, y0: isNum(p.y0) ? p.y0 : 0 };
  });
}

/** Obiekty obszaru szkoleniowego w postaci pliku przeszkód (`obiekty`, bez drzew): pachołki z położeń i kształtu `pacholek`. */
export function trainingAreaObjects(data) {
  const k = data.pacholek;
  if (!k || k.typ !== 'pacholek') throw new Error('Plik pachołków: brak kształtu pachołka (pacholek.typ = „pacholek”)');
  return { obiekty: conePositions(data).map((p) => ({ id: p.id, rodzaj: 'pacholek', x: p.x, z: p.z, y0: p.y0, ksztalt: k })) };
}

/**
 * Świat kolizji obszaru szkoleniowego: płaska ziemia y = 0 (H = (0, 0)) i pachołki jako prostopadłościany opisane.
 * Przekazywany z zewnątrz (opcja `world` SimLoop / replay) – collisionWorldFor w rdzeniu go nie zna.
 */
export function trainingAreaWorld(data) {
  return createBoxWorld({ boxes: testAreaBoxes(trainingAreaObjects(data)), groundY: 0 });
}

/** Czy platforma zapisuje liczby little-endian (pliki .f32 obszaru – Float32 little-endian). */
export function platformIsLittleEndian() {
  return new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
}

/** Rzuca błąd z polskim komunikatem, gdy platforma nie jest little-endian. Argument – do testu. */
export function assertLittleEndian(little = platformIsLittleEndian()) {
  if (!little) throw new Error(PL_ENDIAN);
}

const isNum = (v) => typeof v === 'number' && v - v === 0; // liczba skończona (bez Number.isFinite – reguła pliku)
const isInt = (v) => isNum(v) && Math.floor(v) === v;

/** Sprawdza opis warstwy (width, height, resolutionM, bounds – jak w src/areas/*.json). */
function checkLayer(layer, nazwa) {
  if (!layer || typeof layer !== 'object') throw new Error(`Brak opisu warstwy ${nazwa}`);
  const { width, height, resolutionM, bounds } = layer;
  if (!isInt(width) || width < 2 || !isInt(height) || height < 2) {
    throw new Error(`Warstwa ${nazwa}: width i height muszą być liczbami całkowitymi ≥ 2 (otrzymano ${width} × ${height})`);
  }
  if (!isNum(resolutionM) || resolutionM <= 0) throw new Error(`Warstwa ${nazwa}: resolutionM musi być liczbą dodatnią (otrzymano ${resolutionM})`);
  if (!bounds || !isNum(bounds.minX) || !isNum(bounds.maxX) || !isNum(bounds.minZ) || !isNum(bounds.maxZ)) {
    throw new Error(`Warstwa ${nazwa}: bounds musi mieć liczby minX, minZ, maxX, maxZ`);
  }
  // Tolerancja 1 mm – zaokrąglenia zapisu dziesiętnego granic (np. −1250,3791 … 1249,6209).
  if (Math.abs(bounds.maxX - bounds.minX - width * resolutionM) > 0.001 || Math.abs(bounds.maxZ - bounds.minZ - height * resolutionM) > 0.001) {
    throw new Error(`Warstwa ${nazwa}: bounds nie pasuje do width · resolutionM i height · resolutionM`);
  }
}

/** Float32Array z ArrayBuffer o rozmiarze width · height · 4 B; wartości skończone. */
function readGrid(buffer, layer, nazwa) {
  if (!buffer || typeof buffer.byteLength !== 'number' || ArrayBuffer.isView(buffer)) {
    throw new Error(`Warstwa ${nazwa}: dane muszą być obiektem ArrayBuffer`);
  }
  const oczekiwany = layer.width * layer.height * 4;
  if (buffer.byteLength !== oczekiwany) {
    throw new Error(`Warstwa ${nazwa}: zły rozmiar danych – ${buffer.byteLength} B, oczekiwano ${oczekiwany} B (width · height · 4)`);
  }
  const a = new Float32Array(buffer);
  for (let k = 0; k < a.length; k++) {
    if (!(a[k] - a[k] === 0)) {
      throw new Error(`Warstwa ${nazwa}: wartość nieliczbowa lub nieskończona w próbce ${k} (wiersz ${Math.floor(k / layer.width)})`);
    }
  }
  return a;
}

/**
 * Tworzy teren z opisu warstwy NMT i danych.
 * @param {object} o
 * @param {object} o.layer – opis warstwy NMT (width, height, resolutionM, bounds)
 * @param {ArrayBuffer} o.nmt – NMT, Float32 little-endian, wiersze od północy, kolumny od zachodu
 * @param {ArrayBuffer} [o.obstacles] – NMPT − NMT [m nad terenem], ta sama siatka
 * @param {object} [o.obstaclesLayer] – opis warstwy NMPT − NMT (musi mieć tę samą siatkę co NMT)
 */
export function createTerrain({ layer, nmt, obstacles = null, obstaclesLayer = null } = {}) {
  assertLittleEndian();
  checkLayer(layer, 'NMT');
  const W = layer.width;
  const H = layer.height;
  const res = layer.resolutionM;
  const { minX, minZ, maxX, maxZ } = layer.bounds;
  const h = readGrid(nmt, layer, 'NMT');
  let ob = null;
  if (obstacles !== null && obstacles !== undefined) {
    const ol = obstaclesLayer || layer;
    checkLayer(ol, 'NMPT − NMT');
    if (ol.width !== W || ol.height !== H || ol.resolutionM !== res
      || ol.bounds.minX !== minX || ol.bounds.minZ !== minZ || ol.bounds.maxX !== maxX || ol.bounds.maxZ !== maxZ) {
      throw new Error('Warstwa NMPT − NMT musi mieć tę samą siatkę co NMT (width, height, resolutionM, bounds)');
    }
    ob = readGrid(obstacles, ol, 'NMPT − NMT');
  }

  const half = res / 2;
  const cx0 = minX + half; // środek kolumny 0
  const cz0 = minZ + half; // środek wiersza 0
  const cxN = cx0 + (W - 1) * res; // środek ostatniej kolumny
  const czN = cz0 + (H - 1) * res;

  const sample = (i, j) => h[j * W + i];
  const inBounds = (x, z) => x >= minX && x <= maxX && z >= minZ && z <= maxZ;

  // Siatka rozszerzona: wierzchołki k = 0 … W+1 (x), l = 0 … H+1 (z); k = 0 i k = W+1 – na granicach bounds,
  // k = 1 … W – środki kolumn 0 … W−1. Komórki ce = 0 … W, cz = 0 … H (skrajne – pas 0,5·res).
  const vx = (k) => (k <= 0 ? minX : k > W ? maxX : cx0 + (k - 1) * res);
  const vz = (l) => (l <= 0 ? minZ : l > H ? maxZ : cz0 + (l - 1) * res);
  const vh = (k, l) => sample(Math.min(W - 1, Math.max(0, k - 1)), Math.min(H - 1, Math.max(0, l - 1)));
  const cellX = (x) => (x < cx0 ? 0 : Math.min(W, Math.floor((x - cx0) / res) + 1));
  const cellZ = (z) => (z < cz0 ? 0 : Math.min(H, Math.floor((z - cz0) / res) + 1));

  /** Wysokość terenu (NMT, AMSL) w układzie obszaru; poza bounds – null. */
  function heightAt(x, z) {
    if (!inBounds(x, z)) return null;
    const xc = Math.min(cxN, Math.max(cx0, x));
    const zc = Math.min(czN, Math.max(cz0, z));
    const i = Math.min(W - 2, Math.floor((xc - cx0) / res));
    const j = Math.min(H - 2, Math.floor((zc - cz0) / res));
    const u = (xc - (cx0 + i * res)) / res;
    const v = (zc - (cz0 + j * res)) / res;
    const h00 = sample(i, j);
    const h11 = sample(i + 1, j + 1);
    if (u >= v) {
      const h10 = sample(i + 1, j);
      return h00 + u * (h10 - h00) + v * (h11 - h10);
    }
    const h01 = sample(i, j + 1);
    return h00 + v * (h01 - h00) + u * (h11 - h01);
  }

  /** Wysokość nad terenem w pionie (AGL = y − NMT); poza bounds – null. */
  function aglAt(x, y, z) {
    const g = heightAt(x, z);
    return g === null ? null : y - g;
  }

  // ---- Najbliższy punkt trójkąta (punkt → trójkąt w 3D) ----
  // Metoda obszarów Voronoia (C. Ericson, „Real-Time Collision Detection”, 2005, rozdz. 5.1.5) – implementacja
  // własna z opisu. Wynik: kwadrat odległości; punkt – w qx, qy, qz.
  let qx = 0, qy = 0, qz = 0;
  function closestOnTriangle(px, py, pz, ax, ay, az, bx, by, bz, cx, cy, cz) {
    const abx = bx - ax, aby = by - ay, abz = bz - az;
    const acx = cx - ax, acy = cy - ay, acz = cz - az;
    const apx = px - ax, apy = py - ay, apz = pz - az;
    const d1 = abx * apx + aby * apy + abz * apz;
    const d2 = acx * apx + acy * apy + acz * apz;
    let rx, ry, rz;
    if (d1 <= 0 && d2 <= 0) {
      rx = ax; ry = ay; rz = az;
    } else {
      const bpx = px - bx, bpy = py - by, bpz = pz - bz;
      const d3 = abx * bpx + aby * bpy + abz * bpz;
      const d4 = acx * bpx + acy * bpy + acz * bpz;
      const vc = d1 * d4 - d3 * d2;
      const cpx = px - cx, cpy = py - cy, cpz = pz - cz;
      const d5 = abx * cpx + aby * cpy + abz * cpz;
      const d6 = acx * cpx + acy * cpy + acz * cpz;
      const vb = d5 * d2 - d1 * d6;
      const va = d3 * d6 - d5 * d4;
      if (d3 >= 0 && d4 <= d3) {
        rx = bx; ry = by; rz = bz;
      } else if (vc <= 0 && d1 >= 0 && d3 <= 0) {
        const t = d1 / (d1 - d3);
        rx = ax + t * abx; ry = ay + t * aby; rz = az + t * abz;
      } else if (d6 >= 0 && d5 <= d6) {
        rx = cx; ry = cy; rz = cz;
      } else if (vb <= 0 && d2 >= 0 && d6 <= 0) {
        const t = d2 / (d2 - d6);
        rx = ax + t * acx; ry = ay + t * acy; rz = az + t * acz;
      } else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
        const t = (d4 - d3) / ((d4 - d3) + (d5 - d6));
        rx = bx + t * (cx - bx); ry = by + t * (cy - by); rz = bz + t * (cz - bz);
      } else {
        const den = 1 / (va + vb + vc);
        const s = vb * den;
        const t = vc * den;
        rx = ax + abx * s + acx * t; ry = ay + aby * s + acy * t; rz = az + abz * s + acz * t;
      }
    }
    qx = rx; qy = ry; qz = rz;
    const dx = px - rx, dy = py - ry, dz = pz - rz;
    return dx * dx + dy * dy + dz * dz;
  }

  // Stan przeszukiwania (najlepszy dotąd punkt). Aktualizacja tylko przy ŚCIŚLE mniejszej odległości – przy remisie
  // zostaje punkt znaleziony wcześniej (pierwszy kandydat: punkt pod dronem).
  let best2 = 0, bx_ = 0, by_ = 0, bz_ = 0, pionowy = true;
  function tryCell(px, py, pz, ce, cz) {
    const x0 = vx(ce), x1 = vx(ce + 1), z0 = vz(cz), z1 = vz(cz + 1);
    if (x1 <= x0 || z1 <= z0) return; // komórka zdegenerowana (nie występuje przy W, H ≥ 2)
    const hA = vh(ce, cz), hB = vh(ce + 1, cz), hC = vh(ce, cz + 1), hD = vh(ce + 1, cz + 1);
    // dolne ograniczenie dla komórki: prostopadłościan [x0, x1] × [min h, max h] × [z0, z1]
    const ddx = px < x0 ? x0 - px : px > x1 ? px - x1 : 0;
    const ddz = pz < z0 ? z0 - pz : pz > z1 ? pz - z1 : 0;
    const lo = Math.min(Math.min(hA, hB), Math.min(hC, hD));
    const hi = Math.max(Math.max(hA, hB), Math.max(hC, hD));
    const ddy = py > hi ? py - hi : py < lo ? lo - py : 0;
    if (ddx * ddx + ddy * ddy + ddz * ddz >= best2) return;
    // przekątna NW–SE: A(x0,z0) – D(x1,z1); trójkąty A-B-D i A-C-D
    let d2 = closestOnTriangle(px, py, pz, x0, hA, z0, x1, hB, z0, x1, hD, z1);
    if (d2 < best2) { best2 = d2; bx_ = qx; by_ = qy; bz_ = qz; pionowy = false; }
    d2 = closestOnTriangle(px, py, pz, x0, hA, z0, x0, hC, z1, x1, hD, z1);
    if (d2 < best2) { best2 = d2; bx_ = qx; by_ = qy; bz_ = qz; pionowy = false; }
  }

  // ---- Piramida: minimum i maksimum wysokości wierzchołków w blokach BLOK × BLOK komórek siatki rozszerzonej ----
  const NBX = Math.floor(W / BLOK) + 1; // komórki ce = 0 … W
  const NBZ = Math.floor(H / BLOK) + 1;
  const blokMax = new Float64Array(NBX * NBZ);
  const blokMin = new Float64Array(NBX * NBZ);
  for (let bz = 0; bz < NBZ; bz++) {
    const j0 = Math.max(0, bz * BLOK - 1), j1 = Math.min(H - 1, bz * BLOK + BLOK - 1);
    for (let bx = 0; bx < NBX; bx++) {
      const i0 = Math.max(0, bx * BLOK - 1), i1 = Math.min(W - 1, bx * BLOK + BLOK - 1);
      let lo = sample(i0, j0), hi = lo;
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const s = h[j * W + i];
          if (s > hi) hi = s;
          if (s < lo) lo = s;
        }
      }
      blokMax[bz * NBX + bx] = hi;
      blokMin[bz * NBX + bx] = lo;
    }
  }

  function tryBlock(px, py, pz, bx, bz) {
    const ce0 = bx * BLOK, ce1 = Math.min(W, ce0 + BLOK - 1);
    const czz0 = bz * BLOK, cz1 = Math.min(H, czz0 + BLOK - 1);
    const x0 = vx(ce0), x1 = vx(ce1 + 1), z0 = vz(czz0), z1 = vz(cz1 + 1);
    const ddx = px < x0 ? x0 - px : px > x1 ? px - x1 : 0;
    const ddz = pz < z0 ? z0 - pz : pz > z1 ? pz - z1 : 0;
    const hi = blokMax[bz * NBX + bx], lo = blokMin[bz * NBX + bx];
    const ddy = py > hi ? py - hi : py < lo ? lo - py : 0;
    if (ddx * ddx + ddy * ddy + ddz * ddz >= best2) return;
    for (let cz = czz0; cz <= cz1; cz++) {
      for (let ce = ce0; ce <= ce1; ce++) tryCell(px, py, pz, ce, cz);
    }
  }

  /** Wynik dla punktu poza danymi / pod terenem / na terenie; null – trzeba szukać. */
  function trivial(x, y, z) {
    if (!inBounds(x, z)) return { distance: null, punkt: null, agl: null, podTerenem: false, niepelne: true, poza: true };
    const g = heightAt(x, z);
    const agl = y - g;
    if (agl <= 0) {
      // decyzja 4: dron pod terenem (przenikanie do P9) – odległość 0; punkt – teren w pionie nad/pod dronem
      return { distance: 0, punkt: { x, y: g, z }, agl, podTerenem: agl < 0, niepelne: false, poza: false };
    }
    best2 = agl * agl; bx_ = x; by_ = g; bz_ = z; pionowy = true;
    return agl;
  }

  function result(x, y, z, agl) {
    const distance = pionowy ? agl : Math.sqrt(best2);
    // decyzja 2a: niepełne – gdy koło wokół punktu pod dronem o promieniu równym znalezionej odległości wychodzi
    // poza bounds (wtedy bliższy punkt terenu mógłby leżeć poza danymi); przy mniejszym kole wynik jest pewny.
    const doGranicy = Math.min(Math.min(x - minX, maxX - x), Math.min(z - minZ, maxZ - z));
    return { distance, punkt: { x: bx_, y: by_, z: bz_ }, agl, podTerenem: false, niepelne: doGranicy < distance, poza: false };
  }

  /**
   * Odległość geometryczna od punktu (układ obszaru, y – AMSL) do najbliższego punktu terenu NMT (decyzja 4:
   * grunt, nie NMPT – 2019/947 art. 4 ust. 1 lit. e). Przeszukiwanie pierścieniami bloków od punktu pod dronem
   * z wczesnym zakończeniem i dolnym ograniczeniem z piramidy (decyzja 3b); wynik dokładny – ten sam co pełne
   * przeszukanie koła o promieniu AGL (nearestTerrainDistanceFull).
   * @returns {{distance:number|null, punkt:{x:number,y:number,z:number}|null, agl:number|null, podTerenem:boolean, niepelne:boolean, poza:boolean}}
   */
  function nearestTerrainDistance(x, y, z) {
    const agl = trivial(x, y, z);
    if (typeof agl !== 'number') return agl;
    const pbx = Math.floor(cellX(x) / BLOK), pbz = Math.floor(cellZ(z) / BLOK);
    const maxR = Math.max(Math.max(pbx, NBX - 1 - pbx), Math.max(pbz, NBZ - 1 - pbz));
    // Blok w pierścieniu r (r ≥ 1) jest oddzielony od bloku punktu co najmniej r − 1 pełnymi blokami; najwęższy blok
    // (skrajny, z pasem 0,5·res) ma szerokość ≥ (BLOK − 1)·res – stąd bezpieczna przerwa (r − 1)·(BLOK − 1)·res.
    const gap = (BLOK - 1) * res;
    for (let r = 0; r <= maxR; r++) {
      if (r > 0) {
        const g = (r - 1) * gap;
        if (g * g >= best2) break;
      }
      const bz0 = pbz - r, bz1 = pbz + r, bx0 = pbx - r, bx1 = pbx + r;
      for (let bz = Math.max(0, bz0); bz <= Math.min(NBZ - 1, bz1); bz++) {
        if (bz === bz0 || bz === bz1) {
          for (let bx = Math.max(0, bx0); bx <= Math.min(NBX - 1, bx1); bx++) tryBlock(x, y, z, bx, bz);
        } else {
          if (bx0 >= 0) tryBlock(x, y, z, bx0, bz);
          if (bx1 <= NBX - 1 && r > 0) tryBlock(x, y, z, bx1, bz);
        }
      }
    }
    return result(x, y, z, agl);
  }

  /**
   * Pełne przeszukanie (wzorzec do testów i pomiaru): wszystkie komórki przecinające koło o promieniu AGL,
   * bez piramidy i bez wczesnego zakończenia. Ten sam wynik co nearestTerrainDistance.
   */
  function nearestTerrainDistanceFull(x, y, z) {
    const agl = trivial(x, y, z);
    if (typeof agl !== 'number') return agl;
    const R = agl;
    const ce0 = cellX(Math.max(minX, x - R)), ce1 = cellX(Math.min(maxX, x + R));
    const czz0 = cellZ(Math.max(minZ, z - R)), cz1 = cellZ(Math.min(maxZ, z + R));
    for (let cz = czz0; cz <= cz1; cz++) {
      for (let ce = ce0; ce <= ce1; ce++) tryCell(x, y, z, ce, cz);
    }
    return result(x, y, z, agl);
  }

  /**
   * Najwyższa przeszkoda (NMPT − NMT) w kole o promieniu R wokół (x, z) w układzie obszaru – po środkach komórek
   * (decyzja 5). Remis wysokości – bliższa; remis także odległości – pierwsza w kolejności wierszy od północy
   * i kolumn od zachodu. Brak przeszkód > 0 – null. Bez progu i bez rozróżniania przeszkód sztucznych i drzew.
   * @returns {{wysokoscNadTerenem:number, wierzchAmsl:number, x:number, z:number, odlegloscPozioma:number}|null}
   */
  function highestObstacleWithin(x, z, R) {
    if (ob === null) throw new Error('Brak warstwy NMPT − NMT – nie można szukać przeszkód');
    if (!isNum(x) || !isNum(z) || !isNum(R) || R < 0) throw new Error('highestObstacleWithin: x, z i R muszą być liczbami, R ≥ 0');
    const R2 = R * R;
    const i0 = Math.max(0, Math.floor((x - R - cx0) / res)), i1 = Math.min(W - 1, Math.floor((x + R - cx0) / res) + 1);
    const j0 = Math.max(0, Math.floor((z - R - cz0) / res)), j1 = Math.min(H - 1, Math.floor((z + R - cz0) / res) + 1);
    let bestH = 0, bestD2 = 0, bi = -1, bj = -1;
    for (let j = j0; j <= j1; j++) {
      const dz = cz0 + j * res - z;
      for (let i = i0; i <= i1; i++) {
        const dx = cx0 + i * res - x;
        const d2 = dx * dx + dz * dz;
        if (d2 > R2) continue;
        const o = ob[j * W + i];
        if (o > bestH || (o === bestH && bi >= 0 && d2 < bestD2)) {
          bestH = o; bestD2 = d2; bi = i; bj = j;
        }
      }
    }
    if (bi < 0) return null;
    return {
      wysokoscNadTerenem: bestH,
      wierzchAmsl: sample(bi, bj) + bestH,
      x: cx0 + bi * res,
      z: cz0 + bj * res,
      odlegloscPozioma: Math.sqrt(bestD2),
    };
  }

  /**
   * Świat kolizji obszaru z danych w UKŁADZIE SYMULACJI (P5 etap 4A, decyzje z 27.11.2026):
   * – teren: trójkąty jak w heightAt (środki komórek, przekątna NW–SE, pas 0,5·res – płaski), z wyrównaniem pod
   *   lądowiskiem (padFlatten – ta sama funkcja co obraz) w wierzchołkach siatki; dalej NMT bez zmian;
   * – poza kwadratem (bounds): płaszczyzna na wysokości surroundY (płaszczyzna z obrazu), normalna w górę; uskoku
   *   między krawędzią kwadratu a płaszczyzną nie traktujemy jako ściany (znane ograniczenie);
   * – obiekty: komórka 1 m z NMPT − NMT > thresholdM = prostopadłościan od NMT komórki do NMPT (ILUSTRACYJNE); niższe –
   *   jak grunt (znane ograniczenie); szukane tylko w komórkach kwadratu o boku 2r wokół środka kuli.
   * Odległość od terenu (nearestTerrainDistance), AGL i limit 120 m – z surowego NMT, bez wyrównania (bez zmian).
   * @param {object} o
   * @param {{x:number, z:number}} o.start – punkt startu (układ obszaru)
   * @param {number} [o.flatR] – promień płaskiego lądowiska (padFlatRadius())
   * @param {number} [o.blendM] – przejście (PAD_BLEND_M)
   * @param {number} o.surroundY – wysokość płaszczyzny za kwadratem (układ symulacji; surroundHeight())
   * @param {number} [o.thresholdM] – próg obiektu NMPT − NMT
   */
  function collisionWorld({ start, flatR = padFlatRadius(), blendM = PAD_BLEND_M, surroundY, thresholdM = OBSTACLE_THRESHOLD_M }) {
    if (!start || !isNum(start.x) || !isNum(start.z)) throw new Error('Świat kolizji: punkt startu musi mieć x i z (układ obszaru)');
    if (!isNum(surroundY)) throw new Error('Świat kolizji: brak wysokości płaszczyzny za kwadratem (surroundY)');
    const sx = start.x, sz = start.z;
    const startH = heightAt(sx, sz);
    if (startH === null) throw new Error(`Punkt startu (${sx}, ${sz}) leży poza danymi terenu`);
    const reach = flatR + blendM;
    const reach2 = reach * reach;
    // wysokość wierzchołka (k, l) siatki rozszerzonej po wyrównaniu pod lądowiskiem (AMSL)
    const vhc = (k, l) => {
      const s = vh(k, l);
      const dx = vx(k) - sx, dz = vz(l) - sz;
      if (dx * dx + dz * dz >= reach2) return s;
      return startH + padFlatten(s - startH, dx, dz, flatR, blendM);
    };
    const inside = (x, z) => x >= minX && x <= maxX && z >= minZ && z <= maxZ;

    return {
      kind: 'teren',
      start: { x: sx, z: sz, heightAmsl: startH },
      surroundY,
      ground(xs, zs, out) {
        const x = xs + sx, z = zs + sz;
        if (!inside(x, z)) {
          out.y = surroundY; out.nx = 0; out.ny = 1; out.nz = 0;
          return out;
        }
        const ce = cellX(x), cz = cellZ(z);
        const x0 = vx(ce), x1 = vx(ce + 1), z0 = vz(cz), z1 = vz(cz + 1);
        const wx = x1 - x0, wz = z1 - z0;
        const u = (x - x0) / wx, v = (z - z0) / wz;
        const hA = vhc(ce, cz), hD = vhc(ce + 1, cz + 1);
        let h, gx, gz;
        if (u >= v) {
          const hB = vhc(ce + 1, cz);
          h = hA + u * (hB - hA) + v * (hD - hB);
          gx = (hB - hA) / wx; gz = (hD - hB) / wz;
        } else {
          const hC = vhc(ce, cz + 1);
          h = hA + v * (hC - hA) + u * (hD - hC);
          gx = (hD - hC) / wx; gz = (hC - hA) / wz;
        }
        const len = Math.sqrt(gx * gx + 1 + gz * gz);
        out.y = h - startH;
        out.nx = gx === 0 ? 0 : -gx / len;
        out.ny = 1 / len;
        out.nz = gz === 0 ? 0 : -gz / len;
        return out;
      },
      nearest(cxs, cy, czs, r, out) {
        const px = cxs + sx, py = cy + startH, pz = czs + sz;
        const xa = Math.max(minX, px - r), xb = Math.min(maxX, px + r);
        const za = Math.max(minZ, pz - r), zb = Math.min(maxZ, pz + r);
        if (xa > xb || za > zb) return Infinity;
        let best = Infinity, bx = 0, by = 0, bz = 0;
        for (let cz = cellZ(za), c1 = cellZ(zb); cz <= c1; cz++) {
          for (let ce = cellX(xa), e1 = cellX(xb); ce <= e1; ce++) {
            const x0 = vx(ce), x1 = vx(ce + 1), z0 = vz(cz), z1 = vz(cz + 1);
            if (x1 <= x0 || z1 <= z0) continue;
            const hA = vhc(ce, cz), hB = vhc(ce + 1, cz), hC = vhc(ce, cz + 1), hD = vhc(ce + 1, cz + 1);
            let d2 = closestOnTriangle(px, py, pz, x0, hA, z0, x1, hB, z0, x1, hD, z1);
            if (d2 < best) { best = d2; bx = qx; by = qy; bz = qz; }
            d2 = closestOnTriangle(px, py, pz, x0, hA, z0, x0, hC, z1, x1, hD, z1);
            if (d2 < best) { best = d2; bx = qx; by = qy; bz = qz; }
          }
        }
        out.x = bx - sx; out.y = by - startH; out.z = bz - sz;
        return best;
      },
      objectHit(cxs, cy, czs, r, out) {
        if (ob === null) return false;
        const px = cxs + sx, py = cy + startH, pz = czs + sz;
        const i0 = Math.max(0, Math.floor((px - r - minX) / res)), i1 = Math.min(W - 1, Math.floor((px + r - minX) / res));
        const j0 = Math.max(0, Math.floor((pz - r - minZ) / res)), j1 = Math.min(H - 1, Math.floor((pz + r - minZ) / res));
        const r2 = r * r;
        for (let j = j0; j <= j1; j++) {
          const z0 = minZ + j * res;
          for (let i = i0; i <= i1; i++) {
            const o = ob[j * W + i];
            if (!(o > thresholdM)) continue;
            const g = h[j * W + i];
            const x0 = minX + i * res;
            if (sphereBox(px, py, pz, x0, g, z0, x0 + res, g + o, z0 + res, out) <= r2) {
              out.x -= sx; out.y -= startH; out.z -= sz;
              out.id = `komorka-${i}-${j}`;
              return true;
            }
          }
        }
        return false;
      },
    };
  }

  return {
    width: W,
    height: H,
    resolutionM: res,
    bounds: { minX, minZ, maxX, maxZ },
    hasObstacles: ob !== null,
    heightAt,
    aglAt,
    nearestTerrainDistance,
    nearestTerrainDistanceFull,
    highestObstacleWithin,
    collisionWorld,
  };
}

/**
 * Układ symulacji względem obszaru (decyzja 6): początek w punkcie startu, y = 0 na gruncie NMT w punkcie startu
 * (FlightModel home {0, 0, 0}); x_obszaru = x_sym + start.x, z_obszaru = z_sym + start.z, bez obrotu;
 * AMSL = NMT(start) + y_sym.
 * @param {object} terrain – wynik createTerrain
 * @param {{pos:{x:number,z:number}}} takeoffPoint – wpis z takeoffPoints opisu obszaru
 */
export function createSimFrame(terrain, takeoffPoint) {
  const pos = takeoffPoint && takeoffPoint.pos;
  if (!pos || !isNum(pos.x) || !isNum(pos.z)) throw new Error('Punkt startu musi mieć pos.x i pos.z (liczby, układ obszaru)');
  const startH = terrain.heightAt(pos.x, pos.z);
  if (startH === null) throw new Error(`Punkt startu (${pos.x}, ${pos.z}) leży poza danymi terenu`);
  const start = { x: pos.x, z: pos.z, heightAmsl: startH };
  const toArea = (p) => ({ x: p.x + start.x, y: p.y + startH, z: p.z + start.z });
  const toSim = (p) => ({ x: p.x - start.x, y: p.y - startH, z: p.z - start.z });
  return {
    start,
    toArea,
    toSim,
    /** Odległość od terenu dla pozycji drona w układzie symulacji; punkt wyniku – w układzie obszaru. */
    nearestTerrainDistance: (p) => {
      const a = toArea(p);
      return terrain.nearestTerrainDistance(a.x, a.y, a.z);
    },
    aglAt: (p) => {
      const a = toArea(p);
      return terrain.aglAt(a.x, a.y, a.z);
    },
  };
}

/**
 * Świat kolizji obszaru z danych (układ symulacji) – teren z wyrównaniem pod lądowiskiem jak w obrazie (4,83 m +
 * przejście 6 m – ILUSTRACYJNE), płaszczyzna za kwadratem na wysokości z obrazu (surroundHeight z krokiem siatki obrazu
 * MESH_STEP_M), obiekty z NMPT − NMT > OBSTACLE_THRESHOLD_M. Ten sam wynik w przeglądarce i w Node (odtworzenie – 4B).
 * @param {object} terrain – wynik createTerrain z warstwą NMPT − NMT
 * @param {{pos:{x:number,z:number}}} takeoffPoint – wpis z takeoffPoints opisu obszaru
 */
export function createAreaCollisionWorld(terrain, takeoffPoint) {
  const pos = takeoffPoint && takeoffPoint.pos;
  if (!pos || !isNum(pos.x) || !isNum(pos.z)) throw new Error('Punkt startu musi mieć pos.x i pos.z (liczby, układ obszaru)');
  const startH = terrain.heightAt(pos.x, pos.z);
  if (startH === null) throw new Error(`Punkt startu (${pos.x}, ${pos.z}) leży poza danymi terenu`);
  const r = Math.floor(MESH_STEP_M / terrain.resolutionM + 0.5);
  const flatR = padFlatRadius(PAD_RADIUS_M, MESH_STEP_M);
  const surroundY = surroundHeight(terrain, pos, startH, terrain.width / r, terrain.height / r, flatR, PAD_BLEND_M);
  return terrain.collisionWorld({ start: pos, flatR, blendM: PAD_BLEND_M, surroundY, thresholdM: OBSTACLE_THRESHOLD_M });
}
