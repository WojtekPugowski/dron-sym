// Siatka obrazu terenu obszaru (P5 etap 3A; decyzje z 25.11.2026 – docs/wiedza/decyzje.md, „P5: kolizje z terenem
// i obiektami”, pkt 4). Bez DOM i bez three.js – testowalne w Node; scena (scene.js) składa z wyniku BufferGeometry.
//
// Obraz terenu to powierzchnia NMPT (NMT + [NMPT − NMT]): budynki i drzewa są bryłami od gruntu do wierzchołka
// (NMPT to powierzchnia widziana z góry co 1 m – bez pni i prześwitów pod koronami). Wysokości wierzchołków –
// heightAt powierzchni NMPT (moduł terenu: trójkąty na środkach komórek, decyzja 1b z 25.11.2026), więc obraz
// i późniejsze kolizje (etap 4) używają tej samej powierzchni.
//
// Siatka: krok 2 m – ILUSTRACYJNE (decyzja 4), wyrównana do bounds warstwy, wierzchołki także na granicach kwadratu
// (pełne pokrycie, bez pasa 0,5 m bez obrazu). Dla obszaru 1 (2500 × 2500 m): 1251 × 1251 = 1 565 001 wierzchołków.
// Przekątna komórek NW–SE – jak w module terenu.
//
// Układ wyniku = układ symulacji i sceny (decyzja 6): początek w punkcie startu, y = 0 na gruncie NMT w punkcie
// startu (wysokość startu z NMT, nie NMPT); x – wschód, z – południe, y – w górę; bez obrotu.
// UV: (0, 0) = południowo-zachodni narożnik obrazu, (1, 1) = północno-wschodni – wiersze obrazu od północy
// (zgodnie z teksturą z flipY = true w three.js: v = 1 − (z − minZ) / szerokość).

import { createTerrain } from './terrain.js';

/** Krok siatki obrazu [m] – ILUSTRACYJNE (decyzja 4 z 25.11.2026). */
export const MESH_STEP_M = 2;

/**
 * @param {object} o
 * @param {object} o.layer – opis warstwy NMT 1 m (width, height, resolutionM, bounds)
 * @param {ArrayBuffer} o.nmt – NMT, Float32 little-endian
 * @param {ArrayBuffer} o.obstacles – NMPT − NMT [m nad terenem], ta sama siatka
 * @param {{x:number, z:number}} o.start – punkt startu w układzie obszaru (takeoffPoints[].pos)
 * @param {number} [o.stepM] – krok siatki obrazu [m]
 * @returns {{
 *   positions: Float32Array, uvs: Float32Array, indices: Uint32Array,
 *   vertsX: number, vertsZ: number, stepX: number, stepZ: number,
 *   startHeightAmsl: number, start: {x:number, z:number},
 *   bounds: {minX:number, minZ:number, maxX:number, maxZ:number},
 *   surface: object, ground: object, edgeMeanY: number,
 * }}
 */
export function buildTerrainMesh({ layer, nmt, obstacles, start, stepM = MESH_STEP_M }) {
  if (!obstacles) throw new Error('Siatka obrazu z NMPT wymaga danych NMPT − NMT');
  if (!start || typeof start.x !== 'number' || typeof start.z !== 'number') throw new Error('Punkt startu musi mieć x i z (układ obszaru)');
  if (!(stepM > 0)) throw new Error(`Krok siatki obrazu musi być dodatni (otrzymano ${stepM})`);

  // NMT (grunt) – wysokość startu i odległość od terenu; NMPT = NMT + (NMPT − NMT) – powierzchnia obrazu.
  const ground = createTerrain({ layer, nmt });
  const a = new Float32Array(nmt);
  const o = new Float32Array(obstacles);
  if (o.length !== a.length) throw new Error(`NMPT − NMT ma inny rozmiar niż NMT (${o.length} i ${a.length} próbek)`);
  const sum = new Float32Array(a.length);
  for (let k = 0; k < a.length; k++) sum[k] = a[k] + o[k];
  const surface = createTerrain({ layer, nmt: sum.buffer });

  const startHeightAmsl = ground.heightAt(start.x, start.z);
  if (startHeightAmsl === null) throw new Error(`Punkt startu (${start.x}, ${start.z}) leży poza danymi terenu`);

  const { minX, minZ, maxX, maxZ } = layer.bounds;
  const cellsX = Math.max(1, Math.round((maxX - minX) / stepM));
  const cellsZ = Math.max(1, Math.round((maxZ - minZ) / stepM));
  const vertsX = cellsX + 1;
  const vertsZ = cellsZ + 1;
  const stepX = (maxX - minX) / cellsX;
  const stepZ = (maxZ - minZ) / cellsZ;

  const positions = new Float32Array(vertsX * vertsZ * 3);
  const uvs = new Float32Array(vertsX * vertsZ * 2);
  let edgeSum = 0;
  let edgeCount = 0;
  for (let j = 0; j < vertsZ; j++) {
    const z = j === vertsZ - 1 ? maxZ : minZ + j * stepZ;
    for (let i = 0; i < vertsX; i++) {
      const x = i === vertsX - 1 ? maxX : minX + i * stepX;
      const k = j * vertsX + i;
      const y = surface.heightAt(x, z) - startHeightAmsl;
      positions[k * 3] = x - start.x;
      positions[k * 3 + 1] = y;
      positions[k * 3 + 2] = z - start.z;
      uvs[k * 2] = (x - minX) / (maxX - minX);
      uvs[k * 2 + 1] = 1 - (z - minZ) / (maxZ - minZ);
      if (i === 0 || j === 0 || i === vertsX - 1 || j === vertsZ - 1) {
        edgeSum += y;
        edgeCount++;
      }
    }
  }

  // Trójkąty CCW patrząc z góry (normalna +y): (A, C, D) i (A, D, B) dla komórki A = (i, j), B = (i+1, j),
  // C = (i, j+1), D = (i+1, j+1); przekątna A–D (NW–SE).
  const indices = new Uint32Array(cellsX * cellsZ * 6);
  let n = 0;
  for (let j = 0; j < cellsZ; j++) {
    for (let i = 0; i < cellsX; i++) {
      const A = j * vertsX + i;
      const B = A + 1;
      const C = A + vertsX;
      const D = C + 1;
      indices[n++] = A; indices[n++] = C; indices[n++] = D;
      indices[n++] = A; indices[n++] = D; indices[n++] = B;
    }
  }

  return {
    positions,
    uvs,
    indices,
    vertsX,
    vertsZ,
    stepX,
    stepZ,
    startHeightAmsl,
    start: { x: start.x, z: start.z },
    bounds: { minX, minZ, maxX, maxZ },
    surface,
    ground,
    // średnia wysokość wierzchołków na krawędziach kwadratu (układ sceny) – poziom płaszczyzny za kwadratem
    edgeMeanY: edgeSum / edgeCount,
  };
}
