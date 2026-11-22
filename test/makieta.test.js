import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import * as data from '../src/makieta/data.js';

const root = resolve(import.meta.dirname, '..');
const read = (p) => readFileSync(resolve(root, p), 'utf8');
const komunikaty = read('docs/wiedza/komunikaty.md');
const mockupFiles = ['makieta-p2.html', ...readdirSync(resolve(root, 'src/makieta')).map((f) => `src/makieta/${f}`)];
const mainJs = read('src/makieta/main.js');

// Wszystkie ciągi znaków z modułu danych (teksty interfejsu).
function strings(v, out = []) {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => strings(x, out));
  return out;
}
const { STAN_NA: _s, MOCKUP_BADGE: _b, profileAvailability: _p, ...plain } = data;
const uiTexts = strings(plain);

describe('makieta P2', () => {
  it('1. napis GUGiK w dokładnym brzmieniu; obszar testowy bez danych GUGiK; napis na ekranach 2 i 3', () => {
    expect(data.GUGIK_NOTICE).toBe(
      'Źródło danych: GUGiK, geoportal.gov.pl – ortofotomapa RRRR, NMT RRRR, NMPT RRRR, pobrano DD.MM.RRRR');
    expect(data.TEST_AREA_NOTICE).toBe('Obszar testowy – bez danych GUGiK');
    const zones = mainJs.slice(mainJs.indexOf('function screenZones'), mainJs.indexOf('// ---------- nakładka'));
    const flight = mainJs.slice(mainJs.indexOf('function screenFlight'), mainJs.indexOf('// ---------- 4'));
    expect(zones).toContain('sourceNotice()');
    expect(flight).toContain('sourceNotice()');
  });

  it('2. brak nazw producenta w plikach makiety (makieta-p2.html, src/makieta/); etykieta kontrolera bez nazwy', () => {
    const forbidden = /DJI|Matrice|Mavic|Mini ?4 ?Pro|Pilot ?2|RC ?Plus|RC-N1|Enterprise|APAS|Advanced Pilot/i;
    for (const f of mockupFiles) expect(read(f), f).not.toMatch(forbidden);
    expect(data.CONTROLLERS.map((c) => c.label)).toContain('kontroler USB (port szeregowy)');
  });

  it('3. komunikaty z katalogu komunikaty.md', () => {
    for (const m of data.MESSAGES) expect(komunikaty, m.pl).toContain(m.pl);
    for (const m of data.MESSAGES.filter((x) => !x.todo && x.status === data.MSG_STATUS_DRAFT)) {
      expect(komunikaty).toContain('tłumaczenie robocze');
      expect(m.status).toBe('tłumaczenie robocze');
    }
  });

  it('4. napis o strefach: dane szkoleniowe, nie do planowania lotów', () => {
    expect(data.ZONES_DISCLAIMER.toLowerCase()).toBe('dane szkoleniowe, nie do planowania lotów');
    const zones = mainJs.slice(mainJs.indexOf('function screenZones'), mainJs.indexOf('// ---------- nakładka'));
    expect(zones).toContain('ZONES_DISCLAIMER');
  });

  it('5. macierz dostępności profili (decyzja 22.11.2026)', () => {
    const a = data.profileAvailability;
    expect(a('mini4', 'open').available).toBe(true);
    expect(a('mini4', 'special')).toMatchObject({ available: false, reason: 'tylko kategoria otwarta' });
    expect(a('4t', 'open').available).toBe(true);
    expect(a('4t', 'special').available).toBe(true);
    expect(a('4t-c5', 'open').available).toBe(false);
    expect(a('4t-c5', 'open').reason).not.toBe('');
    expect(a('4t-c5', 'special').available).toBe(true);
    expect(a('c6', 'open').available).toBe(false);
    expect(a('c6', 'special').available).toBe(false);
    expect(data.CATEGORY_LATER.label).toBe('STS-02');
    expect(data.PROFILE_BASIS_NOTE).toContain('do potwierdzenia w EUR-Lex');
  });

  it('6. pola bez źródła oznaczone ILUSTRACYJNE; każde ustawienie ma źródło', () => {
    for (const s of data.SETTINGS) {
      expect(s.source, s.id).toBeTruthy();
      if (s.def.includes('do uzupełnienia') || s.source.startsWith('brak')) {
        expect(s.ilustracyjne, s.id).toBe(true);
      }
    }
    expect(data.SETTINGS.find((s) => s.id === 'f-position').def).toBe('A (ATTI)');
    expect(data.SETTINGS.find((s) => s.id === 'signal-lost').def).toBe('RTH');
    expect(data.SETTINGS.find((s) => s.id === 'rth-type').def).toBe('Zadany (Preset)');
    expect(data.SETTINGS_REF).toContain('Do sprawdzenia w aplikacji na zestawie 4T');
  });

  it('7. typografia: bez prostych cudzysłowów, bez dywizu zamiast półpauzy, daty DD.MM.RRRR', () => {
    for (const t of uiTexts) {
      expect(t, t).not.toMatch(/["']/);
      expect(t, t).not.toMatch(/ - /);
      expect(t, t).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    }
    const html = read('makieta-p2.html').replace(/<[^>]*>/g, '');
    expect(html).not.toMatch(/"/);
  });

  it('nakładka szkoleniowa domyślnie wyłączona; wariant otwarty z limitem 120 m, szczególny „do uzupełnienia”', () => {
    expect(data.OVERLAY.defaultEnabled).toBe(false);
    expect(mainJs).toContain('overlayEnabled: OVERLAY.defaultEnabled');
    expect(data.OVERLAY.variants.open.rows[0].limit).toContain('120 m');
    for (const r of data.OVERLAY.variants.special.rows) expect(r.value).toBe('do uzupełnienia');
  });

  it('każdy element atrapy wskazuje krok P albo „brak w planie”; odległość od terenu nie jest w telemetrii pilota', () => {
    const items = [...data.FLIGHT_BAR, ...data.TELEMETRY, ...data.TELEMETRY_OTHER, data.COMPASS, ...data.CONTROLLER_BUTTONS, ...data.SETTINGS, ...data.MESSAGES, ...data.INSTRUCTOR_BLOCKS];
    for (const i of items) expect(i.logika === null || /^P\d+$/.test(i.logika), JSON.stringify(i)).toBe(true);
    expect(data.MOCKUP_BADGE('P3')).toBe('atrapa – logika w P3');
    expect(data.MOCKUP_BADGE(null)).toBe('atrapa – brak w planie');
    for (const t of data.TELEMETRY) expect(t.label.toLowerCase()).not.toContain('teren');
  });

  it('etykiety telemetrii: polski opis i skrót w nawiasie (decyzja 22.11.2026)', () => {
    for (const t of data.TELEMETRY) {
      expect(t.label, t.id).toMatch(/^[A-ZĄĆĘŁŃÓŚŹŻ][^()]*\([A-Z]{1,4}\)$/);
      expect(t.label.endsWith(`(${t.abbr})`), t.id).toBe(true);
    }
    const byId = Object.fromEntries(data.TELEMETRY.map((t) => [t.id, t.label]));
    expect(byId.vs).toBe('Prędkość pionowa (VS)');
    expect(byId.spd).toBe('Prędkość pozioma (SPD)');
    expect(byId.ws).toBe('Prędkość wiatru (WS)');
    expect(byId.amsl).toBe('Wysokość nad poziomem morza (AMSL)');
    expect(byId.alt).toBe('Wysokość względem startu (ALT)');
    expect(byId.d).toBe('Odległość od punktu startu (D)');
    expect(data.TELEMETRY.find((t) => t.id === 'amsl').hint).toContain('w aplikacji: ASL');
    expect(Object.keys(byId)).not.toContain('h');
  });

  it('skrót AGL tylko w nakładce szkoleniowej, nie na ekranie pilota', () => {
    const pilot = strings([data.FLIGHT_BAR, data.TELEMETRY, data.TELEMETRY_OTHER, data.TELEMETRY_NOTE, data.COMPASS,
      data.CONTROLLER_BUTTONS, data.SETTINGS, data.MESSAGES]);
    for (const t of pilot) expect(t, t).not.toMatch(/\bAGL\b/);
    expect(strings(data.OVERLAY.variants.open).join(' ')).toMatch(/\bAGL\b/);
    expect(strings(data.OVERLAY.variants.special).join(' ')).not.toMatch(/\bAGL\b/);
    const flight = mainJs.slice(mainJs.indexOf('function screenFlight'), mainJs.indexOf('// ---------- 4'));
    expect(flight).not.toMatch(/\bAGL\b/);
  });

  it('kompas: kurs trzycyfrowy, strony świata, punkt startu „H”, kontroler; środek bez napisów; ikona drona', () => {
    const c = data.COMPASS;
    expect(String(c.heading).padStart(3, '0')).toMatch(/^\d{3}$/);
    expect(c.cardinals).toEqual(['N', 'E', 'S', 'W']);
    expect(c.home.symbol).toBe('H');
    expect(c.pilot.label).toBe('kontroler');
    expect(c.note).toContain('ILUSTRACYJNE');
    const flight = mainJs.slice(mainJs.indexOf('function screenFlight'), mainJs.indexOf('// ---------- 4'));
    expect(flight).toContain('compass()');
    const fn = mainJs.slice(mainJs.indexOf('function droneIcon'), mainJs.indexOf('function tiles'));
    // ikona: cztery kółka (śmigła), grot strzałki, obrót wg kursu
    expect((fn.match(/class="c-prop/g) || []).length).toBe(4);
    expect(fn).toContain('c-arrow');
    // ikona stała (bez obrotu); obraca się pierścień – punkty liczone z odjęciem kursu
    expect(fn).not.toMatch(/rotate\(/);
    const comp = mainJs.slice(mainJs.indexOf('function compass'), mainJs.indexOf('function telemetryNotes'));
    expect(comp).toMatch(/deg - c\.heading/);
    expect(comp).toMatch(/pt\(c\.home\.bearing/);
    expect(comp).toMatch(/pt\(c\.pilot\.bearing/);
    // środek: między ikoną drona a końcem svg nie ma tekstu
    const svgPart = fn.slice(fn.indexOf('<svg'), fn.indexOf('</svg>'));
    expect(svgPart.split('c-drone-icon')[0]).not.toMatch(/class="c-(mode|na)"/);
    expect(fn).not.toMatch(/c-mode|c-na/);
  });

  it('brak elementów przeszkód w makiecie (stany NA / OFF / TOF, ramki, pasek, nazwa trybu) – wracają w P11', () => {
    expect(data.OBSTACLE_INDICATOR).toBeUndefined();
    for (const k of ['obstacles', 'modeLabel', 'noData']) expect(data.COMPASS[k], k).toBeUndefined();
    const shown = strings([data.COMPASS, data.TELEMETRY, data.TELEMETRY_OTHER, data.TELEMETRY_NOTE, data.FLIGHT_BAR, data.CONTROLLER_BUTTONS]);
    for (const t of shown) {
      expect(t, t).not.toMatch(/\b(NA|OFF|TOF)\b/);
      expect(t, t).not.toMatch(/przeszk/i);
    }
    const flight = mainJs.slice(mainJs.indexOf('function screenFlight'), mainJs.indexOf('// ---------- 4'));
    expect(flight).not.toMatch(/obstacle|przeszk/i);
  });

  it('kafelki: półprzezroczyste (krycie 80%) i wyśrodkowane; kompas mniejszy niż 200 px', () => {
    const css = read('src/makieta/makieta.css');
    const tile = css.slice(css.lastIndexOf('.tile {'));
    expect(tile).toMatch(/rgba\([^)]*,\s*0\.8\)/);
    expect(tile).toMatch(/align-items:\s*center/);
    expect(tile).toMatch(/text-align:\s*center/);
    expect(css).toContain('--compass-size: 150px');
    expect(css).toMatch(/\.compass svg \{ width: var\(--compass-size\)/);
    expect(mainJs).toMatch(/class: 'band'[\s\S]*trow[\s\S]*compass\(\)[\s\S]*trow/);
  });

  it('kurs 265°: u góry pierścienia W, N po prawej, E na dole, S po lewej (jak na zrzucie)', () => {
    const c = data.COMPASS;
    expect(c.heading).toBe(265);
    // ta sama geometria co w main.js: kąt na ekranie = (kierunek − kurs), 0° = góra, zgodnie z ruchem wskazówek
    const screenDeg = (d) => (((d - c.heading) % 360) + 360) % 360;
    expect(screenDeg(270)).toBe(5); // W – prawie u góry
    expect(screenDeg(0)).toBe(95); // N – po prawej
    expect(screenDeg(90)).toBe(185); // E – na dole
    expect(screenDeg(180)).toBe(275); // S – po lewej
  });

  it('pas telemetrii: po 3 kafelki na stronę, bez kafelka baterii (bateria tylko w pasku stanu)', () => {
    const all = [...data.TELEMETRY, ...data.TELEMETRY_OTHER];
    expect(all.filter((t) => t.side === 'left').map((t) => t.id)).toEqual(['ws', 'spd', 'd']);
    expect(all.filter((t) => t.side === 'right').map((t) => t.id)).toEqual(['vs', 'alt', 'amsl']);
    expect(all.some((t) => /bateri/i.test(t.label))).toBe(false);
    expect(data.FLIGHT_BAR.some((b) => b.id === 'battery')).toBe(true);
  });

  it('„NA” sprawdzane jako samodzielny skrót (całe słowo, wielkie litery), nie fragmenty słów typu „NAD”, „NAPIS”', () => {
    const re = /\b(NA|OFF|TOF)\b/;
    expect(re.test('NA')).toBe(true);
    expect(re.test('stan NA w kierunku')).toBe(true);
    for (const w of ['NAD terenem', 'NAPIS', 'na sprzęcie', 'nad poziomem morza']) expect(re.test(w), w).toBe(false);
  });

  it('pas telemetrii w jednym wierszu: WS, SPD, D | kompas | VS, ALT, AMSL', () => {
    const band = mainJs.slice(mainJs.indexOf("class: 'band'"), mainJs.indexOf('telemetryNotes(),', mainJs.indexOf("class: 'band'")));
    const order = [band.indexOf("tiles('left')"), band.indexOf('compass()'), band.indexOf("tiles('right')")];
    expect(order.every((i) => i >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(data.TELEMETRY.filter((t) => t.side === 'left').map((t) => t.abbr)).toEqual(['WS', 'SPD', 'D']);
    expect(data.TELEMETRY.filter((t) => t.side === 'right').map((t) => t.abbr)).toEqual(['VS', 'ALT', 'AMSL']);
    const css = read('src/makieta/makieta.css');
    expect(css).toMatch(/\.band \{[^}]*display: flex/);
    expect(css).toMatch(/\.trow \{[^}]*display: flex/);
    // wysokość kafelka = 2/3 wysokości kompasu
    expect(css).toMatch(/\.tile \{[^}]*height: calc\(var\(--compass-size\) \* 2 \/ 3\)/);
  });

  it('kafelek: polski opis, wartość, skrót w nawiasie; podpowiedź z pełną etykietą i znacznikiem atrapy (nie w kafelku)', () => {
    for (const t of data.TELEMETRY) {
      expect(data.tileLabel(t), t.id).toMatch(/^[A-ZĄĆĘŁŃÓŚŹŻ][^()]+$/);
      expect(data.tileLabel(t)).not.toContain('(');
      expect(t.value, t.id).toBeTruthy();
      expect(`${data.tileLabel(t)} (${t.abbr})`).toBe(t.label);
      const title = data.tileTitle(t);
      expect(title).toContain(t.label);
      expect(title).toContain(data.MOCKUP_BADGE(t.logika));
      expect(title).toMatch(/atrapa – logika w P\d+/);
    }
    expect(data.tileTitle(data.TELEMETRY.find((t) => t.id === 'ws'))).toMatch(/^Prędkość wiatru \(WS\) · atrapa – logika w P6/);
    expect(data.tileTitle(data.TELEMETRY.find((t) => t.id === 'd'))).toContain('do potwierdzenia');
    const fn = mainJs.slice(mainJs.indexOf('function tiles'), mainJs.indexOf('// ---------- 3 – lot'));
    expect(fn).toContain('tileTitle(t)');
    expect(fn).toContain("class: 'ta'");
    expect(fn).not.toContain('badge(');
  });

  it('widok kamery 16:9 na ekranie 3; szerokość: bez ograniczenia na ekranach 2 i 3, ok. 1200 px na ekranie 5, ok. 1600 px na ekranach 1 i 4', () => {
    const css = read('src/makieta/makieta.css');
    const camera = css.slice(css.indexOf('.camera {'), css.indexOf('}', css.indexOf('.camera {')));
    expect(camera).toMatch(/aspect-ratio:\s*16\s*\/\s*9/);
    expect(camera).toMatch(/width:\s*min\(100%/);
    expect(css).not.toMatch(/min-height:\s*480px/);
    expect(camera).not.toMatch(/(?<![-a-z])height:\s*\d+px/);
    expect(css).toMatch(/#app \{[^}]*max-width:\s*1600px/);
    expect(css).not.toMatch(/max-width:\s*1100px/);
    // ekrany 2 i 3 – bez ograniczenia
    expect(css).toMatch(/#app\.screen-flight \{[^}]*max-width:\s*none/);
    expect(css).toMatch(/#app\.screen-zones \{[^}]*max-width:\s*none/);
    // ekran 5: jedna kolumna do ok. 1200 px (treść), nie ograniczona jak ekrany 1 i 4
    expect(css).toMatch(/#app\.screen-instructor \{[^}]*max-width:\s*calc\(1200px \+ 2 \* var\(--margin\)\)/);
    // ekrany 1 (exercise) i 4 (debrief) nie mają własnych reguł – dziedziczą 1600 px
    expect(css).not.toMatch(/#app\.screen-(exercise|debrief)/);
    // bloki tekstu ograniczone, a nie cały ekran
    expect(css).toMatch(/\.prose \{[^}]*max-width:\s*\d+px/);
    expect(mainJs).toContain('root.className = `screen-${state.screen}`');
    // przyciski kontrolera – osobna kolumna obok kamery
    expect(css).toMatch(/\.flight \{[^}]*grid-template-columns:\s*minmax\(0, 1fr\) 220px/);
  });

  it('bez funkcji fotograficznych: brak przycisków „Migawka” i „Nagrywanie”, brak etykiet ekspozycji; zoom i gimbal bez zmian', () => {
    const labels = data.CONTROLLER_BUTTONS.map((b) => b.label);
    for (const l of labels) expect(l, l).not.toMatch(/migawk|nagryw/i);
    expect(labels).toContain('Zoom (oś wejścia)');
    const ui = [...uiTexts, ...strings(read('makieta-p2.html'))].join('\n');
    expect(ui).not.toMatch(/\bISO\b|\bEV\b|przesłon|migawk|nagryw|ekspozy|naświetl|\bAE\b|ostrość/i);
    expect(mainJs).not.toMatch(/przesłon|migawk|nagryw|ekspozy|naświetl/i);
    expect(mainJs).not.toMatch(/'(ISO|EV|AE)'|\b(ISO|EV)\b\s*[:=]/);
  });

  it('zapis lotu u instruktora (ekran 5) i odtworzenie lotu z dziennika w omówieniu (ekran 4); nie na ekranie pilota', () => {
    const rec = data.INSTRUCTOR_BLOCKS.find((b) => b.label === 'Zapis lotu – automatyczny');
    expect(rec).toBeTruthy();
    expect(rec.actions.map((a) => a.label)).toEqual(['Pobierz dziennik', 'Odtwórz']);
    // „Odtwórz” – logika w P14 (razem z omówieniem), nie „brak w planie”
    expect(rec.actions.find((a) => a.label === 'Odtwórz').logika).toBe('P14');
    expect(rec.actions.find((a) => a.label === 'Pobierz dziennik').logika).toBe('P13');
    expect(rec.note).toContain('domyślnie zapis przy każdym locie');
    for (const k of ['inputs', 'settings', 'commands', 'events', 'samples']) expect(rec.note).toContain(k);
    expect(data.DEBRIEF_BLOCKS).toContain('Odtworzenie lotu z dziennika');
    const flight = mainJs.slice(mainJs.indexOf('function screenFlight'), mainJs.indexOf('// ---------- 4'));
    expect(flight).not.toMatch(/Zapis lotu|dziennik|Odtwórz/i);
    expect(strings([data.CONTROLLER_BUTTONS, data.FLIGHT_BAR, data.TELEMETRY]).join(' ')).not.toMatch(/Zapis lotu|dziennik/i);
  });

  it('widok kamery nie wyższy niż okno minus nagłówek (dvh) przy zachowanym 16:9', () => {
    const css = read('src/makieta/makieta.css');
    const camera = css.slice(css.indexOf('.camera {'), css.indexOf('}', css.indexOf('.camera {')));
    expect(camera).toMatch(/max-height:\s*calc\(100dvh - var\(--above\)\)/);
    expect(camera).toMatch(/aspect-ratio:\s*16\s*\/\s*9/);
    // szerokość też ograniczona wysokością okna, żeby 16:9 nie było zaburzone przez max-height
    expect(camera).toMatch(/width:\s*min\(100%, calc\(\(100dvh - var\(--above\)\) \* 16 \/ 9\)\)/);
    expect(camera).toMatch(/margin-inline:\s*auto/);
  });

  it('marginesy: --margin (32–120 px) na ekranach 1, 2, 4, 5; ekran lotu (3) z osobną --margin-lot (16–24 px)', () => {
    const css = read('src/makieta/makieta.css');
    expect(css.match(/--margin:/g)).toHaveLength(1);
    expect(css).toMatch(/--margin:\s*clamp\(32px,\s*4vw,\s*120px\)/);
    expect(css.match(/--margin-lot:/g)).toHaveLength(1);
    expect(css).toMatch(/--margin-lot:\s*clamp\(16px,\s*1\.5vw,\s*24px\)/);
    // #app (wspólny kontener) – --margin; tylko ekran lotu nadpisuje padding (--margin-lot)
    expect(css).toMatch(/#app \{[^}]*padding:\s*var\(--margin\)/);
    expect(css).toMatch(/#app\.screen-flight \{[^}]*padding:\s*var\(--margin-lot\)/);
    for (const sc of ['exercise', 'zones', 'debrief', 'instructor']) expect(css).not.toMatch(new RegExp(`#app\\.screen-${sc}[^{]*\\{[^}]*padding`));
    expect(css).not.toMatch(/#app\.screen-flight \{[^}]*padding:\s*var\(--margin\)/);
    // ograniczenie wysokości kamery liczone z marginesu ekranu 3; mapa ekranu 2 – z --margin
    expect(css).toMatch(/\.camera \{[^}]*--above:\s*calc\(2 \* var\(--margin-lot\)/);
    expect(css).not.toMatch(/--above:\s*calc\(2 \* var\(--margin\)/);
    expect(css).toMatch(/\.map svg \{[^}]*var\(--margin\)/);
    expect(mainJs).toContain('root.className = `screen-${state.screen}`');
    // czcionki bez skalowania typografii
    expect(css).not.toMatch(/font-size:\s*[^;]*(vw|vh|clamp)/);
  });

  it('panel instruktora: jedna kolumna; kolejność: nakładka szkoleniowa, zapis lotu, pozostałe pozycje', () => {
    const fn = mainJs.slice(mainJs.indexOf('function screenInstructor'), mainJs.indexOf('const SCREENS'));
    expect(fn).toContain("class: 'single'");
    expect(fn).not.toContain('two-col');
    const iOverlay = fn.indexOf('overlayHeading');
    const iBlocks = fn.indexOf('INSTRUCTOR_BLOCKS.map');
    expect(iOverlay).toBeGreaterThan(-1);
    expect(iBlocks).toBeGreaterThan(iOverlay);
    expect(fn.indexOf("overlayBlock('open'")).toBeLessThan(iBlocks);
    expect(fn.indexOf("overlayBlock('special'")).toBeLessThan(iBlocks);
    // pozycje mają własne etykiety – bez dodatkowego nagłówka „Zapis lotu i pozostałe pozycje”
    expect(data.UI.instructor.blocksHeading).toBeUndefined();
    expect(fn).not.toContain('blocksHeading');
    expect(strings(plain).join('|')).not.toContain('Zapis lotu i pozostałe pozycje');
    expect(data.INSTRUCTOR_BLOCKS[0].label).toBe('Zapis lotu – automatyczny');
    expect(data.INSTRUCTOR_BLOCKS.slice(1).map((b) => b.label)).toEqual([
      'Kategoria i profil ćwiczenia', 'Stan drona, czujniki, bateria', 'Komunikaty', 'Dziennik',
      'Katalog sytuacji', 'Polecenia pojedyncze', 'Odległość od najbliższego punktu terenu',
    ]);
    const css = read('src/makieta/makieta.css');
    expect(css).toMatch(/\.single \{[^}]*max-width:\s*1200px[^}]*margin-inline:\s*auto/);
  });
});
