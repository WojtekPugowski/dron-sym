# BSP „4T” (Matrice 4T) – dane modelu

**Cel pliku:** dane techniczne modelu „4T” używane w symulatorze (`src/profiles.js`, profil `m4t`): osiągi, czujniki, bateria, gimbal, kamery.

**Stan na 27.11.2026.** (wymiary – odczyt strony spec. 27.11.2026, sekcja „Wymiary i kula kolizji”; dane ze strony spec. – odczyt 21.11.2026; wyszukiwanie prędkości N i pionu T – 23.11.2026; lista „Do sprawdzenia” – poz. 15 z 24.11.2026)

Źródła i skróty w tabelach:
- **spec.** – strona danych technicznych producenta <https://enterprise.dji.com/matrice-4-series/specs>, odczyt 21.11.2026,
- **instr.** – DJI Matrice 4 Series User Manual v1.0 2025.01, numer strony,
- **właściciel** – dane podane przez właściciela 20.11.2026 (w kodzie komentarz „DJI specs, stan 20.11.2026”).

Wartości podane 20.11.2026 przez właściciela porównano 21.11.2026 ze stroną spec.: wszystkie się zgadzają (wyjątek – gimbal, niżej).

## Osiągi

Strona spec. podaje wyłącznie wartości maksymalne, **bez przypisania do trybu lotu**. W kodzie (wersja 1.0.0) traktowane jako wartości trybu S – to założenie, nie dana producenta.

| Parametr | Max (spec.) | N | T (pozycja F) | Jednostka | Źródło | `verified` | Stan na |
|---|---|---|---|---|---|---|---|
| Prędkość wznoszenia | 10 | do uzupełnienia | bez limitu w UE (instr. s. 25) | m/s | spec. | true | 21.11.2026 |
| Prędkość opadania | 8 | do uzupełnienia | bez limitu w UE (instr. s. 25) | m/s | spec. | true | 21.11.2026 |
| Prędkość pozioma – przód | 21 | do uzupełnienia | 2,8 w UE (instr. s. 25) | m/s | spec. („at sea level, no wind”) | true | 21.11.2026 |
| Prędkość pozioma – tył | 18 | do uzupełnienia | 2,8 w UE | m/s | spec. | true | 21.11.2026 |
| Prędkość pozioma – bok | 19 | do uzupełnienia | 2,8 w UE | m/s | spec. | true | 21.11.2026 |
| Wznoszenie z akcesoriami | 6 | | | m/s | spec. | true | 21.11.2026 |
| Opadanie z akcesoriami | 6 | | | m/s | spec. | true | 21.11.2026 |
| Maks. pochylenie | 35 | | | ° | spec. („Max Pitch Angle”) | true | 21.11.2026 |
| Maks. prędkość wiatru | 12 | | | m/s | spec. – **„podczas startu i lądowania”** (przypis na stronie) | true | 21.11.2026 |
| Maks. czas lotu (bez wiatru) | 49 (śmigła standardowe), 46 (cichsze) | | | min | spec. – przy ok. 9 m/s, do 0% baterii | true | 21.11.2026 |
| Maks. czas zawisu (bez wiatru) | 42 / 39 | | | min | spec. – na poziomie morza, od 100% do 0% | true | 21.11.2026 |
| Maks. zasięg lotu (bez wiatru) | 35 / 32 | | | km | spec. – przy ok. 14 m/s | true | 21.11.2026 |
| Maks. pułap (nad poziomem morza) | 6000; 4000 z ładunkiem | | | m | spec. | true | 21.11.2026 |
| Dokładność zawisu | ±0,1 (system wizyjny), ±0,5 (GNSS), ±0,1 (RTK) | | | m | spec. („windless or breezy”) | true | 21.11.2026 |
| Temperatura pracy | −10 … 40 | | | °C | spec.; instr. s. 3 | true | 21.11.2026 |

**Luka w danych:** prędkości w trybie N – **do uzupełnienia** (brak na stronie spec. i w instrukcji – ponowne wyszukiwanie w pełnym tekście instrukcji i na stronie spec. 23.11.2026, wynik: brak; brzmienie – [tryby-lotu.md](tryby-lotu.md)). Prędkość pionowa w trybie T – instrukcja s. 25: „there is no limit for the ascent or descent speed” (wg N), bez liczby. Tryb A – brak wartości (w kodzie S, ILUSTRACYJNE). Model lotu używa wtedy wartości max i pokazuje to w HUD.

Strona spec. (odczyt 23.11.2026): „Maximum Ascent Speed With Accessories: 6 m/s”, „Max Descent Speed With Accessories: 6 m/s” – bez wskazania, których akcesoriów dotyczy; związek z zestawem C5 – **do uzupełnienia** (decyzja z 23.11.2026: pole wyboru „z akcesoriami” niezależne od profilu „4T + zestaw C5”, domyślnie wyłączone).

Wpływ warunków (instr., bez liczb): droga hamowania rośnie z wysokością lotu (s. 18); w trybie S wyraźnie dłuższa droga hamowania i większa czułość na drążki (s. 26); niska temperatura zmniejsza pojemność baterii i odporność na wiatr (s. 31–32).

## Masa

| Parametr | Wartość | Źródło | Stan na |
|---|---|---|---|
| Masa startowa (z baterią, śmigłami, kartą) | 1219 g (śmigła standardowe), 1229 g (cichsze) | spec. | 21.11.2026 |
| MTOM | 1420 g (standardowe), 1430 g (cichsze) | spec. | 21.11.2026 |
| MTOM wg deklaracji C2 | 1430 g | instr. s. 101 | 21.11.2026 |
| Maks. ładunek | 200 g | spec. | 21.11.2026 |
| Klasa UAS | C2 | instr. s. 101 | 21.11.2026 |

## Wymiary i kula kolizji (P5 etap 4A)

Odczyt strony <https://enterprise.dji.com/matrice-4-series/specs>, **27.11.2026** (tylko odczyt; wartości dosłownie, sekcja „Aircraft”; wymiary wspólne dla 4T i 4E – strona ich nie rozdziela):

| Pozycja na stronie | Wartość (dosłownie) |
|---|---|
| Dimensions | „Folded: 260.6×113.7×138.4 mm (L×W×H)” |
| Dimensions | „Unfolded: 307.0×387.5×149.5 mm (L×W×H)” |
| (przypis) | „Maximum dimensions excluding propellers.” – wymiary **bez śmigieł** |
| Diagonal Wheelbase | „438.8 mm” |
| Propeller Size | „10.8 in” |
| Propeller Model | „1157F (standard propellers)”, „1154F (low noise propeller)” |

Wyliczenie promienia kuli (decyzja z 27.11.2026: ½ przekątnej obrysu po rozłożeniu; bez śmigieł → + promień śmigła): ½ · √(307,0² + 387,5²) mm = **247,19 mm**; śmigło 10,8 in = 274,32 mm → promień **137,16 mm** (**10.8 in przyjęte jako średnica (konwencja, nie dosłownie ze strony); promień zawyżony – obrys ramion + pełny promień śmigła, po stronie bezpiecznej** – potwierdzone przez Wojtka 27.11.2026); razem **384,35 mm → `promienKuliM` 0,3843 m** (`src/profiles.js`, `collision`). Profil „4T + zestaw C5” – ten sam obrys: strona nie podaje wymiarów zestawu spadochronowego (spadochron tylko jako odnośnik). Wysokość (149,5 mm) nie wchodzi do promienia (kula opisana na obrysie w poziomie).

Próg uderzenia w teren (`progTerenuMs`): największa prędkość opadania profilu (8 m/s) + 1 m/s = **9 m/s – ILUSTRACYJNE** do P9.

## Gimbal

| Parametr | Wartość | Źródło | `verified` | Stan na |
|---|---|---|---|---|
| Pochylenie – zakres sterowalny („Controllable Rotation Range”, 4T) | −90 … +70° | spec. | **false** | 21.11.2026 |
| Pochylenie – limit programowy („Soft Limits”, 4T) | −90 … +35° | spec. | **false** | 21.11.2026 |
| Pochylenie – limit mechaniczny (4T) | −140 … +113° | spec. | true | 21.11.2026 |
| Przechylenie – limit programowy / mechaniczny | ±47° / ±52° | spec. | true | 21.11.2026 |
| Obrót (pan) | niesterowalny ręcznie (limit programowy ±60°) | spec. | true | 21.11.2026 |
| Maks. prędkość pochylenia | 100 °/s | spec. | true | 21.11.2026 |
| Stabilizacja | 3 osie | spec. | true | 21.11.2026 |

**Sprzeczność (35° vs 70°):** ta sama strona spec. podaje dla 4T zakres sterowalny −90…+70° i limit programowy −90…+35°. Dla modelu 4E oba zakresy to −90…+35°. Instrukcja zakresu nie podaje (s. 30: tylko sterowanie kółkiem gimbala lub na ekranie). W kodzie −90…+70°, `verified: false` – **sprawdzić w aplikacji** producenta.

Zachowanie (instr.): podczas RTH gimbal domyślnie sam ustawia kamerę w kierunku trasy powrotu; ruch kółkiem gimbala to wyłącza (s. 37). Nad punktem startu kamera obraca się w dół (s. 37). Silnik gimbala może przejść w tryb ochrony po przeszkodzie lub zderzeniu (s. 31).

## Kamery

| Parametr | Wartość | Źródło | Stan na |
|---|---|---|---|
| Szeroka – FOV | 82°, ekw. 24 mm, f/1.7, ostrość 1 m – ∞ | spec. | 21.11.2026 |
| Średni tele – FOV | 35°, ekw. 70 mm, f/2.8, ostrość 3 m – ∞ | spec. | 21.11.2026 |
| Tele – FOV | 15°, ekw. 168 mm, f/2.8, ostrość 3 m – ∞ | spec. | 21.11.2026 |
| Zoom cyfrowy (tele) | 16× (hybrydowy 112×) | spec. | 21.11.2026 |
| Termowizja | 640 × 512, DFOV 45°, ekw. 53 mm, zoom cyfrowy 28×, 30 Hz | spec. | 21.11.2026 |
| Dalmierz laserowy | zasięg 1800 m (cel 20%), martwa strefa 1 m | spec. | 21.11.2026 |
| Wideo | 3840 × 2160 / 1920 × 1080 @ 30 fps | spec. | 21.11.2026 |

Założenie w kodzie (`ilustracyjne`): FOV kamery szerokiej traktowany jako kąt po przekątnej. Strona spec. pisze „FOV” (dla termowizji wprost „DFOV”) – nadal do potwierdzenia.

## Bateria

| Parametr | Wartość | Źródło | Stan na |
|---|---|---|---|
| Pojemność | 6741 mAh | spec. | 21.11.2026 |
| Napięcie nominalne / maks. ładowania | 14,76 V / 17,0 V | spec. | 21.11.2026 |
| Ogniwa | Li-ion 4S | spec. | 21.11.2026 |
| Energia | 99,5 Wh | spec. | 21.11.2026 |
| Masa | 401 g (spec.); 400 g (instr. s. 102) | spec., instr. | 21.11.2026 |
| Prąd rozładowania | 4C | spec. | 21.11.2026 |
| Liczba cykli | 200 | spec.; instr. s. 99 | 21.11.2026 |
| Temperatura ładowania | 5 … 40 °C; idealna 22 … 28 °C; ładowanie przerwane powyżej 55 °C ogniw | spec.; instr. s. 31 | 21.11.2026 |
| Ładowanie w niskiej temperaturze | nieobsługiwane | spec. | 21.11.2026 |
| Minimalna temperatura użycia | poniżej −10 °C bateria nie działa | instr. s. 31 | 21.11.2026 |
| Wskazanie poziomu (diody) | 8 przedziałów: 0–12, 13–25, 26–37, 38–50, 51–62, 63–75, 76–91, 92–100% | instr. s. 33 | 21.11.2026 |
| Hibernacja | poniżej 10% przy bezczynności | instr. s. 32 | 21.11.2026 |

Zachowanie (instr.):
- **Niska temperatura** (s. 31–32): pojemność wyraźnie spada; po starcie zawisnąć na chwilę, aby ogrzać baterię; przed startem ogrzać do temperatury pokojowej; mniejsza odporność na wiatr.
- **Niski poziom** (s. 39): gdy energii starcza tylko na powrót – ostrzeżenie i odliczanie, potem RTH z niskiej baterii; po anulowaniu – automatyczne lądowanie, gdy energii starcza tylko na zejście z bieżącej wysokości. Szczegóły: [tryby-lotu.md](tryby-lotu.md).
- **Krytycznie niski poziom** (s. 32): zalecenie natychmiastowego lądowania; przy automatycznym lądowaniu drążek gazu może podnieść drona; wyczerpanie baterii = upadek (s. 39).
- Ochrona przed nadmiernym rozładowaniem nie działa w locie (s. 32).

Brak w instrukcji i na stronie spec.:
- progi procentowe niskiego i krytycznego poziomu baterii,
- zakres ustawień progów w aplikacji,
- samopodgrzewanie baterii (instrukcja mówi tylko o ogrzaniu zawisem lub przed startem),
- czas ładowania baterii lotu.

## Czujniki

| Czujnik | Zakres / warunki | Źródło | Stan na |
|---|---|---|---|
| Typ | dookólny system wizyjny dwuokularowy + czujnik podczerwieni 3D na spodzie | spec.; instr. s. 9, 45 | 21.11.2026 |
| Wizja – przód | pomiar dwuokularowy 0,4–22,5 m; „Measurement Range” 0,4–200 m; unikanie przy prędkości ≤ 21 m/s; FOV 90° poziomo, 135° pionowo | spec. | 21.11.2026 |
| Wizja – tył | 0,4–22,5 m; 0,4–200 m; ≤ 21 m/s; FOV 90° / 135° | spec. | 21.11.2026 |
| Wizja – boki | 0,5–32 m; 0,5–200 m; ≤ 21 m/s; FOV 90° / 90° | spec. | 21.11.2026 |
| Wizja – dół | 0,3–18,8 m; unikanie przy prędkości ≤ 10 m/s; FOV 160° przód–tył i lewo–prawo | spec. | 21.11.2026 |
| Wizja – warunki | przód, tył, boki, góra: drobna tekstura, dobre światło; dół: bogata tekstura, odbicie rozproszone > 20%, oświetlenie nie słabsze niż nocne miasto | spec. | 21.11.2026 |
| Wizja – pozycjonowanie bez GNSS | dolny system wizyjny, najlepiej 0,5–30 m nad ziemią | instr. s. 46 | 21.11.2026 |
| Wizja – nie działa | powierzchnie jednolite, odbijające, woda / szkło, ruchome obiekty, gwałtowne zmiany światła, < 0,5 lx lub > 40 000 lx, powtarzalne wzory, małe obiekty (gałęzie, przewody), konstrukcje kratowe i liny; widoczność < 100 m | instr. s. 46–47 | 21.11.2026 |
| Światło pomocnicze | na spodzie; domyślnie samo przy słabym świetle do 5 m po starcie | instr. s. 45 | 21.11.2026 |
| Podczerwień 3D | na spodzie; zasięgu brak w instrukcji i na stronie spec.; wpływa na limit wysokości przy słabym GNSS (instr. s. 17) | instr. s. 9, 17, 45 | 21.11.2026 |
| GNSS | GPS + Galileo + BeiDou (+ GLONASS tylko z RTK) | spec. | 21.11.2026 |
| RTK | wbudowany; RTK Fix 1 cm + 1 ppm poziomo, 1,5 cm + 1 ppm pionowo | spec.; instr. s. 35 | 21.11.2026 |
| Kompas | zakłócenia (budynki, metal) → ATTI przy braku wizji; kalibracja sygnalizowana kontrolką | instr. s. 17, 25, 27 | 21.11.2026 |
| IMU | kalibracja w aplikacji (np. przy dryfie gimbala) | instr. s. 100 | 21.11.2026 |
| Barometr | brak w instrukcji i na stronie spec. | | 21.11.2026 |
| Radar | brak w instrukcji i na stronie spec. | | 21.11.2026 |
| LiDAR | wspomniany w instrukcji: „forward-facing LiDAR” wznosi drona nad przeszkodą przy RTH (s. 43); strona spec. nie wymienia LiDAR w czujnikach – **sprzeczność do wyjaśnienia** | instr. s. 43 | 21.11.2026 |
| ADS-B (odbiornik) | ostrzeżenia o załogowych statkach powietrznych w promieniu 10 km | instr. s. 49 | 21.11.2026 |

W trybie S systemy wizyjne są wyłączone (instr. s. 26). Wyłączenie pozycjonowania wizyjnego i wykrywania przeszkód: zawis tylko na GNSS, bez wykrywania przeszkód i bez samoczynnego zwalniania przy opadaniu blisko ziemi; działa tylko w locie ręcznym, nie w RTH i lądowaniu automatycznym (instr. s. 45). Tryby, unikanie przeszkód i ATTI: [tryby-lotu.md](tryby-lotu.md).

Uwaga: dwie wartości zasięgu na kierunek (np. 0,4–22,5 m i 0,4–200 m) – strona spec. opisuje pierwszą jako „Binocular Measurement Range”, drugą jako „Measurement Range” bez wyjaśnienia; który zasięg dotyczy unikania przeszkód – do uzupełnienia.

## Kontroler

Strona spec. wymienia kontroler **DJI RC Plus 2 Enterprise** (model TKPL 2) dla 4T/4E: ekran 7,02″, 1920 × 1200; zasięg transmisji 12 km (CE), 25 km (FCC). Instrukcja nazwy modelu w tekście nie podaje. Elementy kontrolera (instr. s. 10–11): przełącznik trybów F/N/S, przycisk RTH (przytrzymanie = start, ponowne naciśnięcie = anulowanie), przycisk pauzy lotu, kółko gimbala, kółko zoomu, przycisk nagrywania, przycisk ostrości / migawki, przyciski konfigurowalne C1–C4, L1–L3, R1–R3.

## Akcesoria – „4T + zestaw C5”

Profil drona = model + akcesoria (decyzja z 21.11.2026). Zestaw C5: spadochron Flying Eye, +185 g, klasa C5 – **źródło wtórne** (oferta megadron.pl, przekazana przez właściciela 21.11.2026; strony nie czytano).

| Parametr | Wartość | Źródło |
|---|---|---|
| Masa dodatkowa | +185 g | źródło wtórne |
| Klasa UAS z zestawem | C5 | źródło wtórne; wymagania – [przepisy.md](przepisy.md) |
| Wyzwalanie, niezależne łącze, minimalna wysokość, prędkość opadania na spadochronie, silniki po wyzwoleniu, komunikaty, MTOM | do uzupełnienia | dokumentacja producenta spadochronu |

## Do sprawdzenia w aplikacji na zestawie 4T

**Stan na 24.11.2026.** Lista pytań, na które nie odpowiadają instrukcja ani strona spec.; wpisy przeniesione z tabel i uwag w tym pliku, w [tryby-lotu.md](tryby-lotu.md), [start-ladowanie.md](start-ladowanie.md) i [decyzje.md](decyzje.md) (nie zbierano ich od nowa). Pola ILUSTRACYJNE w panelu ustawień makiety P2 (`makieta-p2.html`) odsyłają do tej sekcji. Strony „s.” – instrukcja, jak wyżej.

| # | Obszar | Do sprawdzenia | Co wiadomo (źródło) |
|---|---|---|---|
| 1 | Bateria | progi niskiego i krytycznego poziomu: wartości domyślne, zakres ustawień; podgrzewanie (samopodgrzewanie) | brak w instrukcji i na stronie spec.; instrukcja: ogrzać zawisem lub przed startem (s. 31–32); zasada rezerwy na powrót i zejście (s. 39) – sekcja „Bateria” wyżej |
| 2 | Utrata sygnału | dostępne opcje akcji (Signal Lost Action) | instrukcja opisuje tylko RTH (s. 40); „Zawis” i „Lądowanie” – decyzja z 21.11.2026, ILUSTRACYJNE ([tryby-lotu.md](tryby-lotu.md)) |
| 3 | RTH | zakres ustawienia wysokości RTH; rodzaje | domyślna wysokość 100 m (s. 37); zakres – brak w instrukcji; rodzaje: Optymalny, Zadany, po trasie przelotu, opcja „Direct Landing” (s. 40, 42–43) |
| 4 | Gimbal | pochylenie w górę ponad +35° (sterowalny +70° vs limit programowy +35°) | strona spec. – sprzeczność; w kodzie +70°, `verified: false` – sekcja „Gimbal” wyżej |
| 5 | Przeszkody | odległości ostrzegania i hamowania (domyślne, zakres); opcje akcji | wartości – brak w instrukcji (s. 60 opisuje tylko wskaźnik); opcje: Avoid / Brake / wyłączone (s. 45, 48) |
| 6 | Pozycja F | domyślne ustawienie pozycji F; relacja trybu T do trybu niskiej prędkości | w dronie – brak w instrukcji; w symulatorze domyślnie A (decyzja właściciela); w UE pozycja F (T) włącza tryb niskiej prędkości 2,8 m/s (s. 25); czy aplikacja na zestawie pozwala zmienić T/A w locie – dla porównania; w symulatorze: pozycja F (T/A) – zmiana na ziemi i w locie, wyłącznie przy przełączniku w F; w N/S niedostępna (decyzja 23.11.2026) |
| 7 | Czujniki | lista pozycji „Sensor Status” w aplikacji; czy istnieje LiDAR | instrukcja wspomina „forward-facing LiDAR” przy RTH (s. 43), strona spec. go nie wymienia – sekcja „Czujniki” wyżej; [../architektura-fizyki.md](../architektura-fizyki.md) §10, pkt 3 |
| 8 | Prędkości w trybie N | maksymalne prędkości poziome i pionowe w N | „do uzupełnienia” – brak na stronie spec. i w instrukcji (sekcja „Osiągi” wyżej) |
| 9 | Utrata GNSS i wizji | zachowanie w N i S przy utracie GNSS i wizji | opis ogólny: automatyczne ATTI, gdy wizja niedostępna i GNSS słaby (s. 25); w S wizja wyłączona (s. 26); szczegóły – brak ([tryby-lotu.md](tryby-lotu.md)) |
| 10 | Lądowanie (dla P9) | od jakiej wysokości dron zwalnia przy ziemi i do jakiej prędkości | brak w źródłach; przy wyłączonej wizji dron nie zwalnia samoczynnie (s. 45); ochrona przy lądowaniu – komunikat na 0,5 m (s. 44) – [start-ladowanie.md](start-ladowanie.md) |
| 11 | Telemetria – skrót „D” | skrót odległości od punktu startu w aplikacji | instrukcja: „Home Point Distance” (s. 60), bez skrótu; na zrzucie brak – [telemetria-4t.md](telemetria-4t.md) |
| 12 | Telemetria – „0°” na zrzucie | co oznacza wartość „0°” w lewej kolumnie telemetrii (nie przypisano do gimbala – decyzja z 22.11.2026) | instrukcja wymienia „Gimbal Tilt” (s. 61) osobno; przypisanie do „0°” – brak |
| 13 | Telemetria – jednostki VS i WS | jednostki prędkości pionowej i prędkości wiatru | zrzut nie podpisuje; instrukcja nie podaje (s. 61) |
| 14 | Telemetria – AMSL (w aplikacji ASL) | układ odniesienia wysokości nad poziomem morza we wskaźniku (np. EGM96) | instrukcja: „Altitude (ASL)” bez opisu (s. 61); w ustawieniach tras „ASL (EGM96)” (s. 85) – przed P12 |
| 15 | Zoom (dla P4) | zachowanie zoomu: ciągły czy skokowy; progi zmiany obiektywu (szeroki / średni tele / tele); prędkość kółka zoomu; sposób powrotu do 1× | strona spec.: FOV 82° / 35° / 15°, ekw. 24 / 70 / 168 mm, zoom cyfrowy 16×, hybrydowy 112× (sekcja „Kamery” wyżej); instrukcja: kółko zoomu na kontrolerze (s. 10–11); w symulatorze zoom ciągły, progi wyliczone z ekw. ogniskowych i ×2 na sekundę – ILUSTRACYJNE (decyzja z 24.11.2026) |
| 16 | Kontroler – podłączenie do komputera | czy DJI RC Plus 2 Enterprise jest widoczny w systemie (USB HID / port szeregowy / tylko pliki); zachowanie pokrętła zoomu i przełącznika F/N/S po podłączeniu | 24.11.2026 (MacBook, macOS): `system_profiler SPUSBHostDataType` i `ls /dev/cu.*` – wynik taki sam bez kontrolera i z kontrolerem, brak nowego urządzenia i portu `cu.*`; przyczyny do sprawdzenia (przypuszczenia): zgoda macOS na akcesorium, kabel tylko do ładowania, tryb USB w Androidzie kontrolera, właściwe złącze – [decyzje.md](decyzje.md) |

## Parametry ilustracyjne w symulatorze (`verified: false`)

Nie pochodzą ze specyfikacji; edytowalne w panelu symulatora.

| Parametr | Wartość | Opis |
|---|---|---|
| `yawRateDeg` | 90 °/s | prędkość obrotu przy pełnym wychyleniu |
| `tauAccel` | 0,8 s | stała czasowa rozpędzania |
| `tauBrake` | 0,5 s | stała czasowa hamowania |
| `tauYaw` | 0,15 s | stała czasowa obrotu |
| `tauTilt` | 0,12 s | wygładzanie pochylenia wizualnego |
| `visualScale` | 1,6 | skala modelu 3D – tylko wizualnie |

## Źródła

- Strona danych technicznych producenta – <https://enterprise.dji.com/matrice-4-series/specs> (odczyt 21.11.2026; wymiary – odczyt 27.11.2026).
- DJI Matrice 4 Series User Manual, v1.0 2025.01 – <https://dl.djicdn.com/downloads/DJI_Matrice_4_Series/DJI_Matrice_4_Series_User_Manual-en.pdf> (producent; strony jak w tabelach).
- Aplikacja producenta DJI Pilot 2 – do sprawdzenia zakresu gimbala.
- Kod: [`src/profiles.js`](../../src/profiles.js) (profil `m4t`).
- Pełna lista: [zrodla.md](zrodla.md).
