// Dziennik wzorcowy z Chrome (decyzja z 23.11.2026): odtworzenie w Node musi dać te same skróty co w przeglądarce.
// Wariant (a): przy innej rewizji modelu niż w dzienniku – test pominięty z ostrzeżeniem (po zmianie fizyki
// trzeba nagrać nowy wzorzec – docs/test-reczny.md, krok Z-6); przy zgodnej rewizji – pełne porównanie.
// Zgodność Chrome = Node bez wzorca pilnuje dodatkowo test/browser-math.test.js. Opis: test/fixtures/README.md.
// P5 etap 4B: wzorzec w formacie 2 (sprzed formatu 3) – test pominięty z ostrzeżeniem do nowego wzorca z kroku Z-6.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { PROFILES } from '../src/profiles.js';
import { importLog, LOG_FORMAT } from '../src/sim/core/flightLog.js';
import { replay } from '../src/sim/core/loop.js';
import { MODEL_REVISION } from '../src/sim/core/modelRevision.js';
import { gimbalFromLog, zoomFromLog } from '../src/sim/session.js';

export const FIXTURE = 'test/fixtures/dziennik-chrome.json';

/** Ostrzeżenie przy niezgodnej rewizji (null – rewizje zgodne). */
export function fixtureRevisionWarning(fixtureRevision, current = MODEL_REVISION) {
  return fixtureRevision === current
    ? null
    : `Dziennik wzorcowy z rewizji ${fixtureRevision}, model w rewizji ${current} – nagraj nowy wzorzec (docs/test-reczny.md, krok Z-6)`;
}

/** Ostrzeżenie przy starym formacie wzorca (null – format bieżący). P5 etap 4B: wzorzec formatu 2 czeka na krok Z-6. */
export function fixtureFormatWarning(format, current = LOG_FORMAT) {
  return format === current ? null : `format ${format} – czeka na nowy wzorzec Z-6 (dziennik formatu ${current}, docs/test-reczny.md)`;
}

// Format sprawdzany przed importLog: importLog odrzuca format 1 i 2 (wzorzec formatu 2 zostaje w pliku do kroku Z-6).
const raw = existsSync(FIXTURE) ? JSON.parse(readFileSync(FIXTURE, 'utf8')) : null;
const formatWarning = raw ? fixtureFormatWarning(raw.format) : null;
const log = raw && !formatWarning ? importLog(readFileSync(FIXTURE, 'utf8')) : null;
const warning = formatWarning ?? (log ? fixtureRevisionWarning(log.meta.modelRevision) : null);
if (warning) console.warn(`OSTRZEŻENIE: ${warning}`);

describe.skipIf(!raw)('dziennik wzorcowy z Chrome (test/fixtures)', () => {
  it.skipIf(!!warning)('odtworzenie w Node: skróty wszystkich próbek i skrót końcowy zgodne z nagraniem w Chrome', () => {
    const r = replay(log, { profiles: PROFILES });
    expect(r.warnings).toEqual([]);
    expect(log.samples.length).toBeGreaterThan(0);
    expect(r.mismatches).toEqual([]);
    expect(r.finalHash).toBe(log.end.hash);
    // widok kamery odtwarzalny z `inputs` (jak gimbal): kąt gimbala i powiększenie w zakresie profilu
    const p = PROFILES[log.meta.exercise.profileId];
    const g = gimbalFromLog(log);
    const z = zoomFromLog(log);
    console.log(`Wzorzec: kąt gimbala ${g}°, powiększenie ${z}×`);
    expect(g).toBeGreaterThanOrEqual(p.gimbalTilt[0]);
    expect(g).toBeLessThanOrEqual(p.gimbalTilt[1]);
    expect(z).toBeGreaterThanOrEqual(1);
    expect(z).toBeLessThanOrEqual(p.camera.zoomMax);
  });

  it('ostrzeżenie przy starym formacie wzorca – treść', () => {
    expect(fixtureFormatWarning(3, 3)).toBeNull();
    expect(fixtureFormatWarning(2, 3)).toBe('format 2 – czeka na nowy wzorzec Z-6 (dziennik formatu 3, docs/test-reczny.md)');
  });

  it('ostrzeżenie przy innej rewizji modelu – treść', () => {
    expect(fixtureRevisionWarning('0602bc3', '0602bc3')).toBeNull();
    expect(fixtureRevisionWarning('0602bc3', 'abc1234-dirty')).toBe(
      'Dziennik wzorcowy z rewizji 0602bc3, model w rewizji abc1234-dirty – nagraj nowy wzorzec (docs/test-reczny.md, krok Z-6)',
    );
  });
});
