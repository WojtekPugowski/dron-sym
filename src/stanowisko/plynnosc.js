// Pomiar płynności (bez DOM i bez zegara – czas klatki podaje wywołujący) i stały tor kamery.
import { PROGI } from './progi.js';

const P = PROGI.plynnosc;
const doDziesiatych = (x) => Math.round(x * 10) / 10;

/** Ocena z wartości zaokrąglonej do 0,1 – tej samej, którą widać na stronie. */
export const ocenPlynnosc = (klS) => (klS >= P.dobrzeKlS ? 'dobrze' : klS >= P.wystarczyKlS ? 'wystarczajaco' : 'do-poprawy');

/** 95. percentyl metodą najbliższej rangi. */
export function percentyl95(wartosci) {
  const s = [...wartosci].sort((a, b) => a - b);
  return s[Math.ceil(s.length * 0.95) - 1];
}

export class PomiarPlynnosci {
  constructor() {
    this.start = null;
    this.poprzednia = null;
    this.czasy = [];
  }

  /** Kolejna klatka, czas [ms]. Zwraca true, gdy pomiar jest skończony. */
  klatka(t) {
    this.start ??= t;
    // liczą się tylko klatki, które w całości przypadają po rozgrzewce
    if (this.poprzednia !== null && this.poprzednia - this.start >= P.rozgrzewkaMs) this.czasy.push(t - this.poprzednia);
    this.poprzednia = t;
    return t - this.start >= P.czasMs && this.czasy.length > 0;
  }

  /** { stan, klS, p95Ms } – średnia = liczba klatek / łączny czas. */
  wynik() {
    const suma = this.czasy.reduce((a, b) => a + b, 0);
    const klS = doDziesiatych((this.czasy.length * 1000) / suma);
    return { stan: ocenPlynnosc(klS), klS, p95Ms: doDziesiatych(percentyl95(this.czasy)) };
  }
}

/** Stały tor: okrąg wokół placu z pachołkami, przodem do środka. ILUSTRACYJNE – tylko obciążenie obrazu, nie tor ćwiczenia. */
const TOR = Object.freeze({ x: 0, z: -15, promienM: 16, wysokoscM: 5, okresMs: 20_000 });
export const TOR_GIMBAL_DEG = -15;

/** Położenie drona z kamerą po czasie t [ms] – w postaci, którą przyjmują updateDrone (scene.js) i CameraRig. */
export function polozenieNaTorze(t) {
  const kat = (2 * Math.PI * t) / TOR.okresMs;
  const dx = TOR.promienM * Math.sin(kat);
  const dz = TOR.promienM * Math.cos(kat);
  const heading = (Math.atan2(-dx, dz) * 180) / Math.PI; // do środka: kurs 0 = północ (−z)
  return { pos: { x: TOR.x + dx, y: TOR.wysokoscM, z: TOR.z + dz }, heading, tilt: { pitch: 0, roll: 0 }, landed: false };
}
