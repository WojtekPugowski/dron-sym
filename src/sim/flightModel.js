// Model lotu v1 – tryb pozycyjny (jak w DJI): drążki zadają prędkość, nie kąt.
//
// Układ świata (jak three.js): x = wschód, y = góra, z = południe (północ = −z).
// Kurs (heading): 0° = północ, 90° = wschód (zgodnie z ruchem wskazówek zegara).
// Wejście (getState() z modułu wejścia, Mode 2), wartości −1..1:
//   pitch +  = do przodu,   roll + = w prawo,   yaw + = obrót w prawo,   throttle + = w górę.
//
// - Docelowa prędkość w osiach drona: pitch/roll → poziom, throttle → pion, yaw → prędkość obrotu.
// - Dojście do celu filtrem I rzędu: v += (v_cel − v)·(1 − e^(−dt/τ)); τ = tauAccel przy
//   rozpędzaniu, tauBrake przy zwalnianiu. Puszczone drążki → cel 0 → hamowanie do zawisu.
// - Prędkość pozioma przycinana kierunkowo (elipsa: przód/tył × bok), także po obrocie drona.
// - Pochylenie wizualne ~ atan(a/g) z przyspieszenia, przycięte do maxTilt.
// - Kolizje (P5 etap 4A, decyzje z 27.11.2026): dron = kula o promieniu `profile.collision.promienKuliM`; pozycja
//   modelu (`pos`) to PODSTAWA kuli (najniższy punkt; na płaskiej ziemi pos.y = wysokość ziemi), środek kuli –
//   promień nad pozycją. Świat kolizji (`world`, src/sim/terrain.js): ziemia / teren, obiekty. Domyślnie płaska
//   ziemia na wysokości home.y bez obiektów – zachowanie jak przed etapem 4A, bit w bit.
//   – obiekt (prostopadłościan): dotknięcie = rozbicie przy każdej prędkości (także dach), przyczyna 'obiekt';
//   – teren: składowa prędkości w stronę powierzchni (wzdłuż normalnej) > `profile.collision.progTerenuMs` →
//     rozbicie, przyczyna 'teren'; do progu – kontakt jak dotąd: składowa w stronę powierzchni zerowana (bez
//     ześlizgu), kula nie wnika w powierzchnię, silniki stają (landed) przy throttle < −0,5; kąt stoku bez limitu;
//   – przelot między krokami: gdy przesunięcie w kroku ≥ promień – podkroki (n = floor(przesunięcie / r) + 1,
//     przesunięcie w podkroku < r), kontrola po kolei, pierwszy kontakt kończy ruch w kroku;
//   – po rozbiciu (`crash`) model jest zamrożony: step() nic nie zmienia (wyjście – reset / nowa sesja).
// - Ziemia płaska to twarde ograniczenie: kontakt zeruje prędkość pionową w jednym kroku (bez zwalniania
//   przy ziemi – P9). Silniki stają (landed) przy kontakcie z ziemią i throttle < −0,5. Próg 0,3 m
//   (LAND_ALT) nie zatrzymuje silników – przy throttle < −0,5 zeruje tylko cel prędkości poziomej.
//   Model nie ma osobnego stanu silników (wymaganie P9).
// - Stały krok 120 Hz, niezależny od klatek (akumulator w advance()).

import { FALLBACK_CHAIN } from '../profiles.js';
// Funkcje matematyczne wyłącznie z dmath (deterministyczne: Chrome = Node) – decyzja z 23.11.2026.
import { sin, cos, atan2, exp, hypot } from './core/dmath.js';

export const PHYS_HZ = 120;
export const DT = 1 / PHYS_HZ;
export const G = 9.81;
export const LAND_ALT = 0.3; // m
export const LAND_THROTTLE = -0.5; // próg "throttle w dół" – ilustracyjny
export const TAKEOFF_THROTTLE = 0.5; // próg startu z ziemi – ilustracyjny
export const MAX_FRAME_DT = 0.25; // s – po dłuższej przerwie (karta w tle) nie nadrabiamy więcej
const STOP_EPS = 1e-3; // m/s – poniżej tego przy celu 0 uznajemy zawis
/** Tolerancja wypychania kuli z terenu [m] – numeryczna (ILUSTRACYJNE): mniejsze zagłębienie bez korekty. */
export const PUSH_EPS = 1e-9;
/** Przyczyny rozbicia (zdarzenie lot.rozbicie). */
export const CRASH_CAUSES = Object.freeze(['obiekt', 'teren']);

const DEG = Math.PI / 180;
const alpha = (dt, tau) => (tau > 0 ? 1 - exp(-dt / tau) : 1);
const wrap360 = (d) => ((d % 360) + 360) % 360;

/**
 * Limity prędkości dla profilu i trybu regulatora (T / A / N / S).
 * null w trybie → kolejne tryby z FALLBACK_CHAIN (src/profiles.js); wartość wzięta z S zamiast
 * brakującej → wpis w `fallback` (informacja w HUD).
 */
export function resolveLimits(profile, mode, { withAccessories = false } = {}) {
  if (!FALLBACK_CHAIN[mode] || !(mode in profile.horizontal)) throw new Error(`Tryb ${mode} nie istnieje w profilu „${profile.label}”`);
  const fallback = [];
  const pick = (field) => {
    let v = profile[field][mode];
    if (v === null || v === undefined) {
      for (const m of FALLBACK_CHAIN[mode]) {
        v = profile[field][m];
        if (v !== null && v !== undefined) {
          if (m === 'S') fallback.push(field);
          break;
        }
      }
    }
    if (v === null || v === undefined) throw new Error(`Brak wartości ${field} dla trybu ${mode} w profilu „${profile.label}”`);
    return v;
  };
  const h = pick('horizontal');
  const hz = typeof h === 'number' ? { forward: h, backward: h, sideways: h } : h;
  let up = pick('ascent');
  let down = pick('descent');
  if (withAccessories && profile.accessoryLimits) {
    up = Math.min(up, profile.accessoryLimits.ascent);
    down = Math.min(down, profile.accessoryLimits.descent);
  }
  return { forward: hz.forward, backward: hz.backward, sideways: hz.sideways, up, down, fallback };
}

/** Przycięcie prędkości w osiach drona do elipsy (przód lub tył) × bok. */
export function clipBody(vF, vR, lim) {
  const LF = vF >= 0 ? lim.forward : lim.backward;
  const e = hypot(vF / LF, vR / lim.sideways);
  return e <= 1 ? [vF, vR] : [vF / e, vR / e];
}

/** Świat kolizji domyślny: płaska ziemia na wysokości y, bez obiektów (zachowanie sprzed etapu 4A). */
export function flatWorld(y = 0) {
  return {
    kind: 'plaszczyzna',
    ground(x, z, out) {
      out.y = y; out.nx = 0; out.ny = 1; out.nz = 0;
      return out;
    },
    nearest: () => Infinity,
    objectHit: () => false,
  };
}

/** Liczba podkroków kolizji: 1, gdy przesunięcie < r; inaczej floor(przesunięcie / r) + 1 (przesunięcie w podkroku < r). */
export function substeps(dx, dy, dz, r) {
  const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
  return d < r ? 1 : Math.floor(d / r) + 1;
}

export class FlightModel {
  constructor({ profile, mode = 'N', params, withAccessories = false, home = { x: 0, y: 0, z: 0 }, homeHeading = 0, world = null } = {}) {
    this.home = { ...home };
    this.homeHeading = homeHeading;
    this.world = world ?? flatWorld(this.home.y);
    this._g = { y: 0, nx: 0, ny: 1, nz: 0 }; // bufory zapytań świata kolizji (bez alokacji w kroku)
    this._q = { x: 0, y: 0, z: 0 };
    this.mode = mode;
    this.withAccessories = withAccessories;
    this.setProfile(profile, params);
    this.reset();
  }

  setProfile(profile, params) {
    const c = profile.collision;
    if (!c || !(c.promienKuliM > 0) || !(c.progTerenuMs > 0)) throw new Error(`Profil „${profile.label}”: brak danych kolizji (collision.promienKuliM, collision.progTerenuMs)`);
    this.profile = profile;
    this.collision = c;
    this.params = { ...profile.params, ...(params ?? {}) };
    this._updateLimits();
  }

  setMode(mode) {
    this.mode = mode;
    this._updateLimits();
  }

  setAccessories(on) {
    this.withAccessories = on;
    this._updateLimits();
  }

  setParams(patch) {
    Object.assign(this.params, patch);
  }

  _updateLimits() {
    this.limits = resolveLimits(this.profile, this.mode, { withAccessories: this.withAccessories });
  }

  reset() {
    this.pos = { ...this.home };
    this.vel = { x: 0, y: 0, z: 0 };
    this.heading = this.homeHeading;
    this.yawRate = 0;
    this.tilt = { pitch: 0, roll: 0 }; // °; pitch + = nos w górę, roll + = prawe ramię w dół
    this.accel = { forward: 0, right: 0 };
    this.landed = true;
    /** Rozbicie: null albo { przyczyna, predkosc: { calkowita, normalna }, miejsce: { x, y, z } } – model zamrożony. */
    this.crash = null;
    /**
     * Identyfikator uderzonego obiektu (świat kolizji podaje go w out.id) albo null – P17 etap 1 (format dziennika 4):
     * tylko do danych zdarzenia `lot.rozbicie`, poza `crash` i skrótem stanu.
     */
    this.crashObiekt = null;
    this.time = 0;
    this._acc = 0;
  }

  /** Wektory jednostkowe przód/prawo w płaszczyźnie (x, z). */
  axes() {
    const psi = this.heading * DEG;
    return { fx: sin(psi), fz: -cos(psi), rx: cos(psi), rz: sin(psi) };
  }

  /** Prędkość w osiach drona. */
  bodyVelocity() {
    const { fx, fz, rx, rz } = this.axes();
    return { forward: this.vel.x * fx + this.vel.z * fz, right: this.vel.x * rx + this.vel.z * rz, up: this.vel.y };
  }

  /** Jeden krok fizyki (domyślnie 1/120 s). */
  step(input, dt = DT) {
    if (this.crash) return; // po rozbiciu model zamrożony
    const p = this.params;
    const L = this.limits;
    const pitch = input.pitch ?? 0;
    const roll = input.roll ?? 0;
    const yaw = input.yaw ?? 0;
    const th = input.throttle ?? 0;
    this.time += dt;

    if (this.landed) {
      if (th > TAKEOFF_THROTTLE) {
        this.landed = false;
      } else {
        this.vel = { x: 0, y: 0, z: 0 };
        this.yawRate = 0;
        this.accel = { forward: 0, right: 0 };
        const k = alpha(dt, p.tauTilt);
        this.tilt.pitch -= this.tilt.pitch * k;
        this.tilt.roll -= this.tilt.roll * k;
        return;
      }
    }

    // obrót
    this.yawRate += (yaw * p.yawRateDeg - this.yawRate) * alpha(dt, p.tauYaw);
    this.heading = wrap360(this.heading + this.yawRate * dt);
    const { fx, fz, rx, rz } = this.axes();

    // docelowa prędkość pozioma w osiach drona
    const landing = this.pos.y < LAND_ALT && th < LAND_THROTTLE;
    let tF = landing ? 0 : pitch * (pitch >= 0 ? L.forward : L.backward);
    let tR = landing ? 0 : roll * L.sideways;
    [tF, tR] = clipBody(tF, tR, L);
    const tX = tF * fx + tR * rx;
    const tZ = tF * fz + tR * rz;

    // filtr I rzędu (rozpędzanie / hamowanie)
    const v0x = this.vel.x;
    const v0z = this.vel.z;
    const cur = hypot(v0x, v0z);
    const tgt = hypot(tX, tZ);
    const kH = alpha(dt, tgt < cur ? p.tauBrake : p.tauAccel);
    let vx = v0x + (tX - v0x) * kH;
    let vz = v0z + (tZ - v0z) * kH;
    if (tgt === 0 && hypot(vx, vz) < STOP_EPS) vx = vz = 0;

    // twarde przycięcie kierunkowe (np. po obrocie przy dużej prędkości)
    let bF = vx * fx + vz * fz;
    let bR = vx * rx + vz * rz;
    [bF, bR] = clipBody(bF, bR, L);
    vx = bF * fx + bR * rx;
    vz = bF * fz + bR * rz;

    // przyspieszenie w osiach drona → pochylenie wizualne
    const ax = (vx - v0x) / dt;
    const az = (vz - v0z) / dt;
    const aF = ax * fx + az * fz;
    const aR = ax * rx + az * rz;
    this.accel = { forward: aF, right: aR };
    let tp = -atan2(aF, G) / DEG; // przyspieszanie do przodu → nos w dół
    let tr = atan2(aR, G) / DEG; // przyspieszanie w prawo → prawe ramię w dół
    const mag = hypot(tp, tr);
    const maxTilt = this.profile.maxTiltDeg;
    if (mag > maxTilt) {
      tp *= maxTilt / mag;
      tr *= maxTilt / mag;
    }
    const kT = alpha(dt, p.tauTilt);
    this.tilt.pitch += (tp - this.tilt.pitch) * kT;
    this.tilt.roll += (tr - this.tilt.roll) * kT;

    // pion
    const tV = th >= 0 ? th * L.up : th * L.down;
    let vy = this.vel.y;
    vy += (tV - vy) * alpha(dt, Math.abs(tV) < Math.abs(vy) ? p.tauBrake : p.tauAccel);
    if (tV === 0 && Math.abs(vy) < STOP_EPS) vy = 0;
    vy = Math.min(L.up, Math.max(-L.down, vy));

    // całkowanie
    this.vel = { x: vx, y: vy, z: vz };
    const x0 = this.pos.x, y0 = this.pos.y, z0 = this.pos.z;
    this.pos.x += vx * dt;
    this.pos.z += vz * dt;
    this.pos.y += vy * dt;

    // kolizje: podkroki, gdy przesunięcie w kroku ≥ promień kuli
    const x1 = this.pos.x, y1 = this.pos.y, z1 = this.pos.z;
    const n = substeps(x1 - x0, y1 - y0, z1 - z0, this.collision.promienKuliM);
    for (let k = 1; k <= n; k++) {
      if (k < n) {
        const f = k / n;
        this.pos.x = x0 + (x1 - x0) * f;
        this.pos.y = y0 + (y1 - y0) * f;
        this.pos.z = z0 + (z1 - z0) * f;
      } else {
        this.pos.x = x1; this.pos.y = y1; this.pos.z = z1;
      }
      if (this._contact(th)) return;
    }
  }

  /**
   * Kontakt kuli w bieżącej pozycji: obiekt → rozbicie; teren → rozbicie powyżej progu albo kontakt (bez wnikania,
   * bez ześlizgu, lądowanie przy throttle < −0,5). Zwraca true przy jakimkolwiek kontakcie (koniec ruchu w kroku).
   */
  _contact(th) {
    const w = this.world;
    const r = this.collision.promienKuliM;
    const pos = this.pos;
    const q = this._q;
    const cy = pos.y + r;
    q.id = null; // świat bez identyfikatorów obiektów (np. obszar z NMPT − NMT) nie zostawia starego id
    if (w.objectHit(pos.x, cy, pos.z, r, q)) {
      this.crashObiekt = typeof q.id === 'string' ? q.id : null;
      const dx = pos.x - q.x, dy = cy - q.y, dz = pos.z - q.z;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const v = this.vel;
      const total = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
      const normal = d > 0 ? -(v.x * dx + v.y * dy + v.z * dz) / d : total;
      this._crash('obiekt', total, normal);
      return true;
    }
    const g = w.ground(pos.x, pos.z, this._g);
    let nx = g.nx, ny = g.ny, nz = g.nz;
    const below = pos.y <= g.y;
    if (!below) {
      const d2 = w.nearest(pos.x, cy, pos.z, r, q);
      if (!(d2 < r * r)) return false;
      const d = Math.sqrt(d2);
      if (d > 0) { nx = (pos.x - q.x) / d; ny = (cy - q.y) / d; nz = (pos.z - q.z) / d; }
    }
    const flat = nx === 0 && nz === 0;
    const v = this.vel;
    const vn = flat ? v.y : v.x * nx + v.y * ny + v.z * nz;
    if (-vn > this.collision.progTerenuMs) {
      this._crash('teren', Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z), -vn);
      return true;
    }
    if (below) pos.y = g.y; // jak dotąd na płaskiej ziemi: pos.y = wysokość ziemi
    if (!flat) {
      // kula nie wnika w powierzchnię: wypchnięcie wzdłuż odcinka od najbliższego punktu
      const c2y = pos.y + r;
      const d2 = w.nearest(pos.x, c2y, pos.z, r, q);
      const lim = r - PUSH_EPS;
      if (d2 < lim * lim) {
        const d = Math.sqrt(d2);
        if (d > 0) {
          const k = r / d;
          pos.x = q.x + (pos.x - q.x) * k;
          pos.z = q.z + (pos.z - q.z) * k;
          pos.y = q.y + (c2y - q.y) * k - r;
        }
      }
      if (vn < 0) {
        v.x -= vn * nx; v.y -= vn * ny; v.z -= vn * nz;
      }
    } else if (v.y < 0) {
      v.y = 0;
    }
    if (th < LAND_THROTTLE) this._land();
    return true;
  }

  _crash(przyczyna, calkowita, normalna) {
    this.crash = {
      przyczyna,
      predkosc: { calkowita, normalna },
      miejsce: { x: this.pos.x, y: this.pos.y, z: this.pos.z },
    };
    this.vel = { x: 0, y: 0, z: 0 };
    this.yawRate = 0;
    this.accel = { forward: 0, right: 0 };
  }

  _land() {
    this.landed = true;
    this.vel = { x: 0, y: 0, z: 0 };
    this.yawRate = 0;
  }

  /** Przesuwa symulację o czas klatki stałymi krokami 1/120 s. Zwraca liczbę kroków. */
  advance(input, frameDt) {
    this._acc += Math.min(Math.max(frameDt, 0), MAX_FRAME_DT);
    let n = 0;
    while (this._acc >= DT - 1e-9) {
      this.step(input, DT);
      this._acc -= DT;
      n++;
    }
    return n;
  }

  /** Dane do HUD. */
  telemetry() {
    const dx = this.pos.x - this.home.x;
    const dz = this.pos.z - this.home.z;
    return {
      altitude: this.pos.y - this.home.y,
      distance: hypot(dx, dz),
      hSpeed: hypot(this.vel.x, this.vel.z),
      vSpeed: this.vel.y,
      heading: this.heading,
      landed: this.landed,
      crashed: this.crash !== null,
      mode: this.mode,
      fallback: this.limits.fallback,
    };
  }
}
