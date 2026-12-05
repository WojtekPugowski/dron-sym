// P17 etap 1 (05.12.2026; docs/plan-szkolenie.md §c, §d, §g, §i): dziennik formatu 4 (ćwiczenie, wariant, ocena, suma
// pliku obiektów, 'scenariusz'), ocena w finish(), onStep w replay(), położenia pachołków K1–K6 (conePositions),
// kształt `pacholek`, świat kolizji obszaru szkoleniowego z zewnątrz (areaCollisionWorld), sumy SHA-256 plików obiektów
// (import ?raw), mechanizm ukrywania obszaru (od etapu 2 pusty), identyfikator obiektu w zdarzeniu `lot.rozbicie`.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { PROFILES } from '../src/profiles.js';
import { exportLog, importLog, CONTROLLERS, isValidOcena } from '../src/sim/core/flightLog.js';
import { SimLoop, replay, collisionWorldFor } from '../src/sim/core/loop.js';
import { FlightSession, sessionStartOptions } from '../src/sim/session.js';
import { AREAS, OBJECT_FILES, hasObjectFile, objectFileSha256, objectFilesSha256 } from '../src/areas/loader.js';
import {
  TEST_AREA_ID, HIDDEN_AREAS, IN_PREPARATION, areaOptions, resolveInitialArea, selectArea, areaCollisionWorld, objectShaMismatch,
  msgObjectShaMismatch, sourceNotice, areaLabel,
} from '../src/sim/areaSelect.js';
import { conePositions, trainingAreaObjects, trainingAreaWorld, testAreaBoxes, CONE_IDS } from '../src/sim/terrain.js';
import { SIM_PATHS } from '../tools/model-revision.mjs';

const TRAINING = 'szkoleniowy';
const read = (f) => readFileSync(f, 'utf8');
const fileSha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex'); // bajty pliku z dysku (Node, bez Web Crypto)
const base = { profiles: PROFILES, profileId: 'm4t', flightCategory: 'otwarta', seed: 9 };
const pacholki = OBJECT_FILES[TRAINING].data;

/** Lot w obszarze szkoleniowym: przełącznik N, wznoszenie przez `up` kroków, potem pełny pitch na północ (oś x = 0: K5, K6). */
function flyNorth(up, { ocenaFn = null, seed = 1, przeszkodySha256 = null } = {}) {
  const loop = new SimLoop({
    profiles: PROFILES, profileId: 'm4t', flightCategory: 'otwarta', seed, switchPos: 'N', areaId: TRAINING,
    world: areaCollisionWorld(TRAINING), przeszkodySha256, exerciseId: null, wariant: null, ocenaFn,
  });
  let n = 0, minY = Infinity; // najniższa wysokość nad pasem pachołków K5 – K6 (z od −21 do −9)
  while (!loop.finished && n < 3000 && loop.model.pos.z > -30) {
    loop.stepTick(n < up ? { throttle: 1 } : { pitch: 1 });
    const z = loop.model.pos.z;
    if (z < -9 && z > -21) minY = Math.min(minY, loop.model.pos.y);
    n++;
  }
  if (!loop.finished) loop.finish('reset');
  return { loop, minY };
}

// ---------- format 4: nagłówek i import ----------
describe('dziennik formatu 4 – nowe pola nagłówka', () => {
  it('domyślnie: exerciseId i wariant null, ocena null, przeszkodySha256 null; opcje SimLoop trafiają do nagłówka', () => {
    const plain = new SimLoop(base).log.meta;
    expect(plain.exercise).toEqual({ profileId: 'm4t', flightCategory: 'otwarta', areaId: 'test-1x1', exerciseId: null, wariant: null, ocena: null });
    expect(plain.przeszkodySha256).toBeNull();
    const sha = 'c'.repeat(64);
    const m = new SimLoop({ ...base, exerciseId: 'cw-5', wariant: 'I', przeszkodySha256: sha }).log.meta;
    expect(m.exercise).toMatchObject({ exerciseId: 'cw-5', wariant: 'I', ocena: null });
    expect(m.przeszkodySha256).toBe(sha);
  });

  it('złe wartości opcji – błąd po polsku', () => {
    expect(() => new SimLoop({ ...base, exerciseId: 5 })).toThrow(/Identyfikator ćwiczenia/);
    expect(() => new SimLoop({ ...base, wariant: {} })).toThrow(/Wariant ćwiczenia/);
    expect(() => new SimLoop({ ...base, przeszkodySha256: 'abc' })).toThrow(/Suma SHA-256 pliku obiektów/);
    expect(() => new SimLoop({ ...base, ocenaFn: {} })).toThrow(/ocenaFn/);
  });

  it("CONTROLLERS + 'scenariusz': start i zmiana w sesji (wpis settings), import dziennika", () => {
    expect(CONTROLLERS).toContain('scenariusz');
    const loop = new SimLoop({ ...base, controller: 'scenariusz' });
    loop.setController('klawiatura');
    loop.stepTick({});
    loop.setController('scenariusz');
    loop.stepTick({});
    loop.finish();
    expect(loop.log.settings.filter((s) => s.key === 'controller').map((s) => s.value)).toEqual(['klawiatura', 'scenariusz']);
    expect(importLog(exportLog(loop.log)).meta.controller).toBe('scenariusz');
  });

  it('import: złe pola formatu 4 – błąd po polsku; null i poprawne wartości – bez błędu', () => {
    const loop = new SimLoop(base);
    loop.finish();
    const ok = JSON.parse(exportLog(loop.log));
    const bad = (f) => { const x = structuredClone(ok); f(x); return () => importLog(JSON.stringify(x)); };
    expect(bad((x) => delete x.meta.exercise.exerciseId)).toThrow(/exercise\.exerciseId/);
    expect(bad((x) => (x.meta.exercise.exerciseId = 3))).toThrow(/exercise\.exerciseId/);
    expect(bad((x) => delete x.meta.exercise.wariant)).toThrow(/exercise\.wariant/);
    expect(bad((x) => delete x.meta.exercise.ocena)).toThrow(/exercise\.ocena/);
    expect(bad((x) => (x.meta.exercise.ocena = {}))).toThrow(/exercise\.ocena/);
    expect(bad((x) => (x.meta.exercise.ocena = { wersja: '1' }))).toThrow(/exercise\.ocena/);
    expect(bad((x) => (x.meta.exercise.ocena = [1]))).toThrow(/exercise\.ocena/);
    expect(bad((x) => delete x.meta.przeszkodySha256)).toThrow(/przeszkodySha256/);
    expect(bad((x) => (x.meta.przeszkodySha256 = 'A'.repeat(64)))).toThrow(/przeszkodySha256/);
    expect(bad((x) => Object.assign(x.meta.exercise, { exerciseId: 'cw-1', wariant: 'stała wysokość', ocena: { wersja: 1, miary: { dowolne: [1, 2] } } }))).not.toThrow();
    expect(bad((x) => (x.meta.przeszkodySha256 = 'f'.repeat(64)))).not.toThrow();
  });

  it('isValidOcena: null albo obiekt z liczbą „wersja” (dalej bez wymagań)', () => {
    expect(isValidOcena(null)).toBe(true);
    expect(isValidOcena({ wersja: 0 })).toBe(true);
    expect(isValidOcena({ wersja: 2, cokolwiek: 'x' })).toBe(true);
    for (const v of [undefined, {}, { wersja: null }, { wersja: NaN }, { wersja: '1' }, [], 1, 'x']) expect(isValidOcena(v)).toBe(false);
  });
});

// ---------- ocena w finish() ----------
describe('ocena: funkcja z opcji SimLoop, wywoływana w finish()', () => {
  const ocenaFn = (loop) => ({ wersja: 1, krokow: loop.tick, y: loop.model.pos.y, przyczyna: loop.log.end.przyczyna });

  it('na starcie null, po finish() obiekt z wersją; zapis → import bez zmian', () => {
    const loop = new SimLoop({ ...base, ocenaFn });
    expect(loop.log.meta.exercise.ocena).toBeNull();
    for (let t = 0; t < 300; t++) loop.stepTick({ throttle: 1 });
    expect(loop.log.meta.exercise.ocena).toBeNull();
    loop.finish('reset');
    expect(loop.log.meta.exercise.ocena).toEqual({ wersja: 1, krokow: 300, y: loop.model.pos.y, przyczyna: 'reset' });
    expect(importLog(exportLog(loop.log)).meta.exercise.ocena).toEqual(loop.log.meta.exercise.ocena);
    loop.finish('reset'); // sesja zakończona – ocena nie jest liczona ponownie
    expect(loop.log.meta.exercise.ocena.krokow).toBe(300);
  });

  it('każda droga końca sesji: reset, zmiana ustawień, zamknięcie karty (FlightSession) i rozbicie (pętla sama)', () => {
    for (const przyczyna of ['reset', 'zmiana-ustawien', 'zamkniecie-karty']) {
      const s = new FlightSession({ profiles: PROFILES });
      s.start(sessionStartOptions({ profileId: 'm4t', flightCategory: 'otwarta', seed: 3, ocenaFn }));
      for (let t = 0; t < 200; t++) s.stepTick({ throttle: 1 });
      s.finish({ savedAt: null, przyczyna });
      expect(s.logs[0].meta.exercise.ocena).toMatchObject({ wersja: 1, przyczyna });
    }
    const { loop } = flyNorth(6, { ocenaFn });
    expect(loop.log.end.przyczyna).toBe('rozbicie');
    expect(loop.log.meta.exercise.ocena).toMatchObject({ wersja: 1, przyczyna: 'rozbicie', krokow: loop.log.end.tick });
  });

  it('ocena nie zmienia skrótów, zdarzeń ani próbek; odtworzenie dziennika z oceną – te same skróty', () => {
    const fly = (fn) => {
      const loop = new SimLoop({ ...base, ocenaFn: fn });
      for (let t = 0; t < 400; t++) loop.stepTick({ throttle: t < 200 ? 1 : 0, pitch: t > 250 ? 1 : 0 });
      loop.finish();
      return loop;
    };
    const a = fly(null), b = fly(ocenaFn);
    expect(b.log.end).toEqual(a.log.end);
    expect(b.hash()).toBe(a.hash());
    expect(b.log.samples).toEqual(a.log.samples);
    expect(b.log.events).toEqual(a.log.events);
    const r = replay(importLog(exportLog(b.log)), { profiles: PROFILES });
    expect(r.mismatches).toEqual([]);
    expect(r.finalHash).toBe(b.log.end.hash);
    expect(r.loop.log.meta.exercise.ocena).toBeNull(); // odtworzenie bez funkcji oceny – ocena nie jest częścią odtworzenia
    const r2 = replay(importLog(exportLog(b.log)), { profiles: PROFILES, ocenaFn });
    expect(r2.finalHash).toBe(b.log.end.hash);
    expect(r2.loop.log.meta.exercise.ocena).toEqual(b.log.meta.exercise.ocena); // przeliczona z odtworzenia – ta sama
  });

  it('błąd albo zły wynik funkcji oceny nie blokuje końca sesji (ocena null, opis w ocenaBlad)', () => {
    const boom = new SimLoop({ ...base, ocenaFn: () => { throw new Error('awaria miar'); } });
    boom.stepTick({});
    expect(boom.finish('reset')).toMatchObject({ przyczyna: 'reset' });
    expect(boom.finished).toBe(true);
    expect(boom.log.meta.exercise.ocena).toBeNull();
    expect(boom.ocenaBlad).toBe('awaria miar');
    const wrong = new SimLoop({ ...base, ocenaFn: () => ({ miary: 1 }) });
    wrong.finish();
    expect(wrong.log.meta.exercise.ocena).toBeNull();
    expect(wrong.ocenaBlad).toMatch(/wersja/);
    const fn = new SimLoop({ ...base, ocenaFn: () => ({ wersja: 1, f: () => 1 }) }); // nie do sklonowania
    fn.finish();
    expect(fn.log.meta.exercise.ocena).toBeNull();
    expect(fn.ocenaBlad).not.toBeNull();
    const { loop } = flyNorth(6, { ocenaFn: () => { throw new Error('x'); } }); // rozbicie z błędną oceną – sesja i tak kończy się
    expect(loop.finished).toBe(true);
    expect(loop.log.end.przyczyna).toBe('rozbicie');
  });
});

// ---------- onStep w replay() ----------
describe('replay(): onStep po każdym kroku (tylko odczyt)', () => {
  it('wywołany raz na krok, z bieżącym numerem kroku; skróty bez zmian', () => {
    const loop = new SimLoop(base);
    for (let t = 0; t < 500; t++) loop.stepTick({ throttle: t < 200 ? 1 : 0, roll: t > 300 ? 1 : 0 });
    loop.finish();
    const log = importLog(exportLog(loop.log));
    const plain = replay(log, { profiles: PROFILES });
    const ticks = [];
    const ys = [];
    const r = replay(log, { profiles: PROFILES, onStep: (l, k) => { ticks.push(k); expect(l.tick).toBe(k); ys.push(l.model.pos.y); } });
    expect(ticks).toEqual(Array.from({ length: 500 }, (_, i) => i + 1));
    expect(ys.at(-1)).toBe(loop.model.pos.y);
    expect(r.finalHash).toBe(plain.finalHash);
    expect(r.finalHash).toBe(loop.log.end.hash);
    expect(r.mismatches).toEqual([]);
    expect(r.loop.log.samples).toEqual(plain.loop.log.samples);
  });

  it('po rozbiciu ostatnie wywołanie w kroku rozbicia', () => {
    const { loop } = flyNorth(6);
    const ticks = [];
    replay(importLog(exportLog(loop.log)), { profiles: PROFILES, world: areaCollisionWorld(TRAINING), onStep: (l, k) => ticks.push(k) });
    expect(ticks.at(-1)).toBe(loop.log.end.tick);
  });
});

// ---------- dane obszaru szkoleniowego i położenia K1–K6 ----------
describe('obszar szkoleniowy – dane i położenia pachołków (ILUSTRACYJNE)', () => {
  it('opis obszaru: id, nazwa, napis źródła z komunikaty.md, H = (0, 0), bez warstw, plik pachołków', () => {
    const a = AREAS[TRAINING];
    expect(a).toMatchObject({ schemat: 1, id: TRAINING, namePl: 'Obszar szkoleniowy (pachołki)', anchor: null, layers: [], przeszkodyPlik: 'src/areas/szkoleniowy-pacholki.json' });
    expect(a.takeoffPoints[0].pos).toEqual({ x: 0, z: 0 });
    expect(sourceNotice(a)).toBe('Obszar szkoleniowy – bez danych GUGiK');
    expect(areaLabel(TRAINING)).toBe('Obszar szkoleniowy (pachołki)');
    const katalog = read('docs/wiedza/komunikaty.md');
    expect(katalog).toContain('| napis źródła w obszarze szkoleniowym | „Obszar szkoleniowy – bez danych GUGiK” |');
    expect(katalog).toContain('| lista „Obszar” – pozycja | „Obszar szkoleniowy (pachołki)” |');
  });

  it('plik pachołków: parametry układu (bok 20 m, 5 m od H, odsunięcie K5/K6 5 m) i pachołek 0,5 m, 0,30 × 0,30 m, r 0,03 m – oznaczone ILUSTRACYJNE', () => {
    expect(pacholki.uklad).toMatchObject({ bokM: 20, odlegloscOdHM: 5, odsuniecieSrodkowychM: 5, status: 'ilustracyjne' });
    expect(pacholki.pacholek).toMatchObject({ typ: 'pacholek', wysokosc: 0.5, podstawa: { x: 0.3, z: 0.3 }, promienGora: 0.03, status: 'ilustracyjne' });
    expect(pacholki.stanPomiaru).toMatch(/^ILUSTRACYJNE/);
    expect(pacholki.pacholki.map((p) => p.id)).toEqual(CONE_IDS);
    expect(pacholki.pacholki.every((p) => p.x === undefined && p.z === undefined)).toBe(true); // do pomiaru – z parametrów
  });

  it('położenia K1–K6 z parametrów: K1 (−10, −5), K2 (−10, −25), K3 (10, −25), K4 (10, −5), K5 (0, −10), K6 (0, −20)', () => {
    const p = conePositions(pacholki);
    expect(p).toEqual([
      { id: 'K1', x: -10, z: -5, y0: 0 }, { id: 'K2', x: -10, z: -25, y0: 0 }, { id: 'K3', x: 10, z: -25, y0: 0 },
      { id: 'K4', x: 10, z: -5, y0: 0 }, { id: 'K5', x: 0, z: -10, y0: 0 }, { id: 'K6', x: 0, z: -20, y0: 0 },
    ]);
    for (const c of p) expect(Object.is(c.x, -0) || Object.is(c.z, -0)).toBe(false);
  });

  it('inne parametry – położenia z tych samych wzorów (kwadrat, H poza nim, K5/K6 na osi)', () => {
    const d = { ...pacholki, uklad: { bokM: 30, odlegloscOdHM: 4, odsuniecieSrodkowychM: 6 } };
    expect(Object.fromEntries(conePositions(d).map((c) => [c.id, [c.x, c.z]]))).toEqual({
      K1: [-15, -4], K2: [-15, -34], K3: [15, -34], K4: [15, -4], K5: [0, -13], K6: [0, -25],
    });
  });

  it('wariant z x, z wprost (pomiar w terenie): podane wartości obowiązują; pachołek spoza K1–K6 tylko z x, z', () => {
    const measured = structuredClone(pacholki);
    measured.pacholki[1] = { ...measured.pacholki[1], x: -10.4, z: -24.6 };
    measured.pacholki.push({ id: 'K7', x: 3, z: -2, y0: 0.1 });
    const p = conePositions(measured);
    expect(p[1]).toEqual({ id: 'K2', x: -10.4, z: -24.6, y0: 0 });
    expect(p[0]).toEqual({ id: 'K1', x: -10, z: -5, y0: 0 }); // reszta – z parametrów
    expect(p.at(-1)).toEqual({ id: 'K7', x: 3, z: -2, y0: 0.1 });
    // wszystkie wprost – parametry niepotrzebne
    const all = { ...pacholki, uklad: {}, pacholki: [{ id: 'K1', x: 1, z: 2 }, { id: 'K9', x: -1, z: -2 }] };
    expect(conePositions(all)).toEqual([{ id: 'K1', x: 1, z: 2, y0: 0 }, { id: 'K9', x: -1, z: -2, y0: 0 }]);
    expect(() => conePositions({ ...pacholki, pacholki: [{ id: 'K8' }] })).toThrow(/K8: brak położenia/);
    expect(() => conePositions({ ...pacholki, uklad: {}, pacholki: [{ id: 'K1' }] })).toThrow(/K1: brak parametrów układu/);
  });

  it('kształt `pacholek` → prostopadłościan opisany: podstawa × wysokość; plik bez drzew', () => {
    const boxes = testAreaBoxes(trainingAreaObjects(pacholki));
    expect(boxes).toHaveLength(6);
    expect(boxes.find((b) => b.id === 'K5')).toEqual({ id: 'K5', rodzaj: 'pacholek', minX: -0.15, minY: 0, minZ: -10.15, maxX: 0.15, maxY: 0.5, maxZ: -9.85 });
    expect(boxes.find((b) => b.id === 'K3')).toMatchObject({ minX: 9.85, maxX: 10.15, minZ: -25.15, maxZ: -24.85, maxY: 0.5 });
    expect(testAreaBoxes({ obiekty: [] })).toEqual([]); // bez `drzewa` i `drzewo`
    expect(() => trainingAreaObjects({ ...pacholki, pacholek: { typ: 'walec' } })).toThrow(/kształtu pachołka/);
  });
});

// ---------- świat kolizji z zewnątrz ----------
describe('świat kolizji obszaru szkoleniowego (z zewnątrz, areaCollisionWorld)', () => {
  it('jedna funkcja dla aplikacji i Node: szkoleniowy – płaska ziemia y = 0 i 6 pachołków; testowy – null (rdzeń); obszar 1 bez danych – błąd', () => {
    const w = areaCollisionWorld(TRAINING);
    expect(w.kind).toBe('plaszczyzna');
    expect(w.boxes.map((b) => b.id)).toEqual(CONE_IDS);
    expect(w.ground(5, -7, {})).toEqual({ y: 0, nx: 0, ny: 1, nz: 0 });
    expect(w.boxes).toEqual(trainingAreaWorld(pacholki).boxes);
    expect(areaCollisionWorld(TEST_AREA_ID)).toBeNull();
    expect(() => areaCollisionWorld('przybyslawice')).toThrow(/wymaga wczytanych danych/);
    expect(() => areaCollisionWorld('nieznany')).toThrow(/Nieznany obszar/);
    const app = read('src/sim/app.js');
    expect(app).toContain('areaCollisionWorld(areaId, areaData)');
    expect(app).not.toMatch(/collisionWorldOf\(/);
    expect(read('src/sim/core/loop.js')).not.toMatch(/szkoleniow/); // collisionWorldFor bez zmian – obszaru nie zna
  });

  it('rdzeń bez świata dla obszaru szkoleniowego – wyjątek (odtworzenie nie przejdzie po cichu na pustej płaszczyźnie)', () => {
    expect(() => collisionWorldFor(TRAINING)).toThrow(/Brak świata kolizji dla obszaru „szkoleniowy”/);
    const { loop } = flyNorth(30);
    expect(() => replay(importLog(exportLog(loop.log)), { profiles: PROFILES })).toThrow(/Brak świata kolizji/);
  });

  it('uderzenie w pachołek K5 nisko (0,28 m) – rozbicie „obiekt”, `obiekt: "K5"` tylko w danych zdarzenia', () => {
    const { loop } = flyNorth(6);
    const ev = loop.log.events;
    const crash = ev.find((e) => e.type === 'lot.rozbicie');
    expect(crash.data.przyczyna).toBe('obiekt');
    expect(crash.data.obiekt).toBe('K5');
    expect(crash.data.miejsce.x).toBe(0);
    expect(crash.data.miejsce.z).toBeGreaterThan(-10);
    expect(crash.data.miejsce.z).toBeLessThan(-9.85 + 0.3843);
    expect(loop.model.crash).not.toHaveProperty('obiekt');
    expect(Object.keys(loop.model.crash).sort()).toEqual(['miejsce', 'predkosc', 'przyczyna']);
    expect(loop.snapshot().model.crash).not.toHaveProperty('obiekt');
    expect(loop.log.end.przyczyna).toBe('rozbicie');
    expect(ev.at(-1)).toMatchObject({ type: 'sesja.koniec', t: crash.t });
  });

  it('przelot nad K5 i K6 (najniżej ok. 0,81 m – kula 0,38 m nad wierzchołkiem 0,5 m) – bez kontaktu', () => {
    const { loop, minY } = flyNorth(15);
    expect(minY).toBeGreaterThan(0.5);
    expect(minY).toBeLessThan(1);
    expect(loop.log.events.some((e) => e.type === 'lot.rozbicie')).toBe(false);
    expect(loop.model.pos.z).toBeLessThan(-25); // za dalszą krawędzią kwadratu – nad K5 i K6 (x = 0)
    expect(loop.model.pos.x).toBe(0);
    expect(loop.log.end.przyczyna).toBe('reset');
  });

  it('obszar testowy: rozbicie o budynek (60, −90) – identyfikator z pliku przeszkód w zdarzeniu', () => {
    const loop = new SimLoop({ ...base, switchPos: 'S' });
    let n = 0;
    // w górę na kilka metrów, na północ do z = −90, potem na wschód w ścianę budynku (x od 47,5 m)
    while (!loop.finished && n < 20000) { loop.stepTick(n < 150 ? { throttle: 1 } : loop.model.pos.z > -90 ? { pitch: 1 } : { roll: 1 }); n++; }
    const crash = loop.log.events.find((e) => e.type === 'lot.rozbicie');
    expect(crash.data.przyczyna).toBe('obiekt');
    expect(crash.data.obiekt).toBe('budynek');
    expect(loop.model.crash).not.toHaveProperty('obiekt');
  });
});

// ---------- sumy SHA-256 plików obiektów ----------
describe('suma SHA-256 pliku obiektów (meta.przeszkodySha256)', () => {
  it('import ?raw = bajty pliku z dysku: suma z Web Crypto = suma z node:crypto; dane = JSON.parse tego samego tekstu', async () => {
    for (const [id, f] of [[TEST_AREA_ID, 'src/areas/test-1x1-przeszkody.json'], [TRAINING, 'src/areas/szkoleniowy-pacholki.json']]) {
      expect(OBJECT_FILES[id].file).toBe(f);
      expect(OBJECT_FILES[id].text).toBe(read(f));
      expect(OBJECT_FILES[id].data).toEqual(JSON.parse(read(f)));
      expect(await objectFileSha256(id)).toBe(fileSha(f));
      expect(OBJECT_FILES[id].text).not.toContain('\r'); // eol=lf
    }
    expect(await objectFileSha256('przybyslawice')).toBeNull();
    expect(hasObjectFile('przybyslawice')).toBe(false);
    expect(await objectFilesSha256()).toEqual({ [TEST_AREA_ID]: fileSha('src/areas/test-1x1-przeszkody.json'), [TRAINING]: fileSha('src/areas/szkoleniowy-pacholki.json') });
  });

  it('plik przeszkód obszaru testowego – ten sam obiekt co import w rdzeniu (treść bez zmian)', async () => {
    const core = (await import('../src/areas/test-1x1-przeszkody.json')).default;
    expect(OBJECT_FILES[TEST_AREA_ID].data).toEqual(core);
  });

  it('.gitattributes: eol=lf dla src/areas/*.json', () => {
    expect(read('.gitattributes')).toMatch(/^src\/areas\/\*\.json text eol=lf$/m);
  });

  it('porównanie: zgodna – null; niezgodna i brak w dzienniku – komunikat z komunikaty.md; obszar bez pliku – null w dzienniku', async () => {
    for (const id of [TEST_AREA_ID, TRAINING]) {
      const sum = await objectFileSha256(id);
      expect(objectShaMismatch(id, sum, sum)).toBeNull();
      expect(objectShaMismatch(id, '0'.repeat(64), sum)).toBe(
        `Niezgodna suma SHA-256 pliku obiektów obszaru: dziennik podaje ${'0'.repeat(64)}, plik ma ${sum}. Dziennika nie można odtworzyć na tych danych.`,
      );
      expect(objectShaMismatch(id, null, sum)).toBe(msgObjectShaMismatch(null, sum));
      expect(objectShaMismatch(id, null, sum)).toMatch(/dziennik podaje brak, plik ma [0-9a-f]{64}\./);
    }
    expect(objectShaMismatch('przybyslawice', null, null)).toBeNull();
    expect(objectShaMismatch('przybyslawice', 'a'.repeat(64), null)).toMatch(/plik ma brak/);
    // szablon z katalogu komunikatów
    expect(read('docs/wiedza/komunikaty.md')).toContain('„Niezgodna suma SHA-256 pliku obiektów obszaru: dziennik podaje {suma}, plik ma {suma}. Dziennika nie można odtworzyć na tych danych.”');
  });

  it('sesja w obszarze testowym: suma w nagłówku (przez FlightSession, session.js bez zmian), zgodna z plikiem', async () => {
    const sum = await objectFileSha256(TEST_AREA_ID);
    const s = new FlightSession({ profiles: PROFILES });
    s.start(sessionStartOptions({ profileId: 'm4t', flightCategory: 'otwarta', seed: 4, przeszkodySha256: sum }));
    for (let t = 0; t < 200; t++) s.stepTick({ throttle: 1 });
    s.finish({ savedAt: null, przyczyna: 'reset' });
    const back = importLog(s.logJson(0));
    expect(back.meta.przeszkodySha256).toBe(sum);
    expect(objectShaMismatch(back.meta.exercise.areaId, back.meta.przeszkodySha256, sum)).toBeNull();
  });
});

// ---------- zapis → odtworzenie w obszarze szkoleniowym ----------
describe('obszar szkoleniowy: zapis → sprawdzenie sumy → odtworzenie bit w bit', () => {
  for (const [nazwa, up, przyczyna] of [['z rozbiciem o K5', 6, 'rozbicie'], ['przelot nad pachołkami', 15, 'reset']]) {
    it(nazwa, async () => {
      const sum = await objectFileSha256(TRAINING);
      const { loop } = flyNorth(up, { przeszkodySha256: sum, seed: 11 });
      const back = importLog(exportLog(loop.log, { savedAt: '2026-12-05T12:00:00.000Z' }));
      expect(back.meta.przeszkodySha256).toBe(sum);
      expect(back.meta.exercise.areaId).toBe(TRAINING);
      expect(objectShaMismatch(TRAINING, back.meta.przeszkodySha256, sum)).toBeNull();
      const r = replay(back, { profiles: PROFILES, world: areaCollisionWorld(TRAINING) });
      expect(r.mismatches).toEqual([]);
      expect(r.finalHash).toBe(loop.log.end.hash);
      expect(r.loop.log.end).toEqual(loop.log.end);
      expect(r.loop.log.end.przyczyna).toBe(przyczyna);
      expect(r.loop.log.events).toEqual(loop.log.events);
      expect(r.loop.log.samples).toEqual(loop.log.samples);
      expect(r.loop.log.meta.przeszkodySha256).toBe(sum);
    });
  }

  it('dziennik z inną sumą albo bez sumy – odrzucony przed odtworzeniem', async () => {
    const sum = await objectFileSha256(TRAINING);
    const { loop } = flyNorth(15, { przeszkodySha256: sum });
    const other = JSON.parse(exportLog(loop.log));
    other.meta.przeszkodySha256 = 'e'.repeat(64);
    const o = importLog(JSON.stringify(other));
    expect(objectShaMismatch(TRAINING, o.meta.przeszkodySha256, sum)).toMatch(/^Niezgodna suma SHA-256 pliku obiektów obszaru: dziennik podaje e{64}/);
    other.meta.przeszkodySha256 = null;
    expect(objectShaMismatch(TRAINING, importLog(JSON.stringify(other)).meta.przeszkodySha256, sum)).toMatch(/dziennik podaje brak/);
  });

  it('zmieniony rozstaw (inne dane pachołków) – inna suma; świat z innych danych – inne położenia', async () => {
    const changed = OBJECT_FILES[TRAINING].text.replace('"bokM": 20', '"bokM": 22');
    expect(changed).not.toBe(OBJECT_FILES[TRAINING].text);
    const { sha256Text } = await import('../src/areas/loader.js');
    expect(await sha256Text(changed)).not.toBe(await objectFileSha256(TRAINING));
    const w = areaCollisionWorld(TRAINING, null, { [TRAINING]: { data: JSON.parse(changed) } });
    expect(w.boxes.find((b) => b.id === 'K1').minX).toBeCloseTo(-11.15, 12);
  });
});

// ---------- obszar szkoleniowy odkryty (etap 2); mechanizm ukrywania zostaje ----------
describe('obszar szkoleniowy na liście od P17 etapu 2', () => {
  it('na liście „Obszar”, bez dopisku; HIDDEN_AREAS i IN_PREPARATION puste', () => {
    expect([...HIDDEN_AREAS]).toEqual([]);
    expect([...IN_PREPARATION]).toEqual([]);
    expect(areaOptions().map((o) => o.id)).toEqual([TEST_AREA_ID, 'przybyslawice', TRAINING]);
    expect(areaOptions().at(-1)).toEqual({ id: TRAINING, inPreparation: false, text: 'Obszar szkoleniowy (pachołki)' });
    expect(sourceNotice(AREAS[TRAINING])).toBe('Obszar szkoleniowy – bez danych GUGiK');
  });

  it('?obszar=szkoleniowy i zapis w localStorage – przyjmowane', () => {
    expect(resolveInitialArea({ search: '?obszar=szkoleniowy', stored: 'przybyslawice' })).toEqual({ id: TRAINING, from: 'adres', warnings: [] });
    expect(resolveInitialArea({ stored: TRAINING })).toMatchObject({ id: TRAINING, from: 'zapis' });
  });

  it('wybór z listy – zmiana bez ładowania danych; w locie – bez zmiany', async () => {
    expect(await selectArea({ requestedId: TRAINING, currentId: TEST_AREA_ID, canChange: true })).toMatchObject({ changed: true, id: TRAINING, data: null, message: null });
    expect(await selectArea({ requestedId: TRAINING, currentId: TEST_AREA_ID, canChange: false })).toMatchObject({ changed: false, reason: 'w-locie' });
  });

  it('mechanizm HIDDEN_AREAS nadal działa (obszar chwilowo ukryty w teście)', async () => {
    HIDDEN_AREAS.add(TRAINING);
    try {
      expect(areaOptions().map((o) => o.id)).toEqual([TEST_AREA_ID, 'przybyslawice']);
      const fromUrl = resolveInitialArea({ search: '?obszar=szkoleniowy' });
      expect(fromUrl.id).toBe(TEST_AREA_ID);
      expect(fromUrl.warnings).toHaveLength(1);
      expect(resolveInitialArea({ stored: TRAINING })).toMatchObject({ id: TEST_AREA_ID, from: 'domyślny' });
      expect(await selectArea({ requestedId: TRAINING, currentId: TEST_AREA_ID, canChange: true })).toMatchObject({ changed: false, reason: 'ukryty' });
    } finally {
      HIDDEN_AREAS.delete(TRAINING);
    }
  });
});

// ---------- SIM_PATHS ----------
describe('SIM_PATHS w P17 etapie 1', () => {
  it('pliki obszaru szkoleniowego i areaSelect.js / loader.js poza SIM_PATHS; terrain.js, flightModel.js i rdzeń – w', () => {
    for (const f of ['src/areas/szkoleniowy.json', 'src/areas/szkoleniowy-pacholki.json', 'src/areas/loader.js', 'src/sim/areaSelect.js']) {
      expect(SIM_PATHS.some((p) => f === p || f.startsWith(`${p}/`)), f).toBe(false);
    }
    for (const f of ['src/sim/terrain.js', 'src/sim/flightModel.js', 'src/areas/test-1x1-przeszkody.json']) expect(SIM_PATHS).toContain(f);
  });
});
