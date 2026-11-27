# Dane wzorcowe testów

## `dziennik-chrome.json` – dziennik wzorcowy z Chrome

- Lot nagrany w Chrome na macOS według kroku Z-6 z `docs/test-reczny.md` (profil „4T”, z ruchem zoomu i gimbala), format 2.
  **Bieżący wzorzec** (Wojtek, 24.11.2026): rewizja modelu `fd3e0c7`, ziarno 3959639262, 94 próbki, skrót końcowy `13eba456`,
  gimbal 70°, powiększenie 20,275515172593096× (po odtworzeniu w Node identycznie).
- **Zasada:** po każdej zmianie plików symulacji (lista niżej) nagraj nowy wzorzec (krok Z-6) i podmień ten plik; nowy wzorzec
  może zawierać zoom i ruch gimbala.
- Test: `test/chrome-log.test.js` w każdym `npm test` – odtworzenie w Node, skróty wszystkich próbek i skrót
  końcowy muszą być zgodne z nagraniem w Chrome.
- **Rewizja modelu** (`meta.modelRevision`) = skrót ostatniego commita zmieniającego pliki symulacji
  (`tools/model-revision.mjs`: `src/sim/core`, `src/sim/flightModel.js`, `src/sim/session.js`, `src/sim/zoom.js`, `src/profiles.js`,
  `src/input/gimbal.js`, `src/config.js`, od P5 etapu 4A także `src/sim/terrain.js` i `src/areas/test-1x1-przeszkody.json`),
  z dopiskiem `-dirty` przy niezatwierdzonych zmianach w tych plikach.
- **P5 etap 4A (27.11.2026):** nowa rewizja modelu – test wzorcowy pomijany z ostrzeżeniem do nowego wzorca (krok Z-6 po etapie 4B);
  niezależnie od rewizji `test/collisions.test.js` odtwarza ten plik: skróty wszystkich próbek i końcowy nadal zgodne (lot bez kontaktu
  z przeszkodą – kolizje nie zmieniają wyniku).
  Commity z samą dokumentacją albo testami nie zmieniają rewizji.
- **Inna rewizja modelu niż w pliku (wariant a, decyzja z 23.11.2026):** test pomijany z ostrzeżeniem
  „Dziennik wzorcowy z rewizji X, model w rewizji Y – nagraj nowy wzorzec (docs/test-reczny.md, krok Z-6)”.
  Zgodna rewizja – pełne porównanie. Niezależnie od wzorca zgodność Chrome = Node pilnuje
  `test/browser-math.test.js` (ten sam lot przy różnych wariantach `Math.*`).
- **Nowy wzorzec po zmianie fizyki:** po commicie zmieniającym pliki symulacji nagraj lot jak w kroku Z-6 (docs/test-reczny.md), w konsoli
  `copy(__sim.logJson(0))`, potem `pbpaste > test/fixtures/dziennik-chrome.json` i commit pliku.

## `dziennik-p3-bez-zoomu.json` – stały dziennik z P3 (zgodność wsteczna)

- Dawny wzorzec z P3 (kopia z commita `e538944`): rewizja modelu `0602bc3`, profil `m4t`, ziarno 2228299390, 13 643 kroki,
  114 próbek, skrót końcowy `277a2472`; **bez ruchu zoomu**.
- **Stały plik – nie podmieniać przy nowych wzorcach.** Używany w `test/zoom.test.js` (dziennik formatu 2 bez zoomu → `zoomFromLog` = 1×).
  Nie jest porównywany z bieżącym modelem w `test/zoom.test.js` (inna rewizja) – tylko odczyt `inputs`. Od P5 etapu 4A
  `test/collisions.test.js` odtwarza go z kolizjami: skróty zgodne (114/114, `277a2472`).
