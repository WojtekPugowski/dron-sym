// P12 część 4: rozłączenie kontrolera w locie (src/input/linkLoss.js), migracja gimbalMode, układ paneli.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { LinkGuard, RECONNECT_CENTER } from '../src/input/linkLoss.js';
import { migrateSettings, mapCoveredByHud, linkLostText } from '../src/sim/screenLogic.js';

const read = (f) => readFileSync(f, 'utf8');
const frame = (o = {}) => ({ roll: 0, pitch: 0, yaw: 0, throttle: 0, gimbal: 0, zoom: 0, ...o });
const ZERO = frame();
const FULL = frame({ roll: 1, pitch: -1, yaw: 0.5, throttle: 0.8, gimbal: 1, zoom: 1 });
const air = { landed: false };
const ground = { landed: true };

/** Stan po utracie połączenia w locie. */
function lostInFlight() {
  const g = new LinkGuard();
  g.update(FULL, { ...air, ready: false });
  return g;
}

describe('rozłączenie kontrolera w locie', () => {
  it('próg „blisko środka” 0,15 (ILUSTRACYJNY)', () => {
    expect(RECONNECT_CENTER).toBe(0.15);
  });

  it('połączony – wejście bez zmian', () => {
    const g = new LinkGuard();
    expect(g.update(FULL, air)).toBe(FULL);
    expect(g.lost).toBe(false);
  });

  it('rozłączenie w locie: drążki, gimbal i zoom na 0', () => {
    const g = new LinkGuard();
    expect(g.update(FULL, { ...air, ready: false })).toEqual(ZERO);
    expect(g.lost).toBe(true);
    expect(FULL.throttle).toBe(0.8); // wejście nie jest zmieniane
  });

  it('powrót z drążkiem wychylonym (każda z czterech osi) – nadal zawis i komunikat', () => {
    for (const axis of ['roll', 'pitch', 'yaw', 'throttle']) {
      for (const v of [0.16, -1]) {
        const g = lostInFlight();
        expect(g.update(frame({ [axis]: v }), air), `${axis} ${v}`).toEqual(ZERO);
        expect(g.lost).toBe(true);
      }
    }
  });

  it('powrót z drążkami na środku – sterowanie wraca; gimbal i zoom nie muszą być w zerze', () => {
    const g = lostInFlight();
    const near = frame({ roll: 0.15, pitch: -0.15, yaw: 0.1, throttle: -0.15, gimbal: 1, zoom: -1 });
    expect(g.update(near, air)).toBe(near);
    expect(g.lost).toBe(false);
    expect(g.update(FULL, air)).toBe(FULL);
  });

  it('po połączeniu czeka na pierwszą ramkę: bez danych zera nie liczą się jako drążki na środku', () => {
    const g = lostInFlight();
    expect(g.update(ZERO, { ...air, ready: false })).toEqual(ZERO); // połączony, jeszcze bez ramki
    expect(g.lost).toBe(true);
    expect(g.update(FULL, air)).toEqual(ZERO); // pierwsza ramka z wychylonym drążkiem
    expect(g.lost).toBe(true);
  });

  it('reset i rozbicie kasują stan', () => {
    const a = lostInFlight();
    a.reset();
    expect(a.lost).toBe(false);
    expect(a.update(FULL, air)).toBe(FULL);
    const b = lostInFlight();
    b.update(ZERO, { ...air, crashed: true, ready: false });
    expect(b.lost).toBe(false);
  });

  it('na ziemi moduł nic nie zmienia i nie pokazuje komunikatu', () => {
    const g = new LinkGuard();
    expect(g.update(FULL, { ...ground, ready: false })).toBe(FULL);
    expect(g.lost).toBe(false);
  });

  it('app.js: przed silnikami i session.advance; kasowany przy nowej sesji i zmianie źródła', () => {
    const app = read('src/sim/app.js');
    expect(app).toContain('engines.update(link.update(unblocked, { ...state, ready: source.ready ?? source.connected })');
    expect(app.indexOf('link.update(')).toBeLessThan(app.indexOf('session.advance(dt'));
    const start = app.slice(app.indexOf('function startSession'), app.indexOf('// ---------- UI: zakładki'));
    expect(start).toContain('link.reset();');
    const change = app.slice(app.indexOf("$('source').addEventListener"), app.indexOf("$('btn-connect')"));
    expect(change).toContain('link.reset();');
  });

  it('komunikat zależny od źródła, oba w katalogu; app.js ustawia go w #link-lost', () => {
    const rc = 'Kontroler rozłączony – dron w zawisie. Podłącz kabel, wyłącz i włącz kontroler, ustaw drążki na środku';
    const pad = 'Kontroler rozłączony – dron w zawisie. Podłącz kontroler i ustaw drążki na środku';
    expect(linkLostText('rc')).toBe(rc);
    expect(linkLostText('gamepad')).toBe(pad);
    const catalogue = read('docs/wiedza/komunikaty.md');
    for (const t of [rc, pad]) expect(catalogue, t).toContain(`„${t}”`);
    expect(read('index.html')).toMatch(/id="link-lost"[^>]*hidden><\/div>/);
    expect(read('src/sim/app.js')).toContain("$('link-lost').textContent = linkLostText(sourceName);");
  });
});

describe('gimbal zawsze „rate”', () => {
  it('zapisany „angle” nadpisany; „rate” i brak zapisu bez zmian', () => {
    const s = { gimbalMode: 'angle', volume: 30 };
    expect(migrateSettings(s)).toBe(true);
    expect(s).toEqual({ gimbalMode: 'rate', volume: 30 });
    expect(migrateSettings(s)).toBe(false);
    const empty = {};
    expect(migrateSettings(empty)).toBe(false);
    expect(empty).toEqual({});
  });

  it('bez wyboru w ustawieniach; sesja z „rate”', () => {
    const html = read('index.html');
    expect(html).not.toMatch(/gimbal-modes|data-gm|<h2>Gimbal<\/h2>/);
    const app = read('src/sim/app.js');
    expect(app).toContain('if (migrateSettings(settings)) save();');
    expect(app).toContain("gimbalMode: 'rate',");
    expect(app).not.toContain('setGimbalMode');
  });
});

describe('panel dolny i boczny', () => {
  const html = read('index.html');
  const dock = html.slice(html.indexOf('id="panel-dock"'), html.indexOf('<script'));
  const css = read('src/sim/sim.css');

  it('trzy grupy w kolejności: ćwiczenie, drążki, widok i dźwięk; nowe podpisy', () => {
    const ids = ['dock-exercise', 'exercise', 'btn-open-exercise', 'btn-reset', 'dock-sticks', 'dock-view', 'btn-camera', 'volume', 'btn-open-settings'];
    const at = ids.map((id) => dock.indexOf(`id="${id}"`));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    for (const t of ['<h2>Ćwiczenie</h2>', '<h2>Widok i dźwięk</h2>', '>Opis i wynik<', '>Reset<', '</div>Gaz i obrót</div>', '</div>Przód/tył i boki</div>']) {
      expect(dock, t).toContain(t);
    }
    expect(read('src/sim/app.js')).toContain('`Kamera: ${CAMERA_LABELS[rig.mode]} ›`');
  });

  it('wysokość panelu bez zmian, krycie 0,97; boczny ukrywa prawą kolumnę ekranu', () => {
    expect(css).toContain('--dock-h: 136px;');
    expect(css).toContain('--panel-bg: rgba(18, 22, 28, 0.97);');
    expect(css).toContain('background: rgba(28, 32, 35, 0.97);');
    expect(css).toContain('body:not(.panel-collapsed):not(.panel-closed) :is(.side.right, #pilot-window) { display: none; }');
  });

  it('mapa placu ukryta tylko, gdy telemetria by na nią zachodziła', () => {
    // szerokość bloku jak w sim.css: 56 × 0,7 u
    const c = (width, height, side = 300) => mapCoveredByHud({ width, height, side, hudWidth: 56 * 0.7 * Math.min(width / 100, height * 0.016) });
    expect(c(700, 600)).toBe(true);
    expect(c(720, 700)).toBe(true);
    expect(c(1024, 768)).toBe(false);
    expect(c(1280, 720)).toBe(false);
    expect(c(1280, 800)).toBe(false);
    expect(c(1920, 1080)).toBe(false);
    expect(c(700, 600, 0)).toBe(false); // panel zamknięty
  });
});
