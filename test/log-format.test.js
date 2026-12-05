// Dziennik formatu 4 (P17 etap 1, 05.12.2026; pola formatu 3 z P5 etapu 4B bez zmian): rewizja modelu w nagłówku (od
// formatu 2), sumy SHA-256 siatek obszaru, pole collision profilu, rodzaj kontrolera, przyczyna końca sesji,
// InputFrame.buttons bez record / shutter; odrzucenie formatów 1, 2 i 3; ostrzeżenie (nie błąd) przy odtwarzaniu z inną
// rewizją modelu. Nowe pola formatu 4 (ćwiczenie, ocena, suma pliku obiektów) – test/szkolenie-etap1.test.js.
import { describe, it, expect } from 'vitest';
import { PROFILES } from '../src/profiles.js';
import { readFileSync } from 'node:fs';
import { exportLog, importLog, LOG_FORMAT, MSG_FORMAT_1, MSG_FORMAT_2, MSG_FORMAT_3, CONTROLLERS, END_REASONS } from '../src/sim/core/flightLog.js';
import { normalizeFrame } from '../src/sim/core/loop.js';
import { SimLoop, replay, revisionWarnings } from '../src/sim/core/loop.js';
import { MODEL_REVISION, UNKNOWN_REVISION } from '../src/sim/core/modelRevision.js';

const base = { profiles: PROFILES, profileId: 'm4t', flightCategory: 'otwarta', seed: 9 };
const flown = () => {
  const loop = new SimLoop(base);
  for (let t = 0; t < 400; t++) loop.stepTick({ throttle: t < 200 ? 1 : 0, pitch: t > 250 ? 1 : 0 });
  loop.finish();
  return loop;
};

describe('dziennik – format 4 (pola formatu 3)', () => {
  it('LOG_FORMAT = 4; nagłówek z rewizją modelu; zapis i odczyt bez zmian', () => {
    expect(LOG_FORMAT).toBe(4);
    const loop = flown();
    expect(loop.log.format).toBe(4);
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

  it('import formatu 2 – odrzucony z komunikatem po polsku (stały dziennik z P3: test/fixtures/dziennik-p3-bez-zoomu.json)', () => {
    const p3 = readFileSync('test/fixtures/dziennik-p3-bez-zoomu.json', 'utf8');
    expect(JSON.parse(p3).format).toBe(2);
    expect(() => importLog(p3)).toThrow(MSG_FORMAT_2);
    expect(MSG_FORMAT_2).toMatch(/^Dziennik w formacie 2 nie jest obsługiwany: od formatu 3 \(27\.11\.2026\).*Nagraj lot ponownie\.$/);
  });

  it('import formatu 3 – odrzucony z komunikatem z komunikaty.md (stały dziennik: test/fixtures/dziennik-format3.json – dawny wzorzec Z-6)', () => {
    const f3 = readFileSync('test/fixtures/dziennik-format3.json', 'utf8');
    const raw = JSON.parse(f3);
    expect(raw.format).toBe(3);
    expect(raw.end.hash).toBe('c9ad1f77'); // stały plik – nie podmieniać
    expect(() => importLog(f3)).toThrow(MSG_FORMAT_3);
    expect(MSG_FORMAT_3).toBe('Dziennik w formacie 3 nie jest obsługiwany: od formatu 4 dziennik zapisuje ćwiczenie, ocenę i sumę kontrolną pliku obiektów. Nagraj lot ponownie.');
    const katalog = readFileSync('docs/wiedza/komunikaty.md', 'utf8');
    expect(katalog).toContain(`„${MSG_FORMAT_3}”`);
  });

  it('nagłówek: collision, controller, areaSha256 (obszar testowy – null); end.przyczyna', () => {
    const log = flown().log;
    expect(log.meta.collision).toEqual(PROFILES.m4t.collision);
    expect(log.meta.controller).toBe('klawiatura');
    expect(log.meta.areaSha256).toBeNull();
    expect(log.end.przyczyna).toBe('reset');
    expect(log.events.at(-1)).toMatchObject({ type: 'sesja.koniec', data: { przyczyna: 'reset' } });
    expect(CONTROLLERS).toEqual(['klawiatura', 'pad', 'pilot-usb', 'scenariusz']);
    expect(END_REASONS).toEqual(['reset', 'rozbicie', 'zmiana-ustawien', 'zamkniecie-karty']);
    const pad = new SimLoop({ ...base, controller: 'pad' });
    pad.finish('zmiana-ustawien');
    expect(pad.log.meta.controller).toBe('pad');
    expect(pad.log.end.przyczyna).toBe('zmiana-ustawien');
    expect(() => new SimLoop({ ...base, controller: 'xbox' })).toThrow(/Nieznany rodzaj kontrolera: xbox/);
    expect(() => new SimLoop(base).finish('inna')).toThrow(/Nieznana przyczyna końca sesji/);
  });

  it('import: brak lub złe pola nagłówka i końca (pola formatu 3) – błąd po polsku', () => {
    const ok = JSON.parse(exportLog(flown().log));
    const bad = (f) => { const x = structuredClone(ok); f(x); return () => importLog(JSON.stringify(x)); };
    expect(bad((x) => delete x.meta.collision)).toThrow(/parametrów kolizji/);
    expect(bad((x) => (x.meta.controller = 'DJI'))).toThrow(/nieznany rodzaj kontrolera \(controller\): DJI/);
    expect(bad((x) => (x.meta.areaSha256 = { nmt: 'x', obstacles: 'y' }))).toThrow(/areaSha256/);
    expect(bad((x) => (x.end.przyczyna = undefined))).toThrow(/end\.przyczyna/);
    expect(bad((x) => (x.meta.areaSha256 = { nmt: 'a'.repeat(64), obstacles: 'b'.repeat(64) }))).not.toThrow();
    expect(bad((x) => (x.end = null))).not.toThrow();
  });

  it('InputFrame.buttons bez record i shutter (od formatu 3)', () => {
    expect(normalizeFrame({ buttons: { record: true, shutter: true, rth: true, modeS: true } }).buttons).toEqual({ rth: true, modeS: true });
  });

  it('dziennik bez rewizji modelu – błąd po polsku', () => {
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
