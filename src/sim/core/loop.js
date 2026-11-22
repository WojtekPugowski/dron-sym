// Pętla symulacji stałokrokowej z ziarnem (P1, docs/architektura-fizyki.md §1, §9).
//
// - Jedyny zegar symulacji: numer kroku `tick` (czas [s] = tick / hz). Krok 120 Hz – §8.1.
// - Czas klatki z renderowania trafia tylko do akumulatora (FixedStepClock).
// - Losowość wyłącznie z `this.rng` (ziarno w dzienniku).
// - Kolejność w kroku: zmiany ustawień → polecenia z kolejki → wejście → model lotu → zdarzenia
//   z obserwacji stanu → flush szyny → próbka co N kroków.
// - Model lotu (src/sim/flightModel.js) bez zmian zachowania – pętla woła model.step(frame, DT).

import { FlightModel, PHYS_HZ, DT, MAX_FRAME_DT } from '../flightModel.js';
import { createRng, normalizeSeed } from './rng.js';
import { EventBus } from './events.js';
import { CommandQueue, validateCommand } from './commands.js';
import { FixedStepClock } from './clock.js';
import { stateHash } from './hash.js';
import { createLog } from './flightLog.js';
import { APP_VERSION } from './appVersion.js';

/** Co ile kroków próbka stanu ze skrótem – ILUSTRACYJNE (1 s przy 120 Hz). */
export const SAMPLE_EVERY = 120;

const AXES = ['roll', 'pitch', 'yaw', 'throttle', 'gimbal', 'zoom'];
const BUTTONS = ['modeF', 'modeN', 'modeS', 'rth', 'pause', 'record', 'shutter'];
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

export class SimLoop {
  /**
   * @param {object} o
   * @param {Record<string, object>} o.profiles – PROFILES z src/profiles.js
   * @param {string} o.profileId
   * @param {number} o.seed – liczba całkowita (uint32)
   * @param {'otwarta'|'szczegolna'} o.flightCategory
   * @param {string} [o.areaId]
   * @param {string} [o.mode]
   * @param {boolean} [o.withAccessories]
   * @param {object} [o.params] – nadpisania parametrów ilustracyjnych
   * @param {Record<string, Function>} [o.handlers] – obsługa poleceń: (args, loop) → przyczyna odrzucenia | undefined
   * @param {number} [o.sampleEvery]
   */
  constructor({ profiles, profileId, seed, flightCategory, areaId = 'test-1x1', mode = 'N', withAccessories = false, params, handlers = {}, sampleEvery = SAMPLE_EVERY }) {
    const profile = profiles?.[profileId];
    if (!profile) throw new Error(`Nieznany profil drona: ${profileId}`);
    if (!['otwarta', 'szczegolna'].includes(flightCategory)) throw new Error('Kategoria lotu musi być „otwarta” albo „szczegolna”');
    this.profiles = profiles;
    this.hz = PHYS_HZ;
    this.tick = 0;
    this.sampleEvery = sampleEvery;
    this.rng = createRng(normalizeSeed(seed));
    this.bus = new EventBus();
    this.queue = new CommandQueue();
    this.clock = new FixedStepClock({ hz: PHYS_HZ, maxFrameDt: MAX_FRAME_DT });
    this.handlers = { ...handlers };
    this.model = new FlightModel({ profile, mode, params, withAccessories });
    this._pendingSettings = [];
    this._lastFrame = normalizeFrame();
    this._lastRecordedFrame = null;
    this.finished = false;

    this.log = createLog({
      appVersion: APP_VERSION,
      seed: this.rng.seed,
      hz: PHYS_HZ,
      sampleEvery,
      exercise: { profileId, flightCategory, areaId },
      init: { mode, withAccessories, params: structuredClone(this.model.params) },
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

  setMode(mode) {
    const p = this.model.profile;
    if (!(mode in p.horizontal)) throw new Error(`Tryb ${mode} nie istnieje w profilu ${p.id}`);
    this._pendingSettings.push({ key: 'mode', value: mode });
  }

  setParams(patch) {
    if (!patch || typeof patch !== 'object') throw new Error('Parametry muszą być obiektem');
    for (const [k, v] of Object.entries(patch)) if (!Number.isFinite(v)) throw new Error(`Parametr ${k} musi być liczbą`);
    this._pendingSettings.push({ key: 'params', value: { ...patch } });
  }

  setAccessories(on) {
    this._pendingSettings.push({ key: 'accessories', value: !!on });
  }

  _applySetting({ key, value }) {
    const m = this.model;
    if (key === 'mode') {
      const old = m.mode;
      m.setMode(value);
      this.bus.emit('tryb.zmiana', { z: old, do: value, sposob: 'reczna' });
    } else if (key === 'params') {
      const old = Object.fromEntries(Object.keys(value).map((k) => [k, m.params[k] ?? null]));
      m.setParams(value);
      this.bus.emit('ustawienia.zmiana', { klucz: 'params', stara: old, nowa: value });
    } else if (key === 'accessories') {
      const old = m.withAccessories;
      m.setAccessories(value);
      this.bus.emit('ustawienia.zmiana', { klucz: 'akcesoria', stara: old, nowa: value });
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

    this._flush();
    if (this.tick % this.sampleEvery === 0) this._sample();
  }

  /** Czas klatki [s] → akumulator → n kroków z tą samą ramką. Zwraca n. */
  advance(frameDt, input) {
    const n = this.clock.advance(frameDt);
    for (let i = 0; i < n; i++) this.stepTick(input);
    return n;
  }

  /** Kończy sesję: zdarzenie `sesja.koniec`, skrót końcowy. */
  finish() {
    if (this.finished) return this.log.end;
    this.bus.emit('sesja.koniec', { tick: this.tick });
    this._flush();
    this.finished = true;
    this.log.end = { tick: this.tick, hash: this.hash() };
    return this.log.end;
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
      model: {
        pos: m.pos, vel: m.vel, heading: m.heading, yawRate: m.yawRate, tilt: m.tilt, accel: m.accel,
        landed: m.landed, time: m.time, mode: m.mode, withAccessories: m.withAccessories, params: m.params,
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
 * Zwraca pętlę po odtworzeniu, skrót końcowy i listę rozbieżności skrótów próbek.
 */
export function replay(log, { profiles, handlers = {} } = {}) {
  const { meta } = log;
  const loop = new SimLoop({
    profiles, handlers,
    profileId: meta.exercise.profileId,
    seed: meta.seed,
    flightCategory: meta.exercise.flightCategory,
    areaId: meta.exercise.areaId,
    mode: meta.init.mode,
    withAccessories: meta.init.withAccessories,
    params: meta.init.params,
    sampleEvery: meta.sampleEvery ?? SAMPLE_EVERY,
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
    loop.stepTick(frame);
  }
  if (log.end) loop.finish();
  const expected = new Map(log.samples.map((s) => [s.t, s.hash]));
  const mismatches = loop.log.samples.filter((s) => expected.has(s.t) && expected.get(s.t) !== s.hash).map((s) => ({ t: s.t, oczekiwany: expected.get(s.t), otrzymany: s.hash }));
  return { loop, finalHash: loop.hash(), mismatches };
}
