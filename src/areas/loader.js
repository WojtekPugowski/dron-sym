// Ładowanie danych obszaru ćwiczeń (P5 etap 3A; decyzje z 25.11.2026): opis z src/areas/*.json (importowany przy
// budowie), pliki danych z public/obszary/<id>/ przez fetch. Bez DOM. Kontrola rozmiaru każdego pliku wobec opisu
// (rozmiarB); sumy SHA-256 sprawdza test (test/terrain-data.test.js), nie aplikacja. Błędy – polskie komunikaty.
// Brak plików (świeży klon bez danych) → wyjątek AreaDataError z komunikatem; aplikacja wraca do obszaru testowego.
import przybyslawice from './przybyslawice.json';
import test1x1 from './test-1x1.json';

/** Opisy obszarów (id → opis). */
export const AREAS = { 'test-1x1': test1x1, przybyslawice };

export class AreaDataError extends Error {}

/** Ścieżka bazowa aplikacji (Vite: import.meta.env.BASE_URL); w Node – „/”. */
const defaultBase = () => (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || '/';

/** Warstwy danych obszaru potrzebne do sceny: NMT 1 m (obliczenia), NMPT − NMT 1 m, ortofotomapa. */
export function areaLayers(area) {
  const find = (kind, pred = () => true) => (area.layers || []).find((l) => l.kind === kind && pred(l));
  return {
    nmt: find('nmt', (l) => l.resolutionM === 1),
    obstacles: find('nmpt'),
    ortofoto: find('ortofoto'),
  };
}

async function fetchChecked(fetchFn, url, layer, nazwa) {
  let res;
  try {
    res = await fetchFn(url);
  } catch (e) {
    throw new AreaDataError(`Nie udało się pobrać pliku danych obszaru (${nazwa}, ${url}): ${e && e.message ? e.message : e}`);
  }
  if (!res.ok) {
    throw new AreaDataError(`Brak pliku danych obszaru: ${nazwa} (${url}, odpowiedź ${res.status}). Dane obszaru przygotowuje narzędzie tools/prepare-area.mjs (pliki są poza repozytorium).`);
  }
  const buf = await res.arrayBuffer();
  if (buf.byteLength !== layer.rozmiarB) {
    throw new AreaDataError(`Zły rozmiar pliku danych obszaru: ${nazwa} (${url}) ma ${buf.byteLength} B, opis obszaru podaje ${layer.rozmiarB} B – dane nie pasują do opisu, przygotuj je ponownie (tools/prepare-area.mjs).`);
  }
  return buf;
}

/**
 * Pobiera NMT 1 m, NMPT − NMT 1 m i ortofotomapę obszaru z public/obszary/<id>/.
 * @param {object} area – opis obszaru (z AREAS)
 * @param {{ fetchFn?: typeof fetch, baseUrl?: string }} [o]
 * @returns {Promise<{ area: object, layers: object, nmt: ArrayBuffer, obstacles: ArrayBuffer, ortofoto: ArrayBuffer }>}
 */
export async function loadAreaData(area, { fetchFn = globalThis.fetch, baseUrl = defaultBase() } = {}) {
  const layers = areaLayers(area);
  for (const [k, l] of Object.entries(layers)) {
    if (!l) throw new AreaDataError(`Opis obszaru „${area.id}” nie ma warstwy ${k}`);
  }
  const url = (l) => `${baseUrl}${l.file}`;
  const [nmt, obstacles, ortofoto] = await Promise.all([
    fetchChecked(fetchFn, url(layers.nmt), layers.nmt, 'NMT 1 m'),
    fetchChecked(fetchFn, url(layers.obstacles), layers.obstacles, 'NMPT − NMT 1 m'),
    fetchChecked(fetchFn, url(layers.ortofoto), layers.ortofoto, 'ortofotomapa'),
  ]);
  return { area, layers, nmt, obstacles, ortofoto };
}
