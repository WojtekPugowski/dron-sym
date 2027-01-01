// RC-N1 przez Web Serial API (Chrome/Edge, wymaga bezpiecznego kontekstu – localhost/https).
// Logika z rcn1_probe.py: 06/24 payload 01 na starcie, zapytanie 06/01, ramka drążków = 38 B.
//
// Tryby:
//   'poll' – wysyła 06/01 co pollIntervalMs (50 ms) i dekoduje drążki z odpowiedzi.
//   'push' – nie wysyła 06/01; ramki 06/26 pokazywane wyłącznie jako surowy hex (do weryfikacji).
//
// Zdarzenia (EventTarget): 'state' {state, error}, 'sticks' {raw}, 'push' {frame}, 'frame' {frame}.
//
// Ponowne połączenie (samoczynne po zdarzeniu 'connect' i przycisk „Ponownie”): po ponownym podłączeniu port może być
// nowym obiektem SerialPort, więc kandydaci to porty z getPorts() o tym samym usbVendorId i usbProductId co ostatnio
// używany (ten sam obiekt – najpierw). Pilot ma dwa takie porty, drążki wysyła jeden: w trybie 'poll' port bez ramki
// drążków przez `probeMs` jest zamykany i sprawdzany następny. Po nieudanej próbie – 'disconnected', bez pętli.
// Ręczne „Połącz” i „Rozłącz” przerywają próbę; po „Rozłącz” nie ma łączenia samoczynnego.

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

/** Czas oczekiwania na pierwszą ramkę drążków – ILUSTRACYJNE. */
export const PROBE_MS = 1500;
/** Zwłoka przed próbą samoczynną (oba porty zdążą się pojawić) – ILUSTRACYJNE. */
const RECONNECT_DELAY_MS = 300;
export const MSG_NO_PORT = 'Port niedostępny – podłącz pilota lub wybierz port ponownie';
export const MSG_NO_STICKS = 'Brak danych z drążków – użyj „Połącz” i wybierz port';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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
    probeMs = PROBE_MS,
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
    this.probeMs = probeMs;

    this.port = null; // ostatnio wybrany port (zostaje po rozłączeniu – do ponownego połączenia)
    this.lastGood = null; // port, z którego przyszły drążki
    this.noData = false; // ręczne „Połącz”: połączony, ale brak ramek drążków
    this._info = null; // getInfo() ostatnio używanego portu
    this._manualOff = false; // po ręcznym „Rozłącz” – bez łączenia samoczynnego
    this._gen = 0; // zmiana = przerwanie próby samoczynnej
    this._auto = null; // trwająca próba (Promise)
    this._probing = false;
    this._probeFailed = false;
    this._probeDone = null;
    this._watchTimer = null;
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
      this._onSerialConnect = () => {
        // port z tego zdarzenia może być nowym obiektem – kandydatów wybiera _candidates()
        if (!this.autoReconnect || this._manualOff || !this.port || this.state !== 'disconnected') return;
        this._autoConnect(RECONNECT_DELAY_MS).catch(() => {});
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

  /** Trwa próba ponownego połączenia („Połącz” i „Rozłącz” ją przerywają). */
  get auto() {
    return this._auto !== null;
  }

  _setState(state, error = null) {
    this.state = state;
    this.error = error;
    this.dispatchEvent(new CustomEvent('state', { detail: { state, error } }));
  }

  /**
   * Musi być wywołane z obsługi kliknięcia (wymóg requestPort). Anulowanie okna (wyjątek z requestPort) nie rusza
   * trwającego połączenia. `allow` – sprawdzane po wyborze portu; false = bez zmiany („Zmień port” po starcie).
   */
  async requestAndConnect({ allow = () => true } = {}) {
    if (!this.serial) throw new Error('Web Serial API niedostępne (wymagany Chrome/Edge i localhost/https)');
    const aborted = this._abortAuto(); // bez await przed requestPort – wymaga obsługi kliknięcia
    const port = await this.serial.requestPort();
    await aborted;
    if (!allow()) return;
    this._manualOff = false;
    await this._connectChosen(port);
  }

  /** Ponowne połączenie bez okna wyboru – ta sama ścieżka co samoczynne. Zwraca true po połączeniu. */
  async reconnect() {
    if (!this.port) throw new Error('Brak zapamiętanego portu – użyj „Połącz”');
    this._manualOff = false;
    return this._autoConnect(0);
  }

  /** Port wybrany ręcznie: połączony od razu; brak drążków przez probeMs → `noData`. */
  async _connectChosen(port) {
    this._clearWatch();
    if (this._writer) await this._teardown();
    this._setState('connecting');
    this.port = port;
    try {
      await this._open(port);
    } catch (e) {
      this._setState('error', String(e?.message ?? e));
      throw e;
    }
    this._setState('connected');
    await this._send(CMD_ID_SIM_ENABLE, Uint8Array.of(0x01)); // main.py:193
    this._applyMode();
    this._watchData();
  }

  _watchData() {
    this._clearWatch();
    if (this.mode !== 'poll') return;
    this._watchTimer = setTimeout(() => {
      if (!this.connected || this.raw !== null) return;
      this.noData = true;
      this._setState('connected');
    }, this.probeMs);
  }

  _clearWatch() {
    clearTimeout(this._watchTimer);
    this._watchTimer = null;
    this.noData = false;
  }

  _autoConnect(delayMs) {
    this._auto ??= this._runAuto(this._gen, delayMs).finally(() => {
      this._auto = null;
    });
    return this._auto;
  }

  _abortAuto() {
    this._gen++;
    this._probeDone?.(false);
    return this._auto?.catch(() => {}) ?? Promise.resolve();
  }

  async _runAuto(gen, delayMs) {
    await sleep(delayMs);
    if (gen !== this._gen) return false;
    if (this.connected) return true;
    const before = this.port;
    const tried = new Set();
    this._clearWatch();
    this._setState('connecting');
    for (;;) {
      // lista odczytywana po każdej próbie: drugi port może pojawić się później
      const port = (await this._candidates().catch(() => [])).find((p) => !tried.has(p));
      if (gen !== this._gen || !port) break;
      tried.add(port);
      if (await this._tryPort(port, gen)) return true;
    }
    this.port = before;
    this._setState('disconnected', gen !== this._gen ? null : tried.size ? MSG_NO_STICKS : MSG_NO_PORT);
    return false;
  }

  async _candidates() {
    const granted = await this.serial.getPorts();
    const last = this.lastGood ?? this.port;
    const ref = this._info;
    const same = (p) => {
      const i = p.getInfo?.();
      return ref?.usbVendorId !== undefined && i?.usbVendorId === ref.usbVendorId && i.usbProductId === ref.usbProductId;
    };
    return [...granted.filter((p) => p === last), ...granted.filter((p) => p !== last && same(p))];
  }

  /** Jedna próba: port otwarty i (w trybie 'poll') ramka drążków przed upływem probeMs. */
  async _tryPort(port, gen) {
    this._probing = true;
    this._probeFailed = false;
    this.port = port;
    let ok = false;
    try {
      await this._open(port);
      if (gen === this._gen && !this._probeFailed) {
        const data = new Promise((resolve) => {
          const timer = setTimeout(() => this._probeDone?.(false), this.probeMs);
          this._probeDone = (result) => {
            clearTimeout(timer);
            this._probeDone = null;
            resolve(result);
          };
        });
        this._send(CMD_ID_SIM_ENABLE, Uint8Array.of(0x01)); // bez await: zapis do martwego portu może nie wrócić
        this._applyMode();
        if (this.mode !== 'poll') this._probeDone?.(true);
        ok = (await data) && gen === this._gen;
      }
    } catch {
      /* port nie daje się otworzyć – następny kandydat */
    }
    if (ok) this._setState('connected');
    else await this._teardown();
    this._probing = false;
    return ok;
  }

  async _open(port) {
    await port.open({ baudRate: this.baudRate });
    this._info = port.getInfo?.() ?? null;
    this.encoder = new DumlEncoder(); // seq od 0x34EB przy każdym połączeniu
    this.parser = new DumlParser();
    this.meter.clear();
    this.counts = { stick: 0, status: 0, push: 0, other: 0 };
    this.raw = null;
    this.lastPush = null;
    this._closing = false;
    this._writer = port.writable.getWriter();
    this._readDone = this._readLoop(port);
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
        this.lastGood = this.port;
        if (this.noData) {
          this.noData = false;
          this._setState(this.state);
        }
        this._probeDone?.(true);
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
    if (!(this.connected || this._probing) || this.mode !== 'poll') return;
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
    if (mode === 'push') {
      this.raw = null; // w trybie push drążki nie są interpretowane
      this._clearWatch();
    }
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
    if (this._probing) {
      // utrata portu w trakcie próby – nieudany kandydat, stan ustawia _runAuto
      this._probeFailed = true;
      this._probeDone?.(false);
      return;
    }
    if (this.state === 'disconnected' || this._closing) return;
    this.raw = null; // od razu, nie dopiero po zamknięciu portu
    this._clearWatch();
    this._teardown().finally(() => {
      if (!this._manualOff) this._setState('disconnected', reason);
    });
  }

  async disconnect() {
    this._manualOff = true;
    await this._abortAuto();
    this._clearWatch();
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
