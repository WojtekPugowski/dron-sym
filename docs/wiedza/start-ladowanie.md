# Start i lądowanie

**Cel pliku:** procedury i zachowania BSP przy starcie i lądowaniu – kombinacje drążków, zatrzymanie silników, ochrona przy lądowaniu, lądowanie precyzyjne – jako podstawa dla modelu lotu.

**Stan na 21.11.2026.** Model „4T” – według instrukcji producenta (seria Matrice 4, v1.0 2025.01; „s.” = strona instrukcji). Model „Mini4” – do uzupełnienia.

Kierunki drążków podano dla **Mode 2** (domyślny tryb kontrolera, s. 23): lewy drążek = gaz i obrót, prawy = pochylenie i przechylenie. Kombinacje drążków są w instrukcji tylko na rysunkach (s. 22) – opis słowny poniżej jest odczytem rysunków.

## Przed startem

- Dron na otwartym, płaskim terenie, bez przeszkód w pobliżu; pilot co najmniej 5 m od drona, za jego tyłem. [s. 21]
- Przełącznik trybów w N; dioda kontrolera i diody baterii drona świecą na zielono (połączenie). [s. 21]
- Nie startować z ruchomych obiektów (samochód, statek, samolot) ani z jednolitych lub silnie odbijających powierzchni (np. dach samochodu). [s. 18]
- Po starcie poczekać na komunikat głosowy o zapisaniu punktu startu. [s. 17]
- W strefie zakazanej i strefie autoryzacji silniki się nie uruchomią. [s. 13–14]
- Maks. prędkość wiatru 12 m/s – według strony danych technicznych dotyczy startu i lądowania ([bsp-4t.md](bsp-4t.md)).

## Uruchomienie silników

> **Opis na podstawie rysunków w instrukcji (s. 22), nie tekstu – do weryfikacji na zestawie 4T.**

| Pole | Treść | Źródło |
|---|---|---|
| Sposób | jedna z dwóch kombinacji drążków (CSC, Combination Stick Command) | s. 22 |
| Wariant 1 (rysunek) | oba drążki w dół i do środka: lewy w dół-w prawo, prawy w dół-w lewo | s. 22 |
| Wariant 2 (rysunek) | oba drążki w dół i na zewnątrz: lewy w dół-w lewo, prawy w dół-w prawo | s. 22 |
| Po uruchomieniu | puścić oba drążki jednocześnie | s. 22 |
| Sygnalizacja | przednie diody migają na przemian na czerwono i zielono, kontrolki stanu na zielono | s. 27 |

Sam start (wznoszenie po uruchomieniu silników) – instrukcja nie opisuje osobno; drążek gazu w górę = wznoszenie (s. 23). Czas pracy silników na biegu jałowym przed samoczynnym wyłączeniem – **brak w instrukcji**.

## Zatrzymanie silników po wylądowaniu

> **Opis na podstawie rysunków w instrukcji (s. 22), nie tekstu – do weryfikacji na zestawie 4T.**

| Sposób | Treść | Źródło |
|---|---|---|
| Sposób 1 | po wylądowaniu drążek gazu w dół i przytrzymać, aż silniki się zatrzymają | s. 22 |
| Sposób 2 | po wylądowaniu jedna z kombinacji drążków jak przy uruchomieniu (rysunki identyczne z wariantami 1 i 2), aż silniki się zatrzymają | s. 22 |

Czas przytrzymania drążka – **brak w instrukcji**.

## Zatrzymanie silników w locie

- Zatrzymanie silników w locie powoduje upadek drona. [s. 23]
- Kombinacja drążków zatrzymuje silniki w locie **tylko wtedy, gdy sterownik lotu wykryje błąd krytyczny**. [s. 23]
- Która kombinacja i jak długo – **brak w instrukcji** (s. 23 nie ma rysunku; przyjęcie, że to ta sama kombinacja co na s. 22, byłoby założeniem).

## Lądowanie ręczne – ochrona przy lądowaniu (Landing Protection)

| Pole | Treść | Źródło |
|---|---|---|
| Kiedy działa | „Obstacle Avoidance Action” = Avoid lub Brake; włącza się, gdy pilot opuszcza drona drążkiem gazu do lądowania | s. 49 |
| Podłoże odpowiednie | dron ląduje od razu | s. 49 |
| Podłoże nieodpowiednie | dron zawisa na pewnej wysokości nad ziemią; drążek gazu w dół przez co najmniej 5 s = lądowanie bez wykrywania przeszkód | s. 49 |
| Wysokość zawisu | „a certain height above ground” – wartość **brak w instrukcji** | s. 49 |
| Wizja wyłączona | dron nie zwalnia samoczynnie przy opadaniu blisko ziemi | s. 45 |
| Woda | dolny system wizyjny może nie działać nad wodą – dron może nie uniknąć wody pod sobą przy lądowaniu | s. 46 |

## Lądowanie po RTH

| Pole | Treść | Źródło |
|---|---|---|
| Ochrona przy lądowaniu | włącza się, gdy dron zaczyna lądować | s. 44 |
| Podłoże odpowiednie | dron ląduje od razu | s. 44 |
| Podłoże nieodpowiednie | dron zawisa i czeka na potwierdzenie pilota | s. 44 |
| Ochrona nie działa | na 0,5 m nad ziemią komunikat lądowania; „Confirm” albo drążek gazu do końca w dół przez 1 s = lądowanie | s. 44 |
| „Direct Landing” (tylko RTH „Preset”) | lądowanie od razu po dolocie nad punkt startu | s. 43 |
| Pomoc wizualna | nad punktem startu kamera obraca się w dół; przy ziemi w obrazie pojawia się cień drona (AR) | s. 37 |

## Lądowanie precyzyjne (Precision Landing)

Po dolocie nad punkt startu w RTH dron ląduje precyzyjnie na miejscu startu, jeśli: [s. 44]
- punkt startu zapisano przy starcie i nie zmieniano go w locie,
- po starcie dron wzniósł się pionowo co najmniej **7 m** przed ruchem w poziomie,
- teren punktu startu w dużej mierze się nie zmienił,
- teren punktu startu ma wyraźne cechy (np. zaśnieżone pole się nie nadaje),
- oświetlenie nie jest zbyt jasne ani zbyt ciemne.

## Lądowanie z ruchem drążków

- **Lądowanie precyzyjne:** ruch innym drążkiem niż gaz w trakcie lądowania = rezygnacja z lądowania precyzyjnego; dron opada pionowo. [s. 45]
- **Automatyczne lądowanie (niska bateria):** nie da się anulować; drążki pochylenia i przechylenia przesuwają drona poziomo, drążek gazu zmienia prędkość opadania (w górę – może podnieść drona). Ciągłe podnoszenie gazu = upadek po wyczerpaniu baterii. [s. 32, 39]
- **Półautomatyczne opadanie (strefy GEO):** działają wszystkie drążki poza gazem oraz przycisk RTH; silniki wyłączają się same po wylądowaniu. [s. 14]
- W trakcie automatycznego lądowania nie da się uruchomić RTH. [s. 39]

## Brak w instrukcji (do uzupełnienia z innego źródła lub `ilustracyjne`)

Zakres etapu „fizyka 4T” ([decyzje.md](decyzje.md)) obejmuje elementy, których instrukcja nie opisuje:
- efekt przypowierzchniowy (ground effect),
- twarde lądowanie, rozbicie – progi prędkości przyziemienia, skutki,
- prędkość opadania przy lądowaniu (automatycznym i ręcznym blisko ziemi),
- wykrywanie przyziemienia i warunki samoczynnego wyłączenia silników po lądowaniu ręcznym.

## Źródła

- DJI Matrice 4 Series User Manual, v1.0 2025.01 – <https://dl.djicdn.com/downloads/DJI_Matrice_4_Series/DJI_Matrice_4_Series_User_Manual-en.pdf> (producent; odczyt 21.11.2026). Rysunki kombinacji drążków – s. 22 (odczytane z obrazu strony).
- Strona danych technicznych – <https://enterprise.dji.com/matrice-4-series/specs> (odczyt 21.11.2026).
- Pełna lista: [zrodla.md](zrodla.md).
