// Dziennik formatu 2 (decyzja z 23.11.2026): rewizja modelu w nagłówku, odrzucenie formatu 1,
// ostrzeżenie (nie błąd) przy odtwarzaniu z inną rewizją modelu.
import { describe, it, expect } from 'vitest';
import { PROFILES } from '../src/profiles.js';
import { exportLog, importLog, LOG_FORMAT, MSG_FORMAT_1 } from '../src/sim/core/flightLog.js';
import { SimLoop, replay, revisionWarnings } from '../src/sim/core/loop.js';
import { MODEL_REVISION, UNKNOWN_REVISION } from '../src/sim/core/modelRevision.js';

const base = { profiles: PROFILES, profileId: 'm4t', flightCategory: 'otwarta', seed: 9 };
const flown = () => {
  const loop = new SimLoop(base);
  for (let t = 0; t < 400; t++) loop.stepTick({ throttle: t < 200 ? 1 : 0, pitch: t > 250 ? 1 : 0 });
  loop.finish();
  return loop;
};

describe('dziennik – format 2', () => {
  it('LOG_FORMAT = 2; nagłówek z rewizją modelu; zapis i odczyt bez zmian', () => {
    expect(LOG_FORMAT).toBe(2);
    const loop = flown();
    expect(loop.log.format).toBe(2);
    expect(loop.log.meta.modelRevision).toBe(MODEL_REVISION);
    const back = importLog(exportLog(loop.log));
    expect(back.meta.modelRevision).toBe(MODEL_REVISION);
    expect(back).toEqual(JSON.parse(exportLog(loop.log)));
  });

  it('rewizja modelu: skrót commita (+ „-dirty”) z Vite define albo „nieznana”', () => {
    expect(MODEL_REVISION === UNKNOWN_REVISION || /^[0-9a-f]{7,12}(-dirty)?$/.test(MODEL_REVISION)).toBe(true);
  });

  it('import formatu 1 – odrzucony z komunikatem po polsku', () => {
    const old = JSON.parse(exportLog(flown().log));
    old.format = 1;
    delete old.meta.modelRevision;
    expect(() => importLog(JSON.stringify(old))).toThrow(MSG_FORMAT_1);
    expect(MSG_FORMAT_1).toMatch(/formacie 1 nie jest obsługiwany.*Nagraj lot ponownie/);
  });

  it('format 2 bez rewizji modelu – błąd po polsku', () => {
    const bad = JSON.parse(exportLog(flown().log));
    delete bad.meta.modelRevision;
    expect(() => importLog(JSON.stringify(bad))).toThrow(/rewizji modelu \(modelRevision\)/);
  });

  it('odtworzenie: ta sama rewizja – bez ostrzeżeń (chyba że „-dirty”); inna – ostrzeżenie, nie błąd', () => {
    const json = exportLog(flown().log);
    const same = replay(importLog(json), { profiles: PROFILES }); // dziennik i odtworzenie z bieżącą rewizją
    expect(same.warnings).toEqual(revisionWarnings(MODEL_REVISION));
    const other = JSON.parse(json);
    other.meta.modelRevision = '0000000';
    const r = replay(importLog(JSON.stringify(other)), { profiles: PROFILES, revision: 'abc1234' });
    expect(r.mismatches).toEqual([]); // ostrzeżenie nie zmienia wyniku porównania
    expect(r.warnings).toEqual(['Rewizja modelu dziennika (0000000) różni się od bieżącej (abc1234) – przy zmianie modelu skróty mogą się różnić.']);
  });

  it('revisionWarnings: czysta rewizja – brak; „-dirty” – ostrzeżenie o niezatwierdzonych zmianach', () => {
    expect(revisionWarnings('abc1234', 'abc1234')).toEqual([]);
    expect(revisionWarnings('abc1234-dirty', 'abc1234-dirty')[0]).toMatch(/niezatwierdzone zmiany/);
    expect(revisionWarnings('abc1234', 'def5678')[0]).toMatch(/różni się od bieżącej/);
  });
});
