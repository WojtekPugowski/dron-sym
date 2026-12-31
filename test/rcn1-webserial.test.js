// Test RCN1WebSerial na atrapie Web Serial (bez sprzętu).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { RCN1WebSerial } from '../src/input/rcn1-webserial.js';
import { Calibration } from '../src/input/calibration.js';
import { buildDuml, fromHex, toHex, STICK_FIELDS, DST_RC, SRC_PC } from '../src/input/duml.js';

class FakePort extends EventTarget {
  constructor() {
    super();
    this.written = [];
    this.opened = 0;
    this.readable = null;
    this.writable = null;
  }
  async open(opts) {
    this.opts = opts;
    this.opened++;
    this.readable = new ReadableStream({ start: (c) => (this.ctrl = c) });
    this.writable = new WritableStream({ write: (chunk) => this.written.push(Uint8Array.from(chunk)) });
  }
  async close() {
    this.readable = null;
    this.writable = null;
  }
  push(bytes) {
    this.ctrl.enqueue(bytes);
  }
  fail() {
    this.ctrl.error(new Error('The device has been lost.'));
  }
}

class FakeSerial extends EventTarget {
  constructor(port) {
    super();
    this.port = port;
    this.granted = [port];
  }
  async requestPort() {
    return this.port;
  }
  async getPorts() {
    return this.granted;
  }
}

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const memStorage = () => ({ getItem: () => null, setItem() {}, removeItem() {} });

function stickFrame(vals) {
  const payload = new Uint8Array(25);
  for (const [name, off] of STICK_FIELDS) {
    payload[off] = vals[name] & 0xff;
    payload[off + 1] = vals[name] >> 8;
  }
  return buildDuml(DST_RC, SRC_PC, 0x34ec, 0xc0, 0x06, 0x01, payload);
}

let rc;
afterEach(async () => {
  await rc?.destroy();
  rc = null;
});

describe('RCN1WebSerial', () => {
  it('115200, najpierw 06/24 payload 01, potem 06/01 co 50 ms z rosnącym seq', async () => {
    const port = new FakePort();
    rc = new RCN1WebSerial({ calibration: new Calibration({ storage: memStorage() }), serial: new FakeSerial(port) });
    await rc.requestAndConnect();
    expect(port.opts).toEqual({ baudRate: 115200 });
    await tick(130);
    const w = port.written;
    expect(toHex(w[0])).toBe(toHex(buildDuml(0x0a, 0x06, 0x34eb, 0x40, 0x06, 0x24, [0x01])));
    expect(w[0][10]).toBe(0x24);
    expect(w[0][11]).toBe(0x01);
    expect(w.length).toBeGreaterThanOrEqual(3);
    expect(toHex(w[1])).toBe(toHex(buildDuml(0x0a, 0x06, 0x34ec, 0x40, 0x06, 0x01)));
    expect(w[2][6] | (w[2][7] << 8)).toBe(0x34ed);
  });

  it('dekoduje drążki, filtruje 06/1e, liczy błędy CRC, getState() w Mode 2', async () => {
    const port = new FakePort();
    rc = new RCN1WebSerial({ calibration: new Calibration({ storage: memStorage() }), serial: new FakeSerial(port) });
    await rc.requestAndConnect();
    const bad = stickFrame({ RX: 1, RY: 1, LX: 1, LY: 1, CAM: 1 });
    bad[20] ^= 0xff;
    port.push(fromHex('55 13 04 03 06 0a 01 00 20 06 1e a2 08 00 00 55 01 6f a5'));
    port.push(bad);
    port.push(stickFrame({ RX: 1684, RY: 364, LX: 1024, LY: 1354, CAM: 1024 }));
    await tick(10);
    expect(rc.raw).toEqual({ RX: 1684, RY: 364, LX: 1024, LY: 1354, CAM: 1024 });
    const s = rc.stats();
    expect(s.counts).toMatchObject({ stick: 1, status: 1 });
    expect(s.crcErrors).toBe(1);
    expect(s.rates['06/01']).toBe(1);
    expect(rc.getState()).toEqual({ roll: 1, pitch: -1, yaw: 0, throttle: expect.closeTo(0.495, 2), gimbal: 0, zoom: 0 });
  });

  it('getState(): RC-N1 nie steruje zoomem – zoom zawsze 0, także przed pierwszą ramką i przy wychylonym CAM (P4)', async () => {
    const port = new FakePort();
    rc = new RCN1WebSerial({ calibration: new Calibration({ storage: memStorage() }), serial: new FakeSerial(port) });
    expect(rc.getState()).toEqual({ roll: 0, pitch: 0, yaw: 0, throttle: 0, gimbal: 0, zoom: 0 });
    await rc.requestAndConnect();
    port.push(stickFrame({ RX: 1024, RY: 1024, LX: 1024, LY: 1024, CAM: 1660 }));
    await tick(10);
    const st = rc.getState();
    expect(st.gimbal).toBeCloseTo(1, 5);
    expect(st.zoom).toBe(0);
  });

  it('po rozłączeniu bez starych drążków; `ready` dopiero od pierwszej nowej ramki (P12 część 4)', async () => {
    const port = new FakePort();
    rc = new RCN1WebSerial({ calibration: new Calibration({ storage: memStorage() }), serial: new FakeSerial(port), autoReconnect: false });
    const deflected = stickFrame({ RX: 1684, RY: 1024, LX: 1024, LY: 1024, CAM: 1024 });
    await rc.requestAndConnect();
    port.push(deflected);
    await tick(10);
    expect(rc.ready).toBe(true);
    port.fail();
    await tick(20);
    expect(rc.ready).toBe(false);
    expect(rc.getState().roll).toBe(0);
    await rc.reconnect();
    expect(rc.connected).toBe(true);
    expect(rc.ready).toBe(false);
    expect(rc.getState().roll).toBe(0);
    port.push(deflected);
    await tick(10);
    expect(rc.ready).toBe(true);
    await rc.disconnect();
    expect(rc.getState().roll).toBe(0);
  });

  it('tryb push: nie wysyła 06/01, pokazuje 06/26 surowo, bez interpretacji drążków', async () => {
    const port = new FakePort();
    rc = new RCN1WebSerial({ calibration: new Calibration({ storage: memStorage() }), serial: new FakeSerial(port), mode: 'push' });
    const pushed = vi.fn();
    rc.addEventListener('push', pushed);
    await rc.requestAndConnect();
    port.push(buildDuml(0x0e, 0x0a, 0, 0x10, 0x06, 0x26, fromHex('00 04 00 04 00 04 00 04')));
    await tick(120);
    expect(port.written).toHaveLength(1); // tylko 06/24
    expect(pushed).toHaveBeenCalledTimes(1);
    expect(toHex(rc.lastPush.frame.payload)).toBe('00 04 00 04 00 04 00 04');
    expect(rc.raw).toBeNull();
  });

  it('rozłączenie (utrata urządzenia) i automatyczne ponowne połączenie po zdarzeniu connect', async () => {
    const port = new FakePort();
    const serial = new FakeSerial(port);
    rc = new RCN1WebSerial({ calibration: new Calibration({ storage: memStorage() }), serial });
    const states = [];
    rc.addEventListener('state', (e) => states.push(e.detail.state));
    await rc.requestAndConnect();
    port.fail();
    await tick(20);
    expect(rc.state).toBe('disconnected');
    const writes = port.written.length;
    await tick(120);
    expect(port.written.length).toBe(writes); // polling zatrzymany

    serial.dispatchEvent(Object.assign(new Event('connect'), { port }));
    await tick(400);
    expect(rc.state).toBe('connected');
    expect(port.opened).toBe(2);
    expect(states).toEqual(['connecting', 'connected', 'disconnected', 'connecting', 'connected']);
  });

  it('ręczne reconnect() po rozłączeniu i disconnect()', async () => {
    const port = new FakePort();
    rc = new RCN1WebSerial({ calibration: new Calibration({ storage: memStorage() }), serial: new FakeSerial(port), autoReconnect: false });
    await rc.requestAndConnect();
    await rc.disconnect();
    expect(rc.state).toBe('idle');
    await rc.reconnect();
    expect(rc.state).toBe('connected');
    expect(port.opened).toBe(2);
  });
});
