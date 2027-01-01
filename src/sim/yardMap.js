// Mapa placu (P12, część 1): widok z góry na pachołki K1–K6, obrys K1–K4, punkt startu H, położenie i kurs drona.
// Tor zadany tylko przy włączonych „Wskazówkach” (setTrack; P17 etap 6). Docelowo tylko dla instruktora (panel
// instruktora, P13); do tego czasu przełącznik „Mapa placu” w zakładce „Ustawienia”. Tylko obraz, poza SIM_PATHS.
import { conePositions } from './terrain.js';
import { mapTransform } from './screenLogic.js';

const MARGIN_M = 3; // margines wokół pachołków i H – ILUSTRACYJNE
const OUTLINE = ['K1', 'K2', 'K3', 'K4']; // obrys kwadratu

export class YardMap {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {object} coneData – OBJECT_FILES.szkoleniowy.data
   */
  constructor(canvas, coneData) {
    this.canvas = canvas;
    this.cones = conePositions(coneData);
    this.outline = OUTLINE.map((id) => this.cones.find((c) => c.id === id)).filter(Boolean);
    this.points = [...this.cones, { x: 0, z: 0 }]; // H = (0, 0)
    this.transform = null;
    this.key = ''; // ostatnio narysowany stan
    this.x = NaN;
    this.z = NaN;
    this.heading = NaN;
    this.track = null; // geometria z hints.js albo null
  }

  setTrack(track) {
    this.track = track;
    this.x = NaN; // wymuś rysowanie
  }

  /** Po zmianie rozmiaru okna mapy. */
  resize() {
    const d = Math.min(2, globalThis.devicePixelRatio || 1);
    const w = Math.round(this.canvas.clientWidth * d), h = Math.round(this.canvas.clientHeight * d);
    if (!w || !h) return; // mapa ukryta
    this.canvas.width = w;
    this.canvas.height = h;
    this.transform = mapTransform(this.points, w, h, MARGIN_M);
    this.x = NaN; // wymuś rysowanie
  }

  /** Rysuje, gdy położenie (co 0,1 m) albo kurs (co 1°) się zmieniły. */
  draw(x, z, heading) {
    if (!this.transform) this.resize();
    if (!this.transform) return;
    const qx = Math.round(x * 10), qz = Math.round(z * 10), qh = Math.round(heading);
    if (qx === this.x && qz === this.z && qh === this.heading) return;
    this.x = qx;
    this.z = qz;
    this.heading = qh;

    const g = this.canvas.getContext('2d');
    const { width: w, height: h } = this.canvas;
    const { X, Z } = this.transform;
    g.fillStyle = '#33462f';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffffff55';
    g.lineWidth = Math.max(1, h * 0.008);
    g.beginPath();
    for (let i = 0; i < this.outline.length; i++) g[i ? 'lineTo' : 'moveTo'](X(this.outline[i].x), Z(this.outline[i].z));
    g.closePath();
    g.stroke();
    if (this.track) this._drawTrack(g, h);
    g.fillStyle = '#ff7a26';
    for (const c of this.cones) {
      g.beginPath();
      g.arc(X(c.x), Z(c.z), h * 0.027, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#ffd84a';
    g.font = `700 ${Math.round(h * 0.12)}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('H', X(0), Z(0));

    // dron poza mapą – znacznik przy krawędzi (widać kierunek)
    const q = h * 0.06;
    g.save();
    g.translate(Math.min(w - q, Math.max(q, X(x))), Math.min(h - q, Math.max(q, Z(z))));
    g.rotate((heading * Math.PI) / 180);
    g.fillStyle = '#fff';
    g.strokeStyle = '#000';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, -q * 1.2);
    g.lineTo(q * 0.8, q);
    g.lineTo(0, q * 0.5);
    g.lineTo(-q * 0.8, q);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  }

  /** Linia przebiegu, strzałki kierunku, punkt początkowy i miejsca zatrzymań. */
  _drawTrack(g, h) {
    const { X, Z, k } = this.transform;
    const t = this.track;
    g.strokeStyle = '#ffe600';
    g.lineWidth = Math.max(1.5, h * 0.014);
    for (const pts of t.linia) {
      g.beginPath();
      for (let i = 0; i < pts.length; i++) g[i ? 'lineTo' : 'moveTo'](X(pts[i].x), Z(pts[i].z));
      g.stroke();
    }
    g.fillStyle = '#ffe600';
    const q = h * 0.035;
    for (const a of t.strzalki) {
      const x = X(a.x), y = Z(a.z);
      g.beginPath();
      g.moveTo(x + a.ux * q, y + a.uz * q);
      g.lineTo(x - (a.ux + a.uz) * q, y - (a.uz - a.ux) * q);
      g.lineTo(x - (a.ux - a.uz) * q, y - (a.uz + a.ux) * q);
      g.closePath();
      g.fill();
    }
    const ring = (p, color) => {
      g.strokeStyle = color;
      g.beginPath();
      g.arc(X(p.x), Z(p.z), Math.max(h * 0.045, p.r * k), 0, Math.PI * 2);
      g.stroke();
    };
    for (const z of t.zatrzymania) ring(z, '#ff3df2');
    ring(t.start, '#35e8ff');
  }
}
