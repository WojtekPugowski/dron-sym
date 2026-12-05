# Plan P5 – mapa i teren

**Cel pliku:** plan kroku P5 (mapa i teren) z [architektura-fizyki.md](architektura-fizyki.md) §9 – zakres, etapy, testy, kroki testu ręcznego, determinizm, dane terenu, wartości i ryzyka. **Dokument – bez implementacji.**

**Stan na 05.12.2026: P5 zamknięte** – etap 5 zaakceptowany przez Wojtka, test ręczny P5-12 i P5-13 OK (decyzje z 05.12.2026 – [wiedza/decyzje.md](wiedza/decyzje.md)). Następny krok: P17, etap 0 ([plan-szkolenie.md](plan-szkolenie.md)). Poprzednio – **stan na 28.11.2026: P5 etap 4 zamknięty – test ręczny 28.11.2026 OK (P5-7…P5-11, Z-6; Chrome = Node, wzorzec formatu 3 `c9ad1f77`, rewizja `2d33b0d`); następny – etap 5 (zamknięcie P5). Decyzje Wojtka z 28.11.2026: (1) kontakt z łagodnym stokiem przy dużej prędkości poziomej – znane ograniczenie do P9 (zadanie w architekturze); (2) wartość kontrolera `scenariusz` – przy najbliższej zmianie formatu dziennika (otwarta pozycja na kolejny format); (3) napis „Scenariusz: …” zatwierdzony.** Poprzednio – stan na 27.11.2026 (etap 4B). **4B wykonany w kodzie 27.11.2026** (commit „P5 etap 4B: dziennik format 3…”; nowa rewizja modelu = ten commit): dziennik format 3, komunikat o rozbiciu, obszar 1 odblokowany, odtworzenie lotu z obszaru 1 w Node; **do wykonania przez Wojtka: test ręczny P5-7…P5-11 i krok Z-6** ([test-reczny.md](test-reczny.md), sekcja „Lot w obszarze 1 – P5 etap 4B”). Wcześniej tego dnia: **Etap 3 zamknięty – P5-4…P5-6 zaliczone (Wojtek, 27.11.2026);** etap 4 podzielony na 4A i 4B (decyzje z 27.11.2026, punkt c, etap 4); **4A (model kolizji) wykonany w kodzie 27.11.2026** – obszar 1 nadal zablokowany. Stan na 26.11.2026: Etapy 1 i 2 zamknięte; etap 3A zrobiony, poprawiony po teście P5-3 i **zaliczony (P5-3 OK po poprawce, 60 FPS przy 5,8 mln trójkątów – ryzyko R8 nie wystąpiło)**; **etap 3B wykonany w kodzie (lista „Obszar”, napis źródła) – test ręczny P5-4…P5-6 do wykonania przez Wojtka**; wcześniej – 3A poprawiony po teście P5-3 (decyzje z 26.11.2026 – [wiedza/decyzje.md](wiedza/decyzje.md), „26.11.2026 – P5 etap 3A: wynik podglądu i poprawki”: wariant b – przeszkody jako słupy, kamera obserwatora, lądowisko, ostrość, odstęp kamery, położenie komunikatu). Etapy 3–5 **przepisane według decyzji z 25.11.2026** ([wiedza/decyzje.md](wiedza/decyzje.md), sekcje „P5 etap 2 (decyzje)” i „P5: kolizje z terenem i obiektami”): **dron nie przenika przez obiekty – kolizje wchodzą do P5 (nowy etap 4)**, scena obszaru 1 rysuje powierzchnię NMPT; mapa 2D z etykietami – P16. Poniżej stan z 24.11.2026: Wersja kodu 1.0.0 (bez zmian). Plan zaakceptowany przez Wojtka 24.11.2026 z decyzjami 1–13 i dodatkami ([wiedza/decyzje.md](wiedza/decyzje.md), sekcja „24.11.2026 – P5 (plan)”). Stan wyjściowy: commit `b7f6e1d` (zamknięcie P4), rewizja modelu `fd3e0c7`, dziennik w formacie 2, testy 360 + 1 pominięty.

---

## a) Zakres P5

**§9, P5:** obszar 1 Przybysławice (2,5 × 2,5 km) z punktem odniesienia w WGS84 (EPSG:2180 liczony tylko wewnętrznie), NMT, ortofotomapa i przeszkody z NMPT − NMT (obraz: przeszkody jako słupy – wariant b z 26.11.2026; kolizje – etap 4), serwowane statycznie, napis „Źródło danych: GUGiK, geoportal.gov.pl – ortofotomapa RRRR, NMT RRRR, NMPT RRRR, pobrano DD.MM.RRRR”; ~~wymaganie z 22.11.2026: etykiety mapy mają stały rozmiar, niezależny od powiększenia mapy~~ (→ P16, uproszczenie z 25.11.2026); scena 1×1 km jako obszar testowy.

Z decyzji przypisane do P5:
- **Odległość od terenu (NMT)** – decyzja z 22.11.2026 („Telemetria – wariant C”) i §9 P2. Wymaganie §7: odległość geometryczna do najbliższego punktu terenu z NMT, nie tylko AGL. Przypadki testowe: lot pod górę, lot ze szczytu nad doliną (H < 0); przeszkoda sztuczna > 105 m – tylko dane (`highestObstacleWithin` zamrożona, nieużywana). Symulator nie wymusza limitu.
- **Kolizje z terenem i obiektami (decyzja z 25.11.2026):** dron nie może przenikać przez żadne obiekty (pnie drzew, ściany, wzgórza); kolizje na powierzchni NMPT 1 m – etap 4 (część P9 przeniesiona wcześniej).

Poza P5:

| Krok | Co przejmuje |
|---|---|
| P7 | wizja i podczerwień 3D wykrywające przeszkody z danych terenu |
| P9 | pozostaje: CSC, zwalnianie przy lądowaniu, efekt przypowierzchniowy, ochrona przy lądowaniu (kolizje z terenem i obiektami oraz moduł terenu w `SIM_PATHS` – **w P5, etap 4**) |
| P11 | limity, unikanie przeszkód |
| P12 | wyświetlanie nakładki szkoleniowej z odległością od terenu; ekran pilota bez zmian (ALT względem startu) |
| P13 / P14 | przełącznik nakładki (P13); omówienie i ocena wyjątku „+15 m” (P14); **format dziennika 3 – już w P5, etap 4** (decyzja z 25.11.2026: suma kontrolna danych obszaru, rodzaj kontrolera, usunięcie record/shutter z `BUTTONS`) |
| P15 | jakość obrazu terenu: kafle ortofotomapy, szczegóły przy zbliżeniu, oświetlenie |
| P16 | strefy szkoleniowe i krok „sprawdzenie stref przed lotem”; **mapa 2D ze stałymi etykietami i wybór punktu startu na mapie** (przeniesione z P5, decyzja z 25.11.2026; dawny krok P5-9), razem z granicami obszaru lotu (STS-02) |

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
- **wybory 1–6 (przyjęte 24.11.2026):** format siatek – surowe Float32 little-endian, wiersze od północy, bez nagłówka (`nmt-1m.f32`, `nmt-5m.f32`, `nmpt-minus-nmt-1m.f32`; `nmt-5m.f32` usunięty w etapie 5, 05.12.2026); siatka obrazu 5 m (usunięta w etapie 5) – komórki 500 × 500 ze średnią 5 × 5 m (nie wierzchołki 501 × 501); ortofotomapa `orto-0625m.jpg` (JPEG jakość 90 – ILUSTRACYJNE, decyzja 7); na styku arkuszy NMPT pierwszeństwo arkuszy natywnych 1 m przed przeskalowanym b-1-3 (697 pikseli w kwadracie); NMPT − NMT liczone w Node (GDAL z Homebrew bez `muparser`); wartości ujemne NMPT − NMT obcięte do 0 (234 811 pikseli, minimum -0.92 m przed obcięciem);
- **układ lokalny obszaru (wybór 6):** początek = punkt odniesienia 50.155191755, 19.907535648; x – wschód, z – południe, y – w górę (jak w kodzie: `src/sim/scene.js`, `src/sim/flightModel.js`); EPSG:2180 tylko w sekcji pochodnej `src/areas/przybyslawice.json`;
- **znane ograniczenia (24.11.2026):** siatka 5 m (usunięta w etapie 5) tylko do obrazu (uśrednianie spłaszcza wierzchołki; siatka z punktów środkowych o 2,5 m węższa z każdej strony – wrócić w etapie 2/3); styk NMPT – pierwszeństwo arkuszy 1 m (697 pikseli); NMPT b-1-3 `-r max` – poszerzenie przeszkód do ok. 0,25 m (strona bezpieczna); styk NMT w miejscu B – zmiana faktury na cieniowaniu przy skoku w granicach szumu; ortofotomapa – ciemny blok lasu w narożniku północno-wschodnim (granica zdjęć w arkuszu źródłowym b-1-2, northing ok. 255744,5; szer., dł. ok. 50.1652512, 19.9233305 – 50.1652289, 19.9261313);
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

**Stan: zamknięty 25.11.2026.** Commity: 2A `dcbc3a2` (moduł i testy syntetyczne), 2B `ef2ef7a` (test na danych obszaru 1, decyzje, uproszczenie planu).

- Pliki: `src/sim/terrain.js` – odczyt siatki z `ArrayBuffer`; `heightAt` (trójkąty na środkach komórek, stała przekątna NW–SE – nie dwuliniowo), `aglAt`; `nearestTerrainDistance` – odległość geometryczna, pierścienie bloków + piramida (wynik dokładny, ten sam co pełne przeszukanie w promieniu AGL); zapytanie „najwyższa przeszkoda w promieniu R”; przejście układ obszaru ↔ układ symulacji (początek w punkcie startu). Tylko `+ − × ÷`, `Math.sqrt`, `Math.abs`, `Math.floor`, `Math.min`, `Math.max`; plik dopisany do listy reguły dmath w `test/core.test.js`; **poza `SIM_PATHS` do P9** (decyzja 12a; zapis w `CLAUDE.md`).
- Testy (teren syntetyczny): płaski (odległość = AGL); stok o znanym nachyleniu (odległość < AGL, wynik analityczny); lot pod górę (przykład 2 z [wiedza/przepisy.md](wiedza/przepisy.md)); ze szczytu nad doliną (przykład 3, H < 0); przeszkoda > 105 m w promieniu 50 m (dane; ocena wyjątku – P12/P14); skraj i poza obszarem; zgodność bitowa przy podmienionych `Math.*` (jak `test/browser-math.test.js`).
- Test ręczny: brak.
- Etap zrobiony, gdy: testy zielone; czas zapytania tylko mierzony i wypisywany, **bez budżetu** (decyzja z 25.11.2026; liczenie 10 razy na sekundę – ILUSTRACYJNE). Test na danych rzeczywistych: `test/terrain-data.test.js`.
- **Decyzje z 25.11.2026** ([wiedza/decyzje.md](wiedza/decyzje.md), sekcja „25.11.2026 – P5 etap 2 (decyzje)”): jedna powierzchnia – trójkąty na środkach komórek, stała przekątna NW–SE (**zamiast „dwuliniowo”**, 1b); pas 0,5 m – clamp, poza `bounds` – `null` / `poza`, `niepelne` (2a); pierścienie + piramida bloków 16 × 16 (ILUSTRACYJNE), wynik dokładny; budżet ≤ 2 ms – **zniesiony 25.11.2026**, tylko pomiar (3b); odległość do NMT, pod terenem `distance = 0` (4); `highestObstacleWithin` (5); układ symulacji od punktu startu, bez obrotu (6); reguła ścisła z `Math.min` / `Math.max`, kontrola little-endian (7). Etap w dwóch częściach (10b): **2A** – moduł i testy syntetyczne (25.11.2026); **2B** – dane rzeczywiste (zrobione), bez budżetu czasu.

### Etap 3 – scena obszaru 1 z NMPT, wybór obszaru, napis źródła (Sonnet)

Decyzje z 25.11.2026 („P5: kolizje z terenem i obiektami”): obraz terenu: **od 26.11.2026 wariant b** – teren z NMT (siatka 2 m, ILUSTRACYJNE) i przeszkody jako słupy z pionowymi ścianami (wcześniej powierzchnia NMPT jako jedna siatka – nieczytelna po teście P5-3); komunikat o przenikaniu **odpada** (kolizje – etap 4); obszar 1 jest na liście od etapu 3, ale **lot w nim dopiero po etapie 4** („w przygotowaniu”).

**3A – scena (zrobione 25.11.2026; poprawka po teście P5-3 – 26.11.2026; P5-3 zaliczony po poprawce 26.11.2026 – 60 FPS, R8 bez skutku, [wiedza/decyzje.md](wiedza/decyzje.md), „Wynik P5-3 po poprawce”):**
- `src/sim/terrainMesh.js` (bez DOM i three.js): **teren** – siatka 2 m z NMT, wyrównana do `bounds`, wierzchołki także na granicach (obszar 1: 1251 × 1251 = 1 565 001 wierzchołków, 3 125 000 trójkątów); **lądowisko** – wierzchołki w promieniu 4,83 m od startu (promień lądowiska 2 m + przekątna komórki) mają wysokość startu, dalej płynne przejście (smoothstep, 6 m – ILUSTRACYJNE) do NMT; **przeszkody (wariant b)** – słupy z pionowymi ścianami: komórka 2 m, wysokość = maksimum NMPT − NMT z 4 komórek 1 m, słup tylko powyżej progu 2 m (ILUSTRACYJNE), wierzch z ortofotomapą (UV z położenia), ściany ciemniejsze (0,6 – ILUSTRACYJNE); jedna złączona geometria: wierzchy + tylko odsłonięte ściany, bez szczelin u podstawy (obszar 1: 407 292 słupów, 950 756 ścian, 5 432 192 wierzchołków, 2 716 096 trójkątów); zapytania o powierzchnię obrazu (`terrainAt`, `surfaceAt`, `surfaceMaxAround`) dla kamer; UV (narożniki = narożniki ortofotomapy, wiersze od północy); układ sceny = układ symulacji (y = 0 na gruncie NMT w punkcie startu);
- `src/areas/loader.js`: opisy obszarów (`AREAS`), pobranie NMT 1 m, NMPT − NMT 1 m i ortofotomapy z `public/obszary/<id>/` z kontrolą rozmiaru; polskie komunikaty błędów;
- `src/sim/scene.js`: `createWorld(renderer, areaData)` – obszar testowy bez zmian; obszar 1: teren + słupy + tekstura `orto-0625m.jpg` (mipmapy, filtrowanie anizotropowe w maksimum karty), płaszczyzna za kwadratem (kolor ziemi, średnia wysokość krawędzi, z otworem na kwadrat), kierunki świata, lądowisko H na płaskim terenie (`alphaTest`, `polygonOffset`), płaszczyzna 120 m nad startem w środku kwadratu, mgła 800–2500 m, zasięg kamer 4000 m, cienie ±250 m wokół drona (słońce podąża za dronem); teren i słupy nie rzucają cieni (koszt);
- `src/sim/cameras.js`: `setFar`, `setClearance` (**żadna kamera poniżej powierzchni terenu i przeszkód** – odstęp 0,5 m, ILUSTRACYJNY), `enableObserver` – **kamera obserwatora** (`OrbitControls` z `three/addons`: lewy przycisk – obrót, kółko – przybliżenie, prawy przycisk – przesuwanie; przełączana klawiszem C / przyciskiem „następna”; tylko w podglądzie obszaru z danych);
- `src/sim/app.js`: **podgląd tylko dla dewelopera** – parametr adresu `?obszar=przybyslawice`; dron stoi na ziemi w punkcie startu; **start zablokowany** w `app.js` (gaz ograniczony do ≤ 0, gdy dron stoi; próg startu to 0,5, więc model się nie unosi; bez zmian w `flightModel.js` i innych plikach `SIM_PATHS`) z komunikatem „Obszar 1 w przygotowaniu – lot po etapie 4” (tłumaczenie robocze – [wiedza/komunikaty.md](wiedza/komunikaty.md)) pod wskaźnikiem kursu (112 px od góry); drążki na ziemi nie działają (stan oczekiwany); brak plików danych – komunikat i powrót do obszaru testowego.
- Testy: `test/terrain-mesh.test.js` (teren syntetyczny: siatka terenu = `heightAt` NMT poza lądowiskiem, wyrównanie pod lądowiskiem, słup tylko powyżej progu, wysokość słupa = maksimum z 4 komórek, tylko odsłonięte ściany, brak szczelin u podstawy, orientacja ścian, UV, zapytania o powierzchnię; loader: kontrola rozmiaru i błędy); na prawdziwych danych (pomijany z ostrzeżeniem bez plików): liczby, wysokość w punkcie startu = 0, wierzch słupów ≥ NMPT w rastrze 1 m, czas budowy (tylko wypisanie); obszar testowy bez zmian; **pliki `SIM_PATHS` bez zmian** (rewizja `fd3e0c7`, `test/chrome-log.test.js` nie pominięty).
- Test ręczny: **P5-3** – podgląd obszaru 1 (teren, ortofotomapa, słupy – budynki i drzewa, kierunki świata, lądowisko, kamera obserwatora, płynność, blokada startu).
- Wariant c (modele drzew, budynki z obrysów BDOT10k) – ewentualnie w P15.

**3B – interfejs (wykonane w kodzie 26.11.2026; test ręczny P5-4…P5-6 – Wojtek):** realizacja – `src/sim/areaSelect.js` (logika bez DOM: lista, pierwszeństwo adresu / `localStorage`, ładowanie z powrotem do obszaru testowego), `src/sim/terrainConsole.js` (`__sim.terrain`), `src/sim/app.js`, `index.html`, `src/sim/sim.css`, `CameraRig.disableObserver`, `world.dispose()`; decyzje – [wiedza/decyzje.md](wiedza/decyzje.md), „26.11.2026 – P5 etap 3B”; testy – `test/area-select.test.js`. Specyfikacja (stan sprzed realizacji):
- `src/sim/app.js`, `index.html`: lista „Obszar” (zmiana tylko na ziemi, nowa sesja jak przy profilu, `localStorage`; domyślnie obszar testowy), `areaId` do `session.start`; napis źródła zawsze (obszar testowy: „Obszar testowy – bez danych GUGiK”); komunikat „w przygotowaniu” dla obszaru 1 do etapu 4; komunikat przy braku plików danych i powrót do obszaru testowego; kontrola rozmiaru plików przy ładowaniu; ujednolicenie identyfikatora z makietą P2: `area1` → `przybyslawice` (decyzja 9a z 24.11.2026); odległość od terenu tylko w konsoli (`__sim.terrain…`).
- Testy: napis źródła z opisu obszaru (dokładne brzmienie); blokada wyboru obszaru w locie; `meta.exercise.areaId`; pliki `SIM_PATHS` bez zmian.
- Test ręczny: **P5-4** wybór obszaru, blokada w locie, „w przygotowaniu”, zapamiętanie wyboru; **P5-5** napis źródła na obu obszarach; **P5-6** brak plików danych – komunikat i powrót do obszaru testowego.
- Etap 3 zrobiony, gdy: P5-3…P5-6 zaliczone, rewizja `fd3e0c7`.
- **Wynik P5-4…P5-6 (Wojtek, 27.11.2026): OK** – etap 3 zamknięty (rewizja `fd3e0c7` do końca etapu 3). Brak plików danych – komunikat w wariancie „Zły rozmiar pliku…” (serwer deweloperski zwraca HTML 4872 B z kodem 200; **poprawka komunikatu – etap 5**). Potwierdzone oba rozwiązania 3B: parametr `?obszar=` nie zapisuje się i znika z adresu po zmianie listy; po braku danych lista i zapis wracają na obszar testowy.

### Etap 4 – kolizje z terenem i obiektami, format dziennika 3, nowy wzorzec Z-6 (Opus)

Część P9 przeniesiona wcześniej (decyzja z 25.11.2026); zmienia stan symulacji.

**Decyzje z 27.11.2026** (Wojtek; także [wiedza/decyzje.md](wiedza/decyzje.md), „27.11.2026 – P5 etap 4”):
- **Podział:** **4A** – model kolizji, `terrain.js` do `SIM_PATHS`, testy syntetyczne (obszar 1 nadal zablokowany, `IN_PREPARATION` bez zmian); **4B** – format dziennika 3 (SHA-256 siatek, rodzaj kontrolera, bez `record` / `shutter` w `BUTTONS`, format 2 odrzucany), komunikat o rozbiciu w interfejsie, odblokowanie obszaru 1, odtworzenie w Node, `test-reczny.md`; potem test ręczny P5-7…P5-11 i Z-6.
- **Przeszkody obszaru testowego także z kolizjami;** wymiary we wspólnym pliku danych dla sceny i modelu.
- **Obiekt w rastrze** = prostopadłościan 1 × 1 m (komórka siatki 1 m) od gruntu do NMPT, gdy NMPT − NMT > 2 m (ILUSTRACYJNE); niższe – traktowane jak grunt (znane ograniczenie).
- **Zderzenie z obiektem = rozbicie przy każdej prędkości** (także dach).
- **Promień kuli** = połowa przekątnej obrysu po rozłożeniu, z oficjalnych stron producenta, z datą odczytu; wymiary bez śmigieł → dodać promień śmigła, jeśli podana średnica, inaczej adnotacja „bez śmigieł, promień zaniżony”; brak danych – ILUSTRACYJNE. Promień w params profilu (**doprecyzowanie z 27.11.2026: osobne pole profilu `collision`, nie `params`** – `params` wchodzi do skrótu stanu; niżej).
- **Teren:** jeden próg na składową prędkości wzdłuż normalnej powierzchni; do P9 próg = największa prędkość opadania profilu (ze wszystkich trybów) + 1 m/s – ILUSTRACYJNE, żeby lądowanie bez zwalniania nie kończyło się rozbiciem; poniżej progu – zerowanie składowej w stronę powierzchni, bez ześlizgu, silniki stają jak dziś; kąt stoku bez limitu.
- **Po rozbiciu:** model zamrożony, zdarzenie `lot.rozbicie` (przyczyna `'obiekt'` | `'teren'`, prędkość, miejsce), koniec sesji z przyczyną, wyjście tylko resetem; komunikat w interfejsie (tłumaczenie robocze) – 4B.
- **Pod lądowiskiem w kolizjach ta sama płaska powierzchnia co w obrazie** (4,83 m + przejście 6 m – ILUSTRACYJNE), funkcja wspólna w `terrain.js`; odległość do limitu 120 m (i AGL) z surowego NMT.
- **Poza kwadratem** – płaszczyzna kolizji na wysokości płaszczyzny z obrazu.
- **Odległość od terenu tylko w konsoli** (`__sim.terrain`); HUD w P12.
- **Przelot między krokami:** gdy przesunięcie w kroku ≥ promień kuli – podkroki (przesunięcie w podkroku < promień).
- **Doprecyzowanie (odpowiedź Wojtka na pytanie z 4A, 27.11.2026):** promień kuli i próg terenu w **osobnym polu profilu `collision` { `promienKuliM`, `progTerenuMs` }** – poza `params`, poza skrótem stanu i panelem edycji parametrów; zapis w nagłówku dziennika – w formacie 3 (4B).

**4A – wykonane w kodzie 27.11.2026** (commit „P5 etap 4A: model kolizji…”; nowa rewizja modelu = ten commit):
- `src/sim/terrain.js` (w `SIM_PATHS`, reguła ścisła): wspólne `padFlatten`, `padFlatRadius`, `surroundHeight` (obraz i kolizje), stałe `MESH_STEP_M`, `PAD_RADIUS_M`, `PAD_BLEND_M`, `OBSTACLE_THRESHOLD_M` (re-eksport w `terrainMesh.js`; siatka obrazu bit w bit jak przed zmianą – test SHA-256 na danych syntetycznych i obszaru 1); świat kolizji obszaru z danych `createAreaCollisionWorld` (teren jak `heightAt` + wyrównanie pod lądowiskiem, płaszczyzna poza kwadratem, obiekty z rastra – tylko komórki w kwadracie 2r wokół środka kuli); świat obszaru testowego `createBoxWorld` + `testAreaBoxes`.
- `src/areas/test-1x1-przeszkody.json` (w `SIM_PATHS`) – przeszkody obszaru testowego dla sceny i modelu (osobny plik, nie pole w `test-1x1.json`: zmiana opisu obszaru, np. napisu źródła, nie zmienia rewizji modelu; tylko geometria przeszkód wpływa na model).
- `src/sim/flightModel.js`: kula – środek r nad pozycją modelu (pozycja = podstawa; płaska ziemia – bit w bit jak przed 4A), podkroki, kontakt z obiektem i terenem, rozbicie i zamrożenie; `src/sim/core/loop.js`: świat kolizji obszaru (`collisionWorldFor`), `lot.rozbicie` i `sesja.koniec` w kroku rozbicia, `crash` w skrócie stanu tylko po rozbiciu; `src/sim/session.js`: dziennik po rozbiciu zapisywany od razu; `src/profiles.js`: `collision` w profilach (promienie z odczytu stron producenta 27.11.2026 – [wiedza/bsp-4t.md](wiedza/bsp-4t.md), [wiedza/bsp-mini4.md](wiedza/bsp-mini4.md)).
- Testy: `test/collisions.test.js` (teren syntetyczny), `test/terrain-mesh.test.js` (obraz bez zmian); oba dzienniki wzorcowe odtwarzają się bez rozbieżności skrótów mimo nowej rewizji; `test/chrome-log.test.js` pominięty z ostrzeżeniem (nowy wzorzec Z-6 po 4B).
- Przyczyna końca sesji bez nowego pola dziennika (format 2): `lot.rozbicie` bezpośrednio przed `sesja.koniec` w tym samym kroku; pole przyczyny i parametry kolizji w nagłówku – format 3 (4B).

**4B – wykonane w kodzie 27.11.2026** (commit „P5 etap 4B: dziennik format 3…”; nowa rewizja modelu = ten commit; decyzje – [wiedza/decyzje.md](wiedza/decyzje.md), „27.11.2026 – P5 etap 4B”):
- **Dziennik format 3** (`src/sim/core/flightLog.js`, `loop.js`, `session.js`): `meta.areaSha256` { `nmt`, `obstacles` } – SHA-256 siatek NMT 1 m i NMPT − NMT 1 m liczone raz przy ładowaniu (`src/areas/loader.js`, `crypto.subtle.digest`; w Node to samo API), porównane z `src/areas/przybyslawice.json` – niezgodność = jak brak plików (komunikat „Nie wczytano obszaru…”, powrót na obszar testowy); obszar testowy – `null`; `meta.collision` { `promienKuliM`, `progTerenuMs` }; `meta.controller` – `'klawiatura'` | `'pad'` | `'pilot-usb'` (źródła wejścia `keyboard` / `gamepad` / `rc` w `app.js` – `CONTROLLER_OF_SOURCE`); zmiana źródła w sesji – wpis `settings` `controller` od następnego kroku i `ustawienia.zmiana` { klucz `'kontroler'` }; `end.przyczyna` (także w `sesja.koniec`) – `'reset'` | `'rozbicie'` | `'zmiana-ustawien'` | `'zamkniecie-karty'`; `BUTTONS` bez `record` / `shutter`; formaty 1 i 2 odrzucane z komunikatem.
- **Komunikat o rozbiciu** (`src/sim/crashNotice.js`, tłumaczenie robocze – [wiedza/komunikaty.md](wiedza/komunikaty.md)) w `area-notice` (pod kursem i kompasem) do resetu; model zamrożony, wyjście resetem albo zmianą profilu / kategorii / obszaru (nowa sesja).
- **Obszar 1 odblokowany:** `IN_PREPARATION` pusty, etykieta bez „w przygotowaniu”, blokada startu i komunikat „Obszar 1 w przygotowaniu…” usunięte z `app.js` (blokada gazu na czas ładowania obszaru zostaje); bez zmian: blokada zmiany obszaru w locie, pierwszeństwo `?obszar=` → `localStorage` → obszar testowy, napis źródła.
- **Odtworzenie w Node:** `test/replay-file.test.js` (`DZIENNIK=…`) – dziennik z obszaru 1: siatki z `public/obszary/przybyslawice/` przez `loadAreaData` (rozmiar, SHA-256 wobec opisu), SHA-256 wobec `meta.areaSha256` (niezgodność – odrzucenie z komunikatem), świat kolizji `collisionWorldOf` (ta sama funkcja co w aplikacji); brak plików – pominięcie z komunikatem (polecenie `tools/prepare-area.mjs`).
- Testy: `test/log-format.test.js` (format 3, odrzucenie formatu 2 na `dziennik-p3-bez-zoomu.json`), `test/collisions.test.js` (zapis → odtworzenie dziennika formatu 3 z rozbiciem na terenie syntetycznym; komunikat o rozbiciu; porównania z dziennikami formatu 2 usunięte – zgodność potwierdzona w `b4b4c2f`), `test/area1-flight.test.js` (dane obszaru 1, pomijany bez plików: SHA-256, lądowanie bez zwalniania na lądowisku, rozbicie, odtworzenie), `test/terrain-mesh.test.js` (SHA-256 w loaderze), `test/chrome-log.test.js` pominięty z ostrzeżeniem „format 2 – czeka na nowy wzorzec Z-6”.
- **Wynik testu ręcznego (Wojtek, 28.11.2026): P5-7…P5-11 i Z-6 OK – etap 4 zamknięty.** Następnie: etap 5.

**Scenariusze lotu do testu P5-7…P5-10 – 28.11.2026** (commit „P5: scenariusze lotu P5-7…P5-10…”; **poza `SIM_PATHS` – rewizja modelu bez zmian, `2d33b0d`**, format dziennika 3 bez zmian):
- `src/scenarios/autopilot.js` – prosty autopilot (prędkość zadana ∝ uchyb położenia, KP 0,5 1/s, kurs KP 2 1/s – ILUSTRACYJNE; nasycenie ±1; tylko + − × ÷, `Math.sqrt` / `abs` / `min` / `max`, sin / cos z dmath) i wykonawca faz `ScenarioRun` (jedna ramka wejścia na krok `FlightSession.stepTick`; przełącznik – te same wywołania co klawisze 1 / 2 / 3; po rozbiciu faza z bezpośrednim `model.step` – kontrola zamrożenia, poza dziennikiem); `src/scenarios/p5.js` – scenariusze `P5-7a`, `P5-7b`, `P5-8`, `P5-9`, `P5-10a`, `P5-10b`, `P5-10c` (obszar, profil, fazy, wynik), wysokość przelotu 40 m (najwyższy wierzchołek terenu i obiektów w pasie ±8 m wzdłuż tras – 20,5 m nad startem; zapas – ILUSTRACYJNE).
- Wejście scenariusza = zwykłe `inputs` i `settings` dziennika – odtwarzanie (replay, P5-11) nie potrzebuje modułu scenariuszy.
- Node: `test/scenarios-p5.test.js` (dane obszaru 1, pomijany bez plików; ziarno 1; wartości z [test-reczny.md](test-reczny.md); zapis → odtworzenie bit w bit; wypisuje wynik i skrót końcowy). Chrome: `__sim.scenariusz.lista()` / `uruchom(id)` / `przerwij()` w `src/sim/app.js` (tylko warstwa wejścia i interfejsu; napis „Scenariusz: …” – tłumaczenie robocze).
- **Nie zmieniono (wymagałoby pliku symulacji):** wartość `'scenariusz'` rodzaju kontrolera – lista `CONTROLLERS` w `src/sim/core/flightLog.js` jest w `SIM_PATHS` i walidowana w `SimLoop` i `importLog`; dziennik scenariusza ma rodzaj wybranego źródła wejścia (zwykle `'klawiatura'`). Decyzja – do Wojtka (przy najbliższej zmianie formatu).
- Ustalenie (Node, 28.11.2026): P5-10a z dokładnego zawisu na 1,5 m AGL – bez rozbicia (dron dotyka łagodnej części stoku ok. z −216 poniżej progu i wjeżdża po stoku); 10,3 m/s z `area1-flight` powstaje przy starcie z ziemi gazem do 1,5 m (prędkość wznoszenia unosi drona do ok. 2,6 m AGL) – scenariusz `P5-10a` odtwarza ten manewr.

Opis etapu sprzed podziału (25.11.2026):
- **Powierzchnia NMPT w modelu lotu:** kolizje na siatce 1 m (powierzchnia NMPT = NMT + NMPT − NMT); dron = kula o promieniu z wymiarów ze specyfikacji producenta z datą odczytu (**wymiarów nie ma w `bsp-4t.md` ani `bsp-mini4.md`** – „do uzupełnienia”, do czasu odczytu promień ILUSTRACYJNY); `src/sim/terrain.js` do `SIM_PATHS` (rewizja modelu się zmienia), reguła ścisła jak dla dmath zostaje.
- **Zderzenie z obiektem** (komórka NMPT wyraźnie ponad NMT) = rozbicie i koniec lotu (zdarzenie w dzienniku); **teren:** poniżej progu prędkości – przyziemienie (także na stoku), powyżej – rozbicie; progi – ILUSTRACYJNE, do sprawdzenia przy P9; lądowanie bez zwalniania – znane ograniczenie do P9.
- **Odległość od terenu** do limitu 120 m – z NMT (bez zmian).
- **Format dziennika 3** (LOG_FORMAT): suma kontrolna danych obszaru w nagłówku, rodzaj kontrolera, usunięcie `record` / `shutter` z `BUTTONS`; **nowy dziennik wzorcowy z Chrome (Z-6)** i nowa rewizja modelu.
- Odblokowanie lotu w obszarze 1 (usunięcie blokady z 3A, zniknięcie komunikatu „w przygotowaniu”).
- Testy: kolizje na terenie syntetycznym (ściana, drzewo jako bryła, wzgórze, przyziemienie na stoku, rozbicie), zgodność bitowa przy podmienionych `Math.*`, odtworzenie lotu z obszaru 1 w Node, format 3, nowy wzorzec; rewizja – nowa, `test/chrome-log.test.js` nie pominięty.
- Test ręczny: **P5-7** odległość od terenu w konsoli – na stoku (x 863, z −288 z testu 2B) i nad doliną, wobec AGL; **P5-8** przyziemienie na stoku; **P5-9** zderzenie z budynkiem lub drzewem (rozbicie); **P5-10** zderzenie z terenem; **P5-11** lot w obszarze 1 zapisany i odtworzony w Node (`test/replay-file.test.js`, `DZIENNIK=…`) oraz krok Z-6 (nowy wzorzec). (Dawny P5-9 – mapa 2D – przeniesiony do P16.)
- Etap zrobiony, gdy: P5-7…P5-11 zaliczone.

### Etap 5 – zamknięcie (Sonnet)

§9 P5 i P9 (stan, commity), §10, §8 (wartości ILUSTRACYJNE), [wiedza/decyzje.md](wiedza/decyzje.md), [wiedza/zrodla.md](wiedza/zrodla.md), [test-reczny.md](test-reczny.md) (stan na, sekcja P5, znane ograniczenia, „Nowe do sprawdzenia”), `CLAUDE.md` (położenie danych obszaru; moduł terenu w `SIM_PATHS`; format 3); **usunięcie `nmt-5m.f32` z opisu obszaru, narzędzia przygotowania i `public/`** (decyzja 4 z 25.11.2026). Etap zrobiony, gdy: akceptacja Wojtka.

**Stan (05.12.2026): etap 5 zaakceptowany, P5 zamknięte** (commit `7b5555b` „P5 etap 5: …”; pliki `SIM_PATHS` bez zmian – rewizja `2d33b0d`, format 3, bez nowego wzorca Z-6):
- warstwa `nmt-5m.f32` usunięta z `src/areas/przybyslawice.json` (z ograniczeniem o siatce 5 m i parametrem `renderGridM`), z `tools/prepare-area.mjs`, testów i `public/obszary/przybyslawice/`; pozostałych plików danych nie zmieniano, przygotowania nie uruchamiano ponownie (sumy w opisie obszaru bez zmian);
- komunikat przy braku plików (wynik P5-6): odpowiedź ze stroną HTML (`src/areas/loader.js`) = „Brak pliku danych obszaru…” – wszystkie trzy ładowane warstwy; testy w `test/terrain-mesh.test.js`;
- dokumentacja zamknięcia; test ręczny **P5-12, P5-13** ([test-reczny.md](test-reczny.md), „Zamknięcie P5 – etap 5”) – **OK (Wojtek, 05.12.2026)**.

Następny krok: P17, etap 0 ([plan-szkolenie.md](plan-szkolenie.md)).

## d) Determinizm

- Pliki rewizji modelu (`tools/model-revision.mjs`): `src/sim/core`, `src/sim/flightModel.js`, `src/sim/session.js`, `src/sim/zoom.js`, `src/profiles.js`, `src/input/gimbal.js`, `src/config.js`.
- **Etapy 1–3 nie zmieniają żadnego z nich** – rewizja zostaje `fd3e0c7`, format dziennika 2, oba stałe dzienniki bez zmian (w etapie 3 lot w obszarze 1 zablokowany w `app.js`).
- **Etap 4A (27.11.2026):** `SIM_PATHS` + `src/sim/terrain.js`, `src/areas/test-1x1-przeszkody.json` – nowa rewizja modelu; format dziennika nadal 2 (lot bez rozbicia daje te same skróty co przed 4A – oba dzienniki wzorcowe zgodne).
- **Scenariusze lotu (28.11.2026):** `src/scenarios/` poza `SIM_PATHS` – rewizja `2d33b0d` bez zmian (P5-11 i Z-6 – ważne).
- **Etap 4B (27.11.2026):** zmiany w `src/sim/core` (format 3) i `session.js` – nowa rewizja modelu (commit 4B); format dziennika 3; dzienniki formatu 2 odrzucane; wzorzec Z-6 w formacie 3 – w obszarze testowym (działa bez danych GUGiK).
- **Etap 4 zmienia model** (decyzja z 25.11.2026, zmiana decyzji 3a z 24.11.2026): `src/sim/terrain.js` wchodzi do `SIM_PATHS` (wcześniej P9, decyzja 12a), nowa rewizja modelu, **format dziennika 3** (suma kontrolna danych obszaru, rodzaj kontrolera, usunięcie `record` / `shutter` z `BUTTONS` – zmiana decyzji „format 3 w P13/P14”), nowy dziennik wzorcowy z Chrome (Z-6), odtworzenie lotu z obszaru 1 w Node. Reguła ścisła dla `terrain.js` (+ − × ÷, `Math.sqrt`, `Math.abs`, `Math.floor`, `Math.min`, `Math.max`) zostaje.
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
| Siatka obrazu terenu – krok | 2 m, teren z NMT – ILUSTRACYJNE (decyzja 4 z 25.11.2026, zmieniona 26.11.2026: wariant b – przeszkody jako słupy, nie powierzchnia NMPT; dawne 5 m zastąpione; `nmt-5m.f32` usunięty w etapie 5, 05.12.2026) |
| Próg wysokości słupa NMPT − NMT / komórka słupa | 2 m / 2 m – ILUSTRACYJNE (decyzja z 26.11.2026) |
| Ściany słupów – jasność względem wierzchu | 0,6 – ILUSTRACYJNE (26.11.2026) |
| Wyrównanie terenu pod lądowiskiem | promień lądowiska 2 m (kod sceny) + przekątna komórki = 4,83 m płasko; przejście do NMT 6 m (smoothstep) – ILUSTRACYJNE (decyzja 2a z 26.11.2026) |
| Odstęp kamery od powierzchni terenu i przeszkód | 0,5 m (przeszkody w promieniu 1 m) – ILUSTRACYJNE (decyzja 4 z 26.11.2026) |
| Położenie komunikatów obszaru i napisu źródła (3B) | komunikaty 112 px od góry, środek wolnej części ekranu (prawy margines 316 px / 16 px po zwinięciu panelu), do 560 px; napis źródła 8 px od dołu, panele HUD 46 px od dołu – ILUSTRACYJNE (decyzja z 26.11.2026) |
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
| Mgła 800–2500 m, zasięg kamery 4000 m, cienie ±250 m wokół drona | ILUSTRACYJNE (decyzja z 25.11.2026; `AREA_VIEW` w `scene.js`) |
| Płaszczyzna za kwadratem | kolor ziemi (0x8a7f6a – ILUSTRACYJNE) na średniej wysokości krawędzi, przykryta mgłą (decyzja z 25.11.2026) |
| Promień kuli drona | „Mini4” 0,2387 m (½ przekątnej 298 × 373 mm, rozłożony ze śmigłami); „4T” 0,3843 m (½ przekątnej 307,0 × 387,5 mm bez śmigieł + ½ · 10,8 in) – strony producenta, odczyt 27.11.2026 ([wiedza/bsp-mini4.md](wiedza/bsp-mini4.md), [wiedza/bsp-4t.md](wiedza/bsp-4t.md)); „4T + zestaw C5” – jak „4T” |
| Próg uderzenia w teren (składowa wzdłuż normalnej) | największe opadanie profilu + 1 m/s: „Mini4” 6 m/s, „4T” 9 m/s – ILUSTRACYJNE do P9 (decyzja z 27.11.2026) |
| Obiekt w rastrze (kolizje) | komórka 1 m z NMPT − NMT > 2 m = prostopadłościan od NMT do NMPT – ILUSTRACYJNE (decyzja z 27.11.2026); zderzenie = rozbicie przy każdej prędkości |
| Tolerancja wypychania kuli z terenu | 1e-9 m – numeryczna, ILUSTRACYJNE (`PUSH_EPS`, `flightModel.js`) |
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
- **R8** – **wynik testu P5-3 (26.11.2026): nie wystąpiło** – 60 FPS (licznik klatek Chrome) przy ok. 5,8 mln trójkątów, także w kamerze obserwatora z wysoka; bez zmiany progu i bez podziału siatki. Opis ryzyka: wydajność i pamięć: obraz obszaru 1 = teren 1,56 mln wierzchołków (3,1 mln trójkątów) + **407 tys. słupów (5,4 mln wierzchołków, 2,7 mln trójkątów)** – razem ok. 5,8 mln trójkątów w dwóch obiektach, bez podziału na kawałki i bez poziomów szczegółowości, ok. 250 MB w tablicach CPU (wierzchołki słupów ok. 190 MB); teren i słupy nie rzucają cieni; pomiar na sprzęcie – test ręczny P5-3; do zdecydowania po teście: wyższy próg, komórka 4 m, podział na kawałki z odcinaniem, usunięcie kopii tablic po wysłaniu do GPU.
- **R9** – drzewa jako słupy (komórka 2 m, pionowe ściany – wariant b z 26.11.2026): NMPT to powierzchnia z góry co 1 m – drzewo = pełna bryła od gruntu do wierzchołka korony (bez pni i prześwitów pod koronami); cienkie obiekty (linie, maszty kratowe) mogą nie występować; stan danych 2023. Uproszczenie po stronie bezpiecznej (rozbicie wcześniej, nie później).
- **R10** – pamięć: NMT 25 MB + NMPT − NMT 25 MB + bufory siatki ok. 70 MB + tekstura 4000 × 4000 px.
- **R7** – identyfikator: `przybyslawice` (§7) vs `area1` (makieta) → ujednolicenie w etapie 3 (decyzja 9a) – **zrobione w 3B (26.11.2026)**.

## h) Decyzje

Pytania 1–13 planu – rozstrzygnięte 24.11.2026: [wiedza/decyzje.md](wiedza/decyzje.md), sekcja „24.11.2026 – P5 (plan)”.

## i) Model dla etapów

| Etap | Model | Uzasadnienie |
|---|---|---|
| 1 | Opus | źródła, warunki, przeliczenie układów, rygor „bez liczb z pamięci” |
| 2 | Opus | geometria odległości, przypadki z przepisów, determinizm |
| 3 (3A scena, 3B interfejs) | Sonnet | integracja sceny i interfejsu wg specyfikacji; zabezpieczenie – test niezmienionej rewizji |
| 4 (kolizje, format 3, Z-6) | Opus | zmiana modelu, determinizm, nowa rewizja i wzorzec (decyzja 6 z 25.11.2026) |
| 5 | Sonnet | dokumentacja wg ustalonych wzorców |
| (mapa 2D) | – | przeniesiona do P16 |
