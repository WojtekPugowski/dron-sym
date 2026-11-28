// Scenariusze lotu (P5, 28.11.2026) – prosty autopilot i wykonawca faz. POZA SIM_PATHS (tools/model-revision.mjs):
// scenariusz jest tylko źródłem wejścia (jak klawiatura), nie częścią modelu – nie zmienia rewizji modelu ani formatu
// dziennika. Wejście scenariusza trafia do dziennika jako zwykłe `inputs`, a polecenia przełącznika – tymi samymi
// wywołaniami co klawisze 1 / 2 / 3 (strumień `settings`), więc odtwarzanie (replay, P5-11) nie potrzebuje tego modułu.
//
// - Bez DOM, bez zegara, bez Math.random. Wychylenia liczone wyłącznie z położenia i prędkości modelu (+ − × ÷,
//   Math.sqrt, Math.abs, Math.min, Math.max, sin / cos z dmath) – ten sam wynik bitowo w Chrome i Node.
// - Współrzędne: układ symulacji (jak __sim.model.pos): x – wschód, y – w górę (0 = grunt w punkcie startu), z – południe.
// - Sterowanie: drążek zadaje prędkość (model pozycyjny, flightModel.js), więc autopilot zadaje prędkość proporcjonalną
//   do uchybu położenia (wzmocnienie KP – ILUSTRACYJNE, dobrane do τ hamowania 0,5 s: tłumienie krytyczne) i przelicza ją
//   na wychylenia w osiach drona. Nasycenie do ±1.
// - Wykonawca (ScenarioRun) – jeden krok = jedna ramka wejścia dla FlightSession.stepTick; w aplikacji – w czasie
//   rzeczywistym (120 Hz, FixedStepClock pętli), w Node – w pętli bez czekania. Po rozbiciu (sesja zakończona) faza
//   `poRozbiciu` woła bezpośrednio model.step (model zamrożony – kontrola, że drążki nic nie zmieniają; poza dziennikiem).

import { sin, cos } from '../sim/core/dmath.js';
import { DT } from '../sim/flightModel.js';

const DEG = Math.PI / 180;
/** Wzmocnienie położenie → prędkość [1/s] – ILUSTRACYJNE (tłumienie krytyczne przy τ hamowania 0,5 s). */
export const KP_POS = 0.5;
/** Wzmocnienie kurs → prędkość obrotu [1/s] – ILUSTRACYJNE. */
export const KP_YAW = 2;
/** Liczba kroków na sekundę (krok modelu 1/120 s). */
export const HZ = 120;

/** Nasycenie do −1…1. */
export const sat = (v) => (v > 1 ? 1 : v < -1 ? -1 : v);
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/** Gaz (throttle) dla zadanej prędkości pionowej [m/s] (wznoszenie / opadanie wg limitów trybu). */
export function throttleFor(m, vy) {
  const L = m.limits;
  const v = clamp(vy, -L.down, L.up);
  return sat(v >= 0 ? v / L.up : v / L.down);
}

/**
 * Gaz: dojście do wysokości y (układ symulacji). Na ziemi z celem wyżej – pełny gaz (start wymaga gazu > 0,5:
 * TAKEOFF_THROTTLE w flightModel.js; regulator przy małym celu dałby mniej).
 */
export const throttleTo = (m, y, kp = KP_POS) => (m.landed && y > m.pos.y ? 1 : throttleFor(m, kp * (y - m.pos.y)));

/**
 * Wychylenia pitch / roll dla zadanej prędkości poziomej w układzie świata (vx – wschód, vz – południe), przy bieżącym
 * kursie; przy nasyceniu oba wychylenia skalowane razem (kierunek zachowany).
 */
export function sticksForVelocity(m, vx, vz) {
  const psi = m.heading * DEG;
  const fx = sin(psi), fz = -cos(psi), rx = cos(psi), rz = sin(psi);
  const f = vx * fx + vz * fz;
  const r = vx * rx + vz * rz;
  const L = m.limits;
  let pitch = f / (f >= 0 ? L.forward : L.backward);
  let roll = r / L.sideways;
  const big = Math.max(Math.abs(pitch), Math.abs(roll));
  if (big > 1) {
    pitch /= big;
    roll /= big;
  }
  return { pitch, roll };
}

/** Wychylenia: dolot do (x, z) – prędkość KP · odległość, najwyżej vmax [m/s]. */
export function sticksTo(m, x, z, { kp = KP_POS, vmax = Infinity } = {}) {
  const ex = x - m.pos.x, ez = z - m.pos.z;
  const d = Math.sqrt(ex * ex + ez * ez);
  if (d === 0) return sticksForVelocity(m, 0, 0);
  const v = Math.min(kp * d, vmax);
  return sticksForVelocity(m, (ex / d) * v, (ez / d) * v);
}

/** Drążek obrotu (yaw): dojście do kursu h [°] najkrótszą drogą. */
export function yawTo(m, h, kp = KP_YAW) {
  const e = ((((h - m.heading) % 360) + 540) % 360) - 180;
  return sat((kp * e) / m.params.yawRateDeg);
}

/** Pełna ramka: zawis / dolot do punktu (x, y, z) z kursem `heading` (domyślnie bez obrotu). */
export function holdAt(m, x, y, z, { heading = null, vmax } = {}) {
  return { ...sticksTo(m, x, z, { vmax }), throttle: throttleTo(m, y), yaw: heading === null ? 0 : yawTo(m, heading) };
}

/** Prędkość pozioma [m/s]. */
export const hSpeed = (m) => Math.sqrt(m.vel.x * m.vel.x + m.vel.z * m.vel.z);

/** Dron stoi w punkcie (x, y, z): odchyłki położenia i prędkości poniżej tolerancji. */
export function settledAt(m, x, y, z, { tolPos = 0.3, tolVel = 0.1, heading = null, tolHeading = 0.05 } = {}) {
  const ex = x - m.pos.x, ez = z - m.pos.z;
  if (ex * ex + ez * ez > tolPos * tolPos || Math.abs(y - m.pos.y) > tolPos) return false;
  if (hSpeed(m) > tolVel || Math.abs(m.vel.y) > tolVel) return false;
  if (heading !== null && (Math.abs(((((heading - m.heading) % 360) + 540) % 360) - 180) > tolHeading || Math.abs(m.yawRate) > 0.05)) return false;
  return true;
}

/**
 * Kontakt kuli drona z powierzchnią terenu (świat kolizji): odległość środka kuli od terenu ≤ promień + `eps`
 * (na stoku kula dotyka zbocza, zanim podstawa zejdzie do wysokości gruntu pod środkiem).
 */
export function touchingGround(m, world, eps = 0.005) {
  const r = m.collision.promienKuliM;
  const g = world.ground(m.pos.x, m.pos.z, { y: 0, nx: 0, ny: 1, nz: 0 });
  if (m.pos.y <= g.y + eps) return true;
  const d2 = world.nearest(m.pos.x, m.pos.y + r, m.pos.z, r + eps, { x: 0, y: 0, z: 0 });
  return d2 <= (r + eps) * (r + eps);
}

/** Wysokość powierzchni kolizji pod (x, z) w układzie symulacji. */
export const groundY = (world, x, z) => world.ground(x, z, { y: 0, nx: 0, ny: 1, nz: 0 }).y;

/** Odległość środka kuli od najbliższego punktu obiektu (gdy kula dotyka obiektu), inaczej null. */
export function objectDistance(m, world) {
  const r = m.collision.promienKuliM;
  const q = { x: 0, y: 0, z: 0 };
  const cy = m.pos.y + r;
  if (!world.objectHit(m.pos.x, cy, m.pos.z, r, q)) return null;
  const dx = m.pos.x - q.x, dy = cy - q.y, dz = m.pos.z - q.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/** Kopia położenia { x, y, z }. */
export const posOf = (m) => ({ x: m.pos.x, y: m.pos.y, z: m.pos.z });

/**
 * Faza scenariusza:
 * @typedef {object} Phase
 * @property {string} nazwa
 * @property {string} [przelacznik] – pozycja przełącznika ustawiana przy wejściu w fazę (jak klawisz 1 / 2 / 3)
 * @property {(m, c) => object} wejscie – ramka wejścia { roll, pitch, yaw, throttle }
 * @property {(m, c) => boolean} koniec – sprawdzany przed każdym krokiem (także przy wejściu w fazę)
 * @property {number} maxS – limit czasu fazy [s] (przekroczenie = błąd scenariusza)
 * @property {(m, c) => void} [start] – przy wejściu w fazę
 * @property {(m, c) => void} [poKroku] – po każdym kroku
 * @property {(m, c) => void} [poKoncu] – po spełnieniu warunku końca (zapis wyników do c.wynik)
 * @property {boolean} [oczekujeRozbicia] – rozbicie w tej fazie jest oczekiwanym wynikiem
 * @property {boolean} [poRozbiciu] – faza po rozbiciu: model.step bezpośrednio (sesja zakończona, model zamrożony)
 */

/**
 * Wykonanie scenariusza na sesji (FlightSession). Sesję zaczyna wywołujący (nowa sesja – krok 0 – przed `new`).
 * Kontekst faz `c`: { world, teren, wynik, dane, krok, faza, przed } – `teren`: funkcja zwracająca __sim.terrain
 * (createTerrainConsole) albo null; `przed` – położenie i prędkość przed ostatnim krokiem.
 */
export class ScenarioRun {
  /**
   * @param {object} scenario – definicja (src/scenarios/p5.js): { id, fazy: () => Phase[] }
   * @param {object} o
   * @param {import('../sim/session.js').FlightSession} o.session
   * @param {object} o.world – świat kolizji obszaru (collisionWorldOf)
   * @param {() => object|null} [o.teren] – zapytania o teren (createTerrainConsole) – tylko do wyników
   * @param {(pos: string) => void} [o.setSwitch] – przełącznik: te same wywołania co klawisze 1 / 2 / 3 (createSimActions)
   */
  constructor(scenario, { session, world, teren = () => null, setSwitch }) {
    this.scenario = scenario;
    this.session = session;
    this.phases = scenario.fazy();
    this.setSwitch = setSwitch ?? ((pos) => {
      if (session.running && session.loop.targetSwitchPos !== pos) session.loop.setSwitch(pos);
    });
    this.i = 0;
    this.entered = false;
    this.done = false;
    this.stan = 'trwa';
    this.blad = null;
    const c = { world, wynik: {}, dane: {}, krok: 0, faza: 0, przed: null };
    Object.defineProperty(c, 'teren', { get: teren });
    this.c = c;
  }

  get model() {
    return this.session.loop.model;
  }

  /** Nazwa bieżącej fazy (null po zakończeniu). */
  get phaseName() {
    return this.phases[this.i]?.nazwa ?? null;
  }

  /**
   * Jeden krok scenariusza. `extra` – osie spoza scenariusza (gimbal, zoom – sterowanie pilota działa dalej).
   * Zwraca true, gdy wykonano krok; false – scenariusz zakończony (stan: 'zakonczony' albo 'blad').
   */
  step(extra = {}) {
    if (this.done) return false;
    const s = this.session;
    const m = this.model;
    const c = this.c;
    let f;
    for (;;) {
      f = this.phases[this.i];
      if (!f) return this._finish('zakonczony');
      if (!this.entered) {
        this.entered = true;
        c.faza = 0;
        if (f.przelacznik) this.setSwitch(f.przelacznik);
        f.start?.(m, c);
      }
      if (f.koniec(m, c)) {
        f.poKoncu?.(m, c);
        this.i += 1;
        this.entered = false;
        continue;
      }
      break;
    }
    if (c.faza >= f.maxS * HZ) return this._finish('blad', `faza „${f.nazwa}” nie zakończyła się w ${f.maxS} s`);
    if (!f.poRozbiciu && !s.running) {
      return this._finish('blad', m.crash ? `nieoczekiwane rozbicie (${m.crash.przyczyna}) przed fazą „${f.nazwa}”` : 'sesja zakończona');
    }
    const frame = { roll: 0, pitch: 0, yaw: 0, throttle: 0, ...f.wejscie(m, c), gimbal: extra.gimbal ?? 0, zoom: extra.zoom ?? 0 };
    c.przed = { pos: posOf(m), vel: { ...m.vel } };
    if (f.poRozbiciu) m.step(frame, DT); // model zamrożony – kontrola, poza dziennikiem
    else s.stepTick(frame);
    c.faza += 1;
    c.krok += 1;
    f.poKroku?.(m, c);
    if (m.crash && !f.oczekujeRozbicia && !f.poRozbiciu) {
      c.wynik.rozbicie = { ...m.crash };
      return this._finish('blad', `nieoczekiwane rozbicie (${m.crash.przyczyna}) w fazie „${f.nazwa}”`);
    }
    return true;
  }

  /** Przerwanie (Reset, zmiana ćwiczenia, __sim.scenariusz.przerwij()). */
  abort(why = 'przerwany') {
    if (this.done) return this.result;
    return (this._finish('przerwany', why), this.result);
  }

  _finish(stan, blad = null) {
    this.done = true;
    this.stan = stan;
    this.blad = blad;
    const loop = this.session.loop;
    this.result = {
      scenariusz: this.scenario.id,
      stan,
      ...(blad ? { blad } : {}),
      ...this.c.wynik,
      ziarno: loop.rng.seed,
      krokow: loop.tick,
      skrotKoncowy: loop.hash(),
    };
    return false;
  }
}

/** Wykonuje scenariusz do końca bez czekania (Node). Zwraca wynik (ScenarioRun.result). */
export function runToEnd(run, maxSteps = 120 * 600) {
  let n = 0;
  while (run.step() && n < maxSteps) n += 1;
  if (!run.done) run.abort(`limit ${maxSteps} kroków`);
  return run.result;
}
