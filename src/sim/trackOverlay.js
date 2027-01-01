// Nakładka prowadząca (P17 etap 6) na placu: linia przebiegu, strzałki, punkt początkowy i miejsca zatrzymań – płaskie
// kształty tuż nad ziemią obszaru szkoleniowego (y = 0). Tylko obraz (bez kolizji, poza SIM_PATHS); geometria z
// src/sim/hints.js. Barwy, szerokości i wysokości nad ziemią – ILUSTRACYJNE.
import * as THREE from 'three';

export const TRACK_LOOK = Object.freeze({
  line: 0xffe600, // żółty – dobrze widoczny na trawie
  edge: 0x141414, // ciemny obrys linii
  start: 0x35e8ff, // punkt początkowy
  stop: 0xff3df2, // wymagane zatrzymania
  widthM: 0.2,
  edgeM: 0.06,
  arrowM: 0.8,
  ringM: 0.16,
  y: 0.06, // nad siatką i lądowiskiem
});

/** @param {ReturnType<import('./hints.js').geometriaNakladki>} g */
export function buildTrackOverlay(g) {
  const L = TRACK_LOOK;
  const group = new THREE.Group();
  group.name = 'nakladka';
  const material = (color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
  const add = (name, positions, color, y) => {
    if (!positions.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const mesh = new THREE.Mesh(geo, material(color));
    mesh.name = name;
    mesh.position.y = y;
    group.add(mesh);
  };
  /** Pas o szerokości w wzdłuż łamanych (osobny prostokąt na każdy odcinek, z zakładką na złączach). */
  const ribbon = (lines, w) => {
    const out = [];
    for (const pts of lines) {
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i], b = pts[i + 1];
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        if (!len) continue;
        const ux = (b.x - a.x) / len, uz = (b.z - a.z) / len;
        const nx = (-uz * w) / 2, nz = (ux * w) / 2, ex = (ux * w) / 4, ez = (uz * w) / 4;
        const p = [a.x - ex, a.z - ez, b.x + ex, b.z + ez];
        out.push(
          p[0] + nx, 0, p[1] + nz, p[0] - nx, 0, p[1] - nz, p[2] + nx, 0, p[3] + nz,
          p[2] + nx, 0, p[3] + nz, p[0] - nx, 0, p[1] - nz, p[2] - nx, 0, p[3] - nz,
        );
      }
    }
    return out;
  };
  const circle = ({ x, z, r }) => Array.from({ length: 49 }, (_, i) => {
    const a = (i / 48) * 2 * Math.PI;
    return { x: x + r * Math.cos(a), z: z + r * Math.sin(a) };
  });
  const arrows = (w) => g.strzalki.flatMap(({ x, z, ux, uz }) => {
    const h = w / 2;
    return [
      x + ux * h, 0, z + uz * h,
      x - ux * h - uz * h, 0, z - uz * h + ux * h,
      x - ux * h + uz * h, 0, z - uz * h - ux * h,
    ];
  });

  add('obrys-linii', ribbon(g.linia, L.widthM + 2 * L.edgeM), L.edge, L.y);
  add('linia', ribbon(g.linia, L.widthM), L.line, L.y + 0.01);
  add('obrys-strzalek', arrows(L.arrowM + 4 * L.edgeM), L.edge, L.y + 0.015);
  add('strzalki', arrows(L.arrowM), L.line, L.y + 0.02);
  add('zatrzymania', ribbon(g.zatrzymania.map(circle), L.ringM), L.stop, L.y + 0.025);
  add('punkt-poczatkowy', ribbon([circle(g.start)], L.ringM), L.start, L.y + 0.03);
  return group;
}

export function disposeTrackOverlay(group) {
  group.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
}
