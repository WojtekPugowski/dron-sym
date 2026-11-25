// Moduł terenu (P5 etap 2A; decyzje z 25.11.2026 – docs/wiedza/decyzje.md, sekcja „25.11.2026 – P5 etap 2 (decyzje)”).
// Logika bez DOM i bez pobierania plików: siatka NMT (i opcjonalnie NMPT − NMT) z ArrayBuffer, wysokość terenu,
// AGL, odległość geometryczna do najbliższego punktu terenu (NMT), najwyższa przeszkoda w promieniu, przejście
// między układem symulacji a układem obszaru.
//
// Reguła ścisła (decyzja 7): tylko + − × ÷, Math.sqrt, Math.abs, Math.floor, Math.min, Math.max i stałe literalne
// (test w test/core.test.js) – wynik bitowo ten sam w Chrome i Node. Plik NIE należy do SIM_PATHS do P9 (decyzja 12a).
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
