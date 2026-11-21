# Komunikaty kontrolera i aplikacji

**Cel pliku:** katalog komunikatów, które symulator ma odtwarzać: brzmienie oryginalne, tłumaczenie, warunek wyzwolenia.

**Stan na 21.11.2026.** Model „4T” – według instrukcji producenta (seria Matrice 4, v1.0 2025.01; „s.” = strona instrukcji). W interfejsie symulatora komunikaty po polsku (decyzja z 21.11.2026); oryginał EN wyłącznie jako źródło.

Instrukcja podaje dosłowne brzmienie tylko kilku komunikatów. Gdy opisuje komunikat bez treści, w kolumnie „Oryginał” jest „brak brzmienia w instrukcji”, a tłumaczenie jest opisem roboczym (nie tekstem producenta).

## Komunikaty aplikacji – „4T”

### Bateria

| Oryginał | Tłumaczenie | Warunek wyzwolenia | Źródło |
|---|---|---|---|
| „Low Battery RTH” (nazwa komunikatu) | „Niski poziom baterii – powrót” | energii starcza tylko na powrót do punktu startu; ostrzeżenie z odliczaniem – potwierdzenie lub brak reakcji = RTH. Nie pojawia się, gdy pilot jest bliżej niż 5 m od drona (poziomo) | s. 39, 102 |
| brak brzmienia w instrukcji | „Krytycznie niski poziom baterii” (opis roboczy) | krytycznie niski poziom baterii; zalecenie natychmiastowego lądowania | s. 32 |
| brak brzmienia w instrukcji | automatyczne lądowanie (opis roboczy) | po anulowaniu RTH z niskiej baterii – gdy energii starcza tylko na zejście z bieżącej wysokości; nie da się anulować | s. 39 |
| brak brzmienia w instrukcji | poziom baterii, napięcie, temperatura (wskaźnik, nie ostrzeżenie) | stałe wskazanie; pasek z pozostałym czasem lotu po starcie | s. 59 |

Progi procentowe – **brak w instrukcji** ([bsp-4t.md](bsp-4t.md)).

### RTH i punkt startu

| Oryginał | Tłumaczenie | Warunek wyzwolenia | Źródło |
|---|---|---|---|
| brak brzmienia w instrukcji (komunikat głosowy) | „Punkt startu zapisany” (opis roboczy) | zapis punktu startu przy starcie (silny GNSS lub dobre światło) | s. 17, 37 |
| brak brzmienia w instrukcji | pytanie o kontynuację powrotu (opis roboczy) | start bez GNSS, dron wraca w pobliże punktu startu, otoczenie złożone | s. 41 |
| sygnał dźwiękowy kontrolera | – | przez cały czas RTH; nie da się wyłączyć | s. 54 |

### Utrata sygnału i transmisja

| Oryginał | Tłumaczenie | Warunek wyzwolenia | Źródło |
|---|---|---|---|
| brak brzmienia w instrukcji | ostrzeżenie o rozłączeniu z dronem (opis roboczy) | utrata połączenia kontrolera z dronem; dioda kontrolera czerwona | s. 103 |
| brak brzmienia w instrukcji | „Słaby sygnał transmisji” (opis roboczy) | słaby sygnał transmisji w locie; zalecenie ustawienia anten | s. 55 |

### GNSS, ATTI, kompas, IMU

| Oryginał | Tłumaczenie | Warunek wyzwolenia | Źródło |
|---|---|---|---|
| „Max flight altitude reached.” | „Osiągnięto maksymalną wysokość lotu.” | osiągnięty limit wysokości (ustawiony w aplikacji; przy słabym GNSS – 60 m albo 3 m, [tryby-lotu.md](tryby-lotu.md)) | s. 16–17 |
| „Max flight distance reached.” | „Osiągnięto maksymalną odległość lotu.” | osiągnięty limit odległości (tylko przy silnym GNSS) | s. 17 |
| brak brzmienia w instrukcji | ostrzeżenie o zakłóceniach kompasu i IMU / potrzebie kalibracji (opis roboczy) | zakłócenia kompasu i IMU wykryte po włączeniu | s. 100 |
| brak brzmienia w instrukcji | ostrzeżenie o ograniczonym działaniu stref GEO (opis roboczy) | słaby sygnał GNSS | s. 104 |
| brak | – | przejście w ATTI: instrukcja nie opisuje komunikatu w aplikacji, tylko kontrolkę drona (niżej) | s. 25, 27 |

### Przeszkody

| Oryginał | Tłumaczenie | Warunek wyzwolenia | Źródło |
|---|---|---|---|
| brak brzmienia w instrukcji | ostrzeżenie o przeszkodzie (opis roboczy) | przeszkoda wykryta w locie | s. 100 |
| wskaźnik + długie sygnały dźwiękowe | – | przeszkoda w odległości ostrzegania; ikona czerwono-pomarańczowa | s. 60 |
| wskaźnik + krótkie sygnały dźwiękowe | – | przeszkoda w odległości hamowania; ikona czerwona | s. 60 |

### Start i lądowanie

| Oryginał | Tłumaczenie | Warunek wyzwolenia | Źródło |
|---|---|---|---|
| brak brzmienia w instrukcji | ostrzeżenie: miejsce nieodpowiednie do startu (opis roboczy) | miejsce startu nieodpowiednie | s. 100 |
| brak brzmienia w instrukcji | ostrzeżenie: miejsce nieodpowiednie do lądowania (opis roboczy) | podłoże uznane za nieodpowiednie (ochrona przy lądowaniu) – dron zawisa i czeka | s. 44, 49, 100 |
| brak brzmienia w instrukcji (z przyciskiem „Confirm”) | pytanie o potwierdzenie lądowania (opis roboczy) | ochrona przy lądowaniu nie działa, dron zszedł na 0,5 m nad ziemię | s. 44 |
| brak brzmienia w instrukcji | – | start zablokowany (np. niska bateria) – kontrolka miga powoli na czerwono, szczegóły w aplikacji | s. 27 |

### Strefy GEO

| Oryginał | Tłumaczenie | Warunek wyzwolenia | Źródło |
|---|---|---|---|
| brak brzmienia w instrukcji (odliczanie) | odliczanie 100 s do lądowania (opis roboczy) | lot w strefie zakazanej lub autoryzacji | s. 13–14 |
| brak brzmienia w instrukcji (odliczanie) | odliczanie 100 s do zejścia pod limit (opis roboczy) | strefa wysokości, GNSS ze słabego na silny powyżej limitu | s. 14 |
| brak brzmienia w instrukcji | ostrzeżenie w strefie ostrzegawczej / wymagające potwierdzenia trasy (opis roboczy) | strefa ostrzegawcza (żółta) / wzmocnionego ostrzeżenia (pomarańczowa) | s. 14 |

### Ruch lotniczy (ADS-B)

| Oryginał | Tłumaczenie | Warunek wyzwolenia | Źródło |
|---|---|---|---|
| „Manned aircraft detected nearby. Fly with caution.” | „W pobliżu wykryto załogowy statek powietrzny. Leć ostrożnie.” | poziom „Caution” – pomarańczowa ikona | s. 50 |
| „Collision risk. Descend or ascend immediately.” | „Ryzyko kolizji. Natychmiast obniż lub zwiększ wysokość.” | poziom „Warning” – czerwona ikona, wibracja kontrolera | s. 50 |
| „Collision risk. Fly with caution.” | „Ryzyko kolizji. Leć ostrożnie.” | poziom „Warning”, pilot nie steruje | s. 50 |

Pasek stanu aplikacji: nowe ostrzeżenie w locie miga, aż pilot je otworzy. [s. 58]

## Kontrolka stanu drona – „4T”

Sygnały świetlne kontrolki stanu na dronie, gdy dron jest włączony, a silniki nie pracują (nie komunikaty tekstowe). Pełna tabela z instrukcji. [s. 27]

| Oryginał | Tłumaczenie | Znaczenie / warunek | Źródło | Stan na |
|---|---|---|---|---|
| Blinks red, yellow, and green alternately | miga na przemian na czerwono, żółto i zielono | włączanie i autodiagnostyka | s. 27 | 21.11.2026 |
| Blinks yellow four times | miga cztery razy na żółto | rozgrzewanie | s. 27 | 21.11.2026 |
| Blinks green slowly | miga powoli na zielono | GNSS włączony | s. 27 | 21.11.2026 |
| Blinks green twice repeatedly | miga na zielono podwójnie, powtarzalnie | systemy wizyjne włączone | s. 27 | 21.11.2026 |
| Blinks yellow slowly | miga powoli na żółto | GNSS i system wizyjny wyłączone – **tryb ATTI** | s. 27 | 21.11.2026 |
| Blinks yellow quickly | miga szybko na żółto | utrata sygnału kontrolera | s. 27 | 21.11.2026 |
| Blinks red slowly | miga powoli na czerwono | start zablokowany (np. niski poziom baterii) | s. 27 | 21.11.2026 |
| Blinks red quickly | miga szybko na czerwono | krytycznie niski poziom baterii | s. 27 | 21.11.2026 |
| Solid red | świeci na czerwono | błąd krytyczny | s. 27 | 21.11.2026 |
| Blinks red and yellow alternately | miga na przemian na czerwono i żółto | wymagana kalibracja kompasu | s. 27 | 21.11.2026 |

Po uruchomieniu silników: przednie diody migają na przemian na czerwono i zielono, kontrolki stanu migają na zielono. [s. 27]

## Dioda stanu kontrolera – „4T”

| Oryginał | Tłumaczenie | Znaczenie | Źródło |
|---|---|---|---|
| Solid red | świeci na czerwono | brak połączenia z dronem | s. 53 |
| Blinks red | miga na czerwono | niski poziom baterii drona | s. 53 |
| Solid green | świeci na zielono | połączenie z dronem | s. 53 |
| Blinks blue | miga na niebiesko | łączenie z dronem | s. 53 |
| Solid yellow | świeci na żółto | aktualizacja oprogramowania nieudana | s. 53 |
| Solid blue | świeci na niebiesko | aktualizacja oprogramowania udana | s. 54 |
| Blinks yellow | miga na żółto | niski poziom baterii kontrolera | s. 54 |
| Blinks cyan | miga na turkusowo | drążki niewyśrodkowane | s. 54 |

Alarmy dźwiękowe kontrolera [s. 54]: podczas RTH (nie da się wyłączyć); niski poziom baterii kontrolera (wyłączany przyciskiem zasilania; przy krytycznym poziomie nie da się wyłączyć); bezczynność bez połączenia z dronem (potem samoczynne wyłączenie).

## Komunikaty obecne w symulatorze (wersja 1.0.0)

Własne komunikaty symulatora – **nie** są odwzorowaniem komunikatów producenta.

| Treść w HUD | Warunek wyzwolenia | Gdzie w kodzie |
|---|---|---|
| „WYSOKOŚĆ > 120 m NAD STARTEM” | wysokość nad punktem startu > 120 m | `src/sim/hud.js`, stała `ALT_LIMIT` w `src/sim/scene.js` |
| „Brak danych trybu … – użyto wartości S (max)” | wybrany tryb nie ma danych w profilu (`null`) | `src/sim/hud.js` |

Podstawa prawna wartości 120 m – patrz [przepisy.md](przepisy.md) (do uzupełnienia).

## Źródła

- DJI Matrice 4 Series User Manual, v1.0 2025.01 (producent) – <https://dl.djicdn.com/downloads/DJI_Matrice_4_Series/DJI_Matrice_4_Series_User_Manual-en.pdf>; strony jak w tabelach.
- Pełna lista komunikatów aplikacji DJI Pilot 2 – do uzupełnienia (instrukcja ich nie zawiera).
- Pełna lista: [zrodla.md](zrodla.md).
