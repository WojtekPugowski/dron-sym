// Paczka kursowa: npm run build:kurs → dist-kurs/ (tylko symulator z obszarem szkoleniowym, logowanie i strona instruktora).
// Strony logowania i instruktora to gotowe pliki z kurs-strony/ – bez wspólnych modułów z symulatorem, więc serwer może
// udostępnić logowanie bez sesji, a resztę tylko po zalogowaniu. Katalog public/ (dane obszarów) nie jest kopiowany.
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import base from './vite.config.js';

const LINK_TESTU = '<p class="muted small"><a href="/input-test.html">Test wejścia i kalibracja →</a></p>';
const NAGLOWEK = '<h1>dron-sym <span class="muted">v1</span></h1>';
const KONTO = `${NAGLOWEK}
        <div class="account"><strong id="account-name">—</strong><button id="btn-logout" class="small-btn">Wyloguj</button></div>
        <p class="status bad" id="account-error" role="alert" hidden></p>`;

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
    transformIndexHtml: { order: 'pre', handler: (html) => zamien(zamien(html, LINK_TESTU, ''), NAGLOWEK, KONTO) },
  }],
  build: {
    outDir: 'dist-kurs',
    emptyOutDir: true,
    rollupOptions: { input: { sim: resolve(import.meta.dirname, 'index.html') } },
  },
});
