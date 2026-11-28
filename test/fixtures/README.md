# Dane wzorcowe testów

**Stan na 28.11.2026 (P5 etap 4 zamknięty).** `dziennik-chrome.json` – wzorzec w formacie 3 (Z-6 po zmianie modelu, Chrome);
`dziennik-p3-bez-zoomu.json` – format 2, stały plik, służy do testu odrzucenia formatu 2 (`importLog`: „Dziennik w formacie 2 nie jest obsługiwany…”).

## `dziennik-chrome.json` – dziennik wzorcowy z Chrome

- **Aktualny wzorzec (Z-6, Wojtek, Chrome, 28.11.2026):** format 3, obszar testowy (`test-1x1`), profil „4T”, kontroler klawiatura, ziarno 1,
  rewizja modelu `2d33b0d`, zapisano 2026-11-28T21:29:56.545Z, 21 183 kroki, 177 próbek, skrót końcowy `c9ad1f77`, przyczyna końca `reset`,
  gimbal −3,3333333333333726°, powiększenie 9,624200288656894× (Chrome = Node). `test/chrome-log.test.js` – nie pominięty.
- Poprzedni wzorzec (24.11.2026, format 2, rewizja `fd3e0c7`, 94 próbki, skrót `13eba456`) zastąpiony.
- **Wzorzec Z-6 nagrywany w obszarze testowym** (scena 1×1 km, `areaId` `test-1x1`, `meta.areaSha256` = `null`): odtwarza się
  bez danych GUGiK, więc `npm test` porównuje go także na świeżym klonie (dane obszaru 1 są poza gitem). Odtworzenie lotu
  z obszaru 1 sprawdza osobno `test/replay-file.test.js` (`DZIENNIK=…`, krok P5-11) i `test/area1-flight.test.js` (pomijane bez plików).
- **Zasada:** po każdej zmianie plików symulacji (lista niżej) nagraj nowy wzorzec (krok Z-6) i podmień ten plik; nowy wzorzec
  może zawierać zoom i ruch gimbala.
- Test: `test/chrome-log.test.js` w każdym `npm test` – odtworzenie w Node, skróty wszystkich próbek i skrót
  końcowy muszą być zgodne z nagraniem w Chrome.
- **Rewizja modelu** (`meta.modelRevision`) = skrót ostatniego commita zmieniającego pliki symulacji
  (`tools/model-revision.mjs`: `src/sim/core`, `src/sim/flightModel.js`, `src/sim/session.js`, `src/sim/zoom.js`, `src/profiles.js`,
  `src/input/gimbal.js`, `src/config.js`, od P5 etapu 4A także `src/sim/terrain.js` i `src/areas/test-1x1-przeszkody.json`),
  z dopiskiem `-dirty` przy niezatwierdzonych zmianach w tych plikach. Commity z samą dokumentacją albo testami nie zmieniają rewizji.
- **Stary format** (inny niż `LOG_FORMAT`): test pomijany z ostrzeżeniem „format N – czeka na nowy wzorzec Z-6…”.
- **Inna rewizja modelu niż w pliku (wariant a, decyzja z 23.11.2026):** test pomijany z ostrzeżeniem
  „Dziennik wzorcowy z rewizji X, model w rewizji Y – nagraj nowy wzorzec (docs/test-reczny.md, krok Z-6)”.
  Zgodna rewizja – pełne porównanie. Niezależnie od wzorca zgodność Chrome = Node pilnuje
  `test/browser-math.test.js` (ten sam lot przy różnych wariantach `Math.*`).
- **Nowy wzorzec po zmianie fizyki:** po commicie zmieniającym pliki symulacji nagraj lot jak w kroku Z-6 (docs/test-reczny.md), w konsoli
  `copy(__sim.logJson(0))`, potem `pbpaste > test/fixtures/dziennik-chrome.json` i commit pliku.

## `dziennik-p3-bez-zoomu.json` – stały dziennik z P3 (format 2)

- Dawny wzorzec z P3 (kopia z commita `e538944`): rewizja modelu `0602bc3`, profil `m4t`, ziarno 2228299390, 13 643 kroki,
  114 próbek, skrót końcowy `277a2472`; **bez ruchu zoomu**.
- **Stały plik – nie podmieniać przy nowych wzorcach.** Używany w:
  - `test/log-format.test.js` – **test odrzucenia formatu 2** (od P5 etapu 4B): `importLog` rzuca błąd z komunikatem `MSG_FORMAT_2`;
  - `test/zoom.test.js` – odczyt surowego JSON (bez `importLog`): dziennik bez ruchu zoomu → `zoomFromLog` = 1×.
