// P4 etap 1: logika kreatora mapowania (src/input/mappingWizard.js) na danych udających pad
// (brak pada na sprzęcie – decyzja z 24.11.2026; kreator nie sprawdzony na sprzęcie – znane ograniczenie).
import { describe, it, expect } from 'vitest';
import { MappingWizard, WIZARD_STEPS, DETECT_THRESHOLD } from '../src/input/mappingWizard.js';
import { applyMapping, readActions, validateMapping, DEFAULT_DEADZONE, exportMapping } from '../src/input/mapping.js';

const DEVICE_ID = 'Producent Pro Controller (Vendor: 057e Product: 2069)';

/** Pad udający Gamepad API: osie 0–3 – drążki (w górę = −, jak w układzie „standard”), 6 osi, 17 przycisków. */
function fakePad({ axes = [0, 0, 0, 0, -1, -1] } = {}) {
  return { id: DEVICE_ID, index: 0, axes: [...axes], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })) };
}

/** Ruch elementu: wychylenie (kilka migawek do pełnej wartości) i powrót do spoczynku. */
function move(w, pad, el, value, steps = [0.6, 1]) {
  const rest = el.kind === 'axis' ? pad.axes[el.index] : 0;
  for (const f of steps) {
    const v = rest + (value - rest) * f;
    if (el.kind === 'axis') pad.axes[el.index] = v;
    else pad.buttons[el.index] = { value: v, pressed: v > 0 };
    w.feed(pad);
  }
  if (el.kind === 'axis') pad.axes[el.index] = rest;
  else pad.buttons[el.index] = { value: 0, pressed: false };
  return w.feed(pad);
}
const A = (index) => ({ kind: 'axis', index });
const B = (index) => ({ kind: 'button', index });

/** Pełny przebieg: drążki na osiach 0–3, gimbal – krzyżak (12/13), zoom – spusty analogowe (7/6), akcje 0–3. */
function fullRun(o = {}) {
  const pad = fakePad();
  const w = new MappingWizard(o);
  w.start(pad);
  move(w, pad, A(1), -1); // gaz w górę
  move(w, pad, A(1), 1);
  move(w, pad, A(0), 1); // obrót w prawo
  move(w, pad, A(0), -1);
  move(w, pad, A(3), -1); // pochylenie – do przodu
  move(w, pad, A(3), 1);
  move(w, pad, A(2), 1); // przechylenie w prawo
  move(w, pad, A(2), -1);
  move(w, pad, B(12), 1); // gimbal w górę
  move(w, pad, B(13), 1);
  move(w, pad, B(7), 0.9); // przybliżenie – prawy spust
  move(w, pad, B(6), 0.9);
  move(w, pad, B(0), 1); // switch1
  move(w, pad, B(1), 1); // switch2
  move(w, pad, B(2), 1); // switch3
  move(w, pad, B(3), 1); // fPosition
  return { w, pad };
}

describe('MappingWizard – pełny przebieg', () => {
  it('kroki: 12 kroków osi (+ i −) i 5 akcji', () => {
    expect(WIZARD_STEPS.length).toBe(17);
    expect(WIZARD_STEPS.filter((s) => !s.optional).map((s) => s.target)).toEqual(
      ['throttle', 'throttle', 'yaw', 'yaw', 'pitch', 'pitch', 'roll', 'roll'],
    );
  });

  it('wynik zgodny z Mode 2: w górę / w prawo = +, odwrócenie z kierunku ruchu, środek ze spoczynku', () => {
    const { w } = fullRun();
    expect(w.state.step.target).toBe('camera');
    expect(w.skip()).toEqual({ ok: true });
    expect(w.phase).toBe('gotowy');
    const m = w.result({ createdAt: '2026-11-24T10:00:00.000Z' });
    expect(validateMapping(m).ok).toBe(true);
    expect(m.axes.throttle).toEqual({ type: 'axis', index: 1, invert: true, min: -1, center: 0, max: 1 });
    expect(m.axes.yaw).toEqual({ type: 'axis', index: 0, invert: false, min: -1, center: 0, max: 1 });
    expect(m.axes.gimbal).toEqual({ type: 'pair', plus: { kind: 'button', index: 12 }, minus: { kind: 'button', index: 13 } });
    expect(m.axes.zoom).toEqual({ type: 'pair', plus: { kind: 'button', index: 7 }, minus: { kind: 'button', index: 6 } });
    expect(m.buttons).toEqual({ switch1: { kind: 'button', index: 0 }, switch2: { kind: 'button', index: 1 }, switch3: { kind: 'button', index: 2 }, fPosition: { kind: 'button', index: 3 } });
    expect(m.deadzone).toBe(DEFAULT_DEADZONE);
    expect(m.createdAt).toBe('2026-11-24T10:00:00.000Z');

    const pad = fakePad({ axes: [1, -1, 1, -1, -1, -1] });
    pad.buttons[12] = { value: 1 };
    pad.buttons[7] = { value: 1 };
    pad.buttons[2] = { value: 1 };
    expect(applyMapping(m, pad)).toEqual({ roll: 1, pitch: 1, yaw: 1, throttle: 1, gimbal: 1, zoom: 1 });
    expect(readActions(m, pad)).toEqual({ switch3: true });
  });

  it('identyfikator urządzenia nie trafia do stanu, ostrzeżeń ani wyniku', () => {
    const { w } = fullRun();
    w.skip();
    const text = JSON.stringify([w.state, w.result()]) + exportMapping(w.result());
    expect(text).not.toContain('057e');
    expect(text).not.toContain('Producent');
  });

  it('min/max z ruchu: pad, który nie dochodzi do ±1, daje pełne wychylenie', () => {
    const pad = fakePad();
    const w = new MappingWizard();
    w.start(pad);
    move(w, pad, A(1), -0.8, [0.7, 1, 0.9]); // najdalej −0,8 – zapamiętana wartość skrajna
    move(w, pad, A(1), 0.75);
    const b = w._binding(w.detected['throttle:plus'], w.detected['throttle:minus']);
    expect(b).toEqual({ type: 'axis', index: 1, invert: true, min: -0.8, center: 0, max: 0.75 });
  });

  it('spust jako oś (spoczynek −1): element „oś” z zakresem spoczynek → pełne wychylenie', () => {
    const pad = fakePad();
    const w = new MappingWizard();
    w.start(pad);
    for (const [el, v] of [[A(1), -1], [A(1), 1], [A(0), 1], [A(0), -1], [A(3), -1], [A(3), 1], [A(2), 1], [A(2), -1]]) move(w, pad, el, v);
    w.skip(); // gimbal
    move(w, pad, A(5), 1); // przybliżenie – spust jako oś 5
    move(w, pad, A(4), 1);
    while (w.phase !== 'gotowy') w.skip();
    const m = w.result();
    expect(m.axes.zoom).toEqual({ type: 'pair', plus: { kind: 'axis', index: 5, rest: -1, full: 1 }, minus: { kind: 'axis', index: 4, rest: -1, full: 1 } });
    expect(m.axes.gimbal).toBeUndefined();
    const p = fakePad({ axes: [0, 0, 0, 0, -1, 0] });
    expect(applyMapping({ ...m, deadzone: 0 }, p).zoom).toBeCloseTo(0.5, 12);
  });
});

describe('MappingWizard – wykrywanie', () => {
  it('szum poniżej progu (ILUSTRACYJNE) jest ignorowany', () => {
    const pad = fakePad();
    const w = new MappingWizard();
    w.start(pad);
    pad.axes[0] = DETECT_THRESHOLD - 0.1;
    pad.axes[2] = -0.2;
    pad.buttons[5] = { value: 0.3 };
    w.feed(pad);
    expect(w.state).toMatchObject({ phase: 'oczekiwanie', stepIndex: 0, warning: null });
  });

  it('wybiera element o największym ruchu; czeka na puszczenie przed kolejnym krokiem', () => {
    const pad = fakePad();
    const w = new MappingWizard();
    w.start(pad);
    pad.axes[1] = -1;
    pad.axes[0] = 0.6; // drążek poruszony po skosie – wygrywa oś 1
    w.feed(pad);
    expect(w.phase).toBe('puszczenie');
    w.feed(pad); // nadal trzymany
    expect(w.stepIndex).toBe(0);
    pad.axes[1] = 0;
    pad.axes[0] = 0;
    w.feed(pad);
    expect(w.state).toMatchObject({ phase: 'oczekiwanie', stepIndex: 1 });
    expect(w.detected['throttle:plus']).toMatchObject({ kind: 'axis', index: 1, sign: -1, extreme: -1 });
  });

  it('migawka bez pada – bez zmian; start bez pada – błąd', () => {
    const w = new MappingWizard();
    expect(() => w.start(null)).toThrow('brak pada');
    w.start(fakePad());
    expect(w.feed(null).phase).toBe('oczekiwanie');
  });
});

describe('MappingWizard – kolizje', () => {
  it('gimbal i zoom na tym samym elemencie – ostrzeżenie, krok bez zmian, potem inny element', () => {
    const pad = fakePad();
    const w = new MappingWizard();
    w.start(pad);
    for (const [el, v] of [[A(1), -1], [A(1), 1], [A(0), 1], [A(0), -1], [A(3), -1], [A(3), 1], [A(2), 1], [A(2), -1]]) move(w, pad, el, v);
    move(w, pad, B(12), 1);
    move(w, pad, B(13), 1);
    const at = w.stepIndex;
    expect(w.step).toMatchObject({ target: 'zoom', dir: 'plus' });
    move(w, pad, B(12), 1); // przycisk gimbala
    expect(w.stepIndex).toBe(at);
    expect(w.state.phase).toBe('oczekiwanie');
    expect(w.warning.kod).toBe('kolizja');
    expect(w.warning.tekst).toContain('przycisk 12');
    expect(w.warning.tekst).toContain('gimbal');
    move(w, pad, B(7), 1);
    expect(w.stepIndex).toBe(at + 1);
    expect(w.warning).toBeNull();
  });

  it('ten sam kierunek tej samej osi dla „−” – kolizja; przeciwny kierunek – przypisanie „axis”', () => {
    const pad = fakePad();
    const w = new MappingWizard();
    w.start(pad);
    move(w, pad, A(1), -1);
    move(w, pad, A(1), -1);
    expect(w.stepIndex).toBe(1);
    expect(w.warning.tekst).toContain('gaz');
    move(w, pad, A(1), 1);
    expect(w.stepIndex).toBe(2);
  });

  it('oś drążka użyta przez inną oś logiczną – kolizja (także w drugim kierunku)', () => {
    const pad = fakePad();
    const w = new MappingWizard();
    w.start(pad);
    move(w, pad, A(1), -1);
    move(w, pad, A(1), 1);
    move(w, pad, A(1), 1); // obrót na osi gazu
    expect(w.step.target).toBe('yaw');
    expect(w.warning.kod).toBe('kolizja');
  });

  it('akcja na przycisku już użytym (np. przez zoom) – kolizja', () => {
    const { w, pad } = (() => {
      const pad = fakePad();
      const w = new MappingWizard();
      w.start(pad);
      for (const [el, v] of [[A(1), -1], [A(1), 1], [A(0), 1], [A(0), -1], [A(3), -1], [A(3), 1], [A(2), 1], [A(2), -1]]) move(w, pad, el, v);
      w.skip();
      move(w, pad, B(7), 1);
      move(w, pad, B(6), 1);
      return { w, pad };
    })();
    expect(w.step.target).toBe('switch1');
    move(w, pad, B(6), 1);
    expect(w.step.target).toBe('switch1');
    expect(w.warning.tekst).toContain('powiększenie');
  });
});

describe('MappingWizard – pomijanie, anulowanie, strefa martwa', () => {
  it('krok wymagany nie może być pominięty; oś opcjonalna – pominięte oba kierunki', () => {
    const pad = fakePad();
    const w = new MappingWizard();
    w.start(pad);
    const r = w.skip();
    expect(r.ok).toBe(false);
    expect(r.przyczyna).toContain('wymagany');
    for (const [el, v] of [[A(1), -1], [A(1), 1], [A(0), 1], [A(0), -1], [A(3), -1], [A(3), 1], [A(2), 1], [A(2), -1]]) move(w, pad, el, v);
    move(w, pad, B(12), 1); // gimbal „+”, potem pominięcie na kroku „−”
    expect(w.step).toMatchObject({ target: 'gimbal', dir: 'minus' });
    w.skip();
    expect(w.step).toMatchObject({ target: 'zoom', dir: 'plus' });
    move(w, pad, B(12), 1); // przycisk zwolniony przez pominięty gimbal – już bez kolizji
    expect(w.warning).toBeNull();
    while (w.phase !== 'gotowy') w.skip();
    const m = w.result();
    expect(m.axes.gimbal).toBeUndefined();
    expect(m.axes.zoom).toBeUndefined(); // tylko „+” – oś bez pary pominięta
    expect(applyMapping(m, fakePad()).gimbal).toBe(0);
  });

  it('anulowanie → brak wyniku; wynik przed zakończeniem → null', () => {
    const pad = fakePad();
    const w = new MappingWizard();
    expect(w.result()).toBeNull();
    w.start(pad);
    move(w, pad, A(1), -1);
    expect(w.result()).toBeNull();
    w.cancel();
    expect(w.phase).toBe('anulowany');
    expect(w.result()).toBeNull();
    expect(w.feed(pad).phase).toBe('anulowany');
    expect(w.skip().ok).toBe(false);
  });

  it('strefa martwa ustawialna (0…0,5), domyślnie 5% (ILUSTRACYJNE)', () => {
    expect(new MappingWizard().deadzone).toBe(0.05);
    const w = new MappingWizard({ deadzone: 0.1 });
    expect(w.deadzone).toBe(0.1);
    expect(w.setDeadzone(0.6).ok).toBe(false);
    expect(w.setDeadzone(-0.01).ok).toBe(false);
    expect(w.setDeadzone(NaN).ok).toBe(false);
    expect(w.deadzone).toBe(0.1);
    expect(w.setDeadzone(0).ok).toBe(true);
    const { w: done } = fullRun({ deadzone: 0.12 });
    done.skip();
    expect(done.result().deadzone).toBe(0.12);
  });
});
