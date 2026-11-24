// Kreator mapowania pada (P4 etap 1): logika bez DOM. Interfejs kreatora – P4 etap 2.
//
// Przebieg: start(migawka spoczynkowa) → dla każdego kroku użytkownik porusza jednym elementem (oś albo przycisk),
// kreator wykrywa element o największym ruchu względem spoczynku (próg – ILUSTRACYJNE), czeka na puszczenie
// i przechodzi dalej. Oś logiczna ma dwa kroki: kierunek „+” i „−”:
//   - ta sama oś urządzenia w przeciwnych kierunkach → przypisanie 'axis' (min/środek/max z ruchu, odwrócenie),
//   - inne elementy (np. dwa spusty, dwa przyciski) → przypisanie 'pair' (wartość = plus − minus).
// Kolizja: element przypisany już do innej osi lub akcji (m.in. gimbal i zoom na tym samym elemencie) albo ten sam
// kierunek tej samej osi – ostrzeżenie, krok bez zmian (czeka na inny element).
// Gimbal, zoom i akcje przycisków są opcjonalne (pomiń); drążki – wymagane.

import { ACTIONS, DEFAULT_DEADZONE, MAPPING_SCHEMA, MAX_DEADZONE, REQUIRED_AXES, snapshotPad, validateMapping } from './mapping.js';

/** Próg wykrycia ruchu elementu względem spoczynku (0…1 dla przycisku, różnica wartości osi) – ILUSTRACYJNE. */
export const DETECT_THRESHOLD = 0.5;

/** Polskie nazwy osi logicznych i akcji (komunikaty kreatora; bez nazw producenta). */
export const TARGET_LABELS = Object.freeze({
  throttle: 'gaz (throttle)',
  yaw: 'obrót (yaw)',
  pitch: 'pochylenie (pitch)',
  roll: 'przechylenie (roll)',
  gimbal: 'gimbal',
  zoom: 'powiększenie (zoom)',
  switch1: 'przełącznik – pozycja 1 (F; „Mini4”: A)',
  switch2: 'przełącznik – pozycja 2 (N)',
  switch3: 'przełącznik – pozycja 3 (S)',
  fPosition: 'pozycja F: T / A',
  camera: 'następna kamera',
});

const axisSteps = (target, plusPrompt, minusPrompt, optional = false) => [
  { kind: 'axis', target, dir: 'plus', optional, prompt: plusPrompt },
  { kind: 'axis', target, dir: 'minus', optional, prompt: minusPrompt },
];

/** Kroki kreatora – Mode 2 (kolejność jak w docs/test-reczny.md, etap 2). */
export const WIZARD_STEPS = Object.freeze([
  ...axisSteps('throttle', 'Lewy drążek: wychyl w górę (gaz – wznoszenie), potem puść.', 'Lewy drążek: wychyl w dół, potem puść.'),
  ...axisSteps('yaw', 'Lewy drążek: wychyl w prawo (obrót w prawo), potem puść.', 'Lewy drążek: wychyl w lewo, potem puść.'),
  ...axisSteps('pitch', 'Prawy drążek: wychyl w górę (lot do przodu), potem puść.', 'Prawy drążek: wychyl w dół, potem puść.'),
  ...axisSteps('roll', 'Prawy drążek: wychyl w prawo (lot w prawo), potem puść.', 'Prawy drążek: wychyl w lewo, potem puść.'),
  ...axisSteps('gimbal', 'Gimbal w górę: naciśnij przycisk lub porusz osią, potem puść.', 'Gimbal w dół: naciśnij przycisk lub porusz osią, potem puść.', true),
  ...axisSteps('zoom', 'Przybliżenie: naciśnij spust lub przycisk, potem puść.', 'Oddalenie: naciśnij spust lub przycisk, potem puść.', true),
  ...ACTIONS.map((a) => ({ kind: 'action', target: a, dir: null, optional: true, prompt: `Przycisk: ${TARGET_LABELS[a]} – naciśnij i puść.` })),
]);

/** Opis elementu w komunikacie – tylko numery (bez nazw urządzenia). */
export const describeElement = (c) => (c.kind === 'button' ? `przycisk ${c.index}` : `oś ${c.index}`);

/**
 * @typedef {{ kind: 'axis'|'button', index: number, sign: 1|-1, extreme: number }} Detected
 *   axis: sign – kierunek ruchu względem spoczynku, extreme – wartość osi najdalej od spoczynku;
 *   button: sign = 1, extreme – największa wartość przycisku.
 */

export class MappingWizard {
  /**
   * @param {object} [o]
   * @param {number} [o.threshold] – próg wykrycia (ILUSTRACYJNE)
   * @param {number} [o.deadzone] – strefa martwa mapowania (domyślnie 5%, ILUSTRACYJNE)
   * @param {ReadonlyArray<object>} [o.steps]
   */
  constructor({ threshold = DETECT_THRESHOLD, deadzone = DEFAULT_DEADZONE, steps = WIZARD_STEPS } = {}) {
    this.threshold = threshold;
    this.steps = steps;
    this.deadzone = DEFAULT_DEADZONE;
    this.setDeadzone(deadzone);
    this.phase = 'nowy'; // 'nowy' | 'oczekiwanie' | 'puszczenie' | 'gotowy' | 'anulowany'
    this.stepIndex = 0;
    this.rest = null;
    this.warning = null;
    /** Wykryte elementy: klucz `${target}:${dir}` → Detected. */
    this.detected = {};
    this._held = null; // element trzymany w bieżącym kroku (Detected) albo { collision: Detected }
  }

  /** Bieżący krok (albo null po zakończeniu). */
  get step() {
    return this.phase === 'oczekiwanie' || this.phase === 'puszczenie' ? this.steps[this.stepIndex] : null;
  }

  get state() {
    return {
      phase: this.phase,
      stepIndex: this.stepIndex,
      total: this.steps.length,
      step: this.step,
      warning: this.warning,
    };
  }

  /** Strefa martwa (0…MAX_DEADZONE). Zwraca { ok, przyczyna? }. */
  setDeadzone(v) {
    if (!(Number.isFinite(v) && v >= 0 && v <= MAX_DEADZONE))
      return { ok: false, przyczyna: `strefa martwa musi być liczbą od 0 do ${MAX_DEADZONE}` };
    this.deadzone = v;
    return { ok: true };
  }

  /** Początek: migawka urządzenia w spoczynku (wszystko puszczone, drążki wyśrodkowane). */
  start(pad) {
    const snap = snapshotPad(pad);
    if (!snap) throw new Error('Kreator: brak pada – podłącz pad i naciśnij dowolny przycisk');
    this.rest = snap;
    this.detected = {};
    this.stepIndex = 0;
    this.warning = null;
    this._held = null;
    this.phase = this.steps.length ? 'oczekiwanie' : 'gotowy';
    return this.state;
  }

  /** Kolejna migawka urządzenia (np. co klatkę). */
  feed(pad) {
    if (this.phase !== 'oczekiwanie' && this.phase !== 'puszczenie') return this.state;
    const snap = snapshotPad(pad);
    if (!snap) return this.state;
    if (this.phase === 'oczekiwanie') this._detect(snap);
    else this._waitRelease(snap);
    return this.state;
  }

  /** Pominięcie kroku opcjonalnego (oś opcjonalna – oba kierunki). Zwraca { ok, przyczyna? }. */
  skip() {
    const s = this.step;
    if (!s) return { ok: false, przyczyna: 'kreator nie jest w trakcie' };
    if (!s.optional) return { ok: false, przyczyna: `${TARGET_LABELS[s.target]} – krok wymagany, nie można pominąć` };
    if (s.kind === 'axis') {
      delete this.detected[`${s.target}:plus`];
      delete this.detected[`${s.target}:minus`];
      while (this.steps[this.stepIndex]?.target === s.target) this.stepIndex += 1;
    } else {
      this.stepIndex += 1;
    }
    this._held = null;
    this.warning = null;
    this.phase = this.stepIndex >= this.steps.length ? 'gotowy' : 'oczekiwanie';
    return { ok: true };
  }

  cancel() {
    this.phase = 'anulowany';
    this._held = null;
    return this.state;
  }

  /**
   * Gotowe mapowanie (ControllerMapping) albo null, gdy kreator nie zakończył się powodzeniem.
   * `createdAt` podaje wywołujący (np. ISO 8601) – moduł nie czyta zegara.
   */
  result({ createdAt = null } = {}) {
    if (this.phase !== 'gotowy') return null;
    const axes = {};
    for (const target of new Set(this.steps.filter((s) => s.kind === 'axis').map((s) => s.target))) {
      const p = this.detected[`${target}:plus`];
      const m = this.detected[`${target}:minus`];
      if (p && m) axes[target] = this._binding(p, m);
    }
    const buttons = {};
    for (const s of this.steps) {
      if (s.kind !== 'action') continue;
      const d = this.detected[`${s.target}:`];
      if (d) buttons[s.target] = this._element(d);
    }
    const r = validateMapping({ schema: MAPPING_SCHEMA, kind: 'pad', deadzone: this.deadzone, axes, buttons, createdAt });
    if (!r.ok) throw new Error(`Kreator: błędne mapowanie (${r.przyczyna})`);
    for (const k of REQUIRED_AXES) if (!r.mapping.axes[k]) throw new Error(`Kreator: brak przypisania ${k}`);
    return r.mapping;
  }

  // ---------- wewnętrzne ----------

  _delta(kind, index, snap) {
    return kind === 'button'
      ? (snap.buttons[index] ?? 0) - (this.rest.buttons[index] ?? 0)
      : (snap.axes[index] ?? 0) - (this.rest.axes[index] ?? 0);
  }

  /** Element o największym ruchu powyżej progu (oś: |różnica|, przycisk: wzrost wartości). */
  _strongest(snap) {
    let best = null;
    let bestMag = this.threshold;
    snap.axes.forEach((v, index) => {
      const d = this._delta('axis', index, snap);
      if (Math.abs(d) >= bestMag) {
        bestMag = Math.abs(d);
        best = { kind: 'axis', index, sign: d > 0 ? 1 : -1, extreme: v };
      }
    });
    snap.buttons.forEach((v, index) => {
      const d = this._delta('button', index, snap);
      if (d >= bestMag) {
        bestMag = d;
        best = { kind: 'button', index, sign: 1, extreme: v };
      }
    });
    return best;
  }

  /** Nazwa celu, który już używa elementu (albo null). */
  _collision(c, step) {
    for (const [key, d] of Object.entries(this.detected)) {
      if (d.kind !== c.kind || d.index !== c.index) continue;
      const [target, dir] = key.split(':');
      // ta sama oś urządzenia w przeciwnym kierunku tej samej osi logicznej – dozwolone (przypisanie 'axis')
      if (step.kind === 'axis' && target === step.target && dir !== step.dir && c.kind === 'axis' && d.sign !== c.sign) continue;
      return target;
    }
    return null;
  }

  _detect(snap) {
    const c = this._strongest(snap);
    if (!c) return;
    const step = this.steps[this.stepIndex];
    const other = this._collision(c, step);
    if (other) {
      this.warning = {
        kod: 'kolizja',
        tekst: `${describeElement(c)} jest już przypisany: ${TARGET_LABELS[other]}. Puść i użyj innego elementu.`,
      };
      this._held = { collision: c };
    } else {
      this.warning = null;
      this._held = c;
    }
    this.phase = 'puszczenie';
  }

  _waitRelease(snap) {
    const h = this._held;
    const c = h.collision ?? h;
    const d = this._delta(c.kind, c.index, snap);
    const released = c.kind === 'button' ? d < this.threshold : Math.abs(d) < this.threshold || Math.sign(d) !== c.sign;
    if (!h.collision && !released) {
      // pełne wychylenie: zapamiętaj wartość najdalej od spoczynku
      const v = c.kind === 'button' ? snap.buttons[c.index] : snap.axes[c.index];
      if (c.kind === 'button' ? v > c.extreme : (v - c.extreme) * c.sign > 0) c.extreme = v;
    }
    if (!released) return;
    this._held = null;
    if (h.collision) {
      this.phase = 'oczekiwanie'; // ten sam krok – czeka na inny element (ostrzeżenie zostaje do kolejnego wykrycia)
      return;
    }
    const step = this.steps[this.stepIndex];
    this.detected[`${step.target}:${step.dir ?? ''}`] = c;
    this.stepIndex += 1;
    this.phase = this.stepIndex >= this.steps.length ? 'gotowy' : 'oczekiwanie';
  }

  _element(d) {
    if (d.kind === 'button') return { kind: 'button', index: d.index };
    return { kind: 'axis', index: d.index, rest: this.rest.axes[d.index] ?? 0, full: d.extreme };
  }

  _binding(p, m) {
    if (p.kind === 'axis' && m.kind === 'axis' && p.index === m.index && p.sign !== m.sign) {
      const center = this.rest.axes[p.index] ?? 0;
      return {
        type: 'axis',
        index: p.index,
        invert: p.extreme < center,
        min: Math.min(p.extreme, m.extreme),
        center,
        max: Math.max(p.extreme, m.extreme),
      };
    }
    return { type: 'pair', plus: this._element(p), minus: this._element(m) };
  }
}
