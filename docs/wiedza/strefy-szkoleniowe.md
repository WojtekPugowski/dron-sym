# Strefy szkoleniowe

**Cel pliku:** strefy geograficzne obszarów ćwiczeń, wpisane ręcznie jako **dane szkoleniowe, nie do planowania lotów** (zasada w `CLAUDE.md`; model danych – [../architektura-fizyki.md](../architektura-fizyki.md), sekcja 7.1). Danych z dronemap.pansa.pl nie pobiera się automatycznie.

**Stan na 22.11.2026.**

Typy stref i odniesienie wysokości (nad terenem – AGL / nad poziomem morza – AMSL) – jak na mapie PAŻP, zapisywane przy każdej strefie (decyzja z 22.11.2026, [decyzje.md](decyzje.md)). Nazwy stref i etykiety ograniczeń – dosłownie z mapy (EN), bez tłumaczenia i bez rozwijania skrótów, których źródło nie podaje.

## Obszar 1 – Przybysławice

> **Dane szkoleniowe, nie do planowania lotów.** Stan na 22.11.2026, odczyt Wojtka z dronemap.pansa.pl.

Odczyt w jednym punkcie – nie są to granice stref.

| Pole | Wartość |
|---|---|
| Punkt próbkowania | 50.155164161, 19.907488367 (WGS84, szer., dł.) – ok. 4–5 m od środka obszaru 1 (50.155191755, 19.907535648) |
| Źródło | dronemap.pansa.pl – odczyt ręczny właściciela, 22.11.2026 |

### Strefy w punkcie próbkowania

| Strefa (nazwa z mapy) | Typ | Uwagi |
|---|---|---|
| CTR EPKK | CTR | – |
| KK RPA52 | RPA (wg nazwy) | położona w CTR EPKK; rozwinięcie skrótu „RPA” – **do uzupełnienia** (nie zgadywać) |
| EPKKRMZ | RMZ | – |
| NAVIGATION WARNING FIR EPWW | ostrzeżenie nawigacyjne | zwykle czasowe; treść i okres obowiązywania nieznane – **do uzupełnienia** |

Granice, dolne i górne wysokości każdej strefy – **do uzupełnienia** (odczyt dotyczy tylko punktu).

### Ograniczenia w punkcie (etykiety EN z mapy)

- „Mission plan required”
- „Tower agreement required – Check-in acceptance”

Przypisanie ograniczeń do konkretnych stref – do uzupełnienia (z odczytu nie wynika).

### Wysokości w punkcie (z mapy)

| Wartość | Odniesienie | Źródło |
|---|---|---|
| 120 m | AGL (nad terenem) | mapa PAŻP, odczyt 22.11.2026 |
| 426 m | AMSL (nad poziomem morza) | mapa PAŻP, odczyt 22.11.2026 |
| ok. 306 m n.p.m. | wysokość terenu | **wartość wyliczona** (426 − 120), nie podana na mapie |

Wysokość terenu ok. 306 m n.p.m. to **punkt kontrolny dla NMT** obszaru 1. Możliwa różnica układu wysokości mapy PAŻP względem PL-EVRF2007-NH (NMT GUGiK) – **do sprawdzenia**.

## Źródła

- dronemap.pansa.pl – odczyt ręczny właściciela, 22.11.2026 (bez pobierania danych).
- Pełna lista: [zrodla.md](zrodla.md).
