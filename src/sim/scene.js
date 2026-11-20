// Scena three.js: teren 1×1 km z siatką co 10 m, przeszkody, punkt startu H,
// płaszczyzna 120 m nad startem, prosty model drona (przód w kolorze).
// Układ: x = wschód, y = góra, z = południe (północ = −z). Jednostki: metry.
import * as THREE from 'three';

export const TERRAIN_SIZE = 1000;
export const ALT_LIMIT = 120;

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

function buildHome(scene) {
  const pad = new THREE.Mesh(new THREE.CircleGeometry(2, 48), new THREE.MeshLambertMaterial({ map: padTexture() }));
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.04;
  pad.receiveShadow = true;
  scene.add(pad);

  // płaszczyzna 120 m nad startem
  const limit = new THREE.Mesh(
    new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE),
    new THREE.MeshBasicMaterial({ color: COLORS.limit, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }),
  );
  limit.rotation.x = -Math.PI / 2;
  limit.position.y = ALT_LIMIT;
  limit.renderOrder = 10;
  scene.add(limit);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE)),
    new THREE.LineBasicMaterial({ color: COLORS.limit, transparent: true, opacity: 0.6 }),
  );
  edges.rotation.x = -Math.PI / 2;
  edges.position.y = ALT_LIMIT;
  scene.add(edges);
  return { pad, limit };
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

export function createWorld(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.sky);
  scene.fog = new THREE.Fog(COLORS.sky, 350, 1400);

  scene.add(new THREE.HemisphereLight(0xe8f0ff, 0x4a5a3a, 1.3));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-120, 200, 80);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -250;
  sc.right = 250;
  sc.top = 250;
  sc.bottom = -250;
  sc.far = 600;
  scene.add(sun);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  buildTerrain(scene);
  const obstacles = buildObstacles(scene);
  const home = buildHome(scene);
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
    drone.blob.position.set(pos.x, 0.05, pos.z);
    drone.blob.scale.setScalar(scale * (1 + Math.min(pos.y, 60) / 30));
    drone.blob.material.opacity = 0.35 * Math.max(0.1, 1 - pos.y / 80);
  }

  return { scene, drone, obstacles, home, updateDrone };
}
