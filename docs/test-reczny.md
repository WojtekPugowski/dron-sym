# Test ręczny – bieżąca wersja

**Cel pliku:** instrukcja ręcznego sprawdzenia symulatora w przeglądarce. Aktualizowana po każdym kroku P (zasada w `CLAUDE.md`).

**Stan na 27.11.2026 (P5 etap 4A: model kolizji – sekcja „Kolizje – P5 etap 4A” niżej; P5-4…P5-6 zaliczone 27.11.2026; obszar 1 nadal „w przygotowaniu” do etapu 4B).** Poprzednio – 26.11.2026 (P5 etap 3B: lista „Obszar”, napis źródła, obszar 1 „w przygotowaniu” – sekcja „Wybór obszaru – P5 etap 3B” niżej; P5-3 zaliczony po poprawce). Wersja 1.0.0 + rdzeń P1 + makieta P2 (osobna strona, sekcja „Makieta P2” niżej) + **P3** (pętla rdzenia w symulatorze, kategoria i filtr profili, tryby F / N / S, pozycja F, zapis lotu) + **P4 – zamknięte 24.11.2026** (etapy 1–4; mapowanie i kreator pada, przyciski pada jako akcje – sekcja „Pad i kreator mapowania”; powiększenie (zoom) – sekcja „Powiększenie (zoom)” niżej; rozpoznanie RC Plus 2 i dokumentacja – etap 4; nowy dziennik wzorcowy z Chrome – krok Z-6 – nagrany). Kroki P3 (1–15) sterujesz **klawiaturą**; pad wymaga mapowania z kreatora (brak pada u właściciela – kroki z padem odłożone). Przypisania klawiszy odczytane z kodu (plik).

## Uruchomienie (MacBook)

[MacBook-terminal]
```bash
cd ~/dev/sym_temp/dron-sym
npm install
npm run dev
```

W przeglądarce otwórz adres podany przez serwer – domyślnie <http://localhost:5173/> (jeśli port jest zajęty, Vite poda następny). **Kontrola determinizmu (krok 14; dla modelu po P4 etapie 3 – krok Z-6) tylko w Chrome.**

- HTTPS **nie jest potrzebny**: `localhost` to bezpieczny kontekst. HTTPS lub localhost wymaga tylko Web Serial (pilot USB, Chrome/Edge) – do testu klawiaturą wystarczy dowolna nowoczesna przeglądarka.
- Zatrzymanie serwera: Ctrl+C w terminalu.
- Testy automatyczne przed testem ręcznym: `npm test`.
- **Stałe ziarno sesji:** `http://localhost:5173/?seed=12345` – ziarno 1…4294967295 trafia do nagłówka dziennika (`meta.seed`) i jest takie samo w każdej sesji na tej stronie (reset też). Błędne ziarno (np. `?seed=abc`, `?seed=0`) – ostrzeżenie po polsku w konsoli i ziarno losowe (`crypto.getRandomValues`).

## Przygotowanie

1. W panelu po lewej: **Wejście → „Klawiatura”** (domyślne, jeśli wcześniej nie wybrano innego źródła – `src/sim/app.js`).
2. **Kategoria lotu → „otwarta (A1 / A2 / A3)”** (domyślna). **Profil → „Mini4”** (domyślny; „Mini4” ma komplet prędkości dla A / N / S, więc łatwo sprawdzić wartości).
3. Kliknij w obszar sceny, żeby klawisze nie trafiały do pól formularza (pola tekstowe i listy przechwytują klawisze – `src/input/keyboard.js`, `src/sim/app.js`).
4. Skróty przeglądarki działają przy otwartym symulatorze: **Cmd+R** odświeża stronę (także po przytrzymaniu **R** – gimbal nie zostaje „zawieszony”), **Cmd+Opt+J**, **Cmd+W** itd. Klawisze z Cmd / Ctrl / Alt nie trafiają do symulatora.
5. Zapisana w przeglądarce pozycja przełącznika trybu (także tryb „C” z wersji sprzed P3) jest ignorowana i usuwana – każda nowa sesja startuje w N.

## Klawisze

Lewy drążek / prawy drążek – Mode 2. Klawisz daje pełne wychylenie (±1), bez stanów pośrednich.

| Klawisz | Działanie w symulatorze | Odpowiednik na kontrolerze „4T” | Źródło |
|---|---|---|---|
| W / S | gaz: wznoszenie / opadanie | lewy drążek w górę / w dół | `src/input/keyboard.js` |
| D / A | obrót w prawo / w lewo | lewy drążek w prawo / w lewo | `src/input/keyboard.js` |
| ↑ / ↓ | lot do przodu / do tyłu | prawy drążek w górę / w dół | `src/input/keyboard.js` |
| → / ← | lot w prawo / w lewo | prawy drążek w prawo / w lewo | `src/input/keyboard.js` |
| R / F | gimbal w górę / w dół (tryb „prędkość”: kąt zostaje po puszczeniu; tryb „kąt”: wraca do środka) | kółko gimbala (RC-N1: kółko CAM; RC Plus 2 – do sprawdzenia) | `src/input/keyboard.js` |
| Z / X | powiększenie kamery „Gimbal (z drona)”: przybliża / oddala (przytrzymanie = ciągły zoom, ×2 na sekundę – ILUSTRACYJNE); działa przy każdym źródle wejścia; Cmd/Ctrl/Alt + Z/X – ignorowane | kółko zoomu (RC Plus 2 – do sprawdzenia; RC-N1 nie steruje zoomem) | `src/input/keyboard.js`, `src/sim/zoom.js` |
| W (przytrzymany, na ziemi) | start: gaz > 0,5 podnosi drona (bez kombinacji drążków) | w dronie: kombinacja drążków (CSC), potem gaz w górę | `src/sim/flightModel.js` |
| S (przytrzymany, przy ziemi) | lądowanie: poniżej 0,3 m i gaz < −0,5 → dron siada i staje | gaz w dół do zatrzymania silników | `src/sim/flightModel.js` |
| 1 / 2 / 3 | pozycja przełącznika: **F / N / S** („4T”) albo **A / N / S** („Mini4”) – także w locie | przełącznik trybów F / N / S | `src/sim/app.js` |
| T | pozycja F: **T ↔ A** („4T”; domyślnie A) – tylko przy przełączniku w F (na ziemi i w locie), od następnego kroku; w N / S i w „Mini4” klawisz nic nie robi | ustawienie pozycji F w aplikacji | `src/sim/app.js` |
| C | następna kamera: pościgowa → z drona (gimbal) → pilot | – (funkcja symulatora) | `src/sim/app.js`, `src/sim/cameras.js` |

Przyciski na ekranie (bez klawisza): „+ przybliż” / „− oddal” (powiększenie, przytrzymanie; odpowiedniki Z / X), kategoria lotu, profil, pole „z akcesoriami (wznoszenie/opadanie 6 m/s)” (tylko „4T”; niezależne od „4T + zestaw C5”), przyciski pozycji F (T / A), tryb gimbala „prędkość” / „kąt”, parametry ilustracyjne, **„Reset na punkt startu”** (klawisz R zajęty przez gimbal).

**Klawisze, które istnieją w kodzie, ale nic nie robią:**
- W/S/A/D, strzałki, R/F – gdy wybrane źródło to „Pilot USB” albo „Pad”: klawiatura nadal przechwytuje te klawisze, ale symulator czyta tylko wybrane źródło.

**Brak w tej wersji** (nie ma klawisza ani przycisku): RTH, pauza lotu, kombinacja drążków (CSC), reset z klawiatury.

## Kroki testu – symulator (po P3)

Wartości dla „Mini4” (`src/profiles.js`, specyfikacja producenta): N 12 m/s poziomo, 5 m/s wznoszenie i opadanie; S 16 m/s; A – 12 / 5 / 5 (**ILUSTRACYJNE**, dodatek symulatora). Odczyt w HUD: ALT, H.SPD / V.SPD, kurs u góry, TRYB (kod i nazwa), STAN, informacja o braku danych (żółta notatka w prawym panelu).

| # | Krok | Co powinno się stać |
|---|---|---|
| 1 | Start strony (kategoria „otwarta”, profil „Mini4”). Po odświeżeniu, resecie i zmianie profilu przełącznik zawsze w N (także gdy przed odświeżeniem był w A lub S) – przyciski i HUD pokazują N. Przytrzymaj **W** ok. 4 s, puść. | STAN „w locie”; V.SPD rośnie do ok. +5,0 m/s; po puszczeniu spada do 0 w ok. 2–3 s, ALT się ustala (zawis). |
| 2 | **D**, potem **A** po ok. 2 s; **↑**, **↓**, **→**, **←** po ok. 6 s (każdy z puszczeniem). | Kurs zmienia się ok. 90°/s (ilustracyjne). Lot w każdym kierunku do ok. 12,0 m/s, po puszczeniu hamowanie do zawisu. |
| 3 | **Kategoria i filtr profili.** Na ziemi (klawisz S do ziemi, „na ziemi”) otwórz listę „Kategoria lotu”, wybierz „szczególna (STS-01)”. Otwórz listę „Profil”. | „Mini4 – tylko kategoria otwarta” wyszarzone i niewybieralne; wybrany profil przełącza się na „4T” (pierwszy dostępny); „4T + zestaw C5” dostępne. Po zmianie dron wraca na punkt startu (reset, nowa sesja). Wróć do „otwarta”: „4T + zestaw C5 – tylko kategoria szczególna (STS-01)” wyszarzone; „4T” i „Mini4” dostępne; profilu z klasą C6 nie ma. |
| 4 | **Blokada list w locie.** Wystartuj (**W**). | Listy „Kategoria lotu” i „Profil” są nieaktywne (przyciski pozycji F T / A zależą tylko od przełącznika: aktywne przy F, nieaktywne przy N / S – krok 10), pod kategorią napis „Kategorię i profil można zmienić tylko na ziemi (zmiana = reset na punkt startu).”. Po lądowaniu (**S** do ziemi) listy znów aktywne. Klawisz **T** w locie działa (krok 10). |
| 5 | **Zmiana na ziemi = reset.** Wystartuj, wyląduj w innym miejscu niż punkt startu, wybierz inny profil. | Dron wraca na punkt startu (ALT 0, DIST 0), nowa sesja; zmiana nie jest możliwa w locie. Po zmianie profilu (także z „Mini4” w A lub „4T” w S) przełącznik zawsze w N. |
| 6 | **Tryby „Mini4” A / N / S.** Po odświeżeniu, resecie i zmianie profilu przełącznik zawsze w N (przełącz na A lub S, odśwież stronę, kliknij reset, zmień profil i wróć – za każdym razem N). Profil „Mini4”: przyciski trybu to **A / N / S**; **1** (A), **2** (N), **3** (S). Jedno naciśnięcie klawisza / jedno kliknięcie przycisku zmienia tryb – przycisk i HUD pokazują nowy tryb od razu; przytrzymanie klawisza nie zmienia go ponownie. W locie: **↑** po ok. 6 s w każdym trybie. | Przycisków „F” i „C” nie ma; blok „Pozycja F” ukryty. A i N: H.SPD ok. 12,0 m/s; S: ok. 16,0 m/s; pionowo w A, N, S ok. 5 m/s. HUD: TRYB „A – ATTI” (A), „N – normalny”, „S – sportowy”. Klawisz **T** w „Mini4” nic nie robi. Tryb A nie ma dryfu ani innego zachowania niż N (**znane ograniczenie – P8**). |
| 7 | **Tryby „4T”.** Wybierz profil „4T” (kategoria otwarta lub szczególna). Jedno naciśnięcie / kliknięcie zmienia tryb (**1/2/3**, przyciski F / N / S, także klawisz **T** i przyciski T / A). Na ziemi: przyciski trybu **F / N / S**, widoczny blok „Pozycja F: T / A (domyślnie A), klawisz T”. | Przy przełączniku w N: przyciski „T – niska prędkość” / „A – ATTI” nieaktywne i **niepodświetlone**, pod nimi „Dostępne tylko w pozycji F przełącznika”; HUD: TRYB „N – normalny”. Po **1** (F): przyciski aktywne, podświetlone **A**, TRYB „F·A – ATTI”. |
| 8 | **4T – F·T.** Na ziemi **1** (F), potem klawisz **T** (pozycja F → T), start **W** do ok. 20 m i **↑** po ok. 6 s. | HUD: TRYB „F·T – niska prędkość”; H.SPD ok. **2,8 m/s** (tryb niskiej prędkości, instr. s. 25); wznoszenie do 10 m/s, opadanie do 8 m/s (pion „wg N” – N bez danych, więc wartość S). Żółta notatka: „Brak danych trybu T (ascent, descent) – użyto wartości S (max)”. |
| 9 | **4T – F·A i N.** Na ziemi **1** (F), **T** (pozycja F → A). Lot **↑** po ok. 6 s; potem **2** (N), **↑**; potem **3** (S). | F·A i N: H.SPD do ok. 21 m/s (wartość S – brak danych N i A, **do uzupełnienia / ILUSTRACYJNE**), notatka „Brak danych trybu A (horizontal, ascent, descent) – użyto wartości S (max)” / „…trybu N…”; S – bez notatki, 21 m/s, wznoszenie 10 m/s. Przełącznik **1/2/3** działa także w locie (zmiana od następnego kroku). Pole „z akcesoriami (6/6 m/s)” zaznaczone: wznoszenie i opadanie ograniczone do 6 m/s (także w „4T + zestaw C5”; wybór niezależny od profilu). |
| 10 | **Pozycja F: T/A tylko przy F (na ziemi i w locie).** Profil „4T”. Przełącznik **1** (F): na ziemi **T** kilka razy; start (**W**), **↑** po ok. 6 s, w locie **T** (F·T, potem z powrotem F·A). Potem **2** (N) i **3** (S): klawisz **T** i przyciski T / A. Potem znów **1**. | Przy F zmiana T/A (przyciski i klawisz **T**) jest przyjmowana na ziemi i w locie, od następnego kroku; podświetlona jest bieżąca pozycja. W F·T prędkość pozioma spada do ok. **2,8 m/s**, w F·A wraca do limitu A (wartość S, ok. 21 m/s – brak danych A); HUD: „F·T – niska prędkość” / „F·A – ATTI”. W N i S przyciski T / A są nieaktywne i niepodświetlone (podpis „Dostępne tylko w pozycji F przełącznika”), klawisz **T** jest ignorowany (bez komunikatu). Po powrocie na **1** obowiązuje ostatnio wybrana pozycja F. Napisu „[do uzupełnienia]” nie ma. |
| 11 | **Gimbal.** **C** do kamery „Gimbal (z drona)”; **R** i **F**; przełącz „prędkość” / „kąt”. | GIMBAL w HUD zmienia się w zakresie −90…+60° („Mini4”) lub −90…+70° („4T”, wartość niezweryfikowana); tryb „prędkość”: kąt zostaje, „kąt”: wraca do środka. Zachowanie jak przed P3 (teraz liczone w krokach symulacji, nie w czasie klatki). |
| 12 | **Kilka startów w jednej sesji.** Wystartuj, wyląduj, wystartuj ponownie (bez resetu). | Dron startuje i ląduje, sesja jest ta sama (bez resetu). |
| 13 | **Dziennik po resecie.** Kliknij **„Reset na punkt startu”**. W konsoli (F12 → Console): `__sim.logs.length`, `__sim.logs[0].events.filter(e => e.type === 'lot.start').length`, `__sim.logs[0].meta`. | Reset zamyka sesję: `__sim.logs.length` ≥ 1 (tylko sesje z co najmniej jednym startem; ostatnie 5), w `meta`: `seed`, `exercise` (profil, kategoria, obszar `test-1x1`), `init`, `savedAt`; liczba `lot.start` odpowiada liczbie startów. Sesja bez startu nie zostawia dziennika. W interfejsie nie ma żadnego przycisku dziennika. |
| 14 | **Kontrola determinizmu na macOS (Chrome). Od P4 etapu 3 aktualna procedura i nowy wzorzec – krok Z-6 (sekcja „Powiększenie (zoom)”); ten krok dotyczy lotu P3 bez zoomu.** Profil „4T”: na ziemi **1** (F), **T**, start, lot ze zmianą **1/2/3**, zmianą pozycji F **T/A** w locie (przy przełączniku w F) i ruchem gimbala, lądowanie, ponowny start i lądowanie; potem **„Reset na punkt startu”**. W konsoli: `copy(__sim.logJson(0))`. Potem w terminalu (poniżej). | Test wypisuje liczbę kroków i próbek oraz „Porównane próbki: N z N”, kąt gimbala po odtworzeniu; `Tests 1 passed`, **bez rozbieżności** (tick / oczekiwany / otrzymany). Przy rozbieżności test się nie powiedzie i wypisze listę. Od 23.11.2026 (dziennik format 2) test wypisuje też **rewizję modelu** z dziennika i przy odtworzeniu; gdy się różnią (albo mają dopisek `-dirty`) – linia „OSTRZEŻENIE: …” (ostrzeżenie, nie błąd). Dziennik formatu 1 jest odrzucany z komunikatem „Dziennik w formacie 1 nie jest obsługiwany…” – nagraj lot ponownie. **Po każdej zmianie fizyki** (nowa rewizja modelu) nagraj nowy dziennik wzorcowy i zapisz go jako `test/fixtures/dziennik-chrome.json` (`pbpaste > test/fixtures/dziennik-chrome.json`) – inaczej `test/chrome-log.test.js` jest pomijany z ostrzeżeniem „Dziennik wzorcowy z rewizji X, model w rewizji Y – nagraj nowy wzorzec…” (test/fixtures/README.md). |
| 15 | **Kamery, lądowanie i reset (bez zmian).** **C** przełącza kamery; **S** do ziemi; **„Reset na punkt startu”**. | Kamery: pościgowa → z drona → pilot. Lądowanie: V.SPD ok. −5,0 m/s („Mini4”), dron dochodzi do ziemi z pełną prędkością opadania i od razu staje – brak zwalniania przy ziemi (**znane ograniczenie – P9**). Reset: dron na punkcie startu. |

[MacBook-terminal] krok 14 – odtworzenie dziennika:
```bash
cd ~/dev/sym_temp/dron-sym
pbpaste > ~/lot-p3.json
DZIENNIK=~/lot-p3.json npx vitest run test/replay-file.test.js
```

Opcjonalnie: wznoszenie powyżej 120 m nad startem – ostrzeżenie „WYSOKOŚĆ > 120 m NAD STARTEM” (`src/sim/hud.js`). To wysokość nad punktem startu, nie limit z przepisów (rozbieżność – [architektura-fizyki.md](architektura-fizyki.md) §10, pkt 6).

RTH – **nie działa** w tej wersji (brak funkcji; plan: P11).

## Pad i kreator mapowania (P4 etapy 1–2)

**Stan na 24.11.2026.** Pad (Gamepad API) steruje **wyłącznie przez mapowanie z kreatora** – bez osi wpisanych na stałe. Pad bez mapowania nie steruje (status „pad połączony – brak mapowania (wymaga kreatora)”). Kreator jest w panelu **Wejście** symulatora (źródło „Pad (Gamepad API)”) i na stronie testu wejścia (`/input-test.html`) – ta sama logika i to samo okno. Wykryty element jest podawany **numerem** („oś 2”, „przycisk 7”), bez nazwy urządzenia. **Kreator nie sprawdzony na sprzęcie** (brak pada u właściciela – decyzja z 24.11.2026): działa na danych udających pad w testach automatycznych (`test/mapping*.test.js`, `test/pad-ui.test.js`, `test/wizard-panel.test.js`).

Przyciski pada przypisane w kreatorze wykonują **te same akcje co klawisze**: przełącznik pozycja 1 / 2 / 3 (jak klawisze 1 / 2 / 3), pozycja F: T / A (jak klawisz T – tylko przy przełączniku w F), następna kamera (jak klawisz C). Jedno naciśnięcie = jedna zmiana (przytrzymanie nie powtarza). Zoom z pada (przypisany w kreatorze, np. spusty) działa od etapu 3 – razem z klawiszami Z / X i przyciskami ekranowymi (sekcja „Powiększenie (zoom)”).

### Do wykonania TERAZ – bez pada

| # | Krok | Co powinno się stać |
|---|---|---|
| P4-1 | **Regresja klawiatury.** Źródło „Klawiatura” (domyślne). Powtórz krok 1, 2, 6, 7, 10 i 11 z sekcji „Kroki testu – symulator (po P3)” (W / S / A / D, strzałki, R / F, **1 / 2 / 3**, **T**, **C**). | Bez zmian względem P3: jedno naciśnięcie **1 / 2 / 3** = jedna zmiana trybu (przycisk i HUD od razu), **T** tylko przy przełączniku w F, **C** zmienia kamerę, przytrzymanie klawisza nie powtarza zmiany. |
| P4-2 | **Pad – brak urządzenia.** W panelu Wejście wybierz „Pad (Gamepad API)” (bez podłączonego pada). | Status „brak pada – naciśnij dowolny przycisk”; podpowiedź „Podłącz pad i naciśnij dowolny przycisk (wymóg przeglądarki).”; pod nią przycisk „Uruchom kreator mapowania” **nieaktywny**; klawisze W / S / A / D itd. **nie sterują** (źródło to pad). Po powrocie do „Klawiatura” sterowanie działa. |
| P4-3 | **Strona testu wejścia.** Otwórz `/input-test.html`, wybierz „Pad (Gamepad API)”. | To samo co P4-2 (status, podpowiedź, nieaktywny „Uruchom kreator mapowania”). W karcie „getState() · Mode 2” są pola `zoom` i `akcje` (dla klawiatury i pilota: `+0.000` i „—”). |
| P4-4 | **RC-N1 – regresja** (jeśli masz pilota). Źródło „Pilot USB (Web Serial)”, „Połącz”, wychylaj drążki i kółko kamery (gimbal). Na stronie testu wejścia obserwuj `zoom`. | Drążki i gimbal działają jak przed P4 (kalibracja bez zmian); `zoom` zawsze **+0.000** (pilot USB nie steruje zoomem). |
| P4-5 | **Brak nazw producenta.** Przejrzyj panel symulatora, okno kreatora (pole „Uruchom kreator…” i opisy) oraz `/input-test.html` (Cmd+F: „DJI”, „Mavic”, „Matrice”, „RC Plus”). | Nigdzie nie ma nazwy producenta ani modelu; pad opisany wyłącznie jako „pad” („Pad (Gamepad API)”). |
| P4-6 | **Zapis lotu i determinizm bez zmian.** `npm test` przed testem ręcznym; w razie potrzeby krok 13 (dziennik w konsoli). | Etap 2: testy zielone, `test/chrome-log.test.js` nie pominięty (rewizja `0602bc3`) – **sprawdzone 24.11.2026 (Wojtek): OK**. Od etapu 3 (rewizja `fd3e0c7`) wzorzec z kroku Z-6 – `chrome-log` nie pominięty. |

### Odłożone – brak pada, do pkt 9 planu działania (testy na sprzęcie)

| # | Krok | Co powinno się stać |
|---|---|---|
| P4-7 | **Pad bez mapowania.** Podłącz pad, naciśnij przycisk, wybierz źródło „Pad (Gamepad API)”. | Status „pad połączony – brak mapowania (wymaga kreatora)”, przycisk „Uruchom kreator mapowania” aktywny, dron **nie reaguje** na drążki i spusty. |
| P4-8 | **Kreator.** „Uruchom kreator mapowania”, puść wszystko, przejdź kroki: gaz, obrót, pochylenie, przechylenie (wymagane), gimbal, zoom i przyciski (opcjonalne – „Pomiń krok”); na gimbal i zoom spróbuj użyć tego samego elementu; „Anuluj”; potem przejdź ponownie i „Zapisz mapowanie”. | Każdy krok pokazuje podpowiedź i „Ostatnio przypisano: … → oś N / przycisk N”; ten sam element dla gimbala i zoomu daje ostrzeżenie o kolizji (krok się nie zmienia); anulowanie nie zmienia zapisanego mapowania; po zapisie pad steruje w Mode 2 (w górę / w prawo = +), podpowiedź w panelu pokazuje przypisania numerami; strefa martwa domyślnie 5% (ILUSTRACYJNE), ustawialna 0–50%. W trakcie kreatora i w stanie „gotowe do zapisu” (do zapisu albo anulowania) dron nie reaguje na pad, a przyciski pada nie wykonują akcji. |
| P4-9 | **Trwałość i usuwanie.** Odśwież stronę, potem „Usuń mapowanie”. | Po odświeżeniu mapowanie zostaje (status „pad połączony”); po „Usuń mapowanie” pad znów nie steruje i wymaga kreatora. |
| P4-10 | **Przyciski jako akcje.** Przypisz przyciski przełącznika, pozycji F i kamery; w locie naciskaj je, także przytrzymując. | Przełącznik zmienia tryb (jedno naciśnięcie = jedna zmiana); „pozycja F” działa tylko przy przełączniku w F, w N / S nic nie robi; kamera zmienia się raz na naciśnięcie. Te same wpisy w dzienniku co przy klawiszach. |
| P4-11 | **Odłączenie pada w locie.** Wystartuj padem, odłącz kabel. | Wejście zerowe (dron zawisa jak przy puszczonych drążkach), status „brak pada…”, bez zawieszonych osi; po ponownym podłączeniu przytrzymany przycisk nie uruchamia akcji. |
| P4-12 | **Pad na stronie testu wejścia** (to samo okno kreatora). | Wykonaj P4-7…P4-9 także na `/input-test.html`; mapowanie wspólne dla obu stron (ten sam pad). |


## Powiększenie (zoom) – P4 etap 3

**Stan na 24.11.2026.** Zoom działa w kamerze **„Gimbal (z drona)”** (klawisz **C** do tej kamery); kamery pościgowa i pilota bez zmian. Źródła: klawisze **Z** (przybliża) / **X** (oddala), przyciski ekranowe **„+ przybliż” / „− oddal”** w panelu (przytrzymanie, bez przycisku „1×”) – przy każdym źródle wejścia – oraz zoom z pada (z kreatora; brak pada – odłożone). Wygrywa wartość większa co do modułu. Prędkość: pełne wychylenie = ×2 na sekundę (**ILUSTRACYJNE**), więc 1× → 112× ok. 6,8 s. HUD (prawy panel): „Powiększenie 2,0×” i obiektyw. Dane „4T” (bsp-4t.md, spec., stan na 21.11.2026): obiektywy 82° / 35° / 15°, ekw. 24 / 70 / 168 mm, zoom hybrydowy 112×; progi zmiany obiektywu ok. **2,92×** i **7×** – wyliczenie, **ILUSTRACYJNE**.

**Po zmianie plików symulacji zrestartuj `npm run dev`** (Ctrl+C, potem `npm run dev`) – rewizja modelu w nagłówku dziennika jest wstawiana przy starcie serwera; bez restartu dziennik dostanie starą rewizję.

| # | Krok | Co powinno się stać |
|---|---|---|
| Z-1 | **Klawisze Z / X.** Profil „4T”, kamera „Gimbal (z drona)” (**C**). Przytrzymaj **Z** ok. 8 s, potem **X** ok. 8 s. Sprawdź **Cmd+Z** (bez skutku w symulatorze). | HUD „Powiększenie” rośnie płynnie (1,0× → 2,0× po ok. 1 s) do **112,0×** i dalej nie rośnie; obiektyw w HUD: „szeroki” → „średni tele” od ok. **2,9×** → „tele” od **7,0×**; obraz się przybliża. **X** – z powrotem do **1,0×** („szeroki”), niżej nie schodzi. Puszczenie klawisza – krotność zostaje. Przełącz kamerę na pościgową / pilota (**C**) – ich obraz się nie zmienia (zoom tylko w kamerze gimbala). Cmd+Z nie zmienia zoomu. |
| Z-2 | **Przyciski ekranowe.** Przytrzymaj myszą „+ przybliż”, potem „− oddal”; powtórz przy źródle „Klawiatura” i „Pilot USB” (także niepołączony) oraz „Pad (Gamepad API)” bez pada. | Zoom zmienia się tylko podczas przytrzymania, przy każdym źródle; po puszczeniu przycisku myszy (także gdy kursor zjechał z przycisku) zoom się zatrzymuje. Przycisku „1×” nie ma. |
| Z-3 | **„Mini4”.** Profil „Mini4”, **Z** / „+ przybliż”. | HUD „Powiększenie 1,0×”, obok „do uzupełnienia”; zoom się nie zmienia. |
| Z-4 | **Reset → 1×.** „4T”, przybliż do ok. 10×; kliknij „Reset na punkt startu”. Potem przybliż znów i zmień profil (na ziemi) albo kategorię. | Po resecie i po każdej zmianie profilu lub kategorii – **1,0×** („szeroki”). |
| Z-5 | **RC-N1 – regresja** (jeśli masz pilota). Źródło „Pilot USB (Web Serial)”, „Połącz”; drążki, kółko kamery, potem **Z** / **X** i przyciski ekranowe. | Drążki i gimbal jak przed P4; kółko kamery nie zmienia zoomu; zoom działa tylko z klawiszy i przycisków ekranowych (także w trakcie lotu pilotem). |
| Z-6 | **Kontrola determinizmu z zoomem i gimbalem (zastępuje krok 14 – aktualna procedura; nowy wzorzec, przy zamknięciu P4).** Po restarcie `npm run dev`: profil „4T”, kamera gimbala; lot jak w kroku 14 (F, T/A, **1/2/3**, ruch gimbala **R/F**) **z ruchem zoomu** (**Z**, **X**, przyciski ekranowe; przekrocz progi 2,9× i 7×). Przed resetem w konsoli: `__sim.session.zoom.factor` i `__sim.gimbal.pitch` (zapisz). Potem „Reset na punkt startu”, `copy(__sim.logJson(0))` i w terminalu (niżej). | Test: `Tests 1 passed`, „Porównane próbki: N z N”, bez rozbieżności; wypisuje kąt gimbala i **powiększenie po odtworzeniu** – takie same jak wartości z konsoli sprzed resetu. Rewizja modelu w dzienniku = rewizja z commita etapu 3 (bez `-dirty`). Ten dziennik zapisz jako nowy wzorzec: `pbpaste > test/fixtures/dziennik-chrome.json` – potem `npm test`: `chrome-log` **nie pominięty** (porównuje też gimbal i powiększenie w zakresie profilu). |

[MacBook-terminal] krok Z-6 – odtworzenie dziennika i nowy wzorzec:
```bash
cd ~/dev/sym_temp/dron-sym
pbpaste > ~/lot-p4.json
DZIENNIK=~/lot-p4.json npx vitest run test/replay-file.test.js
cp ~/lot-p4.json test/fixtures/dziennik-chrome.json
npm test
```

**Kolejność czynności w kroku Z-6:** (1) zrestartuj `npm run dev` i odśwież kartę Chrome; (2) wykonaj lot z ruchem zoomu i gimbala, wyląduj; (3) **zapisz** z konsoli `__sim.session.zoom.factor` i `__sim.gimbal.pitch`; (4) **„Reset na punkt startu”**; (5) **najpierw** wklej polecenie z bloku powyżej do terminala (bez Enter) albo przywołaj je strzałką ↑; (6) dopiero potem w konsoli Chrome `copy(__sim.logJson(0))` i Enter – **kopiowanie dziennika do schowka dopiero po wklejeniu polecenia**, inaczej kopiowanie polecenia nadpisze dziennik w schowku; (7) w terminalu Enter – `pbpaste` zapisuje dziennik do `~/lot-p4.json` (poza repozytorium); `replay-file` musi przejść bez rozbieżności, a wypisane powiększenie i kąt gimbala zgadzać się z krokiem 3; (8) dopiero wtedy `cp` do `test/fixtures/dziennik-chrome.json` i `npm test` (`chrome-log` nie pominięty). Plik wzorcowy zatwierdza (commit) Wojtek.

## Makieta P2

**Stan na 22.11.2026.** Osobna strona **atrapy** interfejsu – bez logiki lotu, bez danych GUGiK, niepodłączona do symulatora. Adres po `npm run dev`: <http://localhost:5173/makieta-p2.html> (port może być inny – podaje go Vite). Sterowanie: tylko mysz. Każdy element ma etykietę „atrapa – logika w Pn” albo „atrapa – brak w planie” (w pasie telemetrii na ekranie lotu – w podpowiedzi po najechaniu na kafelek).

| # | Krok | Co powinno się stać |
|---|---|---|
| 1 | Ekran „1. Wybór ćwiczenia”: przełącz kategorię z „otwarta” na „szczególna” i z powrotem. | „Mini4” w kategorii szczególnej wyszarzone z przyczyną „tylko kategoria otwarta”; „4T + zestaw C5” w otwartej wyszarzone („tylko kategoria szczególna (STS-01)”); „4T” zawsze dostępne; „profil z klasą C6” i „STS-02” wyszarzone z przyczyną „później”. Pod profilami notatka o podstawie prawnej do potwierdzenia. Wybrany, a niedostępny profil przełącza się na pierwszy dostępny. |
| 2 | Wybierz „Obszar 1 – Przybysławice”, kliknij „Dalej →”. Ekran „2. Strefy przed lotem”. | Widoczne: atrapa mapy z punktem odniesienia, 4 strefy (CTR EPKK, KK RPA52, EPKKRMZ, NAVIGATION WARNING FIR EPWW) z adnotacją „granice do uzupełnienia”, procedura KK RPA52, tabela warunków dla wybranej kategorii, czerwony napis „Dane szkoleniowe, nie do planowania lotów · stan na 22.11.2026” oraz napis GUGiK z RRRR / DD.MM.RRRR. „Start lotu →” jest nieaktywny. |
| 3 | Zaznacz „Sprawdziłem strefy”. Wróć („← Wstecz”), wybierz „Obszar testowy (1 × 1 km)”, wróć do stref. | Po zaznaczeniu „Start lotu →” się odblokowuje. Dla obszaru testowego napis źródła to „Obszar testowy – bez danych GUGiK”, a strefy – „strefy do uzupełnienia”. |
| 4 | „Start lotu →”. Ekran „3. Lot”. | Pasek stanu (z baterią), zaślepka widoku kamery w proporcjach 16:9, **nie wyższa niż okno minus nagłówek i pasek stanu** – kamera mieści się w całości bez przewijania strony (przy szerokim oknie po bokach są pasy; strona nie jest ograniczona do 1100 px), 5 przycisków kontrolera w osobnej kolumnie po prawej od kamery (przełącznik F / N / S, RTH, pauza, zoom, ustawienia) z etykietami atrapy – **bez „Nagrywanie” i „Migawka”** (decyzja z 22.11.2026), bez żadnych ustawień ekspozycji (ISO, EV, przesłona, migawka, ostrość); sprawdź przy oknach 1280 × 720 i 1920 × 1080, na dole widoku kamery jeden wiersz telemetrii z kompasem (szczegóły – krok 9). Najedź kursorem na kafelek telemetrii: podpowiedź z pełną etykietą, np. „Prędkość wiatru (WS) · atrapa – logika w P6 · …” (przy D, VS, WS, AMSL także „do potwierdzenia”); w samym kafelku znacznika atrapy nie ma. Pod spodem lista komunikatów ze statusem „tłumaczenie robocze” i napis źródła danych. |
| 5 | Kliknij „Ustawienia”. | Tabela 9 ustawień: pozycja F (domyślnie A), wysokość RTH (100 m), akcja po utracie sygnału (RTH), rodzaj RTH (Zadany) itd.; pola bez źródła z oznaczeniem ILUSTRACYJNE; odwołanie do sekcji „Do sprawdzenia w aplikacji na zestawie 4T” w bsp-4t.md. „Zamknij ustawienia” chowa tabelę. |
| 6 | „Zakończ lot →” (ekran „4. Omówienie”), potem zakładka „5. Panel instruktora”. | Omówienie: zaślepki bloków, w tym „Odtworzenie lotu z dziennika”. Panel instruktora: bloki, katalog sytuacji wyszarzony („brak przypisanej kategorii”), odległość od terenu „— m (wymaga NMT)” oraz pozycja **„Zapis lotu – automatyczny”** (opis: dziennik lotu z `inputs`, `settings`, `commands`, `events`, `samples`; domyślnie zapis przy każdym locie) z atrapami „Pobierz dziennik” i „Odtwórz” (kliknięcie nic nie robi). Zapisu lotu nie ma na ekranie lotu (pilot). |
| 7 | Nazwy producenta: przejrzyj wszystkie ekrany. | Nigdzie nie ma nazwy producenta ani nazw modeli; etykieta kontrolera: „kontroler USB (port szeregowy)”. |
| 8 | Panel instruktora → „Włącz nakładkę szkoleniową”. Przejdź na ekran „3. Lot”. Potem wróć i wyłącz. Powtórz dla kategorii „szczególna” (ekran 1). | Domyślnie nakładka **wyłączona**. Po włączeniu na ekranie lotu (na zaślepce kamery) pojawia się ramka: dla otwartej „Odległość od najbliższego punktu terenu — m · limit 120 m” (atrapa – wymaga NMT), dla szczególnej „Obszar operacji” i „Bufor” – „do uzupełnienia”. Telemetria „4T” się nie zmienia. W panelu instruktora zawsze widać podgląd obu wariantów. |
| 9 | Ekran „3. Lot”: przyjrzyj się dolnemu pasowi na widoku kamery (okno szerokości co najmniej 1280 px; sprawdź 1280 i 1920 px – kamera 16:9, wiersz bez zawijania). | **Jeden wiersz** u dołu widoku kamery (rozmiary kafelków i kompasu nie zależą od szerokości okna), w kolejności: WS, SPD, D | kompas | VS, ALT, AMSL – po 3 kafelki na stronę, bez nachodzenia na kompas i bez przewijania poziomego. Kafelki są węższe od kompasu, a ich wysokość to ok. 2/3 wysokości kompasu; tło półprzezroczyste (widać zaślepkę kamery), treść wyśrodkowana. Od góry w kafelku: mały polski opis (np. „Prędkość wiatru”, „Wysokość względem startu”, „Wysokość nad poziomem morza”), wartość z jednostką (największa), skrót w nawiasie pod wartością: (WS), (SPD), (D), (VS), (ALT), (AMSL). Podpowiedź po najechaniu: pełna etykieta + „atrapa – logika w Pn” (przy AMSL: „w aplikacji: ASL”). Bateria nie ma kafelka (jest w pasku stanu u góry). Nigdzie nie ma skrótu AGL (poza nakładką, krok 8). Kompas: kurs „265” nad pierścieniem; ikona drona stała, grotem w górę (sylwetka X, cztery kółka, przód w kolorze akcentu); pierścień obrócony wg kursu – u góry W, po prawej N, na dole E, po lewej S; żółte „H” (punkt startu) i niebieska kropka (kontroler) leżą na pierścieniu i obracają się razem z nim; środek bez napisów. Brak elementów przeszkód. Pod widokiem – podpis kompasu i uwagi „do potwierdzenia” (D, jednostki VS i WS, układ AMSL). Przy węższym oknie (np. 900 px) kamera się zmniejsza (nadal 16:9), a wiersz telemetrii zawija się – ograniczenie makiety, bez dodatkowych zmian. Nazwy producenta nie ma. |
| 10 | Duży monitor (okno 1920 × 1080 i 2560 × 1440): przejdź ekrany 1–5. | Brak przewijania w poziomie, nic na siebie nie nachodzi. **Ekrany 1, 2, 4, 5 mają jednakowe, większe marginesy** (ok. 4% szerokości okna, nie mniej niż 32 i nie więcej niż 120 px: np. ok. 51 px przy 1280, ok. 77 px przy 1920, 102 px przy 2560; marginesy są też u góry i na dole). Ekran **2 (strefy)** wypełnia całą szerokość okna (poza marginesami) – mapa rośnie, tekst stref ma ograniczoną szerokość (ok. 900 px). Ekrany **1 i 4** – wyśrodkowana kolumna do ok. 1600 px. Ekran **5 (panel instruktora) – jedna kolumna wyśrodkowana, treść do ok. 1200 px**, od góry: nakładka szkoleniowa (przełącznik, podgląd obu wariantów), „Zapis lotu – automatyczny” z „Pobierz dziennik” i „Odtwórz”, potem kategoria i profil, stan drona, komunikaty, dziennik, katalog sytuacji, polecenia pojedyncze, odległość od terenu. Ekran **3 (lot) ma własny, mniejszy margines** (16–24 px: ok. 19 px przy 1280, 24 px od ok. 1600 px) – jak pełny ekran aplikacji; kamera 16:9 mieści się w oknie w pionie bez przewijania (żeby zobaczyć podpis pod kamerą, przewiń stronę), a wiersz telemetrii mieści się w jednym rzędzie przy oknie o wysokości obszaru strony co najmniej ok. 720 px (np. 1280 × 720 w zwykłej przeglądarce po odjęciu pasków przeglądarki może zawinąć wiersz na dwa rzędy – ograniczenie makiety). Czcionki mają stały rozmiar (skalowanie – P12). |

Zmiany stanu (kategoria, przełącznik nakładki) nie są zapisywane – po odświeżeniu strony wracają ustawienia domyślne.

**Wynik testu 22.11.2026 (Wojtek): OK – kroki 1–10.** Makieta P2 zaakceptowana (commit `cbe5064` – stan zaakceptowany).

**Znane ograniczenia makiety P2:** funkcje fotograficzne (ekspozycja, zdjęcie, nagrywanie) – poza zakresem („może kiedyś”); „Pobierz dziennik” i „Odtwórz” to atrapy (logika w P13 / P14); kompas to atrapa ze stałym kursem 265° (ILUSTRACYJNE) – pierścień nie obraca się w czasie; elementy przeszkód wrócą w P11; format liczb i jednostki VS, WS, AMSL – do potwierdzenia ([telemetria-4t.md](wiedza/telemetria-4t.md)); wszystkie wartości pomiarowe to „—” (brak symulacji); mapa to schemat, nie dane GUGiK; granice stref „do uzupełnienia”; wielkość obszaru 1 (2,5 × 2,5 km) to założenie; komunikaty to tłumaczenia robocze; symulator (`/`) ma od P3 tryby F / N / S („Mini4”: A / N / S) i polskie podpowiedzi; makieta nie została przeniesiona do symulatora (etap 6).

## Dane obszaru 1 – P5 etap 1 (przygotowanie danych, bez interfejsu)

**Stan na 24.11.2026.** Dane obszaru 1 Przybysławice przygotowane narzędziem `tools/prepare-area.mjs` z 12 arkuszy GUGiK (NMT 2023, NMPT 2023, ortofotomapa standardowa 2024 RGB; [wiedza/zrodla.md](wiedza/zrodla.md)). Pliki wynikowe w `public/obszary/przybyslawice/` – **poza gitem** (`.gitignore`); opis i sumy SHA-256 – `src/areas/przybyslawice.json`. W przeglądarce nic się jeszcze nie zmienia (scena obszaru 1 – etap 3). Wymaga GDAL i PROJ z Homebrew (`/opt/homebrew`).

| Krok | Co zrobić | Oczekiwany wynik |
|---|---|---|
| P5-1 | **Odtworzenie przygotowania danych.** Arkusze w `~/dev/sym_temp/gugik-dane/arkusze/` (pobrane 24.11.2026). Uruchom narzędzie (polecenie niżej) i porównaj sumy. | Narzędzie kończy się „# gotowe”, bez „BŁĄD”: 12 arkuszy „OK”, kontrola PROJ (punkt odniesienia, zbieżność 0,69681428°, kwadrat), mozaiki – 100% pikseli z danymi. Sumy SHA-256 czterech plików w `public/obszary/przybyslawice/` **identyczne** z polami `sha256` warstw w `src/areas/przybyslawice.json`. **Sprawdzone automatycznie 24.11.2026 (Claude Code): dwa kolejne uruchomienia – sumy identyczne.** **Wojtek, 24.11.2026: OK** – 12 arkuszy zgodnych, sumy 4 plików wynikowych identyczne przy ponownym uruchomieniu, statystyki bez zmian. |
| P5-2 | **Punkt kontrolny NMT.** Odczytaj NMT w punkcie odniesienia (polecenie niżej) i porównaj z punktem kontrolnym ok. 306 m n.p.m. ([wiedza/strefy-szkoleniowe.md](wiedza/strefy-szkoleniowe.md) – wartość wyliczona z mapy PAŻP). Obejrzyj podglądy. | NMT = **310.5 m** (PL-EVRF2007-NH); różnica **+4.5 m** – otwarta kwestia (przyczyna nierozstrzygnięta). NMPT − NMT w punkcie = **0,00 m**; w promieniu 10 m maks. **8.24 m** w odległości 9.2 m (drzewa na wschodzie; punkt startu „do potwierdzenia”). **Wartości sprawdzone automatycznie 24.11.2026 (Claude Code).** Do obejrzenia przez Wojtka: `~/dev/sym_temp/gugik-dane/podglady-przybyslawice/` – `orto-calosc.png` i `cien-nmt-calosc.png` oraz `miejsce-A-*`, `miejsce-B-*` (drogi i granice pól w tych samych miejscach, północ siatki u góry). **Wojtek, 24.11.2026: OK** – NMT w punkcie odniesienia 310,5 m w obu odczytach. **Porównanie wzrokowe (Wojtek + Claude, 24.11.2026):** cały kwadrat, miejsce A, miejsce B, narożnik północno-wschodni – zgodne (uwagi – „Znane ograniczenia”). |

[MacBook-terminal] P5-1 – odtworzenie przygotowania i porównanie sum:
```bash
cd ~/dev/sym_temp/dron-sym
node tools/prepare-area.mjs
shasum -a 256 public/obszary/przybyslawice/*
node -e 'for (const l of require("./src/areas/przybyslawice.json").layers) console.log(l.sha256, l.file)'
```

[MacBook-terminal] P5-2 – NMT i NMPT w punkcie odniesienia (pliki robocze narzędzia; `gdallocationinfo -geoloc` przyjmuje EPSG:2180 w kolejności **easting, northing**):
```bash
cd ~/dev/sym_temp/gugik-dane/robocze-przybyslawice
gdallocationinfo -valonly -geoloc nmt-1m.tif 564810.8791 254612.5376
gdallocationinfo -valonly -geoloc nmpt-1m.tif 564810.8791 254612.5376
open ~/dev/sym_temp/gugik-dane/podglady-przybyslawice/
```

Pliki wynikowe (format i nazwy – „do potwierdzenia”):

| Plik | Wymiary | Piksel | Rozmiar [B] | Zawartość |
|---|---|---|---|---|
| `nmt-1m.f32` | 2500 × 2500 | 1 m | 25 000 000 | NMT do obliczeń, Float32 |
| `nmt-5m.f32` | 500 × 500 | 5 m | 1 000 000 | siatka obrazu terenu (średnia z 5 × 5 m – ILUSTRACYJNE), Float32 |
| `nmpt-minus-nmt-1m.f32` | 2500 × 2500 | 1 m | 25 000 000 | przeszkody NMPT − NMT [m nad terenem], ujemne obcięte do 0, Float32 |
| `orto-0625m.jpg` | 4000 × 4000 | 0,625 m | 3 404 195 | ortofotomapa JPEG RGB (jakość 90 – ILUSTRACYJNE) |

Siatki Float32: little-endian, wiersze od północy siatki EPSG:2180, kolumny od zachodu, bez nagłówka. **Uwaga:** Vite kopiuje `public/` do wersji publikowanej (`dist/`) – dane obszaru trafiają do budowy aplikacji; napis źródła („Źródło danych: GUGiK, geoportal.gov.pl – ortofotomapa 2024, NMT 2023, NMPT 2023, pobrano 24.11.2026”) jest w aplikacji zawsze widoczny (etap 3).

## Podgląd obszaru 1 – P5 etap 3A (scena, bez lotu)

**Stan na 26.11.2026 (po poprawce z testu P5-3).** Scena obszaru 1 Przybysławice z danych: **teren z NMT** (siatka 2 m) z ortofotomapą i **przeszkody jako słupy** z pionowymi ścianami (budynki, drzewa; wierzch z ortofotomapą, ściany ciemniejsze). **Lot w obszarze 1 jest zablokowany** do etapu 4 (kolizje). Od etapu 3B obszar wybiera się z listy „Obszar” (parametr adresu `?obszar=…` zostaje jako skrót). **Wynik P5-3 po poprawce (Wojtek, 26.11.2026): 60 FPS przy ok. 5,8 mln trójkątów, także w kamerze obserwatora z wysoka; kamera obserwatora, orientacja i północ, lądowisko, kamery pilota, krawędź kwadratu i mgła, obszar testowy – OK; błędy w konsoli tylko z rozszerzeń Chrome.** Słupy wystarczą na tym etapie (drzewa schematyczne, budynki – bryły – P15).

**Co działa na ziemi w podglądzie, a co nie (stan oczekiwany):** **drążki (W/S/A/D, strzałki, pilot USB) nie działają** – dron stoi (model na ziemi pomija drążki, a start jest zablokowany). Działają: **R / F** (gimbal), **Z / X** (powiększenie), **C** (następna kamera – w podglądzie jest też kamera „Obserwator (mysz)”), **1 / 2 / 3** (tryb lotu), **T** (pozycja F).

| Krok | Co zrobić | Oczekiwany wynik |
|---|---|---|
| P5-3 | **Podgląd obszaru 1.** Dane obszaru muszą być w `public/obszary/przybyslawice/` (krok P5-1). `npm run dev`, otwórz <http://localhost:5173/?obszar=przybyslawice> (port jak poda Vite). Poczekaj na załadowanie (pliki ok. 53 MB; budowa siatki – ułamek sekundy w Node, w przeglądarce dłużej). **Licznik klatek:** w Chrome Cmd+Shift+P → „Show frame rendering stats”. Sprawdź: (1) **płynność** – klatki/s przy oknie pełnoekranowym, w kamerze pościgowej i obserwatora (obszar zawiera ok. 5,8 mln trójkątów – zapisz wynik); (2) **orientacja ortofotomapy i północ** – kierunki świata N / E / S / W na krawędziach kwadratu; północ tam, gdzie na ortofotomapie jest północ (górna krawędź zdjęcia), droga/pola nie lustrzane; (3) **drzewa i budynki** – czy słupy (komórki 2 m, pionowe ściany) są czytelne: las jako szorstka „bryła” z ciemniejszymi ścianami, dom jako prostopadłościan; czy da się odróżnić drzewo od budynku z ortofotomapy na wierzchu; (4) **lądowisko H** – leży cało na płaskim terenie, bez ucięcia, bez czarnej i postrzępionej krawędzi, bez migotania; (5) **kamera obserwatora** (klawisz C do „Obserwator (mysz)”): lewy przycisk – obrót, kółko – przybliżenie, prawy przycisk – przesuwanie; (6) **żadna kamera nie wchodzi pod powierzchnię** – obserwator opuszczony nisko przy drzewie, ścianie budynku i na zboczu; kamera pościgowa i pilot („z ziemi”); gimbal po obniżeniu (nie powinna pokazywać nieba w dolnej połowie obrazu); (7) **ostrość** – patrzenie nisko wzdłuż terenu: tekstura mniej rozmyta niż w pierwszym teście (ostrość ograniczona rozdzielczością 0,625 m/piksel); (8) **krawędź kwadratu i mgła** – płaszczyzna za kwadratem, przejście w mgłę, bez „klifu” raziącego w oczy; (9) **jasność** – ortofotomapa nie prześwietlona ani zbyt ciemna; (10) **blokada startu** – gaz nie unosi drona; komunikat „Obszar 1 w przygotowaniu – lot po etapie 4” jest **pod** wskaźnikiem kursu (nie zasłania kursu ani kompasu) i nie zasłania żadnego elementu; (11) błędny obszar (`?obszar=xyz`) – obszar testowy bez zmian; bez parametru (`/`) – obszar testowy 1.0.0 bez zmian. | Wszystko jak opisano. **Zapisz:** czas ładowania, klatki/s (kamery: pościgowa i obserwatora), ewentualne artefakty (dziury w siatce, odwrócone ściany, jasne / ciemne plamy, przesunięcie obrazu względem terenu, kamera „wchodząca” w słup). Brak plików danych (świeży klon) – komunikat o brakującym pliku i obszar testowy. |

[MacBook-terminal] P5-3 – podgląd:
```bash
cd ~/dev/sym_temp/dron-sym
npm run dev
# w Chrome: http://localhost:5173/?obszar=przybyslawice
```

## Wybór obszaru – P5 etap 3B (lista „Obszar”, napis źródła)

**Stan na 26.11.2026.** W panelu bocznym jest lista **„Obszar”** (nad „Kategoria lotu”): „Obszar testowy” i „Przybysławice (obszar 1) – w przygotowaniu”. Zmiana obszaru: **tylko na ziemi**, z resetem na punkt startu i nową sesją (jak profil i kategoria), przeładowuje scenę; wybór zapamiętany w `localStorage`; domyślnie obszar testowy. **Lot w obszarze 1 jest nadal zablokowany** (do końca etapu 4) – komunikat „Obszar 1 w przygotowaniu – lot po etapie 4”. U dołu ekranu jest zawsze **napis źródła danych**.

**Pierwszeństwo przy starcie strony:** (1) parametr adresu `?obszar=przybyslawice` (lub `?obszar=test-1x1`) – skrót, **ma pierwszeństwo nad zapisem** i ustawia listę, ale **nie zmienia zapisu**; po zmianie listy parametr znika z adresu; (2) zapis w `localStorage`; (3) obszar testowy. Nieznany obszar w adresie – ostrzeżenie w konsoli, potem zapis lub obszar testowy.

**Położenie komunikatów i napisu (z CSS, szerokości okna 1280 / 1920 / 2560 px):** komunikat (ładowanie, „w przygotowaniu”, błąd danych) leży **112 px od góry** – pod kursem i kompasem (ok. 14–54 px) i pod ostrzeżeniem „WYSOKOŚĆ > 120 m” (60–96 px) – i jest **wyśrodkowany w wolnej części ekranu**, czyli bez panelu: przy otwartym panelu (300 px + 16 px odstępu) środek leży 150 px na lewo od środka okna (okno 1280 → środek 490, komunikat ok. 210…770 px; 1920 → środek 810, 530…1090 px; 2560 → środek 1130, 850…1410 px; prawa krawędź komunikatu zawsze ≤ początek panelu − 16 px), po zwinięciu panelu – w środku okna (przesunięcie z animacją 0,2 s). Szerokość – do 560 px i nie więcej niż wolna część ekranu, więc nigdy nie wchodzi pod panel. **Napis źródła:** u dołu po lewej, 8 px od dołu, szerokość do panelu (okno − 332 px; panel zwinięty – okno − 32 px); napis obszaru 1 ma ok. 100 znaków (ok. 600 px), więc przy 1280 / 1920 / 2560 px mieści się w jednym wierszu; przy oknach węższych niż ok. 930 px zawija się do 2 wierszy. Panele HUD (ALT… i GIMBAL…) stoją **46 px od dołu**, więc napis ich nie zasłania; kompas jest u góry.

| Krok | Co zrobić | Oczekiwany wynik |
|---|---|---|
| P5-4 | **Wybór obszaru.** `npm run dev`, otwórz <http://localhost:5173/> (bez parametru). (1) Lista „Obszar” – domyślnie „Obszar testowy”; druga pozycja „Przybysławice (obszar 1) – w przygotowaniu” (oznaczenie tylko przy obszarze 1). (2) Wybierz obszar 1: na ekranie „Ładowanie obszaru: Przybysławice (obszar 1)…”, potem scena obszaru 1, **komunikat „Obszar 1 w przygotowaniu – lot po etapie 4” pod kursem i kompasem – nie chowa się pod panelem** (sprawdź przy otwartym i zwiniętym panelu oraz przy szerokościach okna 1280, 1920 i 2560 px); gaz nie unosi drona; klawisz **C** – kamera „Obserwator (mysz)” dostępna. (3) Odśwież stronę (F5) – lista nadal na obszarze 1 (zapis w `localStorage`). (4) Wróć do „Obszaru testowego” – scena 1×1 km jak w 1.0.0, komunikat „w przygotowaniu” znika, w kamerach nie ma już „Obserwator (mysz)”; dron startuje i leci normalnie. (5) **Blokada w locie:** w obszarze testowym wystartuj (gaz w górę), podczas lotu spróbuj zmienić obszar – lista jest wyszarzona (razem z kategorią i profilem), pod nią napis „Kategorię, obszar i profil można zmienić tylko na ziemi…”; po lądowaniu lista działa. (6) **Parametr adresu:** w adresie `?obszar=przybyslawice` przy zapisanym obszarze testowym → lista na obszarze 1; zmień listę na obszar testowy → parametr znika z adresu, po F5 – obszar testowy. `?obszar=xyz` – obszar z zapisu, ostrzeżenie w konsoli. (7) **Dziennik:** w obszarze testowym wystartuj, wyląduj, zrób reset; w konsoli `JSON.parse(__sim.logJson(0)).meta.exercise.areaId` → `"test-1x1"`. | Wszystko jak opisano; po zmianie obszaru dron stoi w punkcie startu (nowa sesja). Obszar 1 – lot zablokowany (stan oczekiwany do etapu 4). Zapisz: czas ładowania obszaru 1 i uwagi o wyglądzie listy. |
| P5-5 | **Napis źródła na obu obszarach.** Obszar testowy: u dołu ekranu napis **„Obszar testowy – bez danych GUGiK”**. Obszar 1: **„Źródło danych: GUGiK, geoportal.gov.pl – ortofotomapa 2024, NMT 2023, NMPT 2023, pobrano 24.11.2026”**. Sprawdź: napis jest widoczny w każdej kamerze (C), przy otwartym i zwiniętym panelu, przy szerokościach 1280 / 1920 / 2560 px; nie zasłania paneli HUD (ALT / DIST… po lewej, GIMBAL / TRYB… po prawej) ani kompasu; nie wchodzi pod panel boczny. | Napis dokładnie w podanym brzmieniu, zawsze widoczny, bez zasłaniania HUD i kompasu. |
| P5-6 | **Brak plików danych.** Symulacja bez usuwania danych: zatrzymaj `npm run dev`, zmień nazwę katalogu danych, uruchom ponownie, wybierz obszar 1, potem przywróć nazwę (polecenia niżej). Sprawdź też zapis: ustaw obszar 1 przy istniejących danych, zmień nazwę katalogu i odśwież stronę. | Po wyborze obszaru 1: czerwony komunikat po polsku, np. „Nie wczytano obszaru „Przybysławice (obszar 1)”: … Dane przygotowuje narzędzie tools/prepare-area.mjs (docs/test-reczny.md, krok P5-1). Użyto obszaru testowego.”, **lista wraca na „Obszar testowy”**, scena 1×1 km, napis źródła obszaru testowego, lot możliwy. Po odświeżeniu – obszar testowy bez komunikatu (zapis wrócił do obszaru testowego). Po przywróceniu nazwy katalogu obszar 1 ładuje się normalnie. **Uwaga:** serwer deweloperski może przy braku pliku zwrócić stronę HTML z kodem 200 zamiast 404 – wtedy komunikat to „Zły rozmiar pliku danych obszaru…” (też z poleceniem przygotowania danych); zapisz, który wariant widzisz. |

**Wynik (Wojtek, 27.11.2026): P5-4, P5-5, P5-6 – OK.** Brak plików danych – komunikat w wariancie **„Zły rozmiar pliku danych obszaru…”** (serwer deweloperski zwraca stronę HTML 4872 B z kodem 200 zamiast 404; poprawka komunikatu – etap 5). Potwierdzone oba rozwiązania 3B oznaczone „do potwierdzenia”: parametr `?obszar=` nie zapisuje się i znika z adresu po zmianie listy; po braku danych lista i zapis wracają na obszar testowy.

[MacBook-terminal] P5-6 – symulacja braku plików danych (dane wracają po zmianie nazwy z powrotem):
```bash
cd ~/dev/sym_temp/dron-sym
mv public/obszary/przybyslawice public/obszary/przybyslawice-OFF
npm run dev      # w Chrome: wybierz „Przybysławice (obszar 1)” na liście „Obszar”
# koniec testu (Ctrl+C w oknie z npm run dev), potem:
mv public/obszary/przybyslawice-OFF public/obszary/przybyslawice
```

**`__sim.terrain` w konsoli (do P5-7 w etapie 4; tylko obszar z danych, w obszarze testowym – `null`).** Wszystkie współrzędne w **układzie symulacji** (jak `__sim.model.pos`): początek w punkcie startu, **y = 0 na gruncie NMT w punkcie startu**, x – wschód, z – południe. Bez argumentów – **bieżąca pozycja drona**. Obiekt powstaje przy pierwszym użyciu (kilkadziesiąt ms).

| Wywołanie | Wynik |
|---|---|
| `__sim.terrain.start` | punkt startu w układzie obszaru: `{ x, z, heightAmsl }` (NMT w punkcie startu, AMSL) |
| `__sim.terrain.heightAt(x?, z?)` | wysokość terenu (NMT) **nad punktem startu** [m] w (x, z); poza danymi – `null` |
| `__sim.terrain.aglAt(x?, y?, z?)` | wysokość nad terenem w pionie (AGL = y − NMT) [m]; poza danymi – `null` |
| `__sim.terrain.nearestTerrainDistance(x?, y?, z?)` | `{ distance, punkt, agl, podTerenem, niepelne, poza }` – odległość od najbliższego punktu terenu (NMT, bez przeszkód) [m]; `punkt` – ten najbliższy punkt w układzie symulacji; `niepelne: true` – blisko krawędzi danych wynik mógłby być za duży |
| `__sim.terrain.highestObstacleWithin(R, x?, z?)` | najwyższa przeszkoda (NMPT − NMT) w promieniu R [m]: `{ wysokoscNadTerenem, wierzchY, x, z, odlegloscPozioma }` albo `null` |

Przykład (obszar 1 wybrany z listy, dron na ziemi w punkcie startu): `__sim.terrain.heightAt()` → ok. 0; `__sim.terrain.aglAt()` → ok. 0; `__sim.terrain.nearestTerrainDistance(0, 30, 0)` → odległość ≤ 30 (równa AGL na równym terenie, mniejsza przy stoku). Dla punktu na stoku z testu 2B użyj współrzędnych **w układzie obszaru** x 863, z −288 przeliczonych na układ symulacji (odejmij `__sim.terrain.start.x` i `.z`). Porównanie z AGL i lot nad stokiem – krok P5-7 w etapie 4 (w 3B lot w obszarze 1 jest zablokowany, więc sprawdzasz tylko wartości dla zadanych punktów).

## Kolizje – P5 etap 4A (model kolizji, bez interfejsu)

**Stan na 27.11.2026.** Model lotu ma kolizje (decyzje z 27.11.2026 – [wiedza/decyzje.md](wiedza/decyzje.md), „27.11.2026 – P5 etap 4”): dron = kula (promień z wymiarów producenta: „Mini4” 0,2387 m, „4T” 0,3843 m), zderzenie z obiektem = rozbicie przy każdej prędkości, uderzenie w teren szybciej niż próg (największe opadanie profilu + 1 m/s: „Mini4” 6 m/s, „4T” 9 m/s – ILUSTRACYJNE) = rozbicie, wolniej – przyziemienie jak dotąd. **Działa już w obszarze testowym** – przeszkody sceny 1×1 km (słupy, budynek z dachem, maszt, drzewa) mają kolizje. Obszar 1 – nadal „w przygotowaniu” (odblokowanie, komunikat o rozbiciu, format dziennika 3 – etap 4B; kroki P5-7…P5-11 i Z-6 – po 4B). Nowych kroków testu w 4A nie ma; jeśli lecisz w obszarze testowym:

| Krok | Co zrobić | Oczekiwany wynik |
|---|---|---|
| K-1 (opcjonalny) | Obszar testowy, „4T”, przełącznik S (klawisz 3): wystartuj, leć w pień drzewa, słup lub ścianę budynku. Potem **Reset**. | Dron **zatrzymuje się w miejscu zderzenia i nie reaguje** na drążki (model zamrożony) – **bez komunikatu** (komunikat o rozbiciu – 4B). W konsoli `JSON.parse(__sim.logJson(0)).events.slice(-2)` → `lot.rozbicie` (`przyczyna: "obiekt"`) i `sesja.koniec` w tym samym kroku. Po resecie – nowa sesja na punkcie startu. |
| K-2 (opcjonalny) | Wznieś się na 20–30 m i opadaj z gazem w dół do końca (W/S – S przytrzymany). | Przyziemienie jak dotąd (bez rozbicia – próg powyżej największej prędkości opadania). |

## Znane ograniczenia

- **Kolizje (P5 etap 4A, 27.11.2026):** po rozbiciu dron stoi zamrożony **bez komunikatu** – wyjście tylko resetem (albo zmianą profilu, kategorii, obszaru – też nowa sesja); komunikat – 4B. Przeszkody obszaru testowego w kolizjach jako prostopadłościany opisane na bryłach (walec, stożek korony – kolizja wcześniej niż w obrazie, po stronie bezpiecznej). Obszar z danych (4B): obiekt = prostopadłościan 1 × 1 m od NMT do NMPT tylko przy NMPT − NMT > 2 m (niższe – jak grunt), uskok między krawędzią kwadratu a płaszczyzną za nim nie jest ścianą. Lądowanie bez zwalniania – P9.

- **Lista „Obszar” (P5 etap 3B):** lot w obszarze 1 zablokowany do końca etapu 4; pierwszeństwo – adres, zapis, obszar testowy (wyżej); komunikat o braku plików – jeden wariant tekstu dla wszystkich przyczyn (brak pliku, zły rozmiar, błąd sieci, błąd budowy sceny); położenie komunikatów i napisu źródła sprawdzone z CSS i testami tekstowymi, **nie w przeglądarce** – do obejrzenia (P5-4, P5-5). Odcień terenu zmienia się z kątem patrzenia (zielony → lekko brązowy) – przypuszczalnie mipmapy i mgła; poprawa w P15 (wraz ze schematycznymi drzewami).

- **Tryb A** (ATTI): w P3 tylko nazwa i limity – bez dryfu i samoczynnego hamowania (P8). Limity A: „4T” – wartość S (**ILUSTRACYJNE**), „Mini4” – 12 / 5 / 5 m/s (**ILUSTRACYJNE**).
- **„4T” w trybie N** i **pion w trybie T** – brak danych w instrukcji i na stronie spec. (**do uzupełnienia**): w symulatorze wartość S z informacją w HUD.
- **Lądowanie bez zwalniania przy ziemi** (zgłoszenie z 22.11.2026): dron uderza w ziemię z pełną prędkością opadania („Mini4”, N: ok. 4,8 m/s) i staje w jednym kroku; brak twardego lądowania i rozbicia. Poprawa w P9 (przypadek bez zmian po P3).
- Model nie ma stanu silników – „na ziemi” oznacza zatrzymane silniki (stan silników osobno – P9).
- **Dziennik lotu tylko w pamięci karty** (ostatnie 5 sesji z lotem, ILUSTRACYJNE) – ginie po odświeżeniu strony; dostęp tylko z konsoli (`__sim.logs`, `__sim.logJson(i)`). **Bez pobierania w interfejsie (P13) i bez odtwarzania w interfejsie (P14).**
- **Kontrola determinizmu odtwarzania** – test, nie funkcja interfejsu; sprawdzona tylko dla dzienników z **Chrome** (Safari i Firefox mogą liczyć funkcje matematyczne inaczej).
- Wybór kategorii i profilu to stary panel boczny (przeniesienie makiety – etap 6); HUD jak w 1.0.0, tylko z nowymi nazwami trybów – przebudowa w P12.
- **Zoom** (P4 etap 3): zoom ciągły 1–112× z przełączaniem obiektywów, progi i prędkość – **ILUSTRACYJNE** (do porównania na sprzęcie – bsp-4t.md, „Do sprawdzenia”, poz. 15; nazwa obiektywu w HUD zostaje, ostateczna decyzja w P12); obraz przy dużym powiększeniu to scena testowa (bez szczegółów terenu – P5, P15); „Mini4” – stałe 1× (do uzupełnienia); termowizja – brak (poza P4). Na granicy obiektywu FOV zmienia się skokowo (ok. 33° → 35° przy ok. 2,92×; wyliczenie FOV w obrębie obiektywu z powiększeniem cyfrowym – ILUSTRACYJNE) – **znane ograniczenie, do porównania na zestawie 4T** (bsp-4t.md, poz. 15). Możliwa zmiana po sprawdzeniu na sprzęcie: progi liczone z FOV (ok. 2,76×) zamiast z ekwiwalentów ogniskowych.
- **RC Plus 2 – brak obsługi, bez kodu** (P4 etap 4, 24.11.2026): macOS nie widzi kontrolera (brak nowego urządzenia USB ani portu `cu.*`, także po podłączeniu) – nie ma na czym oprzeć panelu rozpoznania. Zoom z pokrętła, drążki i gimbal z tego kontrolera – do czasu, aż system zobaczy urządzenie (pkt 9 planu działania). Przyczyny do sprawdzenia (przypuszczenia, niepotwierdzone): zgoda macOS na nowe akcesorium, kabel tylko do ładowania, tryb USB w Androidzie kontrolera, właściwe złącze kontrolera. Polecenia rozpoznania: `system_profiler SPUSBHostDataType` i `ls /dev/cu.*` (na tym macOS `SPUSBDataType` zwraca pusto).
- **RC-N1 – przełącznik trybu lotu i przycisk RTH / pauzy nie są obsługiwane** (uwaga Wojtka z 24.11.2026; nie regresja – nigdy nie działały; zgodnie z planem P4: „tylko drążki i gimbal”). W repozytorium nie ma opisu bajtów ramki 06/01 poza pięcioma kanałami (RX, RY, LY, LX, CAM – [pilot-rcn1.md](wiedza/pilot-rcn1.md)) – czy ramka przekazuje pozycję przełącznika i stan przycisku, **do sprawdzenia zrzutem ramek** (`python3 tools/rcn1_probe.py --raw` przy zmianie przełącznika i naciskaniu przycisku). Odłożone razem z padem i RC Plus 2 (pkt 9 planu działania). Przełącznik – przez te same polecenia co klawisze **1 / 2 / 3** (4T: F / N / S, Mini4: A / N / S); RTH / pauza – logika dopiero w P11.
- **Pad – dodatkowe akcje przycisków** (np. RTH / pauza): do ustalenia po podłączeniu pada (pkt 9 planu działania); RTH i pauza – po P11. Teraz: przełącznik 1 / 2 / 3, pozycja F (T / A), następna kamera.
- **Pad:** bez mapowania nie steruje (stan docelowy – kreator w interfejsie jest od P4 etapu 2); **kreator nie sprawdzony na sprzęcie** (brak pada u właściciela – kroki P4-7…P4-12 odłożone do pkt 9 planu działania).
- Brak RTH, pauzy, CSC, baterii, wiatru, czujników, komunikatów 4T.
- Teren: scena testowa 1×1 km bez georeferencji; dane obszaru 1 Przybysławice przygotowane (P5 etap 1, poza gitem); od P5 etapu 3A – **podgląd** obszaru 1 (`?obszar=przybyslawice`, lot zablokowany do etapu 4; kolizje z terenem i obiektami – etap 4). Obraz przeszkód: słupy 2 m z pionowymi ścianami (próg 2 m – ILUSTRACYJNY; drzewa jako pełne bryły bez pni i prześwitów, cienkie obiekty – linie, maszty – mogą nie występować; stan danych 2023).
- Dane obszaru 1 (P5 etap 1, 24.11.2026): siatka obrazu 5 m tylko do obrazu (uśrednianie spłaszcza wierzchołki; siatka z punktów środkowych o 2,5 m węższa z każdej strony – etap 2/3); styk NMPT – pierwszeństwo arkuszy 1 m (697 pikseli, różnica ok. 0,7–1,1 m); NMPT b-1-3 `-r max` – przeszkody poszerzone do ok. 0,25 m (strona bezpieczna); styk NMT w miejscu B – zmiana faktury na cieniowaniu przy skoku w granicach szumu (0,06–0,10 m); ortofotomapa – ciemny blok lasu na północ od prostej granicy zdjęć w arkuszu źródłowym b-1-2 – linia przy northing ok. 255744,5, easting ok. 565925–566125 (szer., dł.: 50.1652512, 19.9233305 – 50.1652289, 19.9261313; odczyt z podglądu źródła 0,5 m/px, ok. ±1 m); w kwadracie obszar ok. 135 × 120 m (narożniki: 50.1652287, 19.9233301; 50.1652136, 19.9252276; 50.1662975, 19.9252485; 50.1663126, 19.9233509; środek 50.1657631, 19.9242893) – cecha arkusza źródłowego.
- Stałe czasowe, prędkość obrotu i progi startu/lądowania – **ilustracyjne**.
- Ustawienia (źródło, kategoria, profil, pozycja F, kamera, parametry) są zapamiętywane w przeglądarce (`localStorage`) – po ponownym otwarciu strona wraca do ostatnich ustawień. Wyjątek: pozycja przełącznika trybu (F/N/S, A/N/S) nie jest zapamiętywana – każda nowa sesja startuje w N.

## Nowe do sprawdzenia po krokach P

| Krok P | Co nowego sprawdzić ręcznie |
|---|---|
| P1 | nic w przeglądarce – tylko `npm test` (rdzeń niepodłączony do interfejsu) |
| P2 | makieta interfejsu `/makieta-p2.html` – sekcja „Makieta P2” (kroki 1–10, w tym nakładka szkoleniowa w obu wariantach, etykiety telemetrii i kompas); symulator (`/`) bez zmian – **sprawdzone 22.11.2026 (Wojtek): OK, kroki 1–10** |
| P3 | symulator (`/`) – sekcja „Kroki testu – symulator (po P3)” (kroki 1–15: kategoria i filtr profili, blokada list w locie, tryby F / N / S i A / N / S, pozycja F i klawisz T, gimbal, dziennik w konsoli, kontrola determinizmu z `test/replay-file.test.js`) – **sprawdzone 23.11.2026 (Wojtek): kroki 1–15 OK; krok 14 po poprawce dmath – OK** (rewizja `0602bc3`, 114/114 próbek, skrót końcowy `277a2472`) |
| P4 (etapy 1–2) | sekcja „Pad i kreator mapowania” – kroki P4-1…P4-6 – **sprawdzone 24.11.2026 (Wojtek, klawiatura + RC-N1): OK** (klawiatura – regresja, pad bez urządzenia, strona testu wejścia, RC-N1 – regresja, brak nazw producenta, determinizm); kroki z padem P4-7…P4-12 – **odłożone, brak pada, do pkt 9 planu działania (testy na sprzęcie)**; zoom i determinizm z zoomem – etapy 3–4 |
| P4 (etap 3) | sekcja „Powiększenie (zoom)” – kroki Z-1…Z-5 (klawisze Z / X i przyciski ekranowe, granice 1× / 112× i obiektywy, „Mini4” 1×, reset → 1×, RC-N1) – **sprawdzone 24.11.2026 (Wojtek): Z-1…Z-5 OK**; **Z-6** (determinizm z zoomem i gimbalem, nowy dziennik wzorcowy z Chrome) – **sprawdzone 24.11.2026 (Wojtek, Chrome): OK** – lot „4T”, rewizja `fd3e0c7`, ziarno 3959639262, 94 z 94 próbek zgodnych, skrót końcowy `13eba456`, gimbal 70°, powiększenie 20,275515172593096× (po odtworzeniu w Node identycznie); dziennik zapisany jako wzorzec `test/fixtures/dziennik-chrome.json`; blokada pada w stanie „gotowe do zapisu” – odłożone (brak pada, pkt 9 planu działania) |
| P4 (etap 4) | nic nowego w przeglądarce – dokumentacja i rozpoznanie RC Plus 2 (bez kodu); znane ograniczenia po P4 – sekcja „Znane ograniczenia” |
| **P4 – wynik testu ręcznego** | **24.11.2026 (Wojtek): P4-1…P4-6 OK (klawiatura + RC-N1), Z-1…Z-5 OK, Z-6 OK** (dane wyżej). Kroki z padem (P4-7…P4-12, blokada w stanie „gotowe do zapisu”) – **odłożone, brak pada, do pkt 9 planu działania (testy na sprzęcie)**. **P4 zaakceptowane 24.11.2026.** |
| P5 (etap 1) | sekcja „Dane obszaru 1 – P5 etap 1” – P5-1 (odtworzenie przygotowania, sumy SHA-256), P5-2 (NMT w punkcie odniesienia wobec punktu kontrolnego, podglądy) – **sprawdzone automatycznie 24.11.2026 (Claude Code); Wojtek, 24.11.2026: P5-1 OK, P5-2 OK, porównanie wzrokowe zgodne – etap 1 zamknięty** |
| P5 (etap 3B) | sekcja „Wybór obszaru – P5 etap 3B” – kroki P5-4 (wybór obszaru, blokada w locie, „w przygotowaniu”, kamera obserwatora, pierwszeństwo adresu i zapisu, `areaId` w dzienniku), P5-5 (napis źródła na obu obszarach, położenie przy 1280 / 1920 / 2560 px), P5-6 (brak plików danych – komunikat i powrót do obszaru testowego) oraz `__sim.terrain` w konsoli (do P5-7 w etapie 4) – **sprawdzone 27.11.2026 (Wojtek): P5-4…P5-6 OK** (brak plików – wariant „Zły rozmiar pliku…”, HTML 4872 B z kodem 200; poprawka komunikatu – etap 5; `?obszar=` nie zapisuje się i znika z adresu; po braku danych lista i zapis – obszar testowy) |
| P5 (etap 4A) | sekcja „Kolizje – P5 etap 4A” – model kolizji bez interfejsu; w obszarze testowym przeszkody zatrzymują drona (K-1, K-2 – opcjonalne); kroki P5-7…P5-11 i Z-6 – po etapie 4B |
| P5 (etap 3A) | **P5-3 zaliczony po poprawce (Wojtek, 26.11.2026: 60 FPS, kamery, orientacja, lądowisko – OK).** Sekcja „Podgląd obszaru 1 – P5 etap 3A” – krok P5-3 (`?obszar=przybyslawice`: teren z NMT i słupy przeszkód, ortofotomapa, kierunki świata, lądowisko H, kamera obserwatora, odstęp kamery od powierzchni, blokada startu; drążki na ziemi nieaktywne – stan oczekiwany); lot w obszarze 1 – po etapie 4 |
