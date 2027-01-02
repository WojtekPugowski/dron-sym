// Paczka kursowa: npm run build:kurs → dist-kurs/ (symulator tylko z obszarem szkoleniowym, „Sprawdź stanowisko”, logowanie i
// strona instruktora).
// Strony logowania i instruktora to gotowe pliki z kurs-strony/ – bez wspólnych modułów z symulatorem, więc serwer może
// udostępnić logowanie bez sesji, a resztę tylko po zalogowaniu. Katalog public/ (dane obszarów) nie jest kopiowany.
// Panel instruktora dostaje dwa pliki ze źródeł symulatora (oba pod /instruktor/, czyli tylko dla instruktora):
// wynik-tabela.js – kopia src/sim/wynikTabela.js (bez importów), slownik.json – nazwy i dozwolone wartości.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { slownikWynikow } from './src/sim/slownikWynikow.js';
import base from './vite.config.js';

const LINK_TESTU = '<p class="muted small"><a href="/input-test.html">Test wejścia i kalibracja →</a></p>';
const WIDOK = '<div class="dock-group" id="dock-view">';
// komunikat o zajęciach (src/sim/zajecia.js) w kolumnie komunikatów nad obrazem
const LACZE = '<div id="link-lost" class="area-msg" role="alert" hidden></div>';
const ZAJECIA = `${LACZE}
        <div id="lesson-msg" class="area-msg" role="status" hidden></div>`;
// grupa „Konto” na panelu dolnym, przed „Widok i dźwięk”
const KONTO = `<div class="dock-group" id="dock-account">
        <h2>Konto: <strong id="account-name">—</strong></h2>
        <p class="muted" id="lesson-mode"></p>
        <p class="muted" id="results-queue" role="status"></p>
        <button id="btn-logout">Wyloguj</button>
        <button id="btn-station">Sprawdź stanowisko</button>
        <button id="btn-instructor" hidden>Panel instruktora</button>
        <p class="status bad" id="account-error" role="alert" hidden></p>
        <button id="btn-logout-anyway" hidden>Wyloguj mimo to</button>
      </div>
      ${WIDOK}`;

// uwagi i ocenę wpisuje instruktor w swoim panelu – na ekranie lotu sekcje ukryte (elementy zostają dla app.js)
const UWAGI = `<section>
            <h2><label for="exercise-notes">`;
const OCENA = `<section>
            <h2>Ocena instruktora</h2>`;
const ukryj = (sekcja) => sekcja.replace('<section>', '<section hidden>');
const UWAGA_WYNIKU = '<p class="muted small">Ocena automatyczna to wskazówka';

const ZAMIANY = [
  [LINK_TESTU, ''],
  [WIDOK, KONTO],
  [LACZE, ZAJECIA],
  [UWAGI, ukryj(UWAGI)],
  [OCENA, ukryj(OCENA)],
  [UWAGA_WYNIKU, UWAGA_WYNIKU.replace('<p', '<p id="exercise-result-note"')],
];

/** Zamiany dotyczą wyłącznie index.html (transformIndexHtml działa na każdą stronę wejściową). Zamiana dokładnie jednego miejsca w index.html; inaczej błąd buildu zamiast cichego braku. */
function zamien(html, z, na) {
  if (html.split(z).length !== 2) throw new Error(`build:kurs – w index.html oczekiwano jednego miejsca: ${z}`);
  return html.replace(z, () => na);
}

export default defineConfig({
  define: { ...base.define, __KURS__: 'true' },
  publicDir: 'kurs-strony',
  plugins: [{
    name: 'paczka-kursowa',
    transformIndexHtml: { order: 'pre', handler: (html, { path }) => (path === '/index.html' ? ZAMIANY.reduce((h, [z, na]) => zamien(h, z, na), html) : html) },
    generateBundle() {
      const czytaj = (p) => readFileSync(resolve(import.meta.dirname, p), 'utf8');
      const plik = (fileName, source) => this.emitFile({ type: 'asset', fileName, source });
      plik('instruktor/wynik-tabela.js', czytaj('src/sim/wynikTabela.js'));
      plik('instruktor/slownik.json', JSON.stringify(slownikWynikow(JSON.parse(czytaj('src/training/cwiczenia.json')))));
    },
  }],
  build: {
    outDir: 'dist-kurs',
    emptyOutDir: true,
    rollupOptions: { input: { sim: resolve(import.meta.dirname, 'index.html'), stanowisko: resolve(import.meta.dirname, 'stanowisko.html') } },
  },
});
