import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { PROFILES, modeDisplay } from '../src/profiles.js';

const read = (f) => readFileSync(f, 'utf8');
// Komentarze i identyfikatory są dozwolone (nazwy producenta tylko jako opis źródła) – sprawdzamy kod bez komentarzy.
const stripJs = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const stripHtml = (s) => s.replace(/<!--[\s\S]*?-->/g, '');
// To samo wyrażenie co w teście makiety P2 (test/makieta.test.js).
const forbidden = /DJI|Matrice|Mavic|Mini ?4 ?Pro|Pilot ?2|RC ?Plus|RC-N1|Enterprise|APAS|Advanced Pilot/i;

/** Literały tekstowe w kodzie JS (teksty widoczne w interfejsie). */
const literals = (code) => [...code.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].map((m) => m[1] ?? m[2] ?? m[3]);

const files = { 'index.html': stripHtml(read('index.html')), 'src/sim/app.js': stripJs(read('src/sim/app.js')), 'src/sim/hud.js': stripJs(read('src/sim/hud.js')) };

describe('teksty interfejsu symulatora (P3 etap 3)', () => {
  it('brak nazw producenta w index.html, app.js i hud.js (kod i teksty bez komentarzy)', () => {
    for (const [f, code] of Object.entries(files)) {
      // identyfikatory: nazwa profilu „mini4pro” to identyfikator, nie tekst interfejsu
      const text = f === 'index.html' ? code : literals(code).filter((l) => l !== 'mini4pro').join('\n');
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

  it('identyfikator pada niewyświetlany: „pad połączony”', () => {
    const app = files['src/sim/app.js'];
    expect(app).toContain('pad połączony');
    expect(app).not.toMatch(/g\.name|\.pad\?*\.id|\.name\b[^\n]*text|text[^\n]*\.name\b/);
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
    expect(read('src/sim/hud.js')).toContain('Brak danych trybu ${t.mode} (${t.fallback.join(\', \')}) – użyto wartości S (max)');
  });

  it('pozostałe etykiety HUD bez zmian (P12): ALT, DIST, H.SPD, V.SPD', () => {
    const hud = read('src/sim/hud.js');
    for (const l of ['ALT', 'DIST', 'H.SPD', 'V.SPD']) expect(hud).toContain(`<span>${l}</span>`);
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
