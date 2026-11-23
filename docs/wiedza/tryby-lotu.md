# Tryby lotu

**Cel pliku:** definicje trybów lotu (N, S, F: T / A) – aktywne czujniki, zachowanie BSP, limity – oraz funkcje automatyczne (RTH, utrata sygnału, unikanie przeszkód, pauza lotu) jako podstawa dla modelu lotu.

**Stan na 23.11.2026.** Model „4T” – według instrukcji producenta (seria Matrice 4, v1.0 2025.01; „s.” = strona instrukcji). Model „Mini4” – do uzupełnienia.

> **Stan kodu po P3 (23.11.2026):** profile i rdzeń mają pozycje przełącznika **F / N / S** („Mini4”: A / N / S) i tryby regulatora T / A / N / S (`src/profiles.js`, `src/sim/core/loop.js`); pozycja F – T albo A, domyślnie A; pozycja F (T/A) – zmiana na ziemi i w locie, wyłącznie przy przełączniku w F; w N/S niedostępna (decyzja 23.11.2026) ([decyzje.md](decyzje.md)). Zapamiętana pozycja obowiązuje po przełączeniu na F. Interfejs symulatora: klawisze 1 / 2 / 3 = F / N / S (A / N / S), klawisz T i przyciski T / A = pozycja F (tylko przy przełączniku w F). Tryb A ma w P3 tylko nazwę i limity – bez dryfu (P8).

## „4T” – przełącznik trybów

Przełącznik trybów lotu na kontrolerze ma trzy pozycje: **F** (tryb funkcyjny, Function mode), **S** (tryb sportowy, Sport mode), **N** (tryb normalny, Normal mode). [s. 25; przełącznik – element 19 kontrolera, s. 10]

- Pozycję F ustawia się w aplikacji DJI Pilot 2 jako **T-mode** (tryb statywowy, Tripod mode) albo **A-mode** (tryb ATTI, Attitude mode). [s. 25]
- Przed przełączeniem z N na inny tryb trzeba włączyć w DJI Pilot 2 opcję „Multiple Flight Modes”. [s. 25–26]
- Przed lotem przełącznik ustawić w N (lista kontrolna przed lotem). [s. 21]
- Ustawienie domyślne pozycji F w dronie – **brak w instrukcji**. W symulatorze domyślnie A (decyzja właściciela).
- W symulatorze tryb T = tryb niskiej prędkości (bez osobnego ustawienia „UE”); symulator zawsze odwzorowuje lot w UE – 2,8 m/s (decyzje z 21.11.2026; do sprawdzenia w aplikacji).
- Dokładna ścieżka w menu DJI Pilot 2 – **brak w instrukcji** (tylko „w DJI Pilot 2”).
- Kontroler: strona danych technicznych wymienia DJI RC Plus 2 Enterprise ([bsp-4t.md](bsp-4t.md)); instrukcja nazwy w tekście nie podaje.

## „4T” – opis trybów

### Tryb N (Normal)

| Pole | Treść | Źródło |
|---|---|---|
| Zachowanie | dokładny zawis, stabilny lot, dostępne inteligentne tryby lotu | s. 25 |
| Czujniki | systemy wizyjne omijają przeszkody, jeśli wykrywanie przeszkód jest włączone; system wizyjny dookólny włącza się automatycznie w trybie N lub T, gdy „Obstacle Avoidance Action” = „Avoid” lub „Brake” | s. 25, s. 45 |
| Limity | wartości liczbowe – [bsp-4t.md](bsp-4t.md) (dla N: do uzupełnienia) | |

### Tryb S (Sport)

| Pole | Treść | Źródło |
|---|---|---|
| Zachowanie | wyższa maks. prędkość pozioma niż w N; wyraźnie większa droga hamowania (także pionowa) i czułość na drążki | s. 25–26 |
| Czujniki | wykrywanie przeszkód **wyłączone**, systemy wizyjne wyłączone – dron sam nie omija przeszkód | s. 25–26 |
| Limity | wartości liczbowe – [bsp-4t.md](bsp-4t.md) | |

### Tryb T (Tripod) – pozycja F

| Pole | Treść | Źródło |
|---|---|---|
| Zachowanie | oparty na trybie N, prędkość ograniczona dla łatwiejszego sterowania | s. 25 |
| Czujniki | system wizyjny dookólny jak w N (warunki jak wyżej) | s. 45 |
| UE | na terenie UE pozycja F (T-mode) włącza tryb niskiej prędkości (Low Speed mode): maks. prędkość pozioma 2,8 m/s względem trybu N, bez limitu prędkości wznoszenia i opadania | s. 25 |

Wartość 2,8 m/s to dane producenta, nie przepis – związek z przepisami UE: do uzupełnienia w [przepisy.md](przepisy.md).

Brzmienie instrukcji (s. 25, odczyt pełnego tekstu 23.11.2026): „T-mode is based on Normal mode. The flight speed is limited to allow easier control of the aircraft.” oraz „If the aircraft is flying in the EU, the aircraft will switch to Low Speed mode when the flight mode is switched to F (T-mode) on the remote controller. Low Speed mode limits the maximum horizontal flight speed to 2.8 m/s based on Normal mode, and there is no limit for the ascent or descent speed.” Liczbowej prędkości pionowej w T instrukcja nie podaje – w symulatorze pion T = wg N (łańcuch T → N → S w `src/profiles.js`); N bez danych, więc w praktyce wartość S z flagą w HUD.

**Prędkości trybu N – wyszukiwanie 23.11.2026:** pełny tekst instrukcji (v1.0 2025.01, 109 stron) nie zawiera wartości liczbowych prędkości w trybie N (poziomo, wznoszenie, opadanie) – s. 25 opisuje N tylko jakościowo („The aircraft can hover precisely, fly stably…”), a S – względem N („The maximum horizontal flight speed of the aircraft will be higher when compared with Normal mode.”); s. 93 („8.1 Specifications”) odsyła do strony spec. Strona spec. (odczyt 23.11.2026) podaje tylko wartości maksymalne bez przypisania do trybu (bsp-4t.md). Status: **do uzupełnienia** (sprawdzić w aplikacji na zestawie 4T).

### Tryb A (ATTI, Attitude) – pozycja F albo automatycznie

| Pole | Treść | Źródło |
|---|---|---|
| Włączenie ręczne | pozycja F ustawiona jako A-mode; używać z ostrożnością | s. 25 |
| Włączenie automatyczne | gdy systemy wizyjne są niedostępne lub wyłączone **oraz** sygnał GNSS jest słaby **lub** kompas ma zakłócenia | s. 25 |
| Inne przypadki automatyczne | przy nieprawidłowo działającym pozycjonowaniu; podczas awaryjnego powrotu (Failsafe RTH) dron może przejść w ATTI i wylądować automatycznie; wymuszenie RTH przy złym świetle może przełączyć w ATTI | s. 37, 41 |
| Zachowanie | dron bardziej podatny na otoczenie; wiatr powoduje dryf poziomy; **nie zawisa i nie hamuje samoczynnie** – pilot powinien jak najszybciej wylądować | s. 25 |
| Czujniki | GNSS i system wizyjny wyłączone – kontrolka drona miga powoli na żółto | s. 27 ([komunikaty.md](komunikaty.md)) |
| Przycisk pauzy lotu | hamowanie i zawis tylko, gdy dostępny jest GNSS lub systemy wizyjne | s. 10 |
| Ostrzeżenie | bez GNSS nie latać nad wodą, budynkami ze szklanymi powierzchniami ani wyżej niż 30 m nad ziemią | s. 37 |
| Punkt startu | wejście w ATTI przed dotarciem do strefy dobrego GNSS (start bez GNSS) unieważnia punkt startu | s. 41 |

## Limity wysokości i odległości

| Sytuacja | Maks. wysokość | Maks. odległość | Komunikat | Źródło |
|---|---|---|---|---|
| Silny GNSS | wartość ustawiona w aplikacji | wartość ustawiona w aplikacji (od punktu startu, w linii prostej) | „Max flight altitude reached.” / „Max flight distance reached.” | s. 16–17 |
| Słaby GNSS, dobre światło | 60 m od punktu startu | bez limitu | „Max flight altitude reached.” | s. 17 |
| Słaby GNSS, słabe światło, podczerwień 3D działa | 3 m nad ziemią | bez limitu | jw. | s. 17 |
| Słaby GNSS, słabe światło, podczerwień 3D nie działa | 60 m od punktu startu | bez limitu | jw. | s. 17 |

- Limit słabego GNSS znika na stałe (do wyłączenia drona), gdy GNSS raz osiągnie siłę ≥ 2. [s. 17]
- Po wyjściu poza zasięg siłą bezwładności dron jest sterowalny, ale nie da się lecieć dalej. [s. 17]
- Wartości domyślne limitów ustawianych w aplikacji – **brak w instrukcji**.

## Powrót do punktu startu (RTH, Return to Home)

### Punkt startu

- Zapisywany przy starcie, gdy GNSS jest silny albo oświetlenie wystarczające; aplikacja potwierdza komunikatem głosowym. Można go zaktualizować ręcznie w locie. [s. 37]
- Start w pobliżu budynków – dokładność punktu startu nie jest gwarantowana; zalecane przerwanie RTH blisko punktu i ręczne lądowanie. [s. 17–18]

### Sposoby uruchomienia

| Sposób | Przebieg | Źródło |
|---|---|---|
| Pilot | przytrzymanie przycisku RTH | s. 10, 39 |
| Niska bateria | gdy energii starcza tylko na powrót – ostrzeżenie z odliczaniem; potwierdzenie albo brak reakcji = RTH z niskiej baterii. Po anulowaniu: automatyczne lądowanie, gdy energii starcza tylko na zejście z bieżącej wysokości | s. 39 |
| Utrata sygnału kontrolera | awaryjny powrót (Failsafe RTH), jeśli akcja po utracie sygnału („Signal Lost Action”) = RTH | s. 40 |

- Komunikat „Low Battery RTH” nie pojawia się, gdy pilot jest bliżej niż 5 m od drona (poziomo). [s. 102]
- RTH nie da się uruchomić w trakcie automatycznego lądowania. [s. 39]
- Automatycznego lądowania (niska bateria) nie da się anulować; drążkami pochylenia i przechylenia można przesuwać drona poziomo, drążkiem gazu zmieniać prędkość opadania. Ciągłe podnoszenie gazu = upadek po wyczerpaniu baterii. [s. 32, 39]

### Rodzaje RTH (ustawienie „Advanced RTH”)

| Rodzaj | Zachowanie | Źródło |
|---|---|---|
| Optymalny (Optimal) | przy dobrym świetle i warunkach dla wizji: najkrótsza trasa, wysokość dobierana do przeszkód i sygnału **niezależnie od wysokości RTH**; przy złych warunkach – jak „Preset” | s. 42 |
| Zadany (Preset) | według wysokości RTH – tabela niżej; opcja „Direct Landing” = lądowanie od razu nad punktem startu | s. 42–43 |
| Po trasie przelotu (Original Route RTH) | po utracie sygnału przy złych warunkach dla wizji – tabela „Utrata sygnału” | s. 40 |

**Preset – odległość > 50 m:**

| Wysokość bieżąca | Dobre warunki dla wizji | Złe warunki dla wizji | Źródło |
|---|---|---|---|
| < wysokość RTH | planuje trasę, omija przeszkody, wznosi się do wysokości RTH, wraca najlepszą trasą | wznosi się do wysokości RTH, leci po prostej | s. 43 |
| ≥ wysokość RTH | wraca najlepszą trasą na bieżącej wysokości | leci po prostej na bieżącej wysokości | s. 43 |

- Odległość 5–50 m: tabela instrukcji łączy ten przypadek z wierszem „≥ wysokość RTH” – dokładne zachowanie **do potwierdzenia** (układ tabeli w tekście PDF niejednoznaczny). [s. 43]
- Odległość < 5 m: natychmiastowe lądowanie (przy złych warunkach dla wizji). [s. 41]
- Złe warunki: przód drona może wykryć przeszkodę („forward-facing LiDAR”) – wznosi się nad nią; gdy przeszkoda wyższa niż limit wysokości – hamuje, zawisa i czeka na pilota. [s. 43]
- Nad punktem startu wysokość drona nie jest niższa niż wysokość RTH; przy dolocie z większej wysokości dron sam decyduje, czy schodzić w locie. [s. 43]

**Wybór rodzaju RTH wg sposobu uruchomienia:**

| Sposób | Dobre warunki (omija przeszkody i strefy GEO) | Złe warunki | Źródło |
|---|---|---|---|
| Pilot, niska bateria | wg ustawienia: Optymalny albo Zadany | Zadany (wznosi się, aby ominąć przeszkody i strefy GEO) | s. 44 |
| Utrata sygnału | wg ustawienia (Advanced RTH); trasa wyznaczona przed utratą sygnału | po trasie przelotu; po odzyskaniu sygnału – Zadany (omija strefy GEO, przy przeszkodzie hamuje i zawisa) | s. 40, 44 |

### Wysokość RTH i ograniczenia

- Domyślna wysokość RTH: **100 m**; ustawić przed każdym lotem. [s. 37]
- Wysokości RTH nie można zmienić w trakcie RTH; zmiana innych ustawień Advanced RTH w trakcie = hamowanie i powrót wg nowych ustawień. [s. 38]
- Obniżenie maks. wysokości poniżej bieżącej w trakcie RTH: dron najpierw schodzi do nowego limitu. [s. 38]
- Osiągnięcie limitu wysokości przy wznoszeniu (Preset): przestaje się wznosić i wraca na bieżącej wysokości. [s. 38]
- Strefy wysokości (Altitude Zone) mogą obniżyć wysokość powrotu poniżej wysokości RTH. [s. 38]
- Zbyt silny wiatr może uniemożliwić powrót; przy dużej różnicy wysokości zużycie baterii nie jest liczone dokładnie. [s. 38]
- Dron wychodzi z RTH, gdy otoczenie jest zbyt złożone, nawet przy działających czujnikach. [s. 39]
- Zakres ustawień wysokości RTH (min / max) – **brak w instrukcji**.

### Przeszkody podczas RTH

- Przy złych warunkach dla wizji dron nie wykrywa przeszkód w trakcie RTH. [s. 38]
- Małe i przezroczyste obiekty (gałęzie, przewody, woda, szkło) – w razie zagrożenia przerwać RTH i sterować ręcznie. Linie energetyczne na trasie – ustawić „Preset” i wysokość RTH powyżej przeszkód. [s. 38]
- Omijanie przeszkód nie działa, gdy prędkość przekracza skuteczną prędkość wykrywania. [s. 38]
- Dane terenu (Terrain Data, z internetu): trasa omija przeszkody terenowe i strefy słabego GNSS; obiekty podwieszone (dźwigi, linie, mosty) omijane górą. [s. 41–42]

### Sterowanie przez pilota w trakcie RTH

- Przerwanie: przycisk RTH albo przycisk pauzy lotu (przy dobrym sygnale) – pilot odzyskuje sterowanie. [s. 39]
- Drążek pochylenia zmienia prędkość lotu; kierunku, wysokości i ruchu w bok sterować nie można. Pełne pociągnięcie drążka pochylenia do siebie: hamowanie, zawis i wyjście z RTH; sterowanie po puszczeniu drążka. [s. 38]
- Kontroler podaje sygnał dźwiękowy przez cały czas RTH (nie da się go wyłączyć). [s. 54]

### Lądowanie po RTH

Ochrona przy lądowaniu i lądowanie precyzyjne – [start-ladowanie.md](start-ladowanie.md).

## Utrata sygnału kontrolera

| Warunki | Zachowanie | Źródło |
|---|---|---|
| Akcja po utracie sygnału = RTH, dobre warunki dla wizji | Advanced RTH wg ustawień, trasa wyznaczona przed utratą sygnału; **dron pozostaje w RTH także po odzyskaniu sygnału** | s. 40 |
| Akcja = RTH, złe warunki dla wizji | hamowanie i zawis, potem RTH po trasie przelotu: odległość > 50 m – zawraca i leci tyłem 50 m po trasie przelotu, potem Preset; 5–50 m – po prostej na bieżącej wysokości; < 5 m – natychmiastowe lądowanie | s. 40 |
| Nieprawidłowe pozycjonowanie | może przejść w ATTI i wylądować automatycznie | s. 37 |
| Transmisja wideo przerwana, działa 4G | trasa RTH oparta na poprzedniej trasie lotu | s. 38–39 |

- Inne opcje akcji po utracie sygnału (np. zawis, lądowanie) – **brak w instrukcji** (instrukcja pisze tylko „jeśli ustawiono RTH”). W symulatorze (decyzja z 21.11.2026, ILUSTRACYJNE): „zawis” – w miejscu do powrotu sygnału, przy niskiej baterii akcja niskiej baterii; „lądowanie” – zniżanie i lądowanie w miejscu z ochroną przy lądowaniu.
- Czas od utraty sygnału do reakcji – **brak w instrukcji**.
- Sygnalizacja: kontrolka drona miga szybko na żółto, dioda kontrolera świeci na czerwono, ostrzeżenie w aplikacji. [s. 27, 53, 103]

## Unikanie przeszkód

| Pole | Treść | Źródło |
|---|---|---|
| Ustawienie | „Obstacle Avoidance Action”: **Avoid** (omijanie – APAS) albo **Brake** (hamowanie); wyłączenie możliwe | s. 45, 48 |
| Kiedy działa | system dookólny w trybie N lub T przy Avoid / Brake | s. 45 |
| Kiedy nie działa | tryb S (wyłączone); złe warunki dla wizji (s. 46–47); w ATTI brak wizji; wyłączone przez pilota (działa wtedy tylko w locie ręcznym – RTH i automatyczne lądowanie dalej korzystają z czujników) | s. 25–26, 45 |
| Omijanie (APAS) | dron dalej reaguje na drążki i sam planuje tor; dostępne w trybie N (instrukcja pisze „Normal mode and Cine mode” – trybu Cine w „4T” nie ma, **niejasność w instrukcji**) | s. 48 |
| APAS przy słabnącym świetle | przejście z omijania na hamowanie i zawis; trzeba wyśrodkować drążek, aby dalej sterować | s. 49 |
| APAS – ograniczenia | nie używać przy ludziach, zwierzętach, małych i przezroczystych obiektach; może źle działać nad wodą i śniegiem, przy < 300 lx lub > 10 000 lx, przy limitach lotu i w strefach GEO | s. 48–49 |
| Odległości | odległość ostrzegania i odległość hamowania ustawiane w aplikacji; ostrzeganie = ikona czerwono-pomarańczowa i długie sygnały, hamowanie = ikona czerwona i krótkie sygnały | s. 60 |
| Zasięg i prędkość | wizja: unikanie przy prędkości ≤ 21 m/s (poziomo), ≤ 10 m/s (w dół) – [bsp-4t.md](bsp-4t.md) | spec. |
| Martwe strefy | ciemne obszary na wskaźniku poziomym; prowadzić wektor prędkości poza nimi | s. 60 |

- Wartości odległości ostrzegania i hamowania (domyślne, zakres) – **brak w instrukcji**.
- Przy wyłączonej wizji dron nie zwalnia samoczynnie przy opadaniu blisko ziemi. [s. 45]

## Pauza lotu (Flight Pause)

- Jedno naciśnięcie: hamowanie i zawis w miejscu – tylko przy dostępnym GNSS lub systemach wizyjnych. [s. 10]
- Przy APAS: hamowanie i zawis przez 3 s, potem dron czeka na polecenia pilota. [s. 48]
- Przerywa RTH (przy dobrym sygnale). [s. 39]
- Zalecenie: przy nieoczekiwanym zachowaniu puścić drążki albo nacisnąć pauzę lotu. [s. 103]

## Strefy GEO (skrót – zachowania automatyczne)

- Strefa zakazana (czerwona) i strefa autoryzacji (niebieska): silniki się nie uruchomią; po wlocie – odliczanie 100 s, potem półautomatyczne opadanie (Semi-Automatic Descent) i wyłączenie silników po wylądowaniu; przy granicy strefy zakazanej – zwalnia i zawisa. [s. 13–14]
- Półautomatyczne opadanie: działają wszystkie drążki poza gazem oraz przycisk RTH. [s. 14]
- Strefa wysokości (szara): przy silnym GNSS nie da się przekroczyć limitu; po przejściu GNSS ze słabego na silny powyżej limitu – odliczanie 100 s i zejście pod limit. [s. 14]
- Dane stref w UE (UGZ) – aktualizacja przez pilota; przy słabym GNSS funkcja ograniczona. [s. 103–106]

## Jak tryby działają w obecnym modelu lotu (po P3)

Opis implementacji, nie zachowania BSP (`src/sim/flightModel.js`, `src/profiles.js`, `src/sim/core/loop.js`):
- tryb pozycyjny: drążki zadają prędkość docelową, dojście filtrem I rzędu, puszczone drążki = hamowanie do zawisu – odpowiada trybom N / S / T; **tryb A (ATTI) działa tak samo** (bez dryfu i bez samoczynnego hamowania – znane ograniczenie do P8),
- tryb regulatora wyznaczają: pozycja przełącznika (F / N / S; „Mini4”: A / N / S) i pozycja F (T albo A, domyślnie A); przełącznik działa także w locie; pozycja F (T/A) – zmiana na ziemi i w locie, wyłącznie przy przełączniku w F; w N/S niedostępna (decyzja 23.11.2026); zmiany obowiązują od następnego kroku,
- tryb wpływa wyłącznie na limity prędkości z profilu: T – 2,8 m/s poziomo (pion wg N), N i A „4T” – brak danych → wartość S (łańcuch T → N → S) i komunikat w HUD, „Mini4” A = limity N (ILUSTRACYJNE),
- brak wiatru, oporu powietrza, kolizji, RTH i modelu czujników,
- zmiana trybu jest zapisywana w dzienniku jako `tryb.zmiana` z polem `sposob` (`reczna` / `automatyczna`; automatyczna – od P8).

## „Mini4”

Decyzja z 21.11.2026: w profilu „Mini4” tryb ATTI jest **dodatkiem symulatora**, który całkowicie zastępuje tryb C (nie odwzorowuje funkcji drona). Prędkości ATTI = górny limit z trybu N – ILUSTRACYJNE ([bsp-mini4.md](bsp-mini4.md)). Pozostałe tryby – do uzupełnienia (instrukcja producenta).

## Źródła

- DJI Matrice 4 Series User Manual, v1.0 2025.01 – <https://dl.djicdn.com/downloads/DJI_Matrice_4_Series/DJI_Matrice_4_Series_User_Manual-en.pdf> (producent; odczyt 21.11.2026). Numery stron wg instrukcji.
- Strona danych technicznych – <https://enterprise.dji.com/matrice-4-series/specs> („spec.”, odczyt 21.11.2026).
- Pełna lista: [zrodla.md](zrodla.md).
