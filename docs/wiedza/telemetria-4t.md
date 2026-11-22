# Telemetria „4T” – etykiety i wskaźnik położenia (kompas)

**Cel pliku:** etykiety telemetrii w makiecie P2 (polski opis, skrót w nawiasie) oraz elementy okrągłego wskaźnika położenia drona. Układ ekranu jest własny; aplikacja producenta służy tylko jako wzór funkcjonalny.

**Stan na 22.11.2026.** Decyzja Wojtka z 22.11.2026 ([decyzje.md](decyzje.md), sekcja „22.11.2026 – P2”).

Źródła:
- **instr.** – DJI Matrice 4 Series User Manual v1.0 2025.01, sekcja „Navigation Display” (s. 59–61; numeracja jak w stopce instrukcji). Odczyt tekstu z PDF 22.11.2026.
- **zrzut** – zrzut ekranu aplikacji 4T przekazany przez właściciela (nazwa pliku IMG_20260624_174727.jpg – stan na 24.06.2026 wg nazwy pliku). **Nie jest zapisany w repozytorium**; służy tylko do odczytu układu i formatu wartości. Zrzut pokazuje jeden stan (dron na ziemi, bez ruchu) – nie dowodzi zachowania w locie.
- Wersja aplikacji na zrzucie jest nieznana; zakres „potwierdzone” oznacza zgodność z instrukcją, nie z konkretną wersją aplikacji.

Oznaczenia kolumny „Źródło”: **potwierdzone (s. N)** – opisane w instrukcji; **zrzut** – widoczne na zrzucie, instrukcja tego nie opisuje; **do potwierdzenia** – brak w instrukcji.

## Etykiety telemetrii

Zasada (decyzja z 22.11.2026): **polski opis pierwszy, skrót w nawiasie**. Skróty do słownika: H, D, SPD, VS, WS, AMSL (oraz ALT i ASL jako nazwy z aplikacji, nieużywane w interfejsie).

| Etykieta w makiecie (PL) | Skrót | Nazwa w aplikacji / EN w instrukcji | Znaczenie | Jednostka | Format liczby | Źródło |
|---|---|---|---|---|---|---|
| Wysokość względem startu (H) | H | zrzut: „ALT”; instr.: „Relative Altitude (ALT)” | wysokość drona względem punktu startu; **to nie jest AGL** (wysokość nad terenem pod dronem) | m | zrzut: „000.0” (3 cyfry całkowite, 1 miejsce po przecinku); w instrukcji brak | znaczenie – potwierdzone (s. 61, 67); jednostka i format – zrzut |
| Wysokość nad poziomem morza (AMSL) | AMSL | zrzut: „ASL”; instr.: „Altitude (ASL)” | wysokość n.p.m. | zrzut: jednostka nie jest podpisana; m – do potwierdzenia | zrzut: „0281.9” (4 cyfry całkowite, 1 po przecinku) | wielkość – instr. s. 61 wymienia, bez opisu; układ odniesienia (instrukcja tras lotu s. 85: „ASL (EGM96)”) w tym wskaźniku – **do potwierdzenia** |
| Prędkość pozioma (SPD) | SPD | zrzut: „SPD m/s”; instr.: „Aircraft Horizontal Speed” | prędkość pozioma drona | m/s | zrzut: „00.0” | nazwa – potwierdzone (s. 61); jednostka i format – zrzut |
| Prędkość pionowa (VS) | VS | zrzut: „VS”; instr.: „Aircraft Vertical Speed” | prędkość pionowa drona | do potwierdzenia (zrzut bez podpisu; m/s – założenie) | zrzut: „0.0”; znak (wznoszenie / opadanie) – do potwierdzenia | nazwa – potwierdzone (s. 61); reszta – do potwierdzenia |
| Prędkość wiatru (WS) | WS | zrzut: „WS”; instr.: „Wind Speed and Direction” | prędkość wiatru; kierunek wiatru jest **względem drona** | do potwierdzenia | zrzut: „00.0” | znaczenie i kierunek – potwierdzone (s. 61); jednostka i format – do potwierdzenia |
| Odległość od punktu startu (D) | D | instr.: „Home Point Distance” | odległość **w poziomie** między punktem startu a dronem | do potwierdzenia | do potwierdzenia | znaczenie – potwierdzone (s. 60); skrót „D” – z pierwszej wersji makiety, w instrukcji i na zrzucie go nie ma – **do potwierdzenia** |
| Nachylenie gimbala (do potwierdzenia skrótu) | – | instr.: „Gimbal Tilt” | kąt pochylenia gimbala | ° | zrzut: „0°” (przypisanie do tej pozycji – domysł z układu, **do potwierdzenia**) | nazwa – potwierdzone (s. 61); poza makietą P2 |
| Bateria (poziom, napięcie, czas lotu) | – | instr.: „Battery Level Indicator Bar”, „Intelligent Flight Battery Level” | poziom, napięcie, pozostały czas lotu | %, V, min | zrzut: „48%”, „15.0V” | potwierdzone (s. 59); pozycja poza grupą wskaźników z skrótami |

Uwagi:
- **H a AGL.** Instrukcja podaje „altitude relative to the takeoff point” (s. 61, 67). W dokumentacji projektu AGL = wysokość w pionie nad terenem pod dronem ([decyzje.md](decyzje.md), 22.11.2026). H nie jest więc AGL. AGL wymaga NMT (P5) i pojawia się **tylko w nakładce szkoleniowej**, nie na ekranie pilota (decyzja z pytania 7).
- **AMSL a ASL.** W aplikacji skrót to „ASL”; w interfejsie symulatora „AMSL”, bo takiego skrótu używa dokumentacja strefy i przepisów ([strefy-szkoleniowe.md](strefy-szkoleniowe.md)). Różnica jest tylko w skrócie – znaczenie to wysokość nad poziomem morza.
- **H a znacznik punktu startu.** Instrukcja opisuje na kompasie żółte „H” jako punkt startu (s. 60). Skrót „H” w etykiecie wysokości jest więc dwuznaczny – patrz pytania w raporcie. W makiecie punkt startu na kompasie rysowany jest jako żółty znacznik bez litery.
- Wartości na zrzucie dotyczą jednego stanu (dron na ziemi); format dla wartości ujemnych i większych niż na zrzucie – **do potwierdzenia**.

## Wskaźnik położenia (kompas) – elementy

Instrukcja nazywa ten obszar „Navigation Display” (s. 59–61). Poniżej elementy widoczne na zrzucie i ich status w instrukcji.

| Element | Opis | Źródło |
|---|---|---|
| Kurs w trzech cyfrach nad kompasem | zrzut: „265” nad górnym znacznikiem; instrukcja nie opisuje liczby; **domyślnie kurs drona względem północy w stopniach** (0° = północ wg s. 60 dla symbolu drona) – format trzycyfrowy z zerami wiodącymi **do potwierdzenia** | zrzut; znaczenie – do potwierdzenia |
| Podziałka i litery stron świata | zrzut: pierścień z podziałką, liczbami co 30° (3, 6, 9, 12, 15, 21, 24, 30, 33 – to wartości kursu podzielone przez 10) i literami N, E, S, W; pierścień obraca się tak, że kierunek lotu jest u góry (na zrzucie u góry W przy kursie 265°) – instrukcja tego nie opisuje | zrzut; instrukcja s. 60 wspomina tylko „0 degrees as North on the compass” |
| Symbol drona i jego obrót | „Aircraft”; jego orientacja to bieżący kurs drona, 0° = północ | potwierdzone (s. 59–60) |
| Wektor prędkości poziomej | biała linia od symbolu drona: kierunek i prędkość lotu | potwierdzone (s. 59) |
| Odległości do przeszkód w czterech kierunkach | instrukcja opisuje **ramki** przeszkód wokół kompasu: zielona – poza odległością ostrzegania, pomarańczowa – w odległości ostrzegania, czerwona – zbliżanie do odległości hamowania (s. 61). Wartości liczbowych odległości instrukcja **nie podaje** – **do potwierdzenia**, czy aplikacja je pokazuje. Napis „OFF” – wykrywanie wyłączone; „TOF” – wizja niedziałająca, działa podczerwień; „NA” – wykrywanie włączone, ale wizja i podczerwień niedostępne (s. 61). Na zrzucie „NA” w czterech kierunkach | potwierdzone (s. 60–61); liczby – do potwierdzenia |
| Obszary wykrywania i martwe strefy | jasne pola: obszary wykrywania, ciemne: martwe strefy; wektor prędkości trzymać poza martwymi strefami | potwierdzone (s. 60) |
| Przeszkody w pionie | pasek przeszkód (zrzut: pionowy pasek z kreskowaniem przy wysokości); ostrzeżenie – czerwono-pomarańczowy, odległość hamowania – czerwony; biała linia = położenie drona za 3 s | potwierdzone (s. 60) |
| Punkt startu i pilot | żółte „H” – punkt startu, niebieska kropka ze strzałką – kontroler; przy bliskim położeniu tylko punkt startu. Na zrzucie niewidoczne | potwierdzone (s. 60) |
| Odległość do punktu startu | pozioma odległość między punktem startu a dronem | potwierdzone (s. 60); miejsce na ekranie – do potwierdzenia |
| Nazwa trybu omijania przeszkód | zrzut: napis w środku kompasu pod symbolem drona (skrót nazwy systemu producenta, tożsamy z napisem u góry ekranu); instrukcja nie opisuje tego napisu na wskaźniku, opisuje system w s. 48 | zrzut; znaczenie – do potwierdzenia |
| Nazwa w interfejsie symulatora | nazwa producenta nie pojawia się w interfejsie; polska nazwa z [tryby-lotu.md](tryby-lotu.md): „Omijanie” (ustawienie „Avoid”, s. 45, 48) – w makiecie ILUSTRACYJNE | tryby-lotu.md |
| Punkty trasy, PinPoint, cel dalmierza (RNG) | opisane w instrukcji (s. 60), poza zakresem P2 | potwierdzone (s. 60) |

## Źródła

- DJI Matrice 4 Series User Manual v1.0 2025.01, „Navigation Display” (s. 59–61), s. 66–67, s. 85 – pełny adres: [zrodla.md](zrodla.md).
- Zrzut ekranu aplikacji 4T (IMG_20260624_174727.jpg), przekazany przez właściciela 22.11.2026 – poza repozytorium.
- Makieta: `src/makieta/data.js` (`TELEMETRY`, `COMPASS`).
