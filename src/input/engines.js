// Silniki: rozruch kombinacją drążków i zatrzymanie (P12, część 3) – dla pada i pilota USB. Bez DOM i bez zegara
// (czas z długości klatki). Poza SIM_PATHS: blokada działa w warstwie wejścia, przed session.advance, więc model lotu
// i format dziennika bez zmian – dziennik zapisuje wejście po blokadzie i odtwarza się jak dotąd.
//
// Kombinacje (instr. s. 22, odczyt z rysunków – docs/wiedza/start-ladowanie.md), Mode 2: oba drążki w dół i do środka
// (gaz w dół + obrót w prawo, pochylenie w tył + przechylenie w lewo) albo oba w dół i na zewnątrz.
// Klawiatura i scenariusze lotu nie używają tego modułu (decyzja Wojtka, 31.12.2026).

/** Rozruch: próg wychylenia w każdej z czterech osi i czas przytrzymania – ILUSTRACYJNE. */
export const ENGINE_START = Object.freeze({ threshold: 0.6, holdS: 1 });
/** Zatrzymanie: gaz poniżej progu przez czas; `neutral` – gaz „wrócił do środka” – ILUSTRACYJNE. */
export const ENGINE_STOP = Object.freeze({ throttle: -0.5, holdS: 1, neutral: -0.2 });

const EPS = 1e-9; // suma długości klatek

/** Czy drążki są w jednej z dwóch kombinacji rozruchu. */
export function isStartCombo({ roll = 0, pitch = 0, yaw = 0, throttle = 0 } = {}) {
  const t = ENGINE_START.threshold;
  if (!(throttle < -t && pitch < -t)) return false;
  return (yaw > t && roll < -t) || (yaw < -t && roll > t); // do środka albo na zewnątrz
}

/** Silniki wyłączone: gaz co najwyżej 0, więc sam gaz w górę nie startuje (próg startu modelu 0,5). */
const blocked = (frame) => ({ ...frame, throttle: Math.min(frame.throttle ?? 0, 0) });

export class EngineGate {
  constructor() {
    this.off();
  }

  /** Silniki wyłączone: nowa sesja (reset), rozbicie, zmiana źródła wejścia, utrata połączenia na ziemi. */
  off() {
    this.running = false;
    this.held = 0; // czas przytrzymania kombinacji [s]
    this.stopHeld = 0; // czas gazu w dół przy pracujących silnikach [s]
    this.neutral = true; // gaz był w środku od ostatniego rozruchu / zatrzymania
  }

  /** Postęp rozruchu 0…1 (pasek na pasku stanu). */
  get progress() {
    return this.running ? 0 : Math.min(1, this.held / ENGINE_START.holdS);
  }

  /**
   * Jedna klatka: aktualizuje stan i zwraca wejście dla symulacji.
   * @param {object} frame – getState() kontrolera (prawdziwe położenie drążków; nie jest zmieniane)
   * @param {number} dt – długość klatki [s]
   * @param {{ landed: boolean, crashed?: boolean, connected?: boolean, locked?: boolean }} state – `locked`: start
   *   zablokowany (zajęcia zamknięte): na ziemi silniki wyłączone i bez rozruchu, w locie bez wpływu
   */
  update(frame, dt, { landed, crashed = false, connected = true, locked = false }) {
    if (crashed) {
      this.off();
      return blocked(frame);
    }
    if (!landed) { // w locie silniki pracują, blokada nie wpływa na lot
      this.running = true;
      this.held = this.stopHeld = 0;
      this.neutral = true; // po przyziemieniu gaz w dół liczy się od razu (instr. s. 22, sposób 1)
      return frame;
    }
    if (!connected || locked) {
      this.off();
      return blocked(frame);
    }
    const throttle = frame.throttle ?? 0;
    const step = Math.max(dt, 0);
    if (throttle >= ENGINE_STOP.neutral) this.neutral = true;
    if (this.running) {
      this.stopHeld = this.neutral && throttle < ENGINE_STOP.throttle ? this.stopHeld + step : 0;
      if (this.stopHeld >= ENGINE_STOP.holdS - EPS) {
        this.off();
        this.neutral = false; // ta sama kombinacja nie włącza silników od razu z powrotem
      }
    } else {
      this.held = this.neutral && isStartCombo(frame) ? this.held + step : 0;
      if (this.held >= ENGINE_START.holdS - EPS) {
        this.running = true;
        this.held = 0;
        this.neutral = false; // ta sama kombinacja nie wyłącza silników od razu
      }
    }
    return this.running ? frame : blocked(frame);
  }
}
