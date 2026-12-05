// Schemat trasy (widok z góry) z położeń pachołków (P17 etap 3, ćw. 9). Bez DOM, poza SIM_PATHS – tylko obraz.
// Układ rysunku: x – wschód (w prawo), z – południe (w dół), więc północ jest u góry. Położenia z conePositions
// (jedna funkcja dla kolizji, sceny i schematu). Rozmiary znaków i marginesy – tylko wygląd.
import { conePositions } from '../sim/terrain.js';

const MARGIN = 4;

/** Dane schematu: pachołki, punkt startu H i punkty trasy w kolejności z danych ćwiczenia. */
export function routeSchema(coneData, order) {
  const cones = conePositions(coneData).map((p) => ({ id: p.id, x: p.x, z: p.z }));
  const route = order.map((id) => {
    const c = cones.find((p) => p.id === id);
    if (!c) throw new Error(`Schemat trasy: brak pachołka ${id}`);
    return c;
  });
  return { cones, route, h: { id: 'H', x: 0, z: 0 } };
}

/** Tekst SVG schematu: linia trasy ze strzałkami kierunku w połowie odcinków, pachołki z podpisami i H. */
export function routeSvg({ cones, route, h }, title) {
  const all = [...cones, h];
  const xs = all.map((p) => p.x), zs = all.map((p) => p.z);
  const minX = Math.min(...xs) - MARGIN, minZ = Math.min(...zs) - MARGIN;
  const w = Math.max(...xs) + MARGIN - minX, hh = Math.max(...zs) + MARGIN - minZ;
  const n = (v) => Number(v.toFixed(2));
  const line = `<polyline class="route" points="${route.map((p) => `${n(p.x)},${n(p.z)}`).join(' ')}" />`;
  const arrows = route.slice(1).map((b, i) => {
    const a = route[i];
    const deg = (Math.atan2(b.z - a.z, b.x - a.x) * 180) / Math.PI;
    return `<path class="arrow" d="M0.8,0 L-0.8,0.7 L-0.8,-0.7 Z" transform="translate(${n((a.x + b.x) / 2)} ${n((a.z + b.z) / 2)}) rotate(${n(deg)})" />`;
  }).join('');
  const label = (p) => `<text x="${n(p.x + 0.8)}" y="${n(p.z - 0.8)}">${p.id}</text>`;
  const dots = cones.map((p) => `<circle class="cone" cx="${n(p.x)}" cy="${n(p.z)}" r="0.6" />${label(p)}`).join('');
  const home = `<rect class="home" x="${n(h.x - 0.6)}" y="${n(h.z - 0.6)}" width="1.2" height="1.2" />${label(h)}`;
  return `<svg viewBox="${n(minX)} ${n(minZ)} ${n(w)} ${n(hh)}" role="img" aria-label="${title}">${line}${arrows}${dots}${home}</svg>`;
}
