// Scena three.js: teren 1×1 km z siatką co 10 m, przeszkody, punkt startu H,
// płaszczyzna 120 m nad startem, prosty model drona (przód w kolorze).
// Przeszkody sceny bez danych rastrowych – z pliku obiektów danego obszaru (OBJECT_FILES, przekazuje app.js):
// obszar testowy i szkoleniowy (pachołki – P17 etap 2).
// Układ: x = wschód, y = góra, z = południe (północ = −z). Jednostki: metry.
import * as THREE from 'three';
import { buildTerrainMesh } from './terrainMesh.js';
import { trainingAreaObjects } from './terrain.js';
import { SPIN } from './motorSpin.js';
import { YARD_LOOK, buildYardGround, yardPadTexture, yardLabelSprite } from './yardLook.js';
import { buildTrackOverlay, disposeTrackOverlay } from './trackOverlay.js';

export const TERRAIN_SIZE = 1000;
export const ALT_LIMIT = 120;

/**
 * Parametry sceny obszaru z danych (obszar 1) – wszystkie ILUSTRACYJNE (decyzja z 25.11.2026, „P5: kolizje z terenem
 * i obiektami”): mgła 800–2500 m, zasięg kamery 4000 m, cienie ±250 m wokół drona; za kwadratem płaska płaszczyzna
 * w neutralnym kolorze ziemi na średniej wysokości krawędzi, przykryta mgłą; kamera co najmniej 0,5 m nad powierzchnią
 * (teren, przeszkody; przeszkody w promieniu 1 m) – decyzja z 26.11.2026.
 */
export const AREA_VIEW = { fogNear: 800, fogFar: 2500, cameraFar: 4000, shadowHalfM: 250, surroundSize: 20000, surroundColor: 0x8a7f6a, cameraClearanceM: 0.5, cameraMarginM: 1 };

const COLORS = {
  sky: 0xbfd4e6,
  ground: 0x6f8f5a,
  grid: 0x3d5232,
  gridMajor: 0x2a3a22,
  pole: 0x8a8f96,
  building: 0xb9b2a6,
  roof: 0x6e6a64,
  trunk: 0x6b4a2f,
  crown: 0x3f6b35,
  pad: 0xf2f2f2,
  padMark: 0xd23b2b,
  limit: 0xff4d4d,
  body: 0x2b2f36,
  arm: 0x3a3f47,
  front: 0xff7a1a, // przód drona
  rear: 0x9aa3ad,
  cone: 0xf26a1b, // pachołek – pomarańczowy (ILUSTRACYJNE)
  coneStripe: 0xeef0ee, // pasy odblaskowe – białe (ILUSTRACYJNE)
};

/**
 * Wygląd pachołka, którego nie ma w pliku danych (wysokość, podstawa i promień góry są w szkoleniowy-pacholki.json) –
 * wszystko ILUSTRACYJNE, tylko obraz. Pasy: [od, do] jako ułamek wysokości stożka nad podstawą.
 */
export const CONE_LOOK = Object.freeze({
  baseThicknessM: 0.04, // grubość kwadratowej podstawy – ILUSTRACYJNE
  bottomRadiusM: 0.11, // promień stożka przy podstawie – ILUSTRACYJNE
  stripes: Object.freeze([Object.freeze([0.38, 0.52]), Object.freeze([0.64, 0.76])]), // położenie pasów – ILUSTRACYJNE
  segments: 20,
});

/** Podpisy pachołków K1–K6 (decyzje Wojtka z 05.12.2026) – wartości ILUSTRACYJNE, tylko obraz. */
export const CONE_LABEL_LOOK = Object.freeze({
  sizeM: 0.8, // bok kwadratowego napisu (litery to ok. połowa boku) – ILUSTRACYJNE
  gapM: 0.2, // odstęp od wierzchołka pachołka do dolnej krawędzi napisu – ILUSTRACYJNE
  opacity: 1, // krycie napisu: litery białe w pełni, półprzezroczyste jest tło (YARD_LOOK.label) – ILUSTRACYJNE
  // podniesienie napisu przy dronie blisko ziemi: z kamery „Pilot” K6 w całości nad K5 (decyzja z 05.12.2026)
  lift: Object.freeze({
    id: 'K6',
    heightM: 0.35, // dodatkowa wysokość napisu – ILUSTRACYJNE
    aglM: 1.0, // powyżej tej wysokości drona nad ziemią napis wraca na dół – ILUSTRACYJNE
    marginM: 0.1, // ponowne podniesienie poniżej aglM − marginM (bez skakania przy zawisie) – ILUSTRACYJNE
    durationS: 1.5, // czas płynnego przejścia dół ↔ góra (smoothstep) – ILUSTRACYJNE
  }),
});

function padTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f2f2f2';
  g.beginPath();
  g.arc(128, 128, 126, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#d23b2b';
  g.lineWidth = 14;
  g.beginPath();
  g.arc(128, 128, 110, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#d23b2b';
  g.font = 'bold 150px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('H', 128, 136);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function labelSprite(text, color = '#1c1f24') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.font = 'bold 96px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 64, 70);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
  s.scale.set(8, 8, 1);
  return s;
}

function buildTerrain(scene) {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE),
    new THREE.MeshLambertMaterial({ color: COLORS.ground }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const grid = new THREE.GridHelper(TERRAIN_SIZE, TERRAIN_SIZE / 10, COLORS.grid, COLORS.grid); // co 10 m
  grid.position.y = 0.02;
  grid.material.transparent = true;
  grid.material.opacity = 0.35;
  scene.add(grid);

  const major = new THREE.GridHelper(TERRAIN_SIZE, TERRAIN_SIZE / 100, COLORS.gridMajor, COLORS.gridMajor); // co 100 m
  major.position.y = 0.03;
  major.material.transparent = true;
  major.material.opacity = 0.6;
  scene.add(major);

  // kierunki świata na skraju terenu
  const h = TERRAIN_SIZE / 2 - 10;
  for (const [t, x, z] of [['N', 0, -h], ['S', 0, h], ['E', h, 0], ['W', -h, 0]]) {
    const s = labelSprite(t);
    s.position.set(x, 6, z);
    scene.add(s);
  }
}

/**
 * Pachołek (plan P17 §d.2): kwadratowa podstawa i stożek ścięty z dwoma jasnoszarymi pasami, bez tekstur. Grupa
 * w układzie lokalnym: y = 0 to spód podstawy. Całość mieści się w bryle kolizji (podstawa × wysokość).
 * @param {object} k – kształt `pacholek` z pliku obiektów
 * @returns {(name: string) => THREE.Group} – kolejne pachołki ze wspólnymi geometriami i materiałami
 */
function coneFactory(k) {
  const L = CONE_LOOK;
  const base = Math.min(L.baseThicknessM, k.wysokosc);
  const h = k.wysokosc - base;
  const rTop = k.promienGora;
  const rBottom = Math.max(rTop, Math.min(L.bottomRadiusM, k.podstawa.x / 2, k.podstawa.z / 2));
  const radiusAt = (f) => rBottom + (rTop - rBottom) * f;
  const orange = new THREE.MeshLambertMaterial({ color: COLORS.cone });
  const stripe = new THREE.MeshLambertMaterial({ color: COLORS.coneStripe });
  const parts = [[new THREE.BoxGeometry(k.podstawa.x, base, k.podstawa.z), orange, base / 2]];
  const cuts = [0, ...L.stripes.flat(), 1];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i], b = cuts[i + 1];
    const geo = new THREE.CylinderGeometry(radiusAt(b), radiusAt(a), (b - a) * h, L.segments);
    parts.push([geo, i % 2 === 1 ? stripe : orange, base + ((a + b) / 2) * h]);
  }
  return (name) => {
    const g = new THREE.Group();
    g.name = name;
    for (const [geo, mat, y] of parts) {
      const m = new THREE.Mesh(geo, mat);
      m.position.y = y;
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    }
    return g;
  };
}

/**
 * Przeszkody z pliku obiektów obszaru – ten sam plik czyta model kolizji (src/sim/terrain.js: testAreaBoxes; P5 etap 4A,
 * decyzja z 27.11.2026). Obszar testowy: bryły i położenia jak w 1.0.0. Obszar szkoleniowy: obiekty z
 * trainingAreaObjects (położenia wyłącznie z conePositions – jak w świecie kolizji).
 * @param {THREE.Scene} scene
 * @param {object} data – OBJECT_FILES[areaId].data (loader.js)
 */
export function buildObstacles(scene, data) {
  const list = data.pacholki ? trainingAreaObjects(data) : data;
  const obstacles = [];
  const add = (mesh, kind) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    obstacles.push({ kind, mesh });
  };
  const KIND = { slup: 'pole', budynek: 'building', maszt: 'mast' };
  const poleMat = new THREE.MeshLambertMaterial({ color: COLORS.pole });
  const geoCache = new Map();
  let cone = null;
  for (const o of list.obiekty) {
    const k = o.ksztalt;
    let mesh;
    if (k.typ === 'pacholek') {
      cone ??= coneFactory(k); // jeden kształt dla wszystkich pachołków pliku
      mesh = cone(o.id);
      mesh.position.set(o.x, o.y0, o.z);
    } else if (k.typ === 'walec') {
      const key = `${k.promienGora}|${k.promienDol}|${k.wysokosc}`;
      if (!geoCache.has(key)) geoCache.set(key, new THREE.CylinderGeometry(k.promienGora, k.promienDol, k.wysokosc, o.rodzaj === 'maszt' ? 8 : 10));
      mesh = new THREE.Mesh(geoCache.get(key), poleMat);
      mesh.position.set(o.x, o.y0 + k.wysokosc / 2, o.z);
    } else if (k.typ === 'prostopadloscian') {
      const color = o.id === 'budynek-dach' ? COLORS.roof : COLORS.building;
      mesh = new THREE.Mesh(new THREE.BoxGeometry(k.x, k.y, k.z), new THREE.MeshLambertMaterial({ color }));
      mesh.position.set(o.x, o.y0 + k.y / 2, o.z);
    } else {
      throw new Error(`Przeszkoda ${o.id}: nieznany kształt ${k.typ}`);
    }
    add(mesh, KIND[o.rodzaj] ?? o.rodzaj);
  }

  // drzewa (pień + korona, proste bryły) – położenia i skale z pliku danych; plik bez drzew (szkoleniowy) – koniec
  if (!list.drzewa?.length) return obstacles;
  const T = list.drzewo;
  const trunkGeo = new THREE.CylinderGeometry(T.pien.promienGora, T.pien.promienDol, T.pien.wysokosc, 8);
  const crownGeo = new THREE.ConeGeometry(T.korona.promien, T.korona.wysokosc, 10);
  const trunkMat = new THREE.MeshLambertMaterial({ color: COLORS.trunk });
  const crownMat = new THREE.MeshLambertMaterial({ color: COLORS.crown });
  for (const d of list.drzewa) {
    const s = d.skala;
    const t = new THREE.Mesh(trunkGeo, trunkMat);
    t.position.set(d.x, (T.pien.wysokosc / 2) * s, d.z);
    t.scale.setScalar(s);
    add(t, 'tree');
    const c = new THREE.Mesh(crownGeo, crownMat);
    c.position.set(d.x, (T.pien.wysokosc + T.korona.wysokosc / 2) * s, d.z);
    c.scale.setScalar(s);
    add(c, 'tree');
  }
  return obstacles;
}

/**
 * Podpisy pachołków: tekst = id z pliku, położenie z tych samych danych co bryły (trainingAreaObjects). Sprite jest
 * zawsze zwrócony do kamery. Osobne obiekty sceny (nie część brył); plik bez pachołków – pusta lista.
 * @param {THREE.Scene} scene
 * @param {object} data – OBJECT_FILES[areaId].data (loader.js)
 */
export function buildConeLabels(scene, data) {
  if (!data.pacholki) return [];
  const L = CONE_LABEL_LOOK;
  return trainingAreaObjects(data).obiekty.map((o) => {
    const s = yardLabelSprite(o.id);
    s.name = `podpis-${o.id}`;
    s.scale.set(L.sizeM, L.sizeM, 1);
    s.material.opacity = L.opacity; // materiał własny każdego napisu – litery kierunków bez zmian
    s.position.set(o.x, o.y0 + o.ksztalt.wysokosc + L.gapM + L.sizeM / 2, o.z);
    scene.add(s);
    return s;
  });
}

function buildHome(scene, { size = TERRAIN_SIZE } = {}) {
  const pad = new THREE.Mesh(new THREE.CircleGeometry(2, 48), new THREE.MeshLambertMaterial({ map: padTexture() }));
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.04;
  pad.receiveShadow = true;
  scene.add(pad);

  // płaszczyzna 120 m nad startem
  const limit = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ color: COLORS.limit, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }),
  );
  limit.rotation.x = -Math.PI / 2;
  limit.position.y = ALT_LIMIT;
  limit.renderOrder = 10;
  scene.add(limit);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(size, size)),
    new THREE.LineBasicMaterial({ color: COLORS.limit, transparent: true, opacity: 0.6 }),
  );
  edges.rotation.x = -Math.PI / 2;
  edges.position.y = ALT_LIMIT;
  scene.add(edges);
  return { pad, limit, edges };
}

/** Krycie tarczy wirnika: silniki stoją (widać łopaty) i pracują – ILUSTRACYJNE, tylko obraz. */
const ROTOR_DISC = Object.freeze({ stopped: 0.08, spinning: 0.55 });

/** Prosty dron: korpus, 4 ramiona, wirniki; przód (ramiona, wirniki, dziób) pomarańczowy. Przód = −z. */
export function buildDrone() {
  const root = new THREE.Group(); // pozycja + kurs
  const body = new THREE.Group(); // pochylenie
  root.add(body);
  root.rotation.order = 'YXZ';
  body.rotation.order = 'YXZ';

  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.18), mat(COLORS.body));
  body.add(hull);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.04), mat(COLORS.front));
  nose.position.set(0, 0.005, -0.1);
  body.add(nose);

  const rotorGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.006, 24);
  const bladeGeo = new THREE.BoxGeometry(0.125, 0.007, 0.014); // łopaty – bez nich obrotu gładkiej tarczy nie widać
  const bladeMat = mat(COLORS.body);
  const rotors = [];
  for (const [sx, sz] of [[1, -1], [-1, -1], [1, 1], [-1, 1]]) {
    const front = sz < 0;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.015, 0.02), mat(front ? COLORS.front : COLORS.arm));
    arm.position.set(sx * 0.07, 0.01, sz * 0.06);
    arm.rotation.y = Math.atan2(sz * 0.06, sx * 0.07) * -1;
    body.add(arm);
    const disc = new THREE.Mesh(
      rotorGeo,
      new THREE.MeshLambertMaterial({ color: front ? COLORS.front : COLORS.rear, transparent: true, opacity: ROTOR_DISC.stopped }),
    );
    const rotor = new THREE.Group();
    rotor.add(disc, new THREE.Mesh(bladeGeo, bladeMat));
    rotor.userData.disc = disc;
    rotor.position.set(sx * 0.13, 0.03, sz * 0.11);
    body.add(rotor);
    rotors.push(rotor);
  }

  // gimbal / kamera pod dziobem (wizualnie)
  const cam = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.03), mat(0x111111));
  cam.position.set(0, -0.04, -0.09);
  body.add(cam);

  root.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });

  // cień-plama na ziemi (łatwiej ocenić wysokość)
  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(0.22, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;

  return { root, body, rotors, blob, cameraOffset: new THREE.Vector3(0, -0.04, -0.13) };
}

/**
 * Teren obszaru z danych (wariant b, decyzje z 26.11.2026): siatka terenu z NMT (krok 2 m) z ortofotomapą,
 * przeszkody jako słupy z pionowymi ścianami (jedna złączona geometria: wierzchy z ortofotomapą + ściany ciemniejsze),
 * płaszczyzna za kwadratem, kierunki świata na krawędziach, lądowisko H, płaszczyzna 120 m nad startem.
 * Układ sceny = układ symulacji (początek w punkcie startu, y = 0 na gruncie NMT w punkcie startu).
 * @param {object} data – wynik loadAreaData (area, layers, nmt, obstacles, ortofoto)
 */
function buildAreaTerrain(scene, renderer, data) {
  const { area, layers } = data;
  const start = area.takeoffPoints[0].pos;
  const mesh = buildTerrainMesh({ layer: layers.nmt, nmt: data.nmt, obstacles: data.obstacles, start });
  const { bounds, edgeMeanY } = mesh;

  // ortofotomapa: JPEG z ArrayBuffer przez adres obiektu (HTMLImageElement – flipY działa, v = 1 na północy);
  // mipmapy + filtrowanie anizotropowe w maksimum karty (ostrość przy patrzeniu nisko, decyzja 3 z 26.11.2026)
  const url = URL.createObjectURL(new Blob([data.ortofoto], { type: 'image/jpeg' }));
  const tex = new THREE.TextureLoader().load(url, () => URL.revokeObjectURL(url));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const t = mesh.terrain;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(t.positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(t.uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(t.indices, 1));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const terrain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex }));
  terrain.receiveShadow = true; // cień drona na terenie; teren nie rzuca cieni (koszt)
  terrain.name = 'teren-nmt';
  scene.add(terrain);

  // słupy: kolory (ściany ciemniejsze) policzone w terrainMesh.js
  const ob = mesh.obstacles;
  let obstaclesMesh = null;
  if (ob.pillars > 0) {
    const og = new THREE.BufferGeometry();
    og.setAttribute('position', new THREE.BufferAttribute(ob.positions, 3));
    og.setAttribute('uv', new THREE.BufferAttribute(ob.uvs, 2));
    og.setAttribute('color', new THREE.BufferAttribute(ob.colors, 3, true));
    og.setIndex(new THREE.BufferAttribute(ob.indices, 1));
    og.computeBoundingSphere();
    // normalne z pochodnych w shaderze (flatShading) – bez atrybutu normalnych w GPU (oszczędność pamięci przy ~5,4 mln wierzchołków)
    obstaclesMesh = new THREE.Mesh(og, new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, flatShading: true }));
    obstaclesMesh.receiveShadow = true;
    obstaclesMesh.name = 'przeszkody-slupy';
    scene.add(obstaclesMesh);
  }

  // płaszczyzna za kwadratem (z otworem na kwadrat obszaru, żeby nie przykrywała terenu poniżej średniej krawędzi)
  const R = AREA_VIEW.surroundSize / 2;
  const shape = new THREE.Shape([new THREE.Vector2(-R, -R), new THREE.Vector2(R, -R), new THREE.Vector2(R, R), new THREE.Vector2(-R, R)]);
  const x0 = bounds.minX - mesh.start.x, x1 = bounds.maxX - mesh.start.x;
  const z0 = bounds.minZ - mesh.start.z, z1 = bounds.maxZ - mesh.start.z;
  // obrót x o −90°: punkt kształtu (sx, sy) → (x = sx, z = −sy)
  shape.holes.push(new THREE.Path([new THREE.Vector2(x0, -z0), new THREE.Vector2(x0, -z1), new THREE.Vector2(x1, -z1), new THREE.Vector2(x1, -z0)]));
  const surround = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshLambertMaterial({ color: AREA_VIEW.surroundColor }));
  surround.rotation.x = -Math.PI / 2;
  surround.position.y = edgeMeanY;
  surround.receiveShadow = true;
  scene.add(surround);

  // kierunki świata na krawędziach kwadratu (północ siatki = −z), nad powierzchnią w środku krawędzi
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const groundAt = (x, z) => mesh.surfaceAt(x, z);
  for (const [lab, x, z] of [['N', cx, z0 + 20], ['S', cx, z1 - 20], ['E', x1 - 20, cz], ['W', x0 + 20, cz]]) {
    const sp = labelSprite(lab);
    sp.scale.set(60, 60, 1);
    sp.position.set(x, groundAt(x, z) + 50, z);
    scene.add(sp);
  }

  return { mesh, terrain, obstaclesMesh, groundAt };
}

/**
 * Lądowisko H na płaskim fragmencie terenu w punkcie startu (siatka wyrównana do wysokości startu w promieniu lądowiska)
 * i płaszczyzna 120 m nad startem (rozmiar = obszar). Materiał lądowiska: przezroczyste narożniki tekstury odcięte
 * (alphaTest) – bez czarnej, postrzępionej krawędzi; polygonOffset – bez migotania względem terenu.
 */
function buildAreaHome(scene, mesh) {
  const home = buildHome(scene, { size: Math.max(mesh.bounds.maxX - mesh.bounds.minX, mesh.bounds.maxZ - mesh.bounds.minZ) });
  home.pad.material.dispose();
  const map = padTexture();
  map.anisotropy = 16;
  home.pad.material = new THREE.MeshLambertMaterial({
    map, transparent: true, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  });
  home.pad.position.y = (mesh.terrainAt(0, 0) ?? 0) + 0.03; // teren pod lądowiskiem jest płaski: y = 0
  // środek płaszczyzny limitu – środek kwadratu obszaru w układzie sceny
  const cx = (mesh.bounds.minX + mesh.bounds.maxX) / 2 - mesh.start.x;
  const cz = (mesh.bounds.minZ + mesh.bounds.maxZ) / 2 - mesh.start.z;
  for (const o of [home.limit, home.edges]) {
    o.position.x = cx;
    o.position.z = cz;
  }
  return home;
}

/** Obszar szkoleniowy (P12, część 2): niebo, trawa, siatka, drzewa w tle i kierunki świata – tylko obraz. */
function buildYard(scene, anisotropy) {
  buildYardGround(scene, anisotropy);
  const h = TERRAIN_SIZE / 2 - 10;
  const { sizeM, heightM } = YARD_LOOK.direction;
  for (const [t, x, z] of [['N', 0, -h], ['S', 0, h], ['E', h, 0], ['W', -h, 0]]) {
    const s = yardLabelSprite(t);
    s.material.fog = false;
    s.scale.set(sizeM, sizeM, 1);
    s.position.set(x, heightM, z);
    scene.add(s);
  }
}

/** Lądowisko H obszaru szkoleniowego – ten sam rozmiar, barwy według szkicu. */
function paintYardPad(home, anisotropy) {
  home.pad.material.map.dispose();
  home.pad.material.dispose();
  home.pad.material = new THREE.MeshLambertMaterial({ map: yardPadTexture(anisotropy), transparent: true, alphaTest: 0.5 });
  home.pad.material.color.setScalar(YARD_LOOK.grass.gain);
}

/**
 * @param {THREE.WebGLRenderer} renderer
 * @param {object|null} [areaData] – wynik loadAreaData dla obszaru z danymi; null = płaska scena 1×1 km z przeszkodami
 *   z pliku obiektów (obszar testowy, obszar szkoleniowy)
 * @param {object|null} [objects] – OBJECT_FILES[areaId].data (loader.js) – wymagane bez areaData
 */
export function createWorld(renderer, areaData = null, objects = null) {
  const scene = new THREE.Scene();
  const real = !!areaData;
  const yard = !real && !!objects?.pacholki; // obszar szkoleniowy – własny wygląd; pozostałe bez zmian
  const sky = yard ? YARD_LOOK.sky.horizon : COLORS.sky; // tło i mgła w kolorze horyzontu
  scene.background = new THREE.Color(sky);
  scene.fog = real ? new THREE.Fog(sky, AREA_VIEW.fogNear, AREA_VIEW.fogFar) : new THREE.Fog(sky, 350, 1400);

  scene.add(new THREE.HemisphereLight(0xe8f0ff, 0x4a5a3a, 1.3));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-120, 200, 80);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  const half = real ? AREA_VIEW.shadowHalfM : 250;
  sc.left = -half;
  sc.right = half;
  sc.top = half;
  sc.bottom = -half;
  sc.far = 600;
  scene.add(sun);
  scene.add(sun.target);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  let obstacles = [];
  let coneLabels = [];
  let home;
  let groundAt = () => 0;
  let areaInfo = null;
  if (real) {
    const t = buildAreaTerrain(scene, renderer, areaData);
    groundAt = t.groundAt;
    home = buildAreaHome(scene, t.mesh);
    areaInfo = {
      id: areaData.area.id,
      mesh: t.mesh,
      cameraFar: AREA_VIEW.cameraFar,
      // minimalna wysokość kamery nad terenem i przeszkodami (układ sceny) – tylko obraz (decyzja 4 z 26.11.2026)
      clearanceAt: (x, z) => t.mesh.surfaceMaxAround(x, z, AREA_VIEW.cameraMarginM) + AREA_VIEW.cameraClearanceM,
    };
  } else {
    if (!objects) throw new Error('Scena bez danych rastrowych wymaga pliku obiektów obszaru');
    const anisotropy = renderer.capabilities?.getMaxAnisotropy() ?? 8;
    if (yard) buildYard(scene, anisotropy);
    else buildTerrain(scene);
    obstacles = buildObstacles(scene, objects);
    coneLabels = buildConeLabels(scene, objects);
    home = buildHome(scene);
    if (yard) {
      paintYardPad(home, anisotropy);
      home.limit.visible = home.edges.visible = false; // pokazuje updateDrone
    }
  }
  const drone = buildDrone();
  scene.add(drone.root);
  scene.add(drone.blob);

  const DEG = Math.PI / 180;
  let spin = 0;

  // napis K6: stan tylko obrazu; nowa scena zaczyna z napisem podniesionym (dron na ziemi).
  // `progress` 0…1 (dół…góra) rośnie z czasem klatki, położenie = smoothstep(progress) – zawrócenie bez skoku.
  const lifted = coneLabels.find((s) => s.name === `podpis-${CONE_LABEL_LOOK.lift.id}`);
  const liftBaseY = lifted?.position.y;
  let raised = true;
  let progress = 1;
  function placeLabel() {
    lifted.position.y = liftBaseY + CONE_LABEL_LOOK.lift.heightM * progress * progress * (3 - 2 * progress);
  }
  function updateLabelLift(agl, dt) {
    if (!lifted) return;
    const L = CONE_LABEL_LOOK.lift;
    if (agl > L.aglM) raised = false;
    else if (agl < L.aglM - L.marginM) raised = true;
    const step = Math.max(dt, 0) / L.durationS; // pierwsza klatka może dać dt < 0
    progress = raised ? Math.min(progress + step, 1) : Math.max(progress - step, 0);
    placeLabel();
  }
  /** Napis K6 od razu na górze, bez animacji (reset, nowa sesja) – tylko obraz. */
  function resetLabelLift() {
    if (!lifted) return;
    raised = true;
    progress = 1;
    placeLabel();
  }
  resetLabelLift();

  /** Ustawia model drona wg stanu modelu lotu; `rpm` 0…1 – obroty śmigieł (domyślnie: w locie pracują). */
  function updateDrone(model, scale, dt, rpm = model.landed ? 0 : 1) {
    const { pos, heading, tilt } = model;
    drone.root.position.set(pos.x, pos.y + 0.035 * scale, pos.z);
    drone.root.rotation.y = -heading * DEG;
    drone.root.scale.setScalar(scale);
    drone.body.rotation.x = tilt.pitch * DEG; // + nos w górę
    drone.body.rotation.z = -tilt.roll * DEG; // + prawe ramię w dół
    spin += SPIN.radPerS * rpm * dt;
    for (const r of drone.rotors) {
      r.rotation.y = spin;
      r.userData.disc.material.opacity = ROTOR_DISC.stopped + (ROTOR_DISC.spinning - ROTOR_DISC.stopped) * rpm;
    }
    const g = real ? groundAt(pos.x, pos.z) : 0; // powierzchnia obrazu pod dronem (układ sceny)
    const h = pos.y - g;
    updateLabelLift(h, dt);
    if (yard) home.limit.visible = home.edges.visible = pos.y > YARD_LOOK.limitShownAboveM;
    drone.blob.position.set(pos.x, g + 0.05, pos.z);
    drone.blob.scale.setScalar(scale * (1 + Math.min(h, 60) / 30));
    drone.blob.material.opacity = 0.35 * Math.max(0.1, 1 - h / 80);
    if (real) {
      // cienie ±250 m wokół drona: słońce i jego cel podążają za dronem
      sun.target.position.set(pos.x, pos.y, pos.z);
      sun.position.set(pos.x - 120, pos.y + 200, pos.z + 80);
    }
  }

  /** Pokazuje albo ukrywa podpisy pachołków – tylko obraz. */
  function setConeLabels(visible) {
    for (const s of coneLabels) s.visible = visible;
  }

  /** Nakładka prowadząca (P17 etap 6): geometria z hints.js albo null – tylko obraz, poza bryłami kolizji. */
  let track = null;
  function setTrack(geometry) {
    if (track) {
      scene.remove(track);
      disposeTrackOverlay(track);
      track = null;
    }
    if (geometry) {
      track = buildTrackOverlay(geometry);
      scene.add(track);
    }
  }

  /** Zwalnia pamięć GPU sceny (geometrie, materiały, tekstury, światła) – przy zmianie obszaru (P5 etap 3B). */
  function dispose() {
    scene.traverse((o) => {
      o.geometry?.dispose?.();
      for (const m of [].concat(o.material ?? [])) {
        m.map?.dispose?.();
        m.dispose?.();
      }
      if (o.isLight) o.dispose?.();
    });
  }

  return { scene, drone, obstacles, coneLabels, setConeLabels, resetLabelLift, setTrack, home, updateDrone, dispose, area: areaInfo };
}
