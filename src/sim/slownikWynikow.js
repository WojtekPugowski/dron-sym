// Słownik wyników lotów: dozwolone identyfikatory i ich nazwy. Powstaje w buildzie paczki kursowej (vite.kurs.config.js →
// instruktor/slownik.json) z tych samych danych co symulator; używa go panel instruktora (nazwy) i serwer (lista
// dozwolonych wartości). Bez DOM i bez importów `?raw` – działa w konfiguracji Vite. Poza SIM_PATHS.
// Nazwy kontrolerów, przyczyn końca i rozbicia – teksty robocze, komunikaty.md, „Wyniki lotów i tryby zajęć”.
import { CATEGORY_LABELS, PROFILES } from '../profiles.js';

export const KONTROLERY = Object.freeze({ klawiatura: 'klawiatura', pad: 'pad', 'pilot-usb': 'pilot USB', scenariusz: 'scenariusz' });
export const PRZYCZYNY_KONCA = Object.freeze({
  reset: 'Reset',
  rozbicie: 'rozbicie',
  'zmiana-ustawien': 'zmiana ustawień',
  'zamkniecie-karty': 'zamknięcie karty albo wylogowanie',
});
export const ROZBICIE = Object.freeze({ teren: 'teren', obiekt: 'obiekt' });
export const LOT_SWOBODNY = 'Lot swobodny'; // = LABEL_FREE_FLIGHT (test/wyniki.test.js)

/** @param {object} dane – zawartość src/training/cwiczenia.json */
export function slownikWynikow(dane) {
  return {
    cwiczenia: Object.fromEntries(dane.cwiczenia.map((c) => [c.id, {
      nazwa: `${c.numer}. ${c.nazwa}`,
      warianty: Object.fromEntries(c.warianty.map((w) => [w.id, w.etykieta])),
    }])),
    lotSwobodny: LOT_SWOBODNY,
    kategorie: { ...CATEGORY_LABELS },
    profile: Object.fromEntries(Object.entries(PROFILES).map(([id, p]) => [id, p.label])),
    kontrolery: KONTROLERY,
    przyczynyKonca: PRZYCZYNY_KONCA,
    rozbicie: ROZBICIE,
  };
}
