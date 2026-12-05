// Pętla symulacji stałokrokowej z ziarnem (P1, docs/architektura-fizyki.md §1, §9).
//
// - Jedyny zegar symulacji: numer kroku `tick` (czas [s] = tick / hz). Krok 120 Hz – §8.1.
// - Czas klatki z renderowania trafia tylko do akumulatora (FixedStepClock).
// - Losowość wyłącznie z `this.rng` (ziarno w dzienniku).
// - Kolejność w kroku: zmiany ustawień → polecenia z kolejki → wejście → model lotu → zdarzenia
//   z obserwacji stanu → flush szyny → próbka co N kroków.
// - Model lotu (src/sim/flightModel.js) – pętla woła model.step(frame, DT).
// - P5 etap 4A: kolizje (świat kolizji obszaru – collisionWorldFor). Rozbicie w kroku → zdarzenie `lot.rozbicie`
//   { przyczyna, predkosc, miejsce } i koniec sesji w tym samym kroku (`sesja.koniec`, end.przyczyna = 'rozbicie').
// - P5 etap 4B (format dziennika 3): w nagłówku sumy SHA-256 siatek obszaru (`areaSha256`, podaje wywołujący), pole
//   `collision` profilu i rodzaj kontrolera (`controller`; zmiana w sesji – strumień `settings`); przyczyna końca sesji
//   w `end.przyczyna` i w zdarzeniu `sesja.koniec` (END_REASONS).
// - P3: pozycja przełącznika (F / N / S; „Mini4”: A / N / S) i pozycja F (T / A, także w locie)
//   wyznaczają tryb regulatora; tryb gimbala (poza stanem symulacji) w strumieniu `settings`.
// - P17 etap 1 (format dziennika 4): w nagłówku ćwiczenie (`exercise.exerciseId`, `exercise.wariant`), ocena
//   (`exercise.ocena` – null na starcie, wynik funkcji `ocenaFn` dopisywany w finish(); bez wpływu na skróty) i suma
//   SHA-256 pliku obiektów obszaru (`przeszkodySha256`, podaje wywołujący). W danych zdarzenia `lot.rozbicie` – pole
//   `obiekt` (identyfikator uderzonego obiektu, gdy go ma; poza model.crash i skrótem). replay(): `onStep` po każdym
//   kroku (tylko odczyt).

import { FlightModel, PHYS_HZ, DT, MAX_FRAME_DT } from '../flightModel.js';
import { createRng, normalizeSeed } from './rng.js';
import { EventBus } from './events.js';
import { CommandQueue, validateCommand } from './commands.js';
import { FixedStepClock } from './clock.js';
import { stateHash } from './hash.js';
import { createLog, CONTROLLERS, END_REASONS, isValidOcena } from './flightLog.js';
import { effectiveMode, profileAvailability, F_POSITIONS, DEFAULT_F_POSITION, DEFAULT_SWITCH } from '../../profiles.js';
import { APP_VERSION } from './appVersion.js';
import { MODEL_REVISION } from './modelRevision.js';
import { createBoxWorld, testAreaBoxes } from '../terrain.js';
import TEST_OBSTACLES from '../../areas/test-1x1-przeszkody.json';

/** Obszar testowy (scena 1×1 km z 1.0.0) – płaska ziemia y = 0 i przeszkody z pliku danych wspólnego ze sceną. */
export const TEST_AREA_ID = 'test-1x1';

/**
 * Świat kolizji dla obszaru (P5 etap 4A): obszar testowy – budowany tutaj z pliku danych (deterministycznie);
 * obszar z danych (NMT, NMPT − NMT) – podaje wywołujący (`world` – createAreaCollisionWorld z src/sim/terrain.js).
 */
export function collisionWorldFor(areaId, world = null) {
  if (world) return world;
  if (areaId === TEST_AREA_ID) return createBoxWorld({ boxes: testAreaBoxes(TEST_OBSTACLES), groundY: 0 });
  throw new Error(`Brak świata kolizji dla obszaru „${areaId}” – podaj world (createAreaCollisionWorld z danych obszaru)`);
}

/** Co ile kroków próbka stanu ze skrótem – ILUSTRACYJNE (1 s przy 120 Hz). */
export const SAMPLE_EVERY = 120;

const AXES = ['roll', 'pitch', 'yaw', 'throttle', 'gimbal', 'zoom'];
// Format 3: bez `record` i `shutter` (funkcje fotograficzne – poza zakresem, decyzja z 25.11.2026).
const BUTTONS = ['modeF', 'modeN', 'modeS', 'rth', 'pause'];
const num = (v) => (Number.isFinite(v) && v !== 0 ? v : 0); // −0 i NaN → 0 (zgodność z JSON)

/** Ramka wejścia w postaci kanonicznej (InputFrame, §2.1). */
export function normalizeFrame(input = {}) {
  const f = {};
  for (const k of AXES) f[k] = num(input[k]);
  const b = {};
  for (const k of BUTTONS) if (input.buttons?.[k]) b[k] = true;
  f.buttons = b;
  return f;
}
const sameFrame = (a, b) => a && b && JSON.stringify(a) === JSON.stringify(b);

/**
 * Sposób zmiany trybu w zdarzeniu `tryb.zmiana`:
 *   'reczna'       – pilot (przełącznik F / N / S, pozycja F),
 *   'automatyczna' – symulator (np. utrata GNSS → ATTI – P8); nie zmienia pozycji przełącznika
 *                    ani pozycji F wybranej przez pilota. W P3 brak wyzwalacza automatycznego.
 * @typedef {'reczna'|'automatyczna'} ModeChangeWay
 */
export const MODE_CHANGE_WAYS = Object.freeze(['reczna', 'automatyczna']);

/** Tryby gimbala (src/input/gimbal.js) – poza stanem symulacji, zapisywane do odtworzenia widoku. */
export const GIMBAL_MODES = Object.freeze(['rate', 'angle']);

export class SimLoop {
  /**
   * @param {object} o
   * @param {Record<string, object>} o.profiles – PROFILES z src/profiles.js
   * @param {string} o.profileId
   * @param {number} o.seed – liczba całkowita (uint32)
   * @param {'otwarta'|'szczegolna'} o.flightCategory
   * @param {string} [o.areaId]
   * @param {string} [o.switchPos] – pozycja przełącznika (profil.modes), domyślnie N
   * @param {'T'|'A'} [o.fPosition] – pozycja F, domyślnie A
   * @param {'rate'|'angle'} [o.gimbalMode] – tryb gimbala, domyślnie 'rate'
   * @param {boolean} [o.withAccessories]
   * @param {object} [o.params] – nadpisania parametrów ilustracyjnych
   * @param {Record<string, Function>} [o.handlers] – obsługa poleceń: (args, loop) → przyczyna odrzucenia | undefined
   * @param {number} [o.sampleEvery]
   * @param {object} [o.world] – świat kolizji (obszar z danych); obszar testowy – domyślny (collisionWorldFor)
   * @param {{ nmt: string, obstacles: string }|null} [o.areaSha256] – sumy SHA-256 siatek obszaru (obszar testowy – null)
   * @param {string} [o.controller] – rodzaj kontrolera (CONTROLLERS), domyślnie 'klawiatura'
   * @param {string|null} [o.exerciseId] – identyfikator ćwiczenia (format 4); null – lot swobodny
   * @param {string|null} [o.wariant] – wariant ćwiczenia (format 4)
   * @param {string|null} [o.przeszkodySha256] – SHA-256 pliku obiektów obszaru (format 4; liczy wywołujący)
   * @param {(loop: SimLoop) => object|null} [o.ocenaFn] – funkcja oceny wywoływana w finish() przy każdej drodze końca
   *   sesji (także po rozbiciu); wynik (obiekt z liczbą `wersja`) → meta.exercise.ocena. Tylko odczyt stanu; błąd lub
   *   zły wynik nie blokuje końca sesji (ocena zostaje null, opis w `ocenaBlad`).
   */
  constructor({
    profiles, profileId, seed, flightCategory, areaId = 'test-1x1',
    switchPos = DEFAULT_SWITCH, fPosition = DEFAULT_F_POSITION, gimbalMode = 'rate',
    withAccessories = false, params, handlers = {}, sampleEvery = SAMPLE_EVERY, world = null,
    areaSha256 = null, controller = 'klawiatura',
    exerciseId = null, wariant = null, przeszkodySha256 = null, ocenaFn = null,
  }) {
    const profile = profiles?.[profileId];
    if (!profile) throw new Error(`Nieznany profil drona: ${profileId}`);
    if (!['otwarta', 'szczegolna'].includes(flightCategory)) throw new Error('Kategoria lotu musi być „otwarta” albo „szczegolna”');
    const avail = profileAvailability(profileId, flightCategory, profiles);
    if (!avail.available) throw new Error(`Profil „${profile.label}” niedostępny w kategorii ${flightCategory}: ${avail.reason}`);
    if (!F_POSITIONS.includes(fPosition)) throw new Error(`Pozycja F musi być „T” albo „A”, otrzymano: ${fPosition}`);
    if (!GIMBAL_MODES.includes(gimbalMode)) throw new Error(`Nieznany tryb gimbala: ${gimbalMode}`);
    if (!CONTROLLERS.includes(controller)) throw new Error(`Nieznany rodzaj kontrolera: ${controller} (dozwolone: ${CONTROLLERS.join(', ')})`);
    if (exerciseId !== null && typeof exerciseId !== 'string') throw new Error('Identyfikator ćwiczenia musi być tekstem albo null');
    if (wariant !== null && typeof wariant !== 'string') throw new Error('Wariant ćwiczenia musi być tekstem albo null');
    if (przeszkodySha256 !== null && !/^[0-9a-f]{64}$/.test(przeszkodySha256)) throw new Error('Suma SHA-256 pliku obiektów musi być null albo 64 znakami szesnastkowymi');
    if (ocenaFn !== null && typeof ocenaFn !== 'function') throw new Error('Ocena (ocenaFn) musi być funkcją albo null');
    const mode = effectiveMode(profile, switchPos, fPosition); // błąd po polsku, gdy pozycji nie ma w profilu
    this.profiles = profiles;
    this.hz = PHYS_HZ;
    this.tick = 0;
    this.sampleEvery = sampleEvery;
    this.rng = createRng(normalizeSeed(seed));
    this.bus = new EventBus();
    this.queue = new CommandQueue();
    this.clock = new FixedStepClock({ hz: PHYS_HZ, maxFrameDt: MAX_FRAME_DT });
    this.handlers = { ...handlers };
    this.model = new FlightModel({ profile, mode, params, withAccessories, world: collisionWorldFor(areaId, world) });
    this.switchPos = switchPos;
    this.fPosition = fPosition;
    this.gimbalMode = gimbalMode;
    this.controller = controller;
    this._pendingSettings = [];
    this._lastFrame = normalizeFrame();
    this._lastRecordedFrame = null;
    this.finished = false;
    this.ocenaFn = ocenaFn;
    /** Opis błędu funkcji oceny przy finish() (null – brak błędu); ocena w dzienniku zostaje wtedy null. */
    this.ocenaBlad = null;

    this.log = createLog({
      appVersion: APP_VERSION,
      modelRevision: MODEL_REVISION,
      seed: this.rng.seed,
      hz: PHYS_HZ,
      sampleEvery,
      exercise: { profileId, flightCategory, areaId, exerciseId, wariant, ocena: null },
      init: { switchPos, fPosition, mode, gimbalMode, withAccessories, params: structuredClone(this.model.params) },
      collision: { promienKuliM: profile.collision.promienKuliM, progTerenuMs: profile.collision.progTerenuMs },
      areaSha256: areaSha256 ? { nmt: areaSha256.nmt, obstacles: areaSha256.obstacles } : null,
      controller,
      przeszkodySha256,
      savedAt: null,
    });

    this.bus.setTick(0);
    this.bus.emit('sesja.start', { profileId, seed: this.rng.seed });
    this._flush();
    this._sample();
  }

  /** Czas symulacji [s] wyliczany z numeru kroku. */
  get time() {
    return this.tick / this.hz;
  }

  // ---------- ustawienia (stosowane na początku następnego kroku) ----------

  /** Pozycja przełącznika po zastosowaniu oczekujących zmian (ostatnia zgłoszona albo bieżąca). */
  get targetSwitchPos() {
    return this._lastPending('switchPos', this.switchPos);
  }

  /** Pozycja F (T / A) po zastosowaniu oczekujących zmian. */
  get targetFPosition() {
    return this._lastPending('fPosition', this.fPosition);
  }

  _lastPending(key, current) {
    for (let i = this._pendingSettings.length - 1; i >= 0; i--) if (this._pendingSettings[i].key === key) return this._pendingSettings[i].value;
    return current;
  }

  /** Przełącznik trybów (F / N / S; „Mini4”: A / N / S) – działa także w locie. */
  setSwitch(pos) {
    const p = this.model.profile;
    if (!p.modes.includes(pos)) throw new Error(`Pozycja przełącznika ${pos} nie istnieje w profilu „${p.label}” (dostępne: ${p.modes.join(' / ')})`);
    this._pendingSettings.push({ key: 'switchPos', value: pos });
  }

  /**
   * Pozycja F (T / A) – wybierana tylko przy przełączniku w F (decyzja z 23.11.2026, po teście ręcznym), na ziemi
   * i w locie, od następnego kroku; zmiana T↔A daje `tryb.zmiana` (sposob: 'reczna'). Przy przełączniku w N / S
   * zmiana jest odrzucana bez zmiany stanu i dziennika; zapamiętana pozycja (domyślnie A) obowiązuje po
   * przełączeniu na F. Przełącznik oceniany po oczekujących zmianach (targetSwitchPos).
   * Zwraca { ok: true } albo { ok: false, przyczyna }.
   */
  setFPosition(pos) {
    const p = this.model.profile;
    if (!p.modes.includes('F')) return { ok: false, przyczyna: `profil „${p.label}” nie ma pozycji F` };
    if (!F_POSITIONS.includes(pos)) return { ok: false, przyczyna: `pozycja F musi być „T” albo „A”, otrzymano: ${pos}` };
    if (this.targetSwitchPos !== 'F') return { ok: false, przyczyna: 'pozycję F (T / A) można wybrać tylko przy przełączniku w F' };
    this._pendingSettings.push({ key: 'fPosition', value: pos });
    return { ok: true };
  }

  /** Tryb gimbala – poza stanem symulacji, zapis do odtworzenia widoku kamery. */
  setGimbalMode(mode) {
    if (!GIMBAL_MODES.includes(mode)) throw new Error(`Nieznany tryb gimbala: ${mode}`);
    this._pendingSettings.push({ key: 'gimbalMode', value: mode });
  }

  setParams(patch) {
    if (!patch || typeof patch !== 'object') throw new Error('Parametry muszą być obiektem');
    for (const [k, v] of Object.entries(patch)) if (!Number.isFinite(v)) throw new Error(`Parametr ${k} musi być liczbą`);
    this._pendingSettings.push({ key: 'params', value: { ...patch } });
  }

  setAccessories(on) {
    this._pendingSettings.push({ key: 'accessories', value: !!on });
  }

  /** Rodzaj kontrolera (zmiana źródła wejścia w trakcie sesji) – poza stanem modelu, od następnego kroku. */
  setController(c) {
    if (!CONTROLLERS.includes(c)) throw new Error(`Nieznany rodzaj kontrolera: ${c} (dozwolone: ${CONTROLLERS.join(', ')})`);
    this._pendingSettings.push({ key: 'controller', value: c });
  }

  _applySetting({ key, value }) {
    const m = this.model;
    if (key === 'switchPos' || key === 'fPosition') {
      const old = { switchPos: this.switchPos, fPosition: this.fPosition };
      if (key === 'switchPos') this.switchPos = value;
      else this.fPosition = value;
      const mode = effectiveMode(m.profile, this.switchPos, this.fPosition);
      if (mode !== m.mode) {
        const z = m.mode;
        m.setMode(mode);
        this.bus.emit('tryb.zmiana', { z, do: mode, sposob: 'reczna', przelacznik: this.switchPos, pozycjaF: this.fPosition });
      } else {
        this.bus.emit('ustawienia.zmiana', { klucz: key === 'switchPos' ? 'przelacznik' : 'pozycjaF', stara: old[key], nowa: value });
      }
    } else if (key === 'gimbalMode') {
      const old = this.gimbalMode;
      this.gimbalMode = value;
      this.bus.emit('ustawienia.zmiana', { klucz: 'gimbal', stara: old, nowa: value });
    } else if (key === 'params') {
      const old = Object.fromEntries(Object.keys(value).map((k) => [k, m.params[k] ?? null]));
      m.setParams(value);
      this.bus.emit('ustawienia.zmiana', { klucz: 'params', stara: old, nowa: value });
    } else if (key === 'accessories') {
      const old = m.withAccessories;
      m.setAccessories(value);
      this.bus.emit('ustawienia.zmiana', { klucz: 'akcesoria', stara: old, nowa: value });
    } else if (key === 'controller') {
      const old = this.controller;
      this.controller = value;
      this.bus.emit('ustawienia.zmiana', { klucz: 'kontroler', stara: old, nowa: value });
    }
    this.log.settings.push({ t: this.tick, key, value: structuredClone(value) });
  }

  // ---------- polecenia ----------

  /** Dodaje polecenie; wykonanie na początku kroku tick+1 albo w kroku z `at` [s] (nie wcześniej). */
  enqueue(command) {
    const at = command?.at;
    const fromAt = Number.isFinite(at) && at >= 0 ? Math.round(at * this.hz) : 0;
    this._enqueueAt(command, Math.max(this.tick + 1, fromAt));
  }

  _enqueueAt(command, dueTick) {
    this.queue.push(command, dueTick);
    this.log.commands.push({ t: dueTick, command: structuredClone(command) });
  }

  _applyCommands() {
    for (const { command: c } of this.queue.takeDue(this.tick)) {
      const ref = { id: c?.id ?? null, cmd: c?.cmd ?? null, source: c?.source ?? null };
      let reason = validateCommand(c);
      const handler = reason ? null : this.handlers[c.cmd];
      if (!reason && !handler) reason = 'polecenie nieobsługiwane w tej wersji (brak warstwy – P1)';
      if (!reason) reason = handler(structuredClone(c.args), this) ?? null;
      if (reason) {
        this.bus.emit('polecenie.odrzucone', { ...ref, przyczyna: reason });
      } else {
        this.bus.emit('polecenie.przyjete', ref);
        this.bus.emit('polecenie.wykonane', ref);
      }
    }
  }

  // ---------- krok ----------

  /** Jeden krok symulacji z ramką wejścia. */
  stepTick(input) {
    if (this.finished) throw new Error('Sesja zakończona');
    this.tick += 1;
    this.bus.setTick(this.tick);

    for (const s of this._pendingSettings.splice(0)) this._applySetting(s);
    this._applyCommands();

    const frame = normalizeFrame(input);
    if (!sameFrame(frame, this._lastRecordedFrame)) {
      this.log.inputs.push({ t: this.tick, frame });
      this._lastRecordedFrame = frame;
    }
    this._lastFrame = frame;

    const wasLanded = this.model.landed;
    this.model.step(frame, DT);
    if (wasLanded && !this.model.landed) this.bus.emit('lot.start', {});
    if (!wasLanded && this.model.landed) this.bus.emit('lot.przyziemienie', {});
    const crash = this.model.crash;
    if (crash) {
      // format 4: identyfikator uderzonego obiektu tylko w danych zdarzenia (poza model.crash i skrótem stanu)
      const obiekt = this.model.crashObiekt;
      this.bus.emit('lot.rozbicie', typeof obiekt === 'string' ? { ...crash, obiekt } : crash);
    }

    this._flush();
    if (this.tick % this.sampleEvery === 0) this._sample();
    if (crash) this.finish('rozbicie'); // koniec sesji z przyczyną (lot.rozbicie); wyjście – reset / nowa sesja
  }

  /** Czas klatki [s] → akumulator → n kroków z tą samą ramką. Zwraca n. */
  advance(frameDt, input) {
    const n = this.clock.advance(frameDt);
    for (let i = 0; i < n; i++) this.stepTick(input);
    return n;
  }

  /**
   * Kończy sesję: zdarzenie `sesja.koniec` { tick, przyczyna }, skrót końcowy, `end.przyczyna` (END_REASONS).
   * Domyślnie 'reset' (koniec na polecenie pilota); rozbicie – 'rozbicie' (stepTick). Sesja już zakończona – bez zmian.
   * Format 4: po skrócie końcowym – ocena (`ocenaFn`) do meta.exercise.ocena; bez wpływu na skróty i zdarzenia.
   */
  finish(przyczyna = 'reset') {
    if (this.finished) return this.log.end;
    if (!END_REASONS.includes(przyczyna)) throw new Error(`Nieznana przyczyna końca sesji: ${przyczyna} (dozwolone: ${END_REASONS.join(', ')})`);
    this.bus.emit('sesja.koniec', { tick: this.tick, przyczyna });
    this._flush();
    this.finished = true;
    this.log.end = { tick: this.tick, hash: this.hash(), przyczyna };
    this._ocena();
    return this.log.end;
  }

  /** Ocena przy końcu sesji: wynik funkcji `ocenaFn` (obiekt z liczbą `wersja`) → meta.exercise.ocena; błąd nie blokuje końca. */
  _ocena() {
    if (!this.ocenaFn) return;
    try {
      const o = this.ocenaFn(this);
      if (isValidOcena(o)) this.log.meta.exercise.ocena = o === null ? null : structuredClone(o);
      else this.ocenaBlad = 'wynik oceny musi być null albo obiektem z liczbą „wersja”';
    } catch (err) {
      this.ocenaBlad = String((err && err.message) || err);
    }
  }

  _flush() {
    for (const ev of this.bus.flush()) this.log.events.push(ev);
  }

  /** Stan symulacji do skrótu (bez renderowania i bez metadanych). */
  snapshot() {
    const m = this.model;
    return {
      tick: this.tick,
      rng: this.rng.getState(),
      seq: this.bus.seq,
      frame: this._lastFrame,
      controls: { switchPos: this.switchPos, fPosition: this.fPosition },
      model: {
        pos: m.pos, vel: m.vel, heading: m.heading, yawRate: m.yawRate, tilt: m.tilt, accel: m.accel,
        landed: m.landed, time: m.time, mode: m.mode, withAccessories: m.withAccessories, params: m.params,
        // rozbicie tylko, gdy wystąpiło – skróty lotów bez rozbicia jak przed etapem 4A
        ...(m.crash ? { crash: m.crash } : {}),
      },
    };
  }

  hash() {
    return stateHash(this.snapshot());
  }

  _sample() {
    const m = this.model;
    this.log.samples.push({ t: this.tick, pos: { ...m.pos }, vel: { ...m.vel }, mode: m.mode, socPct: null, hash: this.hash() });
  }
}

/**
 * Odtwarza lot z dziennika: ziarno + stan początkowy + wejścia, ustawienia i polecenia.
 * Zwraca pętlę po odtworzeniu, skrót końcowy, listę rozbieżności skrótów próbek i ostrzeżenia o rewizji
 * modelu (`warnings`; `revision` – bieżąca rewizja, domyślnie MODEL_REVISION).
 * Format 4: ćwiczenie, wariant i suma pliku obiektów przenoszone z nagłówka (sumę sprawdza wywołujący – przed replay);
 * `onStep(loop, tick)` – po każdym kroku, tylko odczyt stanu (miary oceny z odtworzenia); `ocenaFn` – jak w SimLoop.
 */
export function replay(log, { profiles, handlers = {}, revision = MODEL_REVISION, world = null, onStep = null, ocenaFn = null } = {}) {
  const { meta } = log;
  const loop = new SimLoop({
    profiles, handlers, world,
    profileId: meta.exercise.profileId,
    seed: meta.seed,
    flightCategory: meta.exercise.flightCategory,
    areaId: meta.exercise.areaId,
    switchPos: meta.init.switchPos,
    fPosition: meta.init.fPosition,
    gimbalMode: meta.init.gimbalMode,
    withAccessories: meta.init.withAccessories,
    params: meta.init.params,
    sampleEvery: meta.sampleEvery ?? SAMPLE_EVERY,
    areaSha256: meta.areaSha256 ?? null,
    controller: meta.controller ?? 'klawiatura',
    exerciseId: meta.exercise.exerciseId ?? null,
    wariant: meta.exercise.wariant ?? null,
    przeszkodySha256: meta.przeszkodySha256 ?? null,
    ocenaFn,
  });
  const endTick = log.end?.tick ?? Math.max(0, ...log.inputs.map((e) => e.t), ...log.settings.map((e) => e.t), ...log.commands.map((e) => e.t));
  const byTick = (arr) => {
    const m = new Map();
    for (const e of arr) (m.get(e.t) ?? m.set(e.t, []).get(e.t)).push(e);
    return m;
  };
  const inputs = byTick(log.inputs);
  const settings = byTick(log.settings);
  const commands = byTick(log.commands);
  // polecenia zaplanowane przed krokiem 1 nie istnieją (najwcześniej tick 1)
  let frame = normalizeFrame();
  for (let k = 1; k <= endTick; k++) {
    for (const s of settings.get(k) ?? []) loop._pendingSettings.push({ key: s.key, value: structuredClone(s.value) });
    for (const c of commands.get(k) ?? []) loop._enqueueAt(c.command, k);
    const fi = inputs.get(k);
    if (fi) frame = fi[fi.length - 1].frame;
    if (loop.finished) break; // rozbicie zakończyło sesję wcześniej niż w nagraniu – rozbieżność widać w skrótach
    loop.stepTick(frame);
    if (onStep) onStep(loop, k);
  }
  if (log.end) loop.finish(log.end.przyczyna ?? 'reset'); // po rozbiciu sesja już zakończona (end.przyczyna 'rozbicie')
  const expected = new Map(log.samples.map((s) => [s.t, s.hash]));
  const mismatches = loop.log.samples.filter((s) => expected.has(s.t) && expected.get(s.t) !== s.hash).map((s) => ({ t: s.t, oczekiwany: expected.get(s.t), otrzymany: s.hash }));
  const warnings = revisionWarnings(meta.modelRevision, revision);
  const now = loop.log.meta.collision;
  if (meta.collision && (meta.collision.promienKuliM !== now.promienKuliM || meta.collision.progTerenuMs !== now.progTerenuMs)) {
    warnings.push(`Parametry kolizji dziennika (kula ${meta.collision.promienKuliM} m, próg ${meta.collision.progTerenuMs} m/s) różnią się od bieżącego profilu (kula ${now.promienKuliM} m, próg ${now.progTerenuMs} m/s) – skróty mogą się różnić.`);
  }
  return { loop, finalHash: loop.hash(), mismatches, warnings };
}

/**
 * Ostrzeżenia (nie błędy) o rewizji modelu przy odtwarzaniu: inna rewizja albo niezatwierdzone zmiany
 * („-dirty”) – model mógł się zmienić, więc rozbieżność skrótów nie musi oznaczać błędu determinizmu.
 */
export function revisionWarnings(logRevision, current = MODEL_REVISION) {
  const out = [];
  if (logRevision !== current) {
    out.push(`Rewizja modelu dziennika (${logRevision}) różni się od bieżącej (${current}) – przy zmianie modelu skróty mogą się różnić.`);
  } else if (current.endsWith('-dirty')) {
    out.push(`Rewizja modelu ${current} zawiera niezatwierdzone zmiany – zgodność kodu nagrania i odtworzenia nie jest pewna.`);
  }
  return out;
}
