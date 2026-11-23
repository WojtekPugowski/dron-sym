// Dziennik wzorcowy z Chrome (decyzja z 23.11.2026): odtworzenie w Node musi dać te same skróty co w przeglądarce.
// Wariant (a): przy innej rewizji modelu niż w dzienniku – test pominięty z ostrzeżeniem (po zmianie fizyki
// trzeba nagrać nowy wzorzec – docs/test-reczny.md, krok 14); przy zgodnej rewizji – pełne porównanie.
// Zgodność Chrome = Node bez wzorca pilnuje dodatkowo test/browser-math.test.js. Opis: test/fixtures/README.md.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { PROFILES } from '../src/profiles.js';
import { importLog } from '../src/sim/core/flightLog.js';
import { replay } from '../src/sim/core/loop.js';
import { MODEL_REVISION } from '../src/sim/core/modelRevision.js';

export const FIXTURE = 'test/fixtures/dziennik-chrome.json';

/** Ostrzeżenie przy niezgodnej rewizji (null – rewizje zgodne). */
export function fixtureRevisionWarning(fixtureRevision, current = MODEL_REVISION) {
  return fixtureRevision === current
    ? null
    : `Dziennik wzorcowy z rewizji ${fixtureRevision}, model w rewizji ${current} – nagraj nowy wzorzec (docs/test-reczny.md, krok 14)`;
}

const log = existsSync(FIXTURE) ? importLog(readFileSync(FIXTURE, 'utf8')) : null;
const warning = log ? fixtureRevisionWarning(log.meta.modelRevision) : null;
if (warning) console.warn(`OSTRZEŻENIE: ${warning}`);

describe.skipIf(!log)('dziennik wzorcowy z Chrome (test/fixtures)', () => {
  it.skipIf(!!warning)('odtworzenie w Node: skróty wszystkich próbek i skrót końcowy zgodne z nagraniem w Chrome', () => {
    const r = replay(log, { profiles: PROFILES });
    expect(r.warnings).toEqual([]);
    expect(log.samples.length).toBeGreaterThan(0);
    expect(r.mismatches).toEqual([]);
    expect(r.finalHash).toBe(log.end.hash);
  });

  it('ostrzeżenie przy innej rewizji modelu – treść', () => {
    expect(fixtureRevisionWarning('0602bc3', '0602bc3')).toBeNull();
    expect(fixtureRevisionWarning('0602bc3', 'abc1234-dirty')).toBe(
      'Dziennik wzorcowy z rewizji 0602bc3, model w rewizji abc1234-dirty – nagraj nowy wzorzec (docs/test-reczny.md, krok 14)',
    );
  });
});
