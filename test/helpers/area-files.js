// Pomoc testów (nie test): dane obszaru z public/obszary/<id>/ w Node – ta sama ścieżka co w przeglądarce (loadAreaData:
// kontrola rozmiaru i sum SHA-256 wobec opisu obszaru), tylko fetch zastąpiony odczytem pliku.
import { existsSync, readFileSync } from 'node:fs';
import { loadAreaData, areaLayers } from '../../src/areas/loader.js';

export const PUBLIC_DIR = 'public/';

/** fetch zastępczy: adres „/obszary/…” → plik public/obszary/…; brak pliku – odpowiedź 404. */
export const publicFetch = (root = PUBLIC_DIR) => async (url) => {
  const f = root + url.replace(/^\//, '');
  if (!existsSync(f)) return { ok: false, status: 404 };
  const b = readFileSync(f);
  return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
};

/** Brakujące pliki warstw potrzebnych do sceny i kolizji (NMT 1 m, NMPT − NMT 1 m, ortofotomapa). */
export function missingAreaFiles(area, root = PUBLIC_DIR) {
  return Object.values(areaLayers(area)).filter((l) => l && !existsSync(root + l.file)).map((l) => root + l.file);
}

/** Wczytuje dane obszaru jak aplikacja (rozmiar + SHA-256). */
export const loadAreaFromPublic = (area, root = PUBLIC_DIR) => loadAreaData(area, { fetchFn: publicFetch(root), baseUrl: '/' });

/** Komunikat pominięcia testu bez plików danych. */
export const msgNoAreaFiles = (id, missing) =>
  `brak plików danych obszaru „${id}” (${missing.join(', ')}) – przygotuj je: node tools/prepare-area.mjs (docs/test-reczny.md, krok P5-1)`;
