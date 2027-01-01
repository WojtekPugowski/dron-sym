// Paczka kursowa: zawartość prawdziwego buildu (katalog tymczasowy), ukryte obszary, konto w panelu, teksty.
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build } from 'vite';
import { AREAS } from '../src/areas/loader.js';
import { HIDDEN_AREAS, areaOptions, defaultAreaId, hiddenAreaIds, resolveInitialArea, selectArea } from '../src/sim/areaSelect.js';
import { KURS, CourseAccount, MSG_LOGOUT_FAILED, TITLE_LOGOUT_LOCKED } from '../src/sim/kurs.js';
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

  it('tylko symulator, logowanie i instruktor – bez danych Przybysławic, makiety i strony testu wejścia', () => {
    expect(pliki.map((p) => p.replace(/^assets\/sim-.*\./, 'assets/sim.'))).toEqual([
      'assets/sim.css', 'assets/sim.js', 'index.html', 'instruktor.html', 'instruktor/strona.js', 'logowanie.html', 'strony/logowanie.js', 'strony/strony.css',
    ]);
    for (const p of pliki) expect(readFileSync(join(out, p), 'utf8'), p).not.toMatch(/input-test|makieta/);
    expect(() => wczytajPaczke(out)).not.toThrow();
  });
  it('zgodna z CSP: bez skryptów i stylów w treści HTML oraz zasobów z innych serwerów', () => {
    for (const p of pliki.filter((x) => x.endsWith('.html'))) {
      const html = readFileSync(join(out, p), 'utf8');
      expect(html, p).not.toMatch(/<style|\sstyle=|\son\w+=|(src|href)="(https?:)?\/\//);
      for (const s of html.match(/<script[^>]*>[^]*?<\/script>/g)) expect(s).toMatch(/src="\/[^"]+"[^>]*><\/script>$/);
    }
  });
  it('konto i „Wyloguj” tylko w paczce kursowej', () => {
    const html = readFileSync(join(out, 'index.html'), 'utf8');
    for (const id of ['account-name', 'btn-logout', 'account-error']) {
      expect(html).toContain(`id="${id}"`);
      expect(read('index.html')).not.toContain(`id="${id}"`);
    }
    expect(KURS).toBe(false);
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

describe('konto w panelu bocznym', () => {
  function ui(o) {
    const el = {};
    const $ = (id) => (el[id] ??= { hidden: true, textContent: '', addEventListener() {} });
    const wywolania = [];
    const cele = [];
    const k = new CourseAccount($, {
      canLogout: () => o.naZiemi,
      fetchFn: async (url, i) => {
        wywolania.push(`${i?.method ?? 'GET'} ${url}`);
        return url === '/konto' ? { ok: true, json: async () => ({ nazwa: 'Kursant 4' }) } : { ok: o.ok ?? true, status: 500 };
      },
      goTo: (u) => cele.push(u),
    });
    return { k, el, wywolania, cele };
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
    expect(wywolania.at(-1)).toBe('POST /wyloguj');
    expect(cele).toEqual(['/logowanie']);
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
    for (const t of [...teksty, MSG_LOGOUT_FAILED, TITLE_LOGOUT_LOCKED]) expect(katalog, t).toContain(t);
  });
});
