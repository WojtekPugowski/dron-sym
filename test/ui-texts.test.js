import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { PROFILES, modeDisplay } from '../src/profiles.js';
import { fallbackText } from '../src/sim/screenLogic.js';

const read = (f) => readFileSync(f, 'utf8');
// Komentarze i identyfikatory są dozwolone (nazwy producenta tylko jako opis źródła) – sprawdzamy kod bez komentarzy.
const stripJs = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const stripHtml = (s) => s.replace(/<!--[\s\S]*?-->/g, '');
// To samo wyrażenie co w teście makiety P2 (test/makieta.test.js).
const forbidden = /DJI|Matrice|Mavic|Mini ?4 ?Pro|Pilot ?2|RC ?Plus|RC-N1|Enterprise|APAS|Advanced Pilot/i;

/** Literały tekstowe w kodzie JS (teksty widoczne w interfejsie). */
const literals = (code) => [...code.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].map((m) => m[1] ?? m[2] ?? m[3]);

const files = { 'index.html': stripHtml(read('index.html')), 'src/sim/app.js': stripJs(read('src/sim/app.js')), 'src/sim/hud.js': stripJs(read('src/sim/hud.js')) };
for (const f of ['src/sim/screenLogic.js', 'src/sim/yardMap.js', 'src/sim/yardLook.js', 'src/sim/sound.js', 'src/input/engines.js', 'src/input/source.js', 'src/sim/hints.js', 'src/sim/trackOverlay.js']) files[f] = stripJs(read(f));
for (const f of ['src/sim/exercisePanel.js', 'src/training/cwiczenia.js', 'src/training/sesja.js', 'src/training/schemat.js']) files[f] = stripJs(read(f));
files['src/training/cwiczenia.json'] = read('src/training/cwiczenia.json');

describe('teksty interfejsu symulatora (P3 etap 3)', () => {
  it('brak nazw producenta w index.html, app.js, hud.js i modułach ekranu lotu (kod i teksty bez komentarzy)', () => {
    for (const [f, code] of Object.entries(files)) {
      // identyfikatory: nazwa profilu „mini4pro” to identyfikator, nie tekst interfejsu
      const text = f === 'index.html' || f.endsWith('.json') ? code : literals(code).filter((l) => l !== 'mini4pro').join('\n');
      expect(text, f).not.toMatch(forbidden);
    }
  });

  it('etykiety profili w interfejsie bez nazw producenta', () => {
    for (const p of Object.values(PROFILES)) expect(p.label).not.toMatch(forbidden);
  });

  it('index.html: źródło „Pad (Gamepad API)”, tag „niezweryfikowane (verified: false)”, przyciski F/N/S', () => {
    const html = files['index.html'];
    expect(html).toContain('Pad (Gamepad API)');
    expect(html).not.toMatch(/>Gamepad</);
    expect(html).toContain('niezweryfikowane (verified: false)');
    expect(html).toContain('data-mode="F"');
    expect(html).not.toContain('data-mode="C"');
    expect(html).toContain('Kategoria lotu');
    expect(html).toMatch(/Pozycja F: T \/ A[\s\S]*\(domyślnie A\), klawisz T/);
    expect(html).not.toContain('(domyślnie A) (T)');
    // kategoria nad profilem
    expect(html.indexOf('id="category"')).toBeLessThan(html.indexOf('id="profile"'));
  });

  it('podpowiedzi: polskie terminy (angielskie w nawiasie), T – pozycja F: T/A', () => {
    const app = read('src/sim/app.js');
    const hints = app.slice(app.indexOf('const HINTS'), app.indexOf('function renderInput'));
    for (const t of ['gaz (throttle)', 'obrót (yaw)', 'pochylenie (pitch)', 'przechylenie (roll)', 'Układ drążków: Mode 2', 'T – pozycja F: T/A.', '1/2/3 – tryb F/N/S (Mini4: A/N/S)']) {
      expect(hints, t).toContain(t);
    }
    expect(hints).not.toMatch(/'W\/S throttle|lewy drążek throttle\/yaw/);
    expect(hints).not.toContain('Tryb 2 (Mode 2)'); // nie mylić z trybami lotu F/N/S
  });

  it('identyfikator pada niewyświetlany: „pad połączony” (status i podpowiedź z padUi, bez gamepad.id)', () => {
    const app = files['src/sim/app.js'];
    expect(app).toContain('padStatus(sources.gamepad');
    expect(app).toContain('padHint(sources.gamepad.mapping');
    expect(app).not.toMatch(/g\.name|\.pad\?*\.id|\.name\b[^\n]*text|text[^\n]*\.name\b/);
    expect(stripJs(read('src/input/gamepad.js'))).toContain("'pad połączony'");
    // identyfikator urządzenia (gamepad.id, zwykle z nazwą producenta) tylko jako klucz mapowania – nigdzie w tekstach
    for (const f of ['src/input/padUi.js', 'src/input/wizardPanel.js', 'src/main.js', 'src/sim/app.js']) {
      expect(stripJs(read(f)), f).not.toMatch(/(gamepad|\bpad|\bg)\??\.id\b/);
    }
  });

  it('HUD: nazwy trybów – F·A ATTI, F·T niska prędkość, N normalny, S sportowy, Mini4: A ATTI', () => {
    expect(modeDisplay(PROFILES.m4t, 'A')).toEqual({ code: 'F·A', name: 'ATTI' });
    expect(modeDisplay(PROFILES.m4t, 'T')).toEqual({ code: 'F·T', name: 'niska prędkość' });
    expect(modeDisplay(PROFILES.m4t, 'N')).toEqual({ code: 'N', name: 'normalny' });
    expect(modeDisplay(PROFILES.m4t, 'S')).toEqual({ code: 'S', name: 'sportowy' });
    expect(modeDisplay(PROFILES['m4t-c5'], 'A').code).toBe('F·A');
    expect(modeDisplay(PROFILES.mini4pro, 'A')).toEqual({ code: 'A', name: 'ATTI' });
    expect(() => modeDisplay(PROFILES.m4t, 'C')).toThrow(/Nieznany tryb/);
    const hud = files['src/sim/hud.js'];
    for (const old of ['Cine', 'Normal', 'Sport']) expect(hud).not.toContain(old);
    // informacja o braku danych (wartość S) – bez zmian
    expect(fallbackText('T', ['horizontal', 'ascent', 'descent'])).toBe('Brak danych trybu T (pozioma, wznoszenie, opadanie) – użyto wartości S (max)');
    expect(fallbackText('N', [])).toBe('');
  });

  it('ekran lotu (P12): skróty WS, SPD, D, VS, ALT, AMSL z polskimi opisami; WS, AMSL, GNSS, sygnał i bateria „—”', () => {
    const html = files['index.html'];
    for (const t of ['WS —<small>wiatr</small>', '<em>SPD</em>', 'prędkość pozioma, m/s', '<div>D <span', 'od punktu startu, m',
      ' VS<small>prędkość pionowa, m/s</small>', '<em>ALT</em><small>nad punktem startu, m</small>',
      '— AMSL<small>nad poziomem morza, m</small>', '—<small>GNSS</small>', '—<small>sygnał</small>', '— %<small>bateria</small>']) {
      expect(html, t).toContain(t);
    }
    for (const old of ['DIST', 'H.SPD', 'V.SPD']) expect(html + read('src/sim/hud.js')).not.toContain(old);
  });

  it('obejście z etapu 2 usunięte: kategoria tylko z wyboru użytkownika', () => {
    const app = read('src/sim/app.js');
    expect(app).not.toContain('categoryFor');
    expect(app).not.toMatch(/allowedCategories\.includes\('otwarta'\)/);
    expect(app).toContain('flightCategory: category');
    expect(app).toMatch(/let category = FLIGHT_CATEGORIES\.includes\(settings\.category\) \? settings\.category : 'otwarta'/);
  });

  it('pozycja F także w locie (decyzja 23.11.2026): bez „tylko na ziemi” w podpowiedziach i interfejsie, bez blokady przycisków i komunikatu', () => {
    const app = read('src/sim/app.js');
    const hints = app.slice(app.indexOf('const HINTS'), app.indexOf('function renderInput'));
    expect(hints).not.toContain('tylko na ziemi');
    expect(read('index.html')).not.toContain('Pozycję F zmienia się tylko na ziemi');
    expect(app).not.toMatch(/\$\('fpos'\)\.children\) b\.disabled/);
    expect(app).not.toMatch(/pilotMsg|MSG_F_POSITION_REJECTED/);
    expect(read('src/sim/session.js')).not.toContain('MSG_F_POSITION_REJECTED');
    expect(read('src/sim/hud.js')).not.toContain('data-k="msg"');
  });

  it('klawisz T przełącza pozycję F; zmiana kategorii/profilu tylko na ziemi (blokada list)', () => {
    const app = read('src/sim/app.js');
    expect(app).toContain('KeyT: toggleFPosition');
    expect(app).toContain("$('category').disabled = locked");
    expect(app).toContain("$('profile').disabled = locked");
    expect(app).toMatch(/!session\.canChangeExercise\(\)/);
  });
});

describe('teksty interfejsu pada i kreatora (P4 etap 2)', () => {
  const pages = {
    'input-test.html': stripHtml(read('input-test.html')),
    'src/main.js': stripJs(read('src/main.js')),
    'src/input/padUi.js': stripJs(read('src/input/padUi.js')),
    'src/input/wizardPanel.js': stripJs(read('src/input/wizardPanel.js')),
    'src/input/mappingWizard.js': stripJs(read('src/input/mappingWizard.js')),
    'src/input/mapping.js': stripJs(read('src/input/mapping.js')),
    'src/input/gamepad.js': stripJs(read('src/input/gamepad.js')),
  };

  it('brak nazw producenta w stronie testu wejścia, kreatorze i tekstach pada (kod i teksty bez komentarzy)', () => {
    for (const [f, code] of Object.entries(pages)) {
      const text = f.endsWith('.html') ? code : literals(code).join('\n');
      // strona testu wejścia (main.js) opisuje pilot USB protokołem – nazwy producenta tam nie ma w tekstach widocznych
      expect(text, f).not.toMatch(forbidden);
    }
  });

  it('wejście na obu stronach: „Pad (Gamepad API)” i miejsce na okno kreatora', () => {
    expect(files['index.html']).toContain('id="pad-controls"');
    expect(pages['input-test.html']).toContain('id="pad-controls"');
    expect(pages['input-test.html']).toContain('Pad (Gamepad API)');
    expect(pages['input-test.html']).not.toMatch(/>Gamepad</);
  });

  it('okno kreatora: przyciski po polsku – uruchomienie, pominięcie, anulowanie, zapis i usunięcie mapowania, strefa martwa', () => {
    const w = pages['src/input/wizardPanel.js'];
    for (const t of ['Usuń mapowanie', 'Pomiń krok', 'Anuluj', 'Zapisz mapowanie', 'Zamknij', 'Strefa martwa [%] (ILUSTRACYJNE)']) expect(w, t).toContain(t);
    const u = pages['src/input/padUi.js'];
    for (const t of ['Uruchom kreator mapowania', 'Zmień mapowanie (kreator)', 'pad połączony', 'Pad odłączony – kreator anulowany.']) {
      expect(u + pages['src/input/gamepad.js'], t).toContain(t);
    }
  });

  it('kreator: nazwy celów po polsku, termin obcy w nawiasie; wykryty element numerem', () => {
    const w = pages['src/input/mappingWizard.js'];
    for (const t of ['gaz (throttle)', 'obrót (yaw)', 'pochylenie (pitch)', 'przechylenie (roll)', 'powiększenie (zoom)', 'następna kamera']) expect(w, t).toContain(t);
    expect(w).toContain('przycisk ${c.index}');
    expect(w).toContain('oś ${c.index}');
  });

  it('app.js: przyciski pada uruchamiają te same akcje co klawisze (createSimActions), z wykrywaniem zbocza', () => {
    const app = read('src/sim/app.js');
    expect(app).toContain('createSimActions({');
    expect(app).toMatch(/runActions\(padActions\.update\(/);
    // kreator w toku albo gotowy do zapisu – pad wstrzymany (decyzja z 24.11.2026)
    expect(app).toContain("sourceName === 'gamepad' && padPanel.blocksPad ? zeroState()");
    expect(app).toContain("if (sourceName === 'gamepad' && !padPanel.blocksPad)");
    expect(app).toContain('KeyT: toggleFPosition');
    expect(app).toContain('Digit1: switchAt(0)');
    // zoom (P4 etap 3): pad + klawisze Z / X + przyciski ekranowe, przy każdym źródle; większa co do modułu
    expect(app).not.toContain('{ ...device, zoom: 0 }');
    expect(app).toContain('session.advance(dt, combineInputs(device, { zoom: auxZoom }));');
    expect(app).toContain('sources.keyboard.getState().zoom');
  });

  it('strona testu wejścia pokazuje stan z mapowania (padStatus, padHint) bez identyfikatora urządzenia', () => {
    const m = pages['src/main.js'];
    expect(m).toContain('padStatus(gamepad');
    expect(m).toContain('padHint(gamepad.mapping');
    expect(m).not.toMatch(/gamepad\.name/);
  });
});

describe('powiększenie (zoom) w interfejsie (P4 etap 3)', () => {
  it('przyciski ekranowe „+” / „−” na przytrzymanie, bez „1×”; klawisze Z / X w nagłówku i podpowiedzi', () => {
    const html = files['index.html'];
    expect(html).toContain('Powiększenie (zoom)');
    expect(html).toContain('data-zoom="1"');
    expect(html).toContain('data-zoom="-1"');
    expect(html).toContain('(Z / X)');
    expect(html).not.toMatch(/>\s*1×\s*</);
    const app = read('src/sim/app.js');
    expect(app).toContain("'pointerdown'");
    expect(app).toMatch(/pointerup.*pointercancel/);
    expect(app).toContain('Z/X – powiększenie');
  });

  it('FOV z powiększenia tylko dla kamery „Gimbal (z drona)”; HUD dostaje krotność i obiektyw', () => {
    const app = read('src/sim/app.js');
    expect(app).toContain('rig.setFov(optics.fovDiagDeg)');
    for (const t of ['screen.zoomFactor = zoom.factor', 'screen.zoomEnabled = zoom.enabled', 'screen.lensId = optics.lensId']) expect(app, t).toContain(t);
    const cams = read('src/sim/cameras.js');
    expect(cams).toMatch(/_applyFov\(\) \{\s*this\.fpv\.fov =/);
  });
});
