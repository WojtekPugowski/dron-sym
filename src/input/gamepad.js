// Fallback: Gamepad API (standard mapping), Mode 2. Interfejs jak RC: getState() → {roll, pitch, yaw, throttle, gimbal}.
//   lewy drążek:  X = yaw, Y = throttle (w górę = +)
//   prawy drążek: X = roll, Y = pitch (w górę = +)
//   gimbal: prawy spust − lewy spust (RT/LT, -1..1)

const DEADZONE = 0.05;

const dz = (v) => (Math.abs(v) <= DEADZONE ? 0 : (Math.sign(v) * (Math.abs(v) - DEADZONE)) / (1 - DEADZONE));

export class GamepadSource {
  constructor({ getGamepads = () => globalThis.navigator?.getGamepads?.() ?? [] } = {}) {
    this.getGamepads = getGamepads;
    this.index = null;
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
    const pads = Array.from(this.getGamepads() ?? []).filter(Boolean);
    return pads.find((p) => p.index === this.index) ?? pads[0] ?? null;
  }

  get connected() {
    return !!this.pad;
  }

  get name() {
    return this.pad?.id ?? null;
  }

  getState() {
    const p = this.pad;
    if (!p) return { roll: 0, pitch: 0, yaw: 0, throttle: 0, gimbal: 0 };
    const ax = (i) => dz(p.axes[i] ?? 0);
    const btn = (i) => p.buttons[i]?.value ?? 0;
    return {
      roll: ax(2),
      pitch: -ax(3) || 0,
      yaw: ax(0),
      throttle: -ax(1) || 0,
      gimbal: btn(7) - btn(6),
    };
  }

  destroy() {
    globalThis.removeEventListener?.('gamepadconnected', this._onConnect);
    globalThis.removeEventListener?.('gamepaddisconnected', this._onDisconnect);
  }
}
