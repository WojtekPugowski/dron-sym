// Interfejs pada (P4 etap 2): teksty i logika okna kreatora BEZ DOM – testowalne bez prawdziwego pada.
// Okno (src/input/wizardPanel.js) tylko wyświetla wynik `WizardController.view()` i przekazuje kliknięcia.
//
// Zasady tekstów: po polsku, polski termin pierwszy, bez nazw producenta i bez `gamepad.id` (także w podpowiedziach,
// komunikatach i eksporcie); wykryty element podawany wyłącznie numerem („oś 2”, „przycisk 7”).

import { ACTIONS, DEFAULT_DEADZONE } from './mapping.js';
import { MappingWizard, TARGET_LABELS, describeElement } from './mappingWizard.js';

export const MSG_NO_PAD = 'brak pada – naciśnij dowolny przycisk';
export const MSG_PAD_UNSUPPORTED = 'Gamepad API niedostępne w tej przeglądarce';

/** Status pada do wiersza stanu: { text, cls } (cls: 'ok' | ''). Bez identyfikatora urządzenia. */
export function padStatus(gamepad, supported = true) {
  if (!supported) return { text: MSG_PAD_UNSUPPORTED, cls: '' };
  if (!gamepad.connected) return { text: MSG_NO_PAD, cls: '' };
  return { text: gamepad.name, cls: gamepad.needsMapping ? '' : 'ok' };
}

/** Opis przypisania osi – tylko numery elementów. */
export function describeBinding(b) {
  if (b.type === 'axis') return `oś ${b.index}${b.invert ? ' (odwrócona)' : ''}`;
  return `${describeElement(b.plus)} (+) / ${describeElement(b.minus)} (−)`;
}

const AXIS_ORDER = ['throttle', 'yaw', 'pitch', 'roll', 'gimbal', 'zoom'];

/** Podpowiedź pada generowana z mapowania (zamiast stałego tekstu). */
export function padHint(mapping, connected = true) {
  if (!connected) return 'Podłącz pad i naciśnij dowolny przycisk (wymóg przeglądarki).';
  if (!mapping) return 'Pad bez mapowania nie steruje dronem. Uruchom kreator mapowania poniżej.';
  const axes = AXIS_ORDER.filter((k) => mapping.axes[k]).map((k) => `${TARGET_LABELS[k]}: ${describeBinding(mapping.axes[k])}`);
  const buttons = ACTIONS.filter((a) => mapping.buttons[a]).map((a) => `${TARGET_LABELS[a]}: ${describeElement(mapping.buttons[a])}`);
  const dz = Math.round(mapping.deadzone * 1000) / 10;
  return (
    `Układ drążków: Mode 2. Mapowanie pada – ${axes.join('; ')}.` +
    (buttons.length ? ` Przyciski – ${buttons.join('; ')}.` : ' Przyciski akcji: bez przypisania.') +
    ` Strefa martwa: ${dz}%.`
  );
}

const PHASE_TEXT = {
  oczekiwanie: 'Czekam na ruch elementu…',
  puszczenie: 'Wykryto ruch – puść element.',
  gotowy: 'Gotowe – zapisz mapowanie albo anuluj.',
  anulowany: 'Kreator anulowany.',
};

/** Ostatnio przypisany element (z zapisanych w kreatorze) – numerem. */
function lastAssigned(w) {
  const keys = Object.keys(w.detected);
  if (!keys.length) return null;
  const key = keys[keys.length - 1];
  const [target, dir] = key.split(':');
  const sign = dir === 'plus' ? ' (+)' : dir === 'minus' ? ' (−)' : '';
  return `Ostatnio przypisano: ${TARGET_LABELS[target]}${sign} → ${describeElement(w.detected[key])}`;
}

/**
 * Sterowanie oknem kreatora: stan, komunikaty i przyciski. `gamepad` – GamepadSource (albo obiekt z tym samym
 * interfejsem: connected, pad, mapping, saveMapping, removeMapping). `now` – znacznik czasu zapisu (ISO), podaje
 * wywołujący (moduł nie czyta zegara).
 */
export class WizardController {
  constructor({ gamepad, now = () => null, onChange = () => {} }) {
    this.gamepad = gamepad;
    this.now = now;
    this.onChange = onChange;
    this.wizard = null;
    this.message = null;
    this.deadzone = DEFAULT_DEADZONE; // zapamiętywana na czas strony; domyślnie 5% (ILUSTRACYJNE)
  }

  /** Kreator w toku (pad w ruchu / czeka na ruch). */
  get active() {
    return !!this.wizard && (this.wizard.phase === 'oczekiwanie' || this.wizard.phase === 'puszczenie');
  }

  /**
   * Pad wstrzymany: kreator w toku albo gotowy do zapisu – pad nie steruje i nie wykonuje akcji aż do zapisu albo
   * anulowania (decyzja z 24.11.2026, odpowiedź 2 z etapu 2).
   */
  get blocksPad() {
    return this.active || this.wizard?.phase === 'gotowy';
  }

  /** Okno kreatora jest otwarte (w toku, gotowe do zapisu albo anulowane). */
  get open() {
    return !!this.wizard;
  }

  start() {
    if (!this.gamepad.connected) {
      this.message = 'Brak pada – podłącz pad i naciśnij dowolny przycisk.';
      this.wizard = null;
    } else {
      this.wizard = new MappingWizard({ deadzone: this.deadzone });
      this.wizard.start(this.gamepad.pad);
      this.message = 'Puść wszystkie drążki i przyciski. Kroki opcjonalne można pominąć.';
    }
    this.onChange();
  }

  /** Kolejna migawka pada (co klatkę). Odłączenie pada w trakcie → anulowanie. */
  tick() {
    if (!this.active) return;
    if (!this.gamepad.connected) {
      this.wizard.cancel();
      this.message = 'Pad odłączony – kreator anulowany.';
      this.onChange();
      return;
    }
    const before = this._signature();
    this.wizard.feed(this.gamepad.pad);
    if (this._signature() !== before) this.onChange();
  }

  skip() {
    if (!this.wizard) return;
    const r = this.wizard.skip();
    this.message = r.ok ? null : `Nie można pominąć: ${r.przyczyna}.`;
    this.onChange();
  }

  cancel() {
    if (!this.wizard) return;
    this.wizard.cancel();
    this.message = 'Kreator anulowany – mapowanie bez zmian.';
    this.onChange();
  }

  close() {
    this.wizard = null;
    this.onChange();
  }

  /** Strefa martwa w procentach (0–50). Niepoprawna wartość – komunikat, bez zmiany. */
  setDeadzonePercent(percent) {
    const v = Number(percent) / 100;
    const probe = this.wizard ?? new MappingWizard();
    const r = probe.setDeadzone(v);
    if (r.ok) {
      this.deadzone = v;
      this.message = null;
    } else {
      this.message = `Strefa martwa: ${r.przyczyna}.`;
    }
    this.onChange();
    return r;
  }

  save() {
    if (!this.wizard || this.wizard.phase !== 'gotowy') return { ok: false, przyczyna: 'kreator nie jest gotowy' };
    const m = this.wizard.result({ createdAt: this.now() });
    const r = this.gamepad.saveMapping(m);
    if (r.ok) {
      this.wizard = null;
      this.message = 'Mapowanie zapisane.';
    } else {
      this.message = `Nie zapisano mapowania: ${r.przyczyna}.`;
    }
    this.onChange();
    return r;
  }

  remove() {
    const r = this.gamepad.removeMapping();
    this.wizard = null;
    this.message = r.ok ? 'Mapowanie usunięte – pad nie steruje do czasu uruchomienia kreatora.' : `Nie usunięto mapowania: ${r.przyczyna}.`;
    this.onChange();
    return r;
  }

  _signature() {
    const w = this.wizard;
    return `${w.phase}|${w.stepIndex}|${w.warning?.tekst ?? ''}`;
  }

  /** Model widoku okna (bez DOM). */
  view() {
    const g = this.gamepad;
    const w = this.wizard;
    const hasMapping = g.connected && !!g.mapping;
    const box = w
      ? {
          visible: true,
          progress: w.step ? `Krok ${w.stepIndex + 1} z ${w.steps.length}` : w.phase === 'gotowy' ? `Kroki: ${w.steps.length} z ${w.steps.length}` : '',
          prompt: w.step?.prompt ?? PHASE_TEXT[w.phase] ?? '',
          phaseText: PHASE_TEXT[w.phase] ?? '',
          optional: !!w.step?.optional,
          assigned: lastAssigned(w),
          warning: w.warning?.tekst ?? null,
          canSkip: !!w.step?.optional,
          canCancel: this.active || w.phase === 'gotowy',
          canSave: w.phase === 'gotowy',
          canClose: w.phase === 'anulowany',
        }
      : { visible: false };
    return {
      startLabel: hasMapping ? 'Zmień mapowanie (kreator)' : 'Uruchom kreator mapowania',
      canStart: g.connected && !this.active,
      canRemove: hasMapping && !this.active,
      deadzonePercent: Math.round((w ? w.deadzone : this.deadzone) * 1000) / 10,
      message: this.message,
      box,
    };
  }
}
