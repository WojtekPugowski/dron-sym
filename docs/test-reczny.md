# Test ręczny – bieżąca wersja

**Cel pliku:** instrukcja ręcznego sprawdzenia symulatora w przeglądarce. Aktualizowana po każdym kroku P (zasada w `CLAUDE.md`).

**Stan na 02.01.2027: strona „Sprawdź stanowisko” w kodzie (sekcja „Sprawdź stanowisko – etap 1a”, ST-1…ST-15). Test Wojtka (Chrome na Macu, prawdziwy RC-N1, jedna sztuka): ST-6 zaliczony, ST-5, ST-9, ST-11, ST-13 i ST-15 częściowo; pozostałe niesprawdzone ręcznie.** Poprzednio – **Stan na 01.01.2027: tryby zajęć i wyniki lotów na serwerze w kodzie (sekcja „Tryby zajęć i wyniki lotów”, W-1…W-12). Test Wojtka (Chrome, RC-N1): oba tryby OK – W-4 zaliczony, W-6, W-11 i W-12 częściowo; pozostałe niesprawdzone ręcznie.** Poprzednio – **Stan na 01.01.2027: zajęcia i blokada wskazówek w kodzie (sekcja „Zajęcia i blokada wskazówek”, Z-K1…Z-K10). Test Wojtka (Chrome, RC-N1): Z-K2, Z-K3, Z-K4 i Z-K6 zaliczone; Z-K1, Z-K5 i Z-K7…Z-K10 niesprawdzone ręcznie.** Poprzednio – **Stan na 01.01.2027: telemetria OK (Wojtek, lot próbny z RC-N1, skala 0,7); na tarczy kompasu zostały same litery (T-7). Komunikat o złym porcie (T-6) i T-7 niesprawdzone ręcznie.** Poprzednio – **Stan na 01.01.2027: mniejsza telemetria i komunikat o złym porcie nad obrazem (T-1…T-6). Z testu Wojtka także S-10, S-12 i S-17 OK.** Poprzednio – **Stan na 01.01.2027: pilot USB domyślny, „Zmień port”, konto na panelu dolnym (sekcja „Serwer i logowanie kursantów” niżej; S-9…S-17 do sprawdzenia). Z testu Wojtka: logowanie instruktora i kursanta OK, S-8 OK.** Poprzednio – **Stan na 01.01.2027: serwer i logowanie kursantów w kodzie (S-1…S-8).** Poprzednio – **Stan na 01.01.2027: P17 etap 6 i etap 4 zamknięte (Wojtek, Chrome: N-1…N-4, N-6 i P17-5 krok 4 OK; N-5, N-7, N-8 i nowy N-9 niesprawdzone ręcznie).** Poprzednio – **31.12.2026: P17 etap 6 – „Wskazówki” w kodzie.** Poprzednio – **31.12.2026: P12 część 4b – samoczynne łączenie pilota USB i komunikat o złym porcie (podsekcja „Poprawka łączenia pilota USB”; L-1, L-2, L-5 OK, L-3, L-4, L-6 niesprawdzone).** Poprzednio – **31.12.2026: P12 część 4 – panel dolny w trzech grupach, zawis po rozłączeniu kontrolera, gimbal bez wyboru trybu (sekcja „P12 część 4” niżej; sprawdzone w Chrome, wynik przy sekcji).** Poprzednio – **31.12.2026: P12 część 2 – kolory placu, drzewa w tle i poprawki ekranu lotu (sekcja „P12 część 2” niżej; do sprawdzenia w Chrome); model bez zmian (rewizja `6b8c16b`).** Poprzednio – **31.12.2026: P12 część 1 – nowy ekran lotu i chowany panel (sekcja „P12 część 1” niżej; do sprawdzenia w Chrome); model bez zmian (rewizja `6b8c16b`, dziennik format 4).** Poprzednio – **08.12.2026: P17 etap 4 – nowa reguła wylotu z zawisu (wersja miar 3, decyzja Wojtka z 08.12.2026, wariant A; sekcja „P17 etap 4” niżej); model bez zmian (rewizja `6b8c16b`).** Poprzednio – **05.12.2026: P17 etap 4 zrobiony w kodzie – tor zadany, miary oceny, wynik w zakładce „Ćwiczenie”, ocena instruktora; poprawka zatrzymań w narożnikach (wersja miar 2); czeka na test P17-5 (sekcja „P17 etap 4” niżej); model bez zmian (rewizja `6b8c16b`).** Poprzednio – P17 etap 3 zamknięty – P17-4 OK (Wojtek, Chrome, 05.12.2026; sekcja „P17 etap 3” niżej); model bez zmian (rewizja `6b8c16b`). Następny był etap 4. Poprzednio – P17 etap 3 zrealizowany, przed testem P17-4. Poprzednio – P17 etap 2 zamknięty – P17-1, P17-2, P17-3 i Z-7 OK (Wojtek, Chrome, 05.12.2026; sekcja „P17 etap 2” niżej); model bez zmian (rewizja `6b8c16b`). Następny: etap 3.** Poprzednio – 05.12.2026: P17 etap 1 zamknięty – dziennik format 4, rewizja modelu `6b8c16b`; Z-6 w formacie 4 – OK (Wojtek, Chrome, 05.12.2026; sekcja „P17 etap 1 – dziennik format 4” niżej).** Poprzednio – 05.12.2026: P5 zamknięte – test ręczny P5-12 i P5-13 OK (Wojtek), etap 5 zaakceptowany ([plan-szkolenie.md](plan-szkolenie.md)). W etapie 5: komunikat przy braku plików danych poprawiony, warstwa `nmt-5m.f32` usunięta; model bez zmian (rewizja `2d33b0d`, format 3). Poprzednio – **28.11.2026: scenariusze lotu P5-7…P5-10 z konsoli (`__sim.scenariusz`, podsekcja „Scenariusze lotu” w sekcji „Lot w obszarze 1 – P5 etap 4B”) – podstawowy sposób wykonania tych kroków; model bez zmian (rewizja `2d33b0d`).** Poprzednio – 27.11.2026 (P5 etap 4B: obszar 1 odblokowany, komunikat o rozbiciu, dziennik format 3 – sekcja „Lot w obszarze 1 – P5 etap 4B” niżej, kroki P5-7…P5-11 i nowy wzorzec Z-6).** Wcześniej tego dnia – P5 etap 4A (model kolizji – sekcja „Kolizje – P5 etap 4A”; P5-4…P5-6 zaliczone 27.11.2026). Poprzednio – 26.11.2026 (P5 etap 3B: lista „Obszar”, napis źródła, obszar 1 „w przygotowaniu” – sekcja „Wybór obszaru – P5 etap 3B” niżej; P5-3 zaliczony po poprawce). Wersja 1.0.0 + rdzeń P1 + makieta P2 (osobna strona, sekcja „Makieta P2” niżej) + **P3** (pętla rdzenia w symulatorze, kategoria i filtr profili, tryby F / N / S, pozycja F, zapis lotu) + **P4 – zamknięte 24.11.2026** (etapy 1–4; mapowanie i kreator pada, przyciski pada jako akcje – sekcja „Pad i kreator mapowania”; powiększenie (zoom) – sekcja „Powiększenie (zoom)” niżej; rozpoznanie RC Plus 2 i dokumentacja – etap 4; nowy dziennik wzorcowy z Chrome – krok Z-6 – nagrany). Kroki P3 (1–15) sterujesz **klawiaturą**; pad wymaga mapowania z kreatora (brak pada u właściciela – kroki z padem odłożone). Przypisania klawiszy odczytane z kodu (plik).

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

1. „Ustawienia” → **Wejście → „Klawiatura”**. Bez zapisanego wyboru źródłem jest „Pilot USB (Web Serial)” (od 01.01.2027; klawiatura – tylko w przeglądarce bez Web Serial), więc w nowym profilu przeglądarki wybierz klawiaturę z listy.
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
| W (przytrzymany, na ziemi) | start: gaz > 0,5 podnosi drona (klawiatura – bez kombinacji drążków; pad i pilot USB – od P12 części 3 najpierw rozruch) | w dronie: kombinacja drążków (CSC), potem gaz w górę | `src/sim/flightModel.js` |
| S (przytrzymany, przy ziemi) | lądowanie: poniżej 0,3 m i gaz < −0,5 → dron siada i staje | gaz w dół do zatrzymania silników | `src/sim/flightModel.js` |
| 1 / 2 / 3 | pozycja przełącznika: **F / N / S** („4T”) albo **A / N / S** („Mini4”) – także w locie | przełącznik trybów F / N / S | `src/sim/app.js` |
| T | pozycja F: **T ↔ A** („4T”; domyślnie A) – tylko przy przełączniku w F (na ziemi i w locie), od następnego kroku; w N / S i w „Mini4” klawisz nic nie robi | ustawienie pozycji F w aplikacji | `src/sim/app.js` |
| M | zamknij / otwórz panel (dolny i boczny); w polach tekstowych i listach nie działa | – (funkcja symulatora) | `src/sim/app.js` |
| C | następna kamera: pościgowa → z drona (gimbal) → pilot | – (funkcja symulatora) | `src/sim/app.js`, `src/sim/cameras.js` |

Przyciski na ekranie (bez klawisza): „+ przybliż” / „− oddal” (powiększenie, przytrzymanie; odpowiedniki Z / X), kategoria lotu, profil, pole „z akcesoriami (wznoszenie/opadanie 6 m/s)” (tylko „4T”; niezależne od „4T + zestaw C5”), przyciski pozycji F (T / A), parametry ilustracyjne, **„Reset”** (reset na punkt startu; klawisz R zajęty przez gimbal). W krokach starszych sekcji „Reset na punkt startu” = „Reset” (nazwa od P12 części 4).

**Klawisze, które istnieją w kodzie, ale nic nie robią:**
- W/S/A/D, strzałki, R/F – gdy wybrane źródło to „Pilot USB” albo „Pad”: klawiatura nadal przechwytuje te klawisze, ale symulator czyta tylko wybrane źródło.

**Brak w tej wersji** (nie ma klawisza ani przycisku): RTH, pauza lotu, kombinacja drążków (CSC) z klawiatury (pad i pilot USB – od P12 części 3), reset z klawiatury.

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
| Z-6 | **Kontrola determinizmu z zoomem i gimbalem (zastępuje krok 14 – aktualna procedura; nowy wzorzec po każdej zmianie fizyki).** **Od P17 etapu 1: dziennik formatu 4 – aktualne polecenia w sekcji „P17 etap 1 – dziennik format 4”.** **Od P5 etapu 4B: dziennik formatu 3, lot w „Obszarze testowym”** (lista „Obszar”; wzorzec odtwarza się bez danych GUGiK) – szczegóły w sekcji „Lot w obszarze 1 – P5 etap 4B”, krok Z-6. Po restarcie `npm run dev`: profil „4T”, kamera gimbala; lot jak w kroku 14 (F, T/A, **1/2/3**, ruch gimbala **R/F**) **z ruchem zoomu** (**Z**, **X**, przyciski ekranowe; przekrocz progi 2,9× i 7×). Przed resetem w konsoli: `__sim.session.zoom.factor` i `__sim.gimbal.pitch` (zapisz). Potem „Reset na punkt startu”, `copy(__sim.logJson(0))` i w terminalu (niżej). | Test: `Tests 1 passed`, „Porównane próbki: N z N”, bez rozbieżności; wypisuje kąt gimbala i **powiększenie po odtworzeniu** – takie same jak wartości z konsoli sprzed resetu. Rewizja modelu w dzienniku = rewizja z ostatniego commita zmieniającego pliki symulacji (od 4B – commit etapu 4B), bez `-dirty`. Ten dziennik zapisz jako nowy wzorzec: `pbpaste > test/fixtures/dziennik-chrome.json` – potem `npm test`: `chrome-log` **nie pominięty** (porównuje też gimbal i powiększenie w zakresie profilu). |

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
| P5-1 | **Odtworzenie przygotowania danych.** Arkusze w `~/dev/sym_temp/gugik-dane/arkusze/` (pobrane 24.11.2026). Uruchom narzędzie (polecenie niżej) i porównaj sumy. | Narzędzie kończy się „# gotowe”, bez „BŁĄD”: 12 arkuszy „OK”, kontrola PROJ (punkt odniesienia, zbieżność 0,69681428°, kwadrat), mozaiki – 100% pikseli z danymi. Sumy SHA-256 trzech plików w `public/obszary/przybyslawice/` (od etapu 5; 24.11.2026 były cztery) **identyczne** z polami `sha256` warstw w `src/areas/przybyslawice.json`. **Sprawdzone automatycznie 24.11.2026 (Claude Code): dwa kolejne uruchomienia – sumy identyczne.** **Wojtek, 24.11.2026: OK** – 12 arkuszy zgodnych, sumy 4 plików wynikowych identyczne przy ponownym uruchomieniu, statystyki bez zmian. |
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
| P5-6 | **Brak plików danych.** Symulacja bez usuwania danych: zatrzymaj `npm run dev`, zmień nazwę katalogu danych, uruchom ponownie, wybierz obszar 1, potem przywróć nazwę (polecenia niżej). Sprawdź też zapis: ustaw obszar 1 przy istniejących danych, zmień nazwę katalogu i odśwież stronę. | Po wyborze obszaru 1: czerwony komunikat po polsku, np. „Nie wczytano obszaru „Przybysławice (obszar 1)”: … Dane przygotowuje narzędzie tools/prepare-area.mjs (docs/test-reczny.md, krok P5-1). Użyto obszaru testowego.”, **lista wraca na „Obszar testowy”**, scena 1×1 km, napis źródła obszaru testowego, lot możliwy. Po odświeżeniu – obszar testowy bez komunikatu (zapis wrócił do obszaru testowego). Po przywróceniu nazwy katalogu obszar 1 ładuje się normalnie. **Od etapu 5 (05.12.2026):** strona HTML z kodem 200 zamiast pliku (serwer deweloperski) daje komunikat „Brak pliku danych obszaru…” – aktualne kroki: P5-12, P5-13. |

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

**Stan na 27.11.2026.** Model lotu ma kolizje (decyzje z 27.11.2026 – [wiedza/decyzje.md](wiedza/decyzje.md), „27.11.2026 – P5 etap 4”): dron = kula (promień z wymiarów producenta: „Mini4” 0,2387 m, „4T” 0,3843 m), zderzenie z obiektem = rozbicie przy każdej prędkości, uderzenie w teren szybciej niż próg (największe opadanie profilu + 1 m/s: „Mini4” 6 m/s, „4T” 9 m/s – ILUSTRACYJNE) = rozbicie, wolniej – przyziemienie jak dotąd. **Działa już w obszarze testowym** – przeszkody sceny 1×1 km (słupy, budynek z dachem, maszt, drzewa) mają kolizje. Obszar 1 – od etapu 4B odblokowany (sekcja niżej). Nowych kroków testu w 4A nie ma; jeśli lecisz w obszarze testowym:

| Krok | Co zrobić | Oczekiwany wynik |
|---|---|---|
| K-1 (opcjonalny) | Obszar testowy, „4T”, przełącznik S (klawisz 3): wystartuj, leć w pień drzewa, słup lub ścianę budynku. Potem **Reset**. | Dron **zatrzymuje się w miejscu zderzenia i nie reaguje** na drążki (model zamrożony); od 4B – komunikat „Rozbicie – zderzenie z przeszkodą. Lot zakończony – naciśnij Reset.” (P5-9). W konsoli `JSON.parse(__sim.logJson(0)).events.slice(-2)` → `lot.rozbicie` (`przyczyna: "obiekt"`) i `sesja.koniec` w tym samym kroku. Po resecie – nowa sesja na punkcie startu. |
| K-2 (opcjonalny) | Wznieś się na 20–30 m i opadaj z gazem w dół do końca (W/S – S przytrzymany). | Przyziemienie jak dotąd (bez rozbicia – próg powyżej największej prędkości opadania). |

## Lot w obszarze 1 – P5 etap 4B (kolizje, komunikat o rozbiciu, dziennik format 3)

**Stan na 27.11.2026.** Obszar 1 Przybysławice jest **odblokowany**: na liście „Obszar” pozycja „Przybysławice (obszar 1)” (bez „w przygotowaniu”), dron startuje i leci z kolizjami z terenem i obiektami (NMPT − NMT > 2 m – prostopadłościany 1 × 1 m). Po rozbiciu dron stoi zamrożony, a **pod kursem i kompasem** (miejsce komunikatów obszaru, 112 px od góry) pojawia się komunikat (tłumaczenie robocze – [wiedza/komunikaty.md](wiedza/komunikaty.md)):
- obiekt: **„Rozbicie – zderzenie z przeszkodą. Lot zakończony – naciśnij Reset.”**
- teren: **„Rozbicie – uderzenie w teren (X,X m/s). Lot zakończony – naciśnij Reset.”** – X,X = składowa prędkości wzdłuż normalnej powierzchni (przecinek dziesiętny).

Wyjście tylko przyciskiem **„Reset na punkt startu”** albo zmianą profilu, kategorii lub obszaru (też nowa sesja); komunikat znika. Progi (ILUSTRACYJNE do P9): uderzenie w teren = rozbicie, gdy składowa wzdłuż normalnej > **6 m/s** („Mini4”) / **9 m/s** („4T”); zderzenie z obiektem – przy każdej prędkości. Dziennik w **formacie 3**: w nagłówku sumy SHA-256 siatek obszaru (`meta.areaSha256`), parametry kolizji (`meta.collision`), rodzaj kontrolera (`meta.controller`: `klawiatura` / `pad` / `pilot-usb`), w końcu – przyczyna (`end.przyczyna`: `reset` / `rozbicie` / `zmiana-ustawien` / `zamkniecie-karty`). Dzienniki formatu 1 i 2 są odrzucane przy odtwarzaniu z komunikatem.

**Po zmianie plików symulacji zrestartuj `npm run dev`** (rewizja modelu w dzienniku – z chwili startu serwera). Układ współrzędnych w konsoli (`__sim.model.pos`, `__sim.terrain`): układ symulacji – początek w punkcie startu, x – wschód, z – południe, y = 0 na gruncie w punkcie startu. Punkt startu obszaru 1 = punkt odniesienia, więc **układ obszaru = układ symulacji** (`__sim.terrain.start` → `{ x: 0, z: 0, … }`). Na starcie dron patrzy na północ: **↑** – północ, **↓** – południe, **→** – wschód, **←** – zachód.

Wartości kontrolne policzone w Node na danych obszaru 1 (27.11.2026, `createTerrainConsole` i model lotu): `__sim.terrain.heightAt(863, -288)` ≈ **−24,0** – to **uskok ok. 22 m** (teren ok. −37 m przy z −290, ok. −14 m przy z −280; wznosi się na południe), **porośnięty drzewami do ok. 33 m nad terenem** (z −290…−310) – tylko do pomiaru odległości, nie do zderzeń; `__sim.terrain.nearestTerrainDistance(863, -4, -288)` → `distance` ≈ **11,3**, `agl` **20** (odległość od terenu mniejsza niż AGL). **Stok bez drzew do zderzeń:** od (534, −228) na południe – teren wznosi się ok. 3,3 m na 6 m przy z ≈ −201 (ok. 29°); w Node lot w S na wysokości 1,5 m nad terenem kończy się rozbiciem **„teren”** przy z ≈ −202: „4T” 10,3 m/s, „Mini4” 6,9 m/s (`test/area1-flight.test.js`). Obiekt najbliżej startu: komórka **x 4,6…5,6 m, z 3,0…4,0 m** (na wschód i południe od startu), **4,1 m** nad terenem (NMPT − NMT); drzewo ok. **6,1 m** w komórce x 8,6…9,6 m, z 0,0…1,0 m (na wschód od startu).

### Scenariusze lotu – podstawowy sposób dla P5-7…P5-10 (28.11.2026)

Dolot klawiaturą do zadanych punktów jest trudny, więc **kroki P5-7…P5-10 wykonuje scenariusz** (prosty autopilot w `src/scenarios/` – poza plikami symulacji, rewizja modelu bez zmian: `2d33b0d`). Ten sam scenariusz działa w Node jako test (`test/scenarios-p5.test.js`, ziarno 1) i w Chrome z konsoli – Ty tylko **oglądasz i oceniasz wzrokowo**. Scenariusz zaczyna nową sesję (jak Reset – dron na lądowisku, przełącznik w N), sam przełącza przełącznik (te same polecenia co klawisze **1 / 2 / 3**) i leci w czasie rzeczywistym. W trakcie: drążki z klawiatury, pilota USB i pada oraz przełącznik i T są **pomijane**; gimbal (**R/F**), zoom (**Z/X**) i kamery (**C**, mysz) działają. W lewym górnym rogu napis **„Scenariusz: P5-10a”** (tłumaczenie robocze). Przerwanie: `__sim.scenariusz.przerwij()` albo **„Reset na punkt startu”**. Wynik: `console.table` i linia „Scenariusz P5-10a: zakończony – …” (Promise zwraca te same pola).

**Kolejność:** (1) `npm run dev`, Chrome: **<http://localhost:5173/?seed=1>** (ziarno 1 – jak w Node; inne ziarno → ostrzeżenie w konsoli, skrót nieporównywalny); (2) lista „Obszar” → „Przybysławice (obszar 1)”, lista „Profil” → profil z tabeli niżej (scenariusz sprawdza obszar i profil i w razie różnicy pisze w konsoli, co wybrać); źródło wejścia – klawiatura; parametry domyślne, akcesoria wyłączone; (3) konsola (F12), polecenie z tabeli; (4) obejrzyj, co w kolumnie „Co obejrzeć”; (5) zapisz wynik z `console.table`, a **skrót końcowy porównaj** z wypisanym przez `npm test` (kolumna „Node, ziarno 1”). Skrót jest równy tylko wtedy, gdy **nie ruszasz gimbala ani zoomu** (ich osie są w ramce wejścia i w skrócie stanu; kamery i mysz – bez wpływu). Po scenariuszu bez rozbicia dron wisi albo stoi – sterujesz dalej sam.

| Scenariusz | Profil | Polecenie w konsoli | Co obejrzeć | Node, ziarno 1 (28.11.2026): wynik, skrót końcowy |
|---|---|---|---|---|
| P5-7a | „4T” | `await __sim.scenariusz.uruchom('P5-7a')` (ok. 10 s) | S, wznoszenie na 18 m, opadanie pełne do przyziemienia: lądowisko płaskie, bez rozbicia i bez komunikatu, dron na H | przyziemienie, `pozycja` (0, 0, 0), `predkoscOpadania` 7,813 m/s (z 18 m nie dochodzi do pełnych 8 m/s); `e0c1ecbd` |
| P5-7b | „4T” | `await __sim.scenariusz.uruchom('P5-7b')` (ok. 73 s) | wznoszenie na 40 m (wysokość przelotu – zapas ok. 20 m nad najwyższym wierzchołkiem trasy 20,5 m), dolot do (863, −288), zejście do ALT 30 m, zawis 3 s nad uskokiem i doliną | `alt` 30,008, `agl` 54,005, `odleglosc` 44,746; punkt kontrolny (863, −4, −288): `kontrolnyAgl` 19,997, `kontrolnyOdleglosc` 11,313; `16e49af1` |
| P5-8 | „4T” | `await __sim.scenariusz.uruchom('P5-8')` (ok. 65 s) | dolot do (534, −201), zejście na 3 m nad stok, przełącznik N, powolne opadanie (2 m/s) bez ruchu poziomego do kontaktu, przyziemienie, 3 s pełnego S (**brak ześlizgu** – dron stoi), start W, zawis | `pozycjaPrzyziemienia` = `pozycjaPo3s` (534,001, −16,927, −201,005), `bezZeslizgu` true, `wystartowal` true, bez rozbicia; `20bb6c07` **Wynik (Wojtek, Chrome, 28.11.2026): OK** – skrót `20bb6c07` jak w Node; brak ześlizgu na stoku. |
| P5-9 | „4T” | `await __sim.scenariusz.uruchom('P5-9')` (ok. 13 s) | W do 2 m, na południe do z = 3,5, na wschód w słup (4,6 m E / 3,0 m S); **komunikat „Rozbicie – zderzenie z przeszkodą…”** pod kursem i kompasem (nie zasłania kursu, kompasu, ostrzeżenia o wysokości ani napisu scenariusza); 2 s wychyleń drążków po rozbiciu – **dron zamrożony** | `rozbicie` „obiekt”, `miejsce` (4,276, 2, 3,489), `odlegloscOdSciany` 0,344 m, `zamrozony` true; `210795f5` **Wynik (Wojtek, Chrome, 28.11.2026): OK** – skrót `210795f5` jak w Node; położenie komunikatu o rozbiciu i zamrożenie po rozbiciu OK. |
| P5-10a | „4T” | `await __sim.scenariusz.uruchom('P5-10a')` (ok. 67 s) | dolot do (534,1, −227,5), obrót na kurs 180°, przyziemienie, W do 1,5 m AGL, pełna prędkość na południe – **komunikat „Rozbicie – uderzenie w teren (10,3 m/s)…”** | `przyczyna` „teren”, `predkoscNormalna` 10,336 (próg 9), `miejsce` z −201,643; `b878e6d5` |
| P5-10b | „4T” | `await __sim.scenariusz.uruchom('P5-10b')` (ok. 60 s) | dolot do (534, −206), zejście na 3 m nad stok, N, wolne opadanie (2 m/s) z lekkim ruchem na południe (0,5 m/s – w stronę stoku) do kontaktu, przyziemienie bez rozbicia | `kontaktPredkosc` (0, −1,885, 0,47), przyziemienie, bez rozbicia; `acc6b011` |
| P5-10c | „Mini4” | `await __sim.scenariusz.uruchom('P5-10c')` (ok. 13 s) | S, wznoszenie na 20 m nad lądowiskiem (płaskie, bez obiektów pod dronem), opadanie pełne – przyziemienie bez rozbicia | `predkoscOpadania` 4,987 m/s (próg 6), przyziemienie; `af0676b0` |

Lista scenariuszy z opisem i wymaganiami: `__sim.scenariusz.lista()`; trwający scenariusz i faza: `__sim.scenariusz.trwa`. Dziennik scenariusza to zwykły dziennik formatu 3 (wejście jak z klawiatury – `meta.controller` = rodzaj źródła wejścia wybranego w panelu, zwykle `klawiatura`; osobnej wartości „scenariusz” w formacie 3 nie ma – znane ograniczenia).

| Krok | Co zrobić | Oczekiwany wynik |
|---|---|---|
| P5-7 | **Lot w obszarze 1: start, lądowanie na lądowisku, odległość od terenu w konsoli.** `npm run dev`, lista „Obszar” → „Przybysławice (obszar 1)”. W konsoli (F12) – wpis „Obszar „Przybysławice (obszar 1)”: sumy SHA-256 siatek … zgodne z opisem – N ms” (**zapisz N** – czas liczenia SHA-256 w Chrome). **Podstawowo – scenariusze `P5-7a` (1) i `P5-7b` (2)–(3)** (podsekcja „Scenariusze lotu” wyżej). Alternatywa: lot ręczny klawiaturą w S – **W** na 15–20 m, **S** przytrzymany do przyziemienia, potem na ALT 30 m do (863, −288) (**→**, **↑**, `__sim.model.pos`) i w zawisie `__sim.terrain.aglAt()`, `__sim.terrain.nearestTerrainDistance()`, `__sim.terrain.nearestTerrainDistance(863, -4, -288)`. | (1) Lądowisko płaskie – przyziemienie **bez rozbicia** i bez komunikatu (prędkość opadania 8 m/s < próg 9 m/s); dron stoi na lądowisku H, `__sim.model.pos.y` = 0. (2) Przy uskoku `distance` wyraźnie mniejsze od `agl` (dla punktu kontrolnego ≈ 11,3 wobec 20; na ALT 30 m: `distance` ≈ 44,7 wobec `agl` ≈ 54,0 – Node, 27.11.2026); na płaskim terenie `distance` ≈ `agl`. (3) AGL > ALT nad doliną (teren niżej niż start). **Zapisz:** N ms (SHA-256), wynik `console.table` obu scenariuszy, skróty końcowe (zgodne z Node?). **Wynik (Wojtek, Chrome, 28.11.2026): OK** – skróty końcowe P5-7a `e0c1ecbd`, P5-7b `16e49af1` identyczne jak w Node; czas SHA-256 obu siatek w Chrome 35 ms; ocena wzrokowa OK (lądowisko płaskie). |
| P5-8 | **Przyziemienie na stoku (wolne).** **Podstawowo – scenariusz `P5-8`** (wyżej): stok bez drzew przy (534, −201), opadanie w N bez ruchu poziomego, potem 3 s pełnego S i start W. Alternatywa: ręcznie nad (534, −201) opadaj powoli (w N – **2**) do kontaktu, potem **S** przytrzymany i **W**. | Dron siada na stoku (bez rozbicia, bez komunikatu), **nie ześlizguje się** (decyzja z 27.11.2026: bez ześlizgu, kąt stoku bez limitu); po **W** – ponowny start ze stoku. **Zapisz:** wynik `console.table` (pozycja po przyziemieniu i po 3 s), skrót końcowy. |
| P5-9 | **Zderzenie z przeszkodą.** **Podstawowo – scenariusz `P5-9`** (wyżej): W do 2 m, na południe do z = 3,5, na wschód w słup 4,6 m E / 3,0 m S (komórka 4,6…5,6 m E, 3,0…4,0 m S, 4,1 m nad terenem), po rozbiciu 2 s wychyleń drążków. W trakcie i po scenariuszu sprawdź też ręcznie drążki (W/S/A/D, strzałki – nic nie zmieniają), gimbal, zoom i kamery; potem `__sim.model.crash`, **„Reset na punkt startu”**, `JSON.parse(__sim.logJson(0)).events.slice(-2)` i `JSON.parse(__sim.logJson(0)).end`. Alternatywa: ręcznie z lądowiska **W** do 2 m, **↓** do `pos.z` ≈ 3,5, **→** w słup (wariant: prosto **→** – drzewo ok. 8,6 m E). | Dron zatrzymuje się na ścianie obiektu (środek kuli ok. 0,38 m od ściany – promień „4T”; w scenariuszu 0,344 m – kula wchodzi w ścianę o część kroku przed wykryciem), **komunikat „Rozbicie – zderzenie z przeszkodą. Lot zakończony – naciśnij Reset.”** pod kursem i kompasem, nie zasłania kursu, kompasu ani ostrzeżenia o wysokości; drążki nic nie zmieniają (model zamrożony; gimbal, zoom i kamery – działają). Lista „Obszar”, kategoria i profil – dostępne (na ziemi). `crash.przyczyna` = `"obiekt"`; w dzienniku `lot.rozbicie` i `sesja.koniec` w tym samym kroku, `end.przyczyna` = `"rozbicie"`. Po resecie – komunikat znika, dron na lądowisku. |
| P5-10 | **Uderzenie w teren – szybkie i wolne.** **Podstawowo – scenariusze `P5-10a`, `P5-10b`, `P5-10c`** (wyżej; `P5-10c` – profil „Mini4”). (a) szybkie: przyziemienie przy (534,1, −227,5), **W** do 1,5 m AGL i od razu pełna prędkość na południe (przodem na południe) – jak `test/area1-flight.test.js`; (b) wolne dotknięcie stoku w N z lekkim ruchem w stronę stoku; (c) „Mini4” z 20 m nad lądowiskiem, opadanie pełne. Alternatywa: ręcznie – (a) wyląduj przy (534, −228), **W** na 1–2 m nad terenem i od razu w S pełną prędkością na południe; (b) jak P5-8 z lekkim ruchem w stronę stoku; (c) „Mini4” z 20 m, **S** przytrzymany. | (a) **Komunikat „Rozbicie – uderzenie w teren (X,X m/s)…”** z prędkością > 9,0 („4T”); `__sim.model.crash` → `przyczyna: "teren"`, `predkosc.normalna` = X,X z komunikatu (zaokrąglone do 0,1). W Node: „4T” 10,3 m/s (scenariusz `P5-10a`: 10,336), „Mini4” 6,9 m/s przy starcie z ziemi do 1,5 m (dron unosi się dalej do ok. 2,6 m AGL). **Z dokładnego zawisu na 1,5 m AGL** (bez prędkości wznoszenia) dron dotyka łagodnej części stoku ok. z −216 poniżej progu i wjeżdża po stoku bez rozbicia (Node, 28.11.2026 – zgłoszone do decyzji; wyższy lot – dron może przelecieć nad stokiem albo uderzyć słabiej). Jeśli dron trafi w drzewo lub budynek – komunikat o przeszkodzie (`"obiekt"`) – powtórz. (b) Przyziemienie bez rozbicia. (c) Przyziemienie bez rozbicia (5 m/s < 6 m/s). **Zapisz** X,X i miejsce. **Wynik (Wojtek, Chrome, 28.11.2026): OK** – skróty P5-10a `b878e6d5`, P5-10b `acc6b011`, P5-10c `af0676b0` jak w Node; gimbal, zoom i kamery działają. |
| P5-11 | **Odtworzenie lotu z obszaru 1 w Node.** Dziennik z **dowolnego scenariusza z rozbiciem** (`P5-9` albo `P5-10a` – sesja kończy się sama w kroku rozbicia, Reset tylko zamyka komunikat) albo ze scenariusza bez rozbicia po **Reset**. Polecenie niżej (najpierw wklej je w terminalu bez Enter, potem w konsoli Chrome `copy(__sim.logJson(0))`, potem Enter w terminalu). Kontrola odrzucenia: ten sam plik z podmienioną sumą (polecenie niżej). | Test: `Tests 1 passed`; wypisuje „Dane obszaru „Przybysławice (obszar 1)”: sumy SHA-256 zgodne z dziennikiem…”, obszar `przybyslawice`, kontroler, „Porównane próbki: N z N”, skrót końcowy i przyczynę końca (oczekiwana = otrzymana), przy rozbiciu – „Rozbicie w dzienniku…” z tymi samymi danymi po odtworzeniu; bez rozbieżności. Plik z podmienioną sumą – błąd „Dziennik odrzucony: sumy SHA-256 danych obszaru … różnią się od wczytanych plików…”. Bez plików danych (świeży klon) – test pominięty z „OSTRZEŻENIE: odtworzenie pominięte – brak plików danych obszaru… node tools/prepare-area.mjs…”. **Wynik (Wojtek, 28.11.2026): OK** – dziennik z P5-9: sumy SHA-256 zgodne (24,7 ms w Node), 1571 kroków, 14 z 14 próbek, skrót końcowy `210795f5`, rozbicie „obiekt” (4,276; 2,000; 3,489), prędkość 6,862 m/s – identyczne po odtworzeniu; dziennik z podmienioną sumą NMT – odrzucony („Dziennik odrzucony: sumy SHA-256…”). |
| Z-6 | **Nowy wzorzec w formacie 3 (obszar testowy).** Po commicie 4B: restart `npm run dev`, odśwież kartę Chrome, lista „Obszar” → **„Obszar testowy”** (wzorzec ma działać bez danych GUGiK), profil „4T”, kamera gimbala; lot jak w kroku Z-6 (sekcja „Powiększenie (zoom)”) – F, T/A, **1/2/3**, gimbal **R/F**, zoom **Z/X** (progi 2,9× i 7×), **bez zderzenia z przeszkodą**, lądowanie; zapisz `__sim.session.zoom.factor` i `__sim.gimbal.pitch`; **Reset**; polecenie z kroku Z-6 (`~/lot-p4.json` – bez zmian). | `replay-file`: `Tests 1 passed`, bez rozbieżności, obszar `test-1x1`, przyczyna końca `reset`, gimbal i powiększenie jak przed resetem; rewizja modelu = commit 4B (bez `-dirty`). Po `cp` do `test/fixtures/dziennik-chrome.json` – `npm test`: `chrome-log` **nie pominięty** (bez ostrzeżenia „format 2 – czeka na nowy wzorzec Z-6”). Plik wzorcowy zatwierdza (commit) Wojtek. **Wynik (Wojtek, Chrome, 28.11.2026): OK** – obszar testowy, „4T”, ziarno 1, kontroler klawiatura, rewizja `2d33b0d`, zapisano 2026-11-28T21:29:56.545Z, 21 183 kroki, 177 z 177 próbek, skrót końcowy `c9ad1f77`, przyczyna końca `reset`, gimbal −3,3333333333333726°, powiększenie 9,624200288656894× (Chrome = Node); zapisany jako `test/fixtures/dziennik-chrome.json`; `chrome-log` nie pominięty. **Uwaga do procedury:** dwie pierwsze próby nieudane – (1) zoom wrócił do 1× przed odczytem, (2) `copy(__sim.logJson(0))` przed Reset skopiował poprzedni dziennik. Zasada: odczyt zoom > 1× przed lądowaniem/resetem, potem Reset → polecenie w terminalu → `copy` → Enter; po wydruku sprawdzić godzinę „zapisano”. |

**Krawędź kwadratu (znane ograniczenie – do obejrzenia, nie błąd):** za krawędzią kwadratu (x lub z ok. ±1250 m) kolizje liczy płaszczyzna na wysokości płaszczyzny z obrazu (średnia wysokość krawędzi). Uskok między terenem przy krawędzi a płaszczyzną **nie jest ścianą**: lecąc nisko przez krawędź, dron nie rozbija się o uskok – gdy płaszczyzna jest wyżej, zostaje na nią „podniesiony” (kontakt jak z ziemią), gdy niżej – leci dalej nad nią. Sprawdź opcjonalnie: lot nisko (2–3 m) przez krawędź na wschód (x > 1250); zapisz, co widać.

[MacBook-terminal] P5-11 – odtworzenie lotu z obszaru 1 (dane w `public/obszary/przybyslawice/`):
```bash
cd ~/dev/sym_temp/dron-sym
pbpaste > ~/lot-p5.json
DZIENNIK=~/lot-p5.json npx vitest run test/replay-file.test.js
# kontrola odrzucenia: ta sama kopia z inną sumą NMT
node -e 'const f=require("fs");const l=JSON.parse(f.readFileSync(process.env.HOME+"/lot-p5.json","utf8"));l.meta.areaSha256.nmt="0".repeat(64);f.writeFileSync(process.env.HOME+"/lot-p5-zla-suma.json",JSON.stringify(l))'
DZIENNIK=~/lot-p5-zla-suma.json npx vitest run test/replay-file.test.js
```

## Zamknięcie P5 – etap 5 (brak plików danych)

**Stan na 05.12.2026: P5-12 i P5-13 – OK (Wojtek); etap 5 zaakceptowany, P5 zamknięte.** W scenie i locie bez zmian; zmienia się tylko komunikat przy braku plików. W katalogu danych są od teraz trzy pliki (`nmt-1m.f32`, `nmpt-minus-nmt-1m.f32`, `orto-0625m.jpg`).

**P5-12 – brak katalogu danych**

1. [MacBook-terminal] zmień nazwę katalogu i uruchom serwer (jeśli już działa – najpierw Ctrl+C):
```bash
cd ~/dev/sym_temp/dron-sym
mv public/obszary/przybyslawice public/obszary/przybyslawice-OFF
npm run dev
```
2. Przeglądarka (Chrome): otwórz <http://localhost:5173/> (port jak poda Vite), odśwież **Cmd+R**; konsola, jeśli potrzebna: **Cmd+Opt+J**.
3. Przeglądarka: na liście „Obszar” wybierz „Przybysławice (obszar 1)”.
4. Przeglądarka, oczekiwane: komunikat „Nie wczytano obszaru „Przybysławice (obszar 1)”: **Brak pliku danych obszaru:** … (… odpowiedź 200 – **przyszła strona HTML zamiast pliku**). Dane obszaru przygotowuje narzędzie tools/prepare-area.mjs (pliki są poza repozytorium). Użyto obszaru testowego.” Nazwa warstwy w komunikacie może być dowolna z trzech. Nie ma słów „Zły rozmiar”. Lista wraca na „Obszar testowy”, scena 1×1 km, napis „Obszar testowy – bez danych GUGiK”.

**P5-13 – przywrócony katalog danych**

1. [MacBook-terminal] w oknie z serwerem Ctrl+C, potem:
```bash
cd ~/dev/sym_temp/dron-sym
mv public/obszary/przybyslawice-OFF public/obszary/przybyslawice
ls public/obszary/przybyslawice
npm run dev
```
Oczekiwane: `ls` pokazuje trzy pliki.
2. Przeglądarka: **Cmd+R**, na liście „Obszar” wybierz „Przybysławice (obszar 1)”.
3. Przeglądarka, oczekiwane: obszar 1 ładuje się bez komunikatu o błędzie (teren, ortofotomapa, słupy), napis źródła „Źródło danych: GUGiK, … pobrano 24.11.2026”; w konsoli brak błędów aplikacji.

**Wyniki (Wojtek, 05.12.2026):**

| Krok | Co sprawdzono | Wynik |
|---|---|---|
| P5-12 | brak katalogu danych: nowy komunikat, powrót do obszaru testowego | OK |
| P5-13 | katalog przywrócony: obszar 1 ładuje się normalnie | OK |

## P17 etap 1 – dziennik format 4 (05.12.2026)

**Stan na 05.12.2026.** Zmiana rdzenia bez zmiany wyników modelu: dziennik **format 4** (ćwiczenie, wariant, ocena – na razie `null`, suma SHA-256 pliku obiektów obszaru `meta.przeszkodySha256`, kontroler `'scenariusz'`, identyfikator uderzonego obiektu w zdarzeniu `lot.rozbicie`). Nowa rewizja modelu = commit „P17 etap 1”. W przeglądarce nic się nie zmienia (obszar szkoleniowy **ukryty** do etapu 2). Dzienniki formatu 3 (także `~/lot-p4.json`, `~/lot-p5.json`) są odrzucane: „Dziennik w formacie 3 nie jest obsługiwany…”. **Etap 1 zamknięty 05.12.2026:** nowy wzorzec Z-6 w `test/fixtures/dziennik-chrome.json`; `npm test` – 556 zaliczonych, 2 pominięte (`replay-file` bez pliku, Z-7), skróty scenariuszy P5 bez zmian.

| Krok | Co zrobić | Oczekiwany wynik |
|---|---|---|
| P17-0 | **Nieaktualny od etapu 2.** ~~Obszar szkoleniowy ukryty.~~ `npm run dev`, otwórz <http://localhost:5173/?obszar=szkoleniowy>; rozwiń listę „Obszar”. | Lista: tylko „Obszar testowy” i „Przybysławice (obszar 1)”; wybrany obszar – zapisany w localStorage albo testowy; w konsoli ostrzeżenie „Nieznany obszar w adresie („obszar=szkoleniowy”)…”. |
| Z-6 | **Nowy wzorzec w formacie 4 (obszar testowy).** Po commicie etapu 1: restart `npm run dev`, odśwież kartę Chrome, lista „Obszar” → **„Obszar testowy”**, profil „4T”, kamera gimbala; lot jak dotąd – F, T/A, **1/2/3**, gimbal **R/F**, zoom **Z/X** (przekrocz progi 2,9× i 7×), **bez zderzenia z przeszkodą**, lądowanie. **Przed lądowaniem** zapisz z konsoli `__sim.session.zoom.factor` (ma być > 1) i `__sim.gimbal.pitch`; po lądowaniu **„Reset na punkt startu”**. Potem: (1) wklej polecenia z bloku niżej do terminala **bez Enter**; (2) w konsoli Chrome `copy(__sim.logJson(0))`; (3) Enter w terminalu. Kontrola nagłówka w konsoli (opcjonalnie): `JSON.parse(__sim.logJson(0)).meta` – `exercise.exerciseId` `null`, `exercise.wariant` `null`, `exercise.ocena` `null`, `przeszkodySha256` = `93b58e5d9d2053b045a23c18986c49ea86f7c6a4cf6dff18e87e092c87c37f3b`. | `replay-file`: `Tests 1 passed`; „Plik obiektów obszaru: suma SHA-256 zgodna z dziennikiem (93b58e5d…)”, obszar `test-1x1`, ćwiczenie „—”, kontroler `klawiatura`, rewizja modelu = commit „P17 etap 1” (**bez `-dirty`**), „Porównane próbki: N z N”, bez rozbieżności, przyczyna końca `reset`, kąt gimbala i powiększenie jak przed resetem; godzina „zapisano” – bieżąca. Po `cp` i `npm test`: `chrome-log` i test wzorca w `area-select` **nie pominięte** (bez ostrzeżeń o wzorcu). Plik wzorcowy zatwierdza (commit) Wojtek. **Wynik: OK** – Wojtek, Chrome, 05.12.2026: format 4, obszar `test-1x1`, profil `m4t`, kategoria otwarta, ziarno 1, rewizja modelu `6b8c16b`, wersja 1.0.0, zapisano 2026-12-05T12:53:34.133Z, 22 059 kroków, 184 z 184 próbek zgodnych, skrót końcowy `7f86aa73` (Chrome = Node), przyczyna końca `reset`, gimbal −2,5000000000000395°, powiększenie 4,48984819323748× (identyczne w Chrome i po odtworzeniu), suma pliku obiektów zgodna (`93b58e5d9d2053b045a23c18986c49ea86f7c6a4cf6dff18e87e092c87c37f3b`); kontroler w nagłówku `pilot-usb`, w trakcie sesji zmiana na `klawiatura` (strumień `settings`). |

[MacBook-terminal] krok Z-6 (format 4) – odtworzenie dziennika (najpierw wklej bez Enter, potem `copy(__sim.logJson(0))` w Chrome, potem Enter):
```bash
cd ~/dev/sym_temp/dron-sym
pbpaste > ~/lot-p17.json
DZIENNIK=~/lot-p17.json npx vitest run test/replay-file.test.js --reporter=verbose
```

[MacBook-terminal] krok Z-6 – po zgodnym odtworzeniu: nowy wzorzec i testy:
```bash
cd ~/dev/sym_temp/dron-sym
cp ~/lot-p17.json test/fixtures/dziennik-chrome.json
npm test
```

(Opcjonalnie) kontrola odrzucenia – ten sam dziennik z inną sumą pliku obiektów (oczekiwany błąd „Niezgodna suma SHA-256 pliku obiektów obszaru: dziennik podaje 000…0, plik ma 93b58e5d…”):
```bash
cd ~/dev/sym_temp/dron-sym
node -e 'const f=require("fs");const l=JSON.parse(f.readFileSync(process.env.HOME+"/lot-p17.json","utf8"));l.meta.przeszkodySha256="0".repeat(64);f.writeFileSync(process.env.HOME+"/lot-p17-zla-suma.json",JSON.stringify(l))'
DZIENNIK=~/lot-p17-zla-suma.json npx vitest run test/replay-file.test.js --reporter=verbose
```

**Po etapie 2:** P17-1, P17-2, P17-3 i Z-7 – sekcja niżej.

## P17 etap 2 – obszar szkoleniowy w scenie (05.12.2026)

**Stan na 05.12.2026.** Model bez zmian (rewizja `6b8c16b`, wzorzec Z-6 bez zmian). Obszar szkoleniowy: płaski teren, siatka co 10 m, litery N / E / S / W, lądowisko H i sześć pachołków; bez drzew, budynku, masztu i bez podpisów K1–K6. Wymiary, układ i kamery – ILUSTRACYJNE. Testy w Node nie renderują obrazu – wygląd ocenia wyłącznie test ręczny. **Etap 2 zamknięty 05.12.2026:** P17-1, P17-2, P17-3 i Z-7 – OK (wyniki w tabeli); `npm test` po zapisie wzorca – 566 zaliczonych, 1 pominięty (`replay-file` bez pliku), 33 pliki testów zaliczone. Kroki niżej zostają jako procedura (ponowne Z-7 po zmianie pliku pachołków lub rewizji modelu).

[MacBook-terminal] uruchomienie:
```bash
cd ~/dev/sym_temp/dron-sym
git status -sb
npm run dev
```

Chrome: <http://localhost:5173/> (port jak poda Vite). Odświeżenie – **Cmd+R**; konsola – **Cmd+Opt+J**. Źródło wejścia „klawiatura”, profil „4T”.

Klawisze: **W / S** – gaz (start: przytrzymaj **W**; lądowanie: **S**), **A / D** – obrót, **↑ / ↓** – przód / tył, **← / →** – w lewo / w prawo, **R / F** – gimbal w górę / w dół, **Z / X** – powiększenie, **1 / 2 / 3** – tryb F / N / S, **C** – następna kamera. Po pisaniu w konsoli kliknij w obraz, żeby klawisze znów sterowały dronem.

Położenia pachołków (metry; x – wschód, z – południe, więc północ to ujemne z):

| Pachołek | x | z |
|---|---|---|
| K1 (bliski lewy) | −10 | −5 |
| K2 (daleki lewy) | −10 | −25 |
| K3 (daleki prawy) | 10 | −25 |
| K4 (bliski prawy) | 10 | −5 |
| K5 (środkowy bliższy) | 0 | −10 |
| K6 (środkowy dalszy) | 0 | −20 |

| Krok | Co zrobić | Oczekiwany wynik |
|---|---|---|
| P17-1 | **Lista, napis źródła, kamery.** (1) Lista „Obszar” → „Obszar szkoleniowy (pachołki)”. (2) **C** – przejdź przez wszystkie kamery. (3) Kamera „Pilot (z ziemi)”: na ziemi przed startem, potem wzleć na ok. 2 m, dziobem na północ nad H – oceń, czy widać K1 i K4. Kamera śledzi drona, więc kadr zależy od jego położenia. (4) „Obserwator (mysz)”: obrót lewym przyciskiem, przybliżenie kółkiem / dwoma palcami, przesuwanie prawym przyciskiem (gładzik: kliknięcie dwoma palcami i przeciągnięcie); przesuń widok. (5) Zmieniaj na liście: szkoleniowy → testowy → Przybysławice → szkoleniowy (na ziemi). (6) <http://localhost:5173/?obszar=szkoleniowy>; potem adres bez parametru i **Cmd+R**. | Pozycja na liście bez dopisku; napis „Obszar szkoleniowy – bez danych GUGiK”; 6 pomarańczowych pachołków z dwoma jasnoszarymi pasami na kwadratowych podstawach, siatka, litery, H; żadnych drzew, budynku, masztu ani podpisów K1–K6; bez migotania podstaw z siatką. Obserwator jest w obszarze szkoleniowym i po każdej zmianie obszaru startuje z pozycji właściwej dla niego (nie z poprzedniej ani przesuniętej); w obszarze testowym go nie ma. Kamera „Pilot” w testowym i Przybysławicach jak dotąd. Adres z parametrem otwiera obszar szkoleniowy. **Zapisz ocenę kadru K1 / K4 i wyglądu pachołków.** **Wynik: OK** (Wojtek, Chrome, 05.12.2026): lista „Obszar”, napis źródła, przełączanie obszarów, `?obszar=szkoleniowy`, kamery z obserwatorem; kadr K1 / K4 i wygląd pachołków – bez uwag, wartości ILUSTRACYJNE zostają. |
| P17-3 | **Położenia i H poza kwadratem.** Obszar szkoleniowy, kamera gimbala, gimbal maksymalnie w dół (**F**). Start, ok. 2 m, tryb N. Zawiśnij kolejno pionowo nad K1…K6 (pachołek na środku obrazu) i w konsoli wykonaj polecenie z bloku „położenie drona” niżej. | Odczyt zgodny z tabelą z dokładnością ok. 0,5 m (dokładność celowania; ILUSTRACYJNE). Z obserwatora: K1–K4 tworzą kwadrat, K5 i K6 na jego osi, H poza kwadratem, ok. 5 m na południe od boku K1–K4. Przelot na 2 m nad pachołkiem – bez rozbicia. **Wynik: OK** (Wojtek, Chrome, 05.12.2026), H poza kwadratem. Odczyty (x; z): K1 (−10,135; −4,989), K2 (−9,841; −25,119), K3 (10,250; −25,110), K4 (10,043; −4,869), K5 (−0,055; −10,050), K6 (0,047; −19,778); y = 2,450. K4 – drugi odczyt (pierwszy: 10,098; −5,516, odchyłka 0,53 m – niedokładność celowania). |
| P17-2 | **Uderzenie w pachołek** – wykonywane w locie Z-7 (niżej). | Komunikat „Rozbicie – zderzenie z przeszkodą. Lot zakończony – naciśnij Reset.”; w zdarzeniu `lot.rozbicie` pole `obiekt` = identyfikator uderzonego pachołka. **Wynik: OK** (Wojtek, Chrome, 05.12.2026): uderzenie w K6, komunikat o rozbiciu na ekranie, `obiekt` = „K6” w zdarzeniu `lot.rozbicie`. |
| Z-7 | **Jeden lot wzorcowy** (zalicza też P17-2). Kroki niżej. | `replay-file`: `Tests 1 passed`; obszar `szkoleniowy`, suma pliku obiektów zgodna, rewizja `6b8c16b` (bez `-dirty`), wszystkie próbki zgodne, przyczyna końca `rozbicie`, w linii „Rozbicie w dzienniku” pole `obiekt`. Po zapisie wzorca `npm test`: test Z-7 **nie pominięty**. **Wynik: OK** – Wojtek, Chrome, 05.12.2026: format 4, obszar `szkoleniowy`, profil `m4t`, kategoria otwarta, ziarno 2861509608, kontroler `klawiatura`, wersja 1.0.0, rewizja modelu `6b8c16b`, zapisano 2026-12-05T13:35:52.855Z, 7480 kroków, 63 z 63 próbek zgodnych, skrót końcowy `f4c09842` (Chrome = Node), przyczyna końca `rozbicie` (obiekt `K6`, prędkość przy uderzeniu 4,767748328246838 m/s, miejsce (0; 0,47286287777657915; −19,979263210020225)), gimbal 0°, powiększenie 1×, suma pliku pachołków zgodna (`367752f29ca2d3b97b8d665f919bc92eef80d683ac0869021189d258307d5d84`). |

Konsola Chrome – położenie drona (P17-3):
```js
JSON.stringify(__sim.model.pos)
```

**Z-7 – kolejność.** Dziennik lotu zakończonego rozbiciem trafia do pamięci karty **w tym samym kroku co rozbicie** (`src/sim/session.js`) – jest dostępny od razu, bez Reset; Reset nie tworzy nowego dziennika. Żeby nie skopiować poprzedniego lotu, zacznij od odświeżenia strony (czyści dzienniki).

1. Chrome: lista „Obszar” → „Obszar szkoleniowy (pachołki)”, potem **Cmd+R** (obszar zostaje, dzienników brak). Profil „4T”, klawiatura.
2. [MacBook-terminal] wklej blok „odtworzenie” **bez Enter**.
3. Lot: start (**W**), ok. 2 m, przelot nad pachołkami (np. K5 → K6 → K3 → K2 → K1 → K4); można ruszyć gimbal i zoom.
4. Na końcu celowo uderz w pachołek: zawiśnij nad nim i opuszczaj drona (**S**) albo leć w niego nisko. Sprawdź komunikat o rozbiciu i zapamiętaj, który to pachołek. Jeśli dron wylądował obok zamiast się rozbić – **Cmd+R** i nagraj od nowa.
5. Konsola Chrome – sprawdzenie (bez Reset i bez odświeżania):
```js
JSON.stringify({ dziennikow: __sim.logs.length, obszar: __sim.logs[0].meta.exercise.areaId, koniec: __sim.logs[0].end.przyczyna, rozbicie: __sim.logs[0].events.find((e) => e.type === 'lot.rozbicie')?.data })
```
   Oczekiwane: `obszar` „szkoleniowy”, `koniec` „rozbicie”, `rozbicie.obiekt` = uderzony pachołek.
6. Konsola Chrome – kopiowanie dziennika:
```js
copy(__sim.logJson(0))
```
7. Enter w terminalu.

[MacBook-terminal] Z-7 – odtworzenie (blok „odtworzenie”):
```bash
cd ~/dev/sym_temp/dron-sym
pbpaste > ~/lot-p17-szkolenie.json
DZIENNIK=~/lot-p17-szkolenie.json npx vitest run test/replay-file.test.js --reporter=verbose
```

[MacBook-terminal] Z-7 – po zgodnym odtworzeniu: wzorzec i testy (commit pliku – po stronie Wojtka):
```bash
cd ~/dev/sym_temp/dron-sym
cp ~/lot-p17-szkolenie.json test/fixtures/dziennik-chrome-szkolenie.json
npm test
```

## P17 etap 3 – lista „Ćwiczenie” i panel ćwiczenia (05.12.2026)

**Stan na 05.12.2026: zamknięty – P17-4 OK (Wojtek, Chrome).** Model bez zmian (rewizja `6b8c16b`). Testy w Node nie renderują strony – układ panelu, fokus i klawisze sprawdza wyłącznie ten test.

[MacBook-terminal] uruchomienie:
```bash
cd ~/dev/sym_temp/dron-sym
git status -sb
npm run dev
```

Chrome: <http://localhost:5173/> (port jak poda Vite). Lista „Obszar” → „Obszar szkoleniowy (pachołki)”, profil „4T”, źródło „klawiatura”. Po pisaniu w konsoli kliknij w obraz.

**P17-4**

| Krok | Co zrobić | Oczekiwany wynik |
|---|---|---|
| 1. Lista – **OK** | Rozwiń listę „Ćwiczenie” (pod „Obszar”). Przełącz obszar na testowy i z powrotem. | „Lot swobodny”, 1–9, „10. ATTI – wymaga P8” nieaktywna. Poza obszarem szkoleniowym brak listy i zakładek; po powrocie wybór zachowany. |
| 2. Wybór i warianty – **OK** | Wybierz kolejno 1…9. W 4 i 5 zmień wariant, potem **Cmd+R**. | Otwiera się zakładka „Ćwiczenie” z pełnym tytułem. Wariant tylko w 4 (domyślnie „stała wysokość”) i 5 (domyślnie I); w 6–8 dwa kierunki, w 9 dwa przeloty i schemat trasy K1→K5→K2→K3→K6→K4 (północ u góry, H na dole); w 9 brak nagłówka „Opis”. Po odświeżeniu to samo ćwiczenie i wariant. |
| 3. Panel przed lotem i w locie – **OK** | Ćwiczenie 1: sprawdź instrukcję, zwiń i rozwiń; wystartuj. Zwiń i rozwiń panel przyciskiem **⟨**. Przełącz kamery (**C**), zmniejsz okno do ok. 1280 px. | Instrukcja widoczna przed lotem i w locie. W locie listy „Ćwiczenie” i „Wariant” zablokowane. „Nakładka prowadząca” i „Pokaż przelot wzorcowy” nieaktywne. „Reset na punkt startu” w obu zakładkach (na końcu panelu – po przewinięciu). **Oceń, czy panel nie zasłania drona, kursu, komunikatów i telemetrii.** |
| 4. Klawisze w polu uwag – **OK** | Kliknij pole uwag, wpisz m.in. `wsad rf zx 123 t c` i strzałki. Naciśnij **Esc**, potem **W**. Ponownie kliknij pole i kliknij w scenę (także w kamerze „Obserwator”). W polu: **Cmd+A**, **Cmd+C**, **Cmd+V**, **Cmd+Z**. | Przy pisaniu dron, gimbal, zoom, tryb i kamera bez zmian. Po Esc i po kliknięciu w scenę klawisze sterują dronem. Skróty Maca działają w polu; **Cmd+Opt+J** otwiera konsolę. |
| 5. Uwagi po resecie – **OK** | **Cmd+R**, ćwiczenie 1, start, wpisz „test reset” w polu (kliknij w scenę, żeby wylądować), potem **Reset na punkt startu**. Polecenie z bloku „uwagi w dzienniku”. | Pole wyczyszczone; `cw` „cw1”, `ocena.wersja` 0, 64-znakowa `cwiczeniaSha256`, `uwagiInstruktora` „test reset”, `koniec` „reset”. |
| 6. Uwagi po rozbiciu – **OK** | Start, uderz w pachołek. **Dopiero po rozbiciu** wpisz „po rozbiciu”. Wykonaj blok. Potem **Reset** i wykonaj blok jeszcze raz. | `koniec` „rozbicie”, uwagi „po rozbiciu”; po Reset pole puste, dziennik bez zmian. |
| 7. Bez startu i zmiana ćwiczenia – **OK** | Wpisz tekst, nie startuj, **Reset**. Potem start, wylądowanie i zmiana ćwiczenia na 2. | Po Reset bez startu tekst zostaje. Po locie i zmianie pole puste; blok pokazuje `cw` „cw1” (poprzednie), `koniec` „zmiana-ustawien”. |
| 8. Lot swobodny – **OK** | „Lot swobodny”, start, Reset, blok. | Brak zakładek; `cw` null, `ocena` null. |

**Wynik P17-4 (05.12.2026, Wojtek, Chrome): zaliczony** – kroki OK, bez uwag do układu panelu (nie zasłania drona, kursu, komunikatów i telemetrii). W dziennikach:
- po resecie: `cw` „cw1”, `ocena.wersja` 0, uwagi zapisane, `koniec` „reset”;
- po rozbiciu: `cw` „cw1”, uwagi dopisane po rozbiciu zapisane, `koniec` „rozbicie”;
- po zmianie ćwiczenia: dziennik poprzedniej sesji – `cw` „cw1”, `koniec` „zmiana-ustawien”;
- lot swobodny: `exerciseId` null, `ocena` null;
- `cwiczeniaSha256`: `0bf3f7444af94486a34c94b2c01f92a1c737c56a63b7f50fbd495b2eb79a6048` – zgodna z sumą `src/training/cwiczenia.json` w repozytorium (commit `942597e`).

Konsola Chrome – uwagi w dzienniku (po kroku 5, 6, 7 albo 8; dziennik powstaje **tylko z sesji ze startem**, odświeżenie strony kasuje dzienniki):
```js
((l) => ({ cw: l.meta.exercise.exerciseId, wariant: l.meta.exercise.wariant, ocena: l.meta.exercise.ocena, koniec: l.end.przyczyna }))(JSON.parse(__sim.logJson(0)))
```

## P17 etap 4 – tor zadany, miary oceny, wynik po locie (05.12.2026)

**Stan na 08.12.2026: zrobiony w kodzie, z poprawką zatrzymań w narożnikach (wersja miar 2) i nową regułą wylotu z zawisu (wersja miar 3, 08.12.2026), czeka na P17-5.** **01.01.2027: etap zamknięty** – P17-5 krok 4 (ćw. 7) zaliczony na ekranie (Wojtek, Chrome; pilot USB); dziennika tego lotu nie odtwarzano w Node, tę zgodność pokrywa test automatyczny. Model bez zmian (rewizja `6b8c16b`, format dziennika 4). Miary liczone na żywo i z odtworzenia tym samym kodem (`src/training/ocena.js`); w Node sprawdzone testami (`test/szkolenie-etap4.test.js` – tor syntetyczny, przelot idealny po każdym torze, lot autopilotem ćw. 1 i ćw. 7 z rozbiciem: na żywo = z odtworzenia). **Nie sprawdzone w przeglądarce:** wygląd tabeli wyniku i pól oceny instruktora, odświeżanie wyniku, lot ręczny – to sprawdza P17-5. Liczby (zawis, zatrzymanie, progi, promienie) – ILUSTRACYJNE.

Zasady oceny (decyzje Wojtka z 05.12.2026 – [wiedza/decyzje.md](wiedza/decyzje.md), „P17 etap 4”), w skrócie do testu:
- ocena toru rusza po **zawisie w punkcie początkowym** (do 1 m w poziomie, wysokość zadana ±1 m, prędkość < 0,3 m/s przez co najmniej 1 s) i **wylocie** z niego; od wersji miar 3 (08.12.2026) wylot = prędkość ≥ 0,3 m/s nieprzerwanie przez co najmniej 1 s **albo** oddalenie o więcej niż 1 m od punktu startu (co pierwsze); miary i kurs odniesienia liczą się od początku tej serii prędkości ≥ 0,3 m/s (przy powolnym wylocie – od przekroczenia 1 m); krótkie korekty drążkiem w zawisie (< 1 s) oceny nie uruchamiają;
- przebieg kończy się, gdy dron **minie koniec toru** (np. w ćw. 1 – minie K1 na ostatnim boku);
- ćw. 1–3: wymagane zatrzymania w K4, K3, K2; zatrzymanie zaliczone, gdy w dowolnej chwili trwającego zatrzymania (prędkość < 0,3 m/s od co najmniej 1 s) dron jest do 1 m w poziomie od pachołka – np. wolny dolot i zawis nad pachołkiem; w tabeli najmniejsza odległość z czasu tego zatrzymania, liczy się pierwsze zaliczone; K1 zalicza zawis na starcie;
- wynik w zakładce „Ćwiczenie” po ukończeniu toru, po przyziemieniu albo po rozbiciu; jedna próba na sesję (kolejny start po przyziemieniu – bez oceny; nowa próba = **Reset**).

[MacBook-terminal] uruchomienie:
```bash
cd ~/dev/sym_temp/dron-sym
git status -sb
git log --oneline -1
npm run dev
```

Chrome: <http://localhost:5173/> (port jak poda Vite). Lista „Obszar” → „Obszar szkoleniowy (pachołki)”, profil „4T”, źródło „klawiatura”, kamera „Pilot” albo „Obserwator (mysz)”. Wysokość odczytuj z telemetrii (H). Po pisaniu w konsoli kliknij w obraz. **Wskazówka – klawiatura:** do wolnego lotu (dolot i zawis nad pachołkiem) użyj **F·T** – na ziemi klawisz **1** (F), potem **T** (HUD: „F·T – niska prędkość”).

Konsola Chrome (**Cmd+Opt+J**) – ocena w dzienniku (po resecie albo rozbiciu; dziennik powstaje tylko z sesji ze startem):
```js
((o) => o && ({ wersja: o.wersja, tor: o.miary?.tor, koniec: o.miary?.koniec, zatrzymania: o.miary?.calosc.zatrzymania, ocenaInstruktora: o.ocenaInstruktora, uwagi: o.uwagiInstruktora }))(JSON.parse(__sim.logJson(0)).meta.exercise.ocena)
```

Pachołki w scenie są podpisane K1–K6 (przełącznik „Podpisy pachołków” w zakładce „Ustawienia”, domyślnie włączony – P17-8 niżej).

**P17-5**

| Krok | Co zrobić | Oczekiwany wynik |
|---|---|---|
| 1. Ćw. 1 – lot ręczny | Kategoria „otwarta”, ćwiczenie 1. Start z H, wznieś się na ok. 2 m, dolot nad K1 (bliski lewy), zawis ok. 2 s. Kurs zostaw stały (np. 0°). Lot do K4, zatrzymanie ok. 2 s, K3, zatrzymanie, K2, zatrzymanie, powrót do K1 i lekko za K1 (na południe). | W locie, przed końcem toru – brak sekcji „Wynik”. Po minięciu K1 – „Wynik”, „Tor ukończony.”, jedna kolumna „Całość”; wiersze wysokości, toru i kursu w postaci „największa / średnia / w progu %”, drążki, przyspieszenie, „Zatrzymania w narożnikach” (K4, K3, K2 z odległością w m), „Kurs odniesienia [°]” ≈ kurs przy wylocie z K1; „Bezpieczeństwo”: rozbicie „nie”, obrys, odległość od ziemi ok. 2 m; **bez** wiersza prędkości (kategoria otwarta). Wynik odświeża się co ok. 0,5 s. |
| 2. Ćw. 1 – przyziemienie, ocena instruktora, dziennik | Wróć nad H i wyląduj. W „Ocena instruktora” ustaw kryterium 2 na „zaliczone”, 5 na „do poprawy”; wpisz uwagę „P17-5 ćw1”. **Reset na punkt startu**. Blok konsoli wyżej, potem zapis dziennika (blok niżej). | Po przyziemieniu dopisek „Koniec oceny: przyziemienie.” Po Reset wynik znika, pola oceny wracają do „nie oceniono”, uwagi puste. Blok konsoli: `wersja` **2**, `tor` „ukonczony”, `koniec` „przyziemienie”, `zatrzymania` { wymagane: 3, brak: 0 } (albo `brak` > 0, jeśli zatrzymanie było dalej niż 1 m albo krótsze niż 1 s), `ocenaInstruktora` „2”: „zaliczone”, „5”: „do-poprawy”, reszta „nie-oceniono”. |
| 3. Ćw. 1 – porównanie z Node | Polecenia z bloku „odtworzenie w Node” dla `~/lot-p17-5-cw1.json`. | Test zaliczony; w wypisie „Ocena z odtworzenia…”, `"tor": "ukonczony"`, „Miary z odtworzenia zgodne z zapisanymi.”, skrót końcowy oczekiwany = otrzymany. |
| 4. Ćw. 7 – lot ręczny, kategoria szczególna | Kategoria „szczególna”, profil „4T”, ćwiczenie 7. Start, dolot do punktu okręgu najbliższego pilotowi (4 m przed K5, czyli 6 m na północ od H) na ok. 2 m, dziób na K5, zawis ok. 2 s. Okrąg wokół K5 (promień 4 m) przeciwnie do ruchu wskazówek zegara, dziób stale na K5, do punktu startu i lekko za niego. Zatrzymanie w punkcie startu ok. 2 s, potem okrąg zgodnie z ruchem wskazówek zegara i lekko za punkt startu. Lądowanie przy H. | Po drugim okrążeniu – „Tor ukończony.”; kolumny „Całość”, „Przebieg 1”, „Przebieg 2”; **jest** wiersz „Prędkość względem ziemi…” (kategoria szczególna). Po lądowaniu – „Koniec oceny: przyziemienie.” |
| 5. Ćw. 7 – dziennik i Node | **Reset**, zapis dziennika jako `~/lot-p17-5-cw7.json`, odtworzenie w Node. | Jak w kroku 3 („Miary z odtworzenia zgodne z zapisanymi.”). |
| 6. Tor niepełny | Ćw. 1, start, zawis nad K1, lot w stronę K4 i lądowanie w połowie boku. Potem drugi start i lot dalej. | Po lądowaniu – „Tor niepełny. Koniec oceny: przyziemienie.”; drugi start nie zmienia wyniku (jedna próba na sesję). |
| 7. Rozbicie | Ćw. 7, start, uderz w pachołek K5. Po rozbiciu zmień ocenę kryterium 6 na „do poprawy”. Blok konsoli. Opcjonalnie: zapis i odtworzenie w Node jak w kroku 3. | Komunikat o rozbiciu jak dotąd; wynik „Tor niepełny. Koniec oceny: rozbicie.”, „Rozbicie: tak (K5)”. Blok: `koniec` „rozbicie”, `ocenaInstruktora` „6”: „do-poprawy” (edycja po rozbiciu zapisuje się do dziennika aż do nowej sesji). Node: zgodne miary. |
| 8. Lot swobodny | „Lot swobodny”, start, lądowanie, Reset. | Brak zakładek i wyniku; w dzienniku `ocena` null (blok zwraca `null`). |

[MacBook-terminal] zapis dziennika (po bloku konsoli `copy(__sim.logJson(0))` w Chrome):
```bash
pbpaste > ~/lot-p17-5-cw1.json   # w kroku 5: ~/lot-p17-5-cw7.json
```

Konsola Chrome – skopiowanie dziennika do schowka:
```js
copy(__sim.logJson(0))
```

[MacBook-terminal] odtworzenie w Node (ocena przeliczona z odtworzenia i porównana z zapisaną):
```bash
cd ~/dev/sym_temp/dron-sym
DZIENNIK=~/lot-p17-5-cw1.json npx vitest run test/replay-file.test.js --reporter=verbose
```

Przy innej wersji miar albo innej sumie `cwiczenia.json` niż w dzienniku test wypisze ostrzeżenie zamiast błędu; przy tej samej – różnica miar to błąd.

## P17-5 – co pokrywa test automatyczny (08.12.2026)

Loty ćwiczeń 1 i 7 z P17-5 wykonuje w Node skryptowy „pilot” (bez przeglądarki): `npx vitest run test/szkolenie-etap4-loty.test.js` (także w `npm test`). Obszar szkoleniowy, profil „4T”, F·T (klawisze 1 i T), kontroler „klawiatura”, stałe ziarno; odtworzenie dziennika tą samą drogą co `test/replay-file.test.js` – zapisany dziennik odtwarza się z tym samym skrótem końcowym i tymi samymi miarami, więc kroki „blok konsoli”, `pbpaste` i polecenie `DZIENNIK=… vitest` dla tych lotów nie są już potrzebne (zostają dla dziennika z prawdziwego lotu w Chrome). Wartości miar – ILUSTRACYJNE; test sprawdza stan toru, zatrzymania (≤ 1 m), rozbicie i zgodność, nie metry.

| Krok P17-5 | Pokrycie | Co zostaje ręcznie |
|---|---|---|
| 1. Ćw. 1 – lot | **Automatycznie:** tor „ukończony”, zatrzymania K4, K3, K2 w promieniu 1 m, brak rozbicia, brak miary prędkości w kategorii otwartej | Wygląd tabeli „Wynik”, brak sekcji „Wynik” w locie przed końcem toru, odświeżanie co ok. 0,5 s, odczucie sterowania |
| 2. Ćw. 1 – przyziemienie, ocena instruktora | **Automatycznie:** koniec „przyziemienie”; miary w dzienniku = z sesji | Pola „Ocena instruktora” i uwagi, ich czyszczenie po Reset, dopisek „Koniec oceny”, blok konsoli |
| 3. Ćw. 1 – porównanie z Node | **Automatycznie:** zgodny skrót końcowy i miary (na żywo = z odtworzenia) | Tylko dziennik z lotu w Chrome (zapis `pbpaste`, `DZIENNIK=…`) |
| 4. Ćw. 7 – lot, kategoria szczególna | **Automatycznie:** dwa przebiegi (okrąg przeciwnie, zatrzymanie, okrąg zgodnie), tor „ukończony”, przyziemienie, miara prędkości obecna | Kolumny „Całość”, „Przebieg 1”, „Przebieg 2” i wiersz „Prędkość względem ziemi…” na ekranie, kurs na K5 „na oko”, odczucie orbitowania |
| 5. Ćw. 7 – dziennik i Node | **Automatycznie:** jak w kroku 3 | Jak w kroku 3 |
| 6. Tor niepełny | **Automatycznie:** lądowanie w połowie boku → „tor niepełny”, drugi start nie zmienia wyniku | Teksty „Tor niepełny. Koniec oceny: przyziemienie.” na ekranie |
| 7. Rozbicie | **Automatycznie:** uderzenie w K5 → „rozbicie: K5”, tor niepełny, miary zgodne z odtworzeniem | Komunikat o rozbiciu, „Rozbicie: tak (K5)” na ekranie, edycja oceny kryterium 6 po rozbiciu |
| 8. Lot swobodny | **Automatycznie:** `ocena` null, odtworzenie zgodne | Brak zakładek i wyniku w interfejsie |

Dodatkowo automatycznie: zawis z korektami położenia w ćw. 1 – łagodne korekty (< 0,3 m/s) nie uruchamiają oceny; ostre dotknięcia drążka (≥ 0,3 m/s przez ok. 0,1 s) też nie (od wersji miar 3, 08.12.2026 – dawniej znany problem); reguła wylotu (seria ≥ 1 s, oddalenie > 1 m, cofnięty start) – testy na torze syntetycznym w `test/szkolenie-etap4.test.js`. Nie jest pokryte automatycznie nic z interfejsu (panel, zakładki, napisy, kamery, podpisy pachołków – P17-8), wyglądu sceny ani odczucia sterowania klawiaturą / padem.

## P17 – podpisy pachołków K1–K6 (05.12.2026)

**Stan na 05.12.2026: P17-8 sprawdzony (Wojtek) – zaliczony poza skokową zmianą wysokości napisu K6; wprowadzone płynne przejście (ok. 1,5 s, ILUSTRACYJNE), do sprawdzenia jego wygląd (P17-8 (1)).** Tylko obraz i interfejs; model bez zmian (rewizja `6b8c16b`). Testy w Node nie renderują strony – czytelność, układ panelu, fokus i zapamiętanie wyboru sprawdza tylko ten test. Uruchomienie jak w „P17 etap 4”.

| Krok | Co zrobić | Oczekiwany wynik |
|---|---|---|
| P17-8 (1) | Obszar szkoleniowy, zakładka „Ustawienia”. Kamery (**C**): „Pilot” i „Obserwator (mysz)”; w obserwatorze obróć widok myszą. | Przełącznik „Podpisy pachołków” pod listą „Obszar”, włączony. Nad każdym pachołkiem napis K1…K6 zwrócony do kamery, czytelny z obu kamer; K1 bliski lewy, K4 bliski prawy. Kamera „Pilot”, dron nad H: na ziemi i do 1 m napis K6 w całości nad napisem K5; powyżej 1,0 m K6 płynnie (ok. 1,5 s, łagodny początek i koniec, bez skoku) zjeżdża na wysokość pozostałych, poniżej 0,9 m tak samo wraca (także po lądowaniu, we wszystkich kamerach). Zawrócenie w trakcie ruchu (szybko w górę i w dół wokół 1 m) – od bieżącego położenia, bez skoku. Po „Reset na punkt startu” i po powrocie do obszaru szkoleniowego napis od razu wyżej, bez ruchu. |
| P17-8 (2) | Wyłącz przełącznik, odśwież stronę; włącz, odśwież. | Podpisy znikają i wracają; wybór zapamiętany po odświeżeniu. |
| P17-8 (3) | Źródło „klawiatura”. Start, w locie kliknij przełącznik dwa razy, potem od razu **W/S**, strzałki i spację. | Przełącznik działa w locie, lot trwa (bez resetu); klawisze sterują dronem, spacja nie przełącza podpisów. |
| P17-8 (4) | Na ziemi: obszar testowy, potem znów szkoleniowy. | W testowym brak przełącznika i podpisów; po powrocie po jednym podpisie na pachołek, stan przełącznika zachowany. |

## P12 część 1 – ekran lotu (31.12.2026)

[MacBook-terminal]
```bash
cd ~/dev/sym_temp/dron-sym
npm test
npm run dev
```

W Chrome na Macu otwórz <http://localhost:5173/>. Klawiatura. Od tej wersji „panel po lewej” / „panel boczny” z wcześniejszych sekcji to panel po **prawej**; lista „Ćwiczenie”, „Reset na punkt startu” i przycisk kamery są w **panelu dolnym**, a dawny HUD zastępuje nowy ekran lotu.

| Krok | Czynność | Oczekiwany wynik |
|---|---|---|
| E-1 | Pierwsze uruchomienie (okno incognito). | Kamera „Gimbal (z drona)” nad ziemią (widać podłoże); na dole panel z dwoma drążkami, **panel boczny zamknięty**; pasek stanu „Na ziemi”, „Tryb N – normalny”, „—”, „—”, „— %” (bez pola „wejście”); telemetria z zerami, WS i AMSL „—”. |
| E-2 | „Ustawienia” → Obszar „Obszar szkoleniowy (pachołki)”. | Profil „4T” (bez wcześniejszego wyboru). W lewym dolnym rogu mapa placu z podpisem „Mapa placu” **nad** ramką (K2 widoczny), w prawym „Widok pilota z ziemi”; w panelu dolnym lista „Ćwiczenie”. Podpisy pachołków w obrazie głównym, **nie** w małym oknie; w obu widokach pachołki i cienie bez zakłóceń. |
| E-3 | Wybierz ćwiczenie 1 z listy w panelu dolnym. | Pasek „Na ziemi – ćwiczenie 1”, kafelek „Ćw. 1”; przycisk „Ćwiczenie” aktywny i otwiera zakładkę ćwiczenia; „Ustawienia” – zakładkę ustawień; ⟩ zamyka panel boczny. |
| E-4 | Przytrzymaj kolejno W, A/D, strzałki (na ziemi tylko A/D i strzałki). | Kropki drążków ruszają się jak w Mode 2: lewy – W/S pion, A/D poziom; prawy – strzałki. |
| E-5 | Przytrzymaj W (start). | Panel dolny i boczny zamykają się same, obraz na całym oknie; pasek zielony „W locie – ćwiczenie 1”; czas lotu liczy; przycisk „Otwórz panel ▴”. |
| E-6 | ↑, →, D. | SPD, D, ALT z przecinkiem; minus jako „−”; żółte stopnie pochylenia i pasek (nos w dół – znacznik w górę); kurs trzycyfrowy, pierścień obraca się, żółte „H” wskazuje punkt startu; na mapie strzałka zgodna z ruchem i kursem. |
| E-7 | M, potem M. | Panel otwiera się i zamyka w locie; lista „Ćwiczenie” zablokowana w locie. |
| E-8 | S do przyziemienia. | Panel zostaje zamknięty; pasek pomarańczowy „Na ziemi – ćwiczenie 1”; czas lotu stoi. Otwórz przyciskiem. |
| E-9 | „Reset na punkt startu”. | Czas 0:00, lista odblokowana. |
| E-10 | C kilka razy, aż „Pilot (z ziemi)”. | Małe okno pokazuje „Widok z gimbala” (także na ziemi: trawa i lądowisko); nazwa kamery na przycisku w panelu dolnym (kafelka nie ma); celownik tylko w „Gimbal (z drona)”. Z / X – zoom i obiektyw w kafelku i nad obrazem. |
| E-11 | R / F. | Kąt gimbala w kafelku; widok w oknie/kamerze zgodny. |
| E-12 | „Ustawienia”: profil „4T”, przełącznik 1 (F), T; profil „Mini4”. | Tryb na pasku i w kafelku; przy brakach danych „Brak danych trybu … (pozioma, wznoszenie, opadanie) …” **pod danymi profilu w „Ustawieniach”**, nie na ekranie lotu (tylko brakujące pola); „Mini4” – „zoom · do uzupełnienia”. |
| E-13 | „Ustawienia” → odznacz „Mapa placu”; odśwież stronę. | Mapa znika i po odświeżeniu dalej jej nie ma; zamknięty / otwarty panel też zapamiętany. |
| E-14 | Rozmiary okna 1280×720, 1440×900, 1920×1080 (DevTools → tryb urządzeń), z panelem otwartym i zamkniętym. | Elementy się nie nakładają; napis źródła u dołu widoczny; komunikaty między kafelkami. |
| E-15 | Uderz w pachołek (niski lot). | Komunikat o rozbiciu, pasek czerwony „Rozbicie …”; **panel dolny otwiera się sam** z przyciskiem Reset, panel boczny zostaje zwinięty; Reset działa. |
| E-16 | (Opcjonalnie) wznieś się ponad 120 m; konsola `__sim.scenariusz.uruchom('P5-7a')` w obszarze 1. | Ostrzeżenie o wysokości i ALT na czerwono; napis „Scenariusz: P5-7a” pod paskiem, po lewej, niezasłonięty. |

**Znane ograniczenia P12 część 1:** układ sprawdzony tylko testami i rachunkiem, **nie w przeglądarce**; czcionka systemowa zamiast czcionek ze szkicu (od części 3); GNSS, sygnał, bateria, WS i AMSL – „—”; rozruch drążkami i dźwięk – od części 3; bardzo małe okna (poniżej ok. 1100×650) – tekst może być nieczytelny albo panel dolny przewijany; liczby skali pasków, wskaźnika „H”, mapy i okien – ILUSTRACYJNE.

## P12 część 2 – kolory placu i poprawki ekranu (31.12.2026)

Uruchomienie jak w części 1; obszar „Obszar szkoleniowy (pachołki)”.

**Przed testem:** przeglądarka, w której symulator był już używany, ma zapisany profil (zwykle „Mini4”) i on zostaje. Żeby zobaczyć ustawienia pierwszego uruchomienia – okno incognito.

| Krok | Czynność | Oczekiwany wynik |
|---|---|---|
| K-1 | Na ziemi, kamera „Gimbal (z drona)”. | Niebo od błękitu do jasnego horyzontu; trawa w łagodnych plamach; jasna, delikatna siatka bez ciemnych linii; drzewa (różne kształty i wysokości) na horyzoncie; napisy K1–K6 białe na ciemnym tle, K5 i K6 rozdzielone; lądowisko pomarańczowe z białą obwódką i H; pachołki z białymi pasami. |
| K-2 | Start, obrót o 360° (A/D), potem lot daleko (kilkadziesiąt – kilkaset metrów). | Drzewa dookoła, bez szwu; nie przybliżają się i nie da się przez nie przelecieć; pachołki i dron zawsze przed nimi. Bez migotania trawy i siatki w oddali, bez widocznych powtórzeń. |
| K-3 | Obrót kamerą w stronę N, E, S, W; kamery „Pilot” i „Obserwator”; małe okno. | Litery N/E/S/W czytelne nad drzewami; w małym oknie ten sam wygląd i drzewa na miejscu. |
| K-4 | Wznieś się powyżej 100 m, potem ponad 120 m. | Poniżej 100 m brak czerwonej płaszczyzny; powyżej 100 m widoczna; powyżej 120 m ostrzeżenie o wysokości jak dotąd. Drzewa i horyzont wyglądają sensownie z góry. |
| K-5 | Na ziemi R / F (gimbal w dół i w górę). | Kamera nigdy pod trawą ani pod lądowiskiem. |
| K-6 | Obszar testowy i obszar 1. | Wygląd jak dotąd (w testowym kamera gimbala na ziemi teraz nad powierzchnią). |
| K-7 | Czas ładowania i płynność po wyborze obszaru szkoleniowego. | Bez wyraźnego zacięcia; płynność jak dotąd (tekstury rysowane przy każdym wyborze obszaru). |

**Znane ograniczenia P12 część 2:** wygląd sprawdzony tylko testami i rachunkiem, **nie w przeglądarce**; wszystkie barwy i wymiary ILUSTRACYJNE; drzewa to płaskie sylwetki w tle (bez cieni, przy locie nie zmieniają wielkości); z dużej wysokości widać, że stoją w pierścieniu wokół kamery; z bliska trawa jest rozmyta (ok. 25 cm na piksel tekstury).

## P12 część 3 – ekran, rozruch drążkami, dźwięk (31.12.2026)

### Ekran (część 3a) – klawiatura, obszar szkoleniowy

| Krok | Czynność | Oczekiwany wynik |
|---|---|---|
| S-1 | Okno ok. 1288×708. Na ziemi M kilka razy. | Obraz, telemetria, kafelki, mapa placu i pachołki **nie zmieniają wielkości**; panel dolny wysuwa się na wierzch, a telemetria, mapa, małe okno i napis źródła przesuwają się nad niego. Obraz w małym oknie dokładnie w ramce. |
| S-2 | „Ustawienia” (panel boczny otwarty), potem ⟩. | Panel pod paskiem stanu i nad panelem dolnym; może zasłonić prawe kafelki i małe okno; pasek, telemetria i komunikaty odsłonięte. |
| S-3 | S-1 i S-2 przy 1280×720, 1440×900, 1920×1080. | Napisy (nie „ściśnięte”) mieszczą się w kafelkach i na pasku; nic ważnego się nie nakłada. |
| S-4 | C kilka razy. | „SZEROKI 1,0×” nad obrazem i celownik tylko w „Gimbal (z drona)”; w „Pilot (z ziemi)” małe okno ma podpis „Widok z gimbala”, w pozostałych „Widok pilota z ziemi”. |

**Znane ograniczenia 3a:** sprawdzone tylko testami i rachunkiem, **nie w przeglądarce**; w oknach węższych niż ok. 1200 px przy otwartym panelu bocznym telemetria przesuwa się w lewo i może zachodzić na mapę placu.

### Rozruch i dźwięk (część 3b) – klawiatura

| Krok | Czynność | Oczekiwany wynik |
|---|---|---|
| R-K1 | Obszar szkoleniowy, źródło „Klawiatura”, na ziemi. | Pasek „Na ziemi …” jak dotąd, bez podpowiedzi rozruchu; śmigła stoją (widać łopaty), cisza. |
| R-K2 | Kliknij w scenę, przytrzymaj **W**. | Start bez kombinacji; śmigła się rozkręcają; dźwięk narasta, ton i głośność rosną z gazem i prędkością. |
| R-K3 | **S** do przyziemienia. | Śmigła płynnie stają, dźwięk cichnie. |
| R-K4 | Start, potem przełącz kartę i wróć; potem „Reset na punkt startu”; potem uderz w pachołek. | W tle cisza, po powrocie dźwięk wraca; po resecie i po rozbiciu cisza. |
| R-K5 | Suwak „Dźwięk” w panelu dolnym: 0, 100, odśwież stronę. | 0 – cisza; wartość zapamiętana; po odświeżeniu dźwięk dopiero po kliknięciu lub klawiszu. |
| R-K6 | `__sim.scenariusz.uruchom('P5-7a')` (obszar 1). | Scenariusz startuje bez kombinacji. |

### Rozruch i dźwięk (część 3b) – pilot USB RC-N1

| Krok | Czynność | Oczekiwany wynik |
|---|---|---|
| R-P1 | Źródło „Pilot USB”, „Połącz”, obszar szkoleniowy, na ziemi. Kliknij raz w scenę (włącza dźwięk). | Pasek „Silniki wyłączone”, nad obrazem „Rozruch: oba drążki w dół i do środka, przytrzymaj”. |
| R-P2 | Sam lewy drążek (gaz) w górę. | Dron nie startuje; kropka na podglądzie drążków w górze. |
| R-P3 | Oba drążki w dół i do środka przez ok. 1 s; w innej próbie – w dół i na zewnątrz. | „Trzymaj drążki…” z rosnącym paskiem, potem zielone „Silniki włączone – gaz w górę”; śmigła i dźwięk (bieg jałowy). |
| R-P4 | Puść drążki w trakcie przytrzymania (przed upływem 1 s). | Pasek postępu wraca do zera, silniki stoją. |
| R-P5 | Po rozruchu puść drążki, gaz w górę, lot, lądowanie; po przyziemieniu od razu puść gaz. | Start gazem; lot bez różnic; po lądowaniu silniki pracują; ponowny start bez kombinacji. |
| R-P6 | Na ziemi gaz do końca w dół przez ok. 1 s. | Silniki stają (płynnie), „Silniki wyłączone”; trzymanie dalej nie włącza ich z powrotem. |
| R-P7 | Po rozruchu: (a) „Reset”, (b) zmiana źródła na klawiaturę i z powrotem, (c) „Rozłącz” albo odłączenie kabla na ziemi i ponowne połączenie, (d) rozbicie. | Za każdym razem silniki wyłączone i potrzebny nowy rozruch. |
| R-P8 | Lot po rozruchu, „Reset”, w konsoli `copy(__sim.logJson(0))`, odtworzenie jak w kroku 14. | Skróty zgodne. |

**Stan (31.12.2026):** test ręczny na pilocie USB zaliczony (Wojtek): gimbal w trybie „prędkość” płynny, sam gaz nie uruchamia silników, rozruch drążkami działa.

**Znane ograniczenia 3b:** poza punktami wyżej sprawdzone tylko testami (bez osobnego potwierdzenia m.in. dźwięk, obraz śmigieł, pasek postępu, zatrzymanie silników); próg 60 %, czasy 1 s, brzmienie i obroty ILUSTRACYJNE; przycisk pada nie włącza dźwięku (wymóg przeglądarki – potrzebne kliknięcie albo klawisz); rozłączenie kontrolera w locie – od części 4 (sekcja niżej).

## P12 część 4 – panel dolny, rozłączenie kontrolera, porządki (31.12.2026)

Obszar szkoleniowy. Panel otwierasz i zamykasz klawiszem **M**, kamerę zmieniasz klawiszem **C**.

| Krok | Czynność | Oczekiwany wynik |
|---|---|---|
| A-1 | Okno 1280×720, potem 1440×900 i 1920×1080; panel dolny otwarty. | Trzy grupy: „Ćwiczenie” (lista, „Opis i wynik”, „Reset”), dwa drążki („Gaz i obrót”, „Przód/tył i boki”), „Widok i dźwięk” („Kamera: … ›”, „Dźwięk”, „Ustawienia”). Nic na siebie nie nachodzi, bez przewijania; środek pary drążków dokładnie pod kompasem. |
| A-2 | „Ustawienia” (panel boczny), potem ⟩. | Drążki przesuwają się razem z telemetrią i zostają pod kompasem. |
| A-3 | C przez wszystkie kamery; lista „Ćwiczenie”, „Reset”. | Przycisk pokazuje nazwę kamery; lista i przyciski działają jak dotąd. |
| B-1 | Panel boczny otwarty w oknie 1280×720. | Nic nie przebija przez panel; prawe kafelki i małe okno znikają, reszta nie zmienia wielkości; mapa placu widoczna. Po ⟩ wszystko wraca. |
| B-2 | To samo w oknie ok. 1100×750; także zmiana rozmiaru okna przy otwartym panelu. | Mapa placu znika, telemetria na nic nie zachodzi; po ⟩ mapa wraca i się rysuje. |
| C-1 | Pilot USB: rozruch, start, w locie z wychylonym drążkiem **wypnij kabel**. | Dron hamuje do zawisu, komunikat „Kontroler rozłączony – dron w zawisie. …”, gimbal i zoom stoją. |
| C-2 | Trzymając drążek wychylony, podłącz kabel (połączenie samo albo „Ponownie” / „Połącz”). | Zawis i komunikat zostają. |
| C-3 | Ustaw oba drążki na środku. | Komunikat znika, sterowanie działa. |
| C-4 | Powtórz C-1, potem „Reset”; osobno: zmień źródło na klawiaturę. | Komunikat znika; po resecie silniki wyłączone, na klawiaturze można sterować. |
| C-5 | Na ziemi z włączonymi silnikami wypnij kabel. | Silniki stają, bez komunikatu o zawisie. |
| D-1 | Panel „Ustawienia”. | Nie ma sekcji „Gimbal”; kółko gimbala działa w tempie jak dotąd (zmienia kąt, puszczone – kąt zostaje). |

**Wynik (31.12.2026, Wojtek, Chrome, pilot USB):** ekran sprawdzony; po wyjęciu kabla w locie dron zawisa i jest komunikat. Po ponownym włożeniu kabla macOS nie widzi portu, dopóki kontroler nie zostanie wyłączony i włączony; po restarcie port wraca, a po ręcznym wyborze portu wraca sterowanie.

**Znane ograniczenia P12 część 4:** rozłączenie pada sprawdzone tylko na padzie symulowanym (brak pada); próg 0,15 ILUSTRACYJNY; zoom z ekranu i klawiszy Z / X działa także przy rozłączonym kontrolerze.

### Poprawka łączenia pilota USB (31.12.2026)

| Krok | Czynność | Oczekiwany wynik |
|---|---|---|
| L-1 | Pilot USB połączony, start. W locie z wychylonym drążkiem wypnij kabel. | Zawis; „Kontroler rozłączony – dron w zawisie. Podłącz kabel, wyłącz i włącz kontroler, ustaw drążki na środku”. |
| L-2 | Włóż kabel, wyłącz i włącz kontroler. Niczego nie klikaj. | Po starcie kontrolera status „łączenie…”, potem „połączony”; drążki na środek – komunikat znika, sterowanie działa. |
| L-3 | Jeśli zostaje „rozłączony”: zapisz tekst statusu, potem „Ponownie”, a gdy nie pomoże – „Połącz”. | Zapisz, który krok przywrócił sterowanie. |
| L-4 | „Rozłącz”, potem wyłącz i włącz kontroler. | Zostaje „niepołączony”. „Ponownie” łączy. |
| L-5 | „Połącz” i wybierz **drugi** port (bez drążków). | Po ok. 1,5 s „połączony, brak danych z drążków – wybierz drugi port”; „Połącz” i właściwy port – tekst znika. |
| L-6 | W trakcie „łączenie…” naciśnij „Rozłącz”. | Próba przerwana, „niepołączony”. |

**Wynik (31.12.2026, Wojtek, pilot USB):** L-1 i L-2 OK – po wyjęciu kabla w locie i restarcie kontrolera symulator połączył się sam, sterowanie wróciło po ustawieniu drążków na środku; L-5 OK – zły port pokazuje „połączony, brak danych z drążków – wybierz drugi port”. **L-3, L-4 i L-6 – niesprawdzone.**

**Znane ograniczenia poprawki:** L-3, L-4 i L-6 sprawdzone tylko testami na udawanym porcie; samoczynnie próbowane są tylko porty, na które przeglądarka ma już zgodę (wybrane kiedyś przez „Połącz”); jeśli kontroler po włączeniu odpowiada później niż 1,5 s, próba się nie uda – wtedy „Ponownie”; strona testu wejścia ma w trakcie próby nieaktywne „Połącz” i „Rozłącz”.

## P17 etap 6 – „Wskazówki” (31.12.2026)

Obszar szkoleniowy, profil „4T”. Przełącznik: przycisk „Wskazówki: …” na panelu dolnym, klawisz **N** albo pole „Wskazówki” w panelu ćwiczenia. Klawiatura: W/S – gaz, A/D – obrót, strzałki – ruch, 1 i T – niska prędkość. Automaty sprawdzają teksty, geometrię i dziennik.

**Wynik 01.01.2027 (Wojtek, Chrome): N-1, N-2, N-3, N-4, N-6 – zaliczone** (lot na pilocie USB: ćw. 7, kategoria szczególna, profil „4T”, oba przebiegi, „Tor ukończony”, wiersz prędkości w wyniku, przełączanie klawiszem N w locie). **N-5, N-7, N-8 i N-9 – niesprawdzone ręcznie.**

| Krok | Czynność | Oczekiwany wynik |
|---|---|---|
| N-1 | Okno 1280×720, potem 1920×1080. Lot swobodny, potem ćwiczenie 7. | W locie swobodnym przycisk nieaktywny. W ćw. 7 „Wskazówki: włączone”; nic na panelu dolnym nie nachodzi i nie przewija się, drążki pod kompasem, wysokość panelu jak dotąd. Obszar testowy – przycisk nieaktywny. |
| N-2 | Ćw. 7 ze wskazówkami, na ziemi. | Na trawie żółty okrąg wokół K5 ze strzałkami (przeciwnie do ruchu wskazówek zegara) i błękitny punkt początkowy od strony pilota; to samo na mapie placu. Pod wskaźnikiem kamery „Wystartuj i leć do punktu początkowego”. Oceń, czy linię dobrze widać z kamer „Gimbal”, „Pilot” i z góry. |
| N-3 | Start, dolot do punktu, zawis na złej wysokości, potem na 2 m; cały pierwszy okrąg. | „Leć do punktu początkowego – X m” (odległość maleje, tekst nie miga) → „Ustaw wysokość 2 m” → „Zatrzymaj się na 1 s” → „Leć po okręgu przeciwnie do ruchu wskazówek zegara, przodem do K5” → po okręgu „Przebieg 1 ukończony. Wróć do punktu początkowego i zatrzymaj się”, strzałki zmieniają kierunek. |
| N-4 | Zatrzymaj się w punkcie, drugi okrąg, lądowanie. | „Leć po okręgu zgodnie z ruchem wskazówek zegara, przodem do K5” → „Tor ukończony – wyląduj”, linia znika; po lądowaniu brak podpowiedzi; w „Opis i wynik” – „Lot ze wskazówkami”. |
| N-5 | „Reset”, **N** (wyłącz), ten sam lot. | Brak linii, punktu, strzałek i podpowiedzi (pachołki, podpisy, mapa zostają); „Lot bez wskazówek”. Po „Reset” i odświeżeniu strony przycisk nadal „wyłączone”. |
| N-6 | Ćw. 7, wskazówki wyłączone; start, w locie **N**, potem znów **N**; wyląduj. | Linia i tekst pojawiają się i znikają od razu, lot bez resetu i bez skoku; wynik „Lot ze wskazówkami”. Pole „Wskazówki” w panelu ćwiczenia zgodne z przyciskiem. |
| N-7 | Włącz wskazówki, ćw. 1. | Kwadrat ze strzałkami, różowe okręgi w K4, K3, K2 (zatrzymania), punkt początkowy w K1; po zawisie „Leć po torze: K1→K4→K3→K2→K1”. |
| N-8 | Ćw. 9: przelot 1, powrót do K1, w przelocie 2 naciśnij **N**; osobno drugi lot bez naciskania. W konsoli `copy(__sim.logJson(0))`. | Po przelocie 1 linia znika, przycisk „wyłączone”, tekst o powrocie do startu; po starcie przelotu 2 bez podpowiedzi. **N** pokazuje linię przelotu 2. W dzienniku `meta.exercise.ocena`: `wskazowki`, `nakladkaPrzelot2` = `true` (z **N**) albo `false` (bez). |
| N-9 | Ćw. 1 ze wskazówkami: start, zawis w K1, wyląduj przed końcem toru; na pilocie USB zatrzymaj też silniki. | „Koniec oceny – naciśnij Reset” do resetu (na pilocie USB razem z podpowiedzią rozruchu), linia toru znika. Po **N** (wyłącz) tekst znika. Po „Reset” wraca „Wystartuj i leć do punktu początkowego” (na pilocie USB – po rozruchu). |

Dodatkowo (jeśli jest pad albo pilot USB): na ziemi przy wyłączonych silnikach i po rozłączeniu w locie widać komunikat rozruchu / rozłączenia, bez podpowiedzi (wyjątek: „Koniec oceny – naciśnij Reset” obok rozruchu).

## Serwer i logowanie kursantów (01.01.2027)

Paczka kursowa i serwer lokalny. Kroki używają osobnego katalogu danych `~/dron-sym-test-dane`, nie `server-dane/`. Adres wpisuj dokładnie jako `localhost`, nie `127.0.0.1` – inaczej serwer odrzuci logowanie. Automaty sprawdzają kody, blokadę, sesje, role, nagłówki i zawartość paczki; w Chrome bez okna przeszły 01.01.2027: logowanie, start i lądowanie klawiaturą, wygaśnięcie sesji w locie, wylogowanie – bez błędów CSP.

[MacBook-terminal] – przygotowanie i konta (S-1)
```bash
cd ~/dev/sym_temp/dron-sym
export DRONSYM_DANE=~/dron-sym-test-dane
npm run build:kurs
npm run konta -- utworz
npm run konta -- haslo-instruktora
npm run serwer
```

| Krok | Czynność | Oczekiwany wynik |
|---|---|---|
| S-1 | Polecenia wyżej; zapisz kody. | 5 kodów w postaci XXXX-XXXX, raz. Wpisywanego hasła nie widać; hasło krótsze niż 12 znaków albo różne powtórzenie – odmowa. Serwer podaje adres <http://localhost:8787>. |
| S-2 | Chrome: otwórz <http://localhost:8787/>, zaloguj „Kursant 1” samą klawiaturą (Tab, strzałki, Enter). | Najpierw strona logowania, potem symulator z obszarem szkoleniowym. Na liście „Obszar” tylko ten obszar; brak odnośnika do testu wejścia. W konsoli (Cmd+Opt+J) brak błędów „Content Security Policy”. |
| S-3 | Panel dolny, grupa „Konto”: nazwa i „Wyloguj” (od 01.01.2027; wcześniej panel boczny). Wystartuj (źródło „Klawiatura” albo pilot), otwórz panel klawiszem M, sprawdź przycisk, wyląduj, wyloguj. | W locie „Wyloguj” nieaktywne, na ziemi aktywne. Po wylogowaniu strona logowania; „Wstecz” nie otwiera symulatora. |
| S-4 | Otwórz adresy `/?obszar=przybyslawice` i `/instruktor` jako kursant. | Nadal obszar szkoleniowy; `/instruktor` – „Brak dostępu.”. |
| S-5 | Zaloguj „Kursant 2” w zwykłym oknie, potem tego samego kursanta w oknie prywatnym. Odśwież pierwsze okno. | Pierwsze okno wraca do logowania. Lot trwający w pierwszym oknie nie jest przerywany przed odświeżeniem. |
| S-6 | 5 razy zły kod dla „Kursant 3”, potem od razu dobry; odczekaj minutę i wpisz dobry. | Zawsze ten sam komunikat; dobry kod działa dopiero po minucie. „Kursant 4” loguje się w tym czasie normalnie. |
| S-7 | Zaloguj „Instruktor”. | Strona „Instruktor”, lista 5 kursantów (stan odświeża się do 15 s), odnośnik do symulatora, „Wyloguj”. |
| S-8 | Pilot USB RC-N1 w <http://localhost:8787/>: źródło „Pilot USB”, „Połącz”, rozruch drążkami, krótki lot, wylogowanie. | Okno wyboru portu otwiera się, drążki i gimbal działają jak w `npm run dev` (kalibracja domyślna – paczka nie ma strony kalibracji). |

**Wynik (01.01.2027, Wojtek):** logowanie instruktora i kursanta – OK; S-8 – OK (RC-N1 pod adresem lokalnego serwera, kalibracja domyślna). Pozostałe kroki S – niesprawdzone (nie są zaliczone).

### RC-N1 domyślnie, zmiana portu, konto na panelu dolnym (01.01.2027)

Przed testem: `npm run build:kurs` i ponowne uruchomienie serwera (polecenia wyżej, bez `konta`, jeśli konta już są). W automatach (testy i Chrome bez okna, 01.01.2027): źródło domyślne i `meta.controller`, wskazówka o połączeniu, blokady w locie, „Panel instruktora” tylko dla instruktora, układ panelu dolnego przy 1100, 1280, 1440 i 1920 px, brak błędów CSP. Okna wyboru portu i pilota automat nie sprawdza.

| Krok | Czynność | Oczekiwany wynik |
|---|---|---|
| S-9 | Okno prywatne (bez zapisanych ustawień), zaloguj kursanta. | Źródło „Pilot USB (Web Serial)”; nad obrazem „Podłącz pilota USB: Ustawienia → Połącz” zamiast podpowiedzi rozruchu. |
| S-10 | „Ustawienia” → „Połącz” i właściwy port. | Wskazówkę zastępuje „Rozruch: oba drążki w dół i do środka, przytrzymaj”. |
| S-11 | Wybierz „Klawiatura”, odśwież stronę. Potem wróć do „Pilot USB”. | Po odświeżeniu zostaje „Klawiatura”. |
| S-12 | Pilot połączony: „Zmień port”, w oknie „Anuluj”. | Status „połączony”, drążki działają bez przerwy. |
| S-13 | „Zmień port” i drugi port pilota; potem znów „Zmień port” i właściwy. | Po drugim porcie „połączony, brak danych z drążków – wybierz drugi port”; po właściwym drążki działają. |
| S-14 | Start, w locie otwórz panel (M) i „Ustawienia”. | „Zmień port”, „Wyloguj” (i u instruktora „Panel instruktora”) nieaktywne. |
| S-15 | Podpowiedź pod przyciskami połączenia. | Na macOS: „… kończący się cyfrą 3, nie 5”; na Windows: „USB VCOM For Protocol” (nazwy portów w Windows – niesprawdzone na sprzęcie). |
| S-16 | Każda z 3 sztuk RC-N1, zwłaszcza dwie nowe: zapisz nazwy obu portów i ten, z którego przychodzą drążki. | Działa port kończący się cyfrą 3 (wniosek z [pilot-rcn1.md](wiedza/pilot-rcn1.md) – do potwierdzenia). |
| S-17 | Zaloguj „Instruktor”, „Otwórz symulator”, na ziemi „Panel instruktora” na panelu dolnym. | Strona „Instruktor” w tej samej karcie. U kursanta przycisku nie ma. |

**Wynik (01.01.2027, Wojtek):** S-10, S-12 i S-17 – zaliczone („Konto”, „Panel instruktora”, „Zmień port → Anuluj”). S-9, S-11, S-13…S-16 – niesprawdzone.

### Mniejsza telemetria i zły port nad obrazem (01.01.2027)

Przed testem jak wyżej (`npm run build:kurs` i ponowne uruchomienie serwera) albo `npm run dev`. Klawiatura: W / S – gaz, C – kamera, M – panel dolny. W automatach (testy i Chrome bez okna, 01.01.2027): okna 1280×650, 1440×900 i 1920×1080, obie kamery, ziemia i lot, panel dolny i boczny – bez nakładania na napis źródła, mapę i małe okno; najmniejszy tekst 11 px; brak błędów CSP. Czytelności podczas manewrowania i komunikatu o złym porcie z prawdziwym pilotem automat nie sprawdza.

| Krok | Czynność | Oczekiwany wynik |
|---|---|---|
| T-1 | Na ziemi, kamera „Gimbal (z drona)”, panel dolny otwarty i zamknięty (M). | Telemetria mniejsza, bez ciemnego tła pod blokiem; widoczne małe opisy („prędkość pozioma, m/s” itd.); blok tuż nad napisem „Źródło danych” (jeśli jest), bez nachodzenia; środek kompasu w linii ze środkiem pary drążków. |
| T-2 | Start (W), w locie; panel dolny zamknięty i otwarty (M). | Małe opisy znikają, zostają SPD, ALT, VS, D, WS, AMSL; dół bloku w tym samym miejscu. Po wylądowaniu opisy wracają. |
| T-3 | Kamera „Pilot (z ziemi)” (C), na ziemi i w locie. | Jak T-1 i T-2; małe okno i mapa placu nie nachodzą na telemetrię. |
| T-4 | Przelot i zawis nad trawą, na tle nieba oraz nad pomarańczowym i białym polem lądowiska (kamera z drona, gimbal w dół). | Cyfry, litery, podziałka kompasu, strzałka i „H” czytelne na każdym tle; przez tarczę kompasu i między napisami widać obraz. |
| T-5 | Ocena przy precyzyjnym manewrowaniu (np. ćwiczenie z pachołkami), okno w rozmiarze używanym na kursie. | Do oceny Wojtka: rozmiar i położenie. Poprawka rozmiaru to jedna liczba `--hud-k` w `src/sim/sim.css`. |
| T-6 | Pilot USB, na ziemi: „Ustawienia” → „Zmień port”, wybierz drugi port pilota; potem właściwy. | Po ok. chwili nad obrazem „Brak danych z drążków: Ustawienia → Zmień port” (zamiast podpowiedzi rozruchu); po właściwym porcie wraca „Rozruch: …”. W locie komunikatu nie ma. |
| T-7 | Kompas: kurs 000, potem obrót (A / D) np. na 045; okno w rozmiarze używanym na kursie. | Na tarczy tylko N, E, S, W (bez liczb), kreski co 10° i dłuższe co 30°; litery obracają się z tarczą; nad tarczą kurs w stopniach. |

Wynik z 01.01.2027 (Wojtek): **telemetria OK** – lot próbny z RC-N1, skala 0,7.

Koniec testu: Ctrl+C w oknie serwera („Serwer zatrzymany.”). Katalog `~/dron-sym-test-dane` możesz potem usunąć.

## Zajęcia i blokada wskazówek (01.01.2027)

Przed testem zatrzymaj działający serwer (Ctrl+C w jego oknie) – stary nie zna zajęć i trzyma w pamięci starą paczkę. Konta z wcześniejszych testów zostają.

[MacBook-terminal] – nowa paczka i serwer
```bash
cd ~/dev/sym_temp/dron-sym
export DRONSYM_DANE=~/dron-sym-test-dane   # pomiń, jeśli używasz server-dane/
npm run build:kurs
npm run serwer
```

Dwa okna: instruktor w zwykłym, kursant w prywatnym. Klawiatura: W / S – gaz, N – wskazówki, M – panel dolny. Źródło „Klawiatura” albo „Pilot USB”.

| Krok | Czynność | Oczekiwany wynik |
|---|---|---|
| Z-K1 | Zaloguj „Instruktor”. | Nad listą kursantów: „Zajęcia zamknięte”, „Otwórz zajęcia”, „Wskazówki: dozwolone”, „Zablokuj wskazówki”. |
| Z-K2 | Zaloguj „Kursant 1”, wybierz ćw. 1, spróbuj wystartować (W; na pilocie USB rozruch drążkami). | „Zajęcia zamknięte – poczekaj na instruktora” zamiast podpowiedzi rozruchu i wskazówek; brak startu; silniki się nie włączają. Lista ćwiczeń, „Ustawienia”, „Połącz” i „Zmień port” działają. |
| Z-K3 | Instruktor: „Otwórz zajęcia” samą klawiaturą (Tab, Enter). Nie odświeżaj okna kursanta. | Godziny otwarcia i samoczynnego zamknięcia (12 h później). U kursanta komunikat znika w ciągu ok. 5 s; start działa. |
| Z-K4 | Kursant w locie; instruktor: „Zamknij zajęcia”. | Lot trwa bez zmian i bez komunikatu. Po wylądowaniu od razu komunikat, następny start zablokowany (także po „Reset”), pracujące silniki gasną. |
| Z-K5 | Instruktor: „Otwórz zajęcia”, potem „Zablokuj wskazówki”. Kursant stoi na ziemi przed startem. | W ciągu ok. 5 s znikają tor, strzałki, punkt początkowy i podpowiedzi (także na mapie); przycisk „Wskazówki zablokowane” (pełny tekst w dymku), pole w panelu i N nie działają. Po locie wynik „Lot bez wskazówek”. |
| Z-K6 | Instruktor: „Dozwól wskazówki”; kursant startuje i w locie instruktor znów blokuje. Potem kursant ląduje i naciska „Reset”. | W tej sesji wskazówki zostają (także po lądowaniu); po „Reset” są zablokowane. Po zdjęciu blokady wraca własny wybór kursanta (np. wyłączone zostają wyłączone). |
| Z-K7 | Ćw. 9 przy zablokowanych wskazówkach: przelot 1, powrót do K1. | Bez tekstu o powrocie i bez linii; N nie działa także w przelocie 2. |
| Z-K8 | Przy otwartych zajęciach zatrzymaj serwer (Ctrl+C), odczekaj 10 s, uruchom ponownie. U instruktora przy zatrzymanym serwerze naciśnij przycisk zajęć. | U kursanta nic się nie zmienia; u instruktora komunikat „Nie udało się zmienić stanu zajęć…”, stan bez zmian. Po uruchomieniu stan zajęć i blokady jak przed zatrzymaniem. |
| Z-K9 | Przy otwartym oknie kursanta zaloguj „Kursant 1” jeszcze raz w innej przeglądarce. | W starym oknie w ciągu ok. 5 s na ziemi „Sesja wygasła – wyloguj się i zaloguj ponownie”, brak startu; „Wyloguj” prowadzi do logowania. |
| Z-K10 | Instruktor przy zamkniętych zajęciach i zablokowanych wskazówkach: „Otwórz symulator”, ćw. 1, start. | Bez komunikatu, start możliwy, wskazówki działają. |

**Wynik (Wojtek, 01.01.2027, Chrome, RC-N1, instruktor i kursant w dwóch oknach na jednym Macu): zajęcia OK.**

| Krok | Stan | Co obejmował test |
|---|---|---|
| Z-K2 | zaliczony | brak startu przy zamkniętych zajęciach |
| Z-K3 | zaliczony | otwarcie zajęć bez odświeżania strony kursanta |
| Z-K4 | zaliczony | zamknięcie w locie bez wpływu na lot, po lądowaniu blokada kolejnego startu |
| Z-K6 | zaliczony | blokada wskazówek w locie bez wpływu na lot, po „Reset” zablokowane, po zdjęciu blokady przywrócone |
| Z-K1, Z-K5, Z-K7…Z-K10 | niesprawdzone ręcznie | – |

**Znane ograniczenia:** blokada działa po stronie przeglądarki (konsola pozwala ją obejść); gdy sieć padnie po otwarciu zajęć, kursant może dalej startować mimo późniejszego zamknięcia; strona instruktora pokazuje samoczynne zamknięcie z opóźnieniem do 15 s; zablokowane wskazówki nie ukrywają schematu trasy w panelu ćwiczenia (ćw. 9).

## Tryby zajęć i wyniki lotów (01.01.2027)

Przed testem zatrzymaj działający serwer (Ctrl+C w jego oknie). Baza przebuduje się sama przy pierwszym uruchomieniu; konta zostają. Kopia katalogu danych przed pierwszym uruchomieniem pozwala wrócić do starszej wersji.

[MacBook-terminal] – kopia danych, nowa paczka i serwer
```bash
cd ~/dev/sym_temp/dron-sym
export DRONSYM_DANE=~/dron-sym-test-dane   # pomiń, jeśli używasz server-dane/
cp -R ~/dron-sym-test-dane ~/dron-sym-test-dane-kopia   # przy server-dane/ skopiuj ten katalog
npm run build:kurs
npm run serwer
```

Dwa okna: instruktor w zwykłym, kursant w prywatnym (W-7 i W-8 – kursant w zwykłym oknie drugiej przeglądarki, bo okno prywatne po zamknięciu kasuje kolejkę). Klawiatura: W / S – gaz, M – panel dolny.

| Krok | Czynność | Oczekiwany wynik |
|---|---|---|
| W-1 | Zaloguj „Instruktor” na starej bazie. | Konta i hasło działają. Tryb „Szkolenie z wynikami”, „Nie było jeszcze zajęć z wynikami.” (gdy zajęcia trwały przed aktualizacją – nadal trwają i są na liście). |
| W-2 | Samą klawiaturą (Tab, strzałki, Enter) otwórz zajęcia w trybie z wynikami. Spróbuj zmienić tryb. | Po otwarciu wybór trybu nieaktywny, dopisek „Tryb można zmienić po zamknięciu zajęć.”. |
| W-3 | „Kursant 1”, ćw. 1: panel dolny, potem zakładka „Ćwiczenie”. | W grupie „Konto” „Wyniki lotów widzi instruktor”. Bez „Uwagi/spostrzeżenia instruktora” i „Ocena instruktora”. |
| W-4 | Przeleć tor ćw. 1, wyląduj, **nie** naciskaj „Reset”. Instruktor: wybierz kursanta 1, potem lot. | W ciągu ok. 15 s (albo od razu po kliknięciu) lot na liście; tabela miar taka sama jak u kursanta. |
| W-5 | Wystartuj i wyląduj jeszcze raz, naciśnij „Reset”. | Nadal jeden wpis: „Liczba startów” 2, „Koniec sesji” – Reset. |
| W-6 | Lot swobodny; potem rozbicie o pachołek w ćw. 1. | Dwa nowe wpisy: „Lot swobodny – bez oceny.” i „Rozbicie: tak (K…)”. |
| W-7 | Zatrzymaj serwer (Ctrl+C), wyląduj, otwórz panel dolny. Odśwież stronę po ponownym uruchomieniu serwera. | „Wyniki do wysłania: 1”; po powrocie serwera wpis znika z panelu i jest u instruktora. |
| W-8 | Przy zatrzymanym serwerze, z niewysłanym lotem, naciśnij „Wyloguj”. | Po najwyżej 3 s „Niewysłane wyniki: 1. Zostają na tym komputerze.” i „Wyloguj mimo to”. Przy zatrzymanym serwerze ten przycisk da „Nie udało się wylogować…” – samo wylogowanie też wymaga serwera. |
| W-9 | Dwa konta na jednym komputerze: przy zatrzymanym serwerze kursant 1 ląduje i zamyka kartę. Uruchom serwer, zaloguj „Kursant 1” w **innej** przeglądarce (to kończy jego sesję w pierwszej). W pierwszej zaloguj „Kursant 2” i zrób lot. Potem w pierwszej zaloguj znów „Kursant 1”. | Po zalogowaniu kursanta 2 u instruktora jest tylko jego lot; lot kursanta 1 pojawia się dopiero po jego ponownym zalogowaniu i pod jego nazwą. |
| W-10 | Kursant w locie; instruktor zamyka zajęcia, wybiera „Trenażer” i otwiera. Kursant ląduje. | Lot trafia do poprzednich zajęć z wynikami. Po „Reset” napis „Trenażer – wyniki nie są zapisywane”. |
| W-11 | Trenażer: lot w ćw. 1, lądowanie, „Opis i wynik”. Panel instruktora. | Kursant widzi wynik z uwagą „Ocena automatyczna to wskazówka.”. U instruktora tylko lista kursantów, bez wyników. |
| W-12 | Zamknij zajęcia, wybierz „Szkolenie z wynikami”, zmień zajęcia na liście „Zajęcia z”. Laptop i tablet. | Wyniki wcześniejszych szkoleń są nadal dostępne, trenażera na liście nie ma. Układ bez przewijania w poziomie. |

**Wynik (Wojtek, 01.01.2027, Chrome, RC-N1, instruktor i kursant w dwóch oknach na jednym Macu): oba tryby OK.**

| Krok | Stan | Co obejmował test |
|---|---|---|
| W-4 | zaliczony | ćw. 7 (zamiast ćw. 1) zapisane po lądowaniu bez „Reset”, u instruktora ta sama tabela |
| W-6 | częściowo | rozbicie widoczne w wynikach; lot swobodny – niepotwierdzony |
| W-11 | częściowo | trenażer: brak wyników i brak zapisanego lotu; uwaga przy wyniku kursanta – niepotwierdzona |
| W-12 | częściowo | po powrocie do trybu z wynikami wcześniejsze loty są na miejscu; zmiana zajęć na liście i tablet – niepotwierdzone |
| W-1…W-3, W-5, W-7…W-10 | niesprawdzone ręcznie | wybór trybu przy zamkniętych zajęciach działa (część W-2); blokada wyboru przy otwartych i obsługa klawiaturą – niepotwierdzone |

**Znane ograniczenia:** godziny lotów pochodzą z zegara komputera kursanta; lot przerwany zamknięciem karty trafia na serwer dopiero po ponownym wejściu na to konto; wyczyszczenie danych przeglądarki kasuje niewysłane wyniki; kursant z dostępem do konsoli przeglądarki może wysłać zmyślony wynik na własne konto (serwer sprawdza kształt i zakres danych, nie przebieg lotu); zamknięcie i ponowne otwarcie zajęć w innym trybie w ciągu kilku sekund przed startem może dać przynależność do poprzednich zajęć (odczyt co 5 s); wyników nie można jeszcze usunąć ani pobrać.

## Sprawdź stanowisko – etap 1a (02.01.2027)

Strona `/stanowisko` w paczce kursowej, bez zapisu na serwerze. Przed testem zatrzymaj działający serwer (Ctrl+C w jego oknie); baza i konta bez zmian.

[MacBook-terminal]
```bash
cd ~/dev/sym_temp/dron-sym
npm run build:kurs
npm run serwer
```

| Krok | Czynność | Oczekiwany wynik |
|---|---|---|
| ST-1 | Bez logowania otwórz <http://localhost:8787/stanowisko>. | Strona logowania. |
| ST-2 | Zajęcia zamknięte. Zaloguj kursanta, na panelu dolnym (M) kliknij „Sprawdź stanowisko”. Powtórz jako instruktor. | Strona otwiera się dla obu ról, u góry nazwa konta. Część A: „Przeglądarka – dobrze” (system, Chrome albo Edge i numer wersji). Obie części „nie sprawdzono”. |
| ST-3 | Wystartuj (instruktor, klawiatura), otwórz panel (M). | „Sprawdź stanowisko” nieaktywne, dymek „Sprawdzanie stanowiska tylko na ziemi”; po lądowaniu aktywne. |
| ST-4 | Zwęź okno poniżej 1100 px, potem powiększ. | „do poprawy” i prośba o powiększenie; po powiększeniu od razu „dobrze”. Strona w wąskim oknie nadal czytelna. |
| ST-5 | „Odtwórz dźwięk” → „Nie słyszę”; jeszcze raz → „Słyszę”. | Ok. 3 s dźwięku drona, potem pytanie. „Nie słyszę” – podpowiedź i „do poprawy”; „Słyszę” – „dobrze”. |
| ST-6 | „Zmierz płynność”, nie ruszaj karty. | Ok. 10 s plac z pachołkami na całym oknie i mały drugi widok; potem średnia kl./s, czas 95% klatek i ocena. |
| ST-7 | „Zmierz płynność” i w trakcie zmień kartę; jeszcze raz i Esc. | „Pomiar nieważny – karta była w tle…”; „Pomiar przerwany.”. Pozycja „nie sprawdzono”. |
| ST-8 | Windows: pozycja „Sterownik kontrolera”, odnośnik, „Jeszcze nie”, „Zainstalowany”. Na Macu pozycji nie ma. | Odnośnik otwiera stronę producenta w nowej karcie. „Jeszcze nie” – „do poprawy”; „Zainstalowany” – „dobrze”. |
| ST-9 | Podłącz RC-N1. „Połącz” → anuluj okno; „Połącz” → zły port; „Połącz” → właściwy port. | „Nie wybrano portu…”; po ok. 1,5 s „Brak danych z drążków…”; „Kontroler połączony.”. |
| ST-10 | Połącz kontroler w symulatorze w drugiej karcie (albo otwórz DJI Assistant 2), na `/stanowisko` kliknij „Połącz”. | „Nie udało się otworzyć portu…”. Po zamknięciu drugiej karty „Połącz” działa. |
| ST-11 | Cały test: puszczone drążki, 8 kierunków, kółko do obu końców. Przy jednym kroku wychyl najpierw zły drążek. | Kroki zaliczają się po kolei, po każdym trzeba puścić drążki. Przy złym drążku „Wykryto: …”. Punkty ruszają się **w tę samą stronę co drążki** – jeśli nie, zapisz, która oś. |
| ST-12 | Odpowiedz na pytanie o ruch punktu. | Przed odpowiedzią „Zostało: odpowiedz na pytanie…”, po każdej odpowiedzi „gotowe”. W Windows sterownik potwierdza się sam. |
| ST-13 | „Zacznij od nowa”, po kilku krokach wyjmij kabel; włóż, wyłącz i włącz kontroler. | Test staje, komunikat o kablu. Po połączeniu „Dokończ test” i „Zacznij od nowa”; „Dokończ test” wraca do tego samego kroku. |
| ST-14 | Przy jednym kroku „Nie działa”, dokończ test. Potem „Inny kontroler”, podłącz drugą sztukę, „Połącz”. | „do poprawy” z nazwą kierunku. „Inny kontroler” czyści część B, część A zostaje. |
| ST-15 | Przy połączonym kontrolerze „Wróć do symulatora”, potem „Połącz” w „Ustawieniach”. Zrób test samą klawiaturą (Tab, spacja). | Symulator otwiera port bez odłączania kabla. Wszystkie przyciski i pytania dostępne z klawiatury, widoczna ramka fokusu. |

**Wynik (02.01.2027, Wojtek; Chrome na Macu, prawdziwy RC-N1, jedna sztuka):**

| Krok | Wynik | Uwagi |
|---|---|---|
| ST-5 | częściowo | dźwięk działa; odpowiedź „Nie słyszę” – niepotwierdzona |
| ST-6 | zaliczony | pomiar płynności działa |
| ST-9 | częściowo | połączenie przez właściwy port działa; anulowanie okna i zły port – niepotwierdzone |
| ST-11 | częściowo | cały test: 10 z 10 pozycji „dobrze”, bez „Nie działa”; kierunki drążków zgodne; komunikat „Wykryto: …” przy złym drążku – niepotwierdzony |
| ST-13 | częściowo | wyjęcie kabla w trakcie, wyłączenie i włączenie kontrolera, „Dokończ test” – działa; „Zacznij od nowa” – niepotwierdzone |
| ST-15 | częściowo | powrót do symulatora i „Połącz” bez wyjmowania kabla – działa; obsługa samą klawiaturą – niepotwierdzona |
| ST-1…ST-4, ST-7, ST-8, ST-10, ST-12, ST-14 | niesprawdzone ręcznie | m.in. Windows, Edge, zajęty port, „Inny kontroler” z drugą sztuką |

**Sprawdzone automatycznie (02.01.2027, Claude Code):** logika, serwer i build – testy; przebieg ST-1, ST-2, ST-4…ST-7, ST-9 i ST-11…ST-13, „Inny kontroler” oraz powrót do symulatora – Chrome bez okna na Macu z **symulowanym** kontrolerem i podstawionym Windows. Bez prawdziwego kontrolera, Edge, Windows i odsłuchu dźwięku.

**Znane ograniczenia:** wynik znika po odświeżeniu (zapis – etap 1b); pomiar obejmuje sam obraz, bez telemetrii i obliczeń lotu, więc w symulatorze może być trochę wolniej; przeglądarka podająca się za Chrome (np. Vivaldi) może być uznana za Chrome; strona nie odróżnia sztuk kontrolera – po przełożeniu kabla użyj „Inny kontroler”.

## Znane ograniczenia

- **Pilot USB (01.01.2027):** po wejściu na stronę nie łączy się sam – trzeba kliknąć „Połącz”; „Połącz” działa także w locie (po rozłączeniu) i pozwala wtedy wybrać inny port, „Zmień port” – tylko na ziemi; strona zaprojektowana pod panel dolny od 1100 px szerokości.
- **Paczka kursowa (01.01.2027):** bez kalibracji pilota USB – zawsze wartości domyślne (decyzja z 02.01.2027); po nowym `npm run build:kurs` serwer trzeba uruchomić ponownie; ustawienia symulatora (także źródło wejścia) zostają w przeglądarce stanowiska i są wspólne dla kolejnych kursantów; kto zna adres, może blokować logowanie na wybrane konto błędnymi próbami (limit jest na konto). Opis obszaru Przybysławice (nazwy, rozmiary, sumy) jest w kodzie JS paczki, same dane – nie.
- **Wskazówki (P17 etap 6):** po rozbiciu linia nieukończonego przebiegu zostaje do resetu; blokadę przez instruktora ma tylko paczka kursowa; wynik „brak danych o wskazówkach” dotyczy starszych dzienników (widać przy odtworzeniu w Node).

- **Uwagi instruktora (P17 etap 3):** są tylko w dzienniku w pamięci karty – odświeżenie strony kasuje dzienniki razem z uwagami (do P13). Zamknięcie karty zapisuje je do dziennika, który ginie razem ze stroną.
- **„Pokaż przelot wzorcowy” (P17 etap 3):** widoczny, nieaktywny – przelot wzorcowy w etapie 5.
- **Ocena ćwiczenia (P17 etap 4):** miary to wskazówka (decyduje instruktor); wszystkie liczby oceny – ILUSTRACYJNE (`src/training/cwiczenia.json`). Jedna próba na sesję – po przyziemieniu albo rozbiciu ocena stoi do resetu. Prędkość względem ziemi = prędkość pozioma; zatrzymanie = prędkość całkowita (z pionową) < 0,3 m/s; wolny przelot (< 0,3 m/s przez co najmniej 1 s) do 1 m od narożnika też zalicza zatrzymanie. Dzienniki z wersją miar 1 (przed poprawką) – przy odtworzeniu w Node ostrzeżenie zamiast porównania. Ocena instruktora i uwagi – tylko w dzienniku w pamięci karty (jak uwagi). Bez omówienia po locie (P14). Tabela wyniku nie zaokrągla w dzienniku – zaokrągla tylko widok.

- **Obszar szkoleniowy (P17 etap 2):** układ, wymiary pachołków, ich wygląd i kamery – ILUSTRACYJNE; podpisy K1–K6 – od 05.12.2026, rozmiar (0,8 m), krycie (0,6) i wysokość napisu ILUSTRACYJNE. Kolizja liczona z prostopadłościanem opisanym na pachołku – rozbicie może nastąpić tuż obok widocznego stożka.
- **Podpisy K5 i K6 z kamery „Pilot” (zaakceptowane, nie błąd):** napis K5 może częściowo zakrywać czubek pachołka K6; przy dronie powyżej ok. 1 m (napis K6 opuszczony) napis K5 zakrywa napis K6.
- **Czarna, postrzępiona krawędź lądowiska w obszarze testowym** – odłożona do P12 (decyzja Wojtka, 05.12.2026).
- **Kontakt z łagodnym stokiem przy dużej prędkości poziomej (decyzja Wojtka, 28.11.2026):** bez rozbicia liczy się tylko składowa prędkości wzdłuż normalnej; z zawisu 1,5 m AGL (scenariusz P5-10a) pełną prędkością dron „wjeżdża” po stoku. Do P9 – warunek na prędkość poziomą (styczną) przy kontakcie z terenem ([architektura-fizyki.md](architektura-fizyki.md), P9).
- **Scenariusze lotu (28.11.2026):** tylko z konsoli, tylko obszar 1 i profile z listy (`__sim.scenariusz.lista()`); skrót końcowy zgodny z Node tylko przy ziarnie 1, parametrach domyślnych, bez akcesoriów i **bez ruchu gimbala i zoomu**; rodzaj kontrolera w dzienniku – wybrane źródło wejścia (wartość `'scenariusz'` wymagałaby zmiany listy `CONTROLLERS` w `src/sim/core/flightLog.js` – pliku symulacji; nie zmieniono); wzmocnienia autopilota i wysokość przelotu 40 m – ILUSTRACYJNE. Po rozbiciu faza „2 s wychyleń drążków” (P5-9) woła model bezpośrednio – poza dziennikiem.
- **Kolizje (P5 etap 4A/4B, 27.11.2026):** po rozbiciu dron stoi zamrożony z komunikatem (tłumaczenie robocze, do zatwierdzenia) – wyjście tylko resetem (albo zmianą profilu, kategorii, obszaru – też nowa sesja). Progi uderzenia w teren ILUSTRACYJNE do P9. Przeszkody obszaru testowego w kolizjach jako prostopadłościany opisane na bryłach (walec, stożek korony – kolizja wcześniej niż w obrazie, po stronie bezpiecznej). Obszar z danych (4B): obiekt = prostopadłościan 1 × 1 m od NMT do NMPT tylko przy NMPT − NMT > 2 m (niższe – jak grunt), uskok między krawędzią kwadratu a płaszczyzną za nim nie jest ścianą. Lądowanie bez zwalniania – P9.

- **Lista „Obszar” (P5 etap 3B):** pierwszeństwo – adres, zapis, obszar testowy (wyżej); komunikat o braku plików – jeden wariant tekstu dla wszystkich przyczyn (brak pliku, zły rozmiar, błąd sieci, błąd budowy sceny); położenie komunikatów i napisu źródła sprawdzone z CSS i testami tekstowymi, **nie w przeglądarce** – do obejrzenia (P5-4, P5-5). Odcień terenu zmienia się z kątem patrzenia (zielony → lekko brązowy) – przypuszczalnie mipmapy i mgła; poprawa w P15 (wraz ze schematycznymi drzewami).

- **Tryb A** (ATTI): w P3 tylko nazwa i limity – bez dryfu i samoczynnego hamowania (P8). Limity A: „4T” – wartość S (**ILUSTRACYJNE**), „Mini4” – 12 / 5 / 5 m/s (**ILUSTRACYJNE**).
- **„4T” w trybie N** i **pion w trybie T** – brak danych w instrukcji i na stronie spec. (**do uzupełnienia**): w symulatorze wartość S z informacją w HUD.
- **Lądowanie bez zwalniania przy ziemi** (zgłoszenie z 22.11.2026): dron uderza w ziemię z pełną prędkością opadania („Mini4”, N: ok. 4,8 m/s) i staje w jednym kroku; brak twardego lądowania i rozbicia. Poprawa w P9 (przypadek bez zmian po P3).
- Model nie ma stanu silników – „na ziemi” oznacza zatrzymane silniki (stan silników osobno – P9). Od P12 części 3 stan silników dla pada i pilota USB jest w warstwie wejścia, poza modelem i dziennikiem.
- **Dziennik format 4 (P17 etap 1, 05.12.2026):** dzienniki formatu 1, 2 i 3 (także stare pliki w `~/lot-p3.json`, `~/lot-p4.json`, `~/lot-p5.json`) nie odtwarzają się – nagraj lot ponownie. Wzorzec `test/fixtures/dziennik-chrome.json` – format 4, Z-6 z 05.12.2026 (dawny wzorzec formatu 3 – `test/fixtures/dziennik-format3.json`, tylko test odrzucenia). Aplikacja liczy sumę SHA-256 pliku obiektów przed pierwszą sesją (Web Crypto) – wymaga bezpiecznego kontekstu (localhost albo HTTPS), także w obszarze testowym (znane ograniczenie, decyzja Wojtka 05.12.2026). DJI RC Plus 2 nie ma identyfikatora kontrolera (brak obsługi).
- **Dziennik lotu tylko w pamięci karty** (ostatnie 5 sesji z lotem, ILUSTRACYJNE) – ginie po odświeżeniu strony; dostęp tylko z konsoli (`__sim.logs`, `__sim.logJson(i)`). **Bez pobierania w interfejsie (P13) i bez odtwarzania w interfejsie (P14).**
- **Kontrola determinizmu odtwarzania** – test, nie funkcja interfejsu; sprawdzona tylko dla dzienników z **Chrome** (Safari i Firefox mogą liczyć funkcje matematyczne inaczej).
- Wybór kategorii i profilu to stary panel boczny (przeniesienie makiety – etap 6); ekran lotu – P12 część 1 (31.12.2026).
- **Zoom** (P4 etap 3): zoom ciągły 1–112× z przełączaniem obiektywów, progi i prędkość – **ILUSTRACYJNE** (do porównania na sprzęcie – bsp-4t.md, „Do sprawdzenia”, poz. 15; nazwa obiektywu w HUD zostaje, ostateczna decyzja w P12); obraz przy dużym powiększeniu to scena testowa (bez szczegółów terenu – P5, P15); „Mini4” – stałe 1× (do uzupełnienia); termowizja – brak (poza P4). Na granicy obiektywu FOV zmienia się skokowo (ok. 33° → 35° przy ok. 2,92×; wyliczenie FOV w obrębie obiektywu z powiększeniem cyfrowym – ILUSTRACYJNE) – **znane ograniczenie, do porównania na zestawie 4T** (bsp-4t.md, poz. 15). Możliwa zmiana po sprawdzeniu na sprzęcie: progi liczone z FOV (ok. 2,76×) zamiast z ekwiwalentów ogniskowych.
- **RC Plus 2 – brak obsługi, bez kodu** (P4 etap 4, 24.11.2026): macOS nie widzi kontrolera (brak nowego urządzenia USB ani portu `cu.*`, także po podłączeniu) – nie ma na czym oprzeć panelu rozpoznania. Zoom z pokrętła, drążki i gimbal z tego kontrolera – do czasu, aż system zobaczy urządzenie (pkt 9 planu działania). Przyczyny do sprawdzenia (przypuszczenia, niepotwierdzone): zgoda macOS na nowe akcesorium, kabel tylko do ładowania, tryb USB w Androidzie kontrolera, właściwe złącze kontrolera. Polecenia rozpoznania: `system_profiler SPUSBHostDataType` i `ls /dev/cu.*` (na tym macOS `SPUSBDataType` zwraca pusto).
- **RC-N1 – przełącznik trybu lotu i przycisk RTH / pauzy nie są obsługiwane** (uwaga Wojtka z 24.11.2026; nie regresja – nigdy nie działały; zgodnie z planem P4: „tylko drążki i gimbal”). W repozytorium nie ma opisu bajtów ramki 06/01 poza pięcioma kanałami (RX, RY, LY, LX, CAM – [pilot-rcn1.md](wiedza/pilot-rcn1.md)) – czy ramka przekazuje pozycję przełącznika i stan przycisku, **do sprawdzenia zrzutem ramek** (`python3 tools/rcn1_probe.py --raw` przy zmianie przełącznika i naciskaniu przycisku). Odłożone razem z padem i RC Plus 2 (pkt 9 planu działania). Przełącznik – przez te same polecenia co klawisze **1 / 2 / 3** (4T: F / N / S, Mini4: A / N / S); RTH / pauza – logika dopiero w P11.
- **Pad – dodatkowe akcje przycisków** (np. RTH / pauza): do ustalenia po podłączeniu pada (pkt 9 planu działania); RTH i pauza – po P11. Teraz: przełącznik 1 / 2 / 3, pozycja F (T / A), następna kamera.
- **Pad:** bez mapowania nie steruje (stan docelowy – kreator w interfejsie jest od P4 etapu 2); **kreator nie sprawdzony na sprzęcie** (brak pada u właściciela – kroki P4-7…P4-12 odłożone do pkt 9 planu działania).
- Brak RTH, pauzy, CSC z klawiatury, baterii, wiatru, czujników, komunikatów 4T.
- Teren: scena testowa 1×1 km bez georeferencji; dane obszaru 1 Przybysławice przygotowane (P5 etap 1, poza gitem); od P5 etapu 3A – scena obszaru 1, od etapu 4B – **lot w obszarze 1 z kolizjami** (lista „Obszar” albo `?obszar=przybyslawice`). Obraz przeszkód: słupy 2 m z pionowymi ścianami (próg 2 m – ILUSTRACYJNY; drzewa jako pełne bryły bez pni i prześwitów, cienkie obiekty – linie, maszty – mogą nie występować; stan danych 2023).
- Dane obszaru 1 (P5 etap 1, 24.11.2026): styk NMPT – pierwszeństwo arkuszy 1 m (697 pikseli, różnica ok. 0,7–1,1 m); NMPT b-1-3 `-r max` – przeszkody poszerzone do ok. 0,25 m (strona bezpieczna); styk NMT w miejscu B – zmiana faktury na cieniowaniu przy skoku w granicach szumu (0,06–0,10 m); ortofotomapa – ciemny blok lasu na północ od prostej granicy zdjęć w arkuszu źródłowym b-1-2 – linia przy northing ok. 255744,5, easting ok. 565925–566125 (szer., dł.: 50.1652512, 19.9233305 – 50.1652289, 19.9261313; odczyt z podglądu źródła 0,5 m/px, ok. ±1 m); w kwadracie obszar ok. 135 × 120 m (narożniki: 50.1652287, 19.9233301; 50.1652136, 19.9252276; 50.1662975, 19.9252485; 50.1663126, 19.9233509; środek 50.1657631, 19.9242893) – cecha arkusza źródłowego.
- Stałe czasowe, prędkość obrotu i progi startu/lądowania – **ilustracyjne**.
- Ustawienia (źródło, kategoria, profil, pozycja F, kamera, parametry) są zapamiętywane w przeglądarce (`localStorage`) – po ponownym otwarciu strona wraca do ostatnich ustawień. Wyjątek: pozycja przełącznika trybu (F/N/S, A/N/S) nie jest zapamiętywana – każda nowa sesja startuje w N.

## Nowe do sprawdzenia po krokach P

| Krok P | Co nowego sprawdzić ręcznie |
|---|---|
| **Sprawdź stanowisko (etap 1a)** | sekcja „Sprawdź stanowisko – etap 1a” – ST-1…ST-15 – **02.01.2027 (Wojtek, Chrome na Macu, RC-N1): ST-6 OK; ST-5, ST-9, ST-11, ST-13, ST-15 częściowo; pozostałe niesprawdzone** |
| **P17 (etap 6)** | sekcja „P17 etap 6 – „Wskazówki”” – N-1…N-9 – **01.01.2027 (Wojtek, Chrome): N-1…N-4, N-6 OK; N-5, N-7, N-8, N-9 niesprawdzone; etap 6 zamknięty** |
| **P12 (część 4, poprawka łączenia)** | sekcja „Poprawka łączenia pilota USB” – L-1…L-6 – **31.12.2026 (Wojtek): L-1, L-2, L-5 OK; L-3, L-4, L-6 niesprawdzone** |
| **P12 (część 4)** | sekcja „P12 część 4 – panel dolny, rozłączenie kontrolera, porządki” – A-1…A-3, B-1, B-2, C-1…C-5, D-1 – **sprawdzone 31.12.2026 (Wojtek, Chrome): ekran i zawis po wyjęciu kabla OK; rozłączenie pada tylko na padzie symulowanym** |
| **P12 (część 2)** | sekcja „P12 część 2 – kolory placu i poprawki ekranu” – K-1…K-7 oraz poprawione E-1, E-2, E-6, E-10, E-12, E-15 – **do sprawdzenia** |
| **P12 (część 1)** | sekcja „P12 część 1 – ekran lotu” – E-1…E-16 (nowy ekran, chowany panel, mapa placu, widok pilota z ziemi) – **do sprawdzenia** |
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
| **P5 (etap 4B)** | sekcja „Lot w obszarze 1 – P5 etap 4B” – od 28.11.2026 kroki P5-7…P5-10 podstawowo **scenariuszami z konsoli** (`__sim.scenariusz.uruchom('P5-7a')` … `'P5-10c'`, porównanie skrótów z `npm test`); **P5-7** (lot w obszarze 1: start i lądowanie na lądowisku bez zwalniania, czas SHA-256 w konsoli, `__sim.terrain.nearestTerrainDistance` na stoku x 863, z −288 i nad doliną wobec AGL), **P5-8** (przyziemienie na stoku bez drzew przy 534, −201), **P5-9** (zderzenie z przeszkodą – słup 4,6 m E / 3,0 m S – komunikat, zamrożenie, `end.przyczyna`), **P5-10** (uderzenie w teren – szybkie od 534, −228 na południe z komunikatem i prędkością, wolne bez rozbicia; „Mini4”), **P5-11** (odtworzenie lotu z obszaru 1 w Node, odrzucenie przy złej sumie), krawędź kwadratu (znane ograniczenie), **Z-6** (nowy wzorzec w formacie 3 w obszarze testowym) – **sprawdzone 28.11.2026 (Wojtek, Chrome): P5-7…P5-11 i Z-6 OK; P5 etap 4 zamknięty**; następny – etap 5 (zamknięcie P5) |
| P5 (etap 3A) | **P5-3 zaliczony po poprawce (Wojtek, 26.11.2026: 60 FPS, kamery, orientacja, lądowisko – OK).** Sekcja „Podgląd obszaru 1 – P5 etap 3A” – krok P5-3 (`?obszar=przybyslawice`: teren z NMT i słupy przeszkód, ortofotomapa, kierunki świata, lądowisko H, kamera obserwatora, odstęp kamery od powierzchni, blokada startu; drążki na ziemi nieaktywne – stan oczekiwany); lot w obszarze 1 – po etapie 4 |
| **P5 (etap 5)** | sekcja „Zamknięcie P5 – etap 5” – **P5-12** (brak katalogu danych: komunikat „Brak pliku danych obszaru…” ze wzmianką o stronie HTML, powrót do obszaru testowego), **P5-13** (przywrócony katalog: obszar 1 ładuje się normalnie) – **OK (Wojtek, 05.12.2026)**; etap 5 zaakceptowany, P5 zamknięte |
| **P17 (etap 1)** | sekcja „P17 etap 1 – dziennik format 4” – **Z-6** (nowy wzorzec w formacie 4 w obszarze testowym; suma pliku przeszkód w nagłówku), opcjonalnie P17-0 (nieaktualny od etapu 2) i kontrola odrzucenia przy złej sumie pliku obiektów; **Z-6 – sprawdzone 05.12.2026 (Wojtek, Chrome): OK; etap 1 zamknięty** |
| **P17 (etap 3)** | sekcja „P17 etap 3 – lista „Ćwiczenie” i panel ćwiczenia” – **P17-4** – **sprawdzone 05.12.2026 (Wojtek, Chrome): OK; etap 3 zamknięty** |
| **P17 (etap 2)** | sekcja „P17 etap 2 – obszar szkoleniowy w scenie” – **P17-1**, **P17-2**, **P17-3**, **Z-7** – **sprawdzone 05.12.2026 (Wojtek, Chrome): OK; etap 2 zamknięty** |
| **P17 (podpisy pachołków)** | sekcja „P17 – podpisy pachołków K1–K6” – **P17-8** (podpisy i przełącznik) – **sprawdzone 05.12.2026 (Wojtek): OK poza skokiem napisu K6; płynne przejście – do sprawdzenia** |
| **P17 (etap 4)** | sekcja „P17 etap 4 – tor zadany, miary oceny, wynik po locie” – **P17-5** (ćw. 1 i ćw. 7 ręcznie, wynik na ekranie, ocena instruktora, porównanie z odtworzeniem w Node; tor niepełny, rozbicie, lot swobodny) – **do sprawdzenia; od 08.12.2026 loty, stan toru, zatrzymania, rozbicie i zgodność z odtworzeniem pokrywa test automatyczny (sekcja „P17-5 – co pokrywa test automatyczny”), ręcznie zostaje wygląd, odczucie sterowania i interfejs**. **01.01.2027 (Wojtek, Chrome): krok 4 (ćw. 7) zaliczony na ekranie; etap 4 zamknięty** |
