// Akcje przycisków pada (P4 etap 2): wykrywanie nowych naciśnięć. Bez DOM.
//
// Jedno naciśnięcie = jedna akcja: akcja uruchamia się na zboczu narastającym, przytrzymanie nie powtarza jej.
// Akcje wykonuje się TYMI SAMYMI funkcjami co klawisze 1 / 2 / 3, T, C (src/sim/keys.js – createSimActions),
// więc obowiązują te same reguły i te same polecenia pętli (strumienie `settings` / `events` dziennika);
// nie zmienia się InputFrame.buttons ani format dziennika (decyzja z 24.11.2026).

import { ACTIONS } from './mapping.js';

export class ActionTracker {
  constructor() {
    this.prev = null;
  }

  /** Brak pada, brak mapowania albo kreator w toku: zapomina stan (po powrocie wciśnięte przyciski nie uruchomią akcji). */
  reset() {
    this.prev = null;
  }

  /**
   * @param {Record<string, boolean>|null} actions – wynik GamepadSource.getActions(); null = brak źródła
   * @returns {string[]} akcje, które właśnie zostały wciśnięte (w kolejności ACTIONS)
   */
  update(actions) {
    if (!actions) {
      this.prev = null;
      return [];
    }
    if (this.prev === null) {
      this.prev = { ...actions }; // pierwsza migawka: przyciski już wciśnięte nie uruchamiają akcji
      return [];
    }
    const fired = ACTIONS.filter((a) => actions[a] && !this.prev[a]);
    this.prev = { ...actions };
    return fired;
  }
}

/** Uruchamia akcje wg tabeli funkcji; nieznane akcje są pomijane. Zwraca liczbę wykonanych. */
export function runActions(fired, handlers) {
  let n = 0;
  for (const a of fired) {
    if (typeof handlers[a] === 'function') {
      handlers[a]();
      n += 1;
    }
  }
  return n;
}
