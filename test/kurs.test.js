// Paczka kursowa: zawartość prawdziwego buildu (katalog tymczasowy), ukryte obszary, konto w panelu, teksty.
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build } from 'vite';
import { AREAS } from '../src/areas/loader.js';
import { HIDDEN_AREAS, areaOptions, defaultAreaId, hiddenAreaIds, resolveInitialArea, selectArea } from '../src/sim/areaSelect.js';
import { slownikWynikow } from '../src/sim/slownikWynikow.js';
import { CWICZENIA } from '../src/training/cwiczenia.js';
import { KURS, CourseAccount, MSG_LOGOUT_FAILED, MSG_RESULTS_LEFT, TITLE_LOGOUT_LOCKED, TITLE_INSTRUCTOR_LOCKED, TITLE_STATION_LOCKED } from '../src/sim/kurs.js';
import { wczytajPaczke } from '../server/serwer.js';

const root = resolve(import.meta.dirname, '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

describe('zawartość paczki', () => {
  const out = mkdtempSync(join(tmpdir(), 'dron-sym-kurs-'));
  let pliki;
  beforeAll(async () => {
    await build({ root, configFile: join(root, 'vite.kurs.config.js'), mode: 'production', logLevel: 'silent', build: { outDir: out } });
    pliki = readdirSync(out, { recursive: true, withFileTypes: true }).filter((w) => w.isFile()).map((w) => join(w.parentPath, w.name).slice(out.length + 1)).sort();
  }, 60_000);
  afterAll(() => rmSync(out, { recursive: true, force: true }));

  it('tylko symulator, sprawdzanie stanowiska, logowanie i instruktor – bez danych Przybysławic, makiety i strony testu wejścia', () => {
    // pliki wejściowe stron po nazwie; wspólne części (three.js i moduły obu stron) – tylko skrypty, podział wybiera Vite
    const zasoby = pliki.filter((p) => p.startsWith('assets/')).map((p) => p.replace(/-[\w-]{8}\./, '.'));
    for (const p of ['sim.css', 'sim.js', 'stanowisko.css', 'stanowisko.js']) expect(zasoby, p).toContain(`assets/${p}`);
    expect(zasoby.filter((p) => !p.endsWith('.js')).sort()).toEqual(['assets/sim.css', 'assets/stanowisko.css']);
    expect(pliki.filter((p) => !p.startsWith('assets/'))).toEqual([
      'index.html', 'instruktor.html', 'instruktor/panel.css', 'instruktor/slownik.json', 'instruktor/strona.js', 'instruktor/wynik-tabela.js', 'logowanie.html', 'stanowisko.html', 'strony/logowanie.js', 'strony/strony.css',
    ]);
    for (const p of pliki) expect(readFileSync(join(out, p), 'utf8'), p).not.toMatch(/input-test|makieta/);
    expect(() => wczytajPaczke(out)).not.toThrow();
  });
  it('zgodna z CSP: bez skryptów i stylów w treści HTML oraz zasobów z innych serwerów', () => {
    for (const p of pliki.filter((x) => x.endsWith('.html'))) {
      // odnośnik <a> niczego nie wczytuje – jedyny zewnętrzny to program ze sterownikiem na stronie stanowiska
      const pelny = readFileSync(join(out, p), 'utf8');
      const zewnetrzne = pelny.match(/<a [^>]*href="(https?:)?\/\/[^>]*>/g) ?? [];
      expect(zewnetrzne.length, p).toBe(p === 'stanowisko.html' ? 1 : 0);
      for (const a of zewnetrzne) expect(a).toMatch(/href="https:\/\/www\.dji\.com\/[^"]+" target="_blank" rel="noopener noreferrer"/);
      const html = pelny.replace(/<a [^>]*>/g, '');
      expect(html, p).not.toMatch(/<style|\sstyle=|\son\w+=|(src|href)="(https?:)?\/\//);
      for (const s of html.match(/<script[^>]*>[^]*?<\/script>/g)) expect(s).toMatch(/src="\/[^"]+"[^>]*><\/script>$/);
    }
  });
  it('grupa „Konto” na panelu dolnym tylko w paczce kursowej, w jednym miejscu', () => {
    const html = readFileSync(join(out, 'index.html'), 'utf8');
    const grupa = html.slice(html.indexOf('id="dock-account"'), html.indexOf('id="dock-view"'));
    expect(html.indexOf('id="dock-account"')).toBeGreaterThan(html.indexOf('id="panel-dock"'));
    for (const id of ['dock-account', 'account-name', 'btn-logout', 'btn-station', 'btn-instructor', 'account-error', 'btn-logout-anyway', 'lesson-mode', 'results-queue']) {
      if (id !== 'dock-account') expect(grupa, id).toContain(`id="${id}"`);
      expect(html.split(`id="${id}"`), id).toHaveLength(2);
      expect(read('index.html')).not.toContain(`id="${id}"`);
    }
    expect(grupa).toMatch(/id="btn-instructor" hidden>Panel instruktora</);
    expect(KURS).toBe(false);
  });
  it('zamiany tylko w index.html: strona stanowiska taka jak w źródle, poza plikami z buildu', () => {
    const tresc = (html) => html.slice(html.indexOf('<body>')).replace(/\s*<script[^>]*><\/script>/g, '');
    expect(tresc(readFileSync(join(out, 'stanowisko.html'), 'utf8'))).toBe(tresc(read('stanowisko.html')));
    expect(readFileSync(join(out, 'stanowisko.html'), 'utf8')).not.toMatch(/dock-account|lesson-msg/);
  });
  it('scena i three.js na stronie stanowiska dopiero po kliknięciu', () => {
    const html = readFileSync(join(out, 'stanowisko.html'), 'utf8');
    const wczytane = [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.js)"/g)].map((m) => readFileSync(join(out, m[1]), 'utf8'));
    expect(wczytane.length).toBeGreaterThan(0);
    for (const js of wczytane) expect(js).not.toContain('WebGLRenderer');
  });
  it('tabela wyniku i słownik panelu – z tych samych źródeł co symulator', () => {
    expect(readFileSync(join(out, 'instruktor/wynik-tabela.js'), 'utf8')).toBe(read('src/sim/wynikTabela.js'));
    expect(read('src/sim/wynikTabela.js')).not.toMatch(/^import /m);
    expect(JSON.parse(readFileSync(join(out, 'instruktor/slownik.json'), 'utf8'))).toEqual(slownikWynikow(CWICZENIA));
  });
  it('ekran kursanta: uwagi i ocena instruktora ukryte tylko w paczce kursowej, uwaga przy wyniku z identyfikatorem', () => {
    const html = readFileSync(join(out, 'index.html'), 'utf8');
    for (const w of [/<section hidden>\s*<h2><label for="exercise-notes">/, /<section hidden>\s*<h2>Ocena instruktora/, /id="exercise-result-note"[^>]*>Ocena automatyczna to wskazówka – decyduje instruktor\./]) {
      expect(html).toMatch(w);
      expect(read('index.html')).not.toMatch(w);
    }
  });
  it('panel instruktora: dane od kursantów nigdy przez innerHTML', () => {
    for (const p of ['instruktor/strona.js', 'instruktor/wynik-tabela.js']) expect(readFileSync(join(out, p), 'utf8'), p).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  });
  it('komunikat o zajęciach tylko w paczce kursowej, w kolumnie komunikatów', () => {
    const html = readFileSync(join(out, 'index.html'), 'utf8');
    expect(html.split('id="lesson-msg"')).toHaveLength(2);
    expect(html.indexOf('id="lesson-msg"')).toBeGreaterThan(html.indexOf('id="area-messages"'));
    expect(html.indexOf('id="lesson-msg"')).toBeLessThan(html.indexOf('id="area-source"'));
    expect(read('index.html')).not.toContain('lesson-msg');
  });
});

describe('obszary w paczce kursowej', () => {
  afterEach(() => HIDDEN_AREAS.clear());
  it('zwykły build – nic nie ukryte, domyślny obszar testowy', () => {
    expect(hiddenAreaIds(false)).toEqual([]);
    expect(defaultAreaId()).toBe('test-1x1');
  });
  it('widoczny i domyślny tylko szkoleniowy; adres, zapis i powrót awaryjny nie włączają ukrytych', async () => {
    for (const id of hiddenAreaIds(true)) HIDDEN_AREAS.add(id);
    expect(areaOptions().map((a) => a.id)).toEqual(['szkoleniowy']);
    for (const id of Object.keys(AREAS)) {
      expect(resolveInitialArea({ search: `?obszar=${id}` }).id).toBe('szkoleniowy');
      expect(resolveInitialArea({ stored: id }).id).toBe('szkoleniowy');
    }
    for (const id of ['test-1x1', 'przybyslawice']) {
      expect(await selectArea({ requestedId: id, currentId: 'szkoleniowy', canChange: true })).toMatchObject({ changed: false, id: 'szkoleniowy' });
    }
    // powrót po błędzie danych (gdyby widoczny obszar miał warstwy) – też do widocznego
    const areas = { ...AREAS, szkoleniowy: { ...AREAS.szkoleniowy, layers: [{}] } };
    const r = await selectArea({ requestedId: 'szkoleniowy', currentId: 'szkoleniowy', canChange: true, areas, load: async () => { throw new Error('x'); } });
    expect(r.id).toBe('szkoleniowy');
  });
  it('app.js nie odwołuje się wprost do obszaru testowego', () => {
    expect(read('src/sim/app.js')).not.toMatch(/TEST_AREA_ID|'test-1x1'/);
  });
});

describe('konto na panelu dolnym', () => {
  function ui(o) {
    const el = {};
    const $ = (id) => (el[id] ??= { hidden: true, textContent: '', addEventListener() {} });
    const wywolania = [];
    const cele = [];
    const otwarte = [];
    const k = new CourseAccount($, {
      canLogout: () => o.naZiemi,
      beforeStation: async () => { wywolania.push('port'); o.poZwolnieniu?.(); },
      beforeLogout: async () => { wywolania.push('wyniki'); o.poWysylce?.(); return o.zostalo ?? 0; },
      fetchFn: async (url, i) => {
        wywolania.push(`${i?.method ?? 'GET'} ${url}`);
        return url === '/konto' ? { ok: true, json: async () => ({ nazwa: 'Kursant 4', rola: o.rola ?? 'kursant' }) } : { ok: o.ok ?? true, status: 500 };
      },
      goTo: (u) => cele.push(u),
      open: (u) => otwarte.push(u),
    });
    return { k, el, wywolania, cele, otwarte };
  }
  it('nazwa konta; w locie przycisk zablokowany i bez żądania; na ziemi wylogowanie', async () => {
    const o = { naZiemi: false };
    const { k, el, wywolania, cele } = ui(o);
    await k.ready;
    expect(el['account-name'].textContent).toBe('Kursant 4');
    k.setLocked(true);
    expect(el['btn-logout']).toMatchObject({ disabled: true, title: TITLE_LOGOUT_LOCKED });
    await k.logout();
    expect(wywolania).toEqual(['GET /konto']);
    o.naZiemi = true;
    await k.logout();
    expect(wywolania.slice(1)).toEqual(['wyniki', 'POST /wyloguj']); // najpierw wysyłka wyników
    expect(cele).toEqual(['/logowanie']);
  });
  it('niewysłane wyniki: ostrzeżenie i „Wyloguj mimo to”; ponowne „Wyloguj” próbuje jeszcze raz', async () => {
    const o = { naZiemi: true, zostalo: 2 };
    const { k, el, wywolania, cele } = ui(o);
    await k.ready;
    await k.logout();
    expect(el['account-error']).toMatchObject({ hidden: false, textContent: MSG_RESULTS_LEFT.replace('{N}', '2') });
    expect([el['btn-logout-anyway'].hidden, cele, wywolania.includes('POST /wyloguj')]).toEqual([false, [], false]);
    await k.logout({ force: true });
    expect(cele).toEqual(['/logowanie']);
    o.zostalo = 0;
    await k.logout();
    expect([cele.length, el['btn-logout-anyway'].hidden]).toEqual([2, true]);
  });
  it('start w czasie wysyłki wyników – bez wylogowania', async () => {
    const o = { naZiemi: true };
    o.poWysylce = () => { o.naZiemi = false; };
    const { k, wywolania, cele } = ui(o);
    await k.ready;
    await k.logout();
    expect([wywolania.includes('POST /wyloguj'), cele]).toEqual([false, []]);
  });
  it('„Panel instruktora” tylko dla instruktora', async () => {
    const kursant = ui({ naZiemi: true });
    await kursant.k.ready;
    expect(kursant.el['btn-instructor'].hidden).toBe(true);
    const instruktor = ui({ naZiemi: true, rola: 'instruktor' });
    await instruktor.k.ready;
    expect(instruktor.el['btn-instructor'].hidden).toBe(false);
  });
  it('„Panel instruktora”: w locie zablokowany i nic nie otwiera; na ziemi /instruktor', async () => {
    const o = { naZiemi: false, rola: 'instruktor' };
    const { k, el, otwarte } = ui(o);
    await k.ready;
    k.setLocked(true);
    expect(el['btn-instructor']).toMatchObject({ disabled: true, title: TITLE_INSTRUCTOR_LOCKED });
    k.openInstructor();
    expect(otwarte).toEqual([]);
    o.naZiemi = true;
    k.setLocked(false);
    expect(el['btn-instructor']).toMatchObject({ disabled: false, title: '' });
    k.openInstructor();
    expect(otwarte).toEqual(['/instruktor']);
  });
  it('„Sprawdź stanowisko”: dla obu ról, tylko na ziemi, najpierw zwolniony port', async () => {
    for (const rola of ['kursant', 'instruktor']) {
      const o = { naZiemi: false, rola };
      const { k, el, otwarte, wywolania } = ui(o);
      await k.ready;
      k.setLocked(true);
      expect(el['btn-station']).toMatchObject({ disabled: true, title: TITLE_STATION_LOCKED });
      await k.openStation();
      expect(otwarte).toEqual([]);
      o.naZiemi = true;
      k.setLocked(false);
      expect(el['btn-station']).toMatchObject({ disabled: false, title: '' });
      await k.openStation();
      expect([wywolania.at(-1), otwarte]).toEqual(['port', ['/stanowisko']]);
      o.poZwolnieniu = () => { o.naZiemi = false; }; // start w czasie zwalniania portu
      await k.openStation();
      expect(otwarte).toHaveLength(1);
    }
  });
  it('błąd serwera – komunikat, bez opuszczania strony', async () => {
    const { k, el, cele } = ui({ naZiemi: true, ok: false });
    await k.logout();
    expect(el['account-error']).toMatchObject({ hidden: false, textContent: MSG_LOGOUT_FAILED });
    expect(cele).toEqual([]);
  });
});

describe('wygląd i teksty stron', () => {
  it('kolory stron = kolory symulatora', () => {
    const zmienne = (css) => Object.fromEntries([...css.matchAll(/^ {2}(--[\w-]+): ([^;]+);/gm)].map((m) => [m[1], m[2]]));
    const sim = zmienne(read('src/sim/sim.css'));
    const strony = zmienne(read('kurs-strony/strony/strony.css'));
    expect(Object.keys(strony).length).toBeGreaterThan(5);
    for (const [k, v] of Object.entries(strony)) expect(v, k).toBe(sim[k]);
  });
  it('komunikaty są w katalogu komunikaty.md', () => {
    const katalog = read('docs/wiedza/komunikaty.md');
    const js = read('kurs-strony/strony/logowanie.js') + read('kurs-strony/instruktor/strona.js');
    const teksty = [...js.matchAll(/'([A-ZŁŚŻ][^'\n]* [^'\n]*\.)'/g)].map((m) => m[1]);
    expect(teksty.length).toBeGreaterThanOrEqual(4);
    for (const t of [...teksty, MSG_LOGOUT_FAILED, MSG_RESULTS_LEFT, TITLE_LOGOUT_LOCKED, TITLE_INSTRUCTOR_LOCKED, TITLE_STATION_LOCKED, 'Sprawdź stanowisko']) expect(katalog, t).toContain(t);
  });
});
