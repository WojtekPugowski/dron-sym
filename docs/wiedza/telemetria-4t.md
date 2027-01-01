# Telemetria „4T” – etykiety i wskaźnik położenia (kompas)

**Cel pliku:** etykiety telemetrii w makiecie P2 (polski opis, skrót w nawiasie) oraz elementy okrągłego wskaźnika położenia drona. Układ ekranu jest własny; aplikacja producenta służy tylko jako wzór funkcjonalny.

**Stan na 22.11.2026.** Decyzja Wojtka z 22.11.2026 ([decyzje.md](decyzje.md), sekcja „22.11.2026 – P2”).

Źródła:
- **instr.** – DJI Matrice 4 Series User Manual v1.0 2025.01, sekcja „Navigation Display” (s. 59–61; numeracja jak w stopce instrukcji). Odczyt tekstu z PDF 22.11.2026.
- **zrzut** – zrzut ekranu aplikacji 4T przekazany przez właściciela (nazwa pliku IMG_20260624_174727.jpg – stan na 24.06.2026 wg nazwy pliku). **Nie jest zapisany w repozytorium**; służy tylko do odczytu układu i formatu wartości. Zrzut pokazuje jeden stan (dron na ziemi, bez ruchu) – nie dowodzi zachowania w locie.
- Wersja aplikacji na zrzucie jest nieznana; zakres „potwierdzone” oznacza zgodność z instrukcją, nie z konkretną wersją aplikacji.

Oznaczenia kolumny „Źródło”: **potwierdzone (s. N)** – opisane w instrukcji; **zrzut** – widoczne na zrzucie, instrukcja tego nie opisuje; **do potwierdzenia** – brak w instrukcji.

## Etykiety telemetrii

Zasada (decyzja z 22.11.2026): **polski opis pierwszy, skrót w nawiasie**. Skróty do słownika: ALT, D, SPD, VS, WS, AMSL oraz „H” jako znak punktu startu na kompasie (ASL – nazwa z aplikacji, nieużywana w interfejsie).

| Etykieta w makiecie (PL) | Skrót | Nazwa w aplikacji / EN w instrukcji | Znaczenie | Jednostka | Format liczby | Źródło |
|---|---|---|---|---|---|---|
| Wysokość względem startu (ALT) | ALT | zrzut: „ALT”; instr.: „Relative Altitude (ALT)” | wysokość drona względem punktu startu; **to nie jest AGL** (wysokość nad terenem pod dronem) | m | zrzut: „000.0” (3 cyfry całkowite, 1 miejsce po przecinku); w instrukcji brak | znaczenie – potwierdzone (s. 61, 67); jednostka i format – zrzut |
| Wysokość nad poziomem morza (AMSL) | AMSL | zrzut: „ASL” (w interfejsie symulatora AMSL; podpowiedź „w aplikacji: ASL”); instr.: „Altitude (ASL)” | wysokość n.p.m. | zrzut: jednostka nie jest podpisana; m – do potwierdzenia | zrzut: „0281.9” (4 cyfry całkowite, 1 po przecinku) | wielkość – instr. s. 61 wymienia, bez opisu; układ odniesienia (instrukcja tras lotu s. 85: „ASL (EGM96)”) w tym wskaźniku – **do potwierdzenia** |
| Prędkość pozioma (SPD) | SPD | zrzut: „SPD m/s”; instr.: „Aircraft Horizontal Speed” | prędkość pozioma drona | m/s | zrzut: „00.0” | nazwa – potwierdzone (s. 61); jednostka i format – zrzut |
| Prędkość pionowa (VS) | VS | zrzut: „VS”; instr.: „Aircraft Vertical Speed” | prędkość pionowa drona | do potwierdzenia (zrzut bez podpisu; m/s – założenie) | zrzut: „0.0”; znak (wznoszenie / opadanie) – do potwierdzenia | nazwa – potwierdzone (s. 61); reszta – do potwierdzenia |
| Prędkość wiatru (WS) | WS | zrzut: „WS”; instr.: „Wind Speed and Direction” | prędkość wiatru; kierunek wiatru jest **względem drona** | do potwierdzenia | zrzut: „00.0” | znaczenie i kierunek – potwierdzone (s. 61); jednostka i format – do potwierdzenia |
| Odległość od punktu startu (D) | D | instr.: „Home Point Distance” | odległość **w poziomie** między punktem startu a dronem | do potwierdzenia | do potwierdzenia | znaczenie – potwierdzone (s. 60); skrót „D” – z pierwszej wersji makiety, w instrukcji i na zrzucie go nie ma – **do potwierdzenia na sprzęcie** |
| Nachylenie gimbala | – | instr.: „Gimbal Tilt” | kąt pochylenia gimbala | ° | do potwierdzenia | nazwa – potwierdzone (s. 61); poza makietą P2. Wartości „0°” z lewej kolumny zrzutu **nie przypisywać** do gimbala (decyzja z 22.11.2026) – do potwierdzenia na sprzęcie |
| Bateria (poziom, napięcie, czas lotu) – tylko w pasku stanu, bez kafelka w pasie | – | instr.: „Battery Level Indicator Bar”, „Intelligent Flight Battery Level” | poziom, napięcie, pozostały czas lotu | %, V, min | zrzut: „48%”, „15.0V” | potwierdzone (s. 59); pozycja poza grupą wskaźników z skrótami |

Układ w makiecie (decyzje z 22.11.2026): **jeden wiersz na dole widoku kamery: WS, SPD, D | kompas | VS, ALT, AMSL**; bateria tylko w pasku stanu na górze (bez kafelka). Kafelek (wysokość ok. 2/3 wysokości kompasu, tło półprzezroczyste o kryciu 80%, treść wyśrodkowana) pokazuje od góry: mały polski opis (np. „Prędkość wiatru”), wartość z jednostką, skrót w nawiasie (np. „(WS)”). Pełna etykieta, znacznik „atrapa – logika w Pn” i uwagi „do potwierdzenia” – w podpowiedzi po najechaniu, nie w kafelku.

Uwagi:
- **ALT a AGL.** Instrukcja podaje „altitude relative to the takeoff point” (s. 61, 67). W dokumentacji projektu AGL = wysokość w pionie nad terenem pod dronem ([decyzje.md](decyzje.md), 22.11.2026). ALT nie jest więc AGL. AGL wymaga NMT (P5) i pojawia się **tylko w nakładce szkoleniowej**, nie na ekranie pilota (decyzja z pytania 7).
- **AMSL a ASL.** W aplikacji skrót to „ASL”; w interfejsie symulatora „AMSL”, bo takiego skrótu używa dokumentacja strefy i przepisów ([strefy-szkoleniowe.md](strefy-szkoleniowe.md)). Różnica jest tylko w skrócie – znaczenie to wysokość nad poziomem morza.
- **ALT a znacznik „H”.** Skrót wysokości względem startu to ALT (nie „H”), więc litera „H” oznacza w interfejsie wyłącznie punkt startu na kompasie (żółte „H”, s. 60) – decyzja z 22.11.2026.
- Wartości na zrzucie dotyczą jednego stanu (dron na ziemi); format dla wartości ujemnych i większych niż na zrzucie – **do potwierdzenia**.

## Ekran lotu w symulatorze – P12 część 1

**Stan na 31.12.2026.** Układ według szkicu [../szkice/ekran-lotu-4t.html](../szkice/ekran-lotu-4t.html); **zastępuje układ makiety P2** (kafelki, opisy wyżej i niżej dotyczące makiety zostają jako zapis P2). Kod: `src/sim/hud.js`, `src/sim/screenLogic.js`.

Dół ekranu, pośrodku: **WS, SPD, D** | pasek pochylenia drona | kompas | pasek prędkości pionowej | **VS, ALT, AMSL**. Pod każdym skrótem polski opis; SPD i ALT duże, zielone. Przecinek dziesiętny, minus „−” (U+2212; P12 część 2). Na ekranie nie ma już nazwy kamery ani źródła wejścia. WS i AMSL – „—” (symulator ich nie liczy).

- **Pochylenie drona** (źródło: Wojtek, 31.12.2026): żółte stopnie przy lewym pasku to pochylenie korpusu drona (w modelu `tilt.pitch`, + nos w górę), nie gimbala. Skala paska (1,8 % wysokości na stopień) i kierunek znacznika (nos w dół – znacznik w górę, jak w szkicu) – ILUSTRACYJNE.
- **Pasek prędkości pionowej:** wznoszenie – znacznik w górę; 20 % wysokości na 1 m/s – ILUSTRACYJNE.
- **Kompas:** kurs trzycyfrowy nad kompasem, pierścień z podziałką i samymi literami N / E / S / W obraca się (bez liczb – decyzja Wojtka z 01.01.2027, świadoma różnica wobec ekranu producenta, który ma co 30° także liczby kursu / 10; w tej formie nie są oczywiste), strzałka drona stała, żółte „H” w kierunku punktu startu (środek = dron); wychylenie 1,1 jednostki na metr, najwyżej 26, ukryte poniżej 1 m od startu – ILUSTRACYJNE. Bez niebieskiej kropki kontrolera (makieta P2).

**P12 część 3 (31.12.2026):** ekran zajmuje zawsze całe okno, panele leżą na wierzchu (telemetria przesuwa się nad panel dolny, wielkości się nie zmieniają). Pasek stanu przy padzie i pilocie USB na ziemi pokazuje stan silników (teksty – [komunikaty.md](komunikaty.md)). To funkcja symulatora, nie odwzorowanie aplikacji producenta.

## Wskaźnik położenia (kompas) – elementy

W makiecie P2 (decyzje z 22.11.2026): kompas mniejszy, na środku dolnego pasa na widoku kamery; **środek bez danych**; **ikona drona stała, zawsze grotem w górę** (sylwetka X, cztery kółka-śmigła, z przodu grot strzałki, przód w kolorze akcentu); **obraca się pierścień** ze stronami świata i podziałką, jak w aplikacji, a znaczniki punktu startu „H” i kontrolera obracają się razem z nim. Kurs liczbowy (trzy cyfry) jest nad kompasem. Kurs w makiecie 265° (ILUSTRACYJNY): u góry W, N po prawej, E na dole, S po lewej – jak na zrzucie. Elementy związane z przeszkodami – **poza makietą P2 – P11**.

Instrukcja nazywa ten obszar „Navigation Display” (s. 59–61). Poniżej elementy widoczne na zrzucie i ich status w instrukcji.

| Element | Opis | Źródło |
|---|---|---|
| Kurs w trzech cyfrach nad kompasem | zrzut: „265” nad górnym znacznikiem; instrukcja nie opisuje liczby; **domyślnie kurs drona względem północy w stopniach** (0° = północ wg s. 60 dla symbolu drona) – format trzycyfrowy z zerami wiodącymi **do potwierdzenia** | zrzut; znaczenie – do potwierdzenia |
| Podziałka i litery stron świata | zrzut: pierścień z podziałką, liczbami co 30° (3, 6, 9, 12, 15, 21, 24, 30, 33 – to wartości kursu podzielone przez 10) i literami N, E, S, W; pierścień obraca się tak, że kierunek lotu jest u góry (na zrzucie u góry W przy kursie 265°) – instrukcja tego nie opisuje. **W symulatorze bez liczb (tylko N, E, S, W) – świadoma decyzja z 01.01.2027, różna od ekranu producenta** | zrzut; instrukcja s. 60 wspomina tylko „0 degrees as North on the compass” |
| Symbol drona i jego obrót | „Aircraft”; jego orientacja to bieżący kurs drona, 0° = północ. **W makiecie:** własna ikona drona (sylwetka X, cztery kółka, grot strzałki z przodu), stała, grotem w górę | potwierdzone (s. 59–60) |
| Wektor prędkości poziomej | biała linia od symbolu drona: kierunek i prędkość lotu | potwierdzone (s. 59) |
| Odległości do przeszkód w czterech kierunkach (**poza makietą P2 – P11**) | instrukcja opisuje **ramki** przeszkód wokół kompasu: zielona – poza odległością ostrzegania, pomarańczowa – w odległości ostrzegania, czerwona – zbliżanie do odległości hamowania (s. 61). Wartości liczbowych odległości instrukcja **nie podaje** – **do potwierdzenia**, czy aplikacja je pokazuje. Napis „OFF” – wykrywanie wyłączone; „TOF” – wizja niedziałająca, działa podczerwień; „NA” – wykrywanie włączone, ale wizja i podczerwień niedostępne (s. 61). Na zrzucie „NA” w czterech kierunkach | potwierdzone (s. 60–61); liczby – do potwierdzenia |
| Obszary wykrywania i martwe strefy (**poza makietą P2 – P11**) | jasne pola: obszary wykrywania, ciemne: martwe strefy; wektor prędkości trzymać poza martwymi strefami | potwierdzone (s. 60) |
| Przeszkody w pionie (**poza makietą P2 – P11**) | pasek przeszkód (zrzut: pionowy pasek z kreskowaniem przy wysokości); ostrzeżenie – czerwono-pomarańczowy, odległość hamowania – czerwony; biała linia = położenie drona za 3 s | potwierdzone (s. 60) |
| Punkt startu i pilot | żółte „H” – punkt startu, niebieska kropka ze strzałką – kontroler; przy bliskim położeniu tylko punkt startu. Na zrzucie niewidoczne. **W makiecie:** żółte „H” i niebieska kropka (bez strzałki) w położeniu ILUSTRACYJNYM | potwierdzone (s. 60) |
| Odległość do punktu startu | pozioma odległość między punktem startu a dronem | potwierdzone (s. 60); miejsce na ekranie – do potwierdzenia |
| Nazwa trybu omijania przeszkód (**poza makietą P2 – P11**) | zrzut: napis w środku kompasu pod symbolem drona (skrót nazwy systemu producenta, tożsamy z napisem u góry ekranu); instrukcja nie opisuje tego napisu na wskaźniku, opisuje system w s. 48 | zrzut; znaczenie – do potwierdzenia |
| Nazwa w interfejsie symulatora (**poza makietą P2 – P11**) | nazwa producenta nie pojawia się w interfejsie; polska nazwa z [tryby-lotu.md](tryby-lotu.md): „Omijanie” (ustawienie „Avoid”, s. 45, 48); w P11 | tryby-lotu.md |
| Punkty trasy, PinPoint, cel dalmierza (RNG) | opisane w instrukcji (s. 60), poza zakresem P2 | potwierdzone (s. 60) |

## Źródła

- DJI Matrice 4 Series User Manual v1.0 2025.01, „Navigation Display” (s. 59–61), s. 66–67, s. 85 – pełny adres: [zrodla.md](zrodla.md).
- Zrzut ekranu aplikacji 4T (IMG_20260624_174727.jpg), przekazany przez właściciela 22.11.2026 – poza repozytorium.
- Makieta: `src/makieta/data.js` (`TELEMETRY`, `COMPASS`).
