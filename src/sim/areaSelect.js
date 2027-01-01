// Wybór obszaru ćwiczeń (P5 etap 3B): lista „Obszar”, pierwszeństwo źródeł wyboru, napis źródła danych, komunikaty,
// ładowanie z powrotem do obszaru testowego. Bez DOM i bez three – logika testowana w Node (test/area-select.test.js);
// app.js tylko podłącza ją do interfejsu. Poza SIM_PATHS (nie wpływa na model lotu): do sesji trafia wyłącznie `areaId`.
// P17 etap 2: obszar szkoleniowy odkryty (HIDDEN_AREAS pusty). P17 etap 1: świat kolizji obszaru – areaCollisionWorld (jedna
// funkcja dla aplikacji i Node, tylko wybór funkcji z terrain.js – bez geometrii tutaj); zgodność sumy pliku obiektów
// przy odtwarzaniu – objectShaMismatch (format dziennika 4).
import { AREAS, OBJECT_FILES, hasObjectFile, loadAreaData } from '../areas/loader.js';
import { KURS } from './kurs.js';
import { createTerrain, createAreaCollisionWorld, trainingAreaWorld } from './terrain.js';

/** Obszar domyślny (scena testowa 1×1 km z 1.0.0). Zgodny z DEFAULT_AREA w session.js. */
export const TEST_AREA_ID = 'test-1x1';

/**
 * Obszary z oznaczeniem „w przygotowaniu” na liście. Od P5 etapu 4B pusty – obszar 1 odblokowany (kolizje z etapu 4A);
 * blokada startu i komunikat o przygotowaniu usunięte z app.js. Ponowne użycie – dopisać blokadę i komunikat.
 */
export const IN_PREPARATION = new Set();

/**
 * Obszary całkiem ukryte w interfejsie (P17 etap 1, decyzja z 05.12.2026): brak na liście „Obszar”, parametr adresu
 * ?obszar=… i zapis w localStorage – ignorowane (jak nieznany obszar), wybór – bez zmiany. Osobny mechanizm, nie
 * IN_PREPARATION. Od P17 etapu 2 pusty (obszar szkoleniowy odkryty); w paczce kursowej (kurs.js) – wszystkie poza
 * szkoleniowym (decyzja z 01.01.2027), także obszary dodane później.
 */
export const hiddenAreaIds = (kurs, areas = AREAS) => (kurs ? Object.keys(areas).filter((id) => id !== 'szkoleniowy') : []);
export const HIDDEN_AREAS = new Set(hiddenAreaIds(KURS));
export const isHidden = (id) => HIDDEN_AREAS.has(id);
/** Obszar domyślny i powrotu awaryjnego: testowy, a gdy ukryty – pierwszy widoczny. */
export const defaultAreaId = (areas = AREAS) =>
  (isHidden(TEST_AREA_ID) ? Object.keys(areas).find((id) => !isHidden(id)) ?? TEST_AREA_ID : TEST_AREA_ID);

/** Teksty interfejsu – tłumaczenia robocze, katalog: docs/wiedza/komunikaty.md. */
export const MARK_IN_PREPARATION = 'w przygotowaniu';
export const msgLoading = (label) => `Ładowanie obszaru: ${label}…`;

/** Nazwy na liście „Obszar” (polskie, bez nazw producenta). */
export const AREA_LABELS = {
  [TEST_AREA_ID]: 'Obszar testowy',
  przybyslawice: 'Przybysławice (obszar 1)',
  szkoleniowy: 'Obszar szkoleniowy (pachołki)', // komunikaty.md, „P17 – teksty interfejsu” (tłumaczenie robocze)
};

export const areaLabel = (id, areas = AREAS) => AREA_LABELS[id] ?? areas[id]?.namePl ?? id;
export const isInPreparation = (id) => IN_PREPARATION.has(id);

/** Pozycje listy „Obszar”: obszar testowy pierwszy, potem obszary z danych (z oznaczeniem, gdy w IN_PREPARATION); bez ukrytych. */
export function areaOptions(areas = AREAS) {
  const ids = Object.keys(areas).filter((id) => !isHidden(id)).sort((a, b) => (a === TEST_AREA_ID ? -1 : b === TEST_AREA_ID ? 1 : 0));
  return ids.map((id) => ({
    id,
    inPreparation: isInPreparation(id),
    text: isInPreparation(id) ? `${areaLabel(id, areas)} – ${MARK_IN_PREPARATION}` : areaLabel(id, areas),
  }));
}

/** Napis źródła danych na ekranie lotu: dokładnie `napisZrodla` z opisu obszaru (bez przeróbek). */
export function sourceNotice(area) {
  if (!area || typeof area.napisZrodla !== 'string' || area.napisZrodla === '') {
    throw new Error(`Opis obszaru „${area && area.id}” nie ma napisu źródła (napisZrodla)`);
  }
  return area.napisZrodla;
}

/**
 * Obszar na starcie strony. Kolejność: (1) parametr adresu ?obszar=… – skrót dla dewelopera, ma pierwszeństwo nad
 * zapisem w localStorage (ustawia listę na to ładowanie; sam NIE zmienia zapisu); (2) zapis w localStorage;
 * (3) obszar domyślny (defaultAreaId – testowy; w paczce kursowej szkoleniowy). Nieznany albo ukryty (HIDDEN_AREAS) identyfikator – ostrzeżenie w konsoli i następne źródło.
 * @returns {{ id: string, from: 'adres'|'zapis'|'domyślny', warnings: string[] }}
 */
export function resolveInitialArea({ search = '', stored = null, areas = AREAS } = {}) {
  const warnings = [];
  const known = Object.keys(areas).filter((id) => !isHidden(id));
  const fromUrl = new URLSearchParams(search).get('obszar');
  if (fromUrl !== null) {
    if (known.includes(fromUrl)) return { id: fromUrl, from: 'adres', warnings };
    warnings.push(`Nieznany obszar w adresie („obszar=${fromUrl}”) – dostępne: ${known.join(', ')}; użyto zapisanego wyboru albo obszaru ${isHidden(TEST_AREA_ID) ? 'domyślnego' : 'testowego'}.`);
  }
  if (typeof stored === 'string' && known.includes(stored)) return { id: stored, from: 'zapis', warnings };
  return { id: defaultAreaId(areas), from: 'domyślny', warnings };
}

/** Komunikat o niewczytanych danych obszaru (polecenie przygotowania danych – tools/prepare-area.mjs). */
export function msgDataMissing(label, error) {
  const reason = String((error && error.message) || error).trim();
  const hint = /prepare-area/.test(reason) ? '' : ' Dane przygotowuje narzędzie tools/prepare-area.mjs (docs/test-reczny.md, krok P5-1).';
  return `Nie wczytano obszaru „${label}”: ${reason}${/[.!?]$/.test(reason) ? '' : '.'}${hint} Użyto obszaru testowego.`;
}

/**
 * Wybór obszaru: zmiana tylko wtedy, gdy `canChange` (na ziemi lub bez sesji – session.canChangeExercise()).
 * Obszar bez warstw danych (testowy) – bez ładowania. Brak plików lub zły rozmiar – wynik z obszarem testowym
 * i komunikatem, bez wyjątku.
 * @param {object} o
 * @param {string} o.requestedId
 * @param {string} o.currentId
 * @param {boolean} o.canChange
 * @param {(area: object) => Promise<object>} [o.load]
 * @returns {Promise<{ changed: boolean, id: string, data: object|null, error: Error|null, message: string|null, reason?: string }>}
 */
export async function selectArea({ requestedId, currentId, canChange, load = loadAreaData, areas = AREAS }) {
  const stay = (reason) => ({ changed: false, id: currentId, data: null, error: null, message: null, reason });
  if (!canChange) return stay('w-locie');
  const area = areas[requestedId];
  if (!area) return stay('nieznany');
  if (isHidden(requestedId)) return stay('ukryty');
  if (!area.layers || area.layers.length === 0) return { changed: true, id: requestedId, data: null, error: null, message: null };
  try {
    return { changed: true, id: requestedId, data: await load(area), error: null, message: null };
  } catch (error) {
    return { changed: true, id: defaultAreaId(areas), data: null, error, message: msgDataMissing(areaLabel(requestedId, areas), error), requested: requestedId };
  }
}

/**
 * Świat kolizji obszaru z wczytanych danych (wynik loadAreaData): teren z NMT, wyrównanie pod lądowiskiem, płaszczyzna
 * za kwadratem i obiekty z NMPT − NMT (src/sim/terrain.js) w punkcie startu `takeoffPoints[0]`. Ta sama funkcja
 * w aplikacji (app.js) i przy odtwarzaniu w Node (test/replay-file.test.js) – identyczny świat, identyczne skróty.
 */
export function collisionWorldOf(data) {
  const t = createTerrain({ layer: data.layers.nmt, nmt: data.nmt, obstacles: data.obstacles, obstaclesLayer: data.layers.obstacles });
  return createAreaCollisionWorld(t, data.area.takeoffPoints[0]);
}

/**
 * Świat kolizji obszaru – JEDNA funkcja dla aplikacji (app.js) i Node (odtworzenie, testy); tylko wybór funkcji z terrain.js
 * (bez obliczeń geometrii tutaj): obszar z danych (warstwy NMT / NMPT) – collisionWorldOf(data); obszar szkoleniowy –
 * trainingAreaWorld z pliku pachołków (OBJECT_FILES, ten sam tekst co suma SHA-256); obszar testowy – null (świat
 * domyślny rdzenia, collisionWorldFor w loop.js).
 * @param {string} areaId
 * @param {object|null} [data] – wynik loadAreaData (tylko obszar z danych)
 * @param {Record<string, object>} [objectFiles] – pliki obiektów (domyślnie OBJECT_FILES; w testach – inne dane)
 */
export function areaCollisionWorld(areaId, data = null, objectFiles = OBJECT_FILES) {
  const area = AREAS[areaId];
  if (!area) throw new Error(`Nieznany obszar: „${areaId}”`);
  if (area.layers && area.layers.length > 0) {
    if (!data) throw new Error(`Obszar „${areaId}”: świat kolizji wymaga wczytanych danych (loadAreaData)`);
    return collisionWorldOf(data);
  }
  if (areaId === TEST_AREA_ID) return null;
  if (areaId === 'szkoleniowy') return trainingAreaWorld(objectFiles[areaId].data);
  throw new Error(`Obszar „${areaId}”: brak funkcji świata kolizji`);
}

/** Komunikat przy niezgodnej sumie pliku obiektów (docs/wiedza/komunikaty.md, P17 – tłumaczenie robocze). */
export const msgObjectShaMismatch = (logSha, fileSha) =>
  `Niezgodna suma SHA-256 pliku obiektów obszaru: dziennik podaje ${logSha ?? 'brak'}, plik ma ${fileSha ?? 'brak'}. Dziennika nie można odtworzyć na tych danych.`;

/**
 * Zgodność pliku obiektów przy odtwarzaniu (format dziennika 4): `meta.przeszkodySha256` wobec sumy pliku obiektów
 * obszaru (objectFileSha256 z loader.js – liczy wywołujący, replay() zostaje synchroniczne). Obszar z plikiem obiektów:
 * suma musi być w dzienniku i równa sumie pliku (brak w dzienniku = odrzucenie); obszar bez pliku: w dzienniku null.
 * Zwraca null (zgodne) albo komunikat odrzucenia.
 */
export function objectShaMismatch(areaId, logSha, fileSha) {
  const expected = hasObjectFile(areaId) ? fileSha : null;
  if (hasObjectFile(areaId) && !fileSha) throw new Error(`Obszar „${areaId}”: brak sumy pliku obiektów do porównania`);
  return logSha === expected ? null : msgObjectShaMismatch(logSha, expected);
}

/**
 * Zgodność danych obszaru przy odtwarzaniu (format dziennika 3): sumy SHA-256 z nagłówka (`meta.areaSha256`) wobec sum
 * wczytanych plików (`loadAreaData(...).sha256`). Zwraca null (zgodne) albo komunikat odrzucenia po polsku.
 */
export function areaShaMismatch(logSha, dataSha, label = 'obszaru') {
  const same = logSha && dataSha && logSha.nmt === dataSha.nmt && logSha.obstacles === dataSha.obstacles;
  if (same) return null;
  const fmt = (s) => (s ? `NMT 1 m ${s.nmt}, NMPT − NMT 1 m ${s.obstacles}` : 'brak');
  return `Dziennik odrzucony: sumy SHA-256 danych ${label} w dzienniku (${fmt(logSha)}) różnią się od wczytanych plików (${fmt(dataSha)}) – lot nagrano na innych danych terenu, odtworzenie nie byłoby porównywalne.`;
}
