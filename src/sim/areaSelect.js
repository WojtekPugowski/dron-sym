// Wybór obszaru ćwiczeń (P5 etap 3B): lista „Obszar”, pierwszeństwo źródeł wyboru, napis źródła danych, komunikaty,
// ładowanie z powrotem do obszaru testowego. Bez DOM i bez three – logika testowana w Node (test/area-select.test.js);
// app.js tylko podłącza ją do interfejsu. Poza SIM_PATHS (nie wpływa na model lotu): do sesji trafia wyłącznie `areaId`.
import { AREAS, loadAreaData } from '../areas/loader.js';
import { createTerrain, createAreaCollisionWorld } from './terrain.js';

/** Obszar domyślny (scena testowa 1×1 km z 1.0.0). Zgodny z DEFAULT_AREA w session.js. */
export const TEST_AREA_ID = 'test-1x1';

/**
 * Obszary z oznaczeniem „w przygotowaniu” na liście. Od P5 etapu 4B pusty – obszar 1 odblokowany (kolizje z etapu 4A);
 * blokada startu i komunikat o przygotowaniu usunięte z app.js. Ponowne użycie – dopisać blokadę i komunikat.
 */
export const IN_PREPARATION = new Set();

/** Teksty interfejsu – tłumaczenia robocze, katalog: docs/wiedza/komunikaty.md. */
export const MARK_IN_PREPARATION = 'w przygotowaniu';
export const msgLoading = (label) => `Ładowanie obszaru: ${label}…`;

/** Nazwy na liście „Obszar” (polskie, bez nazw producenta). */
export const AREA_LABELS = { [TEST_AREA_ID]: 'Obszar testowy', przybyslawice: 'Przybysławice (obszar 1)' };

export const areaLabel = (id, areas = AREAS) => AREA_LABELS[id] ?? areas[id]?.namePl ?? id;
export const isInPreparation = (id) => IN_PREPARATION.has(id);

/** Pozycje listy „Obszar”: obszar testowy pierwszy, potem obszary z danych (z oznaczeniem, gdy w IN_PREPARATION). */
export function areaOptions(areas = AREAS) {
  const ids = Object.keys(areas).sort((a, b) => (a === TEST_AREA_ID ? -1 : b === TEST_AREA_ID ? 1 : 0));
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
 * (3) obszar testowy. Nieznany identyfikator – ostrzeżenie w konsoli i następne źródło.
 * @returns {{ id: string, from: 'adres'|'zapis'|'domyślny', warnings: string[] }}
 */
export function resolveInitialArea({ search = '', stored = null, areas = AREAS } = {}) {
  const warnings = [];
  const known = Object.keys(areas);
  const fromUrl = new URLSearchParams(search).get('obszar');
  if (fromUrl !== null) {
    if (known.includes(fromUrl)) return { id: fromUrl, from: 'adres', warnings };
    warnings.push(`Nieznany obszar w adresie („obszar=${fromUrl}”) – dostępne: ${known.join(', ')}; użyto zapisanego wyboru albo obszaru testowego.`);
  }
  if (typeof stored === 'string' && known.includes(stored)) return { id: stored, from: 'zapis', warnings };
  return { id: TEST_AREA_ID, from: 'domyślny', warnings };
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
  if (!area.layers || area.layers.length === 0) return { changed: true, id: requestedId, data: null, error: null, message: null };
  try {
    return { changed: true, id: requestedId, data: await load(area), error: null, message: null };
  } catch (error) {
    return { changed: true, id: TEST_AREA_ID, data: null, error, message: msgDataMissing(areaLabel(requestedId, areas), error), requested: requestedId };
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
 * Zgodność danych obszaru przy odtwarzaniu (format dziennika 3): sumy SHA-256 z nagłówka (`meta.areaSha256`) wobec sum
 * wczytanych plików (`loadAreaData(...).sha256`). Zwraca null (zgodne) albo komunikat odrzucenia po polsku.
 */
export function areaShaMismatch(logSha, dataSha, label = 'obszaru') {
  const same = logSha && dataSha && logSha.nmt === dataSha.nmt && logSha.obstacles === dataSha.obstacles;
  if (same) return null;
  const fmt = (s) => (s ? `NMT 1 m ${s.nmt}, NMPT − NMT 1 m ${s.obstacles}` : 'brak');
  return `Dziennik odrzucony: sumy SHA-256 danych ${label} w dzienniku (${fmt(logSha)}) różnią się od wczytanych plików (${fmt(dataSha)}) – lot nagrano na innych danych terenu, odtworzenie nie byłoby porównywalne.`;
}
