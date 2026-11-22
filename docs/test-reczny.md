# Test ręczny – bieżąca wersja

**Cel pliku:** instrukcja ręcznego sprawdzenia symulatora w przeglądarce. Aktualizowana po każdym kroku P (zasada w `CLAUDE.md`).

**Stan na 22.11.2026.** Wersja 1.0.0 + rdzeń P1 (commit 1a16f9c) + makieta P2 (osobna strona, sekcja „Makieta P2” niżej). Sterowanie: **tylko klawiatura**, bez kontrolera. Przypisania klawiszy odczytane z kodu (plik:linia).

## Uruchomienie (MacBook)

[MacBook-terminal]
```bash
cd ~/dev/sym_temp/dron-sym
npm install
npm run dev
```

W przeglądarce otwórz adres podany przez serwer – domyślnie <http://localhost:5173/> (jeśli port jest zajęty, Vite poda następny).

- HTTPS **nie jest potrzebny**: `localhost` to bezpieczny kontekst. HTTPS lub localhost wymaga tylko Web Serial (pilot USB, Chrome/Edge) – do testu klawiaturą wystarczy dowolna nowoczesna przeglądarka.
- Zatrzymanie serwera: Ctrl+C w terminalu.
- Testy automatyczne przed testem ręcznym: `npm test`.

## Przygotowanie

1. W panelu po lewej: **Wejście → „Klawiatura”** (domyślne, jeśli wcześniej nie wybrano innego źródła – `src/sim/app.js:38`).
2. **Profil → „Mini4”** (domyślny – `src/sim/app.js:41`). Mini4 ma komplet prędkości dla C/N/S, więc łatwo sprawdzić wartości. „4T” w trybach C i N używa wartości S (brak danych; HUD pokazuje informację).
3. Kliknij w obszar sceny, żeby klawisze nie trafiały do pól formularza (pola tekstowe przechwytują klawisze – `src/input/keyboard.js:61–66`, `src/sim/app.js:276`).

## Klawisze

Lewy drążek / prawy drążek – Mode 2. Klawisz daje pełne wychylenie (±1), bez stanów pośrednich.

| Klawisz | Działanie w symulatorze | Odpowiednik na kontrolerze „4T” | Źródło |
|---|---|---|---|
| W / S | gaz: wznoszenie / opadanie | lewy drążek w górę / w dół | `src/input/keyboard.js:7` |
| D / A | obrót w prawo / w lewo | lewy drążek w prawo / w lewo | `src/input/keyboard.js:8` |
| ↑ / ↓ | lot do przodu / do tyłu | prawy drążek w górę / w dół | `src/input/keyboard.js:9` |
| → / ← | lot w prawo / w lewo | prawy drążek w prawo / w lewo | `src/input/keyboard.js:10` |
| R / F | gimbal w górę / w dół (tryb „prędkość”: kąt zostaje po puszczeniu; tryb „kąt”: wraca do środka) | kółko gimbala (RC-N1: kółko CAM; RC Plus 2 – do sprawdzenia) | `src/input/keyboard.js:11` |
| W (przytrzymany, na ziemi) | start: gaz > 0,5 podnosi drona (bez kombinacji drążków) | w dronie: kombinacja drążków (CSC), potem gaz w górę | `src/sim/flightModel.js:21, 127` |
| S (przytrzymany, przy ziemi) | lądowanie: poniżej 0,3 m i gaz < −0,5 → dron siada i staje | gaz w dół do zatrzymania silników | `src/sim/flightModel.js:19–20, 146, 205` |
| 1 / 2 / 3 | tryb C / N / S | przełącznik trybów (docelowo F / N / S) | `src/sim/app.js:285` |
| C | następna kamera: pościgowa → z drona (gimbal) → pilot | – (funkcja symulatora) | `src/sim/app.js:285`, `src/sim/cameras.js:6` |

Przyciski na ekranie (bez klawisza): tryb C/N/S, kamera, tryb gimbala „prędkość”/„kąt”, parametry ilustracyjne, **„Reset na punkt startu”** (`src/sim/app.js:263`; klawisz R zajęty przez gimbal – `src/sim/app.js:280`).

**Klawisze, które istnieją w kodzie, ale nic nie robią:**
- W/S/A/D, strzałki, R/F – gdy wybrane źródło to „Pilot USB” albo „Gamepad”: klawiatura nadal przechwytuje te klawisze (`src/input/keyboard.js:20–24`), ale symulator czyta tylko wybrane źródło (`src/sim/app.js` – pętla `frame`). Poza tym każdy przypisany klawisz działa.

**Brak w tej wersji** (nie ma klawisza ani przycisku): RTH, pauza lotu, zoom, kombinacja drążków (CSC), tryby F/N/S, reset z klawiatury.

## Kroki testu

Wartości dla profilu „Mini4” (`src/profiles.js:27–32`, specyfikacja producenta). Odczyt w HUD: ALT (wysokość), H.SPD / V.SPD (prędkość pozioma / pionowa), kurs u góry, TRYB, STAN.

| # | Krok | Co powinno się stać |
|---|---|---|
| 1 | Tryb N (klawisz 2). Przytrzymaj **W** ok. 4 s, puść. | STAN „w locie”; V.SPD rośnie do ok. +5,0 m/s; po puszczeniu V.SPD spada do 0 w ok. 2–3 s, ALT się ustala (zawis). |
| 2 | Przytrzymaj **D** ok. 2 s, potem **A**. | Kurs rośnie ok. 90°/s (wartość ilustracyjna), potem maleje. Dron obraca się w miejscu. |
| 3 | Przytrzymaj **↑** ok. 6 s, puść. | H.SPD rośnie do ok. 12,0 m/s; po puszczeniu hamuje do 0 (zawis), DIST rośnie, a potem stoi. |
| 4 | Powtórz z **↓**, **→**, **←**. | W każdym kierunku do ok. 12,0 m/s, po puszczeniu hamowanie do zawisu. |
| 5 | Tryb S (**3**), **↑** ok. 6 s. Potem tryb C (**1**), **↑** i **W**. | S: H.SPD do ok. 16,0 m/s. C: poziomo ok. 12,0 m/s, wznoszenie ok. +3,0 m/s. TRYB w HUD zmienia się od razu. Wróć do N (**2**). |
| 6 | **C** aż KAMERA = „Gimbal (z drona)”; **R** i **F**. | GIMBAL w HUD zmienia się w zakresie −90…+60°; widok kamery pochyla się. |
| 7 | Przytrzymaj **S** do ziemi, puść. | V.SPD ok. −5,0 m/s; dron dochodzi do ziemi z pełną prędkością opadania (ok. 5 m/s) i od razu staje – brak zwalniania przy ziemi (P9). STAN „na ziemi”, prędkości 0. |
| 8 | Kliknij **„Reset na punkt startu”**. Opcjonalnie: profil „4T”, tryb N. | Dron wraca na punkt H. „4T” w N: HUD pokazuje „Brak danych trybu N (…) – użyto wartości S (max)”. |

Opcjonalnie: wznoszenie powyżej 120 m nad startem – ostrzeżenie „WYSOKOŚĆ > 120 m NAD STARTEM” (`src/sim/hud.js:12, 48`). To wysokość nad punktem startu, nie limit z przepisów (rozbieżność – [architektura-fizyki.md](architektura-fizyki.md) §10, pkt 6).

RTH – **nie działa** w tej wersji (brak funkcji; plan: P11).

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

**Znane ograniczenia makiety P2:** funkcje fotograficzne (ekspozycja, zdjęcie, nagrywanie) – poza zakresem („może kiedyś”); „Pobierz dziennik” i „Odtwórz” to atrapy (logika w P13 / P14); kompas to atrapa ze stałym kursem 265° (ILUSTRACYJNE) – pierścień nie obraca się w czasie; elementy przeszkód wrócą w P11; format liczb i jednostki VS, WS, AMSL – do potwierdzenia ([telemetria-4t.md](wiedza/telemetria-4t.md)); wszystkie wartości pomiarowe to „—” (brak symulacji); mapa to schemat, nie dane GUGiK; granice stref „do uzupełnienia”; wielkość obszaru 1 (2,5 × 2,5 km) to założenie; komunikaty to tłumaczenia robocze; etykiety trybu „F / N / S” w makiecie, a symulator nadal ma C / N / S do P3; `index.html` i podpowiedzi w `app.js` nie zostały zmienione (P3).

## Znane ograniczenia

- Tryby **C / N / S** zamiast F / N / S (T/A) – zmiana w P3.
- **Rdzeń P1** (`src/sim/core/`: pętla z ziarnem, dziennik, odtwarzanie) **nie jest podłączony do interfejsu** – w przeglądarce nie da się go sprawdzić; sprawdzają go testy automatyczne (`npm test`, `test/core.test.js`). Podłączenie – początek P3.
- **Lądowanie bez zwalniania przy ziemi** (zgłoszenie z 22.11.2026): dron uderza w ziemię z pełną prędkością opadania (Mini4, N: ok. 4,8 m/s) i staje w jednym kroku; brak twardego lądowania i rozbicia. Poprawa w P9.
- Model nie ma stanu silników – „na ziemi” oznacza zatrzymane silniki (stan silników osobno – P9).
- Brak RTH, pauzy, zoomu, CSC, baterii, wiatru, czujników, komunikatów 4T.
- Teren: scena testowa 1×1 km bez georeferencji (obszar 1 Przybysławice – P5).
- Stałe czasowe, prędkość obrotu i progi startu/lądowania – **ilustracyjne**.
- Gimbal liczony z czasem klatki, nie z krokiem symulacji.
- Ustawienia (źródło, profil, tryb, kamera, parametry) są zapamiętywane w przeglądarce (`localStorage`) – po ponownym otwarciu strona wraca do ostatnich ustawień.

## Nowe do sprawdzenia po krokach P

| Krok P | Co nowego sprawdzić ręcznie |
|---|---|
| P1 | nic w przeglądarce – tylko `npm test` (rdzeń niepodłączony do interfejsu) |
| P2 | makieta interfejsu `/makieta-p2.html` – sekcja „Makieta P2” (kroki 1–10, w tym nakładka szkoleniowa w obu wariantach, etykiety telemetrii i kompas); symulator (`/`) bez zmian – **sprawdzone 22.11.2026 (Wojtek): OK, kroki 1–10** |
