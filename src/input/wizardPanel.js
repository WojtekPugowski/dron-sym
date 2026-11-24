// Okno kreatora mapowania pada (P4 etap 2): cienka warstwa DOM nad WizardController (src/input/padUi.js).
// Używane w symulatorze (src/sim/app.js) i na stronie testu wejścia (src/main.js) – jedna logika, jeden wygląd.
// Cała logika i teksty są w padUi.js (testowane bez DOM); tu tylko budowa elementów i podpięcie kliknięć.

import { WizardController } from './padUi.js';

export class WizardPanel {
  /**
   * @param {object} o
   * @param {HTMLElement} o.root – kontener okna
   * @param {object} o.gamepad – GamepadSource
   * @param {() => string|null} [o.now] – znacznik czasu zapisu (ISO)
   * @param {() => void} [o.onChange] – wywoływane po zmianie stanu kreatora lub mapowania (odświeżenie statusu i podpowiedzi)
   */
  constructor({ root, gamepad, now = () => null, onChange = () => {} }) {
    this.root = root;
    this.controller = new WizardController({ gamepad, now, onChange: () => this._changed(onChange) });
    this._build();
    this.render();
  }

  get active() {
    return this.controller.active;
  }

  /** Pad wstrzymany (kreator w toku albo gotowy do zapisu) – bez sterowania i akcji. */
  get blocksPad() {
    return this.controller.blocksPad;
  }

  /** Co klatkę: kolejna migawka pada dla kreatora w toku. */
  tick() {
    this.controller.tick();
  }

  _el(tag, props = {}, ...kids) {
    const e = document.createElement(tag);
    Object.assign(e, props);
    e.append(...kids);
    return e;
  }

  _build() {
    const c = this.controller;
    this.btnStart = this._el('button', { className: 'wide', type: 'button' });
    this.btnStart.addEventListener('click', () => c.start());
    this.btnRemove = this._el('button', { className: 'small-btn', type: 'button', textContent: 'Usuń mapowanie' });
    this.btnRemove.addEventListener('click', () => c.remove());

    this.progress = this._el('div', { className: 'muted small' });
    this.prompt = this._el('p', { className: 'wizard-prompt' });
    this.assigned = this._el('p', { className: 'muted small' });
    this.warning = this._el('p', { className: 'note small' });
    this.dzInput = this._el('input', { type: 'number', min: 0, max: 50, step: 1 });
    this.dzInput.addEventListener('change', () => {
      const r = c.setDeadzonePercent(this.dzInput.value);
      if (!r.ok) this.dzInput.value = c.view().deadzonePercent;
    });
    const dz = this._el('label', { className: 'check' }, 'Strefa martwa [%] (ILUSTRACYJNE): ', this.dzInput);
    this.btnSkip = this._el('button', { className: 'small-btn', type: 'button', textContent: 'Pomiń krok' });
    this.btnSkip.addEventListener('click', () => c.skip());
    this.btnCancel = this._el('button', { className: 'small-btn', type: 'button', textContent: 'Anuluj' });
    this.btnCancel.addEventListener('click', () => c.cancel());
    this.btnSave = this._el('button', { className: 'small-btn primary', type: 'button', textContent: 'Zapisz mapowanie' });
    this.btnSave.addEventListener('click', () => c.save());
    this.btnClose = this._el('button', { className: 'small-btn', type: 'button', textContent: 'Zamknij' });
    this.btnClose.addEventListener('click', () => c.close());
    const row = this._el('div', { className: 'row' }, this.btnSkip, this.btnCancel, this.btnSave, this.btnClose);
    this.box = this._el('div', { className: 'wizard-box' }, this.progress, this.prompt, this.assigned, this.warning, dz, row);
    this.msg = this._el('p', { className: 'muted small' });

    this.root.replaceChildren(
      this._el('div', { className: 'row' }, this.btnStart, this.btnRemove),
      this.box,
      this.msg,
    );
  }

  _changed(onChange) {
    this.render();
    onChange();
  }

  render() {
    const v = this.controller.view();
    this.btnStart.textContent = v.startLabel;
    this.btnStart.disabled = !v.canStart;
    this.btnRemove.hidden = !v.canRemove;
    this.msg.textContent = v.message ?? '';
    this.msg.hidden = !v.message;
    const b = v.box;
    this.box.hidden = !b.visible;
    if (!b.visible) return;
    this.progress.textContent = b.progress;
    this.prompt.textContent = b.prompt;
    this.assigned.textContent = b.assigned ?? '';
    this.assigned.hidden = !b.assigned;
    this.warning.textContent = b.warning ?? '';
    this.warning.hidden = !b.warning;
    if (document.activeElement !== this.dzInput) this.dzInput.value = v.deadzonePercent;
    this.btnSkip.hidden = !b.canSkip;
    this.btnCancel.hidden = !b.canCancel;
    this.btnSave.hidden = !b.canSave;
    this.btnClose.hidden = !b.canClose;
  }
}
