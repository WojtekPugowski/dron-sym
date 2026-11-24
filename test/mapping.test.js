// P4 etap 1: mapowanie kontrolera (src/input/mapping.js) i pad wyłącznie przez mapowanie (src/input/gamepad.js).
// Pad – dane udające Gamepad API (brak pada na sprzęcie – decyzja z 24.11.2026).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  MAPPING_SCHEMA, STORAGE_PREFIX, DEFAULT_DEADZONE, applyMapping, applyDeadzone, readActions, validateMapping,
  loadMapping, saveMapping, removeMapping, exportMapping, storageKey, snapshotPad, zeroState,
} from '../src/input/mapping.js';
import { GamepadSource } from '../src/input/gamepad.js';

const DEVICE_ID = 'Producent Pro Controller (Vendor: 057e Product: 2069)';

function memStorage() {
  const m = new Map();
  return {
    m,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}
const throwingStorage = () => ({
  getItem: () => { throw new Error('zablokowane'); },
  setItem: () => { throw new Error('QuotaExceededError'); },
  removeItem: () => { throw new Error('zablokowane'); },
});

function fakePad({ id = DEVICE_ID, index = 0, axes = [0, 0, 0, 0], buttons = 17 } = {}) {
  return { id, index, axes: [...axes], buttons: Array.from({ length: buttons }, () => ({ value: 0, pressed: false })) };
}
const press = (pad, i, v = 1) => { pad.buttons[i] = { value: v, pressed: v > 0 }; };

const axis = (index, o = {}) => ({ type: 'axis', index, invert: false, min: -1, center: 0, max: 1, ...o });
const btn = (index) => ({ kind: 'button', index });

/** Mapowanie testowe (jak z kreatora): drążki na osiach 0–3, gimbal – krzyżak, zoom – spusty. */
function sampleMapping(over = {}) {
  return {
    schema: MAPPING_SCHEMA,
    kind: 'pad',
    deadzone: DEFAULT_DEADZONE,
    axes: {
      yaw: axis(0),
      throttle: axis(1, { invert: true }),
      roll: axis(2),
      pitch: axis(3, { invert: true }),
      gimbal: { type: 'pair', plus: btn(12), minus: btn(13) },
      zoom: { type: 'pair', plus: btn(7), minus: btn(6) },
    },
    buttons: { switch1: btn(0), camera: btn(3) },
    createdAt: '2026-11-24T10:00:00.000Z',
    ...over,
  };
}

describe('applyMapping – oś analogowa', () => {
  it('Mode 2: kierunki z odwróceniem (w górę = +)', () => {
    const pad = fakePad({ axes: [1, -1, -1, -1] });
    expect(applyMapping(sampleMapping(), pad)).toEqual({ roll: -1, pitch: 1, yaw: 1, throttle: 1, gimbal: 0, zoom: 0 });
  });

  it('niesymetryczny zakres min/środek/max i przycięcie poza zakresem', () => {
    const m = sampleMapping({ deadzone: 0 });
    m.axes.yaw = axis(0, { min: -0.8, center: 0.1, max: 0.9 });
    const at = (v) => applyMapping(m, fakePad({ axes: [v, 0, 0, 0] })).yaw;
    expect(at(0.1)).toBe(0);
    expect(at(0.9)).toBe(1);
    expect(at(-0.8)).toBe(-1);
    expect(at(0.5)).toBeCloseTo(0.5, 12);
    expect(at(-0.35)).toBeCloseTo(-0.5, 12);
    expect(at(1.5)).toBe(1); // poza zakresem – przycięte
  });

  it('strefa martwa: 0 w strefie, przeskalowanie poza nią, własna strefa osi', () => {
    const m = sampleMapping();
    expect(applyMapping(m, fakePad({ axes: [0.04, 0, 0, 0] })).yaw).toBe(0);
    expect(applyMapping(m, fakePad({ axes: [0.525, 0, 0, 0] })).yaw).toBeCloseTo(0.5, 12);
    expect(applyMapping(m, fakePad({ axes: [1, 0, 0, 0] })).yaw).toBe(1);
    m.axes.yaw.deadzone = 0.2;
    expect(applyMapping(m, fakePad({ axes: [0.15, 0, 0, 0] })).yaw).toBe(0);
    expect(applyDeadzone(-0.6, 0.2)).toBeCloseTo(-0.5, 12);
  });

  it('bez −0 i bez NaN (oś brakująca w urządzeniu, wartość NaN)', () => {
    const pad = fakePad({ axes: [-0, NaN] }); // osi 2 i 3 nie ma
    const s = applyMapping(sampleMapping(), pad);
    for (const v of Object.values(s)) {
      expect(Number.isNaN(v)).toBe(false);
      expect(Object.is(v, -0)).toBe(false);
    }
  });
});

describe('applyMapping – para elementów (spusty, krzyżak, przyciski)', () => {
  it('spusty analogowe: zoom = prawy − lewy, strefa martwa', () => {
    const m = sampleMapping({ deadzone: 0 });
    const pad = fakePad();
    press(pad, 7, 0.8);
    expect(applyMapping(m, pad).zoom).toBeCloseTo(0.8, 12);
    press(pad, 6, 0.3);
    expect(applyMapping(m, pad).zoom).toBeCloseTo(0.5, 12);
  });

  it('spusty cyfrowe (0/1) i krzyżak jako gimbal', () => {
    const pad = fakePad();
    press(pad, 6, 1);
    press(pad, 12, 1);
    const s = applyMapping(sampleMapping(), pad);
    expect(s.zoom).toBe(-1);
    expect(s.gimbal).toBe(1);
  });

  it('element „oś” w parze: spust jako oś (spoczynek −1, pełne wychylenie +1)', () => {
    const m = sampleMapping({ deadzone: 0 });
    m.axes.zoom = { type: 'pair', plus: { kind: 'axis', index: 5, rest: -1, full: 1 }, minus: { kind: 'axis', index: 4, rest: -1, full: 1 } };
    const pad = fakePad({ axes: [0, 0, 0, 0, -1, 0] });
    expect(applyMapping(m, pad).zoom).toBeCloseTo(0.5, 12);
    pad.axes[5] = -1;
    expect(applyMapping(m, pad).zoom).toBe(0);
    pad.axes[4] = 1;
    expect(applyMapping(m, pad).zoom).toBe(-1);
  });

  it('przycisk jako liczba w migawce (snapshotPad)', () => {
    expect(snapshotPad({ axes: [0.5], buttons: [1, { value: 0.25 }, { pressed: true }] })).toEqual({ axes: [0.5], buttons: [1, 0.25, 1] });
    expect(snapshotPad(null)).toBeNull();
  });
});

describe('applyMapping – brak przypisań', () => {
  it('oś bez przypisania (gimbal, zoom) → 0; bez mapowania lub bez pada → stan zerowy', () => {
    const m = sampleMapping();
    delete m.axes.gimbal;
    delete m.axes.zoom;
    const pad = fakePad();
    press(pad, 12);
    press(pad, 7);
    expect(applyMapping(m, pad)).toMatchObject({ gimbal: 0, zoom: 0 });
    expect(applyMapping(null, pad)).toEqual(zeroState());
    expect(applyMapping(m, null)).toEqual(zeroState());
  });
});

describe('readActions', () => {
  it('akcja wciśnięta od progu 0,5; nieprzypisane – brak', () => {
    const pad = fakePad();
    press(pad, 0, 0.4);
    expect(readActions(sampleMapping(), pad)).toEqual({});
    press(pad, 0, 0.6);
    press(pad, 3, 1);
    press(pad, 1, 1); // przycisk bez akcji
    expect(readActions(sampleMapping(), pad)).toEqual({ switch1: true, camera: true });
    expect(readActions(null, pad)).toEqual({});
  });
});

describe('validateMapping', () => {
  it('poprawne mapowanie – kopia bez pól spoza schematu (m.in. identyfikatora urządzenia)', () => {
    const r = validateMapping({ ...sampleMapping(), deviceId: DEVICE_ID, extra: 1 });
    expect(r.ok).toBe(true);
    expect(r.mapping.deviceId).toBeUndefined();
    expect(r.mapping.extra).toBeUndefined();
    expect(JSON.stringify(r.mapping)).not.toContain('057e');
  });

  it.each([
    ['inny schemat', (m) => { m.schema = 2; }, 'schemat'],
    ['brak wymaganej osi', (m) => { delete m.axes.throttle; }, 'throttle'],
    ['min < środek < max', (m) => { m.axes.yaw.min = 0.5; }, 'min < środek < max'],
    ['strefa martwa poza zakresem', (m) => { m.deadzone = 0.9; }, 'strefa martwa'],
    ['indeks ujemny', (m) => { m.axes.roll.index = -1; }, 'indeks'],
    ['zły element pary', (m) => { m.axes.zoom.plus = { kind: 'dotyk', index: 1 }; }, 'rodzaj elementu'],
    ['oś-element bez zakresu', (m) => { m.axes.zoom.plus = { kind: 'axis', index: 4, rest: 1, full: 1 }; }, 'zakres osi'],
    ['zły element akcji', (m) => { m.buttons.camera = { kind: 'button', index: 1.5 }; }, 'camera'],
  ])('odrzuca: %s', (_n, change, fragment) => {
    const m = sampleMapping();
    change(m);
    const r = validateMapping(m);
    expect(r.ok).toBe(false);
    expect(r.przyczyna).toContain(fragment);
  });
});

describe('localStorage – odczyt i zapis', () => {
  it('zapis i odczyt osobno dla urządzenia; identyfikator tylko w kluczu', () => {
    const st = memStorage();
    expect(saveMapping(DEVICE_ID, sampleMapping(), st)).toEqual({ ok: true });
    expect(st.m.has(STORAGE_PREFIX + DEVICE_ID)).toBe(true);
    expect(storageKey(DEVICE_ID)).toBe(STORAGE_PREFIX + DEVICE_ID);
    expect(st.m.get(STORAGE_PREFIX + DEVICE_ID)).not.toContain('057e'); // wartość bez identyfikatora
    expect(loadMapping(DEVICE_ID, st)).toEqual(validateMapping(sampleMapping()).mapping);
    expect(loadMapping('inne urządzenie', st)).toBeNull();
    expect(removeMapping(DEVICE_ID, st)).toEqual({ ok: true });
    expect(loadMapping(DEVICE_ID, st)).toBeNull();
  });

  it('uszkodzony JSON, inny schemat, brak storage → null; błędy storage bez wyjątku', () => {
    const st = memStorage();
    st.setItem(storageKey(DEVICE_ID), '{nie json');
    expect(loadMapping(DEVICE_ID, st)).toBeNull();
    st.setItem(storageKey(DEVICE_ID), JSON.stringify({ ...sampleMapping(), schema: 99 }));
    expect(loadMapping(DEVICE_ID, st)).toBeNull();
    expect(loadMapping(DEVICE_ID, null)).toBeNull();
    expect(saveMapping(DEVICE_ID, sampleMapping(), null).ok).toBe(false);
    const bad = throwingStorage();
    expect(loadMapping(DEVICE_ID, bad)).toBeNull();
    const r = saveMapping(DEVICE_ID, sampleMapping(), bad);
    expect(r.ok).toBe(false);
    expect(r.przyczyna).toContain('nie udało się zapisać');
    expect(removeMapping(DEVICE_ID, bad).ok).toBe(false);
  });

  it('nie zapisuje błędnego mapowania', () => {
    const st = memStorage();
    const m = sampleMapping();
    delete m.axes.roll;
    expect(saveMapping(DEVICE_ID, m, st).ok).toBe(false);
    expect(st.m.size).toBe(0);
  });

  it('eksport mapowania bez identyfikatora urządzenia', () => {
    const text = exportMapping({ ...sampleMapping(), deviceId: DEVICE_ID });
    expect(text).not.toContain(DEVICE_ID);
    expect(text).not.toContain('057e');
    expect(JSON.parse(text).schema).toBe(MAPPING_SCHEMA);
  });
});

describe('GamepadSource – wyłącznie przez mapowanie', () => {
  const source = (pads, storage = memStorage()) => new GamepadSource({ getGamepads: () => pads, storage });

  it('bez mapowania: stan zerowy i „wymaga kreatora”, mimo wychylonych osi i spustów (brak osi na stałe)', () => {
    const pad = fakePad({ axes: [1, -1, 1, -1] });
    press(pad, 6);
    press(pad, 7);
    const g = source([pad]);
    expect(g.connected).toBe(true);
    expect(g.needsMapping).toBe(true);
    expect(g.getState()).toEqual({ roll: 0, pitch: 0, yaw: 0, throttle: 0, gimbal: 0, zoom: 0 });
    expect(g.getActions()).toEqual({});
  });

  it('z zapisanym mapowaniem: odczyt osi i zoomu; usunięcie mapowania → znów stan zerowy', () => {
    const pad = fakePad({ axes: [0, -1, 0, 0] });
    press(pad, 7);
    const g = source([pad]);
    expect(g.saveMapping(sampleMapping())).toEqual({ ok: true });
    expect(g.needsMapping).toBe(false);
    expect(g.getState()).toMatchObject({ throttle: 1, zoom: 1 });
    expect(g.removeMapping()).toEqual({ ok: true });
    expect(g.needsMapping).toBe(true);
    expect(g.getState().throttle).toBe(0);
  });

  it('mapowanie osobno dla urządzenia (zmiana pada → inne mapowanie)', () => {
    const st = memStorage();
    const pads = [fakePad({ axes: [0, -1, 0, 0] })];
    saveMapping(DEVICE_ID, sampleMapping(), st);
    const g = source(pads, st);
    expect(g.getState().throttle).toBe(1);
    pads[0] = fakePad({ id: 'Inny pad', axes: [0, -1, 0, 0] });
    expect(g.needsMapping).toBe(true);
    expect(g.getState().throttle).toBe(0);
  });

  it('błąd localStorage – bez wyjątku, pad wymaga kreatora', () => {
    const g = source([fakePad()], throwingStorage());
    expect(g.needsMapping).toBe(true);
    expect(g.getState()).toEqual(zeroState());
    expect(g.saveMapping(sampleMapping()).ok).toBe(false);
  });

  it('opis do interfejsu bez identyfikatora urządzenia; brak pada → stan zerowy', () => {
    const g = source([fakePad()]);
    expect(g.name).toBe('pad połączony – brak mapowania (wymaga kreatora)');
    g.saveMapping(sampleMapping());
    expect(g.name).toBe('pad połączony');
    expect(source([]).name).toBeNull();
    expect(source([]).getState()).toEqual(zeroState());
    expect(source([null]).connected).toBe(false);
  });

  it('akcje przycisków z mapowania', () => {
    const pad = fakePad();
    press(pad, 0);
    const g = source([pad]);
    g.saveMapping(sampleMapping());
    expect(g.getActions()).toEqual({ switch1: true });
  });

  it('kod pada bez osi i przycisków wpisanych na stałe', () => {
    const src = readFileSync(new URL('../src/input/gamepad.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/axes\[\d+\]|buttons\[\d+\]|\bax\(\d+\)|\bbtn\(\d+\)/);
  });
});
