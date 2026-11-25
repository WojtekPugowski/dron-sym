# Plan P5 – mapa i teren

**Cel pliku:** plan kroku P5 (mapa i teren) z [architektura-fizyki.md](architektura-fizyki.md) §9 – zakres, etapy, testy, kroki testu ręcznego, determinizm, dane terenu, wartości i ryzyka. **Dokument – bez implementacji.**

**Stan na 25.11.2026.** Uproszczenie planu (etapy 3–5; decyzje z 25.11.2026 – [wiedza/decyzje.md](wiedza/decyzje.md), „Odpowiedzi do raportu 2A i uproszczenie P5”). Poniżej stan z 24.11.2026: Wersja kodu 1.0.0 (bez zmian). Plan zaakceptowany przez Wojtka 24.11.2026 z decyzjami 1–13 i dodatkami ([wiedza/decyzje.md](wiedza/decyzje.md), sekcja „24.11.2026 – P5 (plan)”). Stan wyjściowy: commit `b7f6e1d` (zamknięcie P4), rewizja modelu `fd3e0c7`, dziennik w formacie 2, testy 360 + 1 pominięty.

---

## a) Zakres P5

**§9, P5:** obszar 1 Przybysławice (2,5 × 2,5 km) z punktem odniesienia w WGS84 (EPSG:2180 liczony tylko wewnętrznie), NMT, ortofotomapa i ~~przeszkody z NMPT − NMT~~ (uproszczenie z 25.11.2026: bez przeszkód 3D – dane `nmpt-minus-nmt-1m.f32` zostają), serwowane statycznie, napis „Źródło danych: GUGiK, geoportal.gov.pl – ortofotomapa RRRR, NMT RRRR, NMPT RRRR, pobrano DD.MM.RRRR”; ~~wymaganie z 22.11.2026: etykiety mapy mają stały rozmiar, niezależny od powiększenia mapy~~ (→ P16, uproszczenie z 25.11.2026); scena 1×1 km jako obszar testowy.

Z decyzji przypisane do P5:
- **Odległość od terenu (NMT)** – decyzja z 22.11.2026 („Telemetria – wariant C”) i §9 P2. Wymaganie §7: odległość geometryczna do najbliższego punktu terenu z NMT, nie tylko AGL. Przypadki testowe: lot pod górę, lot ze szczytu nad doliną (H < 0); przeszkoda sztuczna > 105 m – tylko dane (`highestObstacleWithin` zamrożona, nieużywana). Symulator nie wymusza limitu.

Poza P5:

| Krok | Co przejmuje |
|---|---|
| P7 | wizja i podczerwień 3D wykrywające przeszkody z danych terenu |
| P9 | `heightAt(x, z)` w warstwie 9: przyziemienie i kolizje z terenem i przeszkodami; moduł terenu wchodzi do `SIM_PATHS` |
| P11 | limity, unikanie przeszkód |
| P12 | wyświetlanie nakładki szkoleniowej z odległością od terenu; ekran pilota bez zmian (ALT względem startu) |
| P13 / P14 | **format dziennika 3**: suma kontrolna danych obszaru w nagłówku, razem z rodzajem kontrolera (decyzja z 24.11.2026); przełącznik nakładki (P13); omówienie i ocena wyjątku „+15 m” (P14) |
| P15 | jakość obrazu terenu: kafle ortofotomapy, szczegóły przy zbliżeniu, oświetlenie |
| P16 | strefy szkoleniowe i krok „sprawdzenie stref przed lotem”; **mapa 2D ze stałymi etykietami i wybór punktu startu na mapie** (przeniesione z P5 etap 4, decyzja z 25.11.2026), razem z granicami obszaru lotu (STS-02) |

`ALT_LIMIT` (120 m nad startem) bez zmian.

## b) Stan wyjściowy – co jest, czego brakuje

Jest:
- `areaId` w rdzeniu: domyślnie `'test-1x1'` (`src/sim/core/loop.js:70`), w `meta.exercise` (`loop.js:106`) i w odtwarzaniu (`loop.js:324`).
- `DEFAULT_AREA` (`src/sim/session.js:26`); `{ areaId: DEFAULT_AREA, ...o }` (`session.js:72`) – `app.js` może podać obszar **bez zmiany session.js**.
- Ziemia w modelu = płaszczyzna `home.y` (`src/sim/flightModel.js:220-223`); wysokość względem startu (`flightModel.js:250`).
- Scena: płaski teren 1000 m (`src/sim/scene.js:6`, `75-103`), przeszkody tylko w obrazie (`105-159`), płaszczyzna 120 m nad startem (`170-185`), mgła 350–1400 m i cienie ±250 m (`240-255`).
- Ostrzeżenie HUD „WYSOKOŚĆ > 120 m NAD STARTEM” (`src/sim/hud.js:16`, `57`).
- Makieta P2: obszary z napisem-atrapą (`src/makieta/data.js:47-66`, identyfikator `area1`); mapa SVG z napisami skalowanymi razem z mapą (`src/makieta/main.js:104-110`, `makieta.css:37`).
- Typy `GeoAnchor`, `RasterLayer`, `Obstacle`, `ExerciseArea` – [architektura-fizyki.md](architektura-fizyki.md) §7.

Brakuje: danych terenu, narzędzia przygotowania i pliku opisu obszaru; przeliczenia WGS84 → EPSG:2180 (PROJ – decyzja 6a); modułu terenu; wyboru obszaru w interfejsie (`index.html` ma tylko źródło, kategorię i profil); sceny obszaru 1 i napisu źródła w symulatorze; (mapa 2D ze stałymi etykietami – przeniesiona do P16, 25.11.2026); potwierdzonych adresów WCS.

## c) Etapy

### Etap 1 – rozpoznanie usług, pobranie i przygotowanie danych (bez interfejsu)

**Krok 1.0 – tylko rozpoznanie usług (pierwszy, osobno) – zrobione 24.11.2026** (commit `c42e484`; skorowidze i PROJ – 24.11.2026): zapytania `GetCapabilities` (ewentualnie `DescribeCoverage`) dla NMT, NMPT i ortofotomapy, adresy ze stron Geoportalu / GUGiK czytanych w sesji; odpowiedzi poza repozytorium (`~/dev/sym_temp/gugik-rozpoznanie/`); sprawdzenie GDAL i PROJ bez instalacji; ustalenia w [wiedza/zrodla.md](wiedza/zrodla.md). **Żadnych zapytań z danymi** (`GetCoverage`, `GetMap`). **Pobranie danych – dopiero po zgodzie Wojtka, osobnym poleceniem.**

**Zmiana drogi (decyzje z 24.11.2026 – [wiedza/decyzje.md](wiedza/decyzje.md), sekcja „24.11.2026 – P5 etap 1”):** WCS 24.11.2026 nie dał danych (puste odpowiedzi NMT i ortofotomapy, biały obraz RGB zamiast wysokości NMPT) – **NMT, NMPT i ortofotomapa z arkuszy** (`url_do_pobrania` ze skorowidzów WFS), nie przez WCS:
- arkusze M-34-64-D-b-1-1, b-1-2, b-1-3, b-1-4 (same pokrywają cały kwadrat; bez arkuszy miejskich 7.127.\*);
- **NMT 2023** (skaning laserowy, 1,00 m); **NMPT 2023** (1,00 m; arkusz b-1-3 – 0,50 m, przeskalowany do 1 m `-r max`) – wspólna siatka 1 m; **ortofotomapa standardowa 2024 RGB** (0,25 m) → mozaika → 0,625 m = 4000 × 4000 px (ILUSTRACYJNE);
- przewidywany napis źródła: „Źródło danych: GUGiK, geoportal.gov.pl – ortofotomapa 2024, NMT 2023, NMPT 2023, pobrano DD.MM.RRRR” (data – do uzupełnienia przy pobraniu);
- najpierw po jednym arkuszu każdej warstwy (M-34-64-D-b-1-2) z kontrolą, pozostałe – po zgodzie Wojtka.

**Stan etapu 1 (24.11.2026): ZAMKNIĘTY** – P5-1 OK, P5-2 OK (Wojtek, 24.11.2026), porównanie wzrokowe zgodne (Wojtek + Claude: cały kwadrat, miejsce A, miejsce B, narożnik północno-wschodni); wybory 1–6 przyjęte ([wiedza/decyzje.md](wiedza/decyzje.md), sekcja „24.11.2026 – P5 etap 1 (zamknięcie)”). Szczegóły kroku 1.1 – **dane obszaru 1 pobrane i przygotowane** (decyzje z 24.11.2026 – [wiedza/decyzje.md](wiedza/decyzje.md), sekcja „24.11.2026 – P5 etap 1 (pełne pobranie)”):
- 12 arkuszy (NMT 2023, NMPT 2023, ortofotomapa standardowa 2024 RGB; M-34-64-D-b-1-1…4) z adresów `url_do_pobrania` skorowidzów – zgodne ze skorowidzem (godło, obiekt, rocznik, rozdzielczość); poza repozytorium: `~/dev/sym_temp/gugik-dane/arkusze/`;
- kwadrat dopasowany do siatki arkuszy (decyzja 2): EPSG:2180 (kolejność osi northing, easting) – northing 253362.5–255862.5, easting 563560.5–566060.5; środek kwadratu przesunięty względem punktu odniesienia o **0,38 m na zachód i 0,04 m na południe** (`tools/prepare-area.mjs`: easting −0,3791 m, northing −0,0376 m);
- narzędzie `tools/prepare-area.mjs` (GDAL 3.13.3, PROJ 9.9.0) – odtwarza całe przygotowanie, wynik powtarzalny (identyczne sumy SHA-256 przy dwóch uruchomieniach);
- pliki wynikowe w `public/obszary/przybyslawice/` (w `.gitignore`; decyzja 3) – Vite kopiuje `public/` do wersji publikowanej (`dist/`), napis źródła zawsze widoczny; opis i sumy SHA-256 – `src/areas/przybyslawice.json` (także `src/areas/test-1x1.json`);
- napis źródła: „Źródło danych: GUGiK, geoportal.gov.pl – ortofotomapa 2024, NMT 2023, NMPT 2023, pobrano 24.11.2026”;
- **wybory 1–6 (przyjęte 24.11.2026):** format siatek – surowe Float32 little-endian, wiersze od północy, bez nagłówka (`nmt-1m.f32`, `nmt-5m.f32`, `nmpt-minus-nmt-1m.f32`); siatka obrazu 5 m – komórki 500 × 500 ze średnią 5 × 5 m (nie wierzchołki 501 × 501); ortofotomapa `orto-0625m.jpg` (JPEG jakość 90 – ILUSTRACYJNE, decyzja 7); na styku arkuszy NMPT pierwszeństwo arkuszy natywnych 1 m przed przeskalowanym b-1-3 (697 pikseli w kwadracie); NMPT − NMT liczone w Node (GDAL z Homebrew bez `muparser`); wartości ujemne NMPT − NMT obcięte do 0 (234 811 pikseli, minimum -0.92 m przed obcięciem);
- **układ lokalny obszaru (wybór 6):** początek = punkt odniesienia 50.155191755, 19.907535648; x – wschód, z – południe, y – w górę (jak w kodzie: `src/sim/scene.js`, `src/sim/flightModel.js`); EPSG:2180 tylko w sekcji pochodnej `src/areas/przybyslawice.json`;
- **znane ograniczenia (24.11.2026):** siatka 5 m tylko do obrazu (uśrednianie spłaszcza wierzchołki; siatka z punktów środkowych o 2,5 m węższa z każdej strony – wrócić w etapie 2/3); styk NMPT – pierwszeństwo arkuszy 1 m (697 pikseli); NMPT b-1-3 `-r max` – poszerzenie przeszkód do ok. 0,25 m (strona bezpieczna); styk NMT w miejscu B – zmiana faktury na cieniowaniu przy skoku w granicach szumu; ortofotomapa – ciemny blok lasu w narożniku północno-wschodnim (granica zdjęć w arkuszu źródłowym b-1-2, northing ok. 255744,5; szer., dł. ok. 50.1652512, 19.9233305 – 50.1652289, 19.9261313);
- narzędzie: `GTIFF_SRS_SOURCE=EPSG` (układ GeoTIFF z rejestru EPSG) – sumy plików wynikowych bez zmian;
- **następny krok: etap 2** (moduł terenu) według planu.

**Krok 1.1 – po zgodzie Wojtka:**
- Pliki:
  - `src/areas/przybyslawice.json` – opis obszaru wg `ExerciseArea` / `RasterLayer`: punkt odniesienia tylko w WGS84, wielkość, układ wysokościowy, `acquiredYears` i `downloadedAt` każdej warstwy, rozdzielczość, sumy kontrolne plików, punkt startu, `status: 'szkic'`;
  - `src/areas/test-1x1.json` – obszar testowy;
  - `tools/prepare-area.mjs` – wywołuje GDAL i PROJ (Homebrew, tylko przygotowanie, nie w aplikacji): przeliczenie punktu odniesienia WGS84 → EPSG:2180 i zbieżność południków **przez PROJ** (bez własnego przeliczenia – decyzja 6a), mozaika arkuszy, przycięcie do kwadratu obszaru 1 w EPSG:2180, zwarte siatki NMT i NMPT − NMT na wspólnej siatce 1 m (NMPT 0,5 m → 1 m `-r max`), ortofotomapa 0,625 m = jedna tekstura 4000 × 4000 px (ILUSTRACYJNE);
  - dane: katalog poza gitem (dopisany do `.gitignore`), w repozytorium tylko opis obszaru z sumami kontrolnymi i narzędzie (decyzja 5b);
  - [wiedza/zrodla.md](wiedza/zrodla.md), [wiedza/decyzje.md](wiedza/decyzje.md).
- Testy automatyczne:
  - przeliczenie przez PROJ – punkty kontrolne **ze źródła urzędowego** (do uzupełnienia), dopuszczalny błąd oznaczony; test pomijany z ostrzeżeniem, gdy PROJ niedostępny (24.11.2026: `test/areas.test.js` – zgodność punktu odniesienia z sekcją pochodną, 1 mm; punkty urzędowe – nadal do uzupełnienia);
  - poprawność pliku opisu (w tym zakaz pól EPSG:2180 w zapisie źródłowym);
  - odczyt małej siatki próbnej, zgodność sum kontrolnych; testy aplikacji na terenie syntetycznym (bez pobranych danych).
- Test ręczny: **P5-1** – Wojtek uruchamia narzędzie przygotowania (polecenia [MacBook-terminal]); **P5-2** – NMT w punkcie odniesienia wobec punktu kontrolnego ok. 306 m n.p.m. (różnica zapisana; przyczyna – np. układ wysokości mapy PAŻP – otwarta). **24.11.2026:** opisane w [test-reczny.md](test-reczny.md), sprawdzone automatycznie (NMT 310,5 m, różnica +4,5 m; sumy powtarzalne).
- Etap zrobiony, gdy: dane w ustalonym miejscu, opis obszaru z prawdziwymi latami warstw i datą pobrania, punkt kontrolny porównany, `npm test` zielony, rewizja modelu `fd3e0c7`.

### Etap 2 – moduł terenu (logika bez DOM)

**Stan: zamknięty 25.11.2026.** Commity: 2A `dcbc3a2` (moduł i testy syntetyczne), 2B – commit „P5 etap 2B…” (test na danych obszaru 1, decyzje, uproszczenie planu).

- Pliki: `src/sim/terrain.js` – odczyt siatki z `ArrayBuffer`; `heightAt` (dwuliniowo), `aglAt`; `nearestTerrainDistance` – odległość geometryczna, przeszukiwanie ograniczone promieniem = AGL; zapytanie „najwyższa przeszkoda w promieniu R”; przejście układ obszaru ↔ układ symulacji (początek w punkcie startu). Tylko `+ − × ÷`, `Math.sqrt`, `Math.abs`, `Math.floor`; plik dopisany do listy reguły dmath w `test/core.test.js`; **poza `SIM_PATHS` do P9** (decyzja 12a; zapis w `CLAUDE.md`).
- Testy (teren syntetyczny): płaski (odległość = AGL); stok o znanym nachyleniu (odległość < AGL, wynik analityczny); lot pod górę (przykład 2 z [wiedza/przepisy.md](wiedza/przepisy.md)); ze szczytu nad doliną (przykład 3, H < 0); przeszkoda > 105 m w promieniu 50 m (dane; ocena wyjątku – P12/P14); skraj i poza obszarem; zgodność bitowa przy podmienionych `Math.*` (jak `test/browser-math.test.js`).
- Test ręczny: brak.
- Etap zrobiony, gdy: testy zielone; czas zapytania tylko mierzony i wypisywany, **bez budżetu** (decyzja z 25.11.2026; liczenie 10 razy na sekundę – ILUSTRACYJNE). Test na danych rzeczywistych: `test/terrain-data.test.js`.
- **Decyzje z 25.11.2026** ([wiedza/decyzje.md](wiedza/decyzje.md), sekcja „25.11.2026 – P5 etap 2 (decyzje)”): jedna powierzchnia – trójkąty na środkach komórek, stała przekątna NW–SE (**zamiast „dwuliniowo”**, 1b); pas 0,5 m – clamp, poza `bounds` – `null` / `poza`, `niepelne` (2a); pierścienie + piramida bloków 16 × 16 (ILUSTRACYJNE), wynik dokładny, budżet ≤ 2 ms – **zniesiony 25.11.2026**, tylko pomiar (3b); odległość do NMT, pod terenem `distance = 0` (4); `highestObstacleWithin` (5); układ symulacji od punktu startu, bez obrotu (6); reguła ścisła z `Math.min` / `Math.max`, kontrola little-endian (7). Etap w dwóch częściach (10b): **2A** – moduł i testy syntetyczne (25.11.2026); **2B** – dane rzeczywiste, budżet, dokumentacja.

### Etap 3 – scena obszaru 1, wybór obszaru, napis źródła, komunikat o przenikaniu

Uproszczenie z 25.11.2026: **bez przeszkód 3D z NMPT − NMT** (budynki i drzewa widoczne na ortofotomapie); plik `nmpt-minus-nmt-1m.f32` zostaje (ewentualne kolizje z drzewami – P9 lub później, do decyzji).

- Pliki:
  - `src/sim/scene.js` – `createWorld(renderer, area)`: obszar testowy bez zmian; obszar 1 – siatka trójkątów z NMT (krok 5 m; siatka 2,5 m węższa z każdej strony – decyzja 9 z 25.11.2026, do rozwiązania w tym etapie), prosta tekstura z ortofotomapy 4000 × 4000 px (decyzja 11a), lądowisko H na wysokości terenu; mgła, zasięg kamery i cienie dla 2,5 km;
  - `src/sim/app.js`, `index.html` – lista „Obszar” (zmiana tylko na ziemi, nowa sesja jak przy profilu, localStorage), `areaId` do `session.start`, przesunięcie obrazu o wysokość terenu w punkcie startu; napis źródła zawsze (obszar testowy: „Obszar testowy – bez danych GUGiK”); komunikat przy braku plików danych; przy ładowaniu tylko kontrola rozmiaru plików; odległość od terenu tylko w konsoli (`__sim.terrain…`);
  - **komunikat o znanym ograniczeniu przy wyborze obszaru 1** (decyzja z 24.11.2026): dron przenika przez wzniesienia do P9. Propozycja treści (tłumaczenie robocze, do zatwierdzenia, wpis do [wiedza/komunikaty.md](wiedza/komunikaty.md)): „Obszar 1: teren jest tylko obrazem – dron przenika przez wzniesienia i nie zejdzie poniżej punktu startu (ziemia i kolizje – w kolejnym kroku).”;
  - ujednolicenie identyfikatora obszaru z makietą P2: `area1` → `przybyslawice` (decyzja 9a).
- Testy: napis źródła z opisu obszaru (dokładne brzmienie); komunikat o przenikaniu tylko dla obszaru 1; blokada wyboru obszaru w locie; `meta.exercise.areaId`; **pliki `SIM_PATHS` bez zmian** (rewizja `fd3e0c7`, `test/chrome-log.test.js` nie pominięty).
- Test ręczny: **P5-3** wybór obszaru i blokada w locie, komunikat o przenikaniu przy obszarze 1; **P5-4** teren i ortofotomapa, kierunki świata; **P5-5** napis źródła na obu obszarach; **P5-6** odległość od terenu w konsoli – na stoku i nad doliną, wobec AGL; **P5-7** znane ograniczenie – przenikanie przez wzniesienia, brak zejścia poniżej startu (do P9); **P5-8** lot w obszarze 1 zapisany i odtworzony w Node (`test/replay-file.test.js`, `DZIENNIK=…`) – zgodny.
- Etap zrobiony, gdy: P5-3…P5-8 zaliczone, rewizja `fd3e0c7`.

### Etap 4 – przeniesiony do P16

Mapa obszaru 2D ze stałymi etykietami (`src/map/areaMap.js`, panel „Mapa obszaru”), wybór punktu startu na mapie i krok testu **P5-9** – **przeniesione do P16** (decyzja z 25.11.2026), razem ze strefami i granicami obszaru lotu (STS-02). W P5 punkt startu obszaru 1 zostaje w punkcie odniesienia (status „do potwierdzenia” bez zmian); ziemią w symulatorze jest NMT.

### Etap 5 – krótkie zamknięcie

§9 P5 (stan, commity), §10, §8 (nowe wartości ILUSTRACYJNE), [wiedza/decyzje.md](wiedza/decyzje.md), [wiedza/zrodla.md](wiedza/zrodla.md), [test-reczny.md](test-reczny.md) (stan na, sekcja P5, znane ograniczenia, „Nowe do sprawdzenia”), `CLAUDE.md` (położenie danych obszaru; moduł terenu pod regułą dmath, poza `SIM_PATHS` do P9). Etap zrobiony, gdy: akceptacja Wojtka.

## d) Determinizm

- Pliki rewizji modelu (`tools/model-revision.mjs`): `src/sim/core`, `src/sim/flightModel.js`, `src/sim/session.js`, `src/sim/zoom.js`, `src/profiles.js`, `src/input/gimbal.js`, `src/config.js`. **P5 nie zmienia żadnego z nich** (decyzja 3a): teren tylko w obrazie i w obliczeniach poza stanem symulacji; obszar przekazuje `app.js` przez `...o` w `session.js:72`.
- Rewizja zostaje `fd3e0c7`; **format dziennika zostaje 2** (`meta.exercise.areaId` istnieje, wyniki modelu nie zależą od obszaru). Nowy wzorzec z Chrome (Z-6) – niepotrzebny; oba stałe dzienniki bez zmian; P5-8 sprawdza odtworzenie lotu z obszaru 1.
- **Suma kontrolna danych obszaru w dzienniku – format 3**, w P13/P14 razem z rodzajem kontrolera (decyzja z 24.11.2026). W P5 – nie.
- Moduł terenu pod regułą dmath, poza `SIM_PATHS` do P9 (decyzja 12a).
- Przeliczenie WGS84 → EPSG:2180 i zbieżność południków – PROJ w narzędziu przygotowania (poza symulacją i poza aplikacją); w aplikacji tylko wynik (zasięg siatki w metrach) jako plik pochodny, nie zapis źródłowy.

## e) Dane terenu

- Źródło: Geoportal GUGiK – ortofotomapa, NMT, NMPT; warunki wg stron (21.11.2026): „bezpłatne i możliwe do dowolnego wykorzystania”; nazwy licencji nie szukamy (decyzja z 22.11.2026). Limit WCS 7 km² (strona PL; EN: 10 km²). Adresy WCS – z rozpoznania (krok 1.0, [wiedza/zrodla.md](wiedza/zrodla.md)).
- Obszar 1: środek 50.155191755, 19.907535648; kwadrat 2,5 × 2,5 km wzdłuż osi siatki EPSG:2180 (decyzja 1a). Wyliczenie PROJ 9.9.0 (24.11.2026, [wiedza/zrodla.md](wiedza/zrodla.md), sekcja „PROJ – EPSG:2180 i obszar 1”) – **do pliku opisu obszaru `src/areas/przybyslawice.json` (krok 1.1)**; EPSG:2180 tylko jako wartość pochodna, zapis źródłowy – WGS84:
  - punkt odniesienia: northing 254612.5376, easting 564810.8791;
  - kwadrat: northing 253362.5376–255862.5376, easting 563560.8791–566060.8791;
  - narożniki (szer., dł.): północno-zachodni 50.166571462, 19.890243192; północno-wschodni 50.166297842, 19.925253816; południowo-zachodni 50.144082900, 19.889825688; południowo-wschodni 50.143809497, 19.924819899;
  - zbieżność południków 0,6968° (kurs geograficzny = kurs w siatce + 0,6968°); północ siatki EPSG:2180 (decyzja 2a); punkt startu tymczasowo = punkt odniesienia, „do potwierdzenia” po sprawdzeniu NMPT − NMT (decyzja 8a); układ wysokości PL-EVRF2007-NH.
- Pobranie: Claude Code przez `curl` – najpierw tylko `GetCapabilities` (decyzja 4a), dane po zgodzie Wojtka; **od 24.11.2026 – arkusze z `url_do_pobrania`** (NMT 2023, NMPT 2023, ortofotomapa standardowa 2024 RGB), nie WCS. Przechowywanie: poza gitem, opis obszaru z sumami kontrolnymi w repozytorium (decyzja 5b). Przygotowanie: GDAL + PROJ z Homebrew (decyzja 6a).
- Wielkości (wyliczenie): NMT 1 m dla 2,5 km – ok. 2501² ≈ 6,25 mln próbek, ok. 25 MB jako Float32; NMPT – podobnie przy 1 m; ortofotomapa 0,625 m × 4000 px = 2500 m.

## f) Wartości

| Wartość | Źródło / status |
|---|---|
| 50.155191755, 19.907535648; 2,5 × 2,5 km (6,25 km²) | decyzje.md 22.11.2026; rola punktu (środek) i wielkość – potwierdzone 24.11.2026 (decyzja 1a) |
| Kwadrat wzdłuż osi EPSG:2180; północ siatki | decyzje 1a, 2a (24.11.2026) |
| WCS 7 km² (EN: 10 km²) | zrodla.md, strony Geoportalu 21.11.2026 |
| NMT 1 × 1 m; NMPT 0,5 m (miasta) / 1 m (pozostałe) | zrodla.md |
| Ortofotomapa GUGiK 0,05 m (miasta) / 0,10 m (poza miastami) | zrodla.md; wartość dla Przybysławic – do sprawdzenia w skorowidzu |
| NMPT EVRF2007, lata 2018–2021 | decyzje.md 22.11.2026 |
| Teren ok. 306 m n.p.m. w punkcie odniesienia | strefy-szkoleniowe.md – wartość wyliczona (426 − 120), interpretacja do sprawdzenia |
| 120 m, 105 m, 50 m, +15 m | przepisy.md – potwierdzone w kopiach tekstu, EUR-Lex PL do potwierdzenia |
| `ALT_LIMIT` = 120 m nad startem | kod 1.0.0, bez zmian (rozbieżność §10 nr 6) |
| Parametry odwzorowania EPSG:2180 | z PROJ (definicja układu w bazie PROJ); punkty kontrolne testu – **do uzupełnienia** ze źródła urzędowego |
| Siatka obrazu terenu – krok | 5 m – ILUSTRACYJNE (decyzja 7) |
| NMT do obliczeń | 1 m, pełna rozdzielczość (decyzja 7) |
| Ortofotomapa w aplikacji | 0,625 m = jedna tekstura 4000 × 4000 px – ILUSTRACYJNE (decyzja 7; kafle – P15) |
| Roczniki warstw obszaru 1 | ortofotomapa standardowa 2024 RGB (piksel 0,25 m), NMT 2023, NMPT 2023 – skorowidze WFS, 24.11.2026 (zrodla.md); decyzje z 24.11.2026 |
| NMPT – wspólna siatka | 1 m; arkusz b-1-3 (0,50 m) → 1 m `-r max` – decyzja z 24.11.2026 |
| Zbieżność południków w punkcie odniesienia | 0,69681428° – `proj -V` (PROJ 9.9.0), kontrola `cs2cs` (zrodla.md) |
| Częstość liczenia odległości od terenu | 10 razy na sekundę – ILUSTRACYJNE (decyzja 7) |
| Próg wysokości przeszkody z NMPT − NMT | nie dotyczy P5 (przeszkody 3D poza P5; decyzja z 25.11.2026) |
| Kwadrat obszaru 1 (EPSG:2180, northing, easting) | northing 253362.5–255862.5, easting 563560.5–566060.5 – decyzja 2 z 24.11.2026; przesunięcie środka 0,38 m W, 0,04 m S (`tools/prepare-area.mjs`) |
| NMT w punkcie odniesienia | 310.5 m (PL-EVRF2007-NH) – NMT 2023, `tools/prepare-area.mjs`; wobec ok. 306 m (PAŻP, wyliczone): +4,5 m – otwarta kwestia |
| NMPT − NMT: wartości ujemne | obcięte do 0 (decyzja z 24.11.2026); przed obcięciem 234 811 pikseli, min -0.92 m |
| Jakość JPEG ortofotomapy | 90 – ILUSTRACYJNE (decyzja 7 z 24.11.2026) |
| Mgła i zasięg kamery dla 2,5 km | ILUSTRACYJNE (etap 3) |
| Blok piramidy `nearestTerrainDistance` | 16 × 16 komórek – ILUSTRACYJNE (decyzja 3b z 25.11.2026); budżet czasu zapytania – brak (zniesiony 25.11.2026) |
| Wielkości plików | wyliczenie (punkt e) |

## g) Ryzyka i rozbieżności

Rozbieżności – wpisane do [architektura-fizyki.md](architektura-fizyki.md) §10 (nr 8–13). Ryzyka:
- **R1** – adresy i formaty WCS, ograniczenia liczby pikseli (krok 1.0).
- **R2** – formaty plików (GeoTIFF) – GDAL (decyzja 6a).
- **R3** – ograniczenie wielkości tekstury w kartach graficznych – 4000 px mieści się poniżej 4096 px; kafle – P15.
- **R4** – świeży klon bez danych terenu → komunikat i narzędzie przygotowania.
- **R5** – koszt zapytania o najbliższy punkt (przy 1 m i promieniu 120 m – ok. 45 tys. komórek, wyliczenie) → 10 razy na sekundę, nie 120 Hz.
- **R6** – punkt startu na budynku lub drzewach → sprawdzenie NMPT − NMT (decyzja 8a).
- **R7** – identyfikator: `przybyslawice` (§7) vs `area1` (makieta) → ujednolicenie w etapie 3 (decyzja 9a).

## h) Decyzje

Pytania 1–13 planu – rozstrzygnięte 24.11.2026: [wiedza/decyzje.md](wiedza/decyzje.md), sekcja „24.11.2026 – P5 (plan)”.

## i) Model dla etapów

| Etap | Model | Uzasadnienie |
|---|---|---|
| 1 | Opus | źródła, warunki, przeliczenie układów, rygor „bez liczb z pamięci” |
| 2 | Opus | geometria odległości, przypadki z przepisów, determinizm |
| 3 | Sonnet | integracja sceny i interfejsu wg specyfikacji; zabezpieczenie – test niezmienionej rewizji |
| 4 | – | przeniesiony do P16 (decyzja z 25.11.2026) |
| 5 | Sonnet | dokumentacja wg ustalonych wzorców |
