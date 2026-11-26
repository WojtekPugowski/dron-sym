// Zapytania o teren w konsoli przeglądarki (`__sim.terrain`, P5 etap 3B) – narzędzie kontrolne do kroku P5-7:
// wszystko w UKŁADZIE SYMULACJI (createSimFrame: początek w punkcie startu, y = 0 na gruncie NMT w punkcie startu,
// x – wschód, z – południe). Bez DOM i bez three; nie zmienia modelu lotu (tylko odczyt). Odległość od terenu
// w interfejsie i w modelu – dopiero etap 4.
import { createTerrain, createSimFrame } from './terrain.js';

/**
 * @param {{ area: object, layers: {nmt: object, obstacles: object}, nmt: ArrayBuffer, obstacles: ArrayBuffer }} data
 *   – wynik loadAreaData
 * @param {() => {x:number,y:number,z:number}} getPos – bieżąca pozycja drona w układzie symulacji
 */
export function createTerrainConsole(data, getPos) {
  const terrain = createTerrain({ layer: data.layers.nmt, nmt: data.nmt, obstacles: data.obstacles, obstaclesLayer: data.layers.obstacles });
  const frame = createSimFrame(terrain, data.area.takeoffPoints[0]);
  const num = (v) => typeof v === 'number' && Number.isFinite(v);
  const point = (x, y, z, name) => {
    if (x === undefined && y === undefined && z === undefined) {
      const p = getPos();
      return { x: p.x, y: p.y, z: p.z };
    }
    if (!num(x) || !num(y) || !num(z)) throw new Error(`${name}(x, y, z): podaj trzy liczby (układ symulacji, metry) albo nic – wtedy bieżąca pozycja drona`);
    return { x, y, z };
  };
  return {
    /** Punkt startu: współrzędne w układzie obszaru i wysokość NMT (AMSL). */
    start: { ...frame.start },
    /** Wysokość terenu (NMT) nad punktem startu [m] w (x, z); bez argumentów – pod dronem; poza danymi – null. */
    heightAt(x, z) {
      const p = x === undefined && z === undefined ? getPos() : { x, z };
      if (!num(p.x) || !num(p.z)) throw new Error('heightAt(x, z): podaj dwie liczby (układ symulacji, metry) albo nic – wtedy pod dronem');
      const a = frame.toArea({ x: p.x, y: 0, z: p.z });
      const h = terrain.heightAt(a.x, a.z);
      return h === null ? null : h - frame.start.heightAmsl;
    },
    /** Wysokość nad terenem w pionie (AGL = y − NMT) w (x, y, z); bez argumentów – bieżąca pozycja drona; poza danymi – null. */
    aglAt(x, y, z) {
      return frame.aglAt(point(x, y, z, 'aglAt'));
    },
    /**
     * Odległość od najbliższego punktu terenu (NMT, bez przeszkód) z (x, y, z); bez argumentów – bieżąca pozycja drona.
     * Wynik jak terrain.nearestTerrainDistance, z `punkt` (najbliższy punkt terenu) w układzie symulacji.
     */
    nearestTerrainDistance(x, y, z) {
      const r = frame.nearestTerrainDistance(point(x, y, z, 'nearestTerrainDistance'));
      return { ...r, punkt: r.punkt ? frame.toSim(r.punkt) : null };
    },
    /** Najwyższa przeszkoda (NMPT − NMT) w promieniu R [m] od (x, z) w układzie symulacji; bez x, z – pod dronem. */
    highestObstacleWithin(R, x, z) {
      const p = x === undefined && z === undefined ? getPos() : { x, z };
      const a = frame.toArea({ x: p.x, y: 0, z: p.z });
      const r = terrain.highestObstacleWithin(a.x, a.z, R);
      if (r === null) return null;
      const s = frame.toSim({ x: r.x, y: 0, z: r.z });
      return { ...r, x: s.x, z: s.z, wierzchY: r.wierzchAmsl - frame.start.heightAmsl };
    },
  };
}
