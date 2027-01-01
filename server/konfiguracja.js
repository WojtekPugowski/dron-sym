// Konfiguracja serwera kursowego: zmienne środowiskowe z bezpiecznymi wartościami domyślnymi i wszystkie wartości
// przyjęte w jednym miejscu. Kod nie zależy od dostawcy serwera (decyzja z 01.01.2027).
import { resolve } from 'node:path';

const KATALOG = resolve(import.meta.dirname, '..');

/** Wartości przyjęte (bez źródła w przepisach lub normach) – zmieniaj tylko tutaj. */
export const WARTOSCI = Object.freeze({
  prob: 5, // polecenie Wojtka, 01.01.2027: błędne próby na konto do blokady
  blokadaMs: 60_000, // polecenie Wojtka, 01.01.2027: czas blokady konta
  sesjaMs: 12 * 3600_000, // polecenie Wojtka, 01.01.2027: ważność sesji od zalogowania (bez przedłużania)
  zajeciaMs: 12 * 3600_000, // polecenie Wojtka, 01.01.2027: zapomniane zajęcia zamykają się same
  kodZnakow: 8, // polecenie Wojtka: co najmniej 8
  hasloMinZnakow: 12, // polecenie Wojtka: co najmniej 12
  sekretMaxZnakow: 200, // wartość przyjęta
  trescMaxB: 4096, // wartość przyjęta: limit treści żądania POST
  // wartość przyjęta: limit wpisu z lotu. Największy prawdziwy wpis (ćw. 3, 8 i 9 – miary przebiegów) ma ok. 2 kB; zapas
  // na dłuższe liczby i kolejne przebiegi, a nadal za mało, by zapełnić pamięć serwera
  wpisMaxB: 16_384,
  lotowNaKonto: 5000, // wartość przyjęta: ok. 10 MB na konto; konta służą kolejnym kursom, a usuwania jeszcze nie ma
  zadanieMs: 15_000, // wartość przyjęta: najdłuższy czas odbioru żądania
  zamkniecieMs: 3000, // wartość przyjęta: czas na dokończenie odpowiedzi przy zamykaniu serwera
  // wartość przyjęta: koszt scrypt – 32 MB na obliczenie, najwyżej 4 naraz (pula wątków Node), czyli ok. 128 MB z 1 GB
  scrypt: Object.freeze({ N: 32768, r: 8, p: 3 }),
});

/** @param {Record<string, string|undefined>} env */
export function konfiguracja(env = process.env) {
  const nasluch = env.DRONSYM_NASLUCH || 'localhost';
  const portTekst = env.DRONSYM_PORT || '8787';
  const port = Number(portTekst);
  if (!/^\d+$/.test(portTekst) || port < 1 || port > 65535) throw new Error(`DRONSYM_PORT: nieprawidłowy port „${portTekst}” (1–65535).`);

  const adres = env.DRONSYM_ADRES || `http://localhost:${port}`;
  let url;
  try {
    url = new URL(adres);
  } catch {
    throw new Error(`DRONSYM_ADRES: nieprawidłowy adres „${adres}” (przykład: https://symulator.example).`);
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.pathname !== '/' || url.search || url.hash || url.username || url.password) {
    throw new Error('DRONSYM_ADRES: podaj sam adres http(s), bez ścieżki, parametrów i danych logowania.');
  }
  return {
    nasluch,
    port,
    adresPubliczny: url.origin,
    katalogDanych: resolve(KATALOG, env.DRONSYM_DANE || 'server-dane'),
    katalogPaczki: resolve(KATALOG, 'dist-kurs'),
  };
}
