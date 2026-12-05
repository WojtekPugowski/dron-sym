# Dane wzorcowe testów

**Stan na 05.12.2026 (P17 etap 1 – dziennik format 4).** `dziennik-chrome.json` – aktualny wzorzec Z-6 (format 4, nagrany przez Wojtka w Chrome 05.12.2026);
`dziennik-format3.json` – dawny wzorzec Z-6 (format 3), stały plik do testu odrzucenia formatu 3;
`dziennik-p3-bez-zoomu.json` – format 2, stały plik do testu odrzucenia formatu 2;
`dziennik-chrome-szkolenie.json` – wzorzec Z-7 (obszar szkoleniowy) – **brak do kroku Z-7**;
`scena-testowa-bryly.json` – bryły sceny obszaru testowego sprzed P17 etapu 2 (zrzut z commita `0d660d6`).

## `dziennik-chrome.json` – dziennik wzorcowy z Chrome (Z-6)

- **Aktualny wzorzec:** Wojtek, Chrome, 05.12.2026: format 4, obszar `test-1x1`, profil `m4t`, kategoria otwarta, ziarno 1, rewizja modelu `6b8c16b`, wersja 1.0.0, zapisano 2026-12-05T12:53:34.133Z, 22 059 kroków, 184 z 184 próbek zgodnych, skrót końcowy `7f86aa73` (Chrome = Node), przyczyna końca `reset`, gimbal −2,5000000000000395°, powiększenie 4,48984819323748× (identyczne w Chrome i po odtworzeniu), suma pliku obiektów zgodna (`93b58e5d9d2053b045a23c18986c49ea86f7c6a4cf6dff18e87e092c87c37f3b`); kontroler w nagłówku `pilot-usb`, w trakcie sesji zmiana na `klawiatura` (strumień `settings`). `npm test` po podmianie: 556 zaliczonych, 2 pominięte (`replay-file` bez pliku, Z-7); skróty
  scenariuszy P5 bez zmian.
- `test/area-select.test.js` sprawdza format 4, bieżącą rewizję (bez `-dirty`), obszar `test-1x1` i koniec `reset`, a
  `test/chrome-log.test.js` – sumę SHA-256 pliku przeszkód obszaru testowego (`meta.przeszkodySha256`) i skróty wszystkich próbek.
- Poprzednie wzorce: 28.11.2026 (format 3, rewizja `2d33b0d`, skrót `c9ad1f77`) – przeniesiony do `dziennik-format3.json`;
  24.11.2026 (format 2, rewizja `fd3e0c7`, skrót `13eba456`) – zastąpiony.
- **Wzorzec Z-6 nagrywany w obszarze testowym** (scena 1×1 km, `areaId` `test-1x1`, `meta.areaSha256` = `null`, `meta.przeszkodySha256` =
  suma `src/areas/test-1x1-przeszkody.json`): odtwarza się bez danych GUGiK, więc `npm test` porównuje go także na świeżym klonie.
  Odtworzenie lotu z obszaru 1 sprawdza osobno `test/replay-file.test.js` (`DZIENNIK=…`) i `test/area1-flight.test.js` (pomijane bez plików).
- **Zasada:** po każdej zmianie plików symulacji (lista niżej) nagraj nowy wzorzec (krok Z-6) i podmień ten plik; nowy wzorzec
  może zawierać zoom i ruch gimbala.
- Test: `test/chrome-log.test.js` w każdym `npm test` – odtworzenie w Node, skróty wszystkich próbek i skrót
  końcowy muszą być zgodne z nagraniem w Chrome.
- **Rewizja modelu** (`meta.modelRevision`) = skrót ostatniego commita zmieniającego pliki symulacji
  (`tools/model-revision.mjs`: `src/sim/core`, `src/sim/flightModel.js`, `src/sim/session.js`, `src/sim/zoom.js`, `src/profiles.js`,
  `src/input/gimbal.js`, `src/config.js`, od P5 etapu 4A także `src/sim/terrain.js` i `src/areas/test-1x1-przeszkody.json`),
  z dopiskiem `-dirty` przy niezatwierdzonych zmianach w tych plikach. Commity z samą dokumentacją albo testami nie zmieniają rewizji.
  Plik pachołków obszaru szkoleniowego jest **poza** tą listą – chroni go suma SHA-256 w nagłówku.
- **Brak pliku albo stary format** (inny niż `LOG_FORMAT`): test pomijany z ostrzeżeniem.
- **Inna rewizja modelu niż w pliku (wariant a, decyzja z 23.11.2026):** test pomijany z ostrzeżeniem
  „Dziennik wzorcowy z rewizji X, model w rewizji Y – nagraj nowy wzorzec (docs/test-reczny.md, krok Z-6)”.
  Zgodna rewizja – pełne porównanie. Niezależnie od wzorca zgodność Chrome = Node pilnuje
  `test/browser-math.test.js` (ten sam lot przy różnych wariantach `Math.*`).
- **Nowy wzorzec po zmianie fizyki:** po commicie zmieniającym pliki symulacji nagraj lot jak w kroku Z-6 (docs/test-reczny.md), w konsoli
  `copy(__sim.logJson(0))`, potem `pbpaste > test/fixtures/dziennik-chrome.json` i commit pliku.

## `dziennik-format3.json` – stały dziennik formatu 3 (dawny wzorzec Z-6)

- Wzorzec Z-6 z 28.11.2026 (Wojtek, Chrome): obszar testowy, „4T”, ziarno 1, kontroler klawiatura, rewizja `2d33b0d`,
  21 183 kroki, 177 próbek, skrót końcowy `c9ad1f77`, przyczyna końca `reset`.
- **Stały plik – nie podmieniać.** Używany w `test/log-format.test.js` – **test odrzucenia formatu 3** (`importLog`: `MSG_FORMAT_3`).
- Kontrola zgodności modelu P17 etapu 1 (05.12.2026, jednorazowo, bez zapisu w repo): wejścia tego dziennika odtworzone w kodzie
  formatu 4 (z pominięciem odrzucenia formatu) – skrót końcowy `c9ad1f77`, 177 z 177 próbek zgodnych.

## `dziennik-chrome-szkolenie.json` – wzorzec Z-7 (obszar szkoleniowy)

- **Brak do kroku Z-7** (docs/test-reczny.md, sekcja „P17 etap 2”): jeden lot w obszarze szkoleniowym – start, przelot nad pachołkami, na końcu celowe uderzenie w pachołek (decyzja z 05.12.2026); zapis `pbpaste > test/fixtures/dziennik-chrome-szkolenie.json`. Test `test/chrome-log-szkolenie.test.js` – pomijany z ostrzeżeniem,
  dopóki brak pliku; potem: suma SHA-256 pliku pachołków (`meta.przeszkodySha256` wobec `src/areas/szkoleniowy-pacholki.json`), świat
  kolizji z `areaCollisionWorld`, skróty wszystkich próbek i skrót końcowy jak w Chrome.
- Zmiana rozstawu pachołków (plik poza `SIM_PATHS`) → niezgodna suma → nagraj Z-7 ponownie (Z-6 bez zmian).

## `scena-testowa-bryly.json` – bryły sceny obszaru testowego

- Wiersz na bryłę: rodzaj, x, y, z, skala, typ geometrii, wymiary, kolor. Zrzut ze sceny z commita `0d660d6` (przed P17 etapem 2).
- **Stały plik** – `test/scene-szkolenie.test.js` pilnuje, że obraz obszaru testowego się nie zmienił; podmieniać tylko przy świadomej zmianie sceny.

## `dziennik-p3-bez-zoomu.json` – stały dziennik z P3 (format 2)

- Dawny wzorzec z P3 (kopia z commita `e538944`): rewizja modelu `0602bc3`, profil `m4t`, ziarno 2228299390, 13 643 kroki,
  114 próbek, skrót końcowy `277a2472`; **bez ruchu zoomu**.
- **Stały plik – nie podmieniać przy nowych wzorcach.** Używany w:
  - `test/log-format.test.js` – **test odrzucenia formatu 2** (od P5 etapu 4B): `importLog` rzuca błąd z komunikatem `MSG_FORMAT_2`;
  - `test/zoom.test.js` – odczyt surowego JSON (bez `importLog`): dziennik bez ruchu zoomu → `zoomFromLog` = 1×.
