// Wzorzec Z-7 (P17, docs/plan-szkolenie.md §i): dziennik z Chrome nagrany w obszarze szkoleniowym (świat kolizji z zewnątrz –
// pachołki z pliku obiektów). Odtworzenie w Node: suma SHA-256 pliku pachołków (meta.przeszkodySha256) wobec pliku, świat
// z areaCollisionWorld (ta sama funkcja co w aplikacji), skróty wszystkich próbek i skrót końcowy jak w Chrome.
// Wzorzec nagrany 05.12.2026 (docs/test-reczny.md, krok Z-7). Brak pliku – test pominięty z ostrzeżeniem. Inny format albo
// inna rewizja modelu – pominięty z ostrzeżeniem (jak test/chrome-log.test.js). Zmiana rozstawu pachołków → niezgodna suma
// → błąd z komunikatem: nagraj Z-7 ponownie.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { PROFILES } from '../src/profiles.js';
import { importLog } from '../src/sim/core/flightLog.js';
import { replay } from '../src/sim/core/loop.js';
import { objectFileSha256 } from '../src/areas/loader.js';
import { objectShaMismatch, areaCollisionWorld } from '../src/sim/areaSelect.js';
import { LOG_FORMAT } from '../src/sim/core/flightLog.js';
import { MODEL_REVISION } from '../src/sim/core/modelRevision.js';

export const FIXTURE_Z7 = 'test/fixtures/dziennik-chrome-szkolenie.json';

// jak w test/chrome-log.test.js (bez importu tamtego pliku – jego testy uruchomiłyby się drugi raz)
const fixtureFormatWarning = (format) => (format === LOG_FORMAT ? null : `format ${format} – czeka na nowy wzorzec Z-7 (dziennik formatu ${LOG_FORMAT}, docs/test-reczny.md)`);
const fixtureRevisionWarning = (rev) => (rev === MODEL_REVISION ? null : `Dziennik wzorcowy Z-7 z rewizji ${rev}, model w rewizji ${MODEL_REVISION} – nagraj nowy wzorzec (docs/test-reczny.md, krok Z-7)`);

const raw = existsSync(FIXTURE_Z7) ? JSON.parse(readFileSync(FIXTURE_Z7, 'utf8')) : null;
const formatWarning = raw ? fixtureFormatWarning(raw.format) : null;
const log = raw && !formatWarning ? importLog(readFileSync(FIXTURE_Z7, 'utf8')) : null;
const warning = !raw
  ? `brak wzorca ${FIXTURE_Z7} – czeka na krok Z-7 (docs/test-reczny.md, „P17 etap 2”)`
  : formatWarning ?? fixtureRevisionWarning(log.meta.modelRevision);
if (warning) console.warn(`OSTRZEŻENIE: [Z-7] ${warning}`);

describe('dziennik wzorcowy Z-7 z Chrome – obszar szkoleniowy', () => {
  it.skipIf(!!warning)('suma pliku pachołków zgodna; odtworzenie w Node: skróty wszystkich próbek i końcowy jak w Chrome', async () => {
    expect(log.meta.exercise.areaId).toBe('szkoleniowy');
    const bad = objectShaMismatch('szkoleniowy', log.meta.przeszkodySha256, await objectFileSha256('szkoleniowy'));
    if (bad) throw new Error(`${bad} Zmieniono plik pachołków – nagraj wzorzec Z-7 ponownie.`);
    const r = replay(log, { profiles: PROFILES, world: areaCollisionWorld('szkoleniowy') });
    expect(r.warnings).toEqual([]);
    expect(log.samples.length).toBeGreaterThan(0);
    expect(r.mismatches).toEqual([]);
    expect(r.finalHash).toBe(log.end.hash);
  });
});
