// Wspólna warstwa wejścia (P4 etap 1): łączenie stanu urządzenia (pilot USB, pad, klawiatura) ze stanem ekranu
// (przyciski ekranowe). Bez DOM.
//
// Wynik: {roll, pitch, yaw, throttle, gimbal, zoom} – wartości −1…1, bez NaN.
//   - drążki i gimbal – wyłącznie z urządzenia,
//   - zoom – z urządzenia i z ekranu: wygrywa wartość większa co do modułu (decyzja z 24.11.2026, pyt. 17);
//     przy równym module – ekran.

import { LOGICAL_AXES } from './mapping.js';

const norm = (v) => {
  if (!Number.isFinite(v) || v === 0) return 0; // −0 i NaN → 0
  return v > 1 ? 1 : v < -1 ? -1 : v;
};

/** Większa co do modułu; przy równym module – `b`. */
const largerMagnitude = (a, b) => (Math.abs(a) > Math.abs(b) ? a : b);

/**
 * @param {object} [device] – getState() źródła wejścia (brak pola → 0)
 * @param {{ zoom?: number }} [screen] – stan przycisków ekranowych
 */
export function combineInputs(device = {}, screen = {}) {
  const out = {};
  for (const k of LOGICAL_AXES) out[k] = norm(device?.[k]);
  out.zoom = largerMagnitude(out.zoom, norm(screen?.zoom));
  return out;
}
