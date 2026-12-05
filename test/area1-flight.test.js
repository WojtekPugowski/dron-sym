// P5 etap 4B – lot w obszarze 1 na prawdziwych danych (pomijany z ostrzeżeniem bez plików w public/obszary/przybyslawice/):
// dane jak w aplikacji (loadAreaData: rozmiar + SHA-256), świat kolizji collisionWorldOf, dziennik formatu 4 (pola formatu 3) z sumami
// SHA-256, zapis → odtworzenie z rozbiciem; lądowanie na lądowisku bez zwalniania – bez rozbicia; niezgodne sumy – odrzucenie.
import { describe, it, expect, beforeAll } from 'vitest';
import { PROFILES } from '../src/profiles.js';
import { FlightSession } from '../src/sim/session.js';
import { FlightModel, DT } from '../src/sim/flightModel.js';
import { exportLog, importLog } from '../src/sim/core/flightLog.js';
import { replay } from '../src/sim/core/loop.js';
import { AREAS } from '../src/areas/loader.js';
import { collisionWorldOf, areaShaMismatch } from '../src/sim/areaSelect.js';
import { missingAreaFiles, loadAreaFromPublic, msgNoAreaFiles } from './helpers/area-files.js';

const area = AREAS.przybyslawice;
const missing = missingAreaFiles(area);
if (missing.length) console.warn(`[area1-flight] OSTRZEŻENIE: test pominięty – ${msgNoAreaFiles(area.id, missing)}`);

describe.skipIf(missing.length > 0)('obszar 1 – lot z kolizjami na danych GUGiK', () => {
  let data, world;
  beforeAll(async () => {
    data = await loadAreaFromPublic(area);
    world = collisionWorldOf(data);
    console.log(`[area1-flight] SHA-256 obu siatek (2 × 25 MB) przy ładowaniu: ${data.sha256Ms.toFixed(1)} ms (Node)`);
  });
  const session = (seed, profileId = 'm4t') => {
    const s = new FlightSession({ profiles: PROFILES });
    s.start({ profileId, flightCategory: 'otwarta', seed, switchPos: 'S', areaId: area.id, world, areaSha256: data.sha256, controller: 'klawiatura' });
    return s;
  };
  /** Kroki z wejściem `input(n, model)` do rozbicia, warunku `until` albo limitu. */
  const fly = (s, input, until = () => false, max = 20000) => {
    let n = 0;
    while (s.running && n < max && !until(s.loop.model, n)) { s.stepTick(input(n, s.loop.model)); n++; }
    return n;
  };

  it('sumy SHA-256 z ładowania = opis obszaru; nagłówek dziennika ma te sumy', () => {
    const layer = (k) => area.layers.find((l) => l.kind === k && (k !== 'nmt' || l.resolutionM === 1));
    expect(data.sha256).toEqual({ nmt: layer('nmt').sha256, obstacles: layer('nmpt').sha256 });
    expect(session(1).loop.log.meta.areaSha256).toEqual(data.sha256);
  });

  it('start i lądowanie na lądowisku bez zwalniania (pełne opadanie S) – przyziemienie, bez rozbicia', () => {
    const s = session(2);
    fly(s, () => ({ throttle: 1 }), (m) => m.pos.y >= 15);
    expect(s.loop.model.landed).toBe(false);
    fly(s, () => ({ throttle: -1 }), (m) => m.landed, 3000);
    expect(s.loop.model.crash).toBeNull();
    expect(s.loop.model.landed).toBe(true);
    expect(Math.abs(s.loop.model.pos.y)).toBeLessThan(1e-9); // lądowisko płaskie na wysokości startu
  });

  it('lot na 2 m na południe, potem na wschód (obiekty NMPT − NMT od ok. 4,6 m E) – rozbicie „obiekt”, zapis → odtworzenie bit w bit', () => {
    const s = session(3);
    // „4T” S: w górę na 2 m, potem 3,5 m na południe (pitch −1, wsteczny), potem na wschód (roll +1)
    fly(s, () => ({ throttle: 1 }), (m) => m.pos.y >= 2);
    fly(s, () => ({ pitch: -0.3 }), (m) => m.pos.z >= 3.5, 2000);
    fly(s, () => ({ roll: 0.5 }));
    const log = s.logs[0];
    expect(s.running).toBe(false);
    const crash = log.events.find((e) => e.type === 'lot.rozbicie');
    expect(crash.data.przyczyna).toBe('obiekt');
    expect(crash.data.miejsce.x).toBeGreaterThan(4.62 - 0.3843 - 0.2);
    expect(crash.data.miejsce.x).toBeLessThan(4.62); // ściana komórek od x 4,62 m (układ symulacji), kula 0,3843 m
    expect(log.end.przyczyna).toBe('rozbicie');
    const back = importLog(exportLog(log, { savedAt: '2026-11-27T12:00:00.000Z' }));
    expect(areaShaMismatch(back.meta.areaSha256, data.sha256)).toBeNull();
    const r = replay(back, { profiles: PROFILES, world });
    expect(r.mismatches).toEqual([]);
    expect(r.finalHash).toBe(log.end.hash);
    expect(r.loop.log.end).toEqual(log.end);
    const { obiekt, ...bez } = crash.data; // format 4: identyfikator obiektu (komórka NMPT − NMT) tylko w zdarzeniu
    expect(obiekt).toMatch(/^komorka-\d+-\d+$/);
    expect(r.loop.model.crash).toEqual(bez);
    expect(r.loop.log.events.find((e) => e.type === 'lot.rozbicie').data.obiekt).toBe(obiekt);
    console.log(`[area1-flight] rozbicie: krok ${crash.t}, miejsce x ${crash.data.miejsce.x.toFixed(3)}, z ${crash.data.miejsce.z.toFixed(3)}, próbek ${log.samples.length}`);
  });

  it('stok bez drzew (docs/test-reczny.md, P5-10a): z (534, −228) nisko na południe – rozbicie „teren”, składowa normalna > próg', () => {
    for (const id of ['m4t', 'mini4pro']) {
      const g = world.ground(534.1, -227.5, {}).y;
      const m = new FlightModel({ profile: PROFILES[id], mode: 'S', world, home: { x: 534.1, y: g, z: -227.5 }, homeHeading: 180 });
      let n = 0;
      while (m.pos.y < g + 1.5 && n < 2000) { m.step({ throttle: 1 }, DT); n++; }
      while (!m.crash && n < 3000) { m.step({ pitch: 1 }, DT); n++; }
      expect(m.crash?.przyczyna, id).toBe('teren');
      expect(m.crash.predkosc.normalna).toBeGreaterThan(PROFILES[id].collision.progTerenuMs);
      expect(m.crash.miejsce.z).toBeGreaterThan(-206);
      expect(m.crash.miejsce.z).toBeLessThan(-200);
    }
  });

  it('niezgodne sumy SHA-256 dziennika i plików – odrzucenie z komunikatem', () => {
    const other = { nmt: '0'.repeat(64), obstacles: data.sha256.obstacles };
    expect(areaShaMismatch(other, data.sha256)).toMatch(/^Dziennik odrzucony: sumy SHA-256 danych obszaru w dzienniku \(NMT 1 m 0{64},/);
    expect(areaShaMismatch(null, data.sha256)).toMatch(/w dzienniku \(brak\)/);
  });
});
