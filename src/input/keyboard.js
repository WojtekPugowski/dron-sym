// Fallback: klawiatura, Mode 2. Interfejs jak RC: getState() → {roll, pitch, yaw, throttle, gimbal, zoom}.
//   W/S = throttle,  A/D = yaw          (lewy drążek)
//   ↑/↓ = pitch,     ←/→ = roll         (prawy drążek)
//   R/F = gimbal w górę / w dół         (odpowiednik kółka CAM, samopowrotne)
//   Z/X = powiększenie: przybliża / oddala (przytrzymanie = ciągły zoom; decyzja z 24.11.2026, pyt. 9)

export const KEY_MAP = {
  throttle: ['KeyW', 'KeyS'],
  yaw: ['KeyD', 'KeyA'],
  pitch: ['ArrowUp', 'ArrowDown'],
  roll: ['ArrowRight', 'ArrowLeft'],
  gimbal: ['KeyR', 'KeyF'],
  zoom: ['KeyZ', 'KeyX'],
};

const HANDLED = new Set(Object.values(KEY_MAP).flat());

/**
 * Zdarzenie ze skrótem przeglądarki / systemu (Cmd, Ctrl, Alt): nie trafia do symulatora i nie jest blokowane
 * (Cmd+R, Cmd+Opt+J, Cmd+W …).
 */
export const hasShortcutModifier = (e) => !!(e.metaKey || e.ctrlKey || e.altKey);

export class KeyboardSource {
  constructor({ target = globalThis } = {}) {
    this.target = target;
    this.down = new Set();
    this._onDown = (e) => {
      if (hasShortcutModifier(e)) {
        // Na macOS przy wciśniętym Cmd przeglądarka nie dostaje keyup innych klawiszy – nie zostawiaj „zawieszonych” R/F.
        this.down.clear();
        return; // bez preventDefault
      }
      if (!HANDLED.has(e.code) || isTyping(e)) return;
      this.down.add(e.code);
      e.preventDefault?.();
    };
    this._onUp = (e) => this.down.delete(e.code); // zwolnienie klawisza zawsze zdejmuje go z listy – także z modyfikatorem
    this._onBlur = () => this.down.clear();
    target.addEventListener?.('keydown', this._onDown);
    target.addEventListener?.('keyup', this._onUp);
    target.addEventListener?.('blur', this._onBlur);
  }

  static get supported() {
    return true;
  }

  get connected() {
    return true;
  }

  axis([pos, neg]) {
    return (this.down.has(pos) ? 1 : 0) - (this.down.has(neg) ? 1 : 0);
  }

  getState() {
    return {
      roll: this.axis(KEY_MAP.roll),
      pitch: this.axis(KEY_MAP.pitch),
      yaw: this.axis(KEY_MAP.yaw),
      throttle: this.axis(KEY_MAP.throttle),
      gimbal: this.axis(KEY_MAP.gimbal),
      zoom: this.axis(KEY_MAP.zoom),
    };
  }

  destroy() {
    this.target.removeEventListener?.('keydown', this._onDown);
    this.target.removeEventListener?.('keyup', this._onUp);
    this.target.removeEventListener?.('blur', this._onBlur);
  }
}

function isTyping(e) {
  const el = e.target;
  if (!el) return false;
  if (el.tagName === 'INPUT') return !['checkbox', 'radio', 'button', 'range'].includes(el.type);
  return el.tagName === 'TEXTAREA' || !!el.isContentEditable;
}
