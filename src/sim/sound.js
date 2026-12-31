// Dźwięk drona (P12, część 3): synteza Web Audio według szkicu docs/szkice/ekran-lotu-4t.html (brzmienie zaakceptowane
// przez Wojtka), bez plików dźwiękowych. Wszystkie liczby ILUSTRACYJNE (umowne brzmienie, nie dane drona).
// Parametry liczą funkcje bez Web Audio (soundLoad, soundParams). Tylko prezentacja – poza SIM_PATHS, bez wpływu na
// model, dziennik i ocenę. Brak Web Audio albo błąd dźwięku nie przerywa działania symulatora.

export const DEFAULT_VOLUME = 60;

const clamp01 = (v) => (v > 1 ? 1 : v > 0 ? v : 0); // NaN → 0

/**
 * Obciążenie silników 0…1 – zależy od gazu i prędkości poziomej; na ziemi 0 (bieg jałowy).
 * @param {{ airborne: boolean, throttle?: number, speed?: number }} o – gaz −1…1, prędkość [m/s]
 */
export const soundLoad = ({ airborne, throttle = 0, speed = 0 }) => (airborne ? clamp01(0.35 + throttle * 0.45 + speed * 0.05) : 0);

/**
 * @param {{ rpm: number, load?: number, volume?: number }} o – rpm i load 0…1, volume 0…100
 * @returns {{ freqHz: number, lowpassHz: number, noiseGain: number, gain: number }}
 */
export function soundParams({ rpm, load = 0, volume = DEFAULT_VOLUME }) {
  const r = clamp01(rpm);
  const l = clamp01(load);
  return {
    freqHz: 35 + r * 105 + l * 45,
    lowpassHz: 400 + r * 900 + l * 900,
    noiseGain: r * r * (0.05 + l * 0.09),
    gain: Math.min(1, r * 1.4) * clamp01(volume / 100) * (0.65 + l * 0.35),
  };
}

/** Cztery wirniki lekko rozstrojone: [mnożnik częstotliwości, fala, głośność]. */
const VOICES = [[1, 'sawtooth', 0.5], [1.013, 'sawtooth', 0.5], [0.988, 'sawtooth', 0.5], [1.024, 'triangle', 0.7], [2.01, 'triangle', 0.45], [4.03, 'sine', 0.12]];

function buildGraph(c) {
  const out = c.createGain(), mix = c.createGain(), lowpass = c.createBiquadFilter(), comp = c.createDynamicsCompressor();
  out.gain.value = 0;
  mix.gain.value = 0.16;
  lowpass.type = 'lowpass';
  lowpass.frequency.value = 900;
  mix.connect(lowpass).connect(out).connect(comp).connect(c.destination);
  const voices = VOICES.map(([k, type, level]) => {
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = type;
    g.gain.value = level;
    osc.connect(g).connect(mix);
    osc.start();
    return [osc, k];
  });
  // szum powietrza – dźwięk, poza symulacją (Math.random dozwolony)
  const buffer = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const noise = c.createBufferSource(), band = c.createBiquadFilter(), noiseGain = c.createGain();
  noise.buffer = buffer;
  noise.loop = true;
  band.type = 'bandpass';
  band.frequency.value = 1400;
  band.Q.value = 0.6;
  noiseGain.gain.value = 0;
  noise.connect(band).connect(noiseGain).connect(out);
  noise.start();
  return { out, lowpass, voices, noiseGain };
}

export class DroneSound {
  /** @param {{ AudioContextClass?: Function, doc?: Document }} [o] */
  constructor({ AudioContextClass = globalThis.AudioContext ?? globalThis.webkitAudioContext, doc = globalThis.document } = {}) {
    this.AudioContextClass = AudioContextClass;
    this.doc = doc;
    this.context = null;
    this.graph = null;
    this.failed = false;
    // karta w tle – cisza (pętla klatek stoi, więc dźwięk trzeba zatrzymać tutaj)
    doc?.addEventListener?.('visibilitychange', () => (doc.hidden ? this._switch('suspend') : this._switch('resume')));
  }

  /** Po kliknięciu albo klawiszu (wymóg przeglądarki): tworzy i wznawia dźwięk. */
  unlock() {
    if (this.failed || !this.AudioContextClass) return;
    try {
      if (!this.context) {
        this.context = new this.AudioContextClass();
        this.graph = buildGraph(this.context);
      }
    } catch (e) {
      this._fail(e);
      return;
    }
    if (!this.doc?.hidden && this.context.state === 'suspended') this._switch('resume');
  }

  /** Co klatkę. */
  update({ rpm, load, volume }) {
    if (this.failed || !this.graph) return;
    try {
      const p = soundParams({ rpm, load, volume });
      const t = this.context.currentTime;
      const { out, lowpass, voices, noiseGain } = this.graph;
      for (const [osc, k] of voices) osc.frequency.setTargetAtTime(p.freqHz * k, t, 0.05);
      lowpass.frequency.setTargetAtTime(p.lowpassHz, t, 0.06);
      noiseGain.gain.setTargetAtTime(p.noiseGain, t, 0.08);
      out.gain.setTargetAtTime(p.gain, t, 0.05);
    } catch (e) {
      this._fail(e);
    }
  }

  _switch(method) {
    try {
      this.context?.[method]()?.catch?.(() => {});
    } catch (e) {
      this._fail(e);
    }
  }

  _fail(e) {
    this.failed = true;
    console.warn('Dźwięk niedostępny – symulator działa bez dźwięku.', e);
    try {
      this.context?.close?.()?.catch?.(() => {});
    } catch {
      /* ignoruj */
    }
    this.graph = null;
  }
}
