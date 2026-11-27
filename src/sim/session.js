// Sesja ćwiczenia (P3 etap 2): pętla SimLoop + gimbal na krok symulacji + przechowywanie dzienników.
//
// - Bez DOM, bez zegara i bez Math.random (reguła determinizmu – test/core.test.js). Ziarno i `savedAt`
//   podaje wywołujący (src/sim/app.js).
// - Sesja = ćwiczenie (decyzja z 23.11.2026): od startu do resetu, zmiany profilu lub kategorii,
//   zamknięcia karty; może zawierać kilka startów. Zachowywane tylko sesje z co najmniej jednym `lot.start`.
// - Gimbal (src/input/gimbal.js) jest poza stanem symulacji: kąt liczony w każdym kroku PO stepTick,
//   z tą samą ramką wejścia i krokiem DT – zależy wyłącznie od strumieni `inputs` i `settings`
//   (gimbalMode), więc odtwarzanie odtwarza widok kamery (decyzja P1 nr 8).
// - Powiększenie (zoom, src/sim/zoom.js – P4 etap 3) – jak gimbal: poza stanem symulacji, liczone w każdym kroku
//   PO gimbalu, z osi `zoom` tej samej ramki; start każdej sesji (reset, zmiana profilu lub kategorii) – 1×;
//   odtwarzanie: zoomFromLog.
// - Rozbicie (P5 etap 4A): pętla sama kończy sesję w kroku rozbicia; dziennik trafia do `logs` od razu (savedAt =
//   null – uzupełnia wywołujący, np. app.js; `lastAutoFinished` – dziennik zamknięty rozbiciem). Wyjście – reset.
// - Rodzaj kamery (pościgowa / z drona / pilot) nie jest zapisywany – to wybór oglądającego.
// - P5 etap 4B (format 3): rodzaj kontrolera (`controller` – CONTROLLER_OF_SOURCE) na starcie sesji i przy zmianie
//   źródła wejścia (setController); przyczyna końca sesji (END_REASONS) – finish({ przyczyna }) i start(o, { przyczyna }).

import { DT } from './flightModel.js';
import { SimLoop, normalizeFrame } from './core/loop.js';
import { exportLog } from './core/flightLog.js';
import { GimbalController } from '../input/gimbal.js';
import { PROFILES, gimbalProfiles } from '../profiles.js';
import { ZoomController } from './zoom.js';

/** Ile ostatnich dzienników trzymać w pamięci karty – ILUSTRACYJNE (decyzja z 23.11.2026). */
export const KEEP_LOGS = 5;

/**
 * Rodzaj kontrolera w dzienniku (meta.controller) dla źródła wejścia symulatora (src/sim/app.js – `sources`):
 * 'keyboard' → 'klawiatura', 'gamepad' → 'pad', 'rc' → 'pilot-usb'. Bez nazw producenta i bez gamepad.id.
 */
export const CONTROLLER_OF_SOURCE = Object.freeze({ keyboard: 'klawiatura', gamepad: 'pad', rc: 'pilot-usb' });

/** Obszar ćwiczeń do P5 – scena testowa 1×1 km. */
export const DEFAULT_AREA = 'test-1x1';

const hasFlight = (log) => log.events.some((e) => e.type === 'lot.start');

function makeGimbal(profileId, mode) {
  return new GimbalController({ profiles: gimbalProfiles(), profile: profileId, mode });
}

function makeZoom(profiles, profileId) {
  return new ZoomController(profiles[profileId]?.camera);
}

/**
 * Opcje startu nowej sesji. Pozycja przełącznika (F/N/S, A/N/S) NIE jest przekazywana – każda sesja startuje
 * w N (DEFAULT_SWITCH, instr. s. 21), niezależnie od poprzedniej sesji i zapisanych ustawień
 * (decyzja z 23.11.2026, błąd z testu ręcznego). Pozycja F (T/A) jest ustawieniem urządzenia – przekazywana.
 */
export function sessionStartOptions({ switchPos: _ignored, mode: _ignoredMode, ...o }) {
  return o;
}

export class FlightSession {
  /**
   * @param {object} o
   * @param {Record<string, object>} o.profiles – PROFILES z src/profiles.js
   * @param {number} [o.keep] – liczba przechowywanych dzienników
   */
  constructor({ profiles, keep = KEEP_LOGS }) {
    this.profiles = profiles;
    this.keep = keep;
    /** Dzienniki zakończonych sesji z lotem – od najnowszego. */
    this.logs = [];
    this.loop = null;
    this.gimbal = null;
    /** Powiększenie kamery gimbala (ZoomController) – `zoom.factor`. */
    this.zoom = null;
  }

  /**
   * Nowa sesja. Poprzednia (jeśli trwa) jest zamykana z podanym `savedAt`.
   * @param {object} o – opcje SimLoop: profileId, seed, flightCategory, areaId, switchPos, fPosition,
   *   gimbalMode, withAccessories, params, world, areaSha256, controller
   * @param {{ savedAt?: string|null, przyczyna?: string }} [end] – zamknięcie poprzedniej sesji (metadana i przyczyna)
   */
  start(o, end = {}) {
    if (this.loop && !this.loop.finished) this.finish(end);
    this.loop = new SimLoop({ profiles: this.profiles, areaId: DEFAULT_AREA, ...o });
    this.lastAutoFinished = null;
    this.gimbal = makeGimbal(o.profileId, this.loop.gimbalMode);
    this.zoom = makeZoom(this.profiles, o.profileId); // każda sesja od 1×
    return this.loop;
  }

  get running() {
    return !!this.loop && !this.loop.finished;
  }

  /** Jeden krok: model, potem gimbal i powiększenie z tą samą ramką. */
  stepTick(input) {
    const frame = normalizeFrame(input);
    this.loop.stepTick(frame);
    this.gimbal.setMode(this.loop.gimbalMode); // zmiana trybu gimbala obowiązuje od tego samego kroku co w dzienniku
    this.gimbal.update(frame.gimbal, DT);
    this.zoom.update(frame.zoom, DT);
    if (this.loop.finished) this.lastAutoFinished = this._store(this.loop.log, null); // rozbicie – koniec sesji
    return frame;
  }

  /**
   * Czas klatki [s] → akumulator (limit MAX_FRAME_DT = 0,25 s, czyli maks. 30 kroków) → n kroków
   * z tą samą ramką wejścia (czytaną raz na klatkę). Zwraca n.
   */
  advance(frameDt, input) {
    if (!this.running) return 0;
    const frame = normalizeFrame(input);
    const n = this.loop.clock.advance(frameDt);
    for (let i = 0; i < n; i++) {
      this.stepTick(frame);
      if (!this.running) return i + 1; // rozbicie – dalsze kroki klatki nie istnieją
    }
    return n;
  }

  /**
   * Zmiana kategorii lub profilu ćwiczenia jest dozwolona tylko na ziemi (decyzja z 23.11.2026);
   * bez trwającej sesji – zawsze. Interfejs blokuje w locie obie listy.
   */
  canChangeExercise() {
    return !this.running || this.loop.model.landed;
  }

  /**
   * Pozycja F (T / A) – na ziemi i w locie, ale tylko przy przełączniku w F i w profilu z pozycją F
   * (decyzja z 23.11.2026); obowiązuje od następnego kroku. Zwraca { ok, position }: `position` – przyjęta
   * pozycja (gdy ok); przy N / S i w profilu bez pozycji F nic się nie dzieje (ok: false, bez komunikatu).
   */
  setFPosition(pos) {
    if (!this.running || !this.loop.model.profile.modes.includes('F')) return { ok: false, position: null };
    const r = this.loop.setFPosition(pos);
    return { ok: r.ok, position: r.ok ? pos : null };
  }

  /** Klawisz T: przełączenie pozycji F T↔A (względem pozycji bieżącej). */
  toggleFPosition() {
    if (!this.running) return { ok: false, position: null };
    return this.setFPosition(this.loop.targetFPosition === 'A' ? 'T' : 'A'); // względem ostatniej zgłoszonej (dwa T przed krokiem = T i A)
  }

  /** Tryb gimbala – przez ustawienia pętli (strumień `settings`), od następnego kroku. */
  setGimbalMode(mode) {
    this.loop.setGimbalMode(mode);
  }

  /** Zmiana rodzaju kontrolera w trwającej sesji (strumień `settings`, od następnego kroku); ten sam – bez wpisu. */
  setController(c) {
    if (!this.running) return false;
    const last = this.loop._lastPending('controller', this.loop.controller);
    if (last === c) return false;
    this.loop.setController(c);
    return true;
  }

  /**
   * Zamyka sesję. Zwraca dziennik (z `meta.savedAt`), gdy sesja miała co najmniej jeden start;
   * inaczej null (dziennik pominięty).
   */
  finish({ savedAt = null, przyczyna = 'reset' } = {}) {
    if (!this.running) return null;
    this.loop.finish(przyczyna);
    return this._store(this.loop.log, savedAt);
  }

  _store(log, savedAt) {
    if (!hasFlight(log)) return null;
    log.meta.savedAt = savedAt;
    this.logs.unshift(log);
    this.logs.length = Math.min(this.logs.length, this.keep);
    return log;
  }

  /** Dziennik jako tekst JSON (0 = najnowszy). */
  logJson(i = 0) {
    const log = this.logs[i];
    if (!log) throw new Error(`Brak dziennika nr ${i} (zapisanych: ${this.logs.length})`);
    return exportLog(log);
  }
}

/**
 * Kąt gimbala odtworzony z dziennika: ramki `inputs` i zmiany `gimbalMode` z `settings`,
 * krok DT, ta sama kolejność co w FlightSession.stepTick. Zwraca kąt po ostatnim kroku.
 */
export function gimbalFromLog(log) {
  const { meta } = log;
  const g = makeGimbal(meta.exercise.profileId, meta.init.gimbalMode ?? 'rate');
  const endTick = log.end?.tick ?? Math.max(0, ...log.inputs.map((e) => e.t), ...log.settings.map((e) => e.t));
  const inputs = new Map(log.inputs.map((e) => [e.t, e.frame]));
  const modes = new Map(log.settings.filter((s) => s.key === 'gimbalMode').map((s) => [s.t, s.value]));
  let frame = normalizeFrame();
  for (let t = 1; t <= endTick; t++) {
    if (inputs.has(t)) frame = inputs.get(t);
    if (modes.has(t)) g.setMode(modes.get(t));
    g.update(frame.gimbal, DT);
  }
  return g.pitch;
}

/**
 * Krotność powiększenia odtworzona z dziennika: ramki `inputs` (oś `zoom`), krok DT, ta sama kolejność co
 * w FlightSession.stepTick, start 1×. Zwraca krotność po ostatnim kroku.
 */
export function zoomFromLog(log, profiles = PROFILES) {
  const z = makeZoom(profiles, log.meta.exercise.profileId);
  const endTick = log.end?.tick ?? Math.max(0, ...log.inputs.map((e) => e.t), ...log.settings.map((e) => e.t));
  const inputs = new Map(log.inputs.map((e) => [e.t, e.frame]));
  let frame = normalizeFrame();
  for (let t = 1; t <= endTick; t++) {
    if (inputs.has(t)) frame = inputs.get(t);
    z.update(frame.zoom, DT);
  }
  return z.factor;
}
