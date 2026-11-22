# Test ręczny – bieżąca wersja

**Cel pliku:** instrukcja ręcznego sprawdzenia symulatora w przeglądarce. Aktualizowana po każdym kroku P (zasada w `CLAUDE.md`).

**Stan na 22.11.2026.** Wersja 1.0.0 + rdzeń P1 (commit 1a16f9c). Sterowanie: **tylko klawiatura**, bez kontrolera. Przypisania klawiszy odczytane z kodu (plik:linia).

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

**Brak w tej wersji** (nie ma klawisza ani przycisku): RTH, pauza lotu, zoom, nagrywanie/migawka, kombinacja drążków (CSC), tryby F/N/S, reset z klawiatury.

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
