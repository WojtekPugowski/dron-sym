# Plan P17 – obszar szkoleniowy „pachołki”

**Cel pliku:** plan kroku P17 (obszar szkoleniowy z pachołkami i ćwiczeniami manewrów STS-01) – zakres, etapy, determinizm, format dziennika 4, ocena, przeloty wzorcowe, testy, model na każdy etap i pytania do Wojtka. **Dokument – bez implementacji.**

**Stan na 01.12.2026.** Stan wyjściowy: commit `d9b4939` (= `origin/main`, drzewo czyste), rewizja modelu `2d33b0d`, dziennik format 3, wzorzec Z-6 `c9ad1f77` (obszar testowy). **P17 startuje po zamknięciu P5 (etap 5 – [plan-p5.md](plan-p5.md)).** Materiał wejściowy: `claude/symulator_modul_szkoleniowy.md` (stan 01.12.2026, poza repozytorium) i docx „Manewry do szkolenia STS-01” (10 manewrów, 6 kryteriów – źródło ćwiczeń); ustalenia Wojtka z 01.12.2026 (niżej, §a).

**Zasada liczb:** każda wartość bez źródła w docs/wiedza/ jest oznaczona **ILUSTRACYJNE** (w danych i w kodzie – `ilustracyjne`), do czasu potwierdzenia przez Wojtka (pomiar w terenie, decyzja) albo źródło.

**Decyzje Wojtka z 01.12.2026** (pytania 1, 8, 10, 14 – rozstrzygnięte zgodnie z rekomendacjami) – sekcja „Decyzje 01.12.2026” niżej; pozostałe pytania z §k – otwarte.

---

## Decyzje 01.12.2026

Wojtek, 01.12.2026 – wszystkie zgodnie z rekomendacjami planu (do przeniesienia do [wiedza/decyzje.md](wiedza/decyzje.md) w etapie 0):

1. **Wariant kolizji W1 zatwierdzony (pytanie 14).** Wszystkie zmiany modelu – format dziennika 4, `onStep` w `replay()`, nowy kształt pachołka w `terrain.js`, zmiany w `flightLog.js` i `loop.js` – w **jednym etapie 1**: jedna nowa rewizja modelu, jeden nowy wzorzec Z-6 (obszar testowy), nowy wzorzec Z-7 w obszarze szkoleniowym. Świat kolizji obszaru szkoleniowego przekazywany z zewnątrz; plik pachołków poza `SIM_PATHS`, chroniony sumą SHA-256 w nagłówku.
2. **Układ pachołków do czasu pomiaru (pytanie 1).** 5 m = odległość od H do **bliższej krawędzi** kwadratu (H poza kwadratem); przy boku 20 m środek kwadratu 15 m na północ od H. Wartości ILUSTRACYJNE; **plik danych ma je jako parametry**. Wymiary z terenu poda Wojtek.
3. **Ocena w dzienniku (pytanie 8).** `meta.exercise.ocena` dopisywana **przy zakończeniu sesji**, jako obiekt z własną wersją miar – zmiana miar nie wymusza formatu 5.
4. **Suma pliku obiektów dla każdego obszaru (pytanie 10).** Suma SHA-256 pliku obiektów (przeszkód) w nagłówku dziennika **także dla obszaru testowego** (zamiast `null`); końce linii `eol=lf` dla plików obszarów (`.gitattributes`), żeby suma była ta sama na każdym systemie.

## a) Zakres i ustalenia

Cel modułu: osobny obszar do pierwszego kontaktu kursanta z manewrami przed ich przećwiczeniem w terenie. Teren schematyczny jak „Obszar testowy” (płaski, bez danych GUGiK, `meta.areaSha256 = null`), obszar lotu wyznaczają pachołki drogowe. Układ w symulatorze ma odpowiadać układowi w terenie – wymiary poda Wojtek.

Ustalenia Wojtka z 01.12.2026 (do wpisania w [wiedza/decyzje.md](wiedza/decyzje.md) w etapie 0):
1. Krok **P17 – obszar szkoleniowy**, po zamknięciu P5.
2. **Dziennik formatu 4:** suma SHA-256 pliku pachołków w nagłówku (rewizja modelu sama nie wykryje zmiany rozstawu, gdy plik jest poza `SIM_PATHS`); `meta.exercise` rozszerzone o identyfikator ćwiczenia i wynik oceny; wartość `'scenariusz'` w `CONTROLLERS` (otwarta pozycja z 28.11.2026).
3. **Kolizje:** rekomendacja – świat kolizji przekazywany z zewnątrz (jak `collisionWorldOf` w `src/sim/areaSelect.js`), bez dopisywania obszaru w `collisionWorldFor` w `src/sim/core/loop.js`. Analiza zgodności z determinizmem – §c.
4. **Scena:** `src/sim/scene.js:383` (gałąź bez danych rastrowych) uogólnić na plik przeszkód danego obszaru.
5. Lista „Obszar” z nową pozycją i nowa lista „Ćwiczenie”.

Poza P17 (zależności):

| Krok | Co przejmuje / od czego zależy P17 |
|---|---|
| P8 | dryf w A (ATTI) i wiatr – **pełna wersja ćwiczenia 10**; do P8 ćwiczenie 10 bez dryfu (pytanie 6) |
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
- **Wartość STS-01 „< 5 m/s”:** w [wiedza/przepisy.md](wiedza/przepisy.md) wiersz STS-01 – „do uzupełnienia” (brak potwierdzonej wartości w bazie wiedzy).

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

Uwaga: punkt startu obszaru szkoleniowego (0, 0, płaska ziemia y = 0) – jak w obszarze testowym; jeśli opis obszaru miałby wpływać na model (inny `groundY`, inny punkt startu), musi trafić do danych objętych SHA albo do `SIM_PATHS` (pytanie 12).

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
| K5 – lewy środkowy | (−5, −15) | oś środkowa kwadratu, 5 m od osi; środek orbit (ćw. 6–8) |
| K6 – prawy środkowy | (+5, −15) | środek drugiej orbity (ćw. 8) |

- Parametry w pliku danych (decyzja 2 z 01.12.2026): bok `a` (20 m), odległość bliższej krawędzi od H (5 m), odsunięcie K5/K6 od osi (5 m) – ILUSTRACYJNE. Otwarte (pytanie 11): czy położenia K1…K6 są **liczone z parametrów**, czy zapisane wprost obok parametrów (z pomiaru).
- Orbita wokół K5 o promieniu 4 m (ILUSTRACYJNE) obejmuje x ∈ [−9, −1]; wokół K6 – [+1, +9]; odstęp między orbitami 2 m, obie w kwadracie.

### d.2. Pachołek

- Obraz: stożek (ścięty), pomarańczowy, dwa jasnoszare pasy odblaskowe, kwadratowa podstawa; bez tekstur.
- Wymiary: wysokość 0,5 m (materiał: „ok. 0,5 m, typowo” – ILUSTRACYJNE), podstawa kwadratowa 0,30 × 0,30 m (ILUSTRACYJNE, do zmierzenia), promień góry 0,03 m (ILUSTRACYJNE).
- Kolizje: prostopadłościan opisany na bryle – podstawa × wysokość (po stronie bezpiecznej, jak walce i stożki obszaru testowego). Wymaga kształtu `pacholek` w `testAreaBoxes` (`terrain.js`) **albo** zapisu w danych jako `prostopadloscian` dla kolizji i osobnego pola „wygląd” dla sceny (bez zmiany `terrain.js`). Rekomendacja: nowy kształt w `terrain.js` w etapie 1 (ta sama rewizja co format 4) – jedna definicja bryły dla obrazu i kolizji, jak dziś.
- Kolizja z pachołkiem = rozbicie i koniec lotu (zasada z 25.11.2026); wyjątek szkoleniowy – pytanie 2.

### d.3. Pliki

- `src/areas/szkoleniowy.json` – opis obszaru (`schemat` 1, `id`, `namePl` „Obszar szkoleniowy (pachołki)”, `anchor: null`, `sizeM` – ILUSTRACYJNE, np. jak obszar testowy 1000 × 1000 m, `napisZrodla` – np. „Obszar szkoleniowy – bez danych GUGiK” (tłumaczenie robocze → komunikaty.md), `takeoffPoints` z H, `layers: []`, `przeszkodyPlik`).
- `src/areas/szkoleniowy-pacholki.json` – pachołki (id K1…K6, x, z, y0, kształt, opis układu, stan pomiaru, „stan na”).
- Rejestracja w `AREAS` (`loader.js`) i `AREA_LABELS` (`areaSelect.js`).

## e) Ćwiczenia 1–10

Źródło: docx „Manewry do szkolenia STS-01” (przez `claude/symulator_modul_szkoleniowy.md`, 01.12.2026). **Teksty „opis” i „pozwala opanować” trafiają do danych dosłownie z docx** – w etapie 0 Claude Code przepisuje je do [wiedza/cwiczenia-sts01.md](wiedza/cwiczenia-sts01.md) (nowy plik, źródło: docx, data) i Wojtek potwierdza zgodność z docx (materiał może być skrócony). Pole „Uwagi/spostrzeżenia instruktora” – tekst zapisywany w dzienniku (§g).

Każde ćwiczenie w danych (`src/training/cwiczenia.json`, nazwa ILUSTRACYJNA): `id`, `nazwa`, `opis`, `pozwalaOpanowac[]`, `kryteria[]` (z 1–6), `tor` (odcinki i łuki w odniesieniu do id pachołków), `wysokoscZadana` / zmiany wysokości, `regulaKursu` (`staly` | `styczny` | `na-pachołek`), `progi` (ILUSTRACYJNE), `wymaga` (np. P8), status.

| Nr | Ćwiczenie | Tor zadany | Wysokość | Reguła kursu | Otwarte |
|---|---|---|---|---|---|
| 1 | Lot w kwadracie między pachołkami | K1→K2→K3→K4(→K1?) proste, zatrzymania w narożnikach | stała | stały (ustalany na początku) | zamknięcie obrysu (powrót do K1?) – pyt. 3; kolejność, start z H |
| 2 | Kwadrat ze zmianą headingu | jak 1 | stała | styczny (dziób zgodny z kierunkiem lotu); obrót w narożniku na zawisie | obrót na zawisie czy w ruchu |
| 3 | Kwadrat ze zmianą headingu i wysokości | jak 2 | zmiana – **miejsce zmiany do ustalenia** | styczny | wysokości i miejsce zmiany – pyt. 3 |
| 4 | Kwadrat ze zmianą headingu po łukach | boki + łuki w narożnikach (promień łuku – ILUSTRACYJNE) | stała albo zmiana nad pachołkami | styczny | promień łuku, wariant wysokości – pyt. 3 |
| 5 | Kreślenie kształtu (I – tyłem, II – przodem do kursanta) | **kształt nieokreślony w docx** | stała | stały: I – 0°, II – 180° | kształt – pyt. 4 |
| 6 | Lot po okręgu wokół pachołka | okrąg wokół K5, r = 4 m (ILUSTRACYJNE) | stała | **do potwierdzenia**: stały 0° czy styczny | pyt. 5 |
| 7 | Orbitowanie wokół pachołka | okrąg wokół K5 | stała | na pachołek (dziób na K5) | kierunek obiegu |
| 8 | Orbitowanie wokół dwóch pachołków | orbita K5 → przejście → orbita K6 (ósemka?) | stała | na K5, potem na K6 | kształt przejścia, liczba okrążeń |
| 9 | Lot po trasie i odwzorowanie wg wykreślonej linii | **trasa nieokreślona w docx**; linia na ziemi | stała | stały / styczny – do ustalenia | trasa – pyt. 4; „odwzorowanie” – lot bez linii? |
| 10 | Loty w trybie ATTI | jeden z 1–9 wybierany przez instruktora | jak wybrany | jak wybrany | **zależy od P8** (dziś A bez dryfu) – pyt. 6 |

Kierunek: „lewy/prawy” i „tyłem/przodem” – z punktu widzenia kursanta stojącego przy H twarzą na północ.

## f) Miary oceny (kryteria 1–6)

Zasady: ocena automatyczna to **wskazówka**, decyduje instruktor; progi w pliku danych ćwiczeń, **ILUSTRACYJNE do czasu decyzji Wojtka** (pyt. 7); miary liczone z każdego kroku (120 Hz) z odczytu stanu modelu (`pos`, `vel`, `heading`, wejście), bez zmiany stanu.

| Kryterium | Pomiar | Propozycja miary | Próg (ILUSTRACYJNE) |
|---|---|---|---|
| 1. Utrzymanie / prawidłowa zmiana wysokości | auto | odchyłka |y − y_zadane(s)| na torze: max, średnia; y_zadane z profilu wysokości wzdłuż toru | do ustalenia (np. ±1 m) |
| 2. Precyzja toru i manewrów | auto | odległość pozioma od najbliższego punktu toru zadanego: max, średnia; zatrzymania w punktach (odległość w chwili zatrzymania) | do ustalenia (np. ±1 m) |
| 3. Stabilność i płynność | auto, pomocniczo | zmiana wychyleń drążków na sekundę (średnia kwadratowa), przyspieszenie poziome (średnia kwadratowa) | bez progu na start – tylko wartość |
| 4. Utrzymanie headingu | auto | odchyłka kursu od wymaganego (stały / styczny do toru / na pachołek): max, średnia | do ustalenia (np. ±10°) |
| 5. Świadomość przestrzenna | instruktor | pole oceny instruktora | – |
| 6. Zasady bezpieczeństwa | częściowo auto | rozbicie (`lot.rozbicie`); wyjście poza obrys K1–K4 (czas, największa odległość); prędkość pozioma > limitu STS-01 (czas, max); wysokość > 120 m (`ALT_LIMIT`); reszta – instruktor | limit prędkości – **wartość z przepisy.md po potwierdzeniu** (dziś „do uzupełnienia”) |

Szczegóły do etapu 4:
- **Tor zadany** jako ciąg odcinków i łuków z parametrem długości s; rzut położenia na tor (najbliższy punkt, z ograniczeniem do „bieżącego i następnego” elementu, żeby na torze z przecięciami – ósemka – nie przeskakiwać); „wejście w tor” – od pierwszego zbliżenia do K1/punktu początkowego, „wyjście” – po ostatnim elemencie (start i lądowanie poza oceną).
- Liczone **na żywo w aplikacji** (wynik po zakończeniu ćwiczenia) **i z odtworzenia w Node** (`replay` z `onStep`) – wynik musi być ten sam (test). Reguły arytmetyki jak w scenariuszach: + − × ÷, `Math.sqrt/abs/min/max`, dmath – Chrome = Node.
- Wyjście poza obszar i prędkość – tylko pomiar; symulator nie wymusza przepisów (zasada z CLAUDE.md).

## g) Format dziennika 4

Zmiany wobec formatu 3 (`src/sim/core/flightLog.js`; nazwy pól – propozycja):

| Pole | Wartość | Uwagi |
|---|---|---|
| `meta.exercise.exerciseId` | `string \| null` | `null` – lot swobodny (obszar testowy, obszar 1, obszar szkoleniowy bez ćwiczenia) |
| `meta.exercise.ocena` | `null` na starcie; obiekt **dopisywany przy zakończeniu sesji** (decyzja 3 z 01.12.2026) | **pochodna** – nie wpływa na odtworzenie ani skróty; `{ wersja, cwiczeniaSha256, miary: {…}, uwagiInstruktora: string, ocenaInstruktora: {…} }`; `wersja` = wersja miar; walidacja luźna (obiekt z `wersja`) – zmiana miar nie wymusza formatu 5 |
| `meta.przeszkodySha256` | `string \| null` | SHA-256 pliku obiektów (przeszkód) obszaru (§c.1): **obszar szkoleniowy i obszar testowy** (decyzja 4 z 01.12.2026); obszar 1 (bez pliku obiektów – obiekty z rastra) – `null`, chroni go `areaSha256` |
| `CONTROLLERS` | + `'scenariusz'` | ustawiane przez `setController('scenariusz')` na start przelotu wzorcowego (wpis `settings` `controller`), powrót do źródła po końcu |
| format 3 przy imporcie | odrzucany z komunikatem `MSG_FORMAT_3` | jak formaty 1 i 2 |

- `meta.areaSha256` – bez zmian (obszar szkoleniowy – `null`).
- **Zapis oceny (decyzja 3 z 01.12.2026):** nagłówek tworzony jest na starcie sesji (`ocena: null`); ocena dopisywana do `meta.exercise.ocena` przy zakończeniu sesji (`finish()`, razem z `end`).
- **Odtworzenie:** `replay` (albo wywołujący – jak `areaShaMismatch`) sprawdza `meta.przeszkodySha256` wobec wczytanego pliku – w obu obszarach z plikiem obiektów (niezgodność → odrzucenie z komunikatem); opcjonalnie przelicza ocenę i porównuje z zapisaną (ostrzeżenie przy różnicy – inna wersja miar lub danych ćwiczeń).
- Zmiana ćwiczenia = nowa sesja (`end.przyczyna 'zmiana-ustawien'`), tylko na ziemi – jak profil, kategoria i obszar.

## h) Przeloty wzorcowe jako scenariusze

- `src/scenarios/szkolenie.js` (nowy; poza `SIM_PATHS`) – po jednym scenariuszu na ćwiczenia 1–9 (10 – po P8 albo wariant bez dryfu), obszar szkoleniowy, profil „4T” (ILUSTRACYJNE – pytanie 13), tor z tych samych danych ćwiczeń co ocena (`src/training/`).
- **Rozszerzenie autopilota** (`src/scenarios/autopilot.js`): śledzenie toru ciągłego – prędkość zadana wzdłuż stycznej + korekta poprzeczna ∝ odległość od toru, kurs wg reguły ćwiczenia (stały / styczny / na pachołek); prędkości przelotu i współczynniki – ILUSTRACYJNE. Reguły arytmetyki jak dotąd.
- **Zastosowania:** (1) pokaz dla kursanta (`__sim.scenariusz.uruchom('S17-1')` i przycisk „Pokaż przelot wzorcowy” na liście „Ćwiczenie” – pyt. 9); (2) test geometrii w Node: przelot wzorcowy kończy się bez rozbicia, w obrysie K1–K4, a jego ocena mieści się w progach (sprawdza naraz tor, miary i dane); (3) zapis → odtworzenie bit w bit.
- `app.js`: warunek `areaId !== scn.obszar || !areaData` (`app.js:624`) – dopuścić obszar bez danych rastrowych.
- Dziennik przelotu: `meta.controller` / wpis `settings` = `'scenariusz'`.

## i) Etapy

| Etap | Zakres | Model | Zmienia rewizję |
|---|---|---|---|
| 0 | Wiedza i decyzje (bez kodu) | Sonnet | nie |
| 1 | Rdzeń: format 4, kształt pachołka, świat kolizji z zewnątrz, dane obszaru i pachołków; Z-6 i Z-7 | **Opus** | **tak (jedyny)** |
| 2 | Scena i lista „Obszar” | Sonnet | nie |
| 3 | Lista „Ćwiczenie”, dane ćwiczeń, opis, pole uwag | Sonnet | nie |
| 4 | Tor zadany i miary oceny (na żywo i z odtworzenia) | **Opus** | nie |
| 5 | Przeloty wzorcowe (autopilot toru ciągłego, scenariusze 1–9) | **Opus** | nie |
| 6 | Nakładka prowadząca | Sonnet | nie |
| 7 | Zamknięcie | Sonnet | nie |

### Etap 0 – wiedza i decyzje (Sonnet)
- Odpowiedzi Wojtka na pytania z §k → [wiedza/decyzje.md](wiedza/decyzje.md) („01.12.2026 – P17 (plan)” i dalsze).
- [wiedza/cwiczenia-sts01.md](wiedza/cwiczenia-sts01.md) – 10 manewrów i 6 kryteriów z docx (dosłownie, źródło i data), układ pachołków z pomiaru (gdy będzie), stan „ILUSTRACYJNE / zmierzone”.
- [wiedza/przepisy.md](wiedza/przepisy.md) – wiersz STS-01: limit prędkości z tekstu przepisu (rozporządzenie wykonawcze (UE) 2019/947, dodatek 1 – STS-01; wymagania klasy C5 – rozporządzenie delegowane (UE) 2019/945) – do sprawdzenia w EUR-Lex przed wpisaniem; do tego czasu „do uzupełnienia”.
- [wiedza/komunikaty.md](wiedza/komunikaty.md) – teksty interfejsu (etykiety list, napis źródła, komunikat odrzucenia formatu 3 i niezgodnej sumy pachołków) jako tłumaczenia robocze.
- [architektura-fizyki.md](architektura-fizyki.md) §9 – pozycja P17.
- Zrobione, gdy: akceptacja Wojtka.

### Etap 1 – rdzeń, dane, kolizje (Opus)
Wariant W1 (decyzja 1 z 01.12.2026): **wszystkie zmiany modelu P17 w tym jednym etapie** – jedna nowa rewizja, jeden Z-6, nowy Z-7; kolejne etapy nie zmieniają plików z `SIM_PATHS`.
- `flightLog.js`: format 4 (§g) – `exerciseId`, `ocena` (`null` na starcie, obiekt z wersją miar dopisywany przy końcu sesji), `przeszkodySha256`, `'scenariusz'` w `CONTROLLERS`, `MSG_FORMAT_3`; `loop.js`: nowe opcje i pola nagłówka, **`onStep` w `replay()`** (tylko odczyt stanu, bez wpływu na skróty), wpis oceny przy `finish()`; `terrain.js`: kształt `pacholek` w `testAreaBoxes`.
- **SHA-256 pliku obiektów dla obu obszarów** (decyzja 4): `szkoleniowy-pacholki.json` i `test-1x1-przeszkody.json` – import `?raw`, suma w `meta.przeszkodySha256`, sprawdzenie przy odtwarzaniu; **`.gitattributes`** z `eol=lf` dla plików obszarów (`src/areas/*.json`) – przed policzeniem sum zapisanych w testach.
- `src/areas/szkoleniowy.json`, `src/areas/szkoleniowy-pacholki.json` (§d – parametry układu ILUSTRACYJNE, decyzja 2); `loader.js` – `AREAS`, import `?raw`, SHA-256; `areaSelect.js` – wspólna funkcja świata kolizji dla obszaru z plikiem przeszkód (dispatch do `terrain.js`), porównanie sum.
- `app.js`: przekazanie `world` i `przeszkodySha256` dla obszaru szkoleniowego (jak dla obszaru 1); lista „Obszar” – nowa pozycja (obraz pachołków – etap 2; do tego czasu kolizje bez obrazu tylko w testach – albo pozycja ukryta do etapu 2, rekomendacja: ukryta, `IN_PREPARATION`).
- Testy: format 4 i odrzucenie formatu 3; suma pliku obiektów w nagłówku w obszarze testowym i szkoleniowym, niezgodność → odrzucenie; `ocena` – `null` w nagłówku na starcie, obiekt po `finish()`, bez wpływu na skróty; kolizja z pachołkiem (rozbicie, `lot.rozbicie` z id pachołka); przelot nad pachołkiem bez kontaktu; zapis → odtworzenie bit w bit w obszarze szkoleniowym; niezgodna suma pachołków → odrzucenie; dispatch świata – ta sama funkcja w aplikacji i w `replay-file`; obszar testowy – loty bez rozbicia jak przed zmianą (porównanie stanu, nie skrótu dziennika – nowy format); `onStep` nie zmienia skrótów.
- Po commicie: **Z-6** (nowy wzorzec formatu 4, obszar testowy – jak 28.11.2026) i **Z-7** (nowy, ILUSTRACYJNA nazwa – wzorzec z obszaru szkoleniowego: Chrome = Node dla świata z zewnątrz; plik `test/fixtures/dziennik-chrome-szkolenie.json`, test jak `chrome-log` + sprawdzenie sumy pachołków). Zmiana rozstawu pachołków później → tylko ponowne Z-7.
- Test ręczny: P17-1 (wybór obszaru – po etapie 2), P17-2 (uderzenie w pachołek – rozbicie, komunikat), Z-6, Z-7.

### Etap 2 – scena i lista „Obszar” (Sonnet)
- `scene.js`: `buildObstacles(scene, przeszkody)` – plik przeszkód danego obszaru zamiast importu na stałe; pachołek (stożek, pasy, podstawa); obszar testowy – obraz bit w bit jak dziś (test liczby i położeń brył).
- Lista „Obszar” – „Obszar szkoleniowy (pachołki)”; napis źródła z opisu; widok z pozycji kursanta przy H twarzą na północ – sprawdzić kamery (`cameras.js`), czy potrzebna zmiana.
- Test ręczny P17-3: obszar na liście, pachołki w miejscach z §d (konsola `__sim.model.pos` przy przelocie nad K1…K6), H poza kwadratem.

### Etap 3 – lista „Ćwiczenie” (Sonnet)
- `src/training/cwiczenia.json` – 10 ćwiczeń z §e (teksty z cwiczenia-sts01.md; tory z otwartymi parametrami – ILUSTRACYJNE); `index.html` + `app.js` – lista „Ćwiczenie” (tylko w obszarze szkoleniowym; pozycja „Lot swobodny”), panel: opis, „pozwala opanować”, kryteria, pole uwag instruktora; zmiana tylko na ziemi, nowa sesja.
- `meta.exercise.exerciseId`, uwagi w `meta.exercise.ocena.uwagiInstruktora` przy końcu sesji.
- Ćwiczenie 10 – zależnie od odpowiedzi 6 (zablokowane z przyczyną „wymaga P8” albo dostępne z adnotacją „bez dryfu”).
- Test ręczny P17-4: wybór ćwiczenia, opis, uwagi zapisane w dzienniku (`__sim.logJson(0)`).

### Etap 4 – miary oceny (Opus)
- `src/training/tor.js` (geometria toru: odcinki, łuki, rzut, parametr s, profil wysokości, kurs wymagany), `src/training/ocena.js` (miary §f, progi z danych).
- Liczenie na żywo (obserwacja kroku w `app.js` / sesji) i z odtworzenia (`replay` + `onStep` z etapu 1); **ocena dopisywana do `meta.exercise.ocena` przy zakończeniu sesji** (decyzja 3 z 01.12.2026 – mechanizm zapisu z etapu 1; etap 4 wypełnia obiekt i ustala `wersja` miar, bez zmian w `SIM_PATHS` i bez nowego formatu); widok wyniku po locie (prosta tabela; omówienie – P14).
- Testy: tor syntetyczny (znane odchyłki → znane miary); lot z dziennika → ta sama ocena na żywo i z odtworzenia; wyjście poza obrys, prędkość, rozbicie.
- Test ręczny P17-5: ćwiczenie 1 i 7 ręcznie – wynik oceny, porównanie z odtworzeniem w Node.

### Etap 5 – przeloty wzorcowe (Opus)
- Autopilot toru ciągłego (§h), `src/scenarios/szkolenie.js` (1–9), `app.js:624`, `'scenariusz'` w dzienniku.
- Testy Node `test/scenarios-szkolenie.test.js`: bez rozbicia, w obrysie, ocena w progach, zapis → odtworzenie bit w bit.
- Test ręczny P17-6: pokaz przelotu wzorcowego w Chrome (konsola i przycisk), `meta.controller` / `settings` = `'scenariusz'`.

### Etap 6 – nakładka prowadząca (Sonnet)
- Tor zadany na ziemi (linia), następny punkt; tylko obraz (poza `SIM_PATHS`), **domyślnie wyłączona**, włączana przez instruktora (do P13 – przełącznik w interfejsie / konsoli – pyt. 9); spójna z nakładką szkoleniową P12.
- Ćwiczenie 9: linia trasy – część danych ćwiczenia (widoczna zawsze w fazie „lot po trasie”, ukryta w fazie „odwzorowanie” – do potwierdzenia, pyt. 4).
- Test ręczny P17-7.

### Etap 7 – zamknięcie (Sonnet)
- [architektura-fizyki.md](architektura-fizyki.md) §9 (P17 – stan, commity), §8 (wartości ILUSTRACYJNE), [test-reczny.md](test-reczny.md) (sekcja P17, znane ograniczenia: ćwiczenie 10 bez dryfu, wymiary nieprzemierzone), `CLAUDE.md` (format 4, obszar szkoleniowy, `src/training/` poza `SIM_PATHS`, plik pachołków poza `SIM_PATHS` z SHA w nagłówku), [wiedza/decyzje.md](wiedza/decyzje.md), [wiedza/zrodla.md](wiedza/zrodla.md) (docx jako źródło).
- Zrobione, gdy: akceptacja Wojtka.

## j) Ryzyka

| Nr | Ryzyko | Ograniczenie |
|---|---|---|
| R1 | Pola formatu 4 okażą się niewystarczające w etapach 3–5 → format 5, kolejny Z-6 | `ocena` jako obiekt z własną wersją miar, luźna walidacja (decyzja 3 z 01.12.2026); projekt pól przed etapem 1 |
| R2 | Pachołek 0,5 m a kula drona przy lądowaniu / niskim przelocie – częste rozbicia w ćwiczeniach na małej wysokości | wysokość zadana ćwiczeń ≥ kilka metrów (pyt. 3); decyzja o wyjątku (pyt. 2) |
| R3 | Autopilot toru ciągłego nie zmieści się w progach na łukach (dynamika modelu) | progi ILUSTRACYJNE, prędkość przelotu wzorcowego niska; Opus w etapie 5 |
| R4 | Rozstaw zmierzony w terenie różny od propozycji → zmiana torów i progów | dane wprost w pliku, tory w odniesieniu do id pachołków (nie współrzędnych); tylko ponowne Z-7 |
| R5 | Końce linii plików obiektów (git) zmienią SHA | `.gitattributes` `eol=lf` dla plików obszarów (decyzja 4 z 01.12.2026, etap 1) |
| R6 | Brak potwierdzonego limitu prędkości STS-01 | kryterium 6 bez prędkości, dopóki przepisy.md „do uzupełnienia” |

## k) Pytania do Wojtka (z rekomendacjami)

Stan na 01.12.2026: **rozstrzygnięte – 1, 8, 10, 14** (sekcja „Decyzje 01.12.2026”); pozostałe – otwarte.

Z dokumentu projektu:
1. ~~**Układ pachołków w terenie:** bok kwadratu, odległość kursanta (H) od kwadratu, liczba i rozstaw pachołków do orbit, wymiary pachołka (wysokość, podstawa)? **Uwaga:** w materiale „środek 5 m na północ od H” przy boku 20 m stawia H wewnątrz kwadratu. – *Rekomendacja:* odwzorować układ terenowy; do czasu pomiaru 20 m bok, **bliższa krawędź** 5 m od H (środek 15 m na północ), K5/K6 ±5 m od osi – jak §d.1.~~ **Rozstrzygnięte 01.12.2026 (decyzja 2):** do czasu pomiaru – 5 m od H do bliższej krawędzi, środek 15 m na północ, wartości ILUSTRACYJNE jako parametry w pliku danych; wymiary z terenu (bok, rozstaw, pachołek) poda Wojtek.
2. **Pachołki z kolizją (rozbicie) czy wyjątek szkoleniowy?** – *Rekomendacja:* kolizja (zasada z 25.11.2026, nawyk z terenu).
3. **Wysokości:** zadana w ćwiczeniach 1–9, zmiana w 3 i 4 (gdzie i o ile); czy obrys w 1–4 wraca do K1; promień łuku w 4? – *Rekomendacja:* parametry w pliku danych ćwiczeń, wartości od Wojtka; do czasu – ILUSTRACYJNE.
4. **Kształt do ćwiczenia 5 i trasa do ćwiczenia 9;** czy w 9 „odwzorowanie” = drugi przelot bez widocznej linii? – *Rekomendacja:* po jednym kształcie i jednej trasie na start, kolejne dopisywane w danych.
5. **„Dron tyłem do kursanta” w ćwiczeniu 6** – dziób stale w jednym kierunku (0°) czy styczny do okręgu? – *Rekomendacja:* stały 0° (odróżnia 6 od 7 i od orbity stycznej); potwierdzić z docx.
6. **Ćwiczenie 10 (ATTI):** czekać na P8 czy wersja bez dryfu z adnotacją? – *Rekomendacja:* do P8 dostępne z adnotacją „bez dryfu – pełna wersja po P8” (ćwiczy sam wybór trybu i brak hamowania w A, jeśli model go już różnicuje), pełna wersja w P8.
7. **Progi oceny i limit prędkości STS-01** – *Rekomendacja:* progi podaje Wojtek; limit prędkości dopiero po sprawdzeniu tekstu przepisu (EUR-Lex) i wpisie w przepisy.md – do tego czasu kryterium 6 bez prędkości.

Z kodu i planu:
8. ~~**Miejsce oceny w dzienniku:** `meta.exercise.ocena` (wpis przy końcu sesji) czy `end.ocena`? Czy uwagi instruktora i ocena instruktora (kryteria 5, 6) w tym samym obiekcie? – *Rekomendacja:* zgodnie z ustaleniem – `meta.exercise.ocena` (obiekt z `wersja`), uwagi i ocena instruktora w nim; pole pochodne, poza odtworzeniem.~~ **Rozstrzygnięte 01.12.2026 (decyzja 3):** `meta.exercise.ocena` dopisywana przy zakończeniu sesji, obiekt z własną wersją miar (uwagi i ocena instruktora – w tym obiekcie, zgodnie z rekomendacją).
9. **Interfejs instruktora przed P13:** gdzie przełącznik nakładki prowadzącej, pole uwag i przycisk przelotu wzorcowego? – *Rekomendacja:* w panelu ćwiczenia w symulatorze (ten sam ekran), przeniesienie do panelu instruktora w P13.
10. ~~**`meta.przeszkodySha256` dla obszaru testowego:** liczyć też dla `test-1x1-przeszkody.json` (jedna reguła dla wszystkich plików przeszkód) czy `null` (plik w `SIM_PATHS`)? Oraz `.gitattributes` `eol=lf` dla `src/areas/*.json`? – *Rekomendacja:* liczyć dla każdego pliku przeszkód (jedna reguła, prostsza walidacja); `eol=lf` – tak.~~ **Rozstrzygnięte 01.12.2026 (decyzja 4):** suma także dla obszaru testowego; `eol=lf` dla plików obszarów w `.gitattributes`.
11. **Dane pachołków:** położenia K1…K6 liczone z parametrów (bok, odległość, odsunięcie) czy zapisane wprost obok parametrów? **Uwaga:** decyzja 2 z 01.12.2026 – „plik danych ma je jako parametry”; otwarte, czy położenia są wyliczane z parametrów, czy parametry zostają opisem obok położeń z pomiaru. – *Rekomendacja:* na start położenia liczone z parametrów (zgodnie z decyzją 2); po pomiarze w terenie – położenia wprost, jeśli układ nie będzie regularnym kwadratem.
12. **Punkt startu i wielkość sceny obszaru szkoleniowego:** jak w obszarze testowym (H = (0, 0), płaska ziemia y = 0, płaszczyzna 1000 × 1000 m – ILUSTRACYJNE)? – *Rekomendacja:* tak; scena bez drzew, budynku i masztu obszaru testowego (czysty plac).
13. **Profile i kategoria:** czy ćwiczenia dostępne dla „4T” i „Mini4” oraz w obu kategoriach, czy tylko w kategorii szczególnej (STS-01)? Kryterium prędkości STS-01 – tylko w kategorii szczególnej? – *Rekomendacja:* oba profile, obie kategorie (pierwszy kontakt z manewrami); limit prędkości STS-01 w ocenie tylko w kategorii szczególnej; przeloty wzorcowe na „4T”.
14. ~~**Wariant kolizji i koszt:** potwierdzić W1 (§c.3) – jedna nowa rewizja i jeden Z-6 w etapie 1, plik pachołków poza `SIM_PATHS`, nowy wzorzec Z-7 w obszarze szkoleniowym? – *Rekomendacja:* W1.~~ **Rozstrzygnięte 01.12.2026 (decyzja 1):** W1 zatwierdzony.
15. **Teksty ćwiczeń:** czy materiał w `symulator_modul_szkoleniowy.md` jest dosłowny z docx, czy skrócony (wtedy potrzebny pełny tekst docx do etapu 0)? Czy teksty ćwiczeń w interfejsie podlegają zasadzie „tylko z komunikaty.md”, czy źródłem jest wiedza/cwiczenia-sts01.md? – *Rekomendacja:* pełny tekst z docx; źródło treści ćwiczeń – cwiczenia-sts01.md, etykiety i komunikaty – komunikaty.md.
16. **Zachowanie przy wyjściu poza obrys K1–K4:** tylko pomiar w ocenie czy także komunikat w locie? – *Rekomendacja:* tylko pomiar (dron nie wymusza przepisów; komunikat w locie – ewentualnie opcja instruktora, domyślnie wyłączona, jak ostrzeżenie o strefach).
