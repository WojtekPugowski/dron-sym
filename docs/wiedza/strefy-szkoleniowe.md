# Strefy szkoleniowe

**Cel pliku:** strefy geograficzne obszarów ćwiczeń, wpisane ręcznie jako **dane szkoleniowe, nie do planowania lotów** (zasada w `CLAUDE.md`; model danych – [../architektura-fizyki.md](../architektura-fizyki.md), sekcja 7.1). Danych z dronemap.pansa.pl nie pobiera się automatycznie.

**Stan na 22.11.2026.**

Typy stref i odniesienie wysokości (nad terenem – AGL / nad poziomem morza – AMSL) – jak na mapie PAŻP, zapisywane przy każdej strefie (decyzja z 22.11.2026, [decyzje.md](decyzje.md)).

Strefy bez granic są dopuszczalne w tym pliku z adnotacją „granice do uzupełnienia”. Do pliku danych stref symulatora (P16) wchodzą **dopiero po przerysowaniu granic** przez właściciela (decyzja z 22.11.2026). Nazwy stref i etykiety ograniczeń – dosłownie z mapy (EN), bez tłumaczenia i bez rozwijania skrótów, których źródło nie podaje.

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
| otwarta | VLOS, MTOM do 25 kg | do 100 m AGL | nie wymagany | tak¹ | nie | – |
| otwarta | VLOS, MTOM do 25 kg | powyżej 100 m AGL | zatwierdzony | tak¹ | tak | kompetencje pilota z kategorii szczególnej (np. STS) |
| szczególna | VLOS i BVLOS | do 100 m AGL | zatwierdzony | tak¹ | nie | – |
| szczególna | VLOS i BVLOS | powyżej 100 m AGL | zatwierdzony | tak¹ | tak | – |

¹ Wynika z kroku 2 procedury strefy (przed każdym lotem). „MTOM do 25 kg” i „kompetencje pilota z kategorii szczególnej (np. STS)” – zapis dosłowny z mapy, bez interpretacji (potwierdzone 22.11.2026).

Uwagi (z mapy):
- Plan misji złożyć **co najmniej 24 h** przed lotem.
- Pozytywna weryfikacja planu misji **nie jest zgodą na lot** – ostateczną zgodą jest zaakceptowany check-in w DroneTower.
- Zgłoszenie zakończenia lotu w DroneTower – w każdej kategorii (krok 3 procedury).

**Do sprawdzenia:** kategoria otwarta ma limit 120 m od najbliższego punktu powierzchni Ziemi ([przepisy.md](przepisy.md), sekcja „Kategoria otwarta – limit 120 m”; do potwierdzenia w EUR-Lex) – wiersz „otwarta, powyżej 100 m AGL” w praktyce dotyczy pasa 100–120 m AGL. Zapis jak na mapie, bez interpretacji.

### Ograniczenia dla punktu (etykiety EN z górnej części okna mapy)

- „Mission plan required”
- „Tower agreement required – Check-in acceptance”

To ograniczenia **dla punktu, łącznie** – nie przypisuje się ich do żadnej strefy, także do KK RPA52 (decyzja z 22.11.2026).

### Parametr zapytania w punkcie (z mapy)

„AGL 120 m / AMSL 426 m” to **parametr zapytania** w punkcie – wysokość, do której mapa pokazała strefy; **nie jest cechą strefy**. Interpretacja – **do sprawdzenia** (decyzja z 22.11.2026).

| Wartość | Odniesienie | Źródło |
|---|---|---|
| 120 m | AGL (nad terenem) – parametr zapytania | mapa PAŻP, odczyt 22.11.2026 |
| 426 m | AMSL (nad poziomem morza) – parametr zapytania | mapa PAŻP, odczyt 22.11.2026 |
| ok. 306 m n.p.m. | wysokość terenu | **wartość wyliczona** (426 − 120), nie podana na mapie; zależy od interpretacji parametru |

Wysokość terenu ok. 306 m n.p.m. to **punkt kontrolny dla NMT** obszaru 1. Możliwa różnica układu wysokości mapy PAŻP względem PL-EVRF2007-NH (NMT GUGiK) – **do sprawdzenia**.

## Źródła

- dronemap.pansa.pl – odczyt ręczny właściciela, 22.11.2026 (bez pobierania danych).
- Pełna lista: [zrodla.md](zrodla.md).
