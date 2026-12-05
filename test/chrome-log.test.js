// Dziennik wzorcowy z Chrome (decyzja z 23.11.2026): odtworzenie w Node musi dać te same skróty co w przeglądarce.
// Wariant (a): przy innej rewizji modelu niż w dzienniku – test pominięty z ostrzeżeniem (po zmianie fizyki
// trzeba nagrać nowy wzorzec – docs/test-reczny.md, krok Z-6); przy zgodnej rewizji – pełne porównanie.
// Zgodność Chrome = Node bez wzorca pilnuje dodatkowo test/browser-math.test.js. Opis: test/fixtures/README.md.
// Wzorzec w formacie 3 (Z-6, 28.11.2026, rewizja 2d33b0d, obszar testowy). Stary format wzorca – ostrzeżenie i pominięcie.
// P17 etap 1 (format 4): wzorzec formatu 3 przeniesiony do test/fixtures/dziennik-format3.json (test odrzucenia); do nowego
// Z-6 brak pliku – ostrzeżenie i pominięcie. Przed odtworzeniem – suma SHA-256 pliku obiektów obszaru (meta.przeszkodySha256)
// wobec pliku (objectShaMismatch, jak w aplikacji), świat kolizji – areaCollisionWorld (obszar testowy: null).
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { PROFILES } from '../src/profiles.js';
import { importLog, LOG_FORMAT } from '../src/sim/core/flightLog.js';
import { replay } from '../src/sim/core/loop.js';
import { MODEL_REVISION } from '../src/sim/core/modelRevision.js';
import { gimbalFromLog, zoomFromLog } from '../src/sim/session.js';
import { objectFileSha256 } from '../src/areas/loader.js';
import { objectShaMismatch, areaCollisionWorld } from '../src/sim/areaSelect.js';

export const FIXTURE = 'test/fixtures/dziennik-chrome.json';

/** Ostrzeżenie przy niezgodnej rewizji (null – rewizje zgodne). */
export function fixtureRevisionWarning(fixtureRevision, current = MODEL_REVISION) {
  return fixtureRevision === current
    ? null
    : `Dziennik wzorcowy z rewizji ${fixtureRevision}, model w rewizji ${current} – nagraj nowy wzorzec (docs/test-reczny.md, krok Z-6)`;
}

/** Ostrzeżenie przy braku pliku wzorca (P17 etap 1: wzorzec formatu 3 przeniesiony – czeka na nowy Z-6 w formacie 4). */
export const fixtureMissingWarning = (current = LOG_FORMAT) =>
  `brak wzorca ${FIXTURE} – czeka na nowy wzorzec Z-6 (dziennik formatu ${current}, docs/test-reczny.md)`;

/** Ostrzeżenie przy starym formacie wzorca (null – format bieżący). Wzorzec formatu 2 – do nagrania nowego (krok Z-6). */
export function fixtureFormatWarning(format, current = LOG_FORMAT) {
  return format === current ? null : `format ${format} – czeka na nowy wzorzec Z-6 (dziennik formatu ${current}, docs/test-reczny.md)`;
}

// Format sprawdzany przed importLog: importLog odrzuca format 1 i 2.
const raw = existsSync(FIXTURE) ? JSON.parse(readFileSync(FIXTURE, 'utf8')) : null;
const formatWarning = raw ? fixtureFormatWarning(raw.format) : null;
const log = raw && !formatWarning ? importLog(readFileSync(FIXTURE, 'utf8')) : null;
const warning = raw ? formatWarning ?? (log ? fixtureRevisionWarning(log.meta.modelRevision) : null) : fixtureMissingWarning();
if (warning) console.warn(`OSTRZEŻENIE: ${warning}`);

describe('dziennik wzorcowy z Chrome (test/fixtures)', () => {
  it.skipIf(!!warning)('odtworzenie w Node: suma pliku obiektów, skróty wszystkich próbek i skrót końcowy zgodne z nagraniem w Chrome', async () => {
    const areaId = log.meta.exercise.areaId;
    const bad = objectShaMismatch(areaId, log.meta.przeszkodySha256, await objectFileSha256(areaId));
    expect(bad).toBeNull();
    const r = replay(log, { profiles: PROFILES, world: areaCollisionWorld(areaId) });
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

  it('ostrzeżenie przy starym formacie wzorca i braku pliku – treść', () => {
    expect(fixtureFormatWarning(4, 4)).toBeNull();
    expect(fixtureFormatWarning(3, 4)).toBe('format 3 – czeka na nowy wzorzec Z-6 (dziennik formatu 4, docs/test-reczny.md)');
    expect(fixtureMissingWarning(4)).toBe('brak wzorca test/fixtures/dziennik-chrome.json – czeka na nowy wzorzec Z-6 (dziennik formatu 4, docs/test-reczny.md)');
  });

  it('ostrzeżenie przy innej rewizji modelu – treść', () => {
    expect(fixtureRevisionWarning('0602bc3', '0602bc3')).toBeNull();
    expect(fixtureRevisionWarning('0602bc3', 'abc1234-dirty')).toBe(
      'Dziennik wzorcowy z rewizji 0602bc3, model w rewizji abc1234-dirty – nagraj nowy wzorzec (docs/test-reczny.md, krok Z-6)',
    );
  });
});
