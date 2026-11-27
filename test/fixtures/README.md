# Dane wzorcowe testów

**Stan na 27.11.2026 (P5 etap 4B – dziennik format 3).** Oba pliki są w formacie 2, który od formatu 3 jest odrzucany
przy odtwarzaniu (`importLog`: „Dziennik w formacie 2 nie jest obsługiwany…”).

**Zgodność modelu z kolizjami z dziennikami formatu 2 – potwierdzona w commicie `b4b4c2f` (P5 etap 4A, 27.11.2026):**
`test/collisions.test.js` odtwarzał oba pliki z kolizjami bit w bit – `dziennik-p3-bez-zoomu.json` 114/114 próbek, skrót
końcowy `277a2472`; `dziennik-chrome.json` 94/94 próbek, skrót końcowy `13eba456` (lot bez kontaktu z przeszkodą). W 4B
porównania usunięte (format 3 odrzuca format 2; decyzja Wojtka z 27.11.2026).

## `dziennik-chrome.json` – dziennik wzorcowy z Chrome

- Lot nagrany w Chrome na macOS według kroku Z-6 z `docs/test-reczny.md` (profil „4T”, z ruchem zoomu i gimbala), format 2.
  Wzorzec z 24.11.2026 (Wojtek): rewizja modelu `fd3e0c7`, ziarno 3959639262, 94 próbki, skrót końcowy `13eba456`,
  gimbal 70°, powiększenie 20,275515172593096× (po odtworzeniu w Node identycznie).
- **P5 etap 4B (27.11.2026): plik bez zmian do kroku Z-6.** `test/chrome-log.test.js` pomijany z ostrzeżeniem
  „format 2 – czeka na nowy wzorzec Z-6 (dziennik formatu 3, docs/test-reczny.md)”. Po kroku Z-6 Wojtek nadpisze plik
  dziennikiem formatu 3 (i zatwierdzi commitem).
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
