// Dziennik wzorcowy z Chrome (decyzja z 23.11.2026): odtworzenie w Node musi dać te same skróty co w przeglądarce.
// Pomijany, dopóki właściciel nie dostarczy pliku test/fixtures/dziennik-chrome.json (test/fixtures/README.md).
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { PROFILES } from '../src/profiles.js';
import { importLog } from '../src/sim/core/flightLog.js';
import { replay } from '../src/sim/core/loop.js';

const FIXTURE = 'test/fixtures/dziennik-chrome.json';

describe.skipIf(!existsSync(FIXTURE))('dziennik wzorcowy z Chrome (test/fixtures)', () => {
  it('odtworzenie w Node: skróty wszystkich próbek i skrót końcowy zgodne z nagraniem w Chrome', () => {
    const log = importLog(readFileSync(FIXTURE, 'utf8'));
    const r = replay(log, { profiles: PROFILES });
    for (const w of r.warnings) console.log(`OSTRZEŻENIE: ${w}`);
    expect(log.samples.length).toBeGreaterThan(0);
    expect(r.mismatches).toEqual([]);
    expect(r.finalHash).toBe(log.end.hash);
  });
});
