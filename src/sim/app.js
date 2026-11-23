// Symulator v1: wejście (bez zmian w src/input/) → sesja (SimLoop 120 Hz + gimbal na krok) → scena, kamery, HUD.
// P3 etap 2: pętla rdzenia P1 (src/sim/core/loop.js) przez src/sim/session.js; zapis lotu automatyczny,
// dzienniki w pamięci karty – dostęp tylko z konsoli (__sim.logs, __sim.logJson(i)).
import * as THREE from 'three';
import { RCN1WebSerial } from '../input/rcn1-webserial.js';
import { GamepadSource } from '../input/gamepad.js';
import { KeyboardSource } from '../input/keyboard.js';
import { Calibration } from '../input/calibration.js';
import { PROFILES, SPEC_SOURCE, DEFAULT_SWITCH, DEFAULT_F_POSITION, regulatorModes } from '../profiles.js';
import { FlightSession } from './session.js';
import { createWorld } from './scene.js';
import { CameraRig, CAMERA_MODES, CAMERA_LABELS } from './cameras.js';
import { Hud } from './hud.js';

const $ = (id) => document.getElementById(id);

// ---------- ustawienia (localStorage, try/catch) ----------
const KEY = 'dron-sym.sim.v1';
const settings = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
})();
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* brak storage */
  }
};
settings.params ??= {};

// ---------- wejście ----------
const calibration = new Calibration(); // ta sama kalibracja co na stronie testu wejścia
const rc = new RCN1WebSerial({ calibration, mode: 'poll' });
const sources = { rc, gamepad: new GamepadSource(), keyboard: new KeyboardSource() };
let sourceName = sources[settings.source] ? settings.source : 'keyboard';
const SOURCE_LABELS = { rc: 'pilot USB', gamepad: 'gamepad', keyboard: 'klawiatura' };

// ---------- profil, model, gimbal ----------
let profileId = PROFILES[settings.profile] ? settings.profile : 'mini4pro';
// P3 etap 1 – zgodność z profilami F / N / S (A / N / S): zapisany tryb C z 1.0.0 → N.
// Pozycja F na razie zawsze domyślna (A) – przełączanie T/A i nowa pętla w etapach 2–3.
if (!PROFILES[profileId].modes.includes(settings.switchPos)) {
  settings.switchPos = PROFILES[profileId].modes.includes(settings.mode) && settings.mode !== 'A' ? settings.mode : DEFAULT_SWITCH;
}
delete settings.mode;
let switchPos = settings.switchPos;
const gimbalModeSetting = () => (settings.gimbalMode === 'angle' ? 'angle' : 'rate');
// Kategoria lotu: wybór w interfejsie – etap 3; do tego czasu otwarta (profil spoza kategorii → szczególna).
const categoryFor = (id) => (PROFILES[id].allowedCategories.includes('otwarta') ? 'otwarta' : 'szczegolna');

// ---------- ziarno (poza rdzeniem – decyzja z 23.11.2026) ----------
const SEED_MAX = 4294967295;
function urlSeed() {
  const raw = new URLSearchParams(location.search).get('seed');
  if (raw === null) return null;
  const n = /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (Number.isInteger(n) && n >= 1 && n <= SEED_MAX) return n;
  console.warn(`Nieprawidłowe ziarno w adresie („seed=${raw}”) – dozwolone liczby całkowite od 1 do ${SEED_MAX}; użyto ziarna losowego.`);
  return null;
}
const fixedSeed = urlSeed();
function newSeed() {
  if (fixedSeed !== null) return fixedSeed;
  let v = 0;
  while (v === 0) v = crypto.getRandomValues(new Uint32Array(1))[0]; // 0 odrzucane (xorshift32)
  return v;
}
const nowIso = () => new Date().toISOString(); // savedAt – metadana poza symulacją

// ---------- sesja ----------
const session = new FlightSession({ profiles: PROFILES });
function startSession() {
  session.start(
    {
      profileId,
      flightCategory: categoryFor(profileId),
      seed: newSeed(),
      switchPos,
      fPosition: DEFAULT_F_POSITION, // przełączanie T/A w interfejsie – etap 3
      gimbalMode: gimbalModeSetting(),
      withAccessories: !!settings.accessories,
      params: settings.params[profileId],
    },
    { savedAt: nowIso() },
  );
}
startSession();
const model = () => session.loop.model;

// ---------- scena ----------
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const world = createWorld(renderer);
const rig = new CameraRig();
if (CAMERA_MODES.includes(settings.camera)) rig.mode = settings.camera;
rig.setFov(PROFILES[profileId].fovDeg);
const hud = new Hud($('hud'));

function resize() {
  const w = innerWidth;
  const h = innerHeight;
  renderer.setSize(w, h, false);
  rig.setAspect(w / h);
}
addEventListener('resize', resize);
resize();

// ---------- UI: wejście ----------
$('source').value = sourceName;
$('source').addEventListener('change', (e) => {
  sourceName = e.target.value;
  settings.source = sourceName;
  save();
  renderInput();
});
$('btn-connect').addEventListener('click', async () => {
  try {
    await rc.requestAndConnect();
  } catch (e) {
    if (e?.name !== 'NotFoundError') console.warn(e);
  }
  renderInput();
});
$('btn-reconnect').addEventListener('click', async () => {
  try {
    await rc.reconnect();
  } catch (e) {
    rc.error = String(e?.message ?? e);
  }
  renderInput();
});
$('btn-disconnect').addEventListener('click', () => rc.disconnect().then(renderInput));
rc.addEventListener('state', renderInput);

const HINTS = {
  rc: 'Mode 2. Kalibracja i odwracanie osi: strona testu wejścia.',
  gamepad: 'Mode 2: lewy drążek throttle/yaw, prawy pitch/roll, RT−LT gimbal.',
  keyboard: 'W/S throttle, A/D yaw, ↑/↓ pitch, ←/→ roll, R/F gimbal w górę / w dół.',
};

function renderInput() {
  $('rc-controls').hidden = sourceName !== 'rc';
  $('input-hint').textContent = HINTS[sourceName];
  const el = $('input-status');
  let text;
  let cls = '';
  if (sourceName === 'rc') {
    if (!RCN1WebSerial.supported) {
      text = 'Web Serial niedostępne (Chrome/Edge)';
      cls = 'bad';
    } else {
      const map = { idle: 'niepołączony', connecting: 'łączenie…', connected: 'połączony', disconnected: 'rozłączony', error: 'błąd' };
      text = map[rc.state] + (rc.error ? ` – ${rc.error}` : '');
      cls = rc.connected ? 'ok' : rc.state === 'idle' ? '' : 'bad';
    }
    $('btn-connect').disabled = !RCN1WebSerial.supported || rc.state === 'connecting';
    $('btn-reconnect').disabled = !rc.port || rc.connected || rc.state === 'connecting';
    $('btn-disconnect').disabled = !rc.connected;
  } else if (sourceName === 'gamepad') {
    const g = sources.gamepad;
    text = g.connected ? g.name : 'brak gamepada – naciśnij przycisk';
    cls = g.connected ? 'ok' : '';
  } else {
    text = 'klawiatura aktywna';
    cls = 'ok';
  }
  el.textContent = text;
  el.className = `status ${cls}`;
}

// ---------- UI: profil ----------
for (const p of Object.values(PROFILES)) {
  const o = document.createElement('option');
  o.value = p.id;
  o.textContent = p.label;
  $('profile').append(o);
}
$('profile').value = profileId;
$('profile').addEventListener('change', (e) => setProfile(e.target.value));
$('accessories').checked = !!settings.accessories;
// Przyciski trybów: etykiety z pozycji przełącznika profilu (index.html – etap 3).
function renderModeButtons() {
  [...$('modes').children].forEach((b, i) => {
    b.dataset.mode = PROFILES[profileId].modes[i];
    b.textContent = b.dataset.mode;
    b.classList.toggle('on', b.dataset.mode === switchPos);
  });
}
$('accessories').addEventListener('change', (e) => {
  session.loop.setAccessories(e.target.checked); // od następnego kroku
  settings.accessories = e.target.checked;
  save();
  renderSpec();
});

function setProfile(id) {
  const idx = Math.max(0, PROFILES[profileId].modes.indexOf(switchPos));
  profileId = id;
  settings.profile = id;
  switchPos = PROFILES[id].modes[idx]; // ta sama pozycja fizycznego przełącznika (F ↔ A w „Mini4”)
  settings.switchPos = switchPos;
  save();
  startSession(); // zamyka poprzednią sesję, nowa sesja = reset na punkt startu
  rig.snap();
  renderModeButtons();
  rig.setFov(PROFILES[id].fovDeg);
  renderSpec();
  renderParams();
}

function renderSpec() {
  const p = PROFILES[profileId];
  const L = model().limits;
  const MODES = regulatorModes(p);
  const fmtMode = (t) => MODES.map((m) => `${m}:${t[m] ?? '—'}`).join(' ');
  $('acc-wrap').hidden = !p.accessoryLimits;
  const v = (k) => (p.verified[k] ? '' : ' class="unv"');
  const h = (x) => (x === null ? '—' : typeof x === 'number' ? x : `${x.forward}/${x.backward}/${x.sideways}`);
  $('spec').innerHTML = `
    <dt>wznoszenie</dt><dd${v('ascent')}>${fmtMode(p.ascent)} m/s</dd>
    <dt>opadanie</dt><dd${v('descent')}>${fmtMode(p.descent)} m/s</dd>
    <dt>poziomo</dt><dd${v('horizontal')}>${MODES.map((m) => `${m}:${h(p.horizontal[m])}`).join(' ')} m/s</dd>
    <dt>teraz (${model().mode})</dt><dd>${L.forward}/${L.backward}/${L.sideways} ↑${L.up} ↓${L.down} m/s</dd>
    <dt>max pochylenie</dt><dd${v('maxTiltDeg')}>${p.maxTiltDeg}°</dd>
    <dt>gimbal</dt><dd${v('gimbalTilt')}>${p.gimbalTilt[0]}…${p.gimbalTilt[1]}°, ${p.gimbalRateDeg}°/s</dd>
    <dt>FOV</dt><dd${v('fovDeg')}>${p.fovDeg}°</dd>
    <dt>wiatr</dt><dd${v('maxWind')}>${p.maxWind} m/s</dd>`;
  const notes = Object.values(p.notes);
  $('spec-notes').innerHTML =
    `<span class="muted">Źródło: ${SPEC_SOURCE}. Poziomo: przód/tył/bok. Żółte = verified: false.</span>` +
    (notes.length ? `<br>${notes.map((n) => `• ${n}`).join('<br>')}` : '');
}

// ---------- UI: tryb, kamera, gimbal ----------
function setSwitch(pos) {
  switchPos = pos;
  if (session.loop.switchPos !== pos) session.loop.setSwitch(pos); // od następnego kroku, także w locie
  settings.switchPos = pos;
  save();
  renderModeButtons();
}
for (const b of $('modes').children) b.addEventListener('click', () => setSwitch(b.dataset.mode));
const switchAt = (i) => () => setSwitch(PROFILES[profileId].modes[i]);

function renderCamera() {
  $('btn-camera').textContent = `${CAMERA_LABELS[rig.mode]} → następna`;
}
function nextCamera() {
  rig.next();
  rig.snap();
  settings.camera = rig.mode;
  save();
  renderCamera();
}
$('btn-camera').addEventListener('click', nextCamera);

function setGimbalMode(m) {
  if (session.loop.gimbalMode !== m) session.setGimbalMode(m); // strumień settings, od następnego kroku
  settings.gimbalMode = m;
  save();
  for (const b of $('gimbal-modes').children) b.classList.toggle('on', b.dataset.gm === m);
}
for (const b of $('gimbal-modes').children) b.addEventListener('click', () => setGimbalMode(b.dataset.gm));

// ---------- UI: parametry ilustracyjne ----------
const PARAM_DEFS = [
  ['yawRateDeg', 'yawRate [°/s]', 5, 1],
  ['tauAccel', 'τ rozpędzania [s]', 0.05, 0.01],
  ['tauBrake', 'τ hamowania [s]', 0.05, 0.01],
  ['tauYaw', 'τ obrotu [s]', 0.01, 0.01],
  ['tauTilt', 'τ pochylenia [s]', 0.01, 0.01],
];
function renderParams(values = { ...model().params, ...(settings.params[profileId] ?? {}) }) {
  const box = $('params');
  box.innerHTML = '';
  for (const [k, label, step, min] of PARAM_DEFS) {
    const l = document.createElement('label');
    l.textContent = label;
    const i = document.createElement('input');
    i.type = 'number';
    i.step = step;
    i.min = min;
    i.value = values[k];
    i.addEventListener('change', () => {
      const v = Number(i.value);
      if (!(v >= min)) {
        i.value = settings.params[profileId]?.[k] ?? model().params[k];
        return;
      }
      session.loop.setParams({ [k]: v }); // od następnego kroku
      (settings.params[profileId] ??= {})[k] = v;
      save();
    });
    box.append(l, i);
  }
}
$('btn-params-reset').addEventListener('click', () => {
  delete settings.params[profileId];
  save();
  session.loop.setParams({ ...PROFILES[profileId].params });
  renderParams({ ...PROFILES[profileId].params });
});

// ---------- reset, panel, klawisze ----------
function reset() {
  startSession(); // zamyka sesję (dziennik, gdy był start) i zaczyna nową na punkcie startu
  rig.snap();
}
$('btn-reset').addEventListener('click', reset);

$('panel-toggle').addEventListener('click', () => {
  const c = document.body.classList.toggle('panel-collapsed');
  $('panel-toggle').textContent = c ? '⟩' : '⟨';
  settings.panelCollapsed = c;
  save();
});
if (settings.panelCollapsed) {
  document.body.classList.add('panel-collapsed');
  $('panel-toggle').textContent = '⟩';
}

const isTyping = (el) =>
  !!el && ((el.tagName === 'INPUT' && el.type === 'number') || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');

// Faza capture na window: klawisze symulatora nie trafiają do KeyboardSource.
// Reset tymczasowo tylko przyciskiem na ekranie – R zostaje dla gimbala (KeyboardSource: R/F).
addEventListener(
  'keydown',
  (e) => {
    if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    const handled = { KeyC: nextCamera, Digit1: switchAt(0), Digit2: switchAt(1), Digit3: switchAt(2) }[e.code];
    if (!handled) return;
    e.stopPropagation();
    e.preventDefault();
    if (!e.repeat) handled();
  },
  { capture: true },
);
// Po zmianie listy (select) oddaj fokus scenie, żeby klawisze sterowały dronem.
for (const s of document.querySelectorAll('select')) s.addEventListener('change', () => s.blur());

// ---------- pętla ----------
// Wejście czytane raz na klatkę; akumulator i limit nadrabiania (MAX_FRAME_DT = 0,25 s → maks. 30 kroków)
// w FixedStepClock pętli; w każdym kroku stepTick, potem gimbal z tą samą ramką (session.js).
// Renderowanie z czasem klatki, bez interpolacji (jak w 1.0.0).
let last = performance.now();
let lastUi = 0;
let shownMode = null;
function frame(t) {
  const dt = Math.min((t - last) / 1000, 0.25);
  last = t;
  session.advance(dt, sources[sourceName].getState());
  const m = model();
  const gimbal = session.gimbal;
  if (m.mode !== shownMode) {
    shownMode = m.mode;
    renderSpec(); // limity zmieniają się od następnego kroku po przełączeniu
  }

  const scale = PROFILES[profileId].visualScale;
  world.updateDrone(m, scale, dt);
  rig.update(m, gimbal.pitch, scale, world.drone.cameraOffset, dt);
  renderer.render(world.scene, rig.active);

  hud.update({
    telemetry: m.telemetry(),
    gimbalPitch: gimbal.pitch,
    gimbalError: gimbal.error,
    profileLabel: PROFILES[profileId].label,
    cameraLabel: CAMERA_LABELS[rig.mode],
    inputLabel: SOURCE_LABELS[sourceName],
  });
  if (t - lastUi > 500) {
    lastUi = t;
    if (sourceName === 'gamepad') renderInput();
  }
  requestAnimationFrame(frame);
}

setSwitch(switchPos);
setGimbalMode(gimbalModeSetting());
renderInput();
renderSpec();
renderParams();
renderCamera();
requestAnimationFrame(frame);

// Zamknięcie karty: zamknij sesję (dziennik zostaje w pamięci tylko do rozładowania strony).
// Powrót z pamięci podręcznej przeglądarki (bfcache) – nowa sesja.
addEventListener('pagehide', () => session.finish({ savedAt: nowIso() }));
addEventListener('pageshow', (e) => {
  if (e.persisted && !session.running) startSession();
});

// do debugowania w konsoli; dzienniki lotów – tylko stąd (bez interfejsu do P13)
window.__sim = {
  get model() { return model(); },
  get gimbal() { return session.gimbal; },
  get loop() { return session.loop; },
  get logs() { return session.logs; },
  logJson: (i = 0) => session.logJson(i),
  session, rig, world, sources,
};
