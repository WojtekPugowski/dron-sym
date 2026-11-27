// Dziennik lotu: format, eksport i import JSON (docs/architektura-fizyki.md §2.1 – FlightLog).
//
// Strumienie z numerem kroku t:
//   inputs   – ramki wejścia (tylko zmiany; obowiązują do następnej zmiany),
//   settings – zmiany ustawień zastosowane w kroku t: przełącznik (`switchPos`), pozycja F
//              (`fPosition`), parametry, akcesoria, tryb gimbala (`gimbalMode`), rodzaj kontrolera (`controller`, format 3),
//   commands – polecenia z krokiem wykonania t,
//   events   – zdarzenia szyny (t, seq),
//   samples  – próbki stanu ze skrótem co N kroków.
// meta.savedAt to metadana poza symulacją – podaje ją wywołujący (rdzeń nie czyta zegara).

// Numer formatu dziennika. Zasada od P3 (decyzja z 23.11.2026): każda zmiana formatu dziennika
// (pola, strumienie, znaczenie wartości) = nowy numer formatu.
//   1 – `meta.init` z P3: switchPos, fPosition, mode, gimbalMode, withAccessories, params.
//   2 – (23.11.2026) model liczy sin, cos, atan2, exp, hypot własnym modułem (src/sim/core/dmath.js) – wyniki
//       inne niż w formacie 1 (różnice w ostatnich bitach), więc dzienniki formatu 1 są nieporównywalne;
//       nowe pole nagłówka `meta.modelRevision` – rewizja modelu (src/sim/core/modelRevision.js).
//   3 – (27.11.2026, P5 etap 4B) kolizje z terenem i obiektami (etap 4A) oraz nowe pola:
//       `meta.areaSha256` – sumy SHA-256 siatek obszaru { nmt, obstacles } (NMT 1 m, NMPT − NMT 1 m; obszar
//         testowy – null), liczone przy ładowaniu danych (src/areas/loader.js);
//       `meta.collision` – pole `collision` profilu { promienKuliM, progTerenuMs };
//       `meta.controller` – rodzaj kontrolera na starcie sesji (CONTROLLERS); zmiana w trakcie sesji – wpis
//         `settings` z kluczem `controller` (od następnego kroku) i zdarzenie `ustawienia.zmiana` { klucz: 'kontroler' };
//       `end.przyczyna` – przyczyna końca sesji (END_REASONS), także w danych zdarzenia `sesja.koniec`;
//       `InputFrame.buttons` bez `record` i `shutter`.
export const LOG_FORMAT = 3;

/**
 * Rodzaj kontrolera (meta.controller, settings `controller`) – identyfikatory bez nazw producenta i bez gamepad.id.
 * Odpowiadają źródłom wejścia symulatora (src/sim/app.js – `sources`): klawiatura, pad (Gamepad API), pilot USB (Web Serial).
 */
export const CONTROLLERS = Object.freeze(['klawiatura', 'pad', 'pilot-usb']);

/**
 * Przyczyny końca sesji (end.przyczyna): reset przyciskiem, rozbicie (zdarzenie `lot.rozbicie` w tym samym kroku),
 * zmiana ćwiczenia (profil, kategoria, obszar – nowa sesja), zamknięcie lub ukrycie karty (pagehide).
 */
export const END_REASONS = Object.freeze(['reset', 'rozbicie', 'zmiana-ustawien', 'zamkniecie-karty']);

/** Komunikat przy imporcie dziennika formatu 1. */
export const MSG_FORMAT_1 =
  'Dziennik w formacie 1 nie jest obsługiwany: od formatu 2 (23.11.2026) model liczy funkcje matematyczne ' +
  'własnym modułem (dmath), więc skróty dzienników formatu 1 są nieporównywalne. Nagraj lot ponownie.';

/** Komunikat przy imporcie dziennika formatu 2. */
export const MSG_FORMAT_2 =
  'Dziennik w formacie 2 nie jest obsługiwany: od formatu 3 (27.11.2026) model ma kolizje z terenem i obiektami, ' +
  'a dziennik zapisuje sumy kontrolne danych obszaru, parametry kolizji, rodzaj kontrolera i przyczynę końca sesji. ' +
  'Nagraj lot ponownie.';

const SHA256_HEX = /^[0-9a-f]{64}$/;

export function createLog(meta) {
  return { format: LOG_FORMAT, meta: structuredClone(meta), inputs: [], settings: [], commands: [], events: [], samples: [], end: null };
}

/** Eksport do tekstu JSON. `savedAt` (np. ISO 8601) – opcjonalna metadana zapisu. */
export function exportLog(log, { savedAt } = {}) {
  const out = structuredClone(log);
  out.meta.savedAt = savedAt ?? out.meta.savedAt ?? null;
  return JSON.stringify(out);
}

const ARRAYS = ['inputs', 'settings', 'commands', 'events', 'samples'];

/** Import z tekstu JSON z walidacją struktury. Rzuca błąd z opisem po polsku. */
export function importLog(text) {
  let log;
  try {
    log = JSON.parse(text);
  } catch (err) {
    throw new Error(`Dziennik nie jest poprawnym JSON: ${err.message}`);
  }
  if (!log || typeof log !== 'object') throw new Error('Dziennik musi być obiektem');
  if (log.format === 1) throw new Error(MSG_FORMAT_1);
  if (log.format === 2) throw new Error(MSG_FORMAT_2);
  if (log.format !== LOG_FORMAT) throw new Error(`Nieobsługiwana wersja formatu dziennika: ${log.format} (obsługiwana: ${LOG_FORMAT})`);
  const m = log.meta;
  if (!m || typeof m !== 'object') throw new Error('Brak nagłówka dziennika (meta)');
  if (!Number.isInteger(m.seed)) throw new Error('Nagłówek: brak ziarna (seed)');
  if (typeof m.modelRevision !== 'string' || m.modelRevision === '') throw new Error('Nagłówek: brak rewizji modelu (modelRevision)');
  if (!m.exercise || typeof m.exercise.profileId !== 'string') throw new Error('Nagłówek: brak profilu drona');
  if (!['otwarta', 'szczegolna'].includes(m.exercise.flightCategory)) throw new Error('Nagłówek: kategoria lotu musi być „otwarta” albo „szczegolna”');
  if (!(m.hz > 0)) throw new Error('Nagłówek: brak częstotliwości kroku (hz)');
  if (!m.init || typeof m.init !== 'object') throw new Error('Nagłówek: brak stanu początkowego (init)');
  if (typeof m.init.switchPos !== 'string') throw new Error('Nagłówek: brak pozycji przełącznika trybów (init.switchPos)');
  const c = m.collision;
  if (!c || !(c.promienKuliM > 0) || !(c.progTerenuMs > 0)) throw new Error('Nagłówek: brak parametrów kolizji (collision.promienKuliM, collision.progTerenuMs)');
  if (!CONTROLLERS.includes(m.controller)) throw new Error(`Nagłówek: nieznany rodzaj kontrolera (controller): ${m.controller} (dozwolone: ${CONTROLLERS.join(', ')})`);
  const a = m.areaSha256;
  if (a !== null && !(a && SHA256_HEX.test(a.nmt) && SHA256_HEX.test(a.obstacles))) {
    throw new Error('Nagłówek: sumy SHA-256 danych obszaru (areaSha256) muszą być null albo { nmt, obstacles } (64 znaki szesnastkowe)');
  }
  for (const k of ARRAYS) if (!Array.isArray(log[k])) throw new Error(`Dziennik: pole „${k}” musi być tablicą`);
  if (log.end !== null && log.end !== undefined && !END_REASONS.includes(log.end.przyczyna)) {
    throw new Error(`Koniec dziennika: nieznana przyczyna końca sesji (end.przyczyna): ${log.end.przyczyna} (dozwolone: ${END_REASONS.join(', ')})`);
  }
  return log;
}
