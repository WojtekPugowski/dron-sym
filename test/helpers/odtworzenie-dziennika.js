// Pomoc testów (nie test): odtworzenie dziennika z tekstu pliku – JEDNA droga dla test/replay-file.test.js (ręczne
// porównanie z lotem z Chrome) i test/szkolenie-etap4-loty.test.js (loty skryptowego pilota w Node). Wydzielone z
// replay-file.test.js bez zmiany działania: format (importLog), obszar i jego dane (rozmiar i SHA-256 wobec opisu),
// suma pliku obiektów, świat kolizji (areaCollisionWorld), ocena przeliczana z odtworzenia (replay + onStep, ten sam kod
// co na żywo: src/training/ocena.js). Asercje i wypisy zostają w testach.
import { PROFILES } from '../../src/profiles.js';
import { importLog } from '../../src/sim/core/flightLog.js';
import { replay, TEST_AREA_ID } from '../../src/sim/core/loop.js';
import { AREAS, OBJECT_FILES, objectFileSha256 } from '../../src/areas/loader.js';
import { areaCollisionWorld, areaShaMismatch, objectShaMismatch, areaLabel } from '../../src/sim/areaSelect.js';
import { missingAreaFiles, loadAreaFromPublic } from './area-files.js';
import { OCENA_WERSJA } from '../../src/training/cwiczenia.js';
import { utworzOcene } from '../../src/training/ocena.js';

/** Obszar dziennika przed importLog (wybór pominięcia): { areaId, area, missing }. Błędy formatu zgłasza importLog. */
export function rozpoznajObszar(text) {
  let areaId = TEST_AREA_ID;
  try {
    areaId = JSON.parse(text ?? '{}')?.meta?.exercise?.areaId ?? TEST_AREA_ID;
  } catch {
    /* zły JSON – błąd zgłosi importLog */
  }
  const area = areaId !== TEST_AREA_ID ? AREAS[areaId] ?? null : null;
  const missing = area && area.layers.length > 0 ? missingAreaFiles(area) : []; // obszar bez warstw (szkoleniowy) – bez plików danych
  return { areaId, area, missing };
}

/**
 * Odtworzenie dziennika z tekstu JSON. Rzuca błąd z opisem przy niezgodnych sumach albo nieznanym obszarze.
 * Zwraca { log, meta, end, areaId, data, world, ocena, r, miary } – `r` to wynik replay (mismatches, finalHash, loop…),
 * `ocena` – OcenaCwiczenia z odtworzenia (albo null dla lotu swobodnego), `miary` – ocena.wynik() albo null.
 */
export async function odtworzDziennik(text) {
  const { areaId, area } = rozpoznajObszar(text);
  const log = importLog(text); // format 1, 2 i 3 – błąd z komunikatem (od formatu 4)
  const { meta } = log;
  let data = null;
  if (areaId !== TEST_AREA_ID) {
    if (!area) throw new Error(`Nieznany obszar dziennika: „${areaId}” (dostępne: ${Object.keys(AREAS).join(', ')})`);
    if (area.layers.length > 0) {
      data = await loadAreaFromPublic(area); // rozmiar i SHA-256 plików wobec opisu obszaru
      const bad = areaShaMismatch(meta.areaSha256, data.sha256, `obszaru „${areaLabel(areaId)}”`);
      if (bad) throw new Error(bad);
    }
  }
  const badObjects = objectShaMismatch(areaId, meta.przeszkodySha256, await objectFileSha256(areaId));
  if (badObjects) throw new Error(badObjects);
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
  return { log, meta, end: log.end, areaId, data, world, ocena, r, miary: ocena ? ocena.wynik() : null };
}
