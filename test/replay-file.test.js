// Ręczna kontrola determinizmu odtwarzania (P3, decyzja z 22.11.2026: test, nie funkcja interfejsu).
// Pomijany bez zmiennej DZIENNIK. Użycie (docs/test-reczny.md):
//   DZIENNIK=~/lot-p3.json npx vitest run test/replay-file.test.js
// Dziennik: w konsoli strony copy(__sim.logJson(0)), potem pbpaste > ~/lot-p3.json.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { PROFILES } from '../src/profiles.js';
import { importLog } from '../src/sim/core/flightLog.js';
import { replay } from '../src/sim/core/loop.js';
import { MODEL_REVISION } from '../src/sim/core/modelRevision.js';
import { gimbalFromLog, zoomFromLog } from '../src/sim/session.js';

const path = process.env.DZIENNIK?.replace(/^~(?=\/|$)/, homedir());

describe.skipIf(!path)('odtworzenie lotu z pliku dziennika', () => {
  it('skrót każdej próbki (co 120 kroków) i skrót końcowy zgodne z zapisem; kąt gimbala i powiększenie', () => {
    const log = importLog(readFileSync(path, 'utf8')); // format 1 – błąd z komunikatem (od formatu 2)
    const r = replay(log, { profiles: PROFILES });
    const { meta, end } = log;
    console.log(
      `Dziennik: profil ${meta.exercise.profileId}, kategoria ${meta.exercise.flightCategory}, ziarno ${meta.seed}, ` +
        `wersja ${meta.appVersion}, rewizja modelu ${meta.modelRevision}, zapisano ${meta.savedAt ?? '—'}, kroków ${end?.tick ?? '?'}, próbek ${log.samples.length}`,
    );
    console.log(`Rewizja modelu przy odtworzeniu: ${MODEL_REVISION}`);
    for (const w of r.warnings) console.log(`OSTRZEŻENIE: ${w}`);
    if (r.mismatches.length) {
      console.log('Rozbieżności skrótów (tick / oczekiwany / otrzymany):');
      for (const m of r.mismatches) console.log(`  ${m.t} / ${m.oczekiwany} / ${m.otrzymany}`);
    }
    if (end) console.log(`Skrót końcowy: oczekiwany ${end.hash}, otrzymany ${r.finalHash}`);
    else console.log('Dziennik bez zakończenia (brak end) – porównano tylko próbki.');
    const compared = r.loop.log.samples.filter((s) => log.samples.some((x) => x.t === s.t)).length;
    const zoom = zoomFromLog(log);
    console.log(`Porównane próbki: ${compared} z ${log.samples.length}; kąt gimbala po odtworzeniu: ${gimbalFromLog(log)}°; powiększenie po odtworzeniu: ${zoom}×`);
    expect(r.mismatches).toEqual([]);
    if (end) expect(r.finalHash).toBe(end.hash);
    expect(compared).toBe(log.samples.length);
    expect(Number.isFinite(gimbalFromLog(log))).toBe(true);
    expect(zoom).toBeGreaterThanOrEqual(1);
    expect(zoom).toBeLessThanOrEqual(PROFILES[meta.exercise.profileId].camera.zoomMax);
  });
});
