// Kalibracja osi RC-N1: normalizacja do -1..1 osobno dla połówek, deadzone, invert.

export const AXES = ['RX', 'RY', 'LX', 'LY', 'CAM'];

// Mode 2: lewy drążek = throttle (LY) + yaw (LX), prawy = pitch (RY) + roll (RX); CAM = gimbal.
export const MODE2 = { roll: 'RX', pitch: 'RY', yaw: 'LX', throttle: 'LY', gimbal: 'CAM' };

const STICK = { min: 364, center: 1024, max: 1684, deadzone: 0.01, invert: false };

// min/center/max: main.py:160 (364/1024/1684); CAM max 1660; CAM samopowrotne, spoczynek 1024,
// większa strefa martwa, bo kółko może nie wracać idealnie na 1024.
export const DEFAULT_CALIBRATION = Object.freeze({
  RX: { ...STICK },
  RY: { ...STICK },
  LX: { ...STICK },
  LY: { ...STICK },
  CAM: { min: 364, center: 1024, max: 1660, deadzone: 0.03, invert: false },
});

export const STORAGE_KEY = 'dron-sym.calibration.v1';

const clamp1 = (v) => (v > 1 ? 1 : v < -1 ? -1 : v);

/** Surowa wartość → -1..1. Połówki liczone osobno: center→min i center→max. */
export function normalizeAxis(raw, cfg) {
  const { min, center, max, deadzone = 0, invert = false } = cfg;
  let v;
  if (raw >= center) v = max > center ? (raw - center) / (max - center) : 0;
  else v = center > min ? (raw - center) / (center - min) : 0;
  v = clamp1(v);
  const a = Math.abs(v);
  if (a <= deadzone) v = 0;
  else if (deadzone > 0) v = (Math.sign(v) * (a - deadzone)) / (1 - deadzone); // przeskalowanie, bez skoku na krawędzi
  return invert ? -v || 0 : v;
}

function cloneDefaults() {
  return JSON.parse(JSON.stringify(DEFAULT_CALIBRATION));
}

function safeStorage(storage) {
  if (storage !== undefined) return storage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export class Calibration {
  constructor({ storage, key = STORAGE_KEY } = {}) {
    this.storage = safeStorage(storage);
    this.key = key;
    this.axes = cloneDefaults();
    this.load();
  }

  load() {
    try {
      const s = this.storage?.getItem(this.key);
      if (!s) return false;
      const data = JSON.parse(s);
      for (const ax of AXES) {
        if (data?.[ax] && typeof data[ax] === 'object') {
          const d = data[ax];
          const t = this.axes[ax];
          for (const k of ['min', 'center', 'max', 'deadzone']) if (Number.isFinite(d[k])) t[k] = d[k];
          if (typeof d.invert === 'boolean') t.invert = d.invert;
        }
      }
      return true;
    } catch {
      return false;
    }
  }

  save() {
    try {
      this.storage?.setItem(this.key, JSON.stringify(this.axes));
      return true;
    } catch {
      return false;
    }
  }

  reset() {
    this.axes = cloneDefaults();
    try {
      this.storage?.removeItem(this.key);
    } catch {
      /* brak dostępu do storage */
    }
  }

  set(axis, patch) {
    Object.assign(this.axes[axis], patch);
    this.save();
  }

  normalize(axis, raw) {
    return normalizeAxis(raw, this.axes[axis]);
  }

  normalizeAll(raw) {
    const out = {};
    for (const ax of AXES) out[ax] = raw[ax] === undefined ? 0 : this.normalize(ax, raw[ax]);
    return out;
  }

  /** Wynik sesji kalibracji: nadpisuje min/max osi, center bez zmian. Zwraca listę pominiętych osi. */
  applySession(result, { minSpan = 50 } = {}) {
    const skipped = [];
    for (const ax of AXES) {
      const r = result[ax];
      const t = this.axes[ax];
      if (!r || !(r.max - t.center >= minSpan) || !(t.center - r.min >= minSpan)) {
        skipped.push(ax);
        continue;
      }
      t.min = r.min;
      t.max = r.max;
    }
    this.save();
    return skipped;
  }
}

/** Zbiera min/max każdej osi przez durationMs (domyślnie 10 s). */
export class CalibrationSession {
  constructor({ durationMs = 10000, now = () => performance.now() } = {}) {
    this.durationMs = durationMs;
    this.now = now;
    this.startedAt = null;
    this.ranges = {};
  }

  start() {
    this.startedAt = this.now();
    this.ranges = {};
  }

  get running() {
    return this.startedAt !== null && !this.done;
  }

  get done() {
    return this.startedAt !== null && this.now() - this.startedAt >= this.durationMs;
  }

  get progress() {
    if (this.startedAt === null) return 0;
    return Math.min(1, (this.now() - this.startedAt) / this.durationMs);
  }

  sample(raw) {
    if (!this.running) return;
    for (const ax of AXES) {
      const v = raw[ax];
      if (!Number.isFinite(v)) continue;
      const r = (this.ranges[ax] ??= { min: v, max: v });
      if (v < r.min) r.min = v;
      if (v > r.max) r.max = v;
    }
  }

  result() {
    return JSON.parse(JSON.stringify(this.ranges));
  }
}

/** Znormalizowane kanały → wspólny interfejs getState() (Mode 2). */
export function channelsToState(norm) {
  return {
    roll: norm[MODE2.roll] ?? 0,
    pitch: norm[MODE2.pitch] ?? 0,
    yaw: norm[MODE2.yaw] ?? 0,
    throttle: norm[MODE2.throttle] ?? 0,
    gimbal: norm[MODE2.gimbal] ?? 0,
  };
}
