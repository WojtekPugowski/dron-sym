// Pomoc testów (nie test): skryptowy „pilot” lecący w symulacji (bez przeglądarki) ćwiczenia obszaru szkoleniowego –
// zastępuje ręczne loty P17-5. Zamiast `autopilot.js` (src/scenarios) – tylko jego proste funkcje wychyleń:
// `ScenarioRun` jest związany ze scenariuszami P5 (obszar 1, lista profili, ziarno 1, brak gimbala), więc ten pilot jest
// pomocnikiem testowym i NIE trafia do src/. Plik nie należy do SIM_PATHS; wejście idzie do sesji jak z klawiatury
// (ramki `stepTick`, przełącznik F·T przez te same wywołania co klawisze 1 i T).
// Bez zegara i losowości: wszystko liczone z położenia i prędkości modelu; ziarno sesji jest stałe (parametr).
import { PROFILES } from '../../src/profiles.js';
import { FlightSession, sessionStartOptions } from '../../src/sim/session.js';
import { objectFileSha256 } from '../../src/areas/loader.js';
import { areaCollisionWorld } from '../../src/sim/areaSelect.js';
import { ExerciseSession } from '../../src/training/sesja.js';
import { cwiczeniaSha256 } from '../../src/training/cwiczenia.js';
import { sin as sinK, cos as cosK } from '../../src/sim/core/dmath.js';
import { exportLog } from '../../src/sim/core/flightLog.js';
import { bearingDeg } from '../../src/training/tor.js';
import { sat, sticksForVelocity, throttleTo, yawTo, holdAt, settledAt, KP_POS, HZ } from '../../src/scenarios/autopilot.js';

export { HZ };
export const SAVED_AT = '2026-12-08T12:00:00.000Z'; // stała metadana zapisu (bez zegara)
const SHA = await cwiczeniaSha256();
const OBJECT_SHA = await objectFileSha256('szkoleniowy'); // jak app.js: suma pliku pachołków trafia do nagłówka dziennika
const DEG = Math.PI / 180;

/** Pachołek K5 (środek okręgu ćw. 6–8) w układzie symulacji – z toru, nie z kodu: x = 0, z = −10 (ILUSTRACYJNE, szkoleniowy-pacholki.json). */
export const K5 = Object.freeze({ x: 0, z: -10 });

/**
 * Nowa sesja ćwiczenia jak w teście ręcznym: obszar szkoleniowy, profil „4T”, kontroler „klawiatura”; na ziemi
 * przełącznik w F (klawisz 1) i pozycja T (klawisz T) – „F·T – niska prędkość”, stosowane od pierwszego kroku.
 * `exerciseId: null` – lot swobodny (bez oceny).
 */
export function nowaSesja({ exerciseId, flightCategory = 'otwarta', seed = 1, wariant = null } = {}) {
  const session = new FlightSession({ profiles: PROFILES });
  const ex = new ExerciseSession({ session, cwiczeniaSha256: SHA });
  const options = sessionStartOptions({
    profileId: 'm4t', flightCategory, seed, areaId: 'szkoleniowy', world: areaCollisionWorld('szkoleniowy'), przeszkodySha256: OBJECT_SHA, controller: 'klawiatura',
  });
  const loop = ex.start(options, {}, { exerciseId, wariant });
  loop.setSwitch('F');
  const f = loop.setFPosition('T');
  if (!f.ok) throw new Error(`F·T: ${f.przyczyna}`);
  return new Pilot(session, ex);
}

export class Pilot {
  constructor(session, ex) {
    this.session = session;
    this.ex = ex;
    this.kroki = 0;
  }

  get m() {
    return this.session.loop.model;
  }

  get running() {
    return this.session.running;
  }

  /** Jeden krok sesji (po rozbiciu sesja jest zakończona – krok pomijany). */
  krok(frame) {
    if (!this.session.running) return false;
    this.session.stepTick(frame);
    this.kroki += 1;
    return true;
  }

  /** Dolot do punktu (x, y, z) i ustalenie się w nim (tolerancje ciasne – zatrzymanie w punkcie), potem zawis `holdS` s. */
  doPunktu(x, y, z, { heading = 0, vmax = 2, holdS = 0, tolPos = 0.15, maxS = 60 } = {}) {
    for (let n = 0; n < HZ * maxS && this.session.running; n++) {
      if (settledAt(this.m, x, y, z, { tolPos, heading, tolHeading: 1 })) break;
      this.krok(holdAt(this.m, x, y, z, { heading, vmax }));
    }
    this.zawis(holdS, { x, y, z, heading });
    return this;
  }

  /** Zawis `s` s w punkcie (domyślnie w bieżącym). */
  zawis(s, p = { x: this.m.pos.x, y: this.m.pos.y, z: this.m.pos.z, heading: this.m.heading }) {
    for (let n = 0; n < Math.round(s * HZ) && this.session.running; n++) this.krok(holdAt(this.m, p.x, p.y, p.z, { heading: p.heading }));
    return this;
  }

  /** Krótkie dotknięcie drążka: `krokow` kroków samego wychylenia (pitch / roll), gaz i kurs trzymane przy punkcie. */
  dotkniecie({ pitch = 0, roll = 0 }, krokow, y, heading) {
    for (let n = 0; n < krokow && this.session.running; n++) {
      this.krok({ pitch, roll, yaw: yawTo(this.m, heading), throttle: throttleTo(this.m, y) });
    }
    return this;
  }

  /**
   * Lot po okręgu wokół K5 (promień r, kurs stale na K5): punkt zadany jedzie po okręgu z prędkością obwodową `v`
   * od kąta `a0` do `a1` [rad] (a = 0 – punkt na południe od K5 = 4 m przed nim od strony pilota; rosnące a – przeciwnie do
   * ruchu wskazówek zegara, patrząc z góry). Wychylenia: prędkość z wyprzedzeniem (styczna) + KP · uchyb położenia;
   * kurs: kurs na K5 punktu zadanego + wyprzedzenie prędkości obrotu. `a1` poza zakresem toru – „lekko za punktem startu”.
   */
  okrag({ r = 4, v = 1, a0 = 0, a1, y = 2 } = {}) {
    const dir = a1 >= a0 ? 1 : -1;
    const w = (dir * v) / r; // prędkość kątowa [rad/s]
    const n = Math.ceil(Math.abs(a1 - a0) / (Math.abs(w) / HZ));
    for (let k = 1; k <= n && this.session.running; k++) {
      const a = a0 + (w * k) / HZ;
      const tx = K5.x + r * sinK(a), tz = K5.z + r * cosK(a);
      const vx = r * cosK(a) * w, vz = -r * sinK(a) * w;
      const m = this.m;
      const { pitch, roll } = sticksForVelocity(m, vx + KP_POS * (tx - m.pos.x), vz + KP_POS * (tz - m.pos.z));
      const hz = bearingDeg(K5.x - tx, K5.z - tz); // kurs na K5 (0° = północ)
      const yaw = sat(yawTo(m, hz) + (-w / DEG) / m.params.yawRateDeg); // wyprzedzenie: kurs na K5 maleje o w · 180/π na sekundę
      this.krok({ pitch, roll, yaw, throttle: throttleTo(m, y) });
    }
    return this;
  }

  /** Lądowanie w (x, z): dolot na ok. 1 m nad punktem, potem opadanie (gaz −1) z trzymaniem położenia, do przyziemienia. */
  laduj(x = 0, z = 0, { heading = 0 } = {}) {
    this.doPunktu(x, 1, z, { heading, tolPos: 0.2 });
    for (let n = 0; n < HZ * 30 && this.session.running && !this.m.landed; n++) {
      this.krok({ ...holdAt(this.m, x, 1, z, { heading }), throttle: -1 });
    }
    this.zawis(0.5);
    return this;
  }

  /** Start z ziemi i wzniesienie na wysokość `y` nad punktem (x, z) (pełny gaz na ziemi – jak klawisz W). */
  start(x = 0, y = 2, z = 0, { heading = 0 } = {}) {
    return this.doPunktu(x, y, z, { heading, tolPos: 0.15 });
  }

  /** Koniec sesji jak przycisk Reset → dziennik (stała metadana zapisu) jako tekst pliku. */
  zapis() {
    const log = this.session.running ? this.session.finish({ savedAt: SAVED_AT, przyczyna: 'reset' }) : this.session.logs[0];
    return { log, text: exportLog(log, { savedAt: SAVED_AT }) }; // tekst pliku jak z __sim.logJson(0)
  }
}
