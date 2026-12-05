// Ładowanie danych obszaru ćwiczeń (P5 etap 3A; decyzje z 25.11.2026): opis z src/areas/*.json (importowany przy
// budowie), pliki danych z public/obszary/<id>/ przez fetch. Bez DOM. Kontrola rozmiaru każdego pliku wobec opisu
// (rozmiarB). Od P5 etapu 4B (format dziennika 3) także sumy SHA-256 siatek NMT 1 m i NMPT − NMT 1 m – liczone raz przy
// ładowaniu (crypto.subtle.digest; w Node to samo API – globalThis.crypto) i porównane z opisem obszaru; trafiają do
// nagłówka dziennika (meta.areaSha256). Ortofotomapa – tylko rozmiar (obraz, nie model). Błędy – polskie komunikaty.
// Brak plików (świeży klon bez danych) albo niezgodna suma → wyjątek AreaDataError z komunikatem; aplikacja wraca do
// obszaru testowego. Serwer deweloperski dla brakującego pliku zwraca stronę HTML z kodem 200 – taka odpowiedź jest
// traktowana jak brak pliku (P5 etap 5).
// P17 etap 1 (format dziennika 4): pliki obiektów obszarów (`przeszkodyPlik` – obszar testowy i szkoleniowy) importowane
// jako tekst (`?raw`); SHA-256 bajtów UTF-8 tego tekstu → meta.przeszkodySha256, dane – JSON.parse z TEGO SAMEGO tekstu
// (suma obejmuje dokładnie to, co trafia do modelu). Końce linii plików obszarów – `.gitattributes` (eol=lf).
import przybyslawice from './przybyslawice.json';
import test1x1 from './test-1x1.json';
import szkoleniowy from './szkoleniowy.json';
import test1x1PrzeszkodyText from './test-1x1-przeszkody.json?raw';
import szkoleniowyPacholkiText from './szkoleniowy-pacholki.json?raw';

/** Opisy obszarów (id → opis). Obszar szkoleniowy – ukryty w interfejsie do P17 etapu 2 (HIDDEN_AREAS w areaSelect.js). */
export const AREAS = { 'test-1x1': test1x1, przybyslawice, szkoleniowy };

function objectFile(area, text, file) {
  if (area.przeszkodyPlik !== file) throw new Error(`Opis obszaru „${area.id}”: przeszkodyPlik ${area.przeszkodyPlik} – oczekiwano ${file}`);
  const data = JSON.parse(text);
  if (data.obszar !== area.id) throw new Error(`Plik obiektów ${file}: obszar „${data.obszar}”, oczekiwano „${area.id}”`);
  return Object.freeze({ areaId: area.id, file, text, data });
}

/**
 * Pliki obiektów obszarów (id obszaru → { file, text, data }): `text` – treść pliku (do SHA-256), `data` – JSON.parse
 * z tego samego tekstu. Obszar 1 – bez pliku obiektów (obiekty z NMPT − NMT, chronione przez areaSha256).
 */
export const OBJECT_FILES = Object.freeze({
  'test-1x1': objectFile(test1x1, test1x1PrzeszkodyText, 'src/areas/test-1x1-przeszkody.json'),
  szkoleniowy: objectFile(szkoleniowy, szkoleniowyPacholkiText, 'src/areas/szkoleniowy-pacholki.json'),
});

/** Czy obszar ma plik obiektów (wtedy dziennik musi mieć meta.przeszkodySha256). */
export const hasObjectFile = (areaId) => Object.prototype.hasOwnProperty.call(OBJECT_FILES, areaId);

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

const PREPARE_HINT = 'Dane obszaru przygotowuje narzędzie tools/prepare-area.mjs (pliki są poza repozytorium).';

/** Czy zamiast pliku przyszła strona HTML: nagłówek Content-Type albo początek treści (`<!doctype html` / `<html`). */
function isHtmlResponse(res, buf) {
  const type = (res.headers && res.headers.get('content-type')) || '';
  if (/^\s*text\/html\b/i.test(type)) return true;
  const head = new TextDecoder().decode(new Uint8Array(buf, 0, Math.min(buf.byteLength, 256)));
  return /^\s*<(!doctype\s+html|html)\b/i.test(head);
}

async function fetchChecked(fetchFn, url, layer, nazwa) {
  let res;
  try {
    res = await fetchFn(url);
  } catch (e) {
    throw new AreaDataError(`Nie udało się pobrać pliku danych obszaru (${nazwa}, ${url}): ${e && e.message ? e.message : e}`);
  }
  if (!res.ok) {
    throw new AreaDataError(`Brak pliku danych obszaru: ${nazwa} (${url}, odpowiedź ${res.status}). ${PREPARE_HINT}`);
  }
  const buf = await res.arrayBuffer();
  if (isHtmlResponse(res, buf)) {
    throw new AreaDataError(`Brak pliku danych obszaru: ${nazwa} (${url}, odpowiedź ${res.status} – przyszła strona HTML zamiast pliku). ${PREPARE_HINT}`);
  }
  if (buf.byteLength !== layer.rozmiarB) {
    throw new AreaDataError(`Zły rozmiar pliku danych obszaru: ${nazwa} (${url}) ma ${buf.byteLength} B, opis obszaru podaje ${layer.rozmiarB} B – dane nie pasują do opisu, przygotuj je ponownie (tools/prepare-area.mjs).`);
  }
  return buf;
}

/** SHA-256 bufora jako 64 znaki szesnastkowe (Web Crypto: przeglądarka – bezpieczny kontekst, Node – globalThis.crypto). */
export async function sha256Hex(buf) {
  const subtle = globalThis.crypto && globalThis.crypto.subtle;
  if (!subtle) throw new AreaDataError('Brak Web Crypto (crypto.subtle) – nie można sprawdzić sum SHA-256 danych obszaru (wymagany bezpieczny kontekst: localhost albo HTTPS).');
  const d = new Uint8Array(await subtle.digest('SHA-256', buf));
  let h = '';
  for (const b of d) h += b.toString(16).padStart(2, '0');
  return h;
}

/** Suma SHA-256 pliku wobec opisu obszaru; niezgodność → AreaDataError (ten sam komunikat i powrót co przy braku plików). */
function checkSha256(h, layer, nazwa, url) {
  if (h !== layer.sha256) {
    throw new AreaDataError(`Niezgodna suma SHA-256 pliku danych obszaru: ${nazwa} (${url}) – opis obszaru podaje ${layer.sha256}, plik ma ${h}; dane nie pasują do opisu, przygotuj je ponownie (tools/prepare-area.mjs).`);
  }
  return h;
}

/** SHA-256 tekstu (bajty UTF-8) jako 64 znaki szesnastkowe. */
export function sha256Text(text) {
  return sha256Hex(new TextEncoder().encode(text));
}

const objectShaCache = new Map();
/**
 * SHA-256 pliku obiektów obszaru (meta.przeszkodySha256) – liczona raz na obszar; obszar bez pliku obiektów – null.
 * @returns {Promise<string|null>}
 */
export function objectFileSha256(areaId) {
  if (!hasObjectFile(areaId)) return Promise.resolve(null);
  if (!objectShaCache.has(areaId)) {
    const p = sha256Text(OBJECT_FILES[areaId].text);
    p.catch(() => objectShaCache.delete(areaId)); // błąd (np. brak Web Crypto) – bez zapamiętania
    objectShaCache.set(areaId, p);
  }
  return objectShaCache.get(areaId);
}

/** Sumy SHA-256 plików obiektów wszystkich obszarów z plikiem: { [areaId]: string }. */
export async function objectFilesSha256() {
  const ids = Object.keys(OBJECT_FILES);
  const sums = await Promise.all(ids.map((id) => objectFileSha256(id)));
  return Object.fromEntries(ids.map((id, i) => [id, sums[i]]));
}

const nowMs = () => (globalThis.performance && typeof globalThis.performance.now === 'function' ? globalThis.performance.now() : 0);

/**
 * Pobiera NMT 1 m, NMPT − NMT 1 m i ortofotomapę obszaru z public/obszary/<id>/.
 * @param {object} area – opis obszaru (z AREAS)
 * @param {{ fetchFn?: typeof fetch, baseUrl?: string }} [o]
 * @returns {Promise<{ area: object, layers: object, nmt: ArrayBuffer, obstacles: ArrayBuffer, ortofoto: ArrayBuffer,
 *   sha256: { nmt: string, obstacles: string }, sha256Ms: number }>} – `sha256Ms` – czas liczenia sum (tylko pomiar)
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
  const t0 = nowMs();
  const [shaNmt, shaObstacles] = await Promise.all([sha256Hex(nmt), sha256Hex(obstacles)]);
  const sha256Ms = nowMs() - t0;
  // kolejność sprawdzania stała (najpierw NMT) – ten sam komunikat niezależnie od tego, która suma policzy się pierwsza
  checkSha256(shaNmt, layers.nmt, 'NMT 1 m', url(layers.nmt));
  checkSha256(shaObstacles, layers.obstacles, 'NMPT − NMT 1 m', url(layers.obstacles));
  return { area, layers, nmt, obstacles, ortofoto, sha256: { nmt: shaNmt, obstacles: shaObstacles }, sha256Ms };
}
