# Tryby lotu

**Cel pliku:** definicje trybów lotu A (ATTI), N i S: aktywne czujniki, zachowanie BSP, limity – jako podstawa dla modelu lotu.

**Stan na 21.11.2026.** Szkielet – treść do uzupełnienia ze źródeł.

> **Rozbieżność do wyjaśnienia:** w kodzie (wersja 1.0.0, `src/profiles.js`, `src/sim/flightModel.js`) zaimplementowane są tryby **C (Cine), N (Normal), S (Sport)** – przełączane klawiszami 1 / 2 / 3. Plik `CLAUDE.md` wymienia tryby **A (ATTI), N, S**. Do decyzji właściciela, które tryby mają być w symulatorze.

## Tryb A (ATTI)

| Pole | Treść | Źródło | Stan na |
|---|---|---|---|
| Aktywne czujniki | do uzupełnienia | | |
| Zachowanie | do uzupełnienia | | |
| Limity (prędkość, pochylenie) | do uzupełnienia | | |
| Kiedy włącza się automatycznie | do uzupełnienia | | |

## Tryb N (Normal)

| Pole | Treść | Źródło | Stan na |
|---|---|---|---|
| Aktywne czujniki | do uzupełnienia | | |
| Zachowanie | do uzupełnienia | | |
| Limity | wartości liczbowe dla modeli: [bsp-4t.md](bsp-4t.md), [bsp-mini4.md](bsp-mini4.md) | | |

## Tryb S (Sport)

| Pole | Treść | Źródło | Stan na |
|---|---|---|---|
| Aktywne czujniki | do uzupełnienia | | |
| Zachowanie | do uzupełnienia | | |
| Limity | wartości liczbowe dla modeli: [bsp-4t.md](bsp-4t.md), [bsp-mini4.md](bsp-mini4.md) | | |

## Jak tryby działają w obecnym modelu lotu (wersja 1.0.0)

Opis implementacji, nie zachowania BSP (z README i `src/sim/flightModel.js`):
- tryb pozycyjny: drążki zadają prędkość docelową (poziom, pion, obrót), dojście filtrem I rzędu, puszczone drążki = hamowanie do zawisu,
- tryb wpływa wyłącznie na limity prędkości z profilu; brak danych dla trybu → wartości z trybu S i komunikat w HUD,
- brak wiatru, oporu powietrza i kolizji z przeszkodami,
- docelowo przełącznik trybów na pilocie – na razie bez mapowania.

## Źródła

Do uzupełnienia (instrukcje producenta dla „4T” i „Mini4”). Pełna lista: [zrodla.md](zrodla.md).
