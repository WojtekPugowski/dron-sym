// Rewizja modelu do nagłówka dziennika (format 2, decyzja z 23.11.2026): krótki skrót commita z chwili
// budowania lub uruchomienia serwera / testów, z dopiskiem „-dirty” przy niezatwierdzonych zmianach.
// Wartość wstawia Vite (`define` w vite.config.js, odczyt `git` w Node – bez nowych pakietów).
// Rdzeń nie czyta niczego z otoczenia w czasie działania: to stała z chwili budowania.
/* global __MODEL_REVISION__ */

/** Wartość, gdy rewizji nie da się ustalić (np. brak gita). */
export const UNKNOWN_REVISION = 'nieznana';

export const MODEL_REVISION =
  typeof __MODEL_REVISION__ === 'string' && __MODEL_REVISION__ !== '' ? __MODEL_REVISION__ : UNKNOWN_REVISION;
