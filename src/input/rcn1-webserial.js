// RC-N1 przez Web Serial API (Chrome/Edge, wymaga bezpiecznego kontekstu – localhost/https).
// Logika z rcn1_probe.py: 06/24 payload 01 na starcie, zapytanie 06/01, ramka drążków = 38 B.
//
// Tryby:
//   'poll' – wysyła 06/01 co pollIntervalMs (50 ms) i dekoduje drążki z odpowiedzi.
//   'push' – nie wysyła 06/01; ramki 06/26 pokazywane wyłącznie jako surowy hex (do weryfikacji).
//
// Zdarzenia (EventTarget): 'state' {state, error}, 'sticks' {raw}, 'push' {frame}, 'frame' {frame}.

import {
  DumlEncoder,
  DumlParser,
  CMD_SET_RC,
  CMD_ID_SIM_ENABLE,
  CMD_ID_STICKS,
  CMD_ID_PUSH,
  isStickFrame,
  isStatusFrame,
  decodeSticks,
} from './duml.js';
import { channelsToState } from './calibration.js';
import { RC } from '../config.js';

const hex2 = (n) => n.toString(16).padStart(2, '0');
export const frameKey = (f) => `${hex2(f.cmdSet)}/${hex2(f.cmdId)}`;

/** Licznik częstotliwości w oknie 1 s. */
export class RateMeter {
  constructor(windowMs = 1000) {
    this.windowMs = windowMs;
    this.times = new Map();
  }

  hit(key, t) {
    let a = this.times.get(key);
    if (!a) this.times.set(key, (a = []));
    a.push(t);
  }

  rates(t) {
    const out = {};
    for (const [k, a] of this.times) {
      while (a.length && t - a[0] > this.windowMs) a.shift();
      out[k] = (a.length * 1000) / this.windowMs;
    }
    return out;
  }

  clear() {
    this.times.clear();
  }
}

export class RCN1WebSerial extends EventTarget {
  constructor({
    calibration,
    mode = 'poll',
    pollIntervalMs = RC.pollIntervalMs,
    baudRate = RC.baudRate,
    autoReconnect = RC.autoReconnect,
    serial = globalThis.navigator?.serial,
    now = () => performance.now(),
  } = {}) {
    super();
    this.calibration = calibration;
    this.mode = mode;
    this.pollIntervalMs = pollIntervalMs;
    this.baudRate = baudRate;
    this.autoReconnect = autoReconnect;
    this.serial = serial;
    this.now = now;

    this.port = null; // ostatnio wybrany port (zostaje po rozłączeniu – do ponownego połączenia)
    this.state = 'idle';
    this.error = null;
    this.raw = null; // ostatnie surowe drążki {RX, RY, LX, LY, CAM}
    this.lastPush = null; // ostatnia ramka 06/26
    this.counts = { stick: 0, status: 0, push: 0, other: 0 };
    this.parser = new DumlParser();
    this.meter = new RateMeter();

    this._reader = null;
    this._writer = null;
    this._readDone = null;
    this._pollTimer = null;
    this._sending = false;
    this._closing = false;

    if (this.serial) {
      this._onSerialDisconnect = (e) => {
        if (this.port && (e.target === this.port || e.port === this.port)) this._lost('Urządzenie odłączone');
      };
      this._onSerialConnect = (e) => {
        // Chrome: zdarzenie wysyłane na SerialPort i bąbelkuje do navigator.serial (e.target = port)
        const isOurs = this.port && (e.target === this.port || e.port === this.port);
        if (this.autoReconnect && isOurs && this.state === 'disconnected') {
          setTimeout(() => this.reconnect().catch(() => {}), 300);
        }
      };
      this.serial.addEventListener('disconnect', this._onSerialDisconnect);
      this.serial.addEventListener('connect', this._onSerialConnect);
    }
  }

  static get supported() {
    return !!globalThis.navigator?.serial;
  }

  get connected() {
    return this.state === 'connected';
  }

  /** Połączony i po pierwszej ramce drążków z tego połączenia. */
  get ready() {
    return this.connected && this.raw !== null;
  }

  _setState(state, error = null) {
    this.state = state;
    this.error = error;
    this.dispatchEvent(new CustomEvent('state', { detail: { state, error } }));
  }

  /** Musi być wywołane z obsługi kliknięcia (wymóg requestPort). */
  async requestAndConnect() {
    if (!this.serial) throw new Error('Web Serial API niedostępne (wymagany Chrome/Edge i localhost/https)');
    const port = await this.serial.requestPort();
    await this._open(port);
  }

  /** Ponowne połączenie z ostatnim portem (bez okna wyboru, jeśli uprawnienie wciąż jest). */
  async reconnect() {
    if (!this.port) throw new Error('Brak zapamiętanego portu – użyj "Połącz"');
    const granted = await this.serial.getPorts();
    if (!granted.includes(this.port)) throw new Error('Port niedostępny – podłącz pilota lub wybierz port ponownie');
    await this._open(this.port);
  }

  async _open(port) {
    if (this.connected || this.state === 'connecting') await this.disconnect();
    this._setState('connecting');
    this.port = port;
    try {
      await port.open({ baudRate: this.baudRate });
    } catch (e) {
      this._setState('error', String(e?.message ?? e));
      throw e;
    }
    this.encoder = new DumlEncoder(); // seq od 0x34EB przy każdym połączeniu
    this.parser = new DumlParser();
    this.meter.clear();
    this.counts = { stick: 0, status: 0, push: 0, other: 0 };
    this.raw = null;
    this.lastPush = null;
    this._closing = false;
    this._writer = port.writable.getWriter();
    this._readDone = this._readLoop(port);
    this._setState('connected');
    await this._send(CMD_ID_SIM_ENABLE, Uint8Array.of(0x01)); // main.py:193
    this._applyMode();
  }

  async _readLoop(port) {
    while (port.readable && !this._closing) {
      const reader = port.readable.getReader();
      this._reader = reader;
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          if (value) this._onData(value);
        }
      } catch (e) {
        if (!this._closing) {
          reader.releaseLock();
          this._reader = null;
          this._lost(String(e?.message ?? e));
          return;
        }
      } finally {
        if (this._reader === reader) {
          reader.releaseLock();
          this._reader = null;
        }
      }
    }
  }

  _onData(chunk) {
    const t = this.now();
    for (const f of this.parser.feed(chunk)) {
      const key = frameKey(f);
      this.meter.hit(key, t);
      this.dispatchEvent(new CustomEvent('frame', { detail: { frame: f } }));
      if (isStatusFrame(f)) {
        this.counts.status++; // 06/1e odfiltrowane
      } else if (isStickFrame(f)) {
        this.counts.stick++;
        this.raw = decodeSticks(f.payload);
        this.dispatchEvent(new CustomEvent('sticks', { detail: { raw: this.raw } }));
      } else if (f.cmdSet === CMD_SET_RC && f.cmdId === CMD_ID_PUSH) {
        this.counts.push++;
        this.lastPush = { frame: f, t };
        this.dispatchEvent(new CustomEvent('push', { detail: { frame: f } }));
      } else {
        this.counts.other++;
      }
    }
  }

  async _send(cmdId, payload) {
    if (!this._writer) return;
    try {
      await this._writer.write(this.encoder.encode(CMD_SET_RC, cmdId, payload));
    } catch (e) {
      if (!this._closing) this._lost(String(e?.message ?? e));
    }
  }

  _applyMode() {
    clearInterval(this._pollTimer);
    this._pollTimer = null;
    if (!this.connected || this.mode !== 'poll') return;
    this._pollTimer = setInterval(async () => {
      if (this._sending) return; // nie kolejkujemy zapytań, gdy zapis się opóźnia
      this._sending = true;
      try {
        await this._send(CMD_ID_STICKS);
      } finally {
        this._sending = false;
      }
    }, this.pollIntervalMs);
  }

  setMode(mode) {
    if (mode !== 'poll' && mode !== 'push') throw new Error(`Nieznany tryb: ${mode}`);
    this.mode = mode;
    if (mode === 'push') this.raw = null; // w trybie push drążki nie są interpretowane
    this._applyMode();
  }

  async _teardown() {
    this._closing = true;
    clearInterval(this._pollTimer);
    this._pollTimer = null;
    const port = this.port;
    try {
      await this._reader?.cancel();
    } catch {
      /* ignoruj */
    }
    try {
      await this._readDone;
    } catch {
      /* ignoruj */
    }
    try {
      this._writer?.releaseLock();
    } catch {
      /* ignoruj */
    }
    this._writer = null;
    try {
      await port?.close();
    } catch {
      /* port mógł już zniknąć */
    }
    this.raw = null; // po rozłączeniu nie ma „ostatniego położenia” drążków
  }

  _lost(reason) {
    if (this.state === 'disconnected' || this._closing) return;
    this.raw = null; // od razu, nie dopiero po zamknięciu portu
    this._teardown().finally(() => this._setState('disconnected', reason));
  }

  async disconnect() {
    await this._teardown();
    this._setState('idle');
  }

  stats() {
    const s = this.parser.stats;
    return {
      ...s,
      crcErrors: s.badHdrCrc + s.badCrc16,
      counts: { ...this.counts },
      rates: this.meter.rates(this.now()),
    };
  }

  /** Surowe → znormalizowane (wymaga trybu poll i choć jednej ramki drążków). */
  getNormalized() {
    return this.raw ? this.calibration.normalizeAll(this.raw) : null;
  }

  /** Mode 2: drążki i gimbal (kółko CAM). RC-N1 nie steruje zoomem – zawsze 0 (decyzja z 21.11.2026). */
  getState() {
    const n = this.getNormalized();
    return n ? { ...channelsToState(n), zoom: 0 } : { roll: 0, pitch: 0, yaw: 0, throttle: 0, gimbal: 0, zoom: 0 };
  }

  destroy() {
    this.serial?.removeEventListener('disconnect', this._onSerialDisconnect);
    this.serial?.removeEventListener('connect', this._onSerialConnect);
    return this.disconnect();
  }
}
