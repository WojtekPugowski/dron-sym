// Mapowanie kontrolera (P4 etap 1): ControllerMapping (docs/architektura-fizyki.md §2.3) – zastosowanie do stanu
// z Gamepad API oraz odczyt i zapis w localStorage. Bez DOM; bez osi wpisanych na stałe (decyzja z 21.11.2026) –
// każde przypisanie pochodzi z kreatora (src/input/mappingWizard.js).
//
// Wiązanie osi logicznej (roll, pitch, yaw, throttle, gimbal, zoom):
//   { type: 'axis', index, invert, min, center, max }  – oś analogowa urządzenia,
//   { type: 'pair', plus: Element, minus: Element }    – para elementów: wartość = plus − minus
//                                                        (spusty analogowe lub cyfrowe, krzyżak, przyciski),
//   Element = { kind: 'button', index } | { kind: 'axis', index, rest, full }  (wartość 0…1).
// Strefa martwa (`deadzone`) – całe mapowanie (domyślnie 5%, ILUSTRACYJNE), opcjonalnie osobno dla osi.
//
// Identyfikator urządzenia z Gamepad API (`gamepad.id`, zwykle z nazwą producenta) jest WYŁĄCZNIE częścią klucza
// w localStorage – nie ma go w obiekcie mapowania, w interfejsie ani w eksporcie (decyzja z 24.11.2026).

/** Numer schematu zapisanego mapowania; inny numer → mapowanie odrzucone (trzeba uruchomić kreator ponownie). */
export const MAPPING_SCHEMA = 1;

/** Przedrostek klucza w localStorage; pełny klucz = przedrostek + identyfikator urządzenia. */
export const STORAGE_PREFIX = 'dron-sym.mapping.v1:';

/** Osie logiczne – jak getState() źródeł wejścia (Mode 2) + zoom. */
export const LOGICAL_AXES = Object.freeze(['roll', 'pitch', 'yaw', 'throttle', 'gimbal', 'zoom']);

/** Osie wymagane w każdym mapowaniu (drążki); gimbal i zoom – opcjonalne. */
export const REQUIRED_AXES = Object.freeze(['roll', 'pitch', 'yaw', 'throttle']);

/**
 * Akcje przycisków pada (opcjonalne): pozycje przełącznika 1 / 2 / 3, pozycja F (T/A), następna kamera –
 * odpowiedniki klawiszy 1 / 2 / 3, T, C. Obsługa w interfejsie – P4 etap 2.
 */
export const ACTIONS = Object.freeze(['switch1', 'switch2', 'switch3', 'fPosition', 'camera']);

/** Strefa martwa domyślna – ILUSTRACYJNE (wartość z 1.0.0, bez źródła). */
export const DEFAULT_DEADZONE = 0.05;

/** Dozwolona strefa martwa: 0 ≤ dz ≤ MAX_DEADZONE – ILUSTRACYJNE. */
export const MAX_DEADZONE = 0.5;

/** Próg wciśnięcia elementu przypisanego do akcji (0…1) – ILUSTRACYJNE. */
export const ACTION_THRESHOLD = 0.5;

const ZERO = Object.freeze({ roll: 0, pitch: 0, yaw: 0, throttle: 0, gimbal: 0, zoom: 0 });

/** Stan zerowy wszystkich osi logicznych (nowy obiekt). */
export const zeroState = () => ({ ...ZERO });

const clamp1 = (v) => (v > 1 ? 1 : v < -1 ? -1 : v);
const clamp01 = (v) => (v > 1 ? 1 : v < 0 ? 0 : v);
const fin = (v) => (Number.isFinite(v) ? v : 0);

/** Strefa martwa z przeskalowaniem (bez skoku na granicy strefy). */
export function applyDeadzone(v, dz) {
  const a = Math.abs(v);
  if (a <= dz) return 0;
  return (Math.sign(v) * (a - dz)) / (1 - dz);
}

/**
 * Migawka stanu urządzenia: zwykłe tablice liczb (osie −1…1, przyciski 0…1). Przyjmuje obiekt z Gamepad API
 * albo gotową migawkę. Brak urządzenia → null.
 */
export function snapshotPad(pad) {
  if (!pad) return null;
  return {
    axes: Array.from(pad.axes ?? [], (v) => fin(v)),
    buttons: Array.from(pad.buttons ?? [], (b) => fin(typeof b === 'number' ? b : (b?.value ?? (b?.pressed ? 1 : 0)))),
  };
}

/** Wartość elementu 0…1 (przycisk albo oś liczona od położenia spoczynkowego do pełnego wychylenia). */
export function elementValue(el, snap) {
  if (el.kind === 'button') return clamp01(fin(snap.buttons[el.index]));
  const span = el.full - el.rest;
  if (span === 0) return 0;
  return clamp01((fin(snap.axes[el.index]) - el.rest) / span);
}

/** Oś analogowa: min/środek/max → −1…1, z odwróceniem. */
export function axisValue(b, snap) {
  const v = fin(snap.axes[b.index]);
  let x = 0;
  if (v >= b.center) x = b.max > b.center ? (v - b.center) / (b.max - b.center) : 0;
  else x = b.center > b.min ? (v - b.center) / (b.center - b.min) : 0;
  x = clamp1(x);
  return b.invert ? -x : x;
}

function bindingValue(b, snap) {
  if (b.type === 'axis') return axisValue(b, snap);
  return clamp1(elementValue(b.plus, snap) - elementValue(b.minus, snap));
}

/**
 * Stan osi logicznych z mapowania: {roll, pitch, yaw, throttle, gimbal, zoom}. Oś bez przypisania → 0.
 * Bez mapowania albo bez urządzenia → stan zerowy.
 */
export function applyMapping(mapping, pad) {
  const snap = snapshotPad(pad);
  const out = zeroState();
  if (!mapping || !snap) return out;
  for (const k of LOGICAL_AXES) {
    const b = mapping.axes[k];
    if (!b) continue;
    const dz = b.deadzone ?? mapping.deadzone;
    const v = applyDeadzone(bindingValue(b, snap), dz);
    out[k] = v === 0 ? 0 : v; // bez −0
  }
  return out;
}

/** Akcje wciśnięte w tej migawce: { switch1: true, … } (tylko wciśnięte). */
export function readActions(mapping, pad) {
  const snap = snapshotPad(pad);
  const out = {};
  if (!mapping || !snap) return out;
  for (const a of ACTIONS) {
    const el = mapping.buttons[a];
    if (el && elementValue(el, snap) >= ACTION_THRESHOLD) out[a] = true;
  }
  return out;
}

// ---------- walidacja ----------

const isIndex = (i) => Number.isInteger(i) && i >= 0;
const isDz = (d) => Number.isFinite(d) && d >= 0 && d <= MAX_DEADZONE;

function checkElement(el, where) {
  if (!el || typeof el !== 'object') return `${where}: brak elementu`;
  if (el.kind === 'button') return isIndex(el.index) ? null : `${where}: nieprawidłowy indeks przycisku`;
  if (el.kind === 'axis') {
    if (!isIndex(el.index)) return `${where}: nieprawidłowy indeks osi`;
    if (!Number.isFinite(el.rest) || !Number.isFinite(el.full) || el.rest === el.full)
      return `${where}: nieprawidłowy zakres osi (spoczynek / pełne wychylenie)`;
    return null;
  }
  return `${where}: nieznany rodzaj elementu`;
}

function checkBinding(b, name) {
  if (!b || typeof b !== 'object') return `${name}: brak przypisania`;
  if (b.deadzone !== undefined && !isDz(b.deadzone)) return `${name}: nieprawidłowa strefa martwa`;
  if (b.type === 'axis') {
    if (!isIndex(b.index)) return `${name}: nieprawidłowy indeks osi`;
    if (typeof b.invert !== 'boolean') return `${name}: brak pola „invert”`;
    if (![b.min, b.center, b.max].every(Number.isFinite) || !(b.min < b.center && b.center < b.max))
      return `${name}: zakres osi musi spełniać min < środek < max`;
    return null;
  }
  if (b.type === 'pair') return checkElement(b.plus, `${name} (+)`) ?? checkElement(b.minus, `${name} (−)`);
  return `${name}: nieznany rodzaj przypisania`;
}

/**
 * Sprawdza mapowanie. Zwraca { ok: true, mapping } (kopia bez pól spoza schematu, m.in. bez identyfikatora
 * urządzenia) albo { ok: false, przyczyna } (po polsku).
 */
export function validateMapping(m) {
  if (!m || typeof m !== 'object') return { ok: false, przyczyna: 'mapowanie musi być obiektem' };
  if (m.schema !== MAPPING_SCHEMA)
    return { ok: false, przyczyna: `nieobsługiwany schemat mapowania: ${m.schema} (obsługiwany: ${MAPPING_SCHEMA})` };
  if (!isDz(m.deadzone)) return { ok: false, przyczyna: 'nieprawidłowa strefa martwa' };
  if (!m.axes || typeof m.axes !== 'object') return { ok: false, przyczyna: 'brak osi' };
  const axes = {};
  for (const k of LOGICAL_AXES) {
    if (m.axes[k] === undefined || m.axes[k] === null) {
      if (REQUIRED_AXES.includes(k)) return { ok: false, przyczyna: `${k}: brak przypisania` };
      continue;
    }
    const err = checkBinding(m.axes[k], k);
    if (err) return { ok: false, przyczyna: err };
    axes[k] = structuredClone(m.axes[k]);
  }
  const buttons = {};
  for (const a of ACTIONS) {
    const el = m.buttons?.[a];
    if (el === undefined || el === null) continue;
    const err = checkElement(el, a);
    if (err) return { ok: false, przyczyna: err };
    buttons[a] = structuredClone(el);
  }
  const kind = typeof m.kind === 'string' ? m.kind : 'pad';
  const createdAt = typeof m.createdAt === 'string' ? m.createdAt : null;
  return { ok: true, mapping: { schema: MAPPING_SCHEMA, kind, deadzone: m.deadzone, axes, buttons, createdAt } };
}

// ---------- localStorage ----------

const defaultStorage = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // dostęp do localStorage może rzucić wyjątek (np. zablokowane ciasteczka)
  }
};

/** Klucz w localStorage dla urządzenia (identyfikator tylko tutaj – nie trafia do interfejsu). */
export const storageKey = (deviceId) => STORAGE_PREFIX + String(deviceId);

/** Odczyt mapowania urządzenia. Brak, uszkodzony JSON, inny schemat albo błąd storage → null. */
export function loadMapping(deviceId, storage = defaultStorage()) {
  if (!storage || deviceId === null || deviceId === undefined) return null;
  try {
    const text = storage.getItem(storageKey(deviceId));
    if (text === null || text === undefined) return null;
    const r = validateMapping(JSON.parse(text));
    return r.ok ? r.mapping : null;
  } catch {
    return null;
  }
}

/** Zapis mapowania urządzenia. Zwraca { ok, przyczyna? }; nie rzuca wyjątku. */
export function saveMapping(deviceId, mapping, storage = defaultStorage()) {
  const r = validateMapping(mapping);
  if (!r.ok) return r;
  if (!storage) return { ok: false, przyczyna: 'brak dostępu do pamięci przeglądarki (localStorage)' };
  try {
    storage.setItem(storageKey(deviceId), JSON.stringify(r.mapping));
    return { ok: true };
  } catch (err) {
    return { ok: false, przyczyna: `nie udało się zapisać mapowania: ${err?.message ?? err}` };
  }
}

/** Usunięcie mapowania urządzenia. Zwraca { ok, przyczyna? }; nie rzuca wyjątku. */
export function removeMapping(deviceId, storage = defaultStorage()) {
  if (!storage) return { ok: false, przyczyna: 'brak dostępu do pamięci przeglądarki (localStorage)' };
  try {
    storage.removeItem(storageKey(deviceId));
    return { ok: true };
  } catch (err) {
    return { ok: false, przyczyna: `nie udało się usunąć mapowania: ${err?.message ?? err}` };
  }
}

/** Eksport mapowania do tekstu JSON – bez identyfikatora urządzenia (tylko pola schematu). */
export function exportMapping(mapping) {
  const r = validateMapping(mapping);
  if (!r.ok) throw new Error(`Nie można wyeksportować mapowania: ${r.przyczyna}`);
  return JSON.stringify(r.mapping);
}
