// P4 etap 2: warstwa DOM okna kreatora (src/input/wizardPanel.js) na minimalnym sztucznym `document` –
// budowa elementów, widoczność przycisków i podpięcie kliknięć (bez prawdziwej przeglądarki i pada).
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { WizardPanel } from '../src/input/wizardPanel.js';
import { GamepadSource } from '../src/input/gamepad.js';

class FakeEl {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.listeners = {};
    this.hidden = false;
    this.disabled = false;
    this.textContent = '';
    this.value = '';
  }
  append(...kids) {
    this.children.push(...kids);
  }
  replaceChildren(...kids) {
    this.children = kids;
  }
  addEventListener(t, f) {
    (this.listeners[t] ??= []).push(f);
  }
  click() {
    for (const f of this.listeners.click ?? []) f();
  }
  walk(fn) {
    fn(this);
    for (const c of this.children) if (c instanceof FakeEl) c.walk(fn);
  }
  find(text) {
    let out = null;
    this.walk((e) => {
      if (!out && e.tag === 'button' && e.textContent === text) out = e;
    });
    return out;
  }
}

const memStorage = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
const fakePad = () => ({ id: 'Producent Pad', index: 0, connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0 })) });

let savedDoc;
beforeEach(() => {
  savedDoc = globalThis.document;
  globalThis.document = { createElement: (t) => new FakeEl(t), activeElement: null };
});
afterEach(() => {
  globalThis.document = savedDoc;
});

describe('WizardPanel (DOM)', () => {
  it('budowa: przycisk uruchomienia aktywny z padem, okno kreatora ukryte; kliknięcie otwiera kreator', () => {
    const pad = fakePad();
    const gamepad = new GamepadSource({ getGamepads: () => [pad], storage: memStorage() });
    const root = new FakeEl('div');
    let changes = 0;
    const panel = new WizardPanel({ root, gamepad, onChange: () => changes++ });
    const start = root.find('Uruchom kreator mapowania');
    expect(start).not.toBeNull();
    expect(start.disabled).toBe(false);
    expect(panel.box.hidden).toBe(true);
    expect(panel.btnRemove.hidden).toBe(true);
    start.click();
    expect(panel.active).toBe(true);
    expect(changes).toBeGreaterThan(0);
    expect(panel.box.hidden).toBe(false);
    expect(panel.progress.textContent).toBe('Krok 1 z 17');
    expect(panel.prompt.textContent).toContain('Lewy drążek: wychyl w górę');
    expect(panel.btnSkip.hidden).toBe(true); // krok wymagany
    expect(panel.btnCancel.hidden).toBe(false);
    expect(panel.btnSave.hidden).toBe(true);
    expect(panel.dzInput.value).toBe(5);
    expect(panel.msg.textContent).toContain('Puść wszystkie drążki');
  });

  it('anulowanie i zamknięcie okna przyciskami', () => {
    const gamepad = new GamepadSource({ getGamepads: () => [fakePad()], storage: memStorage() });
    const root = new FakeEl('div');
    const panel = new WizardPanel({ root, gamepad });
    root.find('Uruchom kreator mapowania').click();
    panel.btnCancel.click();
    expect(panel.active).toBe(false);
    expect(panel.btnClose.hidden).toBe(false);
    expect(panel.msg.textContent).toContain('anulowany');
    panel.btnClose.click();
    expect(panel.box.hidden).toBe(true);
  });

  it('brak pada: przycisk uruchomienia nieaktywny; strefa martwa – błędna wartość wraca do poprzedniej', () => {
    const gamepad = new GamepadSource({ getGamepads: () => [], storage: memStorage() });
    const root = new FakeEl('div');
    const panel = new WizardPanel({ root, gamepad });
    expect(root.find('Uruchom kreator mapowania').disabled).toBe(true);
    panel.dzInput.value = '80';
    for (const f of panel.dzInput.listeners.change) f();
    expect(panel.dzInput.value).toBe(5);
  });
});
