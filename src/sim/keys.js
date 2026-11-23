// Klawisze symulatora (poza sterowaniem dronem): C – kamera, T – pozycja F, 1/2/3 – przełącznik trybów.
// Logika bez DOM, żeby dało się ją sprawdzić w testach (src/sim/app.js tylko podaje akcje).

import { hasShortcutModifier } from '../input/keyboard.js';

/**
 * Obsługuje jedno zdarzenie keydown. Zwraca true, gdy klawisz został obsłużony (wtedy `e.preventDefault()`
 * i `e.stopPropagation()` – klawisz nie trafia do KeyboardSource).
 * - zdarzenia z Cmd / Ctrl / Alt są ignorowane i nie są blokowane (skróty przeglądarki działają);
 * - pole tekstowe (`typing`) – ignorowane;
 * - powtórzenie przy przytrzymaniu (`e.repeat`) jest blokowane, ale nie zmienia stanu ponownie.
 * @param {object} e – zdarzenie (code, repeat, metaKey, ctrlKey, altKey, preventDefault, stopPropagation)
 * @param {Record<string, () => void>} actions – kod klawisza → akcja
 * @param {boolean} [typing]
 */
export function handleSimKey(e, actions, typing = false) {
  if (typing || hasShortcutModifier(e)) return false;
  const action = Object.hasOwn(actions, e.code) ? actions[e.code] : null;
  if (!action) return false;
  e.stopPropagation();
  e.preventDefault();
  if (!e.repeat) action();
  return true;
}
