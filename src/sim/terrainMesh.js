// Obraz terenu obszaru (P5 etap 3A-poprawka; decyzje z 26.11.2026 – docs/wiedza/decyzje.md, „26.11.2026 – P5 etap 3A:
// wynik podglądu i poprawki”, wariant b). Bez DOM i bez three.js – testowalne w Node; scena (scene.js) składa z wyniku
// BufferGeometry.
//
// TEREN: siatka krok 2 m (ILUSTRACYJNE) z powierzchni NMT (heightAt modułu terenu), wyrównana do bounds, wierzchołki
// także na granicach kwadratu (pełne pokrycie). Przekątna komórek NW–SE – jak w module terenu. W promieniu lądowiska
// powierzchnia jest wyrównana do wysokości startu (decyzja 2a): wierzchołki w odległości ≤ PAD_FLAT_RADIUS_M od punktu
// startu mają wysokość startu (y = 0 w układzie sceny), dalej płynne przejście (smoothstep) na długości
// PAD_BLEND_M do NMT. PAD_FLAT_RADIUS_M = promień lądowiska + przekątna komórki (2·√2 m), więc każdy trójkąt siatki
// dotykający lądowiska ma wszystkie wierzchołki na wysokości startu – lądowisko leży na płaskim fragmencie.
//
// PRZESZKODY (wariant b): słupy z pionowymi ścianami. Komórka siatki 2 m ma wysokość = maksimum (NMPT − NMT) z komórek
// 1 m, które pokrywa (4 próbki); słup powstaje tylko powyżej progu OBSTACLE_THRESHOLD_M (2 m, ILUSTRACYJNE).
//   wierzch słupa = max(najwyższy NMT w komórce, najwyższy wierzchołek terenu komórki) + wysokość słupa
//   → bryła w obrazie nigdy nie jest niższa niż NMPT w rastrze 1 m (kolizje etapu 4 liczone z rastra 1 m) – błąd po
//   stronie bezpiecznej. Jedna złączona geometria: wierzchy słupów + tylko odsłonięte ściany:
//   – sąsiad bez słupa (także poza obszarem): ściana od terenu (wzdłuż krawędzi komórki, wysokości wierzchołków
//     terenu – podstawa leży dokładnie na siatce terenu, bez szczelin) do wierzchu słupa;
//   – sąsiad ze słupem niższym: ściana od wierzchu sąsiada do wierzchu słupa; sąsiad równy lub wyższy – bez ściany
//     (brak ścian wewnętrznych).
// Wierzch słupa dostaje teksturę z położenia (UV jak teren), ściany – to samo UV krawędzi i ciemniejszy odcień
// (kolor wierzchołka, WALL_SHADE – ILUSTRACYJNE).
//
// Układ wyniku = układ symulacji i sceny (decyzja 6 z 25.11.2026): początek w punkcie startu, y = 0 na gruncie NMT
// w punkcie startu (wysokość startu z NMT, nie NMPT); x – wschód, z – południe, y – w górę; bez obrotu.
// UV: (0, 0) = południowo-zachodni narożnik obrazu, (1, 1) = północno-wschodni – wiersze obrazu od północy
// (v = 1 − (z − minZ) / szerokość, tekstura z flipY = true w three.js).

import { createTerrain } from './terrain.js';

/** Krok siatki obrazu [m] – ILUSTRACYJNE (decyzja 4 z 25.11.2026). */
export const MESH_STEP_M = 2;
/** Promień lądowiska [m] – jak w scene.js (CircleGeometry(2)). */
export const PAD_RADIUS_M = 2;
/** Próg wysokości słupa NMPT − NMT [m] – ILUSTRACYJNE (decyzja Wojtka z 26.11.2026). */
export const OBSTACLE_THRESHOLD_M = 2;
/** Długość przejścia od płaskiego lądowiska do NMT [m] – ILUSTRACYJNE. */
export const PAD_BLEND_M = 6;
/** Jasność ścian słupów względem wierzchu (0–1) – ILUSTRACYJNE. */
export const WALL_SHADE = 0.6;

const smooth = (t) => t * t * (3 - 2 * t);

/**
 * @param {object} o
 * @param {object} o.layer – opis warstwy NMT 1 m (width, height, resolutionM, bounds)
 * @param {ArrayBuffer} o.nmt – NMT, Float32 little-endian
 * @param {ArrayBuffer} o.obstacles – NMPT − NMT [m nad terenem], ta sama siatka
 * @param {{x:number, z:number}} o.start – punkt startu w układzie obszaru (takeoffPoints[].pos)
 * @param {number} [o.stepM] – krok siatki obrazu [m] (wielokrotność kroku warstwy; szerokość warstwy – wielokrotność kroku)
 * @param {number} [o.thresholdM] – próg wysokości słupa [m]
 * @param {number} [o.padRadiusM] – promień lądowiska [m]
 */
export function buildTerrainMesh({ layer, nmt, obstacles, start, stepM = MESH_STEP_M, thresholdM = OBSTACLE_THRESHOLD_M, padRadiusM = PAD_RADIUS_M }) {
  if (!obstacles) throw new Error('Obraz przeszkód wymaga danych NMPT − NMT');
  if (!start || typeof start.x !== 'number' || typeof start.z !== 'number') throw new Error('Punkt startu musi mieć x i z (układ obszaru)');
  if (!(stepM > 0)) throw new Error(`Krok siatki obrazu musi być dodatni (otrzymano ${stepM})`);
  const res = layer.resolutionM;
  const r = Math.round(stepM / res);
  if (r < 1 || Math.abs(r * res - stepM) > 1e-9) throw new Error(`Krok siatki obrazu (${stepM} m) musi być wielokrotnością kroku warstwy (${res} m)`);
  const { minX, minZ, maxX, maxZ } = layer.bounds;
  const W = layer.width, H = layer.height;
  if (W % r !== 0 || H % r !== 0) throw new Error(`Rozmiar warstwy (${W} × ${H}) musi być wielokrotnością ${r} komórek – krok siatki obrazu ${stepM} m`);

  const ground = createTerrain({ layer, nmt });
  const a = new Float32Array(nmt);
  const o = new Float32Array(obstacles);
  if (o.length !== a.length) throw new Error(`NMPT − NMT ma inny rozmiar niż NMT (${o.length} i ${a.length} próbek)`);

  const startHeightAmsl = ground.heightAt(start.x, start.z);
  if (startHeightAmsl === null) throw new Error(`Punkt startu (${start.x}, ${start.z}) leży poza danymi terenu`);

  const cellsX = W / r, cellsZ = H / r;
  const vertsX = cellsX + 1, vertsZ = cellsZ + 1;
  const stepX = (maxX - minX) / cellsX, stepZ = (maxZ - minZ) / cellsZ;
  const flatR = padRadiusM + stepM * Math.SQRT2;
  const uOf = (x) => (x - minX) / (maxX - minX);
  const vOf = (z) => 1 - (z - minZ) / (maxZ - minZ);

  // ---- teren ----
  const vy = new Float32Array(vertsX * vertsZ); // wysokości wierzchołków (układ sceny)
  const positions = new Float32Array(vertsX * vertsZ * 3);
  const uvs = new Float32Array(vertsX * vertsZ * 2);
  let edgeSum = 0, edgeCount = 0;
  for (let j = 0; j < vertsZ; j++) {
    const z = j === vertsZ - 1 ? maxZ : minZ + j * stepZ;
    for (let i = 0; i < vertsX; i++) {
      const x = i === vertsX - 1 ? maxX : minX + i * stepX;
      const k = j * vertsX + i;
      let y = ground.heightAt(x, z) - startHeightAmsl;
      const d = Math.hypot(x - start.x, z - start.z);
      if (d <= flatR) y = 0;
      else if (d < flatR + PAD_BLEND_M) y *= smooth((d - flatR) / PAD_BLEND_M);
      vy[k] = y;
      positions[k * 3] = x - start.x;
      positions[k * 3 + 1] = y;
      positions[k * 3 + 2] = z - start.z;
      uvs[k * 2] = uOf(x);
      uvs[k * 2 + 1] = vOf(z);
      if (i === 0 || j === 0 || i === vertsX - 1 || j === vertsZ - 1) { edgeSum += y; edgeCount++; }
    }
  }
  // trójkąty CCW patrząc z góry (normalna +y): (A, C, D) i (A, D, B), przekątna A–D (NW–SE)
  const indices = new Uint32Array(cellsX * cellsZ * 6);
  let n = 0;
  for (let j = 0; j < cellsZ; j++) {
    for (let i = 0; i < cellsX; i++) {
      const A = j * vertsX + i, B = A + 1, C = A + vertsX, D = C + 1;
      indices[n++] = A; indices[n++] = C; indices[n++] = D;
      indices[n++] = A; indices[n++] = D; indices[n++] = B;
    }
  }

  // ---- słupy: wierzch każdej komórki z przeszkodą ----
  const top = new Float32Array(cellsX * cellsZ).fill(NaN); // wierzch słupa (układ sceny) lub NaN
  let pillars = 0;
  for (let cj = 0; cj < cellsZ; cj++) {
    for (let ci = 0; ci < cellsX; ci++) {
      let hMax = 0, gMax = -Infinity;
      for (let jj = 0; jj < r; jj++) {
        const row = (cj * r + jj) * W + ci * r;
        for (let ii = 0; ii < r; ii++) {
          if (o[row + ii] > hMax) hMax = o[row + ii];
          if (a[row + ii] > gMax) gMax = a[row + ii];
        }
      }
      if (!(hMax > thresholdM)) continue;
      const k0 = cj * vertsX + ci;
      const cornerMax = Math.max(Math.max(vy[k0], vy[k0 + 1]), Math.max(vy[k0 + vertsX], vy[k0 + vertsX + 1]));
      top[cj * cellsX + ci] = Math.max(gMax - startHeightAmsl, cornerMax) + hMax;
      pillars++;
    }
  }

  // Ściana boku s (0 = północ, 1 = południe, 2 = wschód, 3 = zachód) słupa (ci, cj): zwraca dół ściany po „lewej” i „prawej”
  // stronie patrząc z zewnątrz albo null, gdy ściana jest zakryta. Wierzchołki krawędzi: lewy L, prawy R.
  const SIDE = [
    { dc: 0, dr: -1, nx: 0, nz: -1, L: [1, 0], R: [0, 0] }, // północ: lewy = NE, prawy = NW
    { dc: 0, dr: 1, nx: 0, nz: 1, L: [0, 1], R: [1, 1] }, // południe: lewy = SW, prawy = SE
    { dc: 1, dr: 0, nx: 1, nz: 0, L: [1, 1], R: [1, 0] }, // wschód: lewy = SE, prawy = NE
    { dc: -1, dr: 0, nx: -1, nz: 0, L: [0, 0], R: [0, 1] }, // zachód: lewy = NW, prawy = SW
  ];
  const wallBottoms = (ci, cj, s, out) => {
    const sd = SIDE[s];
    const t = top[cj * cellsX + ci];
    const ni = ci + sd.dc, nj = cj + sd.dr;
    const nTop = ni >= 0 && nj >= 0 && ni < cellsX && nj < cellsZ ? top[nj * cellsX + ni] : NaN;
    if (nTop === nTop) { // sąsiad ze słupem
      if (!(t > nTop + 1e-4)) return false;
      out[0] = nTop; out[1] = nTop;
      return true;
    }
    out[0] = vy[(cj + sd.L[1]) * vertsX + ci + sd.L[0]];
    out[1] = vy[(cj + sd.R[1]) * vertsX + ci + sd.R[0]];
    return true;
  };

  const bt = [0, 0];
  let walls = 0;
  for (let cj = 0; cj < cellsZ; cj++) {
    for (let ci = 0; ci < cellsX; ci++) {
      if (top[cj * cellsX + ci] !== top[cj * cellsX + ci]) continue;
      for (let s = 0; s < 4; s++) if (wallBottoms(ci, cj, s, bt)) walls++;
    }
  }
  const nv = pillars * 4 + walls * 4;
  const opos = new Float32Array(nv * 3), ouv = new Float32Array(nv * 2), onor = new Float32Array(nv * 3);
  const ocol = new Uint8Array(nv * 3);
  const oidx = new Uint32Array(pillars * 6 + walls * 6);
  const shade = Math.round(WALL_SHADE * 255);
  let vc = 0, ic = 0;
  const vert = (x, y, z, nx, ny, nz, c) => {
    opos[vc * 3] = x - start.x; opos[vc * 3 + 1] = y; opos[vc * 3 + 2] = z - start.z;
    ouv[vc * 2] = uOf(x); ouv[vc * 2 + 1] = vOf(z);
    onor[vc * 3] = nx; onor[vc * 3 + 1] = ny; onor[vc * 3 + 2] = nz;
    ocol[vc * 3] = ocol[vc * 3 + 1] = ocol[vc * 3 + 2] = c;
    return vc++;
  };
  const xAt = (ci) => (ci === cellsX ? maxX : minX + ci * stepX);
  const zAt = (cj) => (cj === cellsZ ? maxZ : minZ + cj * stepZ);
  for (let cj = 0; cj < cellsZ; cj++) {
    for (let ci = 0; ci < cellsX; ci++) {
      const t = top[cj * cellsX + ci];
      if (t !== t) continue;
      const x0 = xAt(ci), x1 = xAt(ci + 1), z0 = zAt(cj), z1 = zAt(cj + 1);
      // wierzch: (NW, SW, SE) i (NW, SE, NE) – CCW z góry
      const nw = vert(x0, t, z0, 0, 1, 0, 255), sw = vert(x0, t, z1, 0, 1, 0, 255);
      const se = vert(x1, t, z1, 0, 1, 0, 255), ne = vert(x1, t, z0, 0, 1, 0, 255);
      oidx[ic++] = nw; oidx[ic++] = sw; oidx[ic++] = se;
      oidx[ic++] = nw; oidx[ic++] = se; oidx[ic++] = ne;
      for (let s = 0; s < 4; s++) {
        if (!wallBottoms(ci, cj, s, bt)) continue;
        const sd = SIDE[s];
        const lx = sd.L[0] ? x1 : x0, lz = sd.L[1] ? z1 : z0;
        const rx = sd.R[0] ? x1 : x0, rz = sd.R[1] ? z1 : z0;
        // CCW patrząc z zewnątrz: dół-lewo, dół-prawo, góra-prawo, góra-lewo
        const bl = vert(lx, bt[0], lz, sd.nx, 0, sd.nz, shade), br = vert(rx, bt[1], rz, sd.nx, 0, sd.nz, shade);
        const tr = vert(rx, t, rz, sd.nx, 0, sd.nz, shade), tl = vert(lx, t, lz, sd.nx, 0, sd.nz, shade);
        oidx[ic++] = bl; oidx[ic++] = br; oidx[ic++] = tr;
        oidx[ic++] = bl; oidx[ic++] = tr; oidx[ic++] = tl;
      }
    }
  }

  // ---- zapytania o powierzchnię obrazu (układ sceny) – kamery nigdy poniżej terenu i przeszkód ----
  const inside = (xs, zs) => xs >= minX - start.x && xs <= maxX - start.x && zs >= minZ - start.z && zs <= maxZ - start.z;
  const edgeMeanY = edgeSum / edgeCount;
  /** Wysokość siatki terenu (z wyrównaniem lądowiska) w układzie sceny; poza obszarem – null. */
  function terrainAt(xs, zs) {
    if (!inside(xs, zs)) return null;
    const fx = (xs + start.x - minX) / stepX, fz = (zs + start.z - minZ) / stepZ;
    const ci = Math.min(cellsX - 1, Math.max(0, Math.floor(fx))), cj = Math.min(cellsZ - 1, Math.max(0, Math.floor(fz)));
    const u = fx - ci, v = fz - cj;
    const k = cj * vertsX + ci;
    const yNW = vy[k], yNE = vy[k + 1], ySW = vy[k + vertsX], ySE = vy[k + vertsX + 1];
    return u >= v ? yNW + u * (yNE - yNW) + v * (ySE - yNE) : yNW + v * (ySW - yNW) + u * (ySE - ySW);
  }
  /** Wysokość widocznej powierzchni (teren albo wierzch słupa); poza obszarem – płaszczyzna za kwadratem. */
  function surfaceAt(xs, zs) {
    const g = terrainAt(xs, zs);
    if (g === null) return edgeMeanY;
    const ci = Math.min(cellsX - 1, Math.max(0, Math.floor((xs + start.x - minX) / stepX)));
    const cj = Math.min(cellsZ - 1, Math.max(0, Math.floor((zs + start.z - minZ) / stepZ)));
    const t = top[cj * cellsX + ci];
    return t === t && t > g ? t : g;
  }
  /** Najwyższa powierzchnia w punkcie i w czterech punktach oddalonych o `marginM` (kamera przy ścianie słupa). */
  function surfaceMaxAround(xs, zs, marginM = 1) {
    return Math.max(
      Math.max(surfaceAt(xs, zs), surfaceAt(xs + marginM, zs)),
      Math.max(Math.max(surfaceAt(xs - marginM, zs), surfaceAt(xs, zs + marginM)), surfaceAt(xs, zs - marginM)),
    );
  }

  return {
    terrain: { positions, uvs, indices, vertsX, vertsZ, stepX, stepZ },
    obstacles: { positions: opos, uvs: ouv, normals: onor, colors: ocol, indices: oidx, pillars, walls, cellsX, cellsZ, top },
    startHeightAmsl,
    start: { x: start.x, z: start.z },
    bounds: { minX, minZ, maxX, maxZ },
    ground,
    edgeMeanY, // średnia wysokość wierzchołków terenu na krawędziach kwadratu (układ sceny) – płaszczyzna za kwadratem
    padFlatRadiusM: flatR,
    terrainAt,
    surfaceAt,
    surfaceMaxAround,
  };
}
