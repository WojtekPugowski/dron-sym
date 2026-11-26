// Scena three.js: teren 1×1 km z siatką co 10 m, przeszkody, punkt startu H,
// płaszczyzna 120 m nad startem, prosty model drona (przód w kolorze).
// Układ: x = wschód, y = góra, z = południe (północ = −z). Jednostki: metry.
import * as THREE from 'three';
import { buildTerrainMesh } from './terrainMesh.js';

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
};

function rng(seed) {
  // deterministyczny LCG – te same drzewa przy każdym uruchomieniu
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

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

function buildObstacles(scene) {
  const obstacles = [];
  const add = (mesh, kind) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    obstacles.push({ kind, mesh });
  };

  // słupy (linia wzdłuż osi N–S, 40 m na zachód od startu)
  const poleGeo = new THREE.CylinderGeometry(0.2, 0.3, 14, 10);
  const poleMat = new THREE.MeshLambertMaterial({ color: COLORS.pole });
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(poleGeo, poleMat);
    p.position.set(-40, 7, 20 - i * 45);
    add(p, 'pole');
  }

  // budynek
  const b = new THREE.Mesh(new THREE.BoxGeometry(25, 18, 35), new THREE.MeshLambertMaterial({ color: COLORS.building }));
  b.position.set(60, 9, -90);
  add(b, 'building');
  const roof = new THREE.Mesh(new THREE.BoxGeometry(26, 0.6, 36), new THREE.MeshLambertMaterial({ color: COLORS.roof }));
  roof.position.set(60, 18.3, -90);
  add(roof, 'building');

  // maszt
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.8, 60, 8), poleMat);
  mast.position.set(-150, 30, -220);
  add(mast, 'mast');

  // drzewa (pień + korona, proste bryły)
  const trunkGeo = new THREE.CylinderGeometry(0.25, 0.35, 3, 8);
  const crownGeo = new THREE.ConeGeometry(2.4, 6, 10);
  const trunkMat = new THREE.MeshLambertMaterial({ color: COLORS.trunk });
  const crownMat = new THREE.MeshLambertMaterial({ color: COLORS.crown });
  const r = rng(42);
  let placed = 0;
  while (placed < 24) {
    const x = (r() - 0.5) * 400;
    const z = (r() - 0.5) * 400 - 60;
    if (Math.hypot(x, z) < 25) continue; // wolne miejsce wokół H
    if (Math.abs(x - 60) < 20 && Math.abs(z + 90) < 25) continue; // nie w budynku
    const s = 0.8 + r() * 0.7;
    const t = new THREE.Mesh(trunkGeo, trunkMat);
    t.position.set(x, 1.5 * s, z);
    t.scale.setScalar(s);
    add(t, 'tree');
    const c = new THREE.Mesh(crownGeo, crownMat);
    c.position.set(x, (3 + 3) * s, z);
    c.scale.setScalar(s);
    add(c, 'tree');
    placed++;
  }
  return obstacles;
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
  const rotors = [];
  for (const [sx, sz] of [[1, -1], [-1, -1], [1, 1], [-1, 1]]) {
    const front = sz < 0;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.015, 0.02), mat(front ? COLORS.front : COLORS.arm));
    arm.position.set(sx * 0.07, 0.01, sz * 0.06);
    arm.rotation.y = Math.atan2(sz * 0.06, sx * 0.07) * -1;
    body.add(arm);
    const rotor = new THREE.Mesh(
      rotorGeo,
      new THREE.MeshLambertMaterial({ color: front ? COLORS.front : COLORS.rear, transparent: true, opacity: 0.55 }),
    );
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

/**
 * @param {THREE.WebGLRenderer} renderer
 * @param {object|null} [areaData] – wynik loadAreaData dla obszaru z danymi; null = obszar testowy (scena 1.0.0)
 */
export function createWorld(renderer, areaData = null) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.sky);
  const real = !!areaData;
  scene.fog = real ? new THREE.Fog(COLORS.sky, AREA_VIEW.fogNear, AREA_VIEW.fogFar) : new THREE.Fog(COLORS.sky, 350, 1400);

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
    buildTerrain(scene);
    obstacles = buildObstacles(scene);
    home = buildHome(scene);
  }
  const drone = buildDrone();
  scene.add(drone.root);
  scene.add(drone.blob);

  const DEG = Math.PI / 180;
  let spin = 0;

  /** Ustawia model drona wg stanu modelu lotu. */
  function updateDrone(model, scale, dt) {
    const { pos, heading, tilt, landed } = model;
    drone.root.position.set(pos.x, pos.y + 0.035 * scale, pos.z);
    drone.root.rotation.y = -heading * DEG;
    drone.root.scale.setScalar(scale);
    drone.body.rotation.x = tilt.pitch * DEG; // + nos w górę
    drone.body.rotation.z = -tilt.roll * DEG; // + prawe ramię w dół
    spin += (landed ? 0 : 60) * dt;
    for (const r of drone.rotors) r.rotation.y = spin;
    const g = real ? groundAt(pos.x, pos.z) : 0; // powierzchnia obrazu pod dronem (układ sceny)
    const h = pos.y - g;
    drone.blob.position.set(pos.x, g + 0.05, pos.z);
    drone.blob.scale.setScalar(scale * (1 + Math.min(h, 60) / 30));
    drone.blob.material.opacity = 0.35 * Math.max(0.1, 1 - h / 80);
    if (real) {
      // cienie ±250 m wokół drona: słońce i jego cel podążają za dronem
      sun.target.position.set(pos.x, pos.y, pos.z);
      sun.position.set(pos.x - 120, pos.y + 200, pos.z + 80);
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

  return { scene, drone, obstacles, home, updateDrone, dispose, area: areaInfo };
}
