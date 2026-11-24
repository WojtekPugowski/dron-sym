// Powiększenie (zoom) kamery gimbala (P4 etap 3) – poza stanem symulacji i poza skrótem stanu (jak gimbal):
// liczone w każdym kroku symulacji po gimbalu (src/sim/session.js), wyłącznie z osi `zoom` strumienia `inputs`,
// więc odtwarzanie odtwarza widok kamery (decyzja P1 nr 8).
//
// Tryb „prędkość” (jedyny – decyzja z 24.11.2026, pyt. 7): pełne wychylenie osi = ×2 na sekundę (ILUSTRACYJNE),
// krotność mnożona w każdym kroku przez exp(oś · ln 2 · podwojenia/s · dt), przycięta do zakresu profilu
// [1, zoomMax]. Profil bez zoomu (zoomMax ≤ 1, np. „Mini4” – do uzupełnienia) – stałe 1×.
//
// Determinizm (decyzja z 23.11.2026): tylko dmath (exp) i działania podstawowe – wynik bitowo ten sam w Chrome i Node.
// Bez zegara i bez DOM. Przeliczenie krotności na obiektyw i FOV – renderowanie (src/sim/optics.js).

import { exp } from './core/dmath.js';

/** ln 2 – stała literalna (podwojenie krotności). */
const LN2 = 0.6931471805599453;

export class ZoomController {
  /**
   * @param {{ zoomMax: number, zoomDoublingsPerS: number }} camera – profile[id].camera (src/profiles.js)
   */
  constructor(camera) {
    this.max = Number.isFinite(camera?.zoomMax) && camera.zoomMax > 1 ? camera.zoomMax : 1;
    this.rateLn = (Number.isFinite(camera?.zoomDoublingsPerS) ? camera.zoomDoublingsPerS : 0) * LN2;
    /** Krotność powiększenia (1 = bez powiększenia); start każdej sesji – 1×. */
    this.factor = 1;
  }

  /** Zoom dostępny w profilu. */
  get enabled() {
    return this.max > 1;
  }

  /**
   * Jeden krok: `input` – oś zoomu −1…1 (+ przybliża), `dt` – krok symulacji [s]. Zwraca krotność.
   */
  update(input, dt) {
    if (!this.enabled || input === 0 || !Number.isFinite(input)) return this.factor;
    const v = input > 1 ? 1 : input < -1 ? -1 : input;
    let f = this.factor * exp(v * this.rateLn * dt);
    if (f > this.max) f = this.max;
    if (f < 1) f = 1;
    this.factor = f;
    return f;
  }
}
