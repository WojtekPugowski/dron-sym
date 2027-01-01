// Pilot USB jako źródło domyślne, „Zmień port”, podpowiedź portu i wskazówka o połączeniu (decyzje z 01.01.2027).
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { SOURCES, PORT_HINTS, initialSource, portHint } from '../src/input/source.js';
import { RCN1WebSerial } from '../src/input/rcn1-webserial.js';
import { Calibration } from '../src/input/calibration.js';
import { CONTROLLER_OF_SOURCE } from '../src/sim/session.js';
import { ENGINE_HINT, PILOT_HINT } from '../src/sim/screenLogic.js';

const read = (f) => readFileSync(f, 'utf8');
const app = read('src/sim/app.js');

describe('źródło domyślne', () => {
  it('bez zapisu: pilot USB, bez Web Serial – klawiatura', () => {
    for (const stored of [undefined, null, '', 'nie-ma', 'toString']) {
      expect(initialSource(stored, true), String(stored)).toBe('rc');
      expect(initialSource(stored, false), String(stored)).toBe('keyboard');
    }
  });
  it('zapisany wybór ma pierwszeństwo', () => {
    for (const s of SOURCES) for (const supported of [true, false]) expect(initialSource(s, supported)).toBe(s);
  });
  it('lista i nazwy źródeł bez zmian', () => {
    const select = read('index.html').match(/<select id="source">([^]*?)<\/select>/)[1];
    expect([...select.matchAll(/value="(\w+)">([^<]*)</g)].map((m) => [m[1], m[2]])).toEqual([
      ['rc', 'Pilot USB (Web Serial)'], ['gamepad', 'Pad (Gamepad API)'], ['keyboard', 'Klawiatura'],
    ]);
  });
  it('app.js: źródło ustalone przed pierwszą sesją, jej nagłówek z tym źródłem', () => {
    expect(app).toContain('let sourceName = initialSource(settings.source, RCN1WebSerial.supported);');
    expect(app).toContain('controller: CONTROLLER_OF_SOURCE[sourceName],');
    expect(app.indexOf('let sourceName =')).toBeLessThan(app.indexOf('startSession();'));
    expect(CONTROLLER_OF_SOURCE[initialSource(undefined, true)]).toBe('pilot-usb');
  });
});

describe('podpowiedź portu', () => {
  it('macOS, Windows, system nierozpoznany (obie)', () => {
    for (const p of ['macOS', 'MacIntel']) expect(portHint(p), p).toBe(PORT_HINTS.macos);
    for (const p of ['Windows', 'Win32']) expect(portHint(p), p).toBe(PORT_HINTS.windows);
    for (const p of ['Linux x86_64', 'Darwin', '', undefined]) expect(portHint(p), String(p)).toBe(`${PORT_HINTS.macos} ${PORT_HINTS.windows}`);
    expect(PORT_HINTS.macos).toMatch(/usbmodem.*cyfrą 3, nie 5/);
    expect(PORT_HINTS.windows).toMatch(/USB VCOM For Protocol.*For Debug.*sterownik producenta/);
  });
  it('teksty w katalogu komunikaty.md', () => {
    const katalog = read('docs/wiedza/komunikaty.md');
    for (const t of [...Object.values(PORT_HINTS), PILOT_HINT, ENGINE_HINT, 'Zmień port', 'Zmiana portu tylko na ziemi']) expect(katalog, t).toContain(t);
  });
});

describe('wskazówka o połączeniu pilota', () => {
  it('w miejscu podpowiedzi rozruchu, tylko dla niepołączonego pilota USB', () => {
    expect(PILOT_HINT).toBe('Podłącz pilota USB: Ustawienia → Połącz');
    expect(read('index.html')).toContain(`data-k="engineHint" hidden>${ENGINE_HINT}<`);
    expect(app).toContain("screen.needsPilot = comboSource && sourceName === 'rc' && !rc.connected;");
    expect(read('src/sim/hud.js')).toContain('this.el.engineHint.textContent = s.needsPilot ? PILOT_HINT : ENGINE_HINT;');
  });
});

class Port extends EventTarget {
  constructor() {
    super();
    this.closed = 0;
    this.isOpen = false;
  }
  getInfo() {
    return { usbVendorId: 1, usbProductId: 2 };
  }
  async open() {
    this.isOpen = true;
    this.readable = new ReadableStream();
    this.writable = new WritableStream();
  }
  async close() {
    this.isOpen = false;
    this.closed++;
    this.readable = this.writable = null;
  }
}

/** Pilot połączony z portem `a`; `choose` – kolejne zachowanie okna wyboru. */
async function connected() {
  const a = new Port();
  const serial = new EventTarget();
  serial.getPorts = async () => [a];
  serial.requestPort = vi.fn(async () => a);
  const rc = new RCN1WebSerial({ serial, calibration: new Calibration({ getItem: () => null, setItem() {}, removeItem() {} }), probeMs: 10_000 });
  await rc.requestAndConnect();
  const states = [];
  rc.addEventListener('state', (e) => states.push(e.detail.state));
  return { a, serial, rc, states };
}

describe('„Zmień port”', () => {
  it('anulowanie okna nie rozłącza', async () => {
    const { a, serial, rc, states } = await connected();
    serial.requestPort = async () => {
      throw Object.assign(new Error('No port selected'), { name: 'NotFoundError' });
    };
    await expect(rc.requestAndConnect({ allow: () => true })).rejects.toThrow('No port selected');
    expect(rc).toMatchObject({ state: 'connected', port: a });
    expect([a.isOpen, a.closed, states]).toEqual([true, 0, []]);
    await rc.destroy();
  });
  it('inny port zastępuje poprzedni', async () => {
    const { a, serial, rc, states } = await connected();
    const b = new Port();
    serial.requestPort = async () => b;
    await rc.requestAndConnect({ allow: () => true });
    expect(rc).toMatchObject({ state: 'connected', port: b });
    expect([a.isOpen, b.isOpen, states]).toEqual([false, true, ['connecting', 'connected']]);
    await rc.destroy();
  });
  it('start w czasie otwartego okna – bez zmiany portu', async () => {
    const { a, serial, rc, states } = await connected();
    const b = new Port();
    serial.requestPort = async () => b;
    await rc.requestAndConnect({ allow: () => false });
    expect(rc).toMatchObject({ state: 'connected', port: a });
    expect([a.isOpen, b.isOpen, states]).toEqual([true, false, []]);
    await rc.destroy();
  });
  it('w locie nieaktywny i bez okna wyboru', () => {
    expect(read('index.html')).toContain('<button id="btn-change-port">Zmień port</button>');
    const handler = app.slice(app.indexOf("$('btn-change-port').addEventListener"), app.indexOf("$('btn-reconnect').addEventListener"));
    expect(handler).toContain('if (!session.canChangeExercise()) return;');
    expect(handler).toContain('allow: () => session.canChangeExercise()');
    expect(app).toContain("$('btn-change-port').disabled = flying ||");
    expect(app.slice(app.indexOf('function renderLocks'), app.indexOf("$('accessories').addEventListener"))).toContain('renderPortButton();');
  });
});
