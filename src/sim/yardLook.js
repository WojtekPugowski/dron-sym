// Wygląd obszaru szkoleniowego (P12, część 2; decyzje z 31.12.2026): niebo z gradientem, trawa w plamach, drzewa w tle,
// lądowisko i napisy. TYLKO OBRAZ, poza SIM_PATHS – nic z tego nie wpływa na model ani kolizje. Tekstury rysowane na
// canvas z własnego generatora ze stałym ziarnem (za każdym razem te same). Wszystkie liczby – ILUSTRACYJNE; barwy
// według szkicu docs/szkice/ekran-lotu-4t.html.
import * as THREE from 'three';

export const YARD_LOOK = Object.freeze({
  sky: Object.freeze({ top: 0x6fa6cf, horizon: 0xd5e4e8, topElevationDeg: 35, radiusM: 500 }),
  grass: Object.freeze({
    mean: '#66804f',
    shades: Object.freeze(['#7d9468', '#748c60', '#6b8454', '#5b7646', '#4f6b3d']),
    groundM: 4000, // bok płaszczyzny trawy (tylko obraz; model ma płaską ziemię bez granic)
    patchM: 512, // środkowy kwadrat z plamami – tekstura nie jest powtarzana, dalej jednolity kolor
    texturePx: 2048,
    gain: 1.3, // rozjaśnienie pod oświetlenie sceny, żeby barwa na ekranie była bliska szkicu
    seed: 20261231,
  }),
  grid: Object.freeze({ extentM: 400, stepM: 10, color: 0xeef3e2, opacity: 0.16 }),
  trees: Object.freeze({
    radiusM: 300, // drzewa w stałej odległości od kamery – nie da się do nich dolecieć
    bandM: 32, // wysokość pasa tekstury
    minHeightM: 11,
    maxHeightM: 29,
    colors: Object.freeze(['#3f5c3a', '#4c6a41', '#466239', '#567348', '#385233']),
    shapes: Object.freeze(['rozlozyste', 'owalne', 'swierk', 'topola']),
    textureW: 8192,
    textureH: 256,
    seed: 41,
  }),
  pad: Object.freeze({ fill: '#d4631c', ring: '#f2f2ec', mark: '#ffffff' }),
  label: Object.freeze({
    text: '#ffffff',
    background: 'rgba(16, 20, 22, 0.68)',
    // tło i litery w płótnie 128 × 128; wysokość pola dobrana tak, żeby z kamery gimbala na ziemi K5 i K6 się nie nakładały
    box: Object.freeze({ x: 16, y: 34, w: 96, h: 60 }),
    fontPx: 56,
  }),
  direction: Object.freeze({ sizeM: 14, heightM: 40 }), // litery N/E/S/W nad linią drzew
  limitShownAboveM: 100, // płaszczyzna limitu widoczna dopiero powyżej tej wysokości nad startem
});

/** Powtarzalny generator 0…1 (mulberry32) – tylko do rysowania tekstur. */
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${a})`;

/** Trawa: łagodne, nieregularne plamy; brzeg tekstury w kolorze średnim (dalej rozciągany bez szwu). */
function drawGrass(g) {
  const L = YARD_LOOK.grass;
  const size = L.texturePx;
  const pxPerM = size / L.patchM;
  const rnd = seededRandom(L.seed);
  g.fillStyle = L.mean;
  g.fillRect(0, 0, size, size);
  // [liczba plam, promień od, do [m], kwadrat wokół środka [m], krycie]
  for (const [count, rMin, rMax, spreadM, alpha] of [
    [900, 8, 26, L.patchM, 0.5],
    [2600, 2, 7, L.patchM, 0.45],
    [5000, 0.4, 1.6, 140, 0.4],
  ]) {
    for (let i = 0; i < count; i++) {
      const r = (rMin + (rMax - rMin) * rnd()) * pxPerM;
      const x = size / 2 + (rnd() - 0.5) * spreadM * pxPerM;
      const y = size / 2 + (rnd() - 0.5) * spreadM * pxPerM;
      const color = L.shades[Math.floor(rnd() * L.shades.length)];
      const squash = 0.45 + 0.55 * rnd();
      const turn = rnd() * Math.PI;
      // plamy gasną przed brzegiem tekstury – brzeg ma dokładnie kolor średni
      const edge = Math.min(x, y, size - x, size - y) - r;
      if (edge <= 1) continue;
      const a = alpha * Math.min(1, edge / (size * 0.12));
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      g.scale(1, squash);
      const fill = g.createRadialGradient(0, 0, 0, 0, 0, r);
      fill.addColorStop(0, rgba(color, a));
      fill.addColorStop(0.6, rgba(color, a * 0.7));
      fill.addColorStop(1, rgba(color, 0));
      g.fillStyle = fill;
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }
}

/**
 * Sylwetki drzew dookoła horyzontu (bez szwu: drzewo przy brzegu rysowane także po drugiej stronie). Dół pasa to
 * ciągła linia zarośli, nad nią drzewa o różnych kształtach, wysokościach i szerokościach.
 */
function drawTrees(g) {
  const L = YARD_LOOK.trees;
  const W = L.textureW, H = L.textureH;
  const rnd = seededRandom(L.seed);
  const pxX = W / (2 * Math.PI * L.radiusM); // px na metr w poziomie
  const pxY = H / L.bandM;
  const pick = () => L.colors[Math.floor(rnd() * L.colors.length)];
  const ellipse = (x, y, rx, ry) => {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  };
  const shapes = {
    rozlozyste(x, h, w) {
      ellipse(x, H - h * 0.55, w * 0.42, h * 0.45);
      ellipse(x - w * 0.28, H - h * 0.4, w * 0.3, h * 0.3);
      ellipse(x + w * 0.3, H - h * 0.45, w * 0.28, h * 0.32);
      ellipse(x, H - h * 0.15, w * 0.45, h * 0.2);
    },
    owalne(x, h, w) {
      ellipse(x, H - h * 0.5, w * 0.4, h * 0.5);
      ellipse(x, H - h * 0.12, w * 0.3, h * 0.18);
    },
    swierk(x, h, w) {
      for (const [bottom, top, half] of [[0, 0.55, 0.42], [0.25, 0.78, 0.32], [0.5, 1, 0.22]]) {
        g.beginPath();
        g.moveTo(x - w * half, H - h * bottom);
        g.lineTo(x, H - h * top);
        g.lineTo(x + w * half, H - h * bottom);
        g.closePath();
        g.fill();
      }
    },
    topola(x, h, w) {
      ellipse(x, H - h * 0.5, w * 0.18, h * 0.5);
      ellipse(x, H - h * 0.14, w * 0.2, h * 0.2);
    },
  };
  const around = (x, paint) => {
    for (const dx of [-W, 0, W]) paint(x + dx);
  };
  // zarośla – ciągły pas przy ziemi
  for (let x = 0; x < W; x += 7 * pxX) {
    const h = (2.5 + 3 * rnd()) * pxY;
    const rx = (6 + 4 * rnd()) * pxX;
    g.fillStyle = pick();
    around(x, (px) => ellipse(px, H, rx, h));
  }
  for (let x = 0; x < W; x += (3 + 9 * rnd()) * pxX) {
    const shape = shapes[L.shapes[Math.floor(rnd() * L.shapes.length)]];
    const h = (L.minHeightM + (L.maxHeightM - L.minHeightM) * rnd() * rnd()) * pxY;
    const w = (7 + 9 * rnd()) * pxX;
    g.fillStyle = pick();
    around(x, (px) => shape(px, h, w));
  }
}

/** Obiekt tła przesuwa się razem z kamerą (przed każdym renderem – kamera główna i małe okno). */
function followCamera(mesh, { vertical, y = 0 }) {
  mesh.frustumCulled = false;
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    mesh.position.set(camera.position.x, vertical ? camera.position.y : y, camera.position.z);
    mesh.updateMatrixWorld();
  };
}

function buildSky() {
  const L = YARD_LOOK.sky;
  const geo = new THREE.SphereGeometry(L.radiusM, 32, 48);
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const top = new THREE.Color(L.top), horizon = new THREE.Color(L.horizon), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const elevation = (Math.asin(Math.max(-1, Math.min(1, pos.getY(i) / L.radiusM))) * 180) / Math.PI;
    const t = Math.max(0, Math.min(1, elevation / L.topElevationDeg));
    c.copy(horizon).lerp(top, t).toArray(colors, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const sky = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.BackSide, fog: false, depthTest: false, depthWrite: false,
  }));
  sky.name = 'niebo';
  sky.renderOrder = -20;
  followCamera(sky, { vertical: true });
  return sky;
}

/**
 * Pas drzew: rysowany po trawie i siatce, przed wszystkim innym, bez testu i zapisu głębokości – pachołki i dron są
 * zawsze przed drzewami. Stoi na ziemi i przesuwa się w poziomie z kamerą. Nie jest przeszkodą.
 */
function buildBackdrop(anisotropy) {
  const L = YARD_LOOK.trees;
  const map = canvasTexture(L.textureW, L.textureH, drawTrees);
  map.anisotropy = anisotropy;
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(L.radiusM, L.radiusM, L.bandM, 96, 1, true),
    new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, alphaTest: 0.5, fog: false, depthTest: false, depthWrite: false }),
  );
  mesh.name = 'drzewa-w-tle';
  mesh.renderOrder = -10;
  mesh.position.y = L.bandM / 2;
  followCamera(mesh, { vertical: false, y: L.bandM / 2 });
  return mesh;
}

function buildGround(anisotropy) {
  const L = YARD_LOOK.grass;
  const map = canvasTexture(L.texturePx, L.texturePx, drawGrass);
  map.anisotropy = anisotropy;
  map.repeat.setScalar(L.groundM / L.patchM); // poza środkowym kwadratem – brzeg tekstury (ClampToEdge), bez powtórzeń
  map.offset.setScalar((1 - L.groundM / L.patchM) / 2);
  const material = new THREE.MeshLambertMaterial({ map });
  material.color.setScalar(L.gain);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(L.groundM, L.groundM), material);
  ground.name = 'trawa';
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.renderOrder = -15;
  return ground;
}

/** Siatka co 10 m – jasna i delikatna; w przebiegu nieprzezroczystym, żeby drzewa w tle ją zakrywały. */
function buildGrid() {
  const L = YARD_LOOK.grid;
  const grid = new THREE.GridHelper(L.extentM, L.extentM / L.stepM, L.color, L.color);
  grid.name = 'siatka';
  grid.position.y = 0.02;
  grid.renderOrder = -14;
  Object.assign(grid.material, { opacity: L.opacity, blending: THREE.CustomBlending, depthWrite: false });
  return grid;
}

/** Niebo, trawa, siatka i drzewa w tle. */
export function buildYardGround(scene, anisotropy = 8) {
  scene.add(buildSky(), buildGround(anisotropy), buildGrid(), buildBackdrop(anisotropy));
}

/** Lądowisko H: pomarańczowe z białą obwódką i białym H (rozmiar bez zmian – ustawia scene.js). */
export function yardPadTexture(anisotropy = 8) {
  const L = YARD_LOOK.pad;
  const t = canvasTexture(256, 256, (g) => {
    for (const [color, r] of [[L.ring, 126], [L.fill, 108]]) {
      g.fillStyle = color;
      g.beginPath();
      g.arc(128, 128, r, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = L.mark;
    g.font = 'bold 150px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('H', 128, 136);
  });
  t.anisotropy = anisotropy;
  return t;
}

/** Napis (pachołek, kierunek świata): białe litery na ciemnym, półprzezroczystym tle. */
export function yardLabelSprite(text) {
  const L = YARD_LOOK.label;
  const map = canvasTexture(128, 128, (g) => {
    g.fillStyle = L.background;
    g.fillRect(L.box.x, L.box.y, L.box.w, L.box.h);
    g.fillStyle = L.text;
    g.font = `bold ${L.fontPx}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 64, L.box.y + L.box.h / 2 + 2);
  });
  return new THREE.Sprite(new THREE.SpriteMaterial({ map, depthWrite: false }));
}
