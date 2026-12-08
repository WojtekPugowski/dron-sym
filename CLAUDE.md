# dron-sym – symulator lotu BSP

Symulator w przeglądarce (HTTPS) do nauki latania i sprawdzania wiedzy kursanta: A1, A2, A3, STS-01. STS-02 – osobny przyszły moduł (planowanie trasy, obszar operacji, geo-caging), teraz nieplanowany. Wprowadzany etapami. Najpierw model 4T, potem Mini4 jako wersja uproszczona.

## Zasady merytoryczne (obowiązkowe)
- Nie wymyślaj liczb, progów, przepisów ani zachowań BSP. Każda wartość ma źródło w docs/wiedza/ albo jest oznaczona w kodzie jako `ilustracyjne` lub `do uzupełnienia`.
- Hierarchia źródeł: tekst przepisu (EUR-Lex, EASA, Dz.U., Dz. Urz. ULC) → ULC/PAŻP → instrukcja i specyfikacja producenta → źródła wtórne (oznaczaj jako wtórne).
- Każda wartość prawna i techniczna ma datę („stan na DD.MM.RRRR”).
- Gdy czegoś nie da się potwierdzić – zatrzymaj się i zapytaj, zamiast zgadywać.
- Nową wiedzę zdobytą podczas pracy dopisz do właściwego pliku docs/wiedza/ ze źródłem; nowe decyzje – do docs/wiedza/decyzje.md.

## Zasady projektu
- Wersja wyjściowa 1.0.0. Numeru wersji NIE zmieniaj samodzielnie – tylko na polecenie właściciela.
- Interfejs bez nazw producenta (profile „Mini4”, „4T”, „pilot USB”). W kodzie i dokumentacji nazwy dozwolone jako opis źródła.
- Interfejs i dokumentacja po polsku; polski termin pierwszy, obcy w nawiasie. Polskie cudzysłowy „…”, półpauza –, daty DD.MM.RRRR.
- Polskie treści komunikatów w interfejsie pochodzą wyłącznie z docs/wiedza/komunikaty.md. Tłumaczenia robocze są dozwolone w kodzie, ale muszą być oznaczone w katalogu (komunikaty.md) jako robocze.
- Nie kopiuj cudzego kodu ani tablic – implementuj samodzielnie, źródło podaj w docs/wiedza/zrodla.md.
- Repo prywatne; bez publikacji, GitHub Pages i wdrożeń bez polecenia.
- Przed commitem: npm test musi przechodzić.
- Po każdym kroku P zaktualizuj docs/test-reczny.md: co nowego sprawdzić ręcznie w przeglądarce (kroki, oczekiwany wynik, klawisze), stan na i znane ograniczenia.

## Tryby lotu i kontrolery
- Tryby „4T”: F / N / S. Pozycja F = T (tryb niskiej prędkości) albo A (ATTI), domyślnie A. ATTI jest w „4T” wbudowane (wybierane w F lub włączane automatycznie).
- „Mini4”: ATTI to dodatek symulatora, który całkowicie zastępuje tryb C – wyłącznie w profilu „Mini4” (dane C zostają w bsp-mini4.md jako źródło, symulator ich nie używa).
- Kontrolery: pilot USB RC-N1 (Web Serial – tylko drążki i gimbal); pad zgodny z Nintendo Switch 2 przez USB-C (Gamepad API, kreator mapowania, bez osi wpisanych na stałe); DJI RC Plus 2 (sposób podłączenia do sprawdzenia: HID / port szeregowy / tylko pliki; 24.11.2026 macOS nie widzi kontrolera – bez kodu, do czasu aż system zobaczy urządzenie; polecenia rozpoznania: `system_profiler SPUSBHostDataType`, `ls /dev/cu.*`); klawiatura – awaryjnie.
- Zoom to oś wejścia: ekran, spusty pada, pokrętło DJI RC Plus 2 (do sprawdzenia na sprzęcie). RC-N1 nie steruje zoomem.
- Dron w symulatorze nie wymusza przepisów – pilot sam zna kategorię lotu i limity prawne. Symulator zawsze odwzorowuje lot w UE.
- Kategoria lotu ćwiczenia: otwarta / szczególna (tylko grupa), wybierana na starcie, niewidoczna w telemetrii; bramka dla sytuacji awaryjnych i profili. Przejście lotu w sytuację A3 zależy od decyzji kursanta – symulator tego nie blokuje.
- Mapa: Kraków i okolice (dane GUGiK, docs/wiedza/zrodla.md); na start jeden obszar ćwiczeń – obszar 1 Przybysławice; scena 1×1 km z 1.0.0 – obszar testowy. Aplikacja zawsze wyświetla „Źródło danych: GUGiK, geoportal.gov.pl – ortofotomapa RRRR, NMT RRRR, NMPT RRRR, pobrano DD.MM.RRRR” (rok wykonania każdej użytej warstwy + data pobrania).
- Współrzędne (dane, konfiguracja, dokumentacja): format Google – stopnie dziesiętne „szer., dł.”, WGS84 (EPSG:4326), np. 50.155191755, 19.907535648. PUWG 1992 (EPSG:2180) – tylko obliczany wewnętrznie do pracy z danymi GUGiK, nigdy jako zapis źródłowy.
- Strefy geograficzne: nie pobieraj danych z dronemap.pansa.pl automatycznie. Strefy w symulatorze to „dane szkoleniowe, nie do planowania lotów”, uzupełniane ręcznie przez właściciela.
- Architektura fizyki i plan etapów: docs/architektura-fizyki.md.

## Architektura
- src/input/ – wejście: pilot USB (Web Serial, protokół DUML), pad (Gamepad API – wyłącznie przez mapowanie z kreatora: mapping.js, mappingWizard.js, padUi.js), klawiatura; kalibracja; gimbal; łączenie z ekranem (combine.js). Wspólny interfejs getState() → {roll, pitch, yaw, throttle, gimbal, zoom}, Mode 2 (RC-N1: zoom zawsze 0).
- src/sim/ – model lotu (stały krok 120 Hz), powiększenie kamery gimbala (zoom.js – poza stanem symulacji, jak gimbal), scena three.js, kamery, HUD, app.js.
- src/sim/core/ – rdzeń deterministyczny (P1): pętla z numerem kroku jako jedynym zegarem, generator z ziarnem (xorshift32), szyna zdarzeń, kolejka poleceń, dziennik JSON i odtwarzanie, skrót stanu, interfejs transportu. W kodzie symulacji zakaz Math.random, Date.now, performance.now, new Date (test w test/core.test.js).
- Matematyka w symulacji tylko z src/sim/core/dmath.js (sin, cos, atan2, exp, hypot – wynik bitowo ten sam w Chrome i Node). Zakaz Math.sin/cos/tan/atan/atan2/exp/log/hypot/pow i ** w src/sim/core/, flightModel.js, session.js, src/sim/zoom.js, src/input/gimbal.js, src/profiles.js (test w test/core.test.js; te pliki, src/config.js oraz od P5 etapu 4A src/sim/terrain.js i src/areas/test-1x1-przeszkody.json wyznaczają rewizję modelu – SIM_PATHS w tools/model-revision.mjs); renderowanie i HUD bez ograniczeń. Nowa funkcja matematyczna potrzebna w modelu → dopisz ją do dmath (tylko + − × ÷, Math.sqrt, Math.abs, Math.floor), z testem dokładności. Zmiana wyników modelu lub pól dziennika = nowy numer formatu dziennika (LOG_FORMAT). **Bieżący format 4** (P17 etap 1, 05.12.2026, `src/sim/core/flightLog.js`; model bez zmian wobec formatu 3): `meta.exercise.exerciseId` i `meta.exercise.wariant` (tekst albo `null`), `meta.exercise.ocena` (`null` na starcie; przy końcu sesji wynik funkcji `ocenaFn` podanej do `SimLoop` – obiekt z liczbą `wersja`, wywoływana w `finish()` przy każdej drodze końca, błąd nie blokuje końca; bez wpływu na skróty i odtworzenie), `meta.przeszkodySha256` (SHA-256 pliku obiektów obszaru – obszar testowy i szkoleniowy; obszar 1 – `null`; liczy i sprawdza wywołujący: `objectFileSha256` w loader.js, `objectShaMismatch` w areaSelect.js; brak sumy dla obszaru z plikiem obiektów = odrzucenie), `'scenariusz'` w `CONTROLLERS`, pole `obiekt` (identyfikator uderzonego obiektu) tylko w danych zdarzenia `lot.rozbicie` (poza `model.crash` i skrótem), `replay(log, { onStep })` – odczyt po każdym kroku; formaty 1, 2 i 3 odrzucane przy imporcie z komunikatem (stały plik formatu 3: test/fixtures/dziennik-format3.json). Pola z formatu 3 (P5 etap 4B, 27.11.2026) bez zmian: `meta.areaSha256` (SHA-256 siatek NMT 1 m i NMPT − NMT 1 m, liczone przy ładowaniu obszaru; obszar testowy – `null`), `meta.collision` (pole `collision` profilu), `meta.controller` (`'klawiatura'` | `'pad'` | `'pilot-usb'`; zmiana źródła w sesji – wpis `settings` `controller`), `end.przyczyna` (`'reset'` | `'rozbicie'` | `'zmiana-ustawien'` | `'zamkniecie-karty'`); `InputFrame.buttons` bez `record` / `shutter`.
- src/sim/areaSelect.js, src/sim/terrainConsole.js (P5 etap 3B, poza SIM_PATHS) – lista „Obszar” (pierwszeństwo: adres `?obszar=` → localStorage → obszar testowy; zmiana tylko na ziemi, brak plików danych lub niezgodna suma SHA-256 → powrót do obszaru testowego), napis źródła z opisu obszaru, `__sim.terrain` w konsoli; `areaId` trafia do sesji przez `session.start`; `collisionWorldOf` – świat kolizji z danych obszaru; od P17 etapu 1 `areaCollisionWorld(areaId, data)` – jedna funkcja świata kolizji dla każdego obszaru (ten sam w aplikacji i przy odtwarzaniu w Node; tylko wybór funkcji z terrain.js, bez geometrii; obszar testowy – `null`, świat domyślny rdzenia). Od P5 etapu 4B obszar 1 odblokowany (`IN_PREPARATION` pusty). `HIDDEN_AREAS` (P17) – mechanizm całkowitego ukrycia obszaru (brak na liście, `?obszar=` i localStorage ignorowane); od P17 etapu 2 pusty.
- Scena i kamery wg obszaru (P17 etap 2, poza SIM_PATHS): `scene.js` nie importuje plików obiektów – dostaje `OBJECT_FILES[areaId].data` z app.js (jedno źródło z kolizjami; pachołki przez `trainingAreaObjects` / `conePositions`; wygląd spoza pliku danych – `CONE_LOOK`, ILUSTRACYJNE); `configureCameras` w cameras.js ustawia przy każdej zmianie obszaru wszystko, co od niego zależy (opis obszaru: `kamery.pilot`, `kamery.obserwator`).
- src/scenarios/ (28.11.2026, poza SIM_PATHS) – scenariusze lotu do testu ręcznego (P5-7…P5-10): autopilot i wykonawca faz (autopilot.js), definicje (p5.js); w Node – test/scenarios-p5.test.js, w przeglądarce – `__sim.scenariusz` (app.js). **Scenariusze nie są plikami symulacji:** są tylko źródłem wejścia (ramki `inputs`, przełącznik przez te same wywołania co klawisze 1 / 2 / 3), nie dopisuj ich do SIM_PATHS i nie importuj ich z plików symulacji; odtwarzanie dziennika ich nie potrzebuje. Deterministycznie jak model (tylko + − × ÷, Math.sqrt/abs/min/max, dmath; bez zegara i Math.random).
- src/training/ (P17 etap 3, poza SIM_PATHS, bez DOM): `cwiczenia.json` (10 ćwiczeń; teksty tylko z cwiczenia-sts01.md i komunikaty.md – test zgodności; progi ILUSTRACYJNE; import `?raw`, SHA-256 i `JSON.parse` z tego samego tekstu; `eol=lf`), `cwiczenia.js` (lista, wybór, wariant), `sesja.js` (`ExerciseSession`: exerciseId, wariant i `ocenaFn` przez opcje sesji, uwagi i ocena instruktora – 6 kryteriów – w `meta.exercise.ocena`), `schemat.js` (schemat trasy ćw. 9 z `conePositions`). Od P17 etapu 4: `tor.js` (tor zadany ćw. 1–9: odcinki i łuki z parametrem s, rzut na bieżący i następny element, profil wysokości, kurs wymagany, obrys K1–K4; położenia z `conePositions`, kształty i liczby z pól `tor` / `progi` / `ocena` / `bezpieczenstwo` w cwiczenia.json – ILUSTRACYJNE), `ocena.js` (`OcenaCwiczenia` – miary §f planu, wersja miar 3 (od reguły wylotu z zawisu, 08.12.2026; wcześniej 2 – poprawka zatrzymań w narożnikach, 05.12.2026; `OCENA_WERSJA` w cwiczenia.js) w `meta.exercise.ocena` = { wersja, cwiczeniaSha256, miary, ocenaInstruktora, uwagiInstruktora; ćw. 9: nakladkaPrzelot2 }; jeden kod na żywo – `obserwujKroki` opakowuje `stepTick` instancji pętli – i z odtworzenia – `replay(log, { onStep })`; `observe(loop)` liczy każdy krok raz, ocenaFn dolicza krok rozbicia; arytmetyka jak w scenariuszach). Widok zakładki „Ćwiczenie” (z tabelą wyniku i oceną instruktora) – src/sim/exercisePanel.js; `test/replay-file.test.js` przelicza ocenę i porównuje miary z zapisanymi.
- src/sim/crashNotice.js (P5 etap 4B, poza SIM_PATHS) – komunikat o rozbiciu (tłumaczenie robocze z komunikaty.md), pokazywany w `area-notice` do resetu.
- src/sim/terrain.js (P5; od etapu 4A w SIM_PATHS, reguła ścisła: tylko + − × ÷, Math.sqrt/abs/floor/min/max) – moduł terenu: heightAt, AGL i odległość od terenu z surowego NMT; kolizje – teren z wyrównaniem pod lądowiskiem (padFlatten – wspólne z obrazem terrainMesh.js), płaszczyzna poza kwadratem, obiekty NMPT − NMT > 2 m jako prostopadłościany 1 × 1 m, przeszkody obszaru testowego z src/areas/test-1x1-przeszkody.json (ten sam plik czyta scena); od P17 etapu 1 kształt `pacholek` (prostopadłościan opisany: podstawa × wysokość), położenia pachołków K1–K6 (`conePositions` – jedna funkcja dla kolizji i sceny) i świat obszaru szkoleniowego (`trainingAreaWorld` – płaska ziemia y = 0, przekazywany z zewnątrz; `collisionWorldFor` w rdzeniu go nie zna). Kula drona i próg terenu – `profile.collision` (poza `params` i skrótem stanu). Rozbicie → `lot.rozbicie` i koniec sesji.
- src/areas/ – opisy obszarów (*.json: warstwy, rozmiary, sumy SHA-256) i ładowanie danych (loader.js). **Pliki danych obszaru 1** (nmt-1m.f32, nmpt-minus-nmt-1m.f32, orto-0625m.jpg) leżą w public/obszary/przybyslawice/ – poza gitem (.gitignore), nigdy w repozytorium; przygotowuje je tools/prepare-area.mjs z arkuszy w ~/dev/sym_temp/gugik-dane/arkusze/. Brak pliku (także strona HTML z kodem 200) → komunikat i powrót do obszaru testowego. **Obszar szkoleniowy (P17):** `szkoleniowy.json` (opis) i `szkoleniowy-pacholki.json` (pachołki K1–K6: parametry układu i kształt, ILUSTRACYJNE; opcjonalnie x, z z pomiaru) – **poza SIM_PATHS**, chronione sumą SHA-256 w nagłówku dziennika (`meta.przeszkodySha256`); zmiana rozstawu nie zmienia rewizji, ale stare dzienniki są odrzucane (ponowne Z-7). Pliki obiektów importowane jako tekst (`?raw`) – suma i `JSON.parse` z tego samego tekstu; `.gitattributes`: `src/areas/*.json` z `eol=lf`.
- src/profiles.js – profile BSP (dane z docs/wiedza/bsp-*.md).
- tools/rcn1_probe.py – narzędzie diagnostyczne pilota (pyserial).
- Strony: index.html (symulator), input-test.html (test wejścia).

## Polecenia
- npm run dev – serwer deweloperski (localhost = bezpieczny kontekst dla Web Serial; tylko Chrome/Edge)
- npm test – testy (vitest)
- npm run build – build produkcyjny
- python3 tools/rcn1_probe.py [--raw|--selftest] – diagnostyka pilota

## Baza wiedzy – czytaj przed zmianą danego obszaru
- docs/wiedza/bsp-4t.md, bsp-mini4.md – dane modeli
- docs/wiedza/tryby-lotu.md – tryby F/N/S (T/A), RTH, utrata sygnału, unikanie przeszkód
- docs/wiedza/komunikaty.md – komunikaty kontrolera
- docs/wiedza/start-ladowanie.md – start, lądowanie, kombinacje drążków
- docs/wiedza/przepisy.md – wartości prawne
- docs/wiedza/pilot-rcn1.md – protokół i kalibracja pilota
- docs/wiedza/decyzje.md – dziennik decyzji
- docs/wiedza/telemetria-4t.md – etykiety telemetrii i wskaźnik położenia (kompas)
- docs/wiedza/strefy-szkoleniowe.md – strefy obszarów ćwiczeń (dane szkoleniowe, nie do planowania lotów)
- docs/wiedza/zrodla.md – źródła

## Komunikacja z właścicielem
- Raport po zadaniu: co zrobione, co sprawdzone (i jak), co niesprawdzone, założenia oznaczone jako ilustracyjne, pytania.
- Polecenia do wykonania przez właściciela podawaj w blokach kodu z kontekstem: [Claude Code], [MacBook-terminal], [WebSSH].
