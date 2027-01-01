// Paczka kursowa: npm run build:kurs → dist-kurs/ (tylko symulator z obszarem szkoleniowym, logowanie i strona instruktora).
// Strony logowania i instruktora to gotowe pliki z kurs-strony/ – bez wspólnych modułów z symulatorem, więc serwer może
// udostępnić logowanie bez sesji, a resztę tylko po zalogowaniu. Katalog public/ (dane obszarów) nie jest kopiowany.
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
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
        <button id="btn-logout">Wyloguj</button>
        <button id="btn-instructor" hidden>Panel instruktora</button>
        <p class="status bad" id="account-error" role="alert" hidden></p>
      </div>
      ${WIDOK}`;

/** Zamiana dokładnie jednego miejsca w index.html; inaczej błąd buildu zamiast cichego braku. */
function zamien(html, z, na) {
  if (html.split(z).length !== 2) throw new Error(`build:kurs – w index.html oczekiwano jednego miejsca: ${z}`);
  return html.replace(z, na);
}

export default defineConfig({
  define: { ...base.define, __KURS__: 'true' },
  publicDir: 'kurs-strony',
  plugins: [{
    name: 'paczka-kursowa',
    transformIndexHtml: { order: 'pre', handler: (html) => zamien(zamien(zamien(html, LINK_TESTU, ''), WIDOK, KONTO), LACZE, ZAJECIA) },
  }],
  build: {
    outDir: 'dist-kurs',
    emptyOutDir: true,
    rollupOptions: { input: { sim: resolve(import.meta.dirname, 'index.html') } },
  },
});
