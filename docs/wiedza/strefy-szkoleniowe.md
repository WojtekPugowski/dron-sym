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
| KK RPA52 | RPA (wg nazwy); opis na mapie: „DRA-RH geozone” | podstrefa w CTR EPKK, obejmuje część obszaru 1; rozwinięcie skrótów „RPA” i „DRA-RH” – **do uzupełnienia** (nie zgadywać); opis – niżej |
| EPKKRMZ | RMZ | – |
| NAVIGATION WARNING FIR EPWW | ostrzeżenie nawigacyjne | zwykle czasowe; treść i okres obowiązywania nieznane – **do uzupełnienia** |

Granice, dolne i górne wysokości każdej strefy – **do uzupełnienia** (odczyt dotyczy tylko punktu).

### KK RPA52 – opis strefy

> **Dane szkoleniowe, nie do planowania lotów.** Stan na 22.11.2026, odczyt Wojtka z dronemap.pansa.pl.

Zapis jak na mapie, bez interpretacji przepisów. Nazwy usług (DroneTower, DRONY.GOV.PL) i opis strefy – dosłownie z mapy.

| Pole | Wartość |
|---|---|
| Położenie | podstrefa w CTR EPKK |
| Zasięg | obejmuje **część** obszaru 1; granice – **do uzupełnienia** (do przerysowania ręcznie przez właściciela) |
| Opis na mapie | „DRA-RH geozone” – rozwinięcie „DRA-RH” **do uzupełnienia** (nie zgadywać) |

Procedura (z mapy):
1. Sprawdzić aktywność strefy.
2. Przed każdym lotem – check-in w aplikacji DroneTower.
3. Zgłosić zakończenie lotu w DroneTower.

Warunki według kategorii i progu wysokości (próg: 100 m AGL):

| Kategoria | Rodzaj lotu, MTOM | Wysokość | Plan misji (DRONY.GOV.PL) | Check-in (DroneTower) | Czekanie na akceptację check-in | Inne wymagania |
|---|---|---|---|---|---|---|
| otwarta | VLOS, MTOM do 25 kg | do 100 m AGL | nie wymagany | tak | nie | – |
| otwarta | VLOS, MTOM do 25 kg | powyżej 100 m AGL | zatwierdzony | tak | tak | kompetencje pilota z kategorii szczególnej (np. STS) |
| szczególna | VLOS i BVLOS | do 100 m AGL | zatwierdzony | tak | nie | – |
| szczególna | VLOS i BVLOS | powyżej 100 m AGL | zatwierdzony | tak | tak | – |

Uwagi (z mapy):
- Plan misji złożyć **co najmniej 24 h** przed lotem.
- Pozytywna weryfikacja planu misji **nie jest zgodą na lot** – ostateczną zgodą jest zaakceptowany check-in w DroneTower.
- Zgłoszenie zakończenia lotu w DroneTower – w każdej kategorii (krok 3 procedury).

**Do sprawdzenia:** kategoria otwarta ma limit wysokości 120 m (wg uwagi właściciela; podstawa prawna w [przepisy.md](przepisy.md) – do uzupełnienia) – wiersz „otwarta, powyżej 100 m AGL” w praktyce dotyczy pasa 100–120 m AGL. Zapis jak na mapie, bez interpretacji.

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
