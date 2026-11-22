// Zegar stałokrokowy: akumulator czasu klatki oddzielony od symulacji.
// Czas klatki pochodzi z warstwy renderowania; symulacja zna wyłącznie numer kroku (tick).

export class FixedStepClock {
  /**
   * @param {{ hz: number, maxFrameDt: number }} o – maxFrameDt [s]: po dłuższej przerwie nie nadrabiamy więcej
   */
  constructor({ hz, maxFrameDt }) {
    if (!(hz > 0)) throw new Error('Częstotliwość kroku musi być dodatnia');
    this.hz = hz;
    this.dt = 1 / hz;
    this.maxFrameDt = maxFrameDt;
    this._acc = 0;
  }

  /** Dodaje czas klatki [s]; zwraca liczbę kroków do wykonania. */
  advance(frameDt) {
    this._acc += Math.min(Math.max(Number.isFinite(frameDt) ? frameDt : 0, 0), this.maxFrameDt);
    let n = 0;
    while (this._acc >= this.dt - 1e-9) {
      this._acc -= this.dt;
      n++;
    }
    return n;
  }

  /** Część kroku pozostała w akumulatorze (0…1) – do interpolacji przy renderowaniu. */
  get alpha() {
    return this._acc / this.dt;
  }

  reset() {
    this._acc = 0;
  }
}
