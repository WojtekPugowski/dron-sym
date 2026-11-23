# Zmiany

## Niewydane – P3 (23.11.2026), zamknięte

Numer wersji nadaje właściciel; kod pozostaje w wersji 1.0.0. **P3 zaakceptowane 23.11.2026** (test ręczny właściciela, kroki 1–15; kontrola determinizmu Chrome = Node – zaliczona po poprawce dmath).

### Dodano
- **Pętla rdzenia P1 w symulatorze** (`src/sim/session.js`, `src/sim/app.js`): stały krok 120 Hz przez `SimLoop`, gimbal liczony w kroku symulacji (widok kamery da się odtworzyć z dziennika), sesja ćwiczenia z ziarnem (`crypto.getRandomValues` albo `?seed=N`), zapis lotu w pamięci karty (ostatnie 5 sesji z lotem; dostęp z konsoli `__sim.logs`, `__sim.logJson(i)`).
- **Kategoria lotu** (otwarta / szczególna) i filtr profili: „Mini4” – tylko otwarta; „4T” – obie; nowy profil „4T + zestaw C5” (model + akcesorium, źródło wtórne) – tylko szczególna; zmiana kategorii i profilu tylko na ziemi (pozycja F (T/A) – zmiana na ziemi i w locie, wyłącznie przy przełączniku w F; w N/S niedostępna (decyzja 23.11.2026)).
- **Tryby „4T”: F / N / S** z pozycją F = T (tryb niskiej prędkości, 2,8 m/s) albo A (ATTI), domyślnie A; klawisz T i przyciski – pozycja F (T/A) – zmiana na ziemi i w locie, wyłącznie przy przełączniku w F; w N/S niedostępna (decyzja 23.11.2026). „Mini4”: A / N / S.
- Rdzeń: `setSwitch`, `setFPosition` (na ziemi i w locie, od następnego kroku; przy przełączniku w N/S odrzucane), `setGimbalMode`, pole `sposob` w `tryb.zmiana`, rozszerzony nagłówek dziennika (`init`), walidacja profilu względem kategorii.
- Test z pliku dziennika (`test/replay-file.test.js`, zmienna `DZIENNIK`) do kontroli determinizmu odtwarzania.
- **Deterministyczna matematyka** (`src/sim/core/dmath.js`): `sin`, `cos`, `atan2`, `exp`, `hypot` z działań podstawowych – lot nagrany w Chrome odtwarza się bitowo w Node (wcześniej `Math.sin/cos/atan2` różniły się w ostatnim bicie). Testy: dokładność (≤ 2 ulp), scenariusz „jak w przeglądarce” z podmienionymi `Math.*`, miejsce na dziennik wzorcowy z Chrome (`test/fixtures/`).
- **Dziennik wzorcowy z Chrome** (`test/fixtures/dziennik-chrome.json`, `test/chrome-log.test.js`) odtwarzany w każdym `npm test`; przy innej rewizji modelu – pominięty z ostrzeżeniem. Rewizja modelu = ostatni commit zmieniający pliki symulacji (`tools/model-revision.mjs`).
- **Dziennik – format 2**: pole `meta.modelRevision` (rewizja modelu: skrót commita, `-dirty` przy niezatwierdzonych zmianach); dzienniki formatu 1 odrzucane z komunikatem; inna rewizja przy odtwarzaniu – ostrzeżenie.
- Dokumentacja: decyzje z 23.11.2026, sytuacja awaryjna „Utrata GNSS – automatyczne przejście w ATTI” (tylko katalog), wynik wyszukiwania prędkości trybu N w instrukcji (brak), test-reczny.md.

### Zmieniono
- Tryby C / N / S → F / N / S („Mini4”: A / N / S); klawisze 1 / 2 / 3 = pozycje przełącznika. Dane trybu C „Mini4” usunięte z kodu (zostają w `docs/wiedza/bsp-mini4.md`).
- Polskie podpowiedzi wejścia i nazwy trybów w HUD; „Pad (Gamepad API)”; „pad połączony” zamiast identyfikatora urządzenia.

### Znane ograniczenia
- Tryb A bez dryfu (P8); lądowanie bez zwalniania przy ziemi (P9); prędkości „4T” w trybie N i pion w trybie T – do uzupełnienia (wartość S); dziennik tylko w pamięci karty (pobieranie – P13, odtwarzanie w interfejsie – P14).

## 1.0.0 – 20.11.2026

Pierwsza wersja robocza.

### Dodano
- **Moduł wejścia** (`src/input/`):
  - RC-N1 przez Web Serial: ramki DUML v1 (CRC8/CRC16, encoder z numerem sekwencyjnym, parser z resynchronizacją), tryb symulatora 06/24, tryb poll (06/01 co 50 ms) i push (06/26 – surowy podgląd), obsługa rozłączenia i ponownego łączenia,
  - własna implementacja CRC8/CRC16: tablice generowane przy starcie z wielomianów (0x8C, 0x8408), testy z wersją bit po bicie i standardowymi wartościami kontrolnymi (CRC-16/KERMIT, CRC-8/MAXIM),
  - gamepad (Gamepad API) i klawiatura jako zastępcze źródła z tym samym interfejsem `getState()`, Mode 2.
- **Kalibracja**: normalizacja do −1..1 osobno dla połówek osi, strefa martwa, odwracanie osi, zbieranie min/max przez 10 s, zapis w `localStorage`.
- **Gimbal**: tryb prędkość (domyślny, całkowanie w czasie z limitami) i kąt.
- **Model lotu v1**: tryb pozycyjny, filtr I rzędu (rozpędzanie / hamowanie do zawisu), kierunkowe limity prędkości, pochylenie wizualne z przyspieszenia, ziemia jako twarde ograniczenie z lądowaniem, stały krok 120 Hz.
- **Scena 3D** (three.js): teren 1×1 km z siatką co 10 m, przeszkody, punkt startu H, płaszczyzna 120 m nad startem, model drona z oznaczonym przodem.
- **3 kamery**: z drona przez gimbal, pilot z ziemi, pościgowa (klawisz C).
- **HUD**: wysokość, odległość, prędkość pozioma i pionowa, kurs, gimbal, tryb C/N/S, profil, ostrzeżenie > 120 m.
- **Profile** Mini 4 Pro i Matrice 4T ze źródłem i polem `verified` przy wartościach; przełączanie trybów C/N/S (1/2/3), opcja akcesoriów 4T.
- **Interfejs bez nazw producenta**: profile „Mini4” i „4T”, źródło wejścia „Pilot USB (Web Serial)”, źródło danych „specyfikacja producenta”.
- Strona testu wejścia (`input-test.html`), narzędzie diagnostyczne `tools/rcn1_probe.py`, testy jednostkowe (vitest).
