// Strona testowa modułu wejścia (bez sceny 3D).
import { RCN1WebSerial } from './input/rcn1-webserial.js';
import { GamepadSource } from './input/gamepad.js';
import { KeyboardSource } from './input/keyboard.js';
import { Calibration, CalibrationSession, AXES, MODE2 } from './input/calibration.js';
import { GimbalController } from './input/gimbal.js';
import { padStatus, padHint } from './input/padUi.js';
import { WizardPanel } from './input/wizardPanel.js';
import { TARGET_LABELS } from './input/mappingWizard.js';
import { toHex } from './input/duml.js';
import { GIMBAL } from './config.js';

const $ = (id) => document.getElementById(id);

// --- ustawienia UI (localStorage, try/catch) ---
const SETTINGS_KEY = 'dron-sym.settings.v1';
const settings = (() => {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY)) ?? {};
  } catch {
    return {};
  }
})();
const saveSettings = () => {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* brak storage */
  }
};

// --- moduły ---
const calibration = new Calibration();
const rc = new RCN1WebSerial({ calibration, mode: settings.rcMode ?? 'poll' });
const gamepad = new GamepadSource();
const keyboard = new KeyboardSource();
const sources = { rc, gamepad, keyboard };
let sourceName = sources[settings.source] ? settings.source : 'rc';

const gimbal = new GimbalController({
  mode: settings.gimbalMode ?? GIMBAL.defaultMode,
  profile: GIMBAL.profiles[settings.gimbalProfile] ? settings.gimbalProfile : GIMBAL.defaultProfile,
});

let calSession = null;

// --- tabela kanałów ---
const STATE_OF = Object.fromEntries(Object.entries(MODE2).map(([k, ch]) => [ch, k]));
const rows = {};
for (const ax of AXES) {
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td><b>${ax}</b> <span class="muted small">${STATE_OF[ax]}</span></td>
    <td class="num raw">—</td>
    <td class="bar-cell"><div class="bar"><div class="dz"></div><div class="fill"></div><div class="mid"></div></div></td>
    <td class="num norm">—</td>
    <td class="num range small"></td>
    <td><input type="number" class="dz-in" min="0" max="50" step="0.5" /> %</td>
    <td><input type="checkbox" class="inv-in" /></td>`;
  $('axes-body').append(tr);
  const r = {
    raw: tr.querySelector('.raw'),
    norm: tr.querySelector('.norm'),
    fill: tr.querySelector('.fill'),
    dzBand: tr.querySelector('.dz'),
    range: tr.querySelector('.range'),
    dz: tr.querySelector('.dz-in'),
    inv: tr.querySelector('.inv-in'),
  };
  r.dz.addEventListener('change', () => {
    const v = Math.min(50, Math.max(0, Number(r.dz.value) || 0));
    calibration.set(ax, { deadzone: v / 100 });
    renderCalibration();
  });
  r.inv.addEventListener('change', () => calibration.set(ax, { invert: r.inv.checked }));
  rows[ax] = r;
}

function renderCalibration() {
  for (const ax of AXES) {
    const c = calibration.axes[ax];
    const r = rows[ax];
    r.range.textContent = `${c.min} / ${c.center} / ${c.max}`;
    r.dz.value = +(c.deadzone * 100).toFixed(2);
    r.inv.checked = c.invert;
    const w = c.deadzone * 50;
    r.dzBand.style.left = `${50 - w}%`;
    r.dzBand.style.width = `${2 * w}%`;
  }
}

function setBar(el, v) {
  const x = Math.max(-1, Math.min(1, v));
  el.style.left = `${x < 0 ? 50 + x * 50 : 50}%`;
  el.style.width = `${Math.abs(x) * 50}%`;
}

// --- getState() lista ---
const stateEls = {};
for (const k of ['roll', 'pitch', 'yaw', 'throttle', 'gimbal', 'zoom', 'akcje']) {
  const dt = document.createElement('dt');
  dt.textContent = k;
  const dd = document.createElement('dd');
  dd.textContent = '—';
  $('state-list').append(dt, dd);
  stateEls[k] = dd;
}

// --- źródło ---
$('source').value = sourceName;
$('source').addEventListener('change', (e) => {
  sourceName = e.target.value;
  settings.source = sourceName;
  saveSettings();
  renderSource();
});

function renderSource() {
  $('rc-controls').hidden = sourceName !== 'rc';
  $('gamepad-info').hidden = sourceName !== 'gamepad';
  $('pad-controls').hidden = sourceName !== 'gamepad';
  $('keyboard-info').hidden = sourceName !== 'keyboard';
  $('serial-warning').hidden = RCN1WebSerial.supported;
  $('btn-calibrate').disabled = sourceName !== 'rc';
  renderStatus();
}

function renderStatus() {
  const el = $('status');
  let text;
  let cls = '';
  if (sourceName === 'rc') {
    const map = { idle: 'niepołączony', connecting: 'łączenie…', connected: 'połączony', disconnected: 'rozłączony', error: 'błąd' };
    text = map[rc.state] + (rc.error ? ` – ${rc.error}` : '');
    cls = rc.state === 'connected' ? 'ok' : rc.state === 'error' || rc.state === 'disconnected' ? 'bad' : '';
    $('btn-connect').disabled = !RCN1WebSerial.supported || rc.state === 'connecting';
    $('btn-reconnect').disabled = !rc.port || rc.connected || rc.state === 'connecting';
    $('btn-disconnect').disabled = !rc.connected;
  } else if (sourceName === 'gamepad') {
    ({ text, cls } = padStatus(gamepad, GamepadSource.supported));
    $('gamepad-info').textContent = padHint(gamepad.mapping, gamepad.connected); // z mapowania, bez identyfikatora urządzenia
  } else {
    text = 'klawiatura';
    cls = 'ok';
  }
  el.textContent = text;
  el.className = `badge ${cls}`;
}

// Kreator mapowania pada: ta sama logika i to samo okno co w symulatorze.
const padPanel = new WizardPanel({ root: $('pad-controls'), gamepad, now: () => new Date().toISOString(), onChange: renderStatus });

// --- RC: przyciski ---
$('btn-connect').addEventListener('click', async () => {
  try {
    await rc.requestAndConnect();
  } catch (e) {
    if (e?.name !== 'NotFoundError') console.warn(e); // NotFoundError = anulowano wybór portu
  }
  renderStatus();
});
$('btn-reconnect').addEventListener('click', async () => {
  try {
    await rc.reconnect();
  } catch (e) {
    rc.error = String(e?.message ?? e);
  }
  renderStatus();
});
$('btn-disconnect').addEventListener('click', () => rc.disconnect().then(renderStatus));
rc.addEventListener('state', renderStatus);

for (const el of document.querySelectorAll('input[name="rc-mode"]')) {
  el.checked = el.value === rc.mode;
  el.addEventListener('change', () => {
    rc.setMode(el.value);
    settings.rcMode = el.value;
    saveSettings();
  });
}

rc.addEventListener('sticks', (e) => calSession?.sample(e.detail.raw));
rc.addEventListener('push', (e) => {
  const f = e.detail.frame;
  $('push-raw').textContent =
    `${f.src.toString(16).padStart(2, '0')}->${f.dst.toString(16).padStart(2, '0')} seq=${f.seq.toString(16).padStart(4, '0')} ` +
    `type=${f.cmdType.toString(16).padStart(2, '0')} len=${f.payload.length}\n${toHex(f.payload)}`;
});

// --- kalibracja ---
$('btn-calibrate').addEventListener('click', () => {
  calSession = new CalibrationSession({ durationMs: 10000 });
  calSession.start();
  $('cal-progress').hidden = false;
  $('cal-msg').textContent = 'Wychylaj drążki i kółko do oporu…';
  $('btn-calibrate').disabled = true;
});
$('btn-cal-reset').addEventListener('click', () => {
  calibration.reset();
  renderCalibration();
  $('cal-msg').textContent = 'Przywrócono wartości domyślne.';
});

function tickCalibration() {
  if (!calSession) return;
  $('cal-progress').value = calSession.progress;
  if (!calSession.done) return;
  const skipped = calibration.applySession(calSession.result());
  calSession = null;
  $('cal-progress').hidden = true;
  $('btn-calibrate').disabled = sourceName !== 'rc';
  $('cal-msg').textContent = skipped.length
    ? `Zapisano. Pominięte (za mały zakres / brak danych): ${skipped.join(', ')}`
    : 'Zapisano kalibrację wszystkich osi.';
  renderCalibration();
}

// --- gimbal ---
for (const [name, p] of Object.entries(GIMBAL.profiles)) {
  const o = document.createElement('option');
  o.value = name;
  o.textContent = p.label;
  $('gimbal-profile').append(o);
}
$('gimbal-profile').value = gimbal.profileName;
$('gimbal-profile').addEventListener('change', (e) => {
  gimbal.setProfile(e.target.value);
  settings.gimbalProfile = e.target.value;
  saveSettings();
});
for (const el of document.querySelectorAll('input[name="gimbal-mode"]')) {
  el.checked = el.value === gimbal.mode;
  el.addEventListener('change', () => {
    gimbal.setMode(el.value);
    settings.gimbalMode = el.value;
    saveSettings();
  });
}
$('btn-gimbal-zero').addEventListener('click', () => {
  gimbal.pitch = 0;
});

// --- pętla ---
const fmt = (v) => (v >= 0 ? '+' : '') + v.toFixed(3);
let last = performance.now();
let lastStats = 0;

function frame(t) {
  const dt = (t - last) / 1000;
  last = t;

  const src = sources[sourceName];
  const state = src.getState();
  const gp = gimbal.update(state.gimbal, dt);

  // kanały
  const norm = sourceName === 'rc' ? rc.getNormalized() : null;
  for (const ax of AXES) {
    const r = rows[ax];
    const v = norm ? norm[ax] : sourceName === 'rc' ? null : state[STATE_OF[ax]];
    r.raw.textContent = sourceName === 'rc' && rc.raw ? rc.raw[ax] : '—';
    r.norm.textContent = v === null ? '—' : fmt(v);
    setBar(r.fill, v ?? 0);
  }
  for (const k in stateEls) if (k !== 'akcje') stateEls[k].textContent = fmt(state[k] ?? 0);
  const pressed = sourceName === 'gamepad' ? Object.keys(gamepad.getActions()).map((a) => TARGET_LABELS[a]) : [];
  stateEls.akcje.textContent = pressed.length ? pressed.join(', ') : '—';
  padPanel.tick();

  // gimbal
  const p = gimbal.profile;
  $('gimbal-error').hidden = !gimbal.error;
  $('gimbal-error').textContent = gimbal.error ?? '';
  $('gimbal-rate').textContent = fmt(gimbal.rate);
  $('gimbal-pitch').textContent = gimbal.error ? '—' : `${gp.toFixed(2)}${p.unit} (${p.pitchMin} … ${p.pitchMax})`;
  if (!gimbal.error) setBar($('gimbal-bar').querySelector('.fill'), ((gp - p.pitchMin) / (p.pitchMax - p.pitchMin)) * 2 - 1);

  tickCalibration();

  // statystyki co 250 ms
  if (t - lastStats > 250) {
    lastStats = t;
    const s = rc.stats();
    const hz = (k) => (s.rates[k] !== undefined ? `${s.rates[k].toFixed(0)} Hz` : '0 Hz');
    $('hz-stick').textContent = hz('06/01');
    $('hz-push').textContent = hz('06/26');
    $('hz-status').textContent = hz('06/1e');
    $('crc-errors').textContent = `${s.crcErrors} (nagłówek ${s.badHdrCrc}, ramka ${s.badCrc16})`;
    $('other-errors').textContent = `wersja ${s.badVersion}, długość ${s.badLength}, śmieci ${s.junkBytes} B`;
    $('frames-total').textContent = String(s.frames);
    $('types').textContent = Object.entries(s.rates)
      .sort()
      .map(([k, v]) => `${k}: ${v.toFixed(0)} Hz`)
      .join('   ');
    if (sourceName === 'gamepad') {
      renderStatus();
      padPanel.render();
    }
  }
  requestAnimationFrame(frame);
}

renderCalibration();
renderSource();
requestAnimationFrame(frame);
