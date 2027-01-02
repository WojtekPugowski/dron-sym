# Komunikaty kontrolera i aplikacji

**Cel pliku:** katalog komunikatów, które symulator ma odtwarzać: brzmienie oryginalne, tłumaczenie, warunek wyzwolenia. **Jedyne źródło polskich treści komunikatów w interfejsie** (zasada w `CLAUDE.md`).

**Stan na 02.01.2027** (strona „Sprawdź stanowisko” – robocze). Poprzednio – 01.01.2027 (komunikat o złym porcie nad obrazem – roboczy; sekcja „Pilot USB – wybór portu i połączenie”). Poprzednio – 31.12.2026 (P12 część 2 – bez pola „wejście” i kafelka „kamera”, „Brak danych trybu …” w „Ustawieniach”; P12 część 1 – teksty ekranu lotu, robocze; sekcja „P12 – ekran lotu”). Poprzednio – 05.12.2026 (P17 etap 4 – teksty wyniku oceny i oceny instruktora, robocze; P17 etap 3 zamknięty – przyjęte: odmiana terminów, „Instrukcja”, zdanie o blokadzie; teksty interfejsu P17, zatwierdzenie komunikatu o braku pliku; P17 etap 1 – poprawione instrukcje ćwiczeń 1–9, „brak” w komunikacie o sumie pliku obiektów). Poprzednio – 28.11.2026 (napis „Scenariusz: …” – scenariusze lotu z konsoli). Poprzednio – 27.11.2026 (P5 etap 4B: komunikat o rozbiciu; komunikaty „w przygotowaniu” nieużywane – sekcja „Komunikaty własne symulatora”). Poprzednio – 23.11.2026. Model „4T” – według instrukcji producenta (DJI Matrice 4 Series User Manual v1.0 2025.01; „s.” = strona instrukcji).

Zasady katalogu:
- **Oryginał (EN)** – tekst angielski dosłownie z instrukcji, ze stroną. Gdy instrukcja opisuje komunikat bez podania brzmienia: „do uzupełnienia”.
- **Polski (PL)** – treść do interfejsu. Brak oryginału → „do uzupełnienia” (nie ma czego tłumaczyć).
- **Status PL** – „tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka” albo „zatwierdzone (data)”. Tłumaczenia robocze wolno użyć w kodzie tylko z tym oznaczeniem tutaj.
- Sygnały bez tekstu (dźwięk, wskaźnik graficzny) – „nie dotyczy”.

## Komunikaty aplikacji – „4T”

### Bateria

| Oryginał (EN) | Polski (PL) | Status PL | Warunek wyzwolenia | Źródło |
|---|---|---|---|---|
| „Low Battery RTH” (s. 102; nazwa komunikatu, nie pełna treść) | „Niski poziom baterii – powrót” | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | energii starcza tylko na powrót do punktu startu; ostrzeżenie z odliczaniem – potwierdzenie lub brak reakcji = RTH. Nie pojawia się, gdy pilot jest bliżej niż 5 m od drona (poziomo) | s. 39, 102 |
| do uzupełnienia | do uzupełnienia | – | ostrzeżenie o krytycznie niskim poziomie baterii („critically low battery level warning”, s. 32 – opis w tekście, nie brzmienie komunikatu); zalecenie natychmiastowego lądowania | s. 32 |
| do uzupełnienia | do uzupełnienia | – | automatyczne lądowanie po anulowaniu RTH z niskiej baterii – gdy energii starcza tylko na zejście z bieżącej wysokości; nie da się anulować | s. 39 |

Wskaźniki baterii (poziom, napięcie, temperatura, pozostały czas lotu) to elementy ekranu, nie komunikaty – s. 59. Progi procentowe – brak w instrukcji ([bsp-4t.md](bsp-4t.md)).

### RTH i punkt startu

| Oryginał (EN) | Polski (PL) | Status PL | Warunek wyzwolenia | Źródło |
|---|---|---|---|---|
| do uzupełnienia (komunikat głosowy) | do uzupełnienia | – | zapis punktu startu przy starcie (silny GNSS lub dobre światło) | s. 17, 37 |
| do uzupełnienia | do uzupełnienia | – | start bez GNSS, dron wraca w pobliże punktu startu, otoczenie złożone – pytanie o kontynuację lotu | s. 41 |
| nie dotyczy (sygnał dźwiękowy kontrolera) | nie dotyczy | – | przez cały czas RTH; nie da się wyłączyć | s. 54 |

### Utrata sygnału i transmisja

| Oryginał (EN) | Polski (PL) | Status PL | Warunek wyzwolenia | Źródło |
|---|---|---|---|---|
| do uzupełnienia | do uzupełnienia | – | utrata połączenia kontrolera z dronem; dioda kontrolera czerwona | s. 103 |
| do uzupełnienia | do uzupełnienia | – | słaby sygnał transmisji w locie; zalecenie ustawienia anten | s. 55 |

### GNSS, ATTI, kompas, IMU

| Oryginał (EN) | Polski (PL) | Status PL | Warunek wyzwolenia | Źródło |
|---|---|---|---|---|
| „Max flight altitude reached.” (s. 16–17) | „Osiągnięto maksymalną wysokość lotu.” | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | osiągnięty limit wysokości (ustawiony w aplikacji; przy słabym GNSS – 60 m albo 3 m, [tryby-lotu.md](tryby-lotu.md)) | s. 16–17 |
| „Max flight distance reached.” (s. 17) | „Osiągnięto maksymalną odległość lotu.” | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | osiągnięty limit odległości (tylko przy silnym GNSS) | s. 17 |
| do uzupełnienia | do uzupełnienia | – | zakłócenia kompasu i IMU, potrzebna kalibracja | s. 100 |
| do uzupełnienia | do uzupełnienia | – | słaby GNSS – ograniczone działanie stref GEO | s. 104 |
| do uzupełnienia | do uzupełnienia | – | przejście w ATTI – instrukcja nie opisuje komunikatu w aplikacji, tylko kontrolkę drona (niżej) | s. 25, 27 |

### Przeszkody

| Oryginał (EN) | Polski (PL) | Status PL | Warunek wyzwolenia | Źródło |
|---|---|---|---|---|
| do uzupełnienia | do uzupełnienia | – | przeszkoda wykryta w locie | s. 100 |
| nie dotyczy (wskaźnik + długie sygnały dźwiękowe) | nie dotyczy | – | przeszkoda w odległości ostrzegania; ikona czerwono-pomarańczowa | s. 60 |
| nie dotyczy (wskaźnik + krótkie sygnały dźwiękowe) | nie dotyczy | – | przeszkoda w odległości hamowania; ikona czerwona | s. 60 |

### Start i lądowanie

| Oryginał (EN) | Polski (PL) | Status PL | Warunek wyzwolenia | Źródło |
|---|---|---|---|---|
| do uzupełnienia | do uzupełnienia | – | miejsce nieodpowiednie do startu | s. 100 |
| do uzupełnienia | do uzupełnienia | – | podłoże uznane za nieodpowiednie do lądowania (ochrona przy lądowaniu) – dron zawisa i czeka | s. 44, 49, 100 |
| do uzupełnienia (przycisk: „Confirm”, s. 44) | do uzupełnienia; przycisk: „Potwierdź” | przycisk: tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | ochrona przy lądowaniu nie działa, dron zszedł na 0,5 m nad ziemię – komunikat lądowania | s. 44 |
| do uzupełnienia | do uzupełnienia | – | start zablokowany (np. niska bateria) – kontrolka miga powoli na czerwono, szczegóły w aplikacji | s. 27 |
| do uzupełnienia | do uzupełnienia | – | **nieużywane (zmiana decyzji 23.11.2026)** – dawny komunikat przy odrzuconej zmianie pozycji F (T / A) w locie; teraz zmiana w locie jest przyjmowana | decyzje.md (23.11.2026) |

### Strefy GEO

| Oryginał (EN) | Polski (PL) | Status PL | Warunek wyzwolenia | Źródło |
|---|---|---|---|---|
| do uzupełnienia (odliczanie) | do uzupełnienia | – | lot w strefie zakazanej lub autoryzacji – odliczanie 100 s do lądowania | s. 13–14 |
| do uzupełnienia (odliczanie) | do uzupełnienia | – | strefa wysokości, GNSS ze słabego na silny powyżej limitu – odliczanie 100 s do zejścia pod limit | s. 14 |
| do uzupełnienia | do uzupełnienia | – | strefa ostrzegawcza (żółta) / wzmocnionego ostrzeżenia (pomarańczowa, wymaga potwierdzenia) | s. 14 |

### Ruch lotniczy (ADS-B)

| Oryginał (EN) | Polski (PL) | Status PL | Warunek wyzwolenia | Źródło |
|---|---|---|---|---|
| „Manned aircraft detected nearby. Fly with caution.” (s. 50) | „W pobliżu wykryto załogowy statek powietrzny. Leć ostrożnie.” | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | poziom „Caution” – pomarańczowa ikona | s. 50 |
| „Collision risk. Descend or ascend immediately.” (s. 50) | „Ryzyko kolizji. Natychmiast obniż lub zwiększ wysokość.” | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | poziom „Warning” – czerwona ikona, wibracja kontrolera | s. 50 |
| „Collision risk. Fly with caution.” (s. 50) | „Ryzyko kolizji. Leć ostrożnie.” | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | poziom „Warning”, pilot nie steruje | s. 50 |

Pasek stanu aplikacji: nowe ostrzeżenie w locie miga, aż pilot je otworzy. [s. 58]

## Kontrolka stanu drona – „4T”

Sygnały świetlne kontrolki stanu na dronie, gdy dron jest włączony, a silniki nie pracują. Pełna tabela z instrukcji. [s. 27]

| Oryginał (EN) | Polski (PL) | Status PL | Znaczenie (oryginał EN) | Znaczenie (PL) | Źródło |
|---|---|---|---|---|---|
| „Blinks red, yellow, and green alternately” | miga na przemian na czerwono, żółto i zielono | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | „Powering on and performing self-diagnostic tests” | włączanie i autodiagnostyka | s. 27 |
| „Blinks yellow four times” | miga cztery razy na żółto | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | „Warming up” | rozgrzewanie | s. 27 |
| „Blinks green slowly” | miga powoli na zielono | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | „GNSS enabled” | GNSS włączony | s. 27 |
| „Blinks green twice repeatedly” | miga na zielono podwójnie, powtarzalnie | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | „Vision systems enabled” | systemy wizyjne włączone | s. 27 |
| „Blinks yellow slowly” | miga powoli na żółto | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | „GNSS and vision system disabled (ATTI mode enabled)” | GNSS i system wizyjny wyłączone (tryb ATTI) | s. 27 |
| „Blinks yellow quickly” | miga szybko na żółto | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | „Remote controller signal lost” | utrata sygnału kontrolera | s. 27 |
| „Blinks red slowly” | miga powoli na czerwono | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | „Takeoff is disabled (e.g., low battery)” | start zablokowany (np. niski poziom baterii) | s. 27 |
| „Blinks red quickly” | miga szybko na czerwono | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | „Critically low battery” | krytycznie niski poziom baterii | s. 27 |
| „Solid red” | świeci na czerwono | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | „Critical error” | błąd krytyczny | s. 27 |
| „Blinks red and yellow alternately” | miga na przemian na czerwono i żółto | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | „Compass calibration required” | wymagana kalibracja kompasu | s. 27 |

Po uruchomieniu silników: przednie diody migają na przemian na czerwono i zielono, kontrolki stanu migają na zielono. [s. 27]

## Dioda stanu kontrolera – „4T”

| Oryginał (EN) | Polski (PL) | Status PL | Znaczenie (oryginał EN) | Znaczenie (PL) | Źródło |
|---|---|---|---|---|---|
| „Solid red” | świeci na czerwono | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | „Disconnected from the aircraft.” | brak połączenia z dronem | s. 53 |
| „Blinks red” | miga na czerwono | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | „The battery level of the aircraft is low.” | niski poziom baterii drona | s. 53 |
| „Solid green” | świeci na zielono | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | „Connected with the aircraft.” | połączenie z dronem | s. 53 |
| „Blinks blue” | miga na niebiesko | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | „The remote controller is linking to an aircraft.” | łączenie z dronem | s. 53 |
| „Solid yellow” | świeci na żółto | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | „Firmware update failed.” | aktualizacja oprogramowania nieudana | s. 53 |
| „Solid blue” | świeci na niebiesko | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | „Firmware update successful.” | aktualizacja oprogramowania udana | s. 54 |
| „Blinks yellow” | miga na żółto | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | „The battery level of the remote controller is low.” | niski poziom baterii kontrolera | s. 54 |
| „Blinks cyan” | miga na turkusowo | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | „Control sticks not centered.” | drążki niewyśrodkowane | s. 54 |

Alarmy dźwiękowe kontrolera (bez tekstu – „nie dotyczy”) [s. 54]: podczas RTH (nie da się wyłączyć); niski poziom baterii kontrolera (wyłączany przyciskiem zasilania; przy krytycznym poziomie nie da się wyłączyć); bezczynność bez połączenia z dronem (potem samoczynne wyłączenie).

## Komunikaty obecne w symulatorze (wersja 1.0.0)

Własne komunikaty symulatora – **nie** są odwzorowaniem komunikatów producenta (oryginału EN nie mają).

| Treść w HUD | Status PL | Warunek wyzwolenia | Gdzie w kodzie |
|---|---|---|---|
| „WYSOKOŚĆ > 120 m NAD STARTEM” | tekst własny symulatora (wersja 1.0.0), do zatwierdzenia przez Wojtka | wysokość nad punktem startu > 120 m (na ekranie lotu pod etykietą obiektywu; ALT w kolorze ostrzeżenia) | `src/sim/hud.js`, stała `ALT_LIMIT` w `src/sim/scene.js` |
| „Brak danych trybu … – użyto wartości S (max)” | tekst własny symulatora (wersja 1.0.0), do zatwierdzenia przez Wojtka | wybrany tryb (T, A, N) nie ma danych w profilu (`null`); od 31.12.2026 polskie nazwy pól w nawiasie | `src/sim/screenLogic.js` (`fallbackText`) |
| „[do uzupełnienia]” (zamiast treści komunikatu) | **nieużywane (zmiana decyzji 23.11.2026)** – stała `MSG_F_POSITION_REJECTED` i element HUD usunięte z kodu | dawniej: próba zmiany pozycji F (T / A) w locie | – |
| etykiety trybu: „F·A – ATTI”, „F·T – niska prędkość”, „N – normalny”, „S – sportowy”, „A – ATTI” („Mini4”) | nazwy własne symulatora (nie komunikaty drona), do zatwierdzenia przez Wojtka | zawsze – pasek stanu i kafelek „tryb lotu” | `src/profiles.js` (`modeDisplay`), `src/sim/hud.js` |
| „Dostępne tylko w pozycji F przełącznika” | podpis w interfejsie symulatora (nie komunikat drona), treść podana przez Wojtka 23.11.2026 | przełącznik w N lub S – pod przyciskami „T – niska prędkość” / „A – ATTI” (profil „4T”) | `index.html` (`fpos-note`) |

Podstawa prawna wartości 120 m – [przepisy.md](przepisy.md), sekcja „Kategoria otwarta – limit 120 m” (do potwierdzenia w EUR-Lex). Uwaga: przepis mówi o odległości od najbliższego punktu powierzchni Ziemi, a tekst HUD – o wysokości nad startem.

## Komunikaty własne symulatora – planowane

Komunikaty bez odpowiednika producenta (**własne symulatora**). Kolumna „Oryginał (EN)” – nie dotyczy.

| Oryginał (EN) | Polski (PL) | Status PL | Warunek wyzwolenia | Źródło |
|---|---|---|---|---|
| brak – własny symulatora (bez odpowiednika EN producenta) | „Uwaga: wlot w strefę {nazwa strefy}. Dane szkoleniowe, nie do planowania lotów.” | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | wlot drona w strefę szkoleniową w locie; tylko gdy włączona opcja `ExerciseSession.zoneWarningsInFlight` (domyślnie wyłączona) | decyzje.md (22.11.2026); [strefy-szkoleniowe.md](strefy-szkoleniowe.md) |
| brak – własny symulatora (bez odpowiednika EN producenta) | „Rozbicie – zderzenie z przeszkodą. Lot zakończony – naciśnij Reset.” | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | rozbicie o obiekt (`lot.rozbicie`, przyczyna `'obiekt'` – przeszkoda obszaru testowego, pachołek obszaru szkoleniowego albo obiekt z NMPT − NMT > 2 m) przy każdej prędkości; komunikat w miejscu komunikatów obszaru (pod kursem i kompasem, 112 px od góry) do resetu; model zamrożony, wyjście tylko przyciskiem „Reset” albo zmianą profilu, kategorii lub obszaru (nowa sesja) | decyzje.md, 27.11.2026 (P5 etap 4, decyzja 8; etap 4B); `src/sim/crashNotice.js` |
| brak – własny symulatora (bez odpowiednika EN producenta) | „Rozbicie – uderzenie w teren ({prędkość} m/s). Lot zakończony – naciśnij Reset.” (np. „Rozbicie – uderzenie w teren (9,4 m/s). Lot zakończony – naciśnij Reset.”) | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | rozbicie o teren (`lot.rozbicie`, przyczyna `'teren'`): składowa prędkości wzdłuż normalnej powierzchni powyżej progu profilu (`collision.progTerenuMs` – ILUSTRACYJNE do P9); {prędkość} = ta składowa (`predkosc.normalna`), jedno miejsce po przecinku, przecinek dziesiętny; położenie i wyjście – jak wyżej | decyzje.md, 27.11.2026 (P5 etap 4, decyzja 8; etap 4B); `src/sim/crashNotice.js` |
| brak – własny symulatora (bez odpowiednika EN producenta) | „Scenariusz: {identyfikator}” (np. „Scenariusz: P5-10a”) | zatwierdzone (Wojtek, 28.11.2026) | trwa scenariusz lotu uruchomiony z konsoli (`__sim.scenariusz.uruchom(…)`) – napis w lewym górnym rogu (`scenario-label`), do końca albo przerwania scenariusza; komunikaty scenariusza w konsoli przeglądarki (odmowa z poleceniem, co wybrać z listy „Obszar” / „Profil”, linia „Scenariusz {id}: zakończony – …”) – teksty narzędzia testowego, robocze | polecenie Wojtka, 28.11.2026 (scenariusze P5-7…P5-10); `src/sim/app.js` |
| brak – własny symulatora (bez odpowiednika EN producenta) | „Obszar 1 w przygotowaniu – lot po etapie 4” | **nieużywane od P5 etapu 4B (27.11.2026)** – stała `MSG_IN_PREPARATION` usunięta z kodu | dawniej: obszar 1 wybrany z listy „Obszar” albo skrótem `?obszar=przybyslawice` (P5 etap 3A/3B) – start zablokowany do zakończenia etapu 4; od 4B lot w obszarze 1 odblokowany | decyzje.md, 25.11.2026 (P5: kolizje); 27.11.2026 (etap 4B) |
| brak – własny symulatora (bez odpowiednika EN producenta) | „Ładowanie obszaru: {nazwa}…” (np. „Ładowanie obszaru: Przybysławice (obszar 1)…”) | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | zmiana obszaru na liście „Obszar” albo start strony z obszarem z danych – na czas pobierania plików danych | decyzje.md, 26.11.2026 (P5 etap 3B) |
| brak – własny symulatora (bez odpowiednika EN producenta) | „Nie wczytano obszaru „{nazwa}”: {przyczyna} Dane przygotowuje narzędzie tools/prepare-area.mjs (docs/test-reczny.md, krok P5-1). Użyto obszaru testowego.” (część o narzędziu pomijana, gdy przyczyna już je wymienia) | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | brak pliku danych obszaru, zły rozmiar pliku, błąd sieci albo błąd budowy sceny – lista „Obszar” wraca do obszaru testowego; przyczyna po polsku z `src/areas/loader.js` | decyzje.md, 26.11.2026 (P5 etap 3B) |
| brak – własny symulatora (bez odpowiednika EN producenta) | „Obszar testowy – bez danych GUGiK” (napis źródła na ekranie lotu w obszarze testowym) | decyzja Wojtka z 22.11.2026 | zawsze w obszarze testowym; w obszarze 1 – napis z opisu obszaru: „Źródło danych: GUGiK, geoportal.gov.pl – ortofotomapa 2024, NMT 2023, NMPT 2023, pobrano 24.11.2026” (pole `napisZrodla`) | decyzje.md, 22.11.2026 (P2, pyt. 4) i 24.11.2026; CLAUDE.md |
| brak – własny symulatora (bez odpowiednika EN producenta) | „… – w przygotowaniu” (dopisek do nazwy obszaru na liście „Obszar”) | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka; **od P5 etapu 4B nieużywane** (`IN_PREPARATION` pusty – obszar 1 bez dopisku); mechanizm zostaje w `src/sim/areaSelect.js` | obszar z `IN_PREPARATION` | decyzje.md, 26.11.2026 (P5 etap 3B); 27.11.2026 (etap 4B) |
| brak – własny symulatora (bez odpowiednika EN producenta) | przyczyna w komunikacie „Nie wczytano obszaru…”: „Niezgodna suma SHA-256 pliku danych obszaru: {warstwa} ({adres}) – opis obszaru podaje {suma}, plik ma {suma}; dane nie pasują do opisu, przygotuj je ponownie (tools/prepare-area.mjs).” | tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka | suma SHA-256 siatki NMT 1 m albo NMPT − NMT 1 m (liczona przy ładowaniu) różna od opisu obszaru – jak brak plików: komunikat i powrót do obszaru testowego | polecenie Wojtka, 27.11.2026 (P5 etap 4B); `src/areas/loader.js` |
| brak – własny symulatora (bez odpowiednika EN producenta) | przyczyna w komunikacie „Nie wczytano obszaru…”: „Brak pliku danych obszaru: {warstwa} ({adres}, odpowiedź {kod}). Dane obszaru przygotowuje narzędzie tools/prepare-area.mjs (pliki są poza repozytorium).”; gdy zamiast pliku przyszła strona HTML – w nawiasie „{adres}, odpowiedź {kod} – przyszła strona HTML zamiast pliku” | zatwierdzone – cała treść (Wojtek, 05.12.2026) | brak pliku warstwy (NMT 1 m, NMPT − NMT 1 m, ortofotomapa): odpowiedź z błędem albo strona HTML z kodem 200 (serwer deweloperski) | decyzje.md, 26.11.2026 (P5 etap 3B), 05.12.2026 (P5 etap 5); `src/areas/loader.js` |

## P12 – ekran lotu (część 1)

Własne teksty symulatora; **wszystkie: tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka** (31.12.2026). Układ – [telemetria-4t.md](telemetria-4t.md).

| Miejsce / warunek | Polski (PL) |
|---|---|
| pasek stanu – na ziemi | „Na ziemi” albo „Na ziemi – ćwiczenie {numer}” |
| pasek stanu – w locie | „W locie” albo „W locie – ćwiczenie {numer}” |
| pasek stanu – pad / pilot USB na ziemi, silniki wyłączone (P12 część 3; bez numeru ćwiczenia) | „Silniki wyłączone” |
| pasek stanu – trwa przytrzymanie kombinacji (z paskiem postępu) | „Trzymaj drążki…” |
| pasek stanu – silniki pracują na ziemi | „Silniki włączone – gaz w górę” |
| nad obrazem – pad / pilot USB na ziemi, silniki wyłączone | „Rozruch: oba drążki w dół i do środka, przytrzymaj” |
| panel dolny – suwak głośności (0 = wyłączony) | „Dźwięk” |
| pasek stanu – po rozbiciu | „Rozbicie” albo „Rozbicie – ćwiczenie {numer}” |
| pasek stanu – tryb | „Tryb {kod} – {nazwa}” (nazwy trybów jak wyżej) |
| pasek stanu – podpisy | „GNSS”, „sygnał”, „bateria” (wartości „—” i „— %”) |
| przycisk panelu | „Zamknij panel ▾” / „Otwórz panel ▴” |
| kafelki | „ćwiczenie” (wartość „Ćw. {numer}” albo „—”), „tryb lotu”, „profil”, „zoom · {obiektyw}”, „zoom · do uzupełnienia” („Mini4”), „gimbal”, „gimbal – błąd”, „czas lotu” |
| etykieta nad obrazem | „{OBIEKTYW} {krotność}” (np. „SZEROKI 1,0×”) |
| telemetria | „wiatr”, „prędkość pozioma, m/s”, „od punktu startu, m”, „prędkość pionowa, m/s”, „nad punktem startu, m”, „nad poziomem morza, m” |
| okna (obszar szkoleniowy) | „Mapa placu”, „Widok pilota z ziemi”, „Widok z gimbala” (gdy kamerą główną jest „Pilot (z ziemi)”) |
| zakładka „Ustawienia” – przełącznik | „Mapa placu” |
| panel dolny (od P12 części 4) – nagłówki grup | „Ćwiczenie”, „Widok i dźwięk” |
| panel dolny – przyciski | „Opis i wynik”, „Reset”, „Kamera: {nazwa} ›”, „Ustawienia” |
| panel dolny – podpisy drążków | „Gaz i obrót”, „Przód/tył i boki” |
| nad obrazem – utrata połączenia z pilotem USB w locie (P12 część 4) | „Kontroler rozłączony – dron w zawisie. Podłącz kabel, wyłącz i włącz kontroler, ustaw drążki na środku” |
| nad obrazem – utrata połączenia z padem w locie (P12 część 4) | „Kontroler rozłączony – dron w zawisie. Podłącz kontroler i ustaw drążki na środku” |
| „Ustawienia”, status pilota USB – ręczne „Połącz”, brak ramki drążków przez 1,5 s | „połączony, brak danych z drążków – wybierz drugi port” |
| status pilota USB – po nieudanej próbie ponownego połączenia (po „rozłączony –”) | „Brak danych z drążków – użyj „Połącz” i wybierz port”, „Port niedostępny – podłącz pilota lub wybierz port ponownie” |
| przycisk panelu bocznego (dymek) | „Zamknij panel boczny” |
| podpowiedź klawiatury (dopisek) | „M – panel.” |
| zakładka „Ustawienia”, przy danych profilu – brak danych trybu (od P12 części 2; nie na ekranie lotu) | „Brak danych trybu {tryb} (pozioma, wznoszenie, opadanie) – użyto wartości S (max)” – wymienione tylko brakujące |

## P17 – teksty interfejsu (obszar szkoleniowy)

Własne teksty symulatora; **wszystkie: tłumaczenie robocze (Claude Code), do zatwierdzenia przez Wojtka** (05.12.2026), także wzięte z docx; zatwierdzone przez Wojtka do commita jako robocze. Wyjątki przyjęte 05.12.2026 (zamknięcie etapu 3) – niżej pod tabelą. Treść ćwiczeń – [cwiczenia-sts01.md](cwiczenia-sts01.md).

| Miejsce / warunek | Polski (PL) |
|---|---|
| lista „Obszar” – pozycja | „Obszar szkoleniowy (pachołki)” |
| napis źródła w obszarze szkoleniowym | „Obszar szkoleniowy – bez danych GUGiK” |
| etykieta listy ćwiczeń | „Ćwiczenie” |
| pierwsza pozycja listy | „Lot swobodny” |
| pozycja listy – ćw. 1 | „1. Kwadrat” |
| pozycja listy – ćw. 2 | „2. Kwadrat ze zmianą kursu” |
| pozycja listy – ćw. 3 | „3. Kwadrat: kurs i wysokość” |
| pozycja listy – ćw. 4 | „4. Kwadrat po łukach” |
| pozycja listy – ćw. 5 | „5. Kreślenie kształtu” |
| pozycja listy – ćw. 6 | „6. Okrąg wokół pachołka” |
| pozycja listy – ćw. 7 | „7. Orbitowanie” |
| pozycja listy – ćw. 8 | „8. Orbity wokół dwóch pachołków” |
| pozycja listy – ćw. 9 | „9. Trasa i odwzorowanie” |
| pozycja listy – ćw. 10 (nieaktywna) | „10. ATTI – wymaga P8” |
| tytuł w panelu | „{numer}. {tytuł z cwiczenia-sts01.md, wg zasad zamiany terminów}” |
| zakładka panelu bocznego | „Ustawienia” |
| zakładka panelu bocznego | „Ćwiczenie” |
| zwijana instrukcja w panelu | „Instrukcja” |
| w locie, obszar szkoleniowy | „Kategorię, obszar, ćwiczenie i profil można zmienić tylko na ziemi (zmiana = reset na punkt startu).” |
| nagłówek panelu | „Panel ćwiczenia” |
| nagłówek opisu | „Opis” |
| nagłówek listy (z docx) | „Ćwiczenie pozwala na opanowanie przez kursanta:” |
| nagłówek kryteriów (z docx) | „Kryteria oceny” |
| wybór wariantu | „Wariant” |
| ćw. 4, wariant domyślny | „stała wysokość” |
| ćw. 4, drugi wariant | „zmiana wysokości 2 m / 4 m” |
| ćw. 5, wariant I | „I – dron tyłem do pilota” |
| ćw. 5, wariant II | „II – dron przodem do pilota” |
| ćw. 6–8, pierwszy przebieg | „Kierunek: przeciwnie do ruchu wskazówek zegara (patrząc z góry)” |
| ćw. 6–8, drugi przebieg | „Kierunek: zgodnie z ruchem wskazówek zegara (patrząc z góry)” |
| ćw. 9, pierwszy przelot | „Przelot 1 – z linią na ziemi” |
| ćw. 9, drugi przelot | „Przelot 2 – bez linii, według schematu” |
| ćw. 9, rysunek | „Schemat trasy (widok z góry)” |
| przełącznik | „Wskazówki” (31.12.2026, etap 6; wcześniej „Nakładka prowadząca”) |
| przełącznik pod listą „Obszar” (tylko obszar szkoleniowy) | „Podpisy pachołków” (05.12.2026; tłumaczenie robocze) |
| pole tekstowe (z docx) | „Uwagi/spostrzeżenia instruktora” |
| przycisk | „Pokaż przelot wzorcowy” |
| import dziennika formatu 3 | „Dziennik w formacie 3 nie jest obsługiwany: od formatu 4 dziennik zapisuje ćwiczenie, ocenę i sumę kontrolną pliku obiektów. Nagraj lot ponownie.” |
| odtworzenie – suma pliku obiektów niezgodna | „Niezgodna suma SHA-256 pliku obiektów obszaru: dziennik podaje {suma}, plik ma {suma}. Dziennika nie można odtworzyć na tych danych.” – gdy sumy brak (dziennik bez sumy dla obszaru z plikiem obiektów), w miejscu {suma} słowo „brak” (05.12.2026, P17 etap 1; `src/sim/areaSelect.js` – `msgObjectShaMismatch`) |

Wiersze dodane w etapie 3 (pozycje listy, zakładki, „Instrukcja”, zdanie o blokadzie z „ćwiczenie”): tłumaczenie robocze (Claude Code); nazwy na liście i zakładek – z decyzji Wojtka z 05.12.2026.

**Decyzja Wojtka 05.12.2026 (zamknięcie etapu 3):** nagłówek „Instrukcja” i komunikat „Kategorię, obszar, ćwiczenie i profil można zmienić tylko na ziemi (zmiana = reset na punkt startu).” – zostają (zatwierdzone).

### Zamiana terminów w tekstach z docx – odmiana (05.12.2026, etap 3; tłumaczenie robocze)

Zasady – [cwiczenia-sts01.md](cwiczenia-sts01.md); dane: `src/training/cwiczenia.json` (zgodność sprawdza `test/szkolenie-etap3.test.js`).

| Tekst dosłowny | W interfejsie |
|---|---|
| relacji między yaw (obrotem) a | relacji między obrotem (yaw) a |
| osi pitch, roll, yaw i throttle | osi pochylenia (pitch), przechylenia (roll), odchylenia (yaw) i ciągu (throttle) |
| w osi yaw i roll | w osi odchylenia (yaw) i przechylenia (roll) |
| zmianą headingu | zmianą kursu (heading) |
| zmieniając heading drona | zmieniając kurs (heading) drona |
| utrzymywanie headingu BSP | utrzymywanie kursu (heading) BSP |
| wg. mapy | wg mapy |

**Decyzja Wojtka 05.12.2026:** odmiana z tabeli przyjęta; „odchylenie (yaw)” w tekstach z docx i „bez obrotu (yaw)” w instrukcji ćw. 6 (decyzja A6) – oba bez zmian.

## P17 – instrukcje ekranowe ćwiczeń

W panelu ćwiczenia, widoczne przed lotem i w locie, zwijane (etap 3). Status wszystkich: **tłumaczenie robocze (Claude Code), do oceny Wojtka** (05.12.2026; poprawione 05.12.2026 wg decyzji Wojtka z tego dnia – [decyzje.md](decyzje.md), „P17 etap 1”: zatrzymania w ćw. 1, obrót na zawisie w ćw. 2 i 3, kolejność pętli w ćw. 5, „bez obrotu (yaw)” w ćw. 6, pierwszy i ostatni punkt każdej instrukcji). Źródło: docx i decyzje. Najwyżej 5 punktów. Progi i promienie – ILUSTRACYJNE.

### Instrukcja – ćwiczenie 1

- Start z H i dolot do punktu początkowego bez oceny; początek toru: K1.
- Tor: K1→K4→K3→K2→K1 (przeciwnie do ruchu wskazówek zegara, patrząc z góry); krótkie zatrzymanie w każdym narożniku.
- Wysokość: stała, 2 m nad ziemią.
- Dziób: stale w jednym kierunku, ustalonym na początku manewru.
- Oceniane: wysokość (±1 m), tor (±1 m), kurs (±10°), płynność, świadomość przestrzenna, bezpieczeństwo – bez uderzeń, w obrysie K1–K4; w kategorii szczególnej prędkość < 5 m/s.

### Instrukcja – ćwiczenie 2

- Start z H i dolot do punktu początkowego bez oceny; początek toru: K1.
- Tor: K1→K4→K3→K2→K1 (przeciwnie do ruchu wskazówek zegara, patrząc z góry).
- Wysokość: stała, 2 m nad ziemią.
- Dziób: zgodnie z kierunkiem lotu; obrót w narożniku na zawisie.
- Oceniane: wysokość (±1 m), tor (±1 m), kurs (±10°), płynność, świadomość przestrzenna, bezpieczeństwo – bez uderzeń, w obrysie K1–K4; w kategorii szczególnej prędkość < 5 m/s.

### Instrukcja – ćwiczenie 3

- Start z H i dolot do punktu początkowego bez oceny; początek toru: K1.
- Tor: K1→K4→K3→K2→K1 (przeciwnie do ruchu wskazówek zegara, patrząc z góry).
- Wysokość: K1 – 2 m, K4 – 4 m, K3 – 2 m, K2 – 4 m; w narożniku najpierw obrót, potem wznoszenie albo zniżanie; nową wysokość osiągnij w następnym narożniku.
- Dziób: zgodnie z kierunkiem lotu; obrót w narożniku na zawisie.
- Oceniane: wysokość (±1 m), tor (±1 m), kurs (±10°), płynność, świadomość przestrzenna, bezpieczeństwo – bez uderzeń, w obrysie K1–K4; w kategorii szczególnej prędkość < 5 m/s.

### Instrukcja – ćwiczenie 4

- Start z H i dolot do punktu początkowego bez oceny; początek toru: K1 (środek łuku).
- Tor: K1→K4→K3→K2→K1 (przeciwnie do ruchu wskazówek zegara, patrząc z góry); narożniki łukiem wewnętrznym o promieniu 5 m.
- Wysokość: 2 m albo (wariant) K1 – 2 m, K4 – 4 m, K3 – 2 m, K2 – 4 m, liczone w środku łuku.
- Dziób: zgodnie z kierunkiem lotu.
- Oceniane: wysokość (±1 m), tor (±1 m), kurs (±10°), płynność, świadomość przestrzenna, bezpieczeństwo – bez uderzeń, w obrysie K1–K4; w kategorii szczególnej prędkość < 5 m/s.

### Instrukcja – ćwiczenie 5

- Start z H i dolot do punktu początkowego bez oceny; początek toru: środek ósemki.
- Tor: ósemka wokół K5 i K6, promień 5 m; najpierw bliższa pętla zgodnie z ruchem wskazówek zegara, potem dalsza przeciwnie.
- Wysokość: 2 m nad ziemią.
- Dziób: wariant I – dron tyłem, wariant II – przodem do pilota; bez obracania.
- Oceniane: wysokość (±1 m), tor (±1 m), kurs (±10°), płynność, świadomość przestrzenna, bezpieczeństwo – bez uderzeń, w obrysie K1–K4; w kategorii szczególnej prędkość < 5 m/s.

### Instrukcja – ćwiczenie 6

- Start z H i dolot do punktu początkowego bez oceny; początek toru: punkt okręgu najbliższy pilotowi.
- Tor: okrąg wokół K5, promień 4 m; najpierw przeciwnie do ruchu wskazówek zegara, po zatrzymaniu – zgodnie.
- Wysokość: 2 m nad ziemią.
- Dziób: stale od pilota, bez obrotu (yaw); okrąg pochyleniem (pitch) i przechyleniem (roll).
- Oceniane: wysokość (±1 m), tor (±1 m), kurs (±10°), płynność, świadomość przestrzenna, bezpieczeństwo. Nawrót bez oceny. Bezpieczeństwo: bez uderzeń, w obrysie K1–K4; w kategorii szczególnej prędkość < 5 m/s.

### Instrukcja – ćwiczenie 7

- Start z H i dolot do punktu początkowego bez oceny; początek toru: punkt okręgu najbliższy pilotowi.
- Tor: okrąg wokół K5, promień 4 m; najpierw przeciwnie do ruchu wskazówek zegara, po zatrzymaniu – zgodnie.
- Wysokość: 2 m nad ziemią.
- Dziób: stale na pachołek K5.
- Oceniane: wysokość (±1 m), tor (±1 m), kurs (±10°), płynność, świadomość przestrzenna, bezpieczeństwo. Nawrót bez oceny. Bezpieczeństwo: bez uderzeń, w obrysie K1–K4; w kategorii szczególnej prędkość < 5 m/s.

### Instrukcja – ćwiczenie 8

- Start z H i dolot do punktu początkowego bez oceny; początek toru: punkt styczności okręgów (środek kwadratu).
- Tor: okrąg wokół K5, bez zatrzymania okrąg wokół K6 (promień 5 m); najpierw K5 przeciwnie do ruchu wskazówek zegara, K6 zgodnie; po zatrzymaniu – kierunki odwrotne.
- Wysokość: 2 m nad ziemią.
- Dziób: na pachołek, wokół którego lecisz; obrót w locie w punkcie styczności.
- Oceniane: wysokość (±1 m), tor (±1 m), kurs (±10°), płynność, świadomość przestrzenna, bezpieczeństwo. Bez oceny: kurs 3 m przed i za punktem styczności, nawrót. Bezpieczeństwo: bez uderzeń, w obrysie K1–K4; w kategorii szczególnej prędkość < 5 m/s.

### Instrukcja – ćwiczenie 9

- Start z H i dolot do punktu początkowego bez oceny; początek toru: K1.
- Tor: K1→K5→K2→K3→K6→K4; przelot 1 z linią na ziemi, przelot 2 bez linii, według schematu (użycie nakładki w przelocie 2 zapisuje się w ocenie).
- Wysokość: 2 m nad ziemią.
- Dziób: zgodnie z kierunkiem lotu.
- Oceniane: wysokość (±1 m), tor (±1 m), kurs (±10°), płynność, świadomość przestrzenna, bezpieczeństwo – bez uderzeń, w obrysie K1–K4; w kategorii szczególnej prędkość < 5 m/s.

### Instrukcja – ćwiczenie 10

- Wymaga P8.

## P17 – wynik oceny (etap 4)

Zakładka „Ćwiczenie”: wynik po ukończeniu toru, po przyziemieniu albo po rozbiciu; ocena instruktora (decyzje Wojtka z 05.12.2026 – [decyzje.md](decyzje.md), „P17 etap 4”). Status wszystkich: **tłumaczenie robocze (Claude Code), do oceny Wojtka** (05.12.2026); wartości ocen instruktora – brzmienie z decyzji 9. Kod: `src/sim/exercisePanel.js` (`WYNIK_TEKSTY`), `index.html`.

| Miejsce / warunek | Polski (PL) |
|---|---|
| nagłówek sekcji wyniku | „Wynik” |
| pod nagłówkiem (plan §f) | „Ocena automatyczna to wskazówka – decyduje instruktor.” |
| stan toru | „Tor ukończony.” |
| stan toru – próba przerwana (decyzja 7) | „Tor niepełny.” |
| koniec oceny | „Koniec oceny: przyziemienie.” |
| koniec oceny | „Koniec oceny: rozbicie.” |
| nagłówek kolumny | „Miara” |
| kolumna | „Całość” |
| kolumna (z numerem) | „Przebieg” |
| wiersz | „Czas oceny [s]” |
| wiersz (ćw. 1) | „Kurs odniesienia [°]” |
| wiersz | „Wysokość: odchyłka największa / średnia [m], w progu [%]” |
| wiersz | „Tor: odchyłka największa / średnia [m], w progu [%]” |
| wiersz | „Kurs: odchyłka największa / średnia [°], w progu [%]” |
| wiersz (tylko wartość) | „Drążki: zmiana na sekundę, średnia kwadratowa [1/s]” |
| wiersz (tylko wartość) | „Przyspieszenie poziome, średnia kwadratowa [m/s²]” |
| wiersz (ćw. 1–3) | „Zatrzymania w narożnikach” |
| brak wymaganego zatrzymania | „brak” |
| nagłówek części | „Bezpieczeństwo” |
| wiersz | „Rozbicie” |
| wartość | „tak” |
| wartość | „nie” |
| wiersz | „Poza obrysem K1–K4 (ponad margines): czas [s], największa odległość [m]” |
| wiersz (tylko kategoria szczególna) | „Prędkość względem ziemi: największa [m/s], czas od 5 m/s [s]” |
| wiersz | „Odległość od ziemi: największa [m], czas ponad 120 m [s]” |
| błąd danych toru | „Miary niedostępne:” + opis błędu |
| nagłówek sekcji | „Ocena instruktora” |
| wartość oceny instruktora (domyślna) | „nie oceniono” |
| wartość oceny instruktora | „zaliczone” |
| wartość oceny instruktora | „do poprawy” |

## P17 – wskazówki (etap 6)

Nakładka prowadząca: przycisk na panelu dolnym (grupa „Ćwiczenie”, klawisz N), pole w panelu ćwiczenia, podpowiedź pod wskaźnikiem kamery i linia w wyniku. Status wszystkich: **tłumaczenie robocze (Claude Code; brzmienie podpowiedzi z polecenia Wojtka z 31.12.2026), do oceny Wojtka**. Kod: `src/sim/hints.js` (`TEKSTY`). W nawiasach klamrowych – wartości z danych ćwiczenia.

| Miejsce / warunek | Polski (PL) |
|---|---|
| przycisk, stan włączony | „Wskazówki: włączone” |
| przycisk, stan wyłączony | „Wskazówki: wyłączone” |
| na ziemi przed pierwszym przebiegiem | „Wystartuj i leć do punktu początkowego” |
| w locie poza punktem początkowym ({X} – odległość pozioma) | „Leć do punktu początkowego – {X} m” |
| w punkcie, zła wysokość | „Ustaw wysokość {H} m” |
| w punkcie, w ruchu | „Zatrzymaj się na {T} s” |
| zawis zaliczony, ćw. 1–4 i 9 ({K} – kolejność pachołków) | „Leć po torze: {K}” |
| ćw. 9 przed przelotem 2 bez linii, po zaliczonym zawisie | „Leć po torze” |
| zawis zaliczony, ćw. 6 i 7 | „Leć po okręgu {KIERUNEK}” |
| dopisek w ćw. 7 (kurs na pachołek) | „, przodem do {P}” |
| zawis zaliczony, ćw. 5 i 8 | „Leć po torze – najpierw wokół {P} {KIERUNEK}” |
| {KIERUNEK} | „zgodnie z ruchem wskazówek zegara”, „przeciwnie do ruchu wskazówek zegara” |
| po pierwszym przebiegu ({N} – numer ukończonego) | „Przebieg {N} ukończony. Wróć do punktu początkowego i zatrzymaj się” |
| po całym torze | „Tor ukończony – wyląduj” |
| po przyziemieniu przed końcem toru, do resetu (decyzja Wojtka, 01.01.2027; widoczne także obok podpowiedzi rozruchu) | „Koniec oceny – naciśnij Reset” |
| sekcja „Wynik” | „Lot ze wskazówkami” |
| sekcja „Wynik” | „Lot bez wskazówek” |
| dziennik bez pola o wskazówkach (sprzed etapu 6) | „brak danych o wskazówkach” |

## Logowanie i paczka kursowa (01.01.2027)

Strony logowania i instruktora oraz konto na panelu dolnym; tylko w paczce kursowej (`npm run build:kurs`). Status wszystkich: **tekst roboczy (Claude Code), do oceny Wojtka**. Kod: `kurs-strony/`, `src/sim/kurs.js`, `server/`.

| Miejsce / warunek | Polski (PL) |
|---|---|
| logowanie – tytuł karty, pola, przycisk | „Logowanie – dron-sym”, „Konto”, „Wybierz konto”, „Kursant 1”…„Kursant 5”, „Instruktor”, „Kod lub hasło”, „Zaloguj” |
| logowanie – każda odmowa (zły kod, blokada, konto bez kodu) | „Nie udało się zalogować. Sprawdź konto i kod lub hasło. Po kilku błędnych próbach odczekaj minutę.” |
| logowanie – brak połączenia albo inny adres strony | „Serwer nie przyjął żądania. Sprawdź adres strony i połączenie, potem spróbuj ponownie.” |
| strona instruktora | „Instruktor”, „Kursanci”, „zalogowany”, „niezalogowany”, „Otwórz symulator”, „Wyloguj” |
| strona instruktora – brak odpowiedzi | „Brak połączenia z serwerem – lista może być nieaktualna.” |
| symulator – panel dolny, grupa „Konto” | „Konto:” i nazwa konta, „Wyloguj”; dla instruktora „Panel instruktora” |
| symulator – „Panel instruktora” w locie (dymek) | „Panel instruktora tylko na ziemi” |
| symulator – „Wyloguj” w locie (dymek) | „Wylogowanie tylko na ziemi” |
| wylogowanie nieudane | „Nie udało się wylogować. Spróbuj ponownie.” |
| odpowiedzi serwera bez strony (zwykły tekst) | „Wymagane logowanie.”, „Brak dostępu.”, „Nie ma takiej strony.”, „Żądanie z innego adresu niż adres serwera.”, „Za duża treść żądania.”, „Nieprawidłowe żądanie.”, „Przerwane żądanie.”, „Niedozwolona metoda.”, „Nie udało się zalogować.”, „Błąd serwera.” |
| podpowiedź pilota USB w paczce kursowej (bez strony testu wejścia) | „Układ drążków: Mode 2. Powiększenie: klawisze Z / X albo przyciski ekranowe.” |

## Zajęcia i blokada wskazówek (01.01.2027)

Tylko paczka kursowa. Status wszystkich: **tekst roboczy (Claude Code; cztery komunikaty o starcie i napis na przycisku z polecenia Wojtka z 01.01.2027), do oceny Wojtka**. Kod: `src/sim/zajecia.js`, `src/sim/hints.js`, `kurs-strony/instruktor*`, `server/`.

| Miejsce / warunek | Polski (PL) |
|---|---|
| nad obrazem na ziemi, do pierwszej odpowiedzi serwera | „Sprawdzam, czy zajęcia są otwarte…” |
| nad obrazem na ziemi, pierwszy odczyt nieudany | „Brak połączenia z serwerem” |
| nad obrazem na ziemi, odpowiedź 401 | „Sesja wygasła – wyloguj się i zaloguj ponownie” |
| nad obrazem na ziemi, zajęcia zamknięte | „Zajęcia zamknięte – poczekaj na instruktora” |
| przycisk „Wskazówki” przy blokadzie (pełny tekst nie mieści się w jednej linii) | „Wskazówki zablokowane” |
| dymek przycisku i pola w panelu ćwiczenia przy blokadzie | „Wskazówki zablokowane przez instruktora” |
| strona instruktora – nagłówek i stan | „Zajęcia”, „Zajęcia otwarte”, „Zajęcia zamknięte” |
| strona instruktora – godziny przy otwartych | „od DD.MM.RRRR, GG:MM, zamkną się same DD.MM.RRRR, GG:MM” |
| strona instruktora – przyciski | „Otwórz zajęcia”, „Zamknij zajęcia”, „Zablokuj wskazówki”, „Dozwól wskazówki” |
| strona instruktora – wskazówki | „Wskazówki: dozwolone”, „Wskazówki: zablokowane” |
| strona instruktora – zmiana nieudana | „Nie udało się zmienić stanu zajęć. Spróbuj ponownie.” |

## Wyniki lotów i tryby zajęć (01.01.2027)

Tylko paczka kursowa. Status wszystkich: **tekst roboczy (Claude Code; nazwy trybów, oba napisy o trybie i „Ocena automatyczna to wskazówka.” z polecenia Wojtka z 01.01.2027), do oceny Wojtka**. Kod: `src/sim/wyniki.js`, `src/sim/kurs.js`, `src/sim/slownikWynikow.js`, `kurs-strony/instruktor*`, `server/`. Tabela miar w panelu instruktora – te same teksty co u kursanta („P17 – wynik oceny (etap 4)”).

| Miejsce / warunek | Polski (PL) |
|---|---|
| symulator, panel dolny, grupa „Konto” (kursant) – szkolenie | „Wyniki lotów widzi instruktor” |
| symulator, jak wyżej – trenażer | „Trenażer – wyniki nie są zapisywane” |
| symulator, przy wyniku – trenażer (w szkoleniu bez zmian: „Ocena automatyczna to wskazówka – decyduje instruktor.”) | „Ocena automatyczna to wskazówka.” |
| panel dolny – wpisy konta czekają na wysłanie / odrzucone trwale | „Wyniki do wysłania: {N}”, „Serwer odrzucił wyniki: {N}” |
| panel dolny – limit kolejki albo brak miejsca w przeglądarce | „Wynik niezapisany na tym komputerze. Nie zamykaj karty, powiedz instruktorowi.” |
| „Wyloguj”, gdy coś zostało – ostrzeżenie i przycisk | „Niewysłane wyniki: {N}. Zostają na tym komputerze.”, „Wyloguj mimo to” |
| strona instruktora – tryb | „Tryb”, „Szkolenie z wynikami”, „Trenażer” |
| strona instruktora – opis trybu; przy otwartych zajęciach z dopiskiem | „Loty kursantów są zapisywane i widoczne tutaj.”, „Kursanci latają bez zapisywania wyników.”, „Tryb można zmienić po zamknięciu zajęć.” |
| strona instruktora – kursant | „Loty: {N}, ostatni DD.MM.RRRR, GG:MM”, „Brak lotów” |
| strona instruktora – wybór zajęć | „Wyniki”, „Zajęcia z”, „(trwają)”, „Nie było jeszcze zajęć z wynikami.”, „Wybierz kursanta, aby zobaczyć jego loty.”, „{KURSANT} – brak lotów w tych zajęciach.” |
| strona instruktora – lista lotów | „{KURSANT} – loty od najnowszego”, „Data i godzina”, „Ćwiczenie”, „Tor”, „Rozbicie”, „Wskazówki”, „Kontroler”, „ukończony”, „niepełny”, „Lot swobodny” |
| strona instruktora – szczegóły lotu | „Początek i koniec”, „Czas lotu”, „Liczba startów”, „Kategoria”, „Profil”, „Koniec sesji”, „Lot swobodny – bez oceny.”, „Miary niedostępne.”, „Wersja miar: {N}.” |
| kontrolery | „klawiatura”, „pad”, „pilot USB”, „scenariusz” |
| koniec sesji | „Reset”, „rozbicie”, „zmiana ustawień”, „zamknięcie karty albo wylogowanie” |
| rozbicie bez nazwy obiektu | „teren”, „obiekt” |
| strona instruktora – brak odpowiedzi | „Brak połączenia z serwerem – wyniki mogą być nieaktualne.” |
| odpowiedzi serwera bez strony (zwykły tekst) | „Trybu nie można zmienić przy otwartych zajęciach.”, „Zalogowane jest inne konto.”, „Wynik nie pasuje do zajęć.”, „Za dużo wyników na tym koncie.”, „Nie ma takich wyników.” |

## Pilot USB – wybór portu i połączenie (01.01.2027)

Zwykły build i paczka kursowa, źródło „Pilot USB”. Status wszystkich: **tekst roboczy (Claude Code; podpowiedzi z polecenia Wojtka z 01.01.2027), do oceny Wojtka**. Kod: `src/input/source.js`, `src/sim/app.js`, `src/sim/screenLogic.js`. Dane o portach: [pilot-rcn1.md](pilot-rcn1.md).

| Miejsce / warunek | Polski (PL) |
|---|---|
| przycisk obok „Połącz” | „Zmień port” |
| „Zmień port” w locie (dymek) | „Zmiana portu tylko na ziemi” |
| podpowiedź pod przyciskami, macOS | „macOS: wybierz port „usbmodem…” kończący się cyfrą 3, nie 5.” |
| podpowiedź pod przyciskami, Windows | „Windows: wybierz „USB VCOM For Protocol”, nie „For Debug”. Jeśli portu nie ma na liście, potrzebny jest sterownik producenta.” |
| system nierozpoznany | obie podpowiedzi, jedna po drugiej |
| nad obrazem na ziemi, pilot USB niepołączony (zamiast podpowiedzi rozruchu) | „Podłącz pilota USB: Ustawienia → Połącz” |
| nad obrazem na ziemi, pilot USB niepołączony → połączony bez danych z drążków (zły port) → rozruch – w tej kolejności; przy złym porcie także z włączonymi silnikami | „Brak danych z drążków: Ustawienia → Zmień port” |
| nad obrazem na ziemi, silniki wyłączone (istniejący) | „Rozruch: oba drążki w dół i do środka, przytrzymaj” |

## Sprawdź stanowisko (02.01.2027)

Strona `/stanowisko` i przycisk w grupie „Konto”; tylko w paczce kursowej. Status wszystkich: **tekst roboczy (Claude Code; treść instrukcji sterownika i znaczenie komunikatów z polecenia Wojtka z 02.01.2027), do oceny Wojtka**. Kod: `stanowisko.html` (teksty stałe), `src/stanowisko/teksty.js`, `src/sim/kurs.js`. Nazwa programu producenta („DJI Assistant 2”) – dozwolony wyjątek od zasady interfejsu, tylko na tej stronie ([decyzje.md](decyzje.md), 02.01.2027). „{N}”, „{LISTA}” itp. – wartości wstawiane.

| Miejsce / warunek | Polski (PL) |
|---|---|
| symulator – panel dolny, grupa „Konto”; w locie dymek | „Sprawdź stanowisko”; „Sprawdzanie stanowiska tylko na ziemi” |
| nagłówek | „Sprawdź stanowisko”, „Konto:”, „Wróć do symulatora” |
| wstęp | „Sprawdź przed zajęciami, czy komputer nadaje się do symulatora. Część A zrobisz bez kontrolera, część B – z kontrolerem RC-N1.” |
| wstęp | „Wynik tylko podpowiada, co poprawić – nie blokuje latania. Zniknie po zamknięciu albo odświeżeniu strony.” |
| na końcu strony | „W symulatorze trzeba ponownie kliknąć „Połącz” – połączenie z tej strony nie przechodzi dalej.” |
| tytuły i stan części | „Część A – komputer”, „Część B – kontroler RC-N1”, „Stan:” |
| stany części | „gotowe”, „do poprawy”, „nie sprawdzono” |
| stany pozycji i kroków | „dobrze”, „wystarczająco”, „do poprawy”, „niesprawdzona”, „nie sprawdzono”, „nie działa”, „teraz” |
| czego brakuje do „gotowe” | „Zostało do sprawdzenia: {LISTA}.”, „Zostało: dokończ test drążków i kółka.”, „Zostało: odpowiedz na pytanie o ruch punktu.” |
| nazwy pozycji na liście | „przeglądarka”, „szerokość okna”, „dźwięk”, „płynność obrazu”, „sterownik” |

### Część A

| Miejsce / warunek | Polski (PL) |
|---|---|
| przeglądarka | „Przeglądarka”, „{SYSTEM}, {PRZEGLADARKA}”; systemy: „Windows”, „macOS”, „Linux”, „ChromeOS”, „Android”, „iPhone albo iPad”, „inny system”; „inna przeglądarka” |
| telefon albo tablet | „Symulator nie działa na telefonie ani tablecie. Otwórz tę stronę na komputerze.” |
| brak bezpiecznego kontekstu | „Połączenie ze stroną nie jest bezpieczne. Otwórz adres zaczynający się od https://.” |
| brak Web Serial | „Ta przeglądarka nie połączy się z kontrolerem. Użyj aktualnej wersji Chrome albo Edge.” |
| inna przeglądarka z Web Serial | „Ta przeglądarka jest niesprawdzona. Użyj Chrome albo Edge.” |
| szerokość okna | „Szerokość okna”, „Szerokość okna: {N} px. Potrzeba co najmniej {MIN} px.”; za wąskie: „Okno jest za wąskie. Powiększ okno przeglądarki.” |
| dźwięk | „Dźwięk”, „Usłyszysz przez chwilę dźwięk drona.”, „Odtwórz dźwięk”, „Słyszę”, „Nie słyszę” |
| dźwięk – przebieg | „Odtwarzam dźwięk drona…”, „Czy było słychać dźwięk?”, „Dźwięk słychać.” |
| „Nie słyszę” | „Nie słychać dźwięku. Sprawdź głośność komputera, głośniki albo słuchawki i czy karta nie jest wyciszona.” |
| przeglądarka bez dźwięku | „Przeglądarka nie uruchomiła dźwięku. Odśwież stronę i spróbuj ponownie.” |
| płynność | „Płynność obrazu”, „Przez 10 sekund zobaczysz na całym oknie plac z pachołkami. Podłącz zasilacz i zamknij inne programy.”, „Zmierz płynność” |
| płynność – przebieg | „Wczytuję scenę…”, „Pomiar trwa 10 sekund. Nie zmieniaj karty ani okna.”, „Przerwij” |
| płynność – wynik | „Średnio {KLS} kl./s. 95% klatek trwa najwyżej {MS} ms.” |
| płynność poniżej progu | „Obraz nie jest płynny. Podłącz zasilacz, zamknij inne programy i powtórz pomiar.” |
| pomiar nieważny albo nieudany | „Pomiar nieważny – karta była w tle. Powtórz pomiar i nie zmieniaj karty.”, „Pomiar przerwany.”, „Nie udało się wczytać sceny. Odśwież stronę i spróbuj ponownie.” |
| brak WebGL | „Przeglądarka nie uruchomiła grafiki 3D. Zaktualizuj przeglądarkę, uruchom ponownie komputer i powtórz pomiar.” |
| sterownik (tylko Windows) | „Sterownik kontrolera”, „Windows potrzebuje sterownika, żeby zobaczyć kontroler. Jest w programie DJI Assistant 2 (Consumer Drones Series).” |
| sterownik – instalacja | „Pobierz program”, „ze strony producenta (nowa karta)”, „i zainstaluj go. Może być potrzebne hasło administratora.”, „Nie aktualizuj oprogramowania kontrolera.”, „Po instalacji zamknij program.” |
| sterownik – brak portu | „Gdy portu nie ma na liście, zrób po kolei:”, „Sprawdź, czy kabel jest w dolnym gnieździe kontrolera i czy przesyła dane (nie tylko ładuje).”, „Wyłącz i włącz kontroler.”, „Na końcu uruchom ponownie komputer.” |
| sterownik – pytanie | „Czy sterownik jest zainstalowany?”, „Zainstalowany”, „Jeszcze nie”; po „Jeszcze nie”: „Zainstaluj sterownik kontrolera według instrukcji.” |
| sterownik po zaliczonej części B | „Sterownik działa – test kontrolera jest zaliczony.” |

### Część B

| Miejsce / warunek | Polski (PL) |
|---|---|
| połączenie | „Połączenie”, „Podłącz kabel do dolnego gniazda kontrolera, włącz kontroler i kliknij „Połącz”. Wybierz port z listy.”, „Połącz”, „Inny kontroler”; podpowiedź portu – sekcja „Pilot USB – wybór portu i połączenie” |
| stan połączenia | „Kontroler niepołączony.”, „Łączę…”, „Kontroler połączony.” |
| anulowany wybór portu | „Nie wybrano portu. Kliknij „Połącz” i wybierz port z listy.” |
| zajęty port (nieudane otwarcie) | „Nie udało się otworzyć portu. Zwykle używa go inny program: zamknij DJI Assistant 2 i inne karty z symulatorem, potem kliknij „Połącz”.” |
| zły port albo brak danych | „Brak danych z drążków. Sprawdź, czy kontroler jest włączony. Jeśli jest, to zły port: kliknij „Połącz” i wybierz drugi port.” |
| odłączony kabel | „Kontroler odłączony. Podłącz kabel, a potem wyłącz i włącz kontroler. Jeśli strona nie połączy się sama, kliknij „Połącz”.” |
| inny błąd połączenia | „Nie udało się połączyć. Odłącz i podłącz kabel, wyłącz i włącz kontroler, potem kliknij „Połącz”.” |
| po „Inny kontroler” | „Wynik części B wyczyszczony. Podłącz drugi kontroler, włącz go i kliknij „Połącz”.” |
| test – tytuł i przyciski | „Drążki i kółko kamery”, „Nie działa”, „Dokończ test”, „Zacznij od nowa” |
| podgląd | „Lewy drążek”, „Prawy drążek”, „Kółko kamery”; dla czytników: „Położenie lewego drążka”, „Położenie prawego drążka”, „Położenie kółka kamery” |
| instrukcja kroku | „Puść oba drążki i kółko kamery. Poczekaj chwilę.”, „Wychyl do końca: {KROK}.”, „Obróć kółko kamery do końca w jedną stronę, potem w drugą.”, „Jeden koniec zaliczony. Teraz obróć kółko do końca w drugą stronę.” |
| między krokami | „Puść drążki i kółko – mają wrócić do środka.” |
| test nie trwa | „Test ruszy po połączeniu kontrolera.”, „Test wstrzymany. Możesz go dokończyć albo zacząć od nowa.”, „Test drążków i kółka skończony.” |
| nazwy kroków | „środek”, „lewy drążek w górę”, „lewy drążek w dół”, „lewy drążek w lewo”, „lewy drążek w prawo”, „prawy drążek w górę”, „prawy drążek w dół”, „prawy drążek w lewo”, „prawy drążek w prawo”, „kółko kamery” |
| oś poza środkiem | „Poza środkiem: {LISTA}. Puść drążki i kółko. Jeśli to nie pomaga, kliknij „Nie działa”.”; osie: „lewy drążek góra–dół”, „lewy drążek lewo–prawo”, „prawy drążek góra–dół”, „prawy drążek lewo–prawo”, „kółko kamery” |
| zła oś albo zły kierunek | „Wykryto: {WYKRYTO}. Jeśli ruszasz właściwym drążkiem albo kółkiem, kliknij „Nie działa”.” |
| pytanie przy podglądzie | „Czy punkt na ekranie rusza się razem z drążkiem?”, „Od razu”, „Z lekkim opóźnieniem”, „Z wyraźnym opóźnieniem” |
| przyczyny „do poprawy” – połączenie | „Nie udało się otworzyć portu kontrolera.”, „Kontroler nie wysyła danych z drążków.”, „Kontroler jest odłączony, a test nie jest skończony.” |
| przyczyny „do poprawy” – środek i kółko | „Puszczone drążki albo kółko nie wracają do środka.”, „Kółko kamery nie dochodzi do obu końców.” |
| przyczyny „do poprawy” – kierunki | „Lewy drążek nie działa w górę.”, „Lewy drążek nie działa w dół.”, „Lewy drążek nie działa w lewo.”, „Lewy drążek nie działa w prawo.”, „Prawy drążek nie działa w górę.”, „Prawy drążek nie działa w dół.”, „Prawy drążek nie działa w lewo.”, „Prawy drążek nie działa w prawo.” |

## Terminy i skróty do słownika (P17)

Lista robocza; definicje spoza bazy wiedzy – „do uzupełnienia”.

| Termin / skrót | Znaczenie w projekcie |
|---|---|
| BSP | bezzałogowy statek powietrzny |
| kurs (heading) | kierunek dziobu: 0° = północ, 90° = wschód |
| odchylenie (yaw) | obrót wokół osi pionowej |
| pochylenie (pitch) | do uzupełnienia |
| przechylenie (roll) | do uzupełnienia |
| ciąg (throttle) | do uzupełnienia |
| orbitowanie | do uzupełnienia |
| pachołek | do uzupełnienia |
| H | lądowisko, punkt startu |
| K1–K6 | oznaczenia pachołków (plan §d) |
| STS-01 | scenariusz standardowy (rozp. wyk. (UE) 2019/947, dodatek 1) |
| ATTI | tryb bez utrzymywania pozycji z GNSS i systemu wizyjnego; rozwinięcie skrótu – do uzupełnienia |
| GPS / GNSS | docx używa „GPS”; rozwinięcia – do uzupełnienia |
| P8 | numer etapu projektu – widoczny w „wymaga P8” |
| SHA-256 | suma kontrolna pliku; rozwinięcie – do uzupełnienia |
| NMT, GUGiK | do uzupełnienia |

## Źródła

- DJI Matrice 4 Series User Manual, v1.0 2025.01 (producent) – <https://dl.djicdn.com/downloads/DJI_Matrice_4_Series/DJI_Matrice_4_Series_User_Manual-en.pdf>; strony jak w tabelach.
- Pełna lista komunikatów aplikacji DJI Pilot 2 – do uzupełnienia (instrukcja ich nie zawiera).
- Pełna lista: [zrodla.md](zrodla.md).
