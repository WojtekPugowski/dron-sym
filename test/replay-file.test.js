// Ręczna kontrola determinizmu odtwarzania (P3, decyzja z 22.11.2026: test, nie funkcja interfejsu).
// Pomijany bez zmiennej DZIENNIK. Użycie (docs/test-reczny.md):
//   DZIENNIK=~/lot-p5.json npx vitest run test/replay-file.test.js
// Dziennik: w konsoli strony copy(__sim.logJson(0)), potem pbpaste > ~/lot-p5.json.
// P5 etap 4B (format 3): dziennik z obszaru z danych (np. obszar 1) – siatki z public/obszary/<id>/ (loadAreaData: rozmiar
// i SHA-256 wobec opisu obszaru), potem SHA-256 wobec nagłówka dziennika (meta.areaSha256); świat kolizji – collisionWorldOf (od P17 etapu 1 przez areaCollisionWorld)
// (ta sama funkcja co w aplikacji). Brak plików – test pominięty z komunikatem; niezgodne sumy – odrzucenie z komunikatem.
// Formaty 1, 2 i 3 – odrzucane przez importLog z komunikatem.
// P17 etap 1 (format 4): suma SHA-256 pliku obiektów obszaru (meta.przeszkodySha256) wobec pliku (objectShaMismatch – obszar
// testowy i szkoleniowy; brak sumy w dzienniku = odrzucenie), świat kolizji – areaCollisionWorld (jak w aplikacji).
// P17 etap 4: dziennik ćwiczenia – ocena przeliczana z odtworzenia (replay + onStep, ten sam kod co na żywo:
// src/training/ocena.js) i wypisywana; miary porównywane z zapisanymi: ta sama wersja miar i suma cwiczenia.json →
// różnica = błąd; inna wersja albo suma (albo brak miar w dzienniku) – ostrzeżenie.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { PROFILES } from '../src/profiles.js';
import { importLog } from '../src/sim/core/flightLog.js';
import { replay, TEST_AREA_ID } from '../src/sim/core/loop.js';
import { MODEL_REVISION } from '../src/sim/core/modelRevision.js';
import { gimbalFromLog, zoomFromLog } from '../src/sim/session.js';
import { AREAS, OBJECT_FILES, objectFileSha256 } from '../src/areas/loader.js';
import { areaCollisionWorld, areaShaMismatch, objectShaMismatch, areaLabel } from '../src/sim/areaSelect.js';
import { missingAreaFiles, loadAreaFromPublic, msgNoAreaFiles } from './helpers/area-files.js';
import { OCENA_WERSJA, cwiczeniaSha256 } from '../src/training/cwiczenia.js';
import { utworzOcene } from '../src/training/ocena.js';

const path = process.env.DZIENNIK?.replace(/^~(?=\/|$)/, homedir());
const text = path ? readFileSync(path, 'utf8') : null;
// obszar dziennika – przed importLog (wybór pominięcia); błędy formatu zgłasza importLog w teście
let areaId = TEST_AREA_ID;
try {
  areaId = JSON.parse(text ?? '{}')?.meta?.exercise?.areaId ?? TEST_AREA_ID;
} catch {
  /* zły JSON – błąd zgłosi importLog */
}
const area = areaId !== TEST_AREA_ID ? AREAS[areaId] ?? null : null;
const missing = area && area.layers.length > 0 ? missingAreaFiles(area) : []; // obszar bez warstw (szkoleniowy) – bez plików danych
if (path && missing.length) console.warn(`OSTRZEŻENIE: odtworzenie pominięte – ${msgNoAreaFiles(areaId, missing)}`);

describe.skipIf(!path)('odtworzenie lotu z pliku dziennika', () => {
  it.skipIf(missing.length > 0)('skrót każdej próbki (co 120 kroków) i skrót końcowy zgodne z zapisem; kąt gimbala i powiększenie', async () => {
    const log = importLog(text); // format 1, 2 i 3 – błąd z komunikatem (od formatu 4)
    const { meta, end } = log;
    let data = null;
    if (areaId !== TEST_AREA_ID) {
      if (!area) throw new Error(`Nieznany obszar dziennika: „${areaId}” (dostępne: ${Object.keys(AREAS).join(', ')})`);
      if (area.layers.length > 0) {
        data = await loadAreaFromPublic(area); // rozmiar i SHA-256 plików wobec opisu obszaru
        const bad = areaShaMismatch(meta.areaSha256, data.sha256, `obszaru „${areaLabel(areaId)}”`);
        if (bad) throw new Error(bad);
        console.log(`Dane obszaru „${areaLabel(areaId)}”: sumy SHA-256 zgodne z dziennikiem (${data.sha256Ms.toFixed(1)} ms).`);
      }
    }
    const badObjects = objectShaMismatch(areaId, meta.przeszkodySha256, await objectFileSha256(areaId));
    if (badObjects) throw new Error(badObjects);
    console.log(`Plik obiektów obszaru: ${meta.przeszkodySha256 ? `suma SHA-256 zgodna z dziennikiem (${meta.przeszkodySha256})` : 'brak (obszar bez pliku obiektów)'}.`);
    const world = areaCollisionWorld(areaId, data);
    const { exerciseId, wariant, flightCategory } = meta.exercise;
    const ocena = exerciseId ? utworzOcene({ exerciseId, wariant, coneData: OBJECT_FILES[areaId].data, flightCategory }) : null;
    const r = replay(log, {
      profiles: PROFILES,
      world,
      ...(ocena ? {
        onStep: (loop) => ocena.observe(loop),
        ocenaFn: (loop) => {
          ocena.observe(loop); // krok rozbicia – finish() przed onStep
          return { wersja: OCENA_WERSJA, miary: ocena.wynik() };
        },
      } : {}),
    });
    console.log(
      `Dziennik: profil ${meta.exercise.profileId}, kategoria ${meta.exercise.flightCategory}, obszar ${meta.exercise.areaId}, ` +
        `ćwiczenie ${meta.exercise.exerciseId ?? '—'}, wariant ${meta.exercise.wariant ?? '—'}, ocena ${meta.exercise.ocena ? `wersja ${meta.exercise.ocena.wersja}` : '—'}, ziarno ${meta.seed}, ` +
        `kontroler ${meta.controller}, wersja ${meta.appVersion}, rewizja modelu ${meta.modelRevision}, zapisano ${meta.savedAt ?? '—'}, ` +
        `kroków ${end?.tick ?? '?'}, próbek ${log.samples.length}, przyczyna końca ${end?.przyczyna ?? '—'}`,
    );
    console.log(`Rewizja modelu przy odtworzeniu: ${MODEL_REVISION}`);
    for (const w of r.warnings) console.log(`OSTRZEŻENIE: ${w}`);
    if (r.mismatches.length) {
      console.log('Rozbieżności skrótów (tick / oczekiwany / otrzymany):');
      for (const m of r.mismatches) console.log(`  ${m.t} / ${m.oczekiwany} / ${m.otrzymany}`);
    }
    const crash = log.events.find((e) => e.type === 'lot.rozbicie');
    if (crash) console.log(`Rozbicie w dzienniku: krok ${crash.t}, ${JSON.stringify(crash.data)}; po odtworzeniu: ${JSON.stringify(r.loop.model.crash)}`);
    if (end) console.log(`Skrót końcowy: oczekiwany ${end.hash}, otrzymany ${r.finalHash}; przyczyna końca: oczekiwana ${end.przyczyna}, otrzymana ${r.loop.log.end?.przyczyna}`);
    else console.log('Dziennik bez zakończenia (brak end) – porównano tylko próbki.');
    const compared = r.loop.log.samples.filter((s) => log.samples.some((x) => x.t === s.t)).length;
    const zoom = zoomFromLog(log);
    console.log(`Porównane próbki: ${compared} z ${log.samples.length}; kąt gimbala po odtworzeniu: ${gimbalFromLog(log)}°; powiększenie po odtworzeniu: ${zoom}×`);
    if (ocena) {
      const zapis = meta.exercise.ocena;
      const teraz = ocena.wynik();
      const sha = await cwiczeniaSha256();
      console.log(`Ocena z odtworzenia (wersja miar ${OCENA_WERSJA}, cwiczenia.json ${sha}):\n${JSON.stringify(teraz, null, 2)}`);
      console.log(`Ocena w dzienniku: wersja ${zapis?.wersja ?? '—'}, cwiczenia.json ${zapis?.cwiczeniaSha256 ?? '—'}; ocena instruktora ${JSON.stringify(zapis?.ocenaInstruktora ?? null)}; uwagi: ${JSON.stringify(zapis?.uwagiInstruktora ?? null)}`);
      const zgodne = JSON.stringify(zapis?.miary ?? null) === JSON.stringify(teraz);
      if (!zapis?.miary) console.log(`OSTRZEŻENIE: dziennik bez miar (wersja ${zapis?.wersja ?? '—'}) – porównanie pominięte.`);
      else if (zapis.wersja !== OCENA_WERSJA || zapis.cwiczeniaSha256 !== sha) {
        console.log(`OSTRZEŻENIE: inna wersja miar (${zapis.wersja} / ${OCENA_WERSJA}) albo suma cwiczenia.json – miary ${zgodne ? 'zgodne' : 'RÓŻNE'} (bez błędu).`);
      } else {
        console.log(`Miary z odtworzenia ${zgodne ? 'zgodne' : 'RÓŻNE'} z zapisanymi.`);
        expect(teraz).toEqual(zapis.miary);
      }
    }
    expect(r.mismatches).toEqual([]);
    if (end) {
      expect(r.finalHash).toBe(end.hash);
      expect(r.loop.log.end.przyczyna).toBe(end.przyczyna);
    }
    if (crash) {
      const { obiekt, ...bez } = crash.data; // format 4: identyfikator obiektu tylko w danych zdarzenia
      expect(r.loop.model.crash).toEqual(bez);
      expect(r.loop.log.events.find((e) => e.type === 'lot.rozbicie').data).toEqual(crash.data);
    }
    expect(compared).toBe(log.samples.length);
    expect(Number.isFinite(gimbalFromLog(log))).toBe(true);
    expect(zoom).toBeGreaterThanOrEqual(1);
    expect(zoom).toBeLessThanOrEqual(PROFILES[meta.exercise.profileId].camera.zoomMax);
  });
});
