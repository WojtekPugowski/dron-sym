// Rozłączenie kontrolera w locie (P12, część 4) – dla pada i pilota USB. Bez DOM i bez zegara. Poza SIM_PATHS: blokada
// działa w warstwie wejścia, przed session.advance (jak engines.js), więc model lotu i format dziennika bez zmian –
// dziennik zapisuje wejście po blokadzie.
//
// Utrata połączenia w locie → drążki, gimbal i zoom kontrolera na 0 (zawis). Po ponownym połączeniu sterowanie wraca
// dopiero, gdy wszystkie cztery osie drążków są blisko środka. Na ziemi moduł nic nie zmienia.

import { zeroState } from './mapping.js';

/** „Blisko środka”: największe wychylenie każdej z czterech osi – ILUSTRACYJNE. */
export const RECONNECT_CENTER = 0.15;

const AXES = ['roll', 'pitch', 'yaw', 'throttle'];
export const sticksCentered = (frame) => AXES.every((a) => Math.abs(frame[a] ?? 0) <= RECONNECT_CENTER);

export class LinkGuard {
  constructor() {
    this.reset();
  }

  /** Kasuje stan: nowa sesja (reset), zmiana źródła wejścia, rozbicie. */
  reset() {
    this.lost = false;
  }

  /**
   * Jedna klatka: aktualizuje stan i zwraca wejście dla symulacji.
   * @param {object} frame – getState() kontrolera (nie jest zmieniane)
   * @param {{ landed: boolean, crashed?: boolean, ready?: boolean }} state – `ready`: kontroler połączony i ma dane
   *   (pilot USB: po połączeniu dopiero od pierwszej nowej ramki drążków)
   */
  update(frame, { landed, crashed = false, ready = true }) {
    if (crashed) {
      this.reset();
      return frame;
    }
    if (!ready) {
      if (!landed) this.lost = true;
      return this.lost ? zeroState() : frame;
    }
    if (this.lost && !sticksCentered(frame)) return zeroState();
    this.lost = false;
    return frame;
  }
}
