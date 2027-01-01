// P5 etap 3B – lista „Obszar”, napis źródła, areaId, brak plików danych, __sim.terrain; od 4B – obszar 1 odblokowany.
// Logika bez DOM: src/sim/areaSelect.js, src/sim/terrainConsole.js; interfejs (app.js, index.html, sim.css) – kontrola tekstu.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { AREAS, AreaDataError, loadAreaData } from '../src/areas/loader.js';
import {
  TEST_AREA_ID, IN_PREPARATION, areaOptions, areaLabel, isInPreparation, sourceNotice, resolveInitialArea, selectArea, msgDataMissing,
} from '../src/sim/areaSelect.js';
import { createTerrainConsole } from '../src/sim/terrainConsole.js';
import { FlightSession, sessionStartOptions } from '../src/sim/session.js';
import { PROFILES } from '../src/profiles.js';
import { flatWorld } from '../src/sim/flightModel.js';
import { importLog, LOG_FORMAT } from '../src/sim/core/flightLog.js';
import { MODEL_REVISION } from '../src/sim/core/modelRevision.js';
import { SIM_PATHS } from '../tools/model-revision.mjs';
import * as makieta from '../src/makieta/data.js';

const read = (f) => readFileSync(f, 'utf8');
const FIXTURE = 'test/fixtures/dziennik-chrome.json'; // jak w test/chrome-log.test.js
const przy = AREAS.przybyslawice;

// Obszar z danych wymaga świata kolizji (P5 etap 4A) – w tych testach płaska ziemia (flatWorld), bez danych.
const sessionOf = (areaId) => {
  const s = new FlightSession({ profiles: PROFILES });
  s.start(sessionStartOptions({ profileId: 'm4t', flightCategory: 'otwarta', seed: 7, areaId, world: areaId === TEST_AREA_ID ? null : flatWorld() }));
  return s;
};
const fly = (s, ticks = 60) => {
  for (let i = 0; i < ticks; i++) s.stepTick({ throttle: 1 });
};

describe('napis źródła danych', () => {
  it('obszar 1: dokładnie napisZrodla z opisu obszaru (i brzmienie z decyzji z 24.11.2026)', () => {
    expect(sourceNotice(przy)).toBe(przy.napisZrodla);
    expect(przy.napisZrodla).toBe('Źródło danych: GUGiK, geoportal.gov.pl – ortofotomapa 2024, NMT 2023, NMPT 2023, pobrano 24.11.2026');
  });
  it('obszar testowy: „Obszar testowy – bez danych GUGiK” (jak w makiecie P2)', () => {
    expect(sourceNotice(AREAS[TEST_AREA_ID])).toBe('Obszar testowy – bez danych GUGiK');
    expect(makieta.TEST_AREA_NOTICE).toBe(sourceNotice(AREAS[TEST_AREA_ID]));
  });
  it('opis bez napisu – błąd (napis zawsze widoczny, nigdy pusty)', () => {
    expect(() => sourceNotice({ id: 'x' })).toThrow(/napisu źródła/);
    expect(() => sourceNotice({ id: 'x', napisZrodla: '' })).toThrow(/napisu źródła/);
  });
  it('app.js: napis ustawiany z opisu obszaru po każdym wyborze; index.html ma element napisu', () => {
    expect(read('src/sim/app.js')).toContain("$('area-source').textContent = sourceNotice(AREAS[areaId])");
    expect(read('index.html')).toContain('id="area-source"');
  });
});

describe('lista „Obszar”: pozycje; obszar 1 odblokowany (P5 etap 4B)', () => {
  it('obszar testowy (pierwszy), Przybysławice (obszar 1), od P17 etapu 2 szkoleniowy', () => {
    const o = areaOptions();
    expect(o.map((x) => x.id)).toEqual([TEST_AREA_ID, 'przybyslawice', 'szkoleniowy']);
    expect(areaLabel(TEST_AREA_ID)).toBe('Obszar testowy');
    expect(areaLabel('przybyslawice')).toBe('Przybysławice (obszar 1)');
  });
  it('bez „w przygotowaniu”: IN_PREPARATION pusty, etykieta obszaru 1 bez dopisku; app.js bez blokady i bez komunikatu', () => {
    const [test, p1] = areaOptions();
    expect(test.text).toBe('Obszar testowy');
    expect(test.inPreparation).toBe(false);
    expect(p1.text).toBe('Przybysławice (obszar 1)');
    expect(p1.inPreparation).toBe(false);
    expect([...IN_PREPARATION]).toEqual([]);
    expect(isInPreparation('przybyslawice')).toBe(false);
    const app = read('src/sim/app.js');
    expect(app).not.toContain('Obszar 1 w przygotowaniu');
    expect(app).not.toContain('MSG_IN_PREPARATION');
    expect(app).not.toContain('isInPreparation');
    expect(read('src/sim/areaSelect.js')).not.toContain('Obszar 1 w przygotowaniu');
  });
  it('komunikaty obszaru są w katalogu komunikaty.md (tłumaczenie robocze)', () => {
    const k = read('docs/wiedza/komunikaty.md');
    for (const t of ['Ładowanie obszaru: {nazwa}…', 'Nie wczytano obszaru „{nazwa}”', 'Obszar testowy – bez danych GUGiK', 'Źródło danych: GUGiK, geoportal.gov.pl']) {
      expect(k, t).toContain(t);
    }
  });
});

describe('wybór obszaru na starcie: parametr adresu → localStorage → obszar testowy', () => {
  it('domyślnie obszar testowy', () => {
    expect(resolveInitialArea({})).toEqual({ id: TEST_AREA_ID, from: 'domyślny', warnings: [] });
  });
  it('zapis w localStorage', () => {
    expect(resolveInitialArea({ stored: 'przybyslawice' })).toMatchObject({ id: 'przybyslawice', from: 'zapis' });
  });
  it('parametr adresu ma pierwszeństwo nad zapisem', () => {
    expect(resolveInitialArea({ search: '?obszar=przybyslawice', stored: TEST_AREA_ID })).toMatchObject({ id: 'przybyslawice', from: 'adres' });
    expect(resolveInitialArea({ search: '?obszar=test-1x1', stored: 'przybyslawice' })).toMatchObject({ id: TEST_AREA_ID, from: 'adres' });
  });
  it('nieznany obszar w adresie – ostrzeżenie i zapis (albo obszar testowy)', () => {
    const r = resolveInitialArea({ search: '?obszar=xyz', stored: 'przybyslawice' });
    expect(r).toMatchObject({ id: 'przybyslawice', from: 'zapis' });
    expect(r.warnings[0]).toMatch(/Nieznany obszar w adresie.*obszar=xyz/);
    expect(resolveInitialArea({ search: '?obszar=xyz' })).toMatchObject({ id: TEST_AREA_ID, from: 'domyślny' });
  });
  it('nieznany lub uszkodzony zapis – obszar testowy; parametr ziarna nie wpływa', () => {
    expect(resolveInitialArea({ stored: 'nie-ma' }).id).toBe(TEST_AREA_ID);
    expect(resolveInitialArea({ stored: 42 }).id).toBe(TEST_AREA_ID);
    expect(resolveInitialArea({ search: '?seed=5' }).id).toBe(TEST_AREA_ID);
  });
  it('app.js: skrót z adresu nie zmienia zapisu; wybór z listy zapisywany w settings.area', () => {
    const app = read('src/sim/app.js');
    expect(app).toContain("if (initialArea.from !== 'adres')");
    expect(app).toContain('settings.area = areaId;');
    expect(app).toMatch(/resolveInitialArea\(\{ search: location\.search, stored: settings\.area \}\)/);
  });
});

describe('zmiana obszaru: blokada w locie, brak plików danych', () => {
  const fakeData = { area: przy, layers: {}, nmt: new ArrayBuffer(0), obstacles: new ArrayBuffer(0), ortofoto: new ArrayBuffer(0) };

  it('w locie – bez zmiany i bez ładowania (jak kategoria i profil: session.canChangeExercise())', async () => {
    const s = sessionOf(TEST_AREA_ID);
    expect(s.canChangeExercise()).toBe(true); // na ziemi
    fly(s);
    expect(s.loop.model.landed).toBe(false);
    expect(s.canChangeExercise()).toBe(false);
    let loads = 0;
    const r = await selectArea({ requestedId: 'przybyslawice', currentId: TEST_AREA_ID, canChange: s.canChangeExercise(), load: async () => { loads++; return fakeData; } });
    expect(r).toMatchObject({ changed: false, id: TEST_AREA_ID, reason: 'w-locie' });
    expect(loads).toBe(0);
  });
  it('na ziemi – ładuje dane obszaru; obszar testowy – bez ładowania', async () => {
    const s = sessionOf(TEST_AREA_ID);
    let loaded = null;
    const r = await selectArea({ requestedId: 'przybyslawice', currentId: TEST_AREA_ID, canChange: s.canChangeExercise(), load: async (a) => (loaded = a, fakeData) });
    expect(r).toMatchObject({ changed: true, id: 'przybyslawice', error: null, message: null });
    expect(r.data).toBe(fakeData);
    expect(loaded).toBe(przy);
    let n = 0;
    const t = await selectArea({ requestedId: TEST_AREA_ID, currentId: 'przybyslawice', canChange: true, load: async () => { n++; } });
    expect(t).toMatchObject({ changed: true, id: TEST_AREA_ID, data: null });
    expect(n).toBe(0);
  });
  it('nieznany identyfikator – bez zmiany', async () => {
    expect(await selectArea({ requestedId: 'xyz', currentId: TEST_AREA_ID, canChange: true })).toMatchObject({ changed: false, reason: 'nieznany' });
  });
  it('brak plików (odpowiedź 404) – powrót do obszaru testowego, komunikat z poleceniem przygotowania danych', async () => {
    const fetchFn = async () => ({ ok: false, status: 404 });
    const r = await selectArea({ requestedId: 'przybyslawice', currentId: TEST_AREA_ID, canChange: true, load: (a) => loadAreaData(a, { fetchFn, baseUrl: '/' }) });
    expect(r).toMatchObject({ changed: true, id: TEST_AREA_ID, data: null });
    expect(r.error).toBeInstanceOf(AreaDataError);
    expect(r.message).toMatch(/^Nie wczytano obszaru „Przybysławice \(obszar 1\)”: Brak pliku danych obszaru: NMT 1 m/);
    expect(r.message).toContain('tools/prepare-area.mjs');
    expect(r.message).toMatch(/Użyto obszaru testowego\.$/);
  });
  it('zły rozmiar pliku i błąd sieci – także powrót do obszaru testowego', async () => {
    const small = async () => ({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) });
    const r1 = await selectArea({ requestedId: 'przybyslawice', currentId: TEST_AREA_ID, canChange: true, load: (a) => loadAreaData(a, { fetchFn: small, baseUrl: '/' }) });
    expect(r1.id).toBe(TEST_AREA_ID);
    expect(r1.message).toMatch(/Zły rozmiar pliku danych obszaru/);
    const net = async () => { throw new Error('Failed to fetch'); };
    const r2 = await selectArea({ requestedId: 'przybyslawice', currentId: TEST_AREA_ID, canChange: true, load: (a) => loadAreaData(a, { fetchFn: net, baseUrl: '/' }) });
    expect(r2.id).toBe(TEST_AREA_ID);
    expect(r2.message).toContain('Nie udało się pobrać pliku danych obszaru');
    expect(r2.message).toContain('tools/prepare-area.mjs'); // dopisane, gdy przyczyna nie zawiera polecenia
  });
  it('msgDataMissing: bez podwójnej kropki i bez powtórzenia polecenia', () => {
    const m = msgDataMissing('X', new Error('Brak pliku. Dane przygotowuje tools/prepare-area.mjs.'));
    expect(m).not.toContain('..');
    expect(m.match(/prepare-area/g)).toHaveLength(1);
  });
  it('app.js: wszystkie trzy listy blokowane w locie; zmiana obszaru tylko na ziemi, z nową sesją i zapisem', () => {
    const app = read('src/sim/app.js');
    expect(app).toContain("$('category').disabled = locked");
    expect(app).toContain("$('profile').disabled = locked");
    expect(app).toContain("$('area').disabled = locked || areaLoading");
    expect(app).toMatch(/async function applyArea[\s\S]*!session\.canChangeExercise\(\)[\s\S]*startSession\(\)/);
    expect(app).toMatch(/canChange: session\.canChangeExercise\(\)/);
    expect(read('index.html')).toContain('Kategorię, obszar i profil można zmienić tylko na ziemi');
    // blokada startu: ładowanie danych albo zamknięte zajęcia w paczce kursowej (blokada obszaru 1 usunięta w P5 etapie 4B)
    expect(app).toContain('const flightBlocked = () => areaLoading || lessonClosed();');
    expect(app).toContain('const lessons = KURS ? new Zajecia() : null;');
    expect(app).toContain('flightBlocked() && model().landed');
  });
});

describe('areaId w sesji i dzienniku', () => {
  it('meta.exercise.areaId = wybrany obszar (przez ...o, bez zmian w session.js)', () => {
    expect(sessionOf('przybyslawice').loop.log.meta.exercise.areaId).toBe('przybyslawice');
    expect(sessionOf(TEST_AREA_ID).loop.log.meta.exercise.areaId).toBe(TEST_AREA_ID);
  });
  it('bez areaId – obszar domyślny (jak w 1.0.0)', () => {
    const s = new FlightSession({ profiles: PROFILES });
    s.start({ profileId: 'm4t', flightCategory: 'otwarta', seed: 7 });
    expect(s.loop.log.meta.exercise.areaId).toBe(TEST_AREA_ID);
  });
  it('dziennik z lotu zachowuje areaId po zapisie i odczycie', () => {
    const s = sessionOf(TEST_AREA_ID);
    fly(s, 30);
    s.finish({ savedAt: 'x' });
    expect(importLog(s.logJson(0)).meta.exercise.areaId).toBe(TEST_AREA_ID);
  });
  it('app.js przekazuje areaId do session.start (startSession)', () => {
    expect(read('src/sim/app.js')).toMatch(/sessionStartOptions\(\{[\s\S]*?areaId,[\s\S]*?seed: newSeed\(\)/);
  });
});

describe('identyfikator obszaru 1 w makiecie P2', () => {
  it('przybyslawice (nie area1); zgodny z opisem obszaru', () => {
    expect(makieta.AREAS.map((a) => a.id)).toContain('przybyslawice');
    expect(makieta.AREAS.map((a) => a.id)).not.toContain('area1');
    expect(makieta.AREAS[0].id).toBe(przy.id);
    expect(read('src/makieta/main.js')).not.toContain('area1');
    expect(read('src/makieta/main.js')).toContain("state.area === 'przybyslawice'");
  });
});

describe('położenie komunikatów i napisu źródła (CSS, ekran lotu P12)', () => {
  const css = read('src/sim/sim.css');
  const html = read('index.html');
  const screen = html.slice(html.indexOf('id="ekran"'), html.indexOf('<aside id="panel">'));
  // P12 część 3: ekran = całe okno, panele na wierzchu; komunikaty i napis źródła omijają je przez --side i --dock
  it('komunikaty i napisy leżą wewnątrz ekranu i omijają panele', () => {
    for (const id of ['area-messages', 'area-loading', 'area-notice', 'area-error', 'scenario-label', 'area-source']) expect(screen, id).toContain(`id="${id}"`);
    expect(css).toMatch(/#ekran \{[^}]*top: 0; left: 0; right: 0; bottom: 0;/);
    expect(css).toMatch(/#panel \{[^}]*bottom: var\(--dock\);/);
    expect(css).toMatch(/body\.panel-collapsed \{ --side: 0px; \}/);
    expect(css).toMatch(/body\.panel-closed \{ --side: 0px; --dock: 0px; \}/);
    expect(css).toMatch(/#panel \{[^}]*width: var\(--side-w\);/);
  });
  it('komunikaty: poniżej paska stanu (6 u) i etykiety obiektywu (7 u), między kafelkami bocznymi (1 + 8 u)', () => {
    expect(css).toMatch(/#area-messages \{[^}]*top: calc\(var\(--u\) \* 11\); left: calc\(var\(--u\) \* 10\); right: max\(var\(--u\) \* 10, var\(--side\)\);/);
    expect(css).toMatch(/\.area-msg \{ max-width: min\(560px, 100%\)/);
    // ostrzeżenie o wysokości w tej samej kolumnie co komunikaty obszaru (bez nachodzenia)
    expect(screen).toMatch(/id="area-messages">\s*<div class="hud-warn"[^>]*><\/div>\s*<div id="area-loading"/);
  });
  it('napis źródła: u dołu (0,3 u), telemetria tuż nad nim, okna 2,6 u od dołu', () => {
    expect(css).toMatch(/#area-source \{[^}]*bottom: calc\(var\(--u\) \* 0\.3 \+ var\(--dock\)\);/);
    expect(css).toMatch(/\.hud \{ --h: [^;]*; bottom: calc\(var\(--u\) \* 0\.3 \+ var\(--source-h, max\(12px, var\(--u\) \* 1\.4\)\) \+ 2px \+ var\(--dock\)\);/);
    expect(css).toMatch(/\.okno \{ bottom: calc\(var\(--u\) \* 2\.6 \+ var\(--dock\)\);/);
  });
});

describe('SIM_PATHS od etapu 4A (moduły etapu 3B poza listą)', () => {
  it('lista plików rewizji modelu: + terrain.js i przeszkody obszaru testowego; areaSelect.js i terrainConsole.js poza nią', () => {
    expect(SIM_PATHS).toEqual(['src/sim/core', 'src/sim/flightModel.js', 'src/sim/session.js', 'src/sim/zoom.js', 'src/profiles.js', 'src/input/gimbal.js', 'src/config.js',
      'src/sim/terrain.js', 'src/areas/test-1x1-przeszkody.json']);
    expect(SIM_PATHS).not.toContain('src/sim/areaSelect.js');
    expect(SIM_PATHS).not.toContain('src/sim/terrainConsole.js');
  });
  // P17 etap 1: do nowego Z-6 (wzorzec formatu 4) – pominięty z ostrzeżeniem; potem sprawdza format 4.
  const fixtureRaw = existsSync(FIXTURE) ? JSON.parse(read(FIXTURE)) : null;
  const fixtureWait = !fixtureRaw || fixtureRaw.format !== LOG_FORMAT;
  if (fixtureWait) {
    console.warn(`OSTRZEŻENIE: [area-select] wzorzec ${FIXTURE} ${fixtureRaw ? `w formacie ${fixtureRaw.format}` : 'nie istnieje'} – czeka na nowy wzorzec Z-6 (format ${LOG_FORMAT}); test rewizji i wzorca pominięty.`);
  }
  it.skipIf(fixtureWait)('nowa rewizja modelu (≠ fd3e0c7, ≠ 2d33b0d, bez -dirty); wzorzec z Chrome po Z-6 – format 4, bieżąca rewizja, obszar test-1x1, koniec „reset”', () => {
    expect(MODEL_REVISION).not.toBe('fd3e0c7');
    expect(MODEL_REVISION).not.toBe('2d33b0d');
    expect(MODEL_REVISION).not.toMatch(/-dirty$/);
    const raw = fixtureRaw;
    expect(LOG_FORMAT).toBe(4);
    expect(raw.format).toBe(LOG_FORMAT);
    expect(raw.meta.modelRevision).toBe(MODEL_REVISION);
    expect(raw.meta.modelRevision).not.toBe('fd3e0c7');
    expect(raw.meta.exercise.areaId).toBe('test-1x1');
    expect(raw.end.przyczyna).toBe('reset');
  });
});

// ---------- __sim.terrain: teren syntetyczny, układ symulacji ----------
describe('terrainConsole (__sim.terrain)', () => {
  // NMT 41 × 41, krok 1 m, środki −20 … 20; stok: wysokość = 100 + 0,1·x; przeszkoda 8 m w (10, 0); start w (0, 0) → 100 m AMSL
  const N = 41;
  const layer = { width: N, height: N, resolutionM: 1, bounds: { minX: -20.5, minZ: -20.5, maxX: 20.5, maxZ: 20.5 }, kind: 'nmt' };
  const nmt = new Float32Array(N * N);
  const ob = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) nmt[j * N + i] = 100 + 0.1 * (i - 20);
  ob[20 * N + 30] = 8;
  const data = { area: { takeoffPoints: [{ pos: { x: 0, z: 0 } }] }, layers: { nmt: layer, obstacles: layer }, nmt: nmt.buffer, obstacles: ob.buffer };
  let pos = { x: 0, y: 5, z: 0 };
  const t = createTerrainConsole(data, () => pos);

  it('punkt startu: wysokość NMT AMSL; heightAt względem startu (y = 0 na gruncie w punkcie startu)', () => {
    expect(t.start).toMatchObject({ x: 0, z: 0 });
    expect(t.start.heightAmsl).toBeCloseTo(100, 5);
    expect(t.heightAt(0, 0)).toBeCloseTo(0, 5);
    expect(t.heightAt(10, 0)).toBeCloseTo(1, 4); // +0,1 m na metr w kierunku wschodnim
    expect(t.heightAt(-10, 0)).toBeCloseTo(-1, 4);
    expect(t.heightAt(500, 0)).toBeNull(); // poza danymi
  });
  it('bez argumentów – bieżąca pozycja drona (układ symulacji)', () => {
    pos = { x: 10, y: 6, z: 0 };
    expect(t.heightAt()).toBeCloseTo(1, 4);
    expect(t.aglAt()).toBeCloseTo(5, 4); // 6 − 1
    pos = { x: 0, y: 5, z: 0 };
    expect(t.aglAt()).toBeCloseTo(5, 5);
    expect(t.aglAt(0, 12, 0)).toBeCloseTo(12, 5);
    expect(t.aglAt(500, 1, 0)).toBeNull();
  });
  it('nearestTerrainDistance: odległość do NMT (bez przeszkód), punkt w układzie symulacji', () => {
    const r = t.nearestTerrainDistance();
    expect(r.distance).toBeGreaterThan(4.9);
    expect(r.distance).toBeLessThanOrEqual(5 + 1e-9); // stok: bliżej niż w pionie, nigdy dalej
    expect(r.punkt.y).toBeLessThan(1); // układ symulacji: y względem startu, nie AMSL (~100)
    expect(r.poza).toBe(false);
    expect(t.nearestTerrainDistance(500, 5, 0)).toMatchObject({ distance: null, poza: true, punkt: null });
    expect(t.nearestTerrainDistance(0, -1, 0)).toMatchObject({ distance: 0, podTerenem: true });
  });
  it('highestObstacleWithin: wysokość nad terenem i położenie w układzie symulacji', () => {
    const r = t.highestObstacleWithin(15, 0, 0);
    expect(r.wysokoscNadTerenem).toBeCloseTo(8, 5);
    expect(r.x).toBeCloseTo(10, 5);
    expect(r.z).toBeCloseTo(0, 5);
    expect(r.wierzchY).toBeCloseTo(9, 4); // teren +1 m w (10, 0) + 8 m
    expect(t.highestObstacleWithin(2, 0, 0)).toBeNull();
  });
  it('błędne argumenty – polski komunikat', () => {
    expect(() => t.aglAt(1, 2)).toThrow(/aglAt\(x, y, z\)/);
    expect(() => t.heightAt(1)).toThrow(/heightAt\(x, z\)/);
    expect(() => t.nearestTerrainDistance('a', 1, 1)).toThrow(/nearestTerrainDistance\(x, y, z\)/);
  });
  it('app.js: __sim.terrain tylko dla obszaru z danych (null w obszarze testowym), tworzone przy pierwszym użyciu', () => {
    const app = read('src/sim/app.js');
    expect(app).toContain('if (!areaData) return null;');
    expect(app).toContain('createTerrainConsole(areaData');
  });
});
