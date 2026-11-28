// Scenariusze lotu P5-7…P5-10 (src/scenarios/p5.js, 28.11.2026) na danych obszaru 1 – pomijane z ostrzeżeniem bez plików
// w public/obszary/przybyslawice/ (jak test/area1-flight.test.js). Każdy scenariusz: ziarno 1, sesja startowana jak
// w aplikacji (src/sim/app.js – startSession: przełącznik w N, pozycja F „A”, gimbal „rate”, bez akcesoriów i zmienionych
// parametrów, kontroler „klawiatura”), wartości oczekiwane z docs/test-reczny.md (kolumna „Oczekiwany wynik”), zapis →
// odtworzenie (replay) bit w bit. Wypisuje wynik i skrót końcowy – do porównania z __sim.scenariusz.uruchom(…) w Chrome.
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { PROFILES } from '../src/profiles.js';
import { FlightSession, sessionStartOptions } from '../src/sim/session.js';
import { exportLog, importLog } from '../src/sim/core/flightLog.js';
import { replay } from '../src/sim/core/loop.js';
import { AREAS } from '../src/areas/loader.js';
import { collisionWorldOf } from '../src/sim/areaSelect.js';
import { createTerrainConsole } from '../src/sim/terrainConsole.js';
import { SIM_PATHS } from '../tools/model-revision.mjs';
import { SCENARIOS_P5, findScenario, scenarioList, PRZELOT_Y } from '../src/scenarios/p5.js';
import { ScenarioRun, runToEnd } from '../src/scenarios/autopilot.js';
import { missingAreaFiles, loadAreaFromPublic, msgNoAreaFiles } from './helpers/area-files.js';

const SEED = 1;
const stripJs = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const scenarioFiles = readdirSync('src/scenarios').map((f) => `src/scenarios/${f}`);

describe('scenariusze – zasady (bez danych)', () => {
  it('src/scenarios poza SIM_PATHS (rewizja modelu bez zmian)', () => {
    for (const f of scenarioFiles) expect(SIM_PATHS.some((p) => f === p || f.startsWith(`${p}/`)), f).toBe(false);
  });
  for (const f of scenarioFiles) {
    it(`${f}: deterministycznie – bez Math.random, zegara, DOM i funkcji Math poza sqrt / abs / min / max`, () => {
      const code = stripJs(readFileSync(f, 'utf8'));
      expect(code).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|document\.|window\.|\*\*/);
      const used = [...new Set(code.match(/Math\.[a-zA-Z]+/g) ?? [])];
      expect(used.filter((m) => !['Math.sqrt', 'Math.abs', 'Math.min', 'Math.max', 'Math.PI', 'Math.round'].includes(m))).toEqual([]);
    });
  }
  it('lista: identyfikatory P5-7a…P5-10c, każdy z obszarem, profilem i opisem', () => {
    expect(scenarioList().map((s) => s.id)).toEqual(['P5-7a', 'P5-7b', 'P5-8', 'P5-9', 'P5-10a', 'P5-10b', 'P5-10c']);
    for (const s of scenarioList()) {
      expect(AREAS[s.obszar], s.id).toBeTruthy();
      expect(PROFILES[s.profil], s.id).toBeTruthy();
      expect(s.opis.length, s.id).toBeGreaterThan(10);
    }
    expect(findScenario('p5-10a').id).toBe('P5-10a');
    expect(findScenario('X')).toBeNull();
  });
});

const area = AREAS.przybyslawice;
const missing = missingAreaFiles(area);
if (missing.length) console.warn(`[scenarios-p5] OSTRZEŻENIE: test pominięty – ${msgNoAreaFiles(area.id, missing)}`);

describe.skipIf(missing.length > 0)('scenariusze P5-7…P5-10 na danych obszaru 1 (ziarno 1)', () => {
  let data, world, terrain;
  beforeAll(async () => {
    data = await loadAreaFromPublic(area);
    world = collisionWorldOf(data);
  });

  /** Sesja jak w aplikacji (app.js – startSession, wartości domyślne ustawień) i wykonanie scenariusza do końca. */
  function run(id) {
    const scn = findScenario(id);
    const s = new FlightSession({ profiles: PROFILES });
    s.start(sessionStartOptions({
      profileId: scn.profil, flightCategory: 'otwarta', areaId: scn.obszar, seed: SEED, fPosition: 'A', gimbalMode: 'rate',
      withAccessories: false, params: undefined, world, areaSha256: data.sha256, controller: 'klawiatura',
    }));
    terrain = createTerrainConsole(data, () => s.loop.model.pos);
    const r = new ScenarioRun(scn, { session: s, world, teren: () => terrain });
    const wynik = runToEnd(r);
    // koniec sesji jak przycisk Reset (dziennik do session.logs), potem zapis → odtworzenie
    if (s.running) s.finish({ savedAt: '2026-11-28T12:00:00.000Z', przyczyna: 'reset' });
    const log = s.logs[0];
    const back = importLog(exportLog(log, { savedAt: '2026-11-28T12:00:00.000Z' }));
    const rp = replay(back, { profiles: PROFILES, world });
    console.log(`[scenarios-p5] ${id}: ${JSON.stringify(wynik)}`);
    console.log(`[scenarios-p5] ${id}: skrót końcowy ${wynik.skrotKoncowy}, kroków ${wynik.krokow}, ziarno ${wynik.ziarno}; dziennik: próbek ${log.samples.length}, koniec ${log.end.przyczyna}, skrót ${log.end.hash}`);
    return { wynik, log, rp, s };
  }
  const expectReplayed = ({ log, rp }) => {
    expect(rp.mismatches).toEqual([]);
    expect(rp.finalHash).toBe(log.end.hash);
    expect(rp.loop.log.end).toEqual(log.end);
    expect(log.meta.controller).toBe('klawiatura');
    expect(log.meta.init.switchPos).toBe('N'); // przełącznik przełącza scenariusz (settings), jak klawisze 1 / 2 / 3
    expect(log.settings.some((e) => e.key === 'switchPos')).toBe(true);
  };

  it(`wysokość przelotu ${PRZELOT_Y} m: ≥ 15 m nad najwyższym wierzchołkiem (teren + obiekty) w pasie ±8 m wzdłuż tras`, () => {
    const t = createTerrainConsole(data, () => ({ x: 0, y: 0, z: 0 }));
    let top = -Infinity;
    for (const [bx, bz] of [[863, -288], [534, -201], [534.1, -227.5], [534, -206]]) {
      const L = Math.sqrt(bx * bx + bz * bz);
      for (let d = 0; d <= L; d += 4) {
        const x = (bx * d) / L, z = (bz * d) / L;
        const o = t.highestObstacleWithin(8, x, z);
        top = Math.max(top, t.heightAt(x, z), o ? o.wierzchY : -Infinity);
      }
    }
    console.log(`[scenarios-p5] najwyższy wierzchołek na trasach: ${top.toFixed(2)} m nad startem; przelot ${PRZELOT_Y} m`);
    expect(PRZELOT_Y - top).toBeGreaterThan(15);
  });

  it('P5-7a: wznoszenie na 18 m, pełne opadanie – przyziemienie na lądowisku bez rozbicia, pos.y = 0', () => {
    const r = run('P5-7a');
    expect(r.wynik.stan).toBe('zakonczony');
    expect(r.wynik.rozbicie).toBeNull();
    expect(r.wynik.przyziemienie).toBe(true);
    expect(Math.abs(r.wynik.pozycja.y)).toBeLessThan(1e-9);
    expect(r.wynik.predkoscOpadania).toBeGreaterThan(7); // z 18 m opadanie nie dochodzi do pełnych 8 m/s (τ 0,8 s)
    expect(r.wynik.predkoscOpadania).toBeLessThan(PROFILES.m4t.collision.progTerenuMs);
    expectReplayed(r);
  });

  it('P5-7b: nad (863, −288) na ALT 30 m – distance ≈ 44,7 wobec agl ≈ 54,0; punkt kontrolny ≈ 11,3 wobec 20', () => {
    const r = run('P5-7b');
    expect(r.wynik.stan).toBe('zakonczony');
    expect(r.wynik.rozbicie).toBeNull();
    expect(Math.abs(r.wynik.alt - 30)).toBeLessThan(0.3);
    expect(Math.abs(r.wynik.agl - 54.0)).toBeLessThan(0.35);
    expect(Math.abs(r.wynik.odleglosc - 44.7)).toBeLessThan(0.35);
    expect(r.wynik.odleglosc).toBeLessThan(r.wynik.agl - 5); // przy uskoku wyraźnie mniej niż AGL
    expect(r.wynik.agl).toBeGreaterThan(r.wynik.alt); // nad doliną AGL > ALT
    expect(r.wynik.kontrolnyAgl).toBeCloseTo(20, 1);
    expect(Math.abs(r.wynik.kontrolnyOdleglosc - 11.3)).toBeLessThan(0.06);
    expectReplayed(r);
  });

  it('P5-8: przyziemienie na stoku przy (534, −201) bez rozbicia, bez ześlizgu po 3 s pełnego S, ponowny start', () => {
    const r = run('P5-8');
    expect(r.wynik.stan).toBe('zakonczony');
    expect(r.wynik.rozbicie).toBeNull();
    expect(r.wynik.przyziemienie).toBe(true);
    expect(r.wynik.bezZeslizgu).toBe(true);
    expect(r.wynik.pozycjaPo3s).toEqual(r.wynik.pozycjaPrzyziemienia);
    expect(r.wynik.wystartowal).toBe(true);
    expect(Math.abs(r.wynik.pozycjaPrzyziemienia.x - 534)).toBeLessThan(0.5);
    expect(Math.abs(r.wynik.pozycjaPrzyziemienia.z + 201)).toBeLessThan(0.5);
    expectReplayed(r);
  });

  it('P5-9: rozbicie „obiekt” na słupie 4,6 m E / 3,0 m S, środek kuli ok. 0,38 m od ściany, model zamrożony', () => {
    const r = run('P5-9');
    expect(r.wynik.stan).toBe('zakonczony');
    expect(r.wynik.rozbicie).toBe('obiekt');
    expect(r.wynik.miejsce.x).toBeGreaterThan(4.62 - 0.3843 - 0.2);
    expect(r.wynik.miejsce.x).toBeLessThan(4.62);
    expect(r.wynik.odlegloscOdSciany).toBeLessThanOrEqual(0.3843);
    expect(r.wynik.odlegloscOdSciany).toBeGreaterThan(0.3843 - 0.1);
    expect(r.wynik.zamrozony).toBe(true);
    expect(r.log.end.przyczyna).toBe('rozbicie');
    const ev = r.log.events.slice(-2).map((e) => e.type);
    expect(ev).toEqual(['lot.rozbicie', 'sesja.koniec']);
    expect(r.wynik.skrotKoncowy).toBe(r.log.end.hash);
    expectReplayed(r);
    expect(r.rp.loop.model.crash).toEqual(r.s.loop.model.crash);
  });

  it('P5-10a: z ziemi przy (534,1, −227,5) W do 1,5 m AGL, pełną prędkością na południe – rozbicie „teren”, ≈ 10,3 m/s', () => {
    const r = run('P5-10a');
    expect(r.wynik.stan).toBe('zakonczony');
    expect(r.wynik.przyczyna).toBe('teren');
    expect(r.wynik.predkoscNormalna).toBeGreaterThan(r.wynik.prog);
    expect(Math.abs(r.wynik.predkoscNormalna - 10.3)).toBeLessThan(0.15);
    expect(r.wynik.miejsce.z).toBeGreaterThan(-206);
    expect(r.wynik.miejsce.z).toBeLessThan(-200);
    expect(r.log.end.przyczyna).toBe('rozbicie');
    expect(r.wynik.skrotKoncowy).toBe(r.log.end.hash);
    expectReplayed(r);
  });

  it('P5-10b: wolne dotknięcie stoku w N z lekkim ruchem w stronę stoku – przyziemienie bez rozbicia', () => {
    const r = run('P5-10b');
    expect(r.wynik.stan).toBe('zakonczony');
    expect(r.wynik.rozbicie).toBeNull();
    expect(r.wynik.przyziemienie).toBe(true);
    expect(r.wynik.kontaktPredkosc.z).toBeGreaterThan(0.3); // ruch na południe (w stronę stoku) w chwili kontaktu
    expectReplayed(r);
  });

  it('P5-10c: „Mini4” z 20 m nad lądowiskiem, pełne opadanie – przyziemienie bez rozbicia (5 m/s < 6 m/s)', () => {
    const r = run('P5-10c');
    expect(r.wynik.stan).toBe('zakonczony');
    expect(r.wynik.rozbicie).toBeNull();
    expect(r.wynik.przyziemienie).toBe(true);
    expect(r.wynik.predkoscOpadania).toBeCloseTo(5, 1);
    expect(r.wynik.predkoscOpadania).toBeLessThan(r.wynik.prog);
    expect(r.wynik.prog).toBe(6);
    expectReplayed(r);
  });

  it('ten sam scenariusz dwa razy – ten sam skrót końcowy (determinizm)', () => {
    expect(run('P5-9').wynik.skrotKoncowy).toBe(run('P5-9').wynik.skrotKoncowy);
  });

  it('wszystkie scenariusze mają test', () => {
    expect(SCENARIOS_P5.length).toBe(7);
  });
});
