// Pad (Gamepad API), Mode 2 – odczyt WYŁĄCZNIE przez mapowanie z kreatora (src/input/mapping.js,
// src/input/mappingWizard.js). Bez osi wpisanych na stałe (decyzja z 21.11.2026; stałe mapowanie z 1.0.0
// usunięte w P4 etap 1).
// Interfejs jak inne źródła: getState() → {roll, pitch, yaw, throttle, gimbal, zoom}.
//
// Stan przejściowy (P4 etap 1 → etap 2): kreator w interfejsie pojawi się w etapie 2 – do tego czasu pad bez
// zapisanego mapowania nie steruje (stan zerowy, `needsMapping`).
//
// Identyfikator urządzenia (`gamepad.id`, zwykle z nazwą producenta) służy tylko jako klucz mapowania
// w localStorage – nie jest udostępniany na zewnątrz (`name` zwraca opis bez nazw; decyzje z 23.11 i 24.11.2026).

import { applyMapping, loadMapping, readActions, removeMapping, saveMapping, zeroState } from './mapping.js';

export class GamepadSource {
  /**
   * @param {object} [o]
   * @param {() => ArrayLike<Gamepad|null>} [o.getGamepads]
   * @param {Storage|null} [o.storage] – domyślnie localStorage (undefined = domyślny)
   */
  constructor({ getGamepads = () => globalThis.navigator?.getGamepads?.() ?? [], storage } = {}) {
    this.getGamepads = getGamepads;
    this.storage = storage;
    this.index = null;
    this._cache = { deviceId: null, mapping: null, loaded: false };
    this._onConnect = (e) => {
      if (this.index === null) this.index = e.gamepad.index;
    };
    this._onDisconnect = (e) => {
      if (e.gamepad.index === this.index) this.index = null;
    };
    globalThis.addEventListener?.('gamepadconnected', this._onConnect);
    globalThis.addEventListener?.('gamepaddisconnected', this._onDisconnect);
  }

  static get supported() {
    return typeof globalThis.navigator?.getGamepads === 'function';
  }

  get pad() {
    // Odłączony pad bywa jeszcze na liście z `connected: false` – nie steruje (bez zawieszonych osi).
    const pads = Array.from(this.getGamepads() ?? []).filter((p) => p && p.connected !== false);
    return pads.find((p) => p.index === this.index) ?? pads[0] ?? null;
  }

  get connected() {
    return !!this.pad;
  }

  /** Mapowanie bieżącego pada (z localStorage, z pamięcią podręczną na urządzenie) albo null. */
  get mapping() {
    const p = this.pad;
    if (!p) return null;
    if (!this._cache.loaded || this._cache.deviceId !== p.id) {
      this._cache = { deviceId: p.id, mapping: this._load(p.id), loaded: true };
    }
    return this._cache.mapping;
  }

  /** Pad połączony, ale bez mapowania – trzeba uruchomić kreator. */
  get needsMapping() {
    return this.connected && !this.mapping;
  }

  /** Opis do interfejsu – bez identyfikatora urządzenia (zawiera zwykle nazwę producenta). */
  get name() {
    if (!this.connected) return null;
    return this.needsMapping ? 'pad połączony – brak mapowania (wymaga kreatora)' : 'pad połączony';
  }

  /** Zapis mapowania dla bieżącego pada. Zwraca { ok, przyczyna? }. */
  saveMapping(mapping) {
    const p = this.pad;
    if (!p) return { ok: false, przyczyna: 'brak pada' };
    const r = this.storage === undefined ? saveMapping(p.id, mapping) : saveMapping(p.id, mapping, this.storage);
    this._cache.loaded = false;
    return r;
  }

  /** Usunięcie mapowania bieżącego pada. Zwraca { ok, przyczyna? }. */
  removeMapping() {
    const p = this.pad;
    if (!p) return { ok: false, przyczyna: 'brak pada' };
    const r = this.storage === undefined ? removeMapping(p.id) : removeMapping(p.id, this.storage);
    this._cache.loaded = false;
    return r;
  }

  /** Ponowny odczyt mapowania z localStorage (np. po zapisie na innej karcie). */
  reloadMapping() {
    this._cache.loaded = false;
  }

  getState() {
    const p = this.pad;
    const m = this.mapping;
    if (!p || !m) return zeroState();
    return applyMapping(m, p);
  }

  /** Wciśnięte akcje przycisków ({ switch1: true, … }) – obsługa w interfejsie w P4 etap 2. */
  getActions() {
    const p = this.pad;
    const m = this.mapping;
    return p && m ? readActions(m, p) : {};
  }

  _load(deviceId) {
    return this.storage === undefined ? loadMapping(deviceId) : loadMapping(deviceId, this.storage);
  }

  destroy() {
    globalThis.removeEventListener?.('gamepadconnected', this._onConnect);
    globalThis.removeEventListener?.('gamepaddisconnected', this._onDisconnect);
  }
}
