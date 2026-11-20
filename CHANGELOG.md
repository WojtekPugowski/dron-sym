# Zmiany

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
