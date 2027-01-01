# Plan P17 – obszar szkoleniowy „pachołki”

**Cel pliku:** plan kroku P17 (obszar szkoleniowy z pachołkami i ćwiczeniami manewrów STS-01) – zakres, etapy, determinizm, format dziennika 4, ocena, przeloty wzorcowe, testy, model na każdy etap i pytania do Wojtka. **Dokument – bez implementacji.**

**Stan na 05.12.2026** (etap 0). Stan wyjściowy: commit `430085b` (= `origin/main`, drzewo czyste, P5 zamknięte), rewizja modelu `2d33b0d`, dziennik format 3, wzorzec Z-6 `c9ad1f77` (obszar testowy). Materiał wejściowy: `claude/symulator_modul_szkoleniowy.md` (stan 01.12.2026, poza repozytorium) i docx „Manewry do szkolenia STS-01” (10 manewrów, 6 kryteriów; teksty – [wiedza/cwiczenia-sts01.md](wiedza/cwiczenia-sts01.md)); ustalenia Wojtka z 01.12.2026 i 05.12.2026.

**Zasada liczb:** każda wartość bez źródła w docs/wiedza/ jest oznaczona **ILUSTRACYJNE** (w danych i w kodzie – `ilustracyjne`), do czasu potwierdzenia przez Wojtka (pomiar w terenie, decyzja) albo źródło.

**Decyzje:** 01.12.2026 (pytania 1, 8, 10, 14) i 05.12.2026 (pozostałe, w tym 17–24 po schematach docx; decyzje A1–A7, B1–B4 i założenia C do etapu 1) – [wiedza/decyzje.md](wiedza/decyzje.md). „Do potwierdzenia” z §k – rozstrzygnięte 05.12.2026.

**Etap 1 zamknięty 05.12.2026** – commit `6b8c16b` i commit zamykający „P17 etap 1: zamknięcie – wzorzec Z-6 formatu 4 (05.12.2026)”; Z-6 OK (skrót końcowy `7f86aa73`). **Etap 2 zamknięty 05.12.2026** (scena, lista, kamery; P17-1…P17-3 i Z-7 OK – Wojtek, Chrome; wzorzec Z-7, skrót końcowy `f4c09842`). **Etap 3 zamknięty 05.12.2026** – commit `942597e` i commit zamykający „P17 etap 3: zamknięcie – test P17-4 (05.12.2026)”; P17-4 OK (Wojtek, Chrome). **Etap 4 zrobiony w kodzie 05.12.2026** (tor zadany, miary oceny, wynik po locie, ocena instruktora; commit „P17 etap 4: tor zadany i miary oceny, widok wyniku”) – **zamknięty 01.01.2027** (P17-5 krok 4 na ekranie – Wojtek, Chrome). **Etap 6 zamknięty 01.01.2027** („Wskazówki”; N-1…N-4 i N-6 OK). Zakres etapu 1: dziennik format 4, kształt pachołka, świat kolizji z zewnątrz, dane obszaru i pachołków; obszar szkoleniowy był ukryty do etapu 2. Gdzie decyzje z 05.12.2026 (etap 1) różnią się od zapisów niżej, obowiązują decyzje – zapisy poprawione.

---

## Decyzje 01.12.2026

Wojtek, 01.12.2026 – wszystkie zgodnie z rekomendacjami planu (przeniesione do [wiedza/decyzje.md](wiedza/decyzje.md) 05.12.2026):

1. **Wariant kolizji W1 zatwierdzony (pytanie 14).** Wszystkie zmiany modelu – format dziennika 4, `onStep` w `replay()`, nowy kształt pachołka w `terrain.js`, zmiany w `flightLog.js` i `loop.js` – w **jednym etapie 1**: jedna nowa rewizja modelu, jeden nowy wzorzec Z-6 (obszar testowy), nowy wzorzec Z-7 w obszarze szkoleniowym. Świat kolizji obszaru szkoleniowego przekazywany z zewnątrz; plik pachołków poza `SIM_PATHS`, chroniony sumą SHA-256 w nagłówku.
2. **Układ pachołków do czasu pomiaru (pytanie 1).** 5 m = odległość od H do **bliższej krawędzi** kwadratu (H poza kwadratem); przy boku 20 m środek kwadratu 15 m na północ od H. Wartości ILUSTRACYJNE; **plik danych ma je jako parametry**. Wymiary z terenu poda Wojtek.
3. **Ocena w dzienniku (pytanie 8).** `meta.exercise.ocena` dopisywana **przy zakończeniu sesji**, jako obiekt z własną wersją miar – zmiana miar nie wymusza formatu 5.
4. **Suma pliku obiektów dla każdego obszaru (pytanie 10).** Suma SHA-256 pliku obiektów (przeszkód) w nagłówku dziennika **także dla obszaru testowego** (zamiast `null`); końce linii `eol=lf` dla plików obszarów (`.gitattributes`), żeby suma była ta sama na każdym systemie.

## a) Zakres i ustalenia

Cel modułu: osobny obszar do pierwszego kontaktu kursanta z manewrami przed ich przećwiczeniem w terenie. Teren schematyczny jak „Obszar testowy” (płaski, bez danych GUGiK, `meta.areaSha256 = null`), obszar lotu wyznaczają pachołki drogowe. Układ w symulatorze ma odpowiadać układowi w terenie – wymiary poda Wojtek.

Ustalenia Wojtka z 01.12.2026 (wpisane w [wiedza/decyzje.md](wiedza/decyzje.md)):
1. Krok **P17 – obszar szkoleniowy**, po zamknięciu P5.
2. **Dziennik formatu 4:** suma SHA-256 pliku pachołków w nagłówku (rewizja modelu sama nie wykryje zmiany rozstawu, gdy plik jest poza `SIM_PATHS`); `meta.exercise` rozszerzone o identyfikator ćwiczenia i wynik oceny; wartość `'scenariusz'` w `CONTROLLERS` (otwarta pozycja z 28.11.2026).
3. **Kolizje:** rekomendacja – świat kolizji przekazywany z zewnątrz (jak `collisionWorldOf` w `src/sim/areaSelect.js`), bez dopisywania obszaru w `collisionWorldFor` w `src/sim/core/loop.js`. Analiza zgodności z determinizmem – §c.
4. **Scena:** `src/sim/scene.js:383` (gałąź bez danych rastrowych) uogólnić na plik przeszkód danego obszaru.
5. Lista „Obszar” z nową pozycją i nowa lista „Ćwiczenie”.

Poza P17 (zależności):

| Krok | Co przejmuje / od czego zależy P17 |
|---|---|
| P8 | dryf w A (ATTI) i wiatr – ćwiczenie 10 **zablokowane** w P17 z opisem „wymaga P8” (decyzja 05.12.2026) |
| P12 | nakładka szkoleniowa w telemetrii (odległość od terenu) – nakładka prowadząca P17 ma być z nią spójna wizualnie (ten sam mechanizm „włączana przez instruktora, domyślnie wyłączona”) |
| P13 | panel instruktora i przełączniki – do P13 przełącznik nakładki i pole uwag w interfejsie symulatora (pytanie 9); pobieranie dziennika z interfejsu |
| P14 | omówienie po locie i kryteria oceny sytuacji awaryjnych (decyzja z 21.11.2026: kryteria – w P14). Ocena manewrów P17 to **osobna** ocena (kryteria z docx), omówienie P14 może ją pokazać |

## b) Stan wyjściowy w kodzie (01.12.2026)

- **Obszar testowy:** opis `src/areas/test-1x1.json` (`layers: []`, `przeszkodyPlik`), przeszkody `src/areas/test-1x1-przeszkody.json` (w `SIM_PATHS`) – kształty `walec` i `prostopadloscian` + drzewa z wzorca; czytane przez scenę (`buildObstacles`, `src/sim/scene.js:105-158`) i kolizje (`testAreaBoxes`, `src/sim/terrain.js:110`).
- **Świat kolizji obszaru testowego jest w rdzeniu:** `collisionWorldFor(areaId, world)` (`src/sim/core/loop.js:37-41`) – gdy `world` podany, używa go; dla `test-1x1` buduje `createBoxWorld(testAreaBoxes(TEST_OBSTACLES))` z importu pliku przeszkód; dla innego obszaru bez `world` – wyjątek. **Ścieżka „świat z zewnątrz” już istnieje** (obszar 1: `collisionWorldOf` w `areaSelect.js:93`, przekazywane przez `app.js:124` i w Node przez `replay(log, { world })`).
- **Scena:** `scene.js:383` – bez `areaData` zawsze rysuje płaski teren 1×1 km i przeszkody **obszaru testowego** (import wpisany na stałe, `scene.js:6`).
- **Lista „Obszar”:** `AREAS` w `src/areas/loader.js` (opis importowany przy budowie), etykiety `AREA_LABELS` w `areaSelect.js`; obszar bez warstw (`layers: []`) – wybór bez ładowania (`selectArea`).
- **Dziennik:** `meta.exercise = { profileId, flightCategory, areaId }` (`loop.js:133`), walidacja w `importLog` (`src/sim/core/flightLog.js`); `CONTROLLERS = ['klawiatura', 'pad', 'pilot-usb']` – bez `'scenariusz'`; `meta.areaSha256` – `null` albo `{ nmt, obstacles }`.
- **Odtwarzanie:** `replay()` (`loop.js:366`) krokuje pętlę wewnętrznie, **bez punktu zaczepienia na każdy krok** – miary oceny z odtworzenia wymagają go (§c, §f).
- **Scenariusze:** `src/scenarios/autopilot.js` – sterowanie do punktu (`sticksTo`, `holdAt`, `yawTo`, `settledAt`), bez śledzenia toru ciągłego (łuk, okrąg); `ScenarioRun` – fazy z warunkiem końca. W `app.js:624` scenariusz wymaga `areaData` – dla obszaru bez rastrów do zmiany.
- **Kurs:** 0° = północ, 90° = wschód (`flightModel.js:4`); układ: x – wschód, z – południe (północ = −z), y – w górę.
- **Wartości STS-01** (< 5 m/s, 120 m) – [wiedza/przepisy.md](wiedza/przepisy.md), od 05.12.2026; sprawdzone w tekście przepisu 05.12.2026 (EUR-Lex, wersja skonsolidowana 01.05.2025).

## c) Determinizm: świat kolizji z zewnątrz, `SIM_PATHS`, rewizja, Z-6

### c.1. Czy „świat z zewnątrz” jest zgodny z determinizmem

Tak, pod trzema warunkami:
1. **Geometria kolizji wyłącznie w `src/sim/terrain.js` (w `SIM_PATHS`).** Kod poza `SIM_PATHS` (np. `areaSelect.js`) tylko wybiera funkcję i podaje dane (dispatch), bez żadnych obliczeń geometrii. Zmiana sposobu budowania brył = zmiana `terrain.js` = nowa rewizja (wykrywalne).
2. **Dane pachołków poza `SIM_PATHS` są chronione sumą SHA-256 w nagłówku (format 4)** i sprawdzane przy odtwarzaniu – niezgodność = odrzucenie z komunikatem (jak `areaShaMismatch` dla obszaru 1). Zmiana rozstawu nie zmienia rewizji, ale dziennik nagrany na starym rozstawie nie odtworzy się po cichu na nowym.
3. **Jedna wspólna funkcja budowy świata** w aplikacji i w Node (`test/replay-file.test.js`, testy) – jak `collisionWorldOf` dziś. `collisionWorldFor` w rdzeniu zostaje bez zmian: dla nieznanego obszaru bez `world` rzuca wyjątek – odtworzenie dziennika obszaru szkoleniowego bez świata nie przejdzie po cichu na pustej płaszczyźnie (pożądane).

**Suma SHA-256 – czego dokładnie.** Vite importuje JSON jako obiekt (bajty pliku niedostępne). Rekomendacja: import tekstu (`…json?raw` – działa w Vite i w vitest), SHA-256 bajtów UTF-8 tego tekstu (`sha256Hex` z `loader.js`), `JSON.parse` z **tego samego** tekstu – suma obejmuje dokładnie to, co trafia do modelu. Końce linii: **`.gitattributes` z `eol=lf` dla plików obszarów** (decyzja 4 z 01.12.2026) – ta sama suma na każdym systemie. **Obszar testowy także dostaje sumę** pliku `test-1x1-przeszkody.json` (decyzja 4): plik zostaje w `SIM_PATHS` i nadal jest importowany w `loop.js` jako obiekt; suma liczona z tekstu tego samego pliku – dodatkowa kontrola obok rewizji.

### c.2. Czego nie da się uniknąć: zmiana rdzenia przez format 4

Rekomendacja „świat z zewnątrz” unika wpisania obszaru do rdzenia, **ale nie unika nowej rewizji i nowego wzorca Z-6**, bo format 4 zmienia pliki w `src/sim/core/` (w `SIM_PATHS`):
- `flightLog.js` – `LOG_FORMAT = 4`, `CONTROLLERS` + `'scenariusz'`, walidacja nowych pól, komunikat `MSG_FORMAT_3` (format 3 odrzucany – jak formaty 1 i 2);
- `loop.js` – zapis nowych pól nagłówka (opcje `SimLoop`: identyfikator ćwiczenia, suma pliku przeszkód), punkt zaczepienia kroku w `replay()` (`onStep` – tylko odczyt, bez wpływu na stan; potrzebny do miar oceny z odtworzenia);
- ewentualnie `terrain.js` – nowy kształt `pacholek` w `testAreaBoxes` (§d.2).

Skutek: nowa rewizja modelu, dzienniki formatu 3 (także wzorzec `c9ad1f77` i `dziennik-p3-bez-zoomu.json` w testach formatu) – do przeglądu; `test/chrome-log.test.js` pominięty z ostrzeżeniem do nowego Z-6.

### c.3. Warianty i koszt

| Wariant | Opis | Rewizja / Z-6 | Koszt przy zmianach rozstawu (pomiary Wojtka) |
|---|---|---|---|
| **W1 (zatwierdzony 01.12.2026)** | Świat z zewnątrz; plik pachołków **poza** `SIM_PATHS`, SHA-256 w nagłówku; **wszystkie** zmiany rdzenia i `terrain.js` w **jednym** etapie (etap 1) | 1 nowa rewizja, 1 nowy Z-6 (obszar testowy) + nowy wzorzec w obszarze szkoleniowym (Z-7, §h) | zmiana pliku pachołków – bez nowej rewizji; stare dzienniki odrzucane przez SHA; Z-7 do ponownego nagrania (Z-6 bez zmian) |
| W2 | Obszar w rdzeniu: `collisionWorldFor` zna obszar szkoleniowy, plik pachołków importowany w `loop.js` i **w** `SIM_PATHS` (jak `test-1x1-przeszkody.json`) | 1 nowa rewizja na start | **każda** korekta rozstawu = nowa rewizja + nowy Z-6 – drogie, dopóki rozstaw nie jest zmierzony |
| W3 | Jak W1, ale zmiany rdzenia w dwóch etapach (np. format 4 osobno, kształt pachołka później) | 2 nowe rewizje, 2× Z-6 | jak W1 |

Warunek W1: pola formatu 4 zaprojektowane od razu z zapasem (np. `ocena` jako obiekt z własną wersją – §g), żeby etapy 3–5 nie wymuszały formatu 5.

### c.4. `SIM_PATHS` w P17

| Plik | `SIM_PATHS` | Uzasadnienie |
|---|---|---|
| `src/sim/core/flightLog.js`, `src/sim/core/loop.js` | **już są** (zmiana → nowa rewizja) | format 4, `onStep` w `replay` |
| `src/sim/terrain.js` | **już jest** (zmiana → nowa rewizja) | kształt `pacholek` → prostopadłościan opisany |
| `src/areas/test-1x1-przeszkody.json` | już jest, treść **bez zmian** | geometria obszaru testowego nietknięta; od formatu 4 także suma SHA-256 w nagłówku (decyzja 4 z 01.12.2026) |
| `src/areas/szkoleniowy-pacholki.json` (nowy; nazwa ILUSTRACYJNA) | **nie** | chroniony SHA-256 w nagłówku (ustalenie 2) |
| `src/areas/szkoleniowy.json` (opis obszaru, nowy) | nie | napis źródła, punkt startu, nazwa – nie wpływa na model (jak `test-1x1.json`) |
| `src/training/` (nowy: dane ćwiczeń, tor zadany, miary oceny) | nie | ocena czyta stan, nie zmienia go; wynik w dzienniku – pochodny (§g) |
| `src/scenarios/` (przeloty wzorcowe) | nie | źródło wejścia (zasada z 28.11.2026) |
| `src/sim/scene.js`, `areaSelect.js`, `app.js`, nakładka prowadząca | nie | obraz, interfejs, dispatch |
| `src/sim/session.js` | już jest | zmiana tylko jeśli konieczna (dziś przekazuje `...o` do `SimLoop`); jeśli się zmieni – w etapie 1 |

Uwaga: punkt startu obszaru szkoleniowego (0, 0, płaska ziemia y = 0 – decyzja 05.12.2026) – jak w obszarze testowym; jeśli opis obszaru miałby wpływać na model (inny `groundY`, inny punkt startu), musi trafić do danych objętych SHA albo do `SIM_PATHS`.

## d) Dane obszaru i pachołków

### d.1. Układ (propozycja – ILUSTRACYJNE do czasu pomiaru w terenie)

Układ symulacji: początek w punkcie startu H, x – wschód, z – południe (północ = −z). Kursant stoi przy H i patrzy na północ; dziób drona od kursanta = kurs 0°.

**Niespójność w materiale – rozstrzygnięta (decyzja 2 z 01.12.2026):** „kwadrat o boku 20 m, środek 5 m na północ od punktu startu” dawał kwadrat z ∈ [−15, +5] – H wewnątrz kwadratu, wbrew „Lądowisko H … poza kwadratem”. Do czasu pomiaru w terenie: **5 m = odległość od H do bliższej krawędzi**, środek kwadratu 15 m na północ od H (ILUSTRACYJNE; wymiary z terenu poda Wojtek).

| Element | Położenie (x, z) [m] – ILUSTRACYJNE | Uwagi |
|---|---|---|
| H (lądowisko, punkt startu) | (0, 0) | poza kwadratem |
| K1 – bliski lewy | (−10, −5) | lewy = zachód z punktu widzenia kursanta |
| K2 – daleki lewy | (−10, −25) | |
| K3 – daleki prawy | (+10, −25) | |
| K4 – bliski prawy | (+10, −5) | |
| K5 – środkowy bliższy | (0, −10) | na osi kwadratu, 5 m od środka w stronę pilota; ćw. 5–9 |
| K6 – środkowy dalszy | (0, −20) | na osi kwadratu, 5 m od środka w stronę przeciwną do pilota; ćw. 5, 8, 9 |

- Parametry w pliku danych: bok `a` (20 m), odległość bliższej krawędzi od H (5 m), odsunięcie K5/K6 od środka kwadratu wzdłuż osi (5 m) – ILUSTRACYJNE. Położenia K1…K6 **liczone z parametrów** jedną funkcją `conePositions` w `src/sim/terrain.js` (kolizje i scena – decyzja B1 z 05.12.2026); po pomiarze w terenie plik może podać `x`, `z` wprost – wtedy one obowiązują.
- Okrąg wokół K5, r = 4 m (ćw. 6, 7): x ∈ [−4, +4], z ∈ [−14, −6]; punkt najbliższy pilotowi (0, −6). Okręgi r = 5 m wokół K5 i K6 (ćw. 5, 8): styczne w środku kwadratu (0, −15), x ∈ [−5, +5], z ∈ [−25, −5] – **dotykają boku bliższego i dalszego** (margines wyjścia 1 m). Promień 5 m = odsunięcie K5/K6: zmiana odsunięcia po pomiarze zmienia styczność.
- Trasa ćw. 9 przy tym położeniu: odcinki ok. 11,2 / 18,0 / 20,0 / 11,2 / 18,0 m; zmiany kierunku ok. 97° (K5), 124° (K2), 153° (K3), 97° (K6); odcinki się nie przecinają; K2→K3 biegnie po boku obrysu.

### d.2. Pachołek

- Obraz: stożek (ścięty), pomarańczowy, dwa jasnoszare pasy odblaskowe, kwadratowa podstawa; bez tekstur.
- Wymiary: wysokość 0,5 m (materiał: „ok. 0,5 m, typowo” – ILUSTRACYJNE), podstawa kwadratowa 0,30 × 0,30 m (ILUSTRACYJNE, do zmierzenia), promień góry 0,03 m (ILUSTRACYJNE).
- Kolizje: prostopadłościan opisany na bryle – podstawa × wysokość (po stronie bezpiecznej, jak walce i stożki obszaru testowego). Wymaga kształtu `pacholek` w `testAreaBoxes` (`terrain.js`) **albo** zapisu w danych jako `prostopadloscian` dla kolizji i osobnego pola „wygląd” dla sceny (bez zmiany `terrain.js`). Rekomendacja: nowy kształt w `terrain.js` w etapie 1 (ta sama rewizja co format 4) – jedna definicja bryły dla obrazu i kolizji, jak dziś.
- Kolizja z pachołkiem = rozbicie i koniec lotu, bez wyjątku (05.12.2026).

### d.3. Pliki

- `src/areas/szkoleniowy.json` – opis obszaru (`schemat` 1, `id`, `namePl` „Obszar szkoleniowy (pachołki)”, `anchor: null`, `sizeM` 1000 × 1000 m, H = (0, 0), płaski teren bez drzew, budynku i masztu (05.12.2026), `napisZrodla` – np. „Obszar szkoleniowy – bez danych GUGiK” (tłumaczenie robocze → komunikaty.md), `takeoffPoints` z H, `layers: []`, `przeszkodyPlik`).
- `src/areas/szkoleniowy-pacholki.json` – pachołki (id K1…K6, y0, opcjonalnie x, z z pomiaru; parametry układu `uklad`, kształt `pacholek`, opis, stan pomiaru, „stan na”).
- Rejestracja w `AREAS` (`loader.js`) i `AREA_LABELS` (`areaSelect.js`); obszar był ukryty do etapu 2 (`HIDDEN_AREAS`, decyzja B2); od etapu 2 – na liście.

## e) Ćwiczenia 1–10

Źródło tekstów: [wiedza/cwiczenia-sts01.md](wiedza/cwiczenia-sts01.md) (dosłownie z docx; zasady zamiany terminów w interfejsie – tamże). Etykiety i komunikaty – [wiedza/komunikaty.md](wiedza/komunikaty.md). Ćw. 9 nie ma opisu (do uzupełnienia – nie dopisywać).

Każde ćwiczenie w danych (`src/training/cwiczenia.json`, nazwa ILUSTRACYJNA): `id`, `nazwa`, `opis`, `pozwalaOpanowac[]`, `kryteria[]`, `warianty[]`, `przebiegi[]` (np. dwa kierunki, dwa przeloty), `tor` (odcinki i łuki względem id pachołków), `wysokoscZadana`, `regulaKursu` (`staly` | `styczny` | `na-pachołek`), `progi`, `wymaga`.

Wysokości nad ziemią (wartości Wojtka) i tory (05.12.2026):

| Nr | Tor zadany | Wysokość | Reguła kursu | Warianty / przebiegi | Początek toru |
|---|---|---|---|---|---|
| 1 | K1→K4→K3→K2→K1 (przeciwnie do zegara); krótkie zatrzymanie w każdym narożniku (A2, 05.12.2026) | 2 m | stały (ustalany na początku) | – | K1 |
| 2 | jak 1 | 2 m | styczny; obrót w narożniku na zawisie (A3, 05.12.2026) | – | K1 |
| 3 | jak 1 | K1 2 m, K2 4 m, K3 2 m, K4 4 m; w narożniku obrót na zawisie, potem wznoszenie / zniżanie do następnego narożnika (A3) | styczny | – | K1 |
| 4 | jak 1, łuki wewnętrzne r = 5 m (ILUSTRACYJNE); „narożnik” = środek łuku (2,07 m od pachołka) | 2 m (domyślny) albo 2 / 4 m jak w 3 | styczny | wariant: stała / zmiana wysokości | K1 (środek łuku) |
| 5 | ósemka wokół K5 i K6, r = 5 m (ILUSTRACYJNE); dalsza pętla przeciwnie, bliższa zgodnie; najpierw bliższa (A1, 05.12.2026) | 2 m | stały: I – 0°, II – 180° | wariant: I / II | środek |
| 6 | okrąg wokół K5, r = 4 m (ILUSTRACYJNE) | 2 m | stały 0°, bez yaw | przeciwnie, potem zgodnie | najbliższy pilotowi |
| 7 | jak 6 | 2 m | na pachołek | jak 6 | jak 6 |
| 8 | okręgi r = 5 m (ILUSTRACYJNE): K5, przejście bez zatrzymania, K6 | 2 m | na pachołek; kurs bez oceny 3 m przed i za punktem styczności | K5 przeciwnie, potem zgodnie; K6 odwrotnie | punkt styczności |
| 9 | K1→K5→K2→K3→K6→K4 (ILUSTRACYJNE; trasa bez zmian – A7, 05.12.2026) | 2 m | styczny | przelot 1 z linią, przelot 2 bez | K1 |
| 10 | – | – | – | **zablokowane: „wymaga P8”** | – |

Kierunki „z góry”. „Tyłem / przodem” – z punktu widzenia pilota przy H twarzą na północ. Zmiana kierunku po zatrzymaniu, nawrót bez oceny. Profile: „4T” w obu kategoriach, „Mini4” tylko w otwartej; przeloty wzorcowe na „4T”.

**Instrukcja na ekranie** (05.12.2026): krótkie zasady wykonania wybranego ćwiczenia w panelu ćwiczenia, widoczne przed lotem i w locie, z możliwością zwinięcia; najwyżej 5 punktów; pierwszy punkt „Start z H i dolot do punktu początkowego bez oceny; …”, ostatni z jawnym „bez uderzeń, w obrysie K1–K4; w kategorii szczególnej prędkość < 5 m/s” (A4, A5); teksty – [wiedza/komunikaty.md](wiedza/komunikaty.md); ćw. 10: „wymaga P8”. Zakres: etap 3.

## f) Miary oceny (kryteria 1–6)

Zasady: ocena automatyczna to **wskazówka**, decyduje instruktor; progi w pliku danych ćwiczeń, **ILUSTRACYJNE** (wartości startowe z 05.12.2026); miary liczone z każdego kroku (120 Hz) z odczytu stanu modelu (`pos`, `vel`, `heading`, wejście), bez zmiany stanu.

| Kryterium | Pomiar | Propozycja miary | Próg (ILUSTRACYJNE) |
|---|---|---|---|
| 1. Utrzymanie / prawidłowa zmiana wysokości | auto | odchyłka |y − y_zadane(s)| na torze: max, średnia; y_zadane z profilu wysokości wzdłuż toru | ±1 m (ILUSTRACYJNE) |
| 2. Precyzja toru i manewrów | auto | odległość pozioma od najbliższego punktu toru zadanego: max, średnia; zatrzymania w punktach (odległość w chwili zatrzymania; od 05.12.2026 – najmniejsza odległość z czasu zatrzymania, [wiedza/decyzje.md](wiedza/decyzje.md), „P17 etap 4”, poprawka) | ±1 m (ILUSTRACYJNE) |
| 3. Stabilność i płynność | auto, pomocniczo | zmiana wychyleń drążków na sekundę (średnia kwadratowa), przyspieszenie poziome (średnia kwadratowa) | bez progu na start – tylko wartość |
| 4. Utrzymanie headingu | auto | odchyłka kursu od wymaganego (stały / styczny do toru / na pachołek): max, średnia | ±10° (ILUSTRACYJNE) |
| 5. Świadomość przestrzenna | instruktor | pole oceny instruktora | – |
| 6. Zasady bezpieczeństwa | częściowo auto | rozbicie; wyjście poza obrys K1–K4 o więcej niż margines = próg toru, 1 m ILUSTRACYJNE (czas, największa odległość – tylko pomiar); prędkość względem ziemi ≥ 5 m/s (czas, max) – **tylko kategoria szczególna**; odległość od ziemi > 120 m; reszta – instruktor | wartości z [przepisy.md](wiedza/przepisy.md) (STS-01) |

Szczegóły do etapu 4:
- **Tor zadany** jako ciąg odcinków i łuków z parametrem długości s; rzut położenia na tor (najbliższy punkt, z ograniczeniem do „bieżącego i następnego” elementu, żeby na torze z przecięciami – ósemka – nie przeskakiwać); „wejście w tor” – od pierwszego zbliżenia do punktu początkowego ćwiczenia (§e), „wyjście” – po ostatnim elemencie (start i lądowanie poza oceną).
- Liczone **na żywo w aplikacji** (wynik po zakończeniu ćwiczenia) **i z odtworzenia w Node** (`replay` z `onStep`) – wynik musi być ten sam (test). Reguły arytmetyki jak w scenariuszach: + − × ÷, `Math.sqrt/abs/min/max`, dmath – Chrome = Node.
- Przebiegi (oba kierunki w ćw. 6–8, dwa przeloty w ćw. 9) to kolejne odcinki jednego toru; miary także osobno dla przebiegu (w obiekcie `miary`). Bez oceny: odcinek nawrotu; w ćw. 8 kurs 3 m przed i za punktem styczności. Ćw. 9: użycie przełącznika nakładki w przelocie 2 zapisywane w ocenie.
- Wyjście poza obszar i prędkość – tylko pomiar; symulator nie wymusza przepisów (zasada z CLAUDE.md).

## g) Format dziennika 4

Zmiany wobec formatu 3 (`src/sim/core/flightLog.js`; nazwy pól – propozycja):

| Pole | Wartość | Uwagi |
|---|---|---|
| `meta.exercise.exerciseId` | `string \| null` | `null` – lot swobodny (obszar testowy, obszar 1, obszar szkoleniowy bez ćwiczenia) |
| `meta.exercise.wariant` | `string \| null` | decyzja 05.12.2026 (etap 1) – ćw. 4 i 5; kierunki i przeloty to przebiegi jednej sesji, nie warianty |
| `meta.exercise.ocena` | `null` na starcie; obiekt **dopisywany przy zakończeniu sesji** (decyzja 3 z 01.12.2026) | **pochodna** – nie wpływa na odtworzenie ani skróty; `{ wersja, cwiczeniaSha256, miary: {…}, uwagiInstruktora: string, ocenaInstruktora: {…} }`; `wersja` = wersja miar; walidacja luźna (obiekt z `wersja`) – zmiana miar nie wymusza formatu 5 |
| `meta.przeszkodySha256` | `string \| null` | SHA-256 pliku obiektów (przeszkód) obszaru (§c.1): **obszar szkoleniowy i obszar testowy** (decyzja 4 z 01.12.2026); obszar 1 (bez pliku obiektów – obiekty z rastra) – `null`, chroni go `areaSha256` |
| `CONTROLLERS` | + `'scenariusz'` | ustawiane przez `setController('scenariusz')` na start przelotu wzorcowego (wpis `settings` `controller`), powrót do źródła po końcu |
| format 3 przy imporcie | odrzucany z komunikatem `MSG_FORMAT_3` | jak formaty 1 i 2 |

- `meta.areaSha256` – bez zmian (obszar szkoleniowy – `null`).
- **Zapis oceny (decyzja 3 z 01.12.2026):** nagłówek tworzony jest na starcie sesji (`ocena: null`); ocena dopisywana do `meta.exercise.ocena` przy zakończeniu sesji (`finish()`, razem z `end`).
- **Odtworzenie:** `replay` (albo wywołujący – jak `areaShaMismatch`) sprawdza `meta.przeszkodySha256` wobec wczytanego pliku – w obu obszarach z plikiem obiektów (niezgodność → odrzucenie z komunikatem); opcjonalnie przelicza ocenę i porównuje z zapisaną (ostrzeżenie przy różnicy – inna wersja miar lub danych ćwiczeń).
- Zmiana ćwiczenia = nowa sesja (`end.przyczyna 'zmiana-ustawien'`), tylko na ziemi – jak profil, kategoria i obszar.

## h) Przeloty wzorcowe jako scenariusze

- `src/scenarios/szkolenie.js` (nowy; poza `SIM_PATHS`) – scenariusze ćwiczeń 1–9, w ćw. 4 i 5 dla każdego wariantu, w ćw. 6–8 oba kierunki (10 – po P8), obszar szkoleniowy, profil „4T”, tor z tych samych danych ćwiczeń co ocena (`src/training/`).
- **Rozszerzenie autopilota** (`src/scenarios/autopilot.js`): śledzenie toru ciągłego – prędkość zadana wzdłuż stycznej + korekta poprzeczna ∝ odległość od toru, kurs wg reguły ćwiczenia (stały / styczny / na pachołek); prędkości przelotu i współczynniki – ILUSTRACYJNE. Reguły arytmetyki jak dotąd.
- **Zastosowania:** (1) pokaz dla kursanta (`__sim.scenariusz.uruchom('S17-1')` i przycisk „Pokaż przelot wzorcowy” w panelu ćwiczenia); (2) test geometrii w Node: przelot wzorcowy kończy się bez rozbicia, w obrysie K1–K4, a jego ocena mieści się w progach (sprawdza naraz tor, miary i dane); (3) zapis → odtworzenie bit w bit.
- `app.js`: warunek `areaId !== scn.obszar || !areaData` (`app.js:624`) – dopuścić obszar bez danych rastrowych.
- Dziennik przelotu: `meta.controller` / wpis `settings` = `'scenariusz'`.

## i) Etapy

| Etap | Zakres | Model | Zmienia rewizję |
|---|---|---|---|
| 0 | Wiedza i decyzje (bez kodu) | Sonnet | nie |
| 1 | Rdzeń: format 4, kształt pachołka, świat kolizji z zewnątrz, dane obszaru i pachołków; Z-6 (Z-7 – po etapie 2) | **Opus** | **tak (jedyny)** |
| 2 | Scena i lista „Obszar” (odkrycie obszaru); P17-2 i Z-7 | Sonnet | nie |
| 3 | Lista „Ćwiczenie”, dane ćwiczeń, opis, pole uwag | Sonnet | nie |
| 4 | Tor zadany i miary oceny (na żywo i z odtworzenia) | **Opus** | nie |
| 5 | Przeloty wzorcowe (autopilot toru ciągłego, scenariusze 1–9) | **Opus** | nie |
| 6 | Nakładka prowadząca | Sonnet | nie |
| 7 | Zamknięcie | Sonnet | nie |

### Etap 0 – wiedza i decyzje (Sonnet)
- Odpowiedzi Wojtka na pytania z §k → [wiedza/decyzje.md](wiedza/decyzje.md) (zrobione 05.12.2026; także 17–24).
- [wiedza/cwiczenia-sts01.md](wiedza/cwiczenia-sts01.md) – 10 manewrów i 6 kryteriów z docx (dosłownie, źródło i data), układ pachołków z pomiaru (gdy będzie), stan „ILUSTRACYJNE / zmierzone”.
- [wiedza/przepisy.md](wiedza/przepisy.md) – STS-01: < 5 m/s i 120 m (wpisane 05.12.2026; sprawdzone w tekście przepisu 05.12.2026).
- [wiedza/komunikaty.md](wiedza/komunikaty.md) – teksty interfejsu (etykiety list, napis źródła, komunikat odrzucenia formatu 3 i niezgodnej sumy pachołków) jako tłumaczenia robocze.
- [architektura-fizyki.md](architektura-fizyki.md) §9 – pozycja P17.
- Zrobione, gdy: akceptacja Wojtka.

### Etap 1 – rdzeń, dane, kolizje (Opus)
Wariant W1 (decyzja 1 z 01.12.2026): **wszystkie zmiany modelu P17 w tym jednym etapie** – jedna nowa rewizja, jeden Z-6, nowy Z-7; kolejne etapy nie zmieniają plików z `SIM_PATHS`.
- `flightLog.js`: format 4 (§g) – `exerciseId`, `wariant`, `ocena` (`null` na starcie, obiekt z wersją miar dopisywany przy końcu sesji), `przeszkodySha256`, `'scenariusz'` w `CONTROLLERS`, `MSG_FORMAT_3`; `loop.js`: nowe opcje i pola nagłówka, **`onStep` w `replay()`** (tylko odczyt stanu, bez wpływu na skróty), wpis oceny przy `finish()`; `terrain.js`: kształt `pacholek` w `testAreaBoxes`.
- **SHA-256 pliku obiektów dla obu obszarów** (decyzja 4): `szkoleniowy-pacholki.json` i `test-1x1-przeszkody.json` – import `?raw`, suma w `meta.przeszkodySha256`, sprawdzenie przy odtwarzaniu; **`.gitattributes`** z `eol=lf` dla plików obszarów (`src/areas/*.json`) – przed policzeniem sum zapisanych w testach.
- `src/areas/szkoleniowy.json`, `src/areas/szkoleniowy-pacholki.json` (§d – parametry układu ILUSTRACYJNE, decyzja 2); `loader.js` – `AREAS`, import `?raw`, SHA-256; `areaSelect.js` – wspólna funkcja świata kolizji dla obszaru z plikiem przeszkód (dispatch do `terrain.js`), porównanie sum.
- `app.js`: przekazanie `world` i `przeszkodySha256` (suma gotowa przed pierwszą sesją, także w obszarze testowym); obszar szkoleniowy **całkiem ukryty do etapu 2** (decyzja B2 z 05.12.2026): brak na liście „Obszar”, `?obszar=szkoleniowy` i zapis w localStorage ignorowane – osobny mechanizm `HIDDEN_AREAS`, nie `IN_PREPARATION`.
- Testy: format 4 i odrzucenie formatu 3; suma pliku obiektów w nagłówku w obszarze testowym i szkoleniowym, niezgodność → odrzucenie; `ocena` – `null` w nagłówku na starcie, obiekt po `finish()`, bez wpływu na skróty; kolizja z pachołkiem (rozbicie, `lot.rozbicie` z id pachołka); przelot nad pachołkiem bez kontaktu; zapis → odtworzenie bit w bit w obszarze szkoleniowym; niezgodna suma pachołków → odrzucenie; dispatch świata – ta sama funkcja w aplikacji i w `replay-file`; obszar testowy – loty bez rozbicia jak przed zmianą (porównanie stanu, nie skrótu dziennika – nowy format); `onStep` nie zmienia skrótów.
- Po commicie: **Z-6** (nowy wzorzec formatu 4, obszar testowy – jak 28.11.2026). **Z-7** (wzorzec z obszaru szkoleniowego: Chrome = Node dla świata z zewnątrz; plik `test/fixtures/dziennik-chrome-szkolenie.json`, test `test/chrome-log-szkolenie.test.js` – pomijany, dopóki brak pliku) – **po etapie 2** (obszar ukryty do tego czasu; decyzja B2). Zmiana rozstawu pachołków później → tylko ponowne Z-7.
- Test ręczny w etapie 1: tylko **Z-6**. P17-1, P17-2, P17-3 i Z-7 – po etapie 2 (numeracja – decyzja z 05.12.2026, etap 2).
- **Stan 05.12.2026: zamknięty** (commit `6b8c16b` + commit zamykający; Z-6 – Wojtek, Chrome: OK). Następny był etap 2 (Sonnet).

### Etap 2 – scena i lista „Obszar” (Sonnet)
- `scene.js`: `buildObstacles(scene, dane)` – plik obiektów danego obszaru (`OBJECT_FILES`, przekazany z `app.js`) zamiast importu na stałe; pachołek (stożek ścięty, pasy, kwadratowa podstawa; położenia z `conePositions`, obraz w obrębie bryły kolizji); obszar testowy – bryły, położenia i kolory jak przed zmianą (test z wzorcem brył). Siatka co 10 m i litery N / E / S / W; bez podpisów K1–K6 (nakładka – etap 6). **Zmiana 05.12.2026:** podpisy K1–K6 nie czekają na etap 6 – dodane przed testem P17-5 (P17-8), z przełącznikiem „Podpisy pachołków”, niezależnie od nakładki prowadzącej.
- Lista „Obszar” – „Obszar szkoleniowy (pachołki)”; napis źródła z opisu; `szkoleniowy` usunięty z `HIDDEN_AREAS` (mechanizm zostaje); bez zmian w `SIM_PATHS`.
- Kamery: „Pilot” – pozycja z `kamery.pilot` opisu obszaru (start (0; 1,7; 6), ILUSTRACYJNE), kąt widzenia bez zmian; „Obserwator (mysz)” także w obszarze szkoleniowym, `kamery.obserwator` (ILUSTRACYJNE).
- Testy ręczne (decyzje z 05.12.2026): **P17-1** (lista „Obszar”, napis źródła, kamery), **P17-2** (uderzenie w pachołek – rozbicie, komunikat bez zmian, `obiekt` w `lot.rozbicie`), **P17-3** (położenia K1–K6, H poza kwadratem), **Z-7** – jeden lot: start, przelot nad pachołkami, na końcu celowe uderzenie w pachołek (zalicza też P17-2).
- **Stan 05.12.2026: zamknięty** – P17-1, P17-2, P17-3 i Z-7: OK (Wojtek, Chrome; [test-reczny.md](test-reczny.md), „P17 etap 2”); kamery i wygląd pachołków przyjęte (wartości zostają ILUSTRACYJNE); wzorzec `test/fixtures/dziennik-chrome-szkolenie.json`. Następny: etap 3.

### Etap 3 – lista „Ćwiczenie” (Sonnet)
- `src/training/cwiczenia.json` – 10 ćwiczeń z §e; `index.html` + `app.js` – lista „Ćwiczenie” (tylko w obszarze szkoleniowym; „Lot swobodny”), **panel ćwiczenia na ekranie symulatora**: opis, „pozwala na opanowanie”, kryteria, wybór wariantu, pole uwag, przełącznik nakładki, przycisk przelotu wzorcowego (działanie – etapy 5 i 6), schemat trasy ćw. 9; zmiana tylko na ziemi, nowa sesja. Przeniesienie do panelu instruktora – P13.
- `meta.exercise.exerciseId`, uwagi w `meta.exercise.ocena.uwagiInstruktora` przy końcu sesji.
- **Instrukcja na ekranie** (§e): w panelu ćwiczenia, przed lotem i w locie, zwijana; teksty z komunikaty.md.
- Ćwiczenie 10 – zablokowane, „wymaga P8”.
- Test ręczny P17-4: wybór ćwiczenia, opis, uwagi zapisane w dzienniku (`__sim.logJson(0)`).
- **Stan 05.12.2026: zamknięty** (commit `942597e` + commit zamykający; P17-4 – Wojtek, Chrome: OK, [test-reczny.md](test-reczny.md), „P17 etap 3”); decyzje – [wiedza/decyzje.md](wiedza/decyzje.md), „P17 etap 3” i „P17 etap 3: zamknięcie”. Następny: etap 4 (Opus).

### Etap 4 – miary oceny (Opus)
- `src/training/tor.js` (geometria toru: odcinki, łuki, rzut, parametr s, profil wysokości, kurs wymagany), `src/training/ocena.js` (miary §f, progi z danych).
- Liczenie na żywo (obserwacja kroku w `app.js` / sesji) i z odtworzenia (`replay` + `onStep` z etapu 1); **ocena dopisywana do `meta.exercise.ocena` przy zakończeniu sesji** (decyzja 3 z 01.12.2026 – mechanizm zapisu z etapu 1; etap 4 wypełnia obiekt i ustala `wersja` miar, bez zmian w `SIM_PATHS` i bez nowego formatu); widok wyniku po locie (prosta tabela; omówienie – P14).
- Testy: tor syntetyczny (znane odchyłki → znane miary); lot z dziennika → ta sama ocena na żywo i z odtworzenia; wyjście poza obrys, prędkość, rozbicie.
- Test ręczny P17-5: ćwiczenie 1 i 7 ręcznie – wynik oceny, porównanie z odtworzeniem w Node.
- **Stan 05.12.2026: zrobiony w kodzie, czeka na P17-5** ([test-reczny.md](test-reczny.md), „P17 etap 4”). Decyzje 1–9 i odpowiedzi na pytania w trakcie – [wiedza/decyzje.md](wiedza/decyzje.md), „P17 etap 4”. Pliki: `src/training/tor.js`, `src/training/ocena.js` (wersja miar 1; od poprawki zatrzymań w narożnikach 05.12.2026 – wersja 2; od reguły wylotu z zawisu 08.12.2026 – wersja 3), `src/training/sesja.js` (obserwacja kroków – opakowanie `stepTick` instancji pętli; ocena instruktora), `src/sim/exercisePanel.js` (tabela wyniku, pola oceny), `test/szkolenie-etap4.test.js`, `test/replay-file.test.js` (przeliczenie i porównanie oceny). Bez zmian w `SIM_PATHS` (rewizja `6b8c16b`) i bez nowego formatu dziennika.
- **Stan 01.01.2027: zamknięty.** P17-5 krok 4 (ćw. 7, kategoria szczególna, profil „4T”, pilot USB) zaliczony na ekranie (Wojtek, Chrome); dziennika tego lotu nie odtwarzano w Node – zgodność na żywo i z odtworzenia pokrywa test automatyczny.

### Etap 5 – przeloty wzorcowe (Opus)
- Autopilot toru ciągłego (§h), `src/scenarios/szkolenie.js` (1–9 z wariantami), `app.js:624`, `'scenariusz'` w dzienniku.
- Testy Node `test/scenarios-szkolenie.test.js`: bez rozbicia, w obrysie, ocena w progach, zapis → odtworzenie bit w bit.
- Test ręczny P17-6: pokaz przelotu wzorcowego w Chrome (konsola i przycisk), `meta.controller` / `settings` = `'scenariusz'`.

### Etap 6 – nakładka prowadząca (Sonnet)
- Tor zadany na ziemi i na mapie placu (linia bieżącego przebiegu, strzałki, punkt początkowy, miejsca wymaganych zatrzymań), podpowiedź u góry ekranu; tylko obraz (poza `SIM_PATHS`); spójna z nakładką P12.
- **„Wskazówki” domyślnie włączone** (decyzja 31.12.2026 – zmienia „domyślnie wyłączoną”), przełącznik: przycisk na panelu dolnym, klawisz N, pole w panelu ćwiczenia; wynik oznaczony, `meta.exercise.ocena.wskazowki`. Blokada przez instruktora – z widokiem instruktora.
- Ćwiczenie 9: jedna sesja; linia znika po ukończeniu przelotu 1; w przelocie 2 przełącznik nakładki działa, a jego użycie zapisuje się w ocenie (`nakladkaPrzelot2`).
- Pliki: `src/sim/hints.js` (stan, teksty, geometria; bez DOM), `src/sim/trackOverlay.js`, `scene.js`, `yardMap.js`, `app.js`, `src/training/sesja.js`; test `test/szkolenie-etap6.test.js`.
- Test ręczny P17-7 – kroki N-1…N-9 w [test-reczny.md](test-reczny.md).
- **Stan 01.01.2027: zamknięty** – N-1…N-4 i N-6 OK (Wojtek, Chrome); N-5, N-7, N-8 i N-9 (podpowiedź po przyziemieniu przed końcem toru, dodana przy zamknięciu) niesprawdzone ręcznie.

### Etap 7 – zamknięcie (Sonnet)
- [architektura-fizyki.md](architektura-fizyki.md) §9 (P17 – stan, commity), §8 (wartości ILUSTRACYJNE), [test-reczny.md](test-reczny.md) (sekcja P17, znane ograniczenia: ćwiczenie 10 bez dryfu, wymiary nieprzemierzone), `CLAUDE.md` (format 4, obszar szkoleniowy, `src/training/` poza `SIM_PATHS`, plik pachołków poza `SIM_PATHS` z SHA w nagłówku), [wiedza/decyzje.md](wiedza/decyzje.md), [wiedza/zrodla.md](wiedza/zrodla.md) (docx jako źródło).
- Zrobione, gdy: akceptacja Wojtka.

## j) Ryzyka

| Nr | Ryzyko | Ograniczenie |
|---|---|---|
| R1 | Pola formatu 4 okażą się niewystarczające w etapach 3–5 → format 5, kolejny Z-6 | `ocena` jako obiekt z własną wersją miar, luźna walidacja (decyzja 3 z 01.12.2026); projekt pól przed etapem 1 |
| R2 | Wysokość 2 m: mały zapas nad pachołkiem 0,5 m przy zniżaniu; start i lądowanie obok pachołków | uderzenie = rozbicie (decyzja); progi i tory poza etapem startu i lądowania |
| R3 | Autopilot toru ciągłego nie zmieści się w progach na łukach (dynamika modelu) | progi ILUSTRACYJNE, prędkość przelotu wzorcowego niska; Opus w etapie 5 |
| R4 | Rozstaw zmierzony w terenie różny od propozycji → zmiana torów i progów | dane wprost w pliku, tory w odniesieniu do id pachołków (nie współrzędnych); tylko ponowne Z-7 |
| R5 | Końce linii plików obiektów (git) zmienią SHA | `.gitattributes` `eol=lf` dla plików obszarów (decyzja 4 z 01.12.2026, etap 1) |
| R6 | ~~Brzmienie STS-01 niepotwierdzone w EUR-Lex~~ – **zamknięte 05.12.2026** | sprawdzone w tekście przepisu (EUR-Lex, wersja skonsolidowana 01.05.2025, polska) – [wiedza/przepisy.md](wiedza/przepisy.md) |

## k) Pytania do Wojtka

### Rozstrzygnięte

Pełne brzmienie decyzji – [wiedza/decyzje.md](wiedza/decyzje.md).

| Nr | Temat | Rozstrzygnięcie |
|---|---|---|
| 1 | układ pachołków | 01.12.2026: 5 m do bliższej krawędzi, parametry ILUSTRACYJNE; wymiary z terenu poda Wojtek |
| 2 | kolizja z pachołkiem | 05.12.2026: rozbicie, bez wyjątku |
| 3 | wysokości, zamknięcie obrysu, łuk | 05.12.2026: powrót do K1, r = 5 m, wysokości w §e |
| 4 | kształt ćw. 5, trasa ćw. 9 | 05.12.2026: ósemka; trasa wyznaczona na mapie |
| 5 | dziób w ćw. 6 | 05.12.2026: stale 0°, bez yaw |
| 6 | ćw. 10 | 05.12.2026: zablokowane, „wymaga P8” |
| 7 | progi, limit prędkości | 05.12.2026: ±1 m, ±1 m, ±10° (ILUSTRACYJNE); limit z przepisów |
| 8 | miejsce oceny | 01.12.2026: `meta.exercise.ocena` |
| 9 | interfejs przed P13 | 05.12.2026: panel ćwiczenia na ekranie symulatora |
| 10 | suma pliku obiektów | 01.12.2026: dla każdego obszaru, `eol=lf` |
| 11 | położenia K1–K6 | 05.12.2026: z parametrów; po pomiarze wprost, jeśli nieregularne |
| 12 | scena | 05.12.2026: H = (0, 0), płasko 1 × 1 km, czysty plac |
| 13 | profile i kategoria | 05.12.2026: „4T” obie, „Mini4” otwarta; prędkość tylko w szczególnej |
| 14 | wariant kolizji | 01.12.2026: W1 |
| 15 | teksty ćwiczeń | 05.12.2026: dosłownie z docx w cwiczenia-sts01.md |
| 16 | wyjście poza obrys | 05.12.2026: tylko pomiar |
| 17 | kierunek ćw. 1–4 | 05.12.2026: przeciwnie do zegara: K1→K4→K3→K2→K1 |
| 18 | przejście w ćw. 8 | 05.12.2026: ruch ciągły, obrót w locie, kurs bez oceny ±3 m |
| 19 | łuki ćw. 4 | 05.12.2026: wewnętrzne, narożnik = środek łuku |
| 20 | ósemka | 05.12.2026: K5 / K6 na osi; dalsza przeciwnie, bliższa zgodnie |
| 21 | tor na granicy obrysu | 05.12.2026: margines = próg toru (1 m) |
| 22 | początek toru, nawrót | 05.12.2026: §e; nawrót po zatrzymaniu, bez oceny |
| 23 | warianty w dzienniku | 05.12.2026: `meta.exercise.wariant` |
| 24 | przeloty ćw. 9 | 05.12.2026: jedna sesja; użycie nakładki w ocenie |

### Do potwierdzenia

Brak – rozstrzygnięte 05.12.2026 (decyzje A1–A3, [wiedza/decyzje.md](wiedza/decyzje.md), „05.12.2026 – P17 etap 1”):
- Ćw. 5: najpierw bliższa pętla.
- Ćw. 1: krótkie zatrzymanie w każdym narożniku.
- Ćw. 2 i 3: obrót w narożniku na zawisie; w ćw. 3 wznoszenie / zniżanie po obrocie.
