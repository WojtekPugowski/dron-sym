// P4 etap 2: interfejs pada bez DOM i bez prawdziwego pada – statusy, podpowiedzi z mapowania, okno kreatora
// (WizardController), akcje przycisków pada jako te same akcje co klawisze (createSimActions + ActionTracker).
import { describe, it, expect, vi } from 'vitest';
import { GamepadSource } from '../src/input/gamepad.js';
import { MAPPING_SCHEMA, DEFAULT_DEADZONE, storageKey, loadMapping } from '../src/input/mapping.js';
import { ActionTracker, runActions } from '../src/input/actions.js';
import { padStatus, padHint, describeBinding, WizardController, MSG_NO_PAD, MSG_PAD_UNSUPPORTED } from '../src/input/padUi.js';
import { createSimActions } from '../src/sim/keys.js';
import { PROFILES } from '../src/profiles.js';
import { FlightSession, sessionStartOptions } from '../src/sim/session.js';

const DEVICE_ID = 'Producent Pro Controller (Vendor: 057e Product: 2069)';

function memStorage() {
  const m = new Map();
  return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
function fakePad(o = {}) {
  return { id: DEVICE_ID, index: 0, connected: true, axes: [0, 0, 0, 0, -1, -1], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })), ...o };
}
const press = (pad, i, v = 1) => { pad.buttons[i] = { value: v, pressed: v > 0 }; };
const release = (pad, i) => press(pad, i, 0);

/** Pad, który można „odłączyć”: lista pozostaje, ale z connected: false (jak w niektórych przeglądarkach). */
function rig(pad = fakePad()) {
  const list = [pad];
  const storage = memStorage();
  const gamepad = new GamepadSource({ getGamepads: () => list, storage });
  return { pad, list, storage, gamepad };
}

const axis = (index, o = {}) => ({ type: 'axis', index, invert: false, min: -1, center: 0, max: 1, ...o });
const btn = (index) => ({ kind: 'button', index });
const sampleMapping = (over = {}) => ({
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
  buttons: { switch1: btn(0), switch2: btn(1), switch3: btn(2), fPosition: btn(3), camera: btn(4) },
  createdAt: null,
  ...over,
});

describe('statusy pada', () => {
  it('brak obsługi / brak pada / pad bez mapowania / pad z mapowaniem – bez identyfikatora urządzenia', () => {
    const { gamepad, pad } = rig();
    expect(padStatus(gamepad, false)).toEqual({ text: MSG_PAD_UNSUPPORTED, cls: '' });
    expect(padStatus(new GamepadSource({ getGamepads: () => [], storage: memStorage() }))).toEqual({ text: MSG_NO_PAD, cls: '' });
    expect(padStatus(gamepad)).toEqual({ text: 'pad połączony – brak mapowania (wymaga kreatora)', cls: '' });
    gamepad.saveMapping(sampleMapping());
    expect(padStatus(gamepad)).toEqual({ text: 'pad połączony', cls: 'ok' });
    for (const t of [padStatus(gamepad).text, gamepad.name]) {
      expect(t).not.toContain('057e');
      expect(t).not.toContain(pad.id);
    }
  });

  it('wejście do kreatora: przycisk „Uruchom kreator mapowania” gdy brak mapowania, „Zmień mapowanie (kreator)” gdy jest', () => {
    const { gamepad } = rig();
    const c = new WizardController({ gamepad });
    expect(c.view()).toMatchObject({ startLabel: 'Uruchom kreator mapowania', canStart: true, canRemove: false });
    gamepad.saveMapping(sampleMapping());
    expect(c.view()).toMatchObject({ startLabel: 'Zmień mapowanie (kreator)', canStart: true, canRemove: true });
  });

  it('brak pada: kreatora nie da się uruchomić; start daje komunikat', () => {
    const gamepad = new GamepadSource({ getGamepads: () => [], storage: memStorage() });
    const c = new WizardController({ gamepad });
    expect(c.view().canStart).toBe(false);
    c.start();
    expect(c.open).toBe(false);
    expect(c.view().message).toContain('Brak pada');
  });
});

describe('podpowiedzi generowane z mapowania', () => {
  it('bez pada, bez mapowania i z mapowaniem (tylko numery elementów)', () => {
    expect(padHint(null, false)).toContain('Podłącz pad');
    expect(padHint(null, true)).toBe('Pad bez mapowania nie steruje dronem. Uruchom kreator mapowania poniżej.');
    const h = padHint(sampleMapping());
    expect(h).toContain('Układ drążków: Mode 2');
    expect(h).toContain('gaz (throttle): oś 1 (odwrócona)');
    expect(h).toContain('obrót (yaw): oś 0');
    expect(h).toContain('pochylenie (pitch): oś 3 (odwrócona)');
    expect(h).toContain('przechylenie (roll): oś 2');
    expect(h).toContain('gimbal: przycisk 12 (+) / przycisk 13 (−)');
    expect(h).toContain('powiększenie (zoom): przycisk 7 (+) / przycisk 6 (−)');
    expect(h).toContain('następna kamera: przycisk 4');
    expect(h).toContain('Strefa martwa: 5%');
    expect(h).not.toMatch(/RT|LT|spust/);
    expect(h).not.toContain('057e');
  });

  it('mapowanie bez gimbala, zoomu i akcji', () => {
    const m = sampleMapping({ buttons: {} });
    delete m.axes.gimbal;
    delete m.axes.zoom;
    const h = padHint(m);
    expect(h).not.toContain('gimbal');
    expect(h).toContain('Przyciski akcji: bez przypisania.');
    expect(describeBinding(m.axes.yaw)).toBe('oś 0');
  });

  it('podpowiedź zmienia się po zapisie nowego mapowania (przez GamepadSource)', () => {
    const { gamepad } = rig();
    expect(padHint(gamepad.mapping, gamepad.connected)).toContain('Uruchom kreator');
    gamepad.saveMapping(sampleMapping());
    expect(padHint(gamepad.mapping, gamepad.connected)).toContain('gaz (throttle): oś 1');
  });
});

/** Ruch elementu w kreatorze: wychylenie i powrót, każda migawka przez tick(). */
function drive(c, pad, el, value) {
  const set = (v) => (el.kind === 'axis' ? (pad.axes[el.index] = v) : press(pad, el.index, v));
  set(value * 0.6);
  c.tick();
  set(value);
  c.tick();
  set(0);
  c.tick();
}
const A = (index) => ({ kind: 'axis', index });
const B = (index) => ({ kind: 'button', index });
const DRIVE = [[A(1), -1], [A(1), 1], [A(0), 1], [A(0), -1], [A(3), -1], [A(3), 1], [A(2), 1], [A(2), -1]];

describe('okno kreatora (WizardController)', () => {
  it('pełny przebieg: kroki, informacja o wykrytym elemencie numerem, zapis → pad steruje', () => {
    const { gamepad, pad, storage } = rig();
    const changes = vi.fn();
    const c = new WizardController({ gamepad, now: () => '2026-11-24T12:00:00.000Z', onChange: changes });
    c.start();
    expect(c.active).toBe(true);
    expect(c.view().box).toMatchObject({ visible: true, progress: 'Krok 1 z 17', canSkip: false, canCancel: true, canSave: false });
    expect(c.view().box.prompt).toContain('Lewy drążek: wychyl w górę');
    expect(c.view().box.assigned).toBeNull();
    for (const [el, v] of DRIVE) drive(c, pad, el, v);
    expect(c.view().box.assigned).toBe('Ostatnio przypisano: przechylenie (roll) (−) → oś 2');
    expect(c.view().box.progress).toBe('Krok 9 z 17');
    expect(c.view().box.canSkip).toBe(true); // gimbal – opcjonalny
    while (c.view().box.canSkip) c.skip();
    expect(c.view().box.canSave).toBe(true);
    expect(c.active).toBe(false);
    expect(c.save()).toEqual({ ok: true });
    expect(c.open).toBe(false);
    expect(c.view().message).toBe('Mapowanie zapisane.');
    expect(changes).toHaveBeenCalled();
    expect(loadMapping(DEVICE_ID, storage).createdAt).toBe('2026-11-24T12:00:00.000Z');
    // pad steruje po zapisie
    pad.axes[1] = -1;
    expect(gamepad.getState().throttle).toBe(1);
    expect(gamepad.needsMapping).toBe(false);
  });

  it('ostrzeżenie o kolizji (gimbal i zoom na tym samym elemencie) jest w widoku, krok bez zmian', () => {
    const { gamepad, pad } = rig();
    const c = new WizardController({ gamepad });
    c.start();
    for (const [el, v] of DRIVE) drive(c, pad, el, v);
    drive(c, pad, B(12), 1); // gimbal „+”
    drive(c, pad, B(13), 1); // gimbal „−”
    expect(c.view().box.prompt).toContain('Przybliżenie');
    drive(c, pad, B(12), 1); // ten sam element jako zoom
    const box = c.view().box;
    expect(box.prompt).toContain('Przybliżenie');
    expect(box.warning).toContain('przycisk 12');
    expect(box.warning).toContain('gimbal');
    expect(box.warning).not.toContain('057e');
    drive(c, pad, B(7), 1);
    expect(c.view().box.warning).toBeNull();
    expect(c.view().box.assigned).toBe('Ostatnio przypisano: powiększenie (zoom) (+) → przycisk 7');
  });

  it('krok wymagany: komunikat przy próbie pominięcia', () => {
    const { gamepad } = rig();
    const c = new WizardController({ gamepad });
    c.start();
    c.skip();
    expect(c.view().message).toContain('wymagany');
    expect(c.view().box.progress).toBe('Krok 1 z 17');
  });

  it('anulowanie: mapowanie bez zmian, okno można zamknąć', () => {
    const { gamepad, pad, storage } = rig();
    gamepad.saveMapping(sampleMapping());
    const before = storage.m.get(storageKey(DEVICE_ID));
    const c = new WizardController({ gamepad });
    c.start();
    drive(c, pad, A(1), -1);
    c.cancel();
    expect(c.active).toBe(false);
    expect(c.view().box).toMatchObject({ visible: true, canClose: true, canSave: false });
    expect(c.view().message).toContain('anulowany');
    expect(storage.m.get(storageKey(DEVICE_ID))).toBe(before);
    c.close();
    expect(c.view().box.visible).toBe(false);
  });

  it('odłączenie pada w trakcie kreatora → anulowanie z komunikatem', () => {
    const { gamepad, pad } = rig();
    const c = new WizardController({ gamepad });
    c.start();
    drive(c, pad, A(1), -1);
    pad.connected = false;
    c.tick();
    expect(c.active).toBe(false);
    expect(c.view().message).toBe('Pad odłączony – kreator anulowany.');
    expect(c.view().canStart).toBe(false);
  });

  it('strefa martwa ustawialna w procentach (domyślnie 5%), błędne wartości odrzucane', () => {
    const { gamepad } = rig();
    const c = new WizardController({ gamepad });
    expect(c.view().deadzonePercent).toBe(5);
    expect(c.setDeadzonePercent(12).ok).toBe(true);
    expect(c.view().deadzonePercent).toBe(12);
    c.start();
    expect(c.view().deadzonePercent).toBe(12);
    expect(c.setDeadzonePercent(80).ok).toBe(false);
    expect(c.view().message).toContain('Strefa martwa');
    expect(c.view().deadzonePercent).toBe(12);
    expect(c.setDeadzonePercent('abc').ok).toBe(false);
    expect(c.setDeadzonePercent(0).ok).toBe(true);
    for (const [el, v] of DRIVE) drive(c, gamepad.pad, el, v);
    while (c.view().box.canSkip) c.skip();
    c.save();
    expect(gamepad.mapping.deadzone).toBe(0);
  });

  it('„Usuń mapowanie”: pad znów wymaga kreatora i nie steruje', () => {
    const { gamepad, pad } = rig();
    gamepad.saveMapping(sampleMapping());
    pad.axes[1] = -1;
    expect(gamepad.getState().throttle).toBe(1);
    const c = new WizardController({ gamepad });
    expect(c.remove()).toEqual({ ok: true });
    expect(gamepad.needsMapping).toBe(true);
    expect(gamepad.getState().throttle).toBe(0);
    expect(c.view().message).toContain('Mapowanie usunięte');
    expect(c.view().canRemove).toBe(false);
  });

  it('zapis niemożliwy (storage zgłasza błąd) – komunikat po polsku, kreator zostaje gotowy', () => {
    const pad = fakePad();
    const bad = { getItem: () => null, setItem: () => { throw new Error('Quota'); }, removeItem: () => {} };
    const gamepad = new GamepadSource({ getGamepads: () => [pad], storage: bad });
    const c = new WizardController({ gamepad });
    c.start();
    for (const [el, v] of DRIVE) drive(c, pad, el, v);
    while (c.view().box.canSkip) c.skip();
    expect(c.save().ok).toBe(false);
    expect(c.view().message).toContain('Nie zapisano mapowania');
    expect(c.view().box.canSave).toBe(true);
  });

  it('teksty okna bez identyfikatora urządzenia ani nazw producenta', () => {
    const { gamepad, pad } = rig();
    const c = new WizardController({ gamepad });
    c.start();
    const seen = [JSON.stringify(c.view())];
    for (const [el, v] of DRIVE) {
      drive(c, pad, el, v);
      seen.push(JSON.stringify(c.view()));
    }
    drive(c, pad, A(1), 1); // kolizja
    seen.push(JSON.stringify(c.view()));
    for (const t of seen) expect(t).not.toMatch(/057e|Producent|Pro Controller|Vendor/);
  });
});

describe('akcje przycisków pada (ActionTracker)', () => {
  it('jedno naciśnięcie = jedna akcja; przytrzymanie nie powtarza; ponowne naciśnięcie – kolejna', () => {
    const t = new ActionTracker();
    expect(t.update({})).toEqual([]);
    expect(t.update({ switch1: true })).toEqual(['switch1']);
    for (let i = 0; i < 100; i++) expect(t.update({ switch1: true })).toEqual([]);
    expect(t.update({})).toEqual([]);
    expect(t.update({ switch1: true })).toEqual(['switch1']);
  });

  it('dwa przyciski naraz – obie akcje w stałej kolejności', () => {
    const t = new ActionTracker();
    t.update({});
    expect(t.update({ camera: true, switch2: true })).toEqual(['switch2', 'camera']);
  });

  it('brak źródła (null) zeruje stan; wciśnięty przycisk przy powrocie pada nie uruchamia akcji', () => {
    const t = new ActionTracker();
    t.update({});
    expect(t.update({ fPosition: true })).toEqual(['fPosition']);
    expect(t.update(null)).toEqual([]);
    expect(t.update({ fPosition: true })).toEqual([]); // pierwsza migawka po przerwie
    expect(t.update({ fPosition: true })).toEqual([]);
    t.reset();
    expect(t.update({ fPosition: true })).toEqual([]);
  });

  it('runActions: nieznane akcje pomijane', () => {
    const calls = [];
    expect(runActions(['switch1', 'nieznana', 'camera'], { switch1: () => calls.push(1), camera: () => calls.push(2) })).toBe(2);
    expect(calls).toEqual([1, 2]);
  });
});

describe('akcje pada → polecenia pętli (te same co klawisze 1/2/3, T, C)', () => {
  const setup = (profileId = 'm4t') => {
    const session = new FlightSession({ profiles: PROFILES });
    session.start(sessionStartOptions({ profileId, flightCategory: 'otwarta', seed: 3 }));
    const camera = vi.fn();
    const fResults = [];
    const actions = createSimActions({ session, getModes: () => PROFILES[profileId].modes, nextCamera: camera, onFResult: (r) => fResults.push(r) });
    const { gamepad, pad } = rig();
    gamepad.saveMapping(sampleMapping());
    const tracker = new ActionTracker();
    /** Jedna klatka aplikacji: odczyt akcji pada → akcje → krok symulacji. */
    const frame = () => {
      runActions(tracker.update(gamepad.connected && gamepad.mapping ? gamepad.getActions() : null), actions);
      session.stepTick({});
    };
    return { session, camera, fResults, actions, gamepad, pad, frame };
  };
  const settingsOf = (s, key) => s.loop.log.settings.filter((e) => e.key === key).map((e) => e.value);

  it('przyciski 1 / 2 / 3 → pozycje przełącznika F / N / S (jedno naciśnięcie = jeden wpis, także przy przytrzymaniu)', () => {
    const { session, pad, frame } = setup();
    frame();
    expect(session.loop.switchPos).toBe('N');
    press(pad, 0); // switch1 → F
    for (let i = 0; i < 30; i++) frame(); // przytrzymany 30 klatek
    expect(session.loop.switchPos).toBe('F');
    release(pad, 0);
    frame();
    press(pad, 2); // switch3 → S
    for (let i = 0; i < 10; i++) frame();
    expect(session.loop.switchPos).toBe('S');
    expect(settingsOf(session, 'switchPos')).toEqual(['F', 'S']); // po jednym wpisie na naciśnięcie
    expect(session.loop.log.events.filter((e) => e.type === 'tryb.zmiana')).toHaveLength(2);
  });

  it('„Mini4”: te same przyciski dają pozycje A / N / S', () => {
    const { session, pad, frame } = setup('mini4pro');
    frame();
    press(pad, 0);
    frame();
    frame();
    expect(session.loop.switchPos).toBe('A');
    release(pad, 0);
    frame();
    press(pad, 1);
    frame();
    frame();
    expect(session.loop.switchPos).toBe('N');
  });

  it('pozycja F (T / A): tylko przy przełączniku w F; poza F ignorowana (bez wpisu w dzienniku)', () => {
    const { session, pad, frame, fResults } = setup();
    frame();
    press(pad, 3); // przełącznik w N → ignorowane
    frame();
    frame();
    expect(settingsOf(session, 'fPosition')).toEqual([]);
    expect(session.loop.fPosition).toBe('A');
    expect(fResults.at(-1).ok).toBe(false);
    release(pad, 3);
    frame();
    press(pad, 0); // → F
    frame();
    release(pad, 0);
    frame();
    press(pad, 3); // T
    for (let i = 0; i < 20; i++) frame(); // przytrzymany – bez powtórzeń
    expect(session.loop.fPosition).toBe('T');
    release(pad, 3);
    frame();
    press(pad, 3); // A
    frame();
    frame();
    expect(session.loop.fPosition).toBe('A');
    expect(settingsOf(session, 'fPosition')).toEqual(['T', 'A']);
  });

  it('te same wpisy co klawisze: przycisk i klawisz dają identyczny dziennik', () => {
    const viaPad = setup();
    viaPad.frame();
    press(viaPad.pad, 2);
    viaPad.frame();
    viaPad.frame();
    const viaKey = setup();
    viaKey.frame();
    viaKey.actions.switch3(); // klawisz „3” wywołuje tę samą akcję
    viaKey.frame();
    viaKey.frame();
    expect(viaPad.session.loop.log.settings).toEqual(viaKey.session.loop.log.settings);
    expect(viaPad.session.loop.log.events).toEqual(viaKey.session.loop.log.events);
  });

  it('przycisk kamery wywołuje akcję kamery (poza dziennikiem); InputFrame.buttons nie jest używany', () => {
    const { session, pad, frame, camera } = setup();
    frame();
    press(pad, 4);
    for (let i = 0; i < 10; i++) frame();
    expect(camera).toHaveBeenCalledTimes(1);
    expect(session.loop.log.inputs.every((e) => Object.keys(e.frame.buttons).length === 0)).toBe(true);
    expect(session.loop.log.format).toBe(4);
  });

  it('odłączenie pada w locie: wejście zerowe, akcje wstrzymane; po powrocie przytrzymany przycisk nie uruchamia akcji', () => {
    const { session, pad, frame, gamepad, camera } = setup();
    frame();
    pad.axes[1] = -1; // gaz do oporu (mapowanie: oś 1 odwrócona)
    expect(gamepad.getState().throttle).toBe(1);
    pad.connected = false; // odłączony, ale wciąż na liście
    expect(gamepad.connected).toBe(false);
    expect(gamepad.getState()).toEqual({ roll: 0, pitch: 0, yaw: 0, throttle: 0, gimbal: 0, zoom: 0 });
    expect(gamepad.getActions()).toEqual({});
    press(pad, 4);
    frame();
    expect(camera).not.toHaveBeenCalled();
    pad.connected = true; // powrót z wciśniętym przyciskiem kamery
    frame();
    frame();
    expect(camera).not.toHaveBeenCalled();
    release(pad, 4);
    frame();
    press(pad, 4);
    frame();
    expect(camera).toHaveBeenCalledTimes(1);
    expect(session.running).toBe(true);
  });

  it('bez trwającej sesji akcje przełącznika nic nie robią', () => {
    const { session, actions } = setup();
    session.finish({});
    expect(() => actions.switch1()).not.toThrow();
    expect(() => actions.fPosition()).not.toThrow();
  });
});

describe('blokada pada w kreatorze (decyzja z 24.11.2026 – odpowiedź 2 z etapu 2)', () => {
  /** Klatka jak w src/sim/app.js: przy blokadzie wejście zerowe, akcje wstrzymane (tracker zapomina stan). */
  const appFrame = (c, gamepad, tracker, handlers) => {
    const input = c.blocksPad ? { roll: 0, pitch: 0, yaw: 0, throttle: 0, gimbal: 0, zoom: 0 } : gamepad.getState();
    if (!c.blocksPad) runActions(tracker.update(gamepad.connected && gamepad.mapping ? gamepad.getActions() : null), handlers);
    else tracker.reset();
    c.tick();
    return input;
  };

  it('pad wstrzymany w toku i w stanie „gotowe do zapisu”; zwolniony po zapisie, anulowaniu albo zamknięciu', () => {
    const { gamepad, pad } = rig();
    gamepad.saveMapping(sampleMapping());
    const c = new WizardController({ gamepad });
    expect(c.blocksPad).toBe(false);
    c.start();
    expect(c.blocksPad).toBe(true);
    for (const [el, v] of DRIVE) drive(c, pad, el, v);
    while (c.view().box.canSkip) c.skip();
    expect(c.view().box.canSave).toBe(true);
    expect(c.active).toBe(false);
    expect(c.blocksPad).toBe(true); // gotowe do zapisu – nadal wstrzymany
    c.save();
    expect(c.blocksPad).toBe(false);

    c.start();
    c.cancel();
    expect(c.blocksPad).toBe(false);
    c.start();
    for (const [el, v] of DRIVE) drive(c, pad, el, v);
    while (c.view().box.canSkip) c.skip();
    c.cancel(); // anulowanie w stanie „gotowe”
    expect(c.blocksPad).toBe(false);
    c.close();
    expect(c.blocksPad).toBe(false);
  });

  it('w stanie „gotowe do zapisu” stare mapowanie nie steruje i przyciski nie wykonują akcji', () => {
    const { gamepad, pad } = rig();
    gamepad.saveMapping(sampleMapping());
    const c = new WizardController({ gamepad });
    const tracker = new ActionTracker();
    const camera = vi.fn();
    const handlers = { camera };
    c.start();
    for (const [el, v] of DRIVE) drive(c, pad, el, v);
    while (c.view().box.canSkip) c.skip();
    expect(c.view().box.canSave).toBe(true);
    pad.axes[1] = -1; // gaz do oporu (stare mapowanie: +1)
    appFrame(c, gamepad, tracker, handlers);
    press(pad, 4); // kamera (stare mapowanie)
    for (let i = 0; i < 5; i++) expect(appFrame(c, gamepad, tracker, handlers).throttle).toBe(0);
    expect(camera).not.toHaveBeenCalled();
    c.cancel();
    // po anulowaniu: przytrzymany przycisk nie uruchamia akcji; sterowanie wraca
    expect(appFrame(c, gamepad, tracker, handlers).throttle).toBe(1);
    appFrame(c, gamepad, tracker, handlers);
    expect(camera).not.toHaveBeenCalled();
    release(pad, 4);
    appFrame(c, gamepad, tracker, handlers);
    press(pad, 4);
    appFrame(c, gamepad, tracker, handlers);
    expect(camera).toHaveBeenCalledTimes(1);
  });
});
