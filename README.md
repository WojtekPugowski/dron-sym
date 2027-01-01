# dron-sym

Symulator lotu **DJI Mini 4 Pro** i **DJI Matrice 4T** działający w przeglądarce, sterowany
prawdziwym pilotem **DJI RC-N1** (przez Web Serial), gamepadem albo klawiaturą.

Interfejs symulatora nie używa nazw producenta: profile nazywają się **„Mini4”** (Mini 4 Pro)
i **„4T”** (Matrice 4T), a źródło wejścia – „Pilot USB (Web Serial)”. Nazwy producenta występują
tylko w dokumentacji i komentarzach w kodzie, żeby opisać zgodność i pochodzenie danych.

**Stan: wersja 1.0 – robocza.** Model lotu jest uproszczony, część parametrów jest
ilustracyjna (patrz [Założenia ilustracyjne i luki w danych](#założenia-ilustracyjne-i-luki-w-danych)).

## Wymagania

- **Chrome lub Edge** (desktop) – Web Serial API nie działa w Firefoksie ani Safari.
- Strona musi być otwarta w **bezpiecznym kontekście**: `localhost` (serwer deweloperski) lub HTTPS.
- Node.js (testowane na 24) i npm.
- Opcjonalnie Python 3 + `pyserial` – do narzędzia diagnostycznego `tools/rcn1_probe.py`.

Gamepad i klawiatura działają w każdej nowoczesnej przeglądarce.

## Uruchomienie

```bash
npm i
npm run dev     # http://localhost:5173/ – symulator, /input-test.html – test wejścia i kalibracja
npm test        # testy jednostkowe (vitest)
```

Inne skrypty: `npm run build` (wersja produkcyjna do `dist/`), `npm run preview`.

## Paczka kursowa i serwer z logowaniem

Symulator dla kursantów: tylko obszar szkoleniowy, logowanie obowiązkowe; konto, „Wyloguj” i (dla instruktora) „Panel instruktora” – na panelu dolnym. Wymaga Node 24 (wbudowany moduł `node:sqlite`).

```bash
npm run build:kurs                      # paczka do dist-kurs/
npm run konta -- utworz                 # konta i kody kursantów (kody widoczne tylko raz)
npm run konta -- haslo-instruktora      # hasło wpisywane bez wyświetlania
npm run serwer                          # http://localhost:8787/
```

**Zajęcia:** kursant startuje tylko przy otwartych zajęciach. Instruktor otwiera i zamyka je na swojej stronie (`/instruktor`); zapomniane zamykają się same po 12 godzinach. Zamknięcie nie przerywa trwającego lotu, blokuje następny start. Tam też „Zablokuj wskazówki” dla całej grupy. Stan zajęć jest w bazie i przetrwa ponowne uruchomienie serwera. Instruktor w symulatorze lata zawsze. Starsza baza działa dalej – przebudowuje się sama przy pierwszym uruchomieniu (konta, trwające zajęcia i blokada wskazówek zostają); przed aktualizacją zatrzymaj serwer i skopiuj katalog danych, bo starsza wersja programu nie odczyta nowych wyników.

**Tryb zajęć** instruktor wybiera przed otwarciem: „Szkolenie z wynikami” – loty kursantów trafiają na serwer i do panelu instruktora (zajęcia → kursant → lot → tabela miar); „Trenażer” – niczego nie zapisujemy. Wynik powstaje po przyziemieniu, czeka w przeglądarce i jest wysyłany tylko na ziemi, także po przerwie w sieci. Niewysłane wyniki zostają na tym komputerze do ponownego zalogowania na to samo konto, więc nie czyść danych przeglądarki, gdy panel dolny pokazuje „Wyniki do wysłania”.

Nowe kody: `npm run konta -- nowe-kody` albo `npm run konta -- nowy-kod 3`. Po nowym buildzie uruchom serwer ponownie.

| Zmienna | Domyślnie | Znaczenie |
|---|---|---|
| `DRONSYM_NASLUCH` | `localhost` | adres nasłuchu; `::` – wszystkie adresy IPv4 i IPv6 |
| `DRONSYM_PORT` | `8787` | port |
| `DRONSYM_ADRES` | `http://localhost:PORT` | adres, pod którym kursanci otwierają stronę; musi się zgadzać dokładnie. HTTPS zapewnia pośrednik |
| `DRONSYM_DANE` | `server-dane/` | katalog bazy kont, sesji, zajęć i wyników (poza gitem) |

Zwykłe `npm run dev`, `build` i `preview` działają bez logowania.

## Podłączenie RC-N1

1. Włącz pilota i podłącz go kablem do **dolnego portu USB-C** (nie do portu dla telefonu).
2. Źródło „Pilot USB (Web Serial)” jest domyślne (bez Web Serial – klawiatura; zapisany wybór ma pierwszeństwo). W „Ustawieniach” kliknij **Połącz**.
3. W oknie wyboru portu wybierz port pilota. Na macOS pilot wystawia dwa porty
   `cu.usbmodem…`; wybierz ten kończący się cyfrą **3**, nie 5 (w testach `/dev/cu.usbmodem3QDCJ2R004NWD13`;
   reguła ostatniej cyfry – do potwierdzenia na kolejnych sztukach). Na Windows: „USB VCOM For Protocol”, nie
   „For Debug” (źródło wtórne, niesprawdzone). Port zmienisz przyciskiem **Zmień port** (tylko na ziemi).
4. Przy pierwszym użyciu przejdź na `/input-test.html`, sprawdź kierunki osi
   (w razie potrzeby zaznacz „Odwróć”) i ewentualnie uruchom **Kalibruj (10 s)**.
   Kalibracja zapisuje się w `localStorage` i jest wspólna dla obu stron.

Diagnostyka bez przeglądarki:

```bash
python3 tools/rcn1_probe.py            # drążki ~20 Hz, surowo i -1..1
python3 tools/rcn1_probe.py --raw      # zrzut wszystkich ramek DUML
python3 tools/rcn1_probe.py --selftest # test CRC/parsera bez sprzętu
```

## Sterowanie (Mode 2)

| | Pilot / gamepad | Klawiatura |
|---|---|---|
| Throttle (pion) | lewy drążek góra/dół | W / S |
| Yaw (obrót) | lewy drążek lewo/prawo | A / D |
| Pitch (przód/tył) | prawy drążek góra/dół | ↑ / ↓ |
| Roll (bok) | prawy drążek lewo/prawo | ← / → |
| Gimbal | kółko kamery / RT−LT | R / F |

Klawisze symulatora: **C** – kamera (pościgowa / z gimbala / pilot z ziemi), **1 / 2 / 3** – tryb C / N / S.
Reset na punkt startu – tymczasowo tylko przyciskiem na ekranie.

## Struktura katalogów

```
dron-sym/
├── index.html              symulator (scena 3D, HUD, panel)
├── input-test.html         strona testowa wejścia i kalibracji
├── src/
│   ├── config.js           ustawienia RC i gimbala (strona testu wejścia)
│   ├── profiles.js         profile „Mini4” i „4T” (źródło + verified przy każdej wartości)
│   ├── main.js, style.css  strona testu wejścia
│   ├── input/              moduł wejścia
│   │   ├── duml.js           CRC8/CRC16 (tablice z wielomianów), encoder i parser ramek DUML v1
│   │   ├── rcn1-webserial.js RC-N1 przez Web Serial (tryb poll / push, ponowne łączenie)
│   │   ├── calibration.js    normalizacja, strefa martwa, odwracanie osi, kalibracja
│   │   ├── gimbal.js         gimbal: tryb prędkość / kąt
│   │   ├── gamepad.js        Gamepad API
│   │   └── keyboard.js       klawiatura
│   └── sim/                symulator
│       ├── flightModel.js    model lotu v1 (tryb pozycyjny, krok 120 Hz)
│       ├── scene.js          teren, przeszkody, H, płaszczyzna 120 m, model drona
│       ├── cameras.js        3 kamery
│       ├── optics.js         przeliczenie FOV
│       ├── hud.js            HUD
│       ├── app.js            spięcie całości
│       └── sim.css
├── tools/rcn1_probe.py     narzędzie diagnostyczne RC-N1 (Python, pyserial)
└── test/                   testy jednostkowe (vitest)
```

## Założenia ilustracyjne i luki w danych

Wartości ze specyfikacji w `src/profiles.js` mają komentarz „DJI specs, stan 20.11.2026”
i `verified: true`. Zostały podane przez autora projektu i nie były tu niezależnie
weryfikowane. Poniższe elementy są **ilustracyjne** albo **brakuje dla nich danych**:

**Parametry ilustracyjne (`verified: false`, edytowalne w panelu symulatora):**
- `yawRate` – 90 °/s przy pełnym wychyleniu (oba profile),
- `τ` rozpędzania 0,8 s, `τ` hamowania 0,5 s, `τ` obrotu 0,15 s, `τ` pochylenia wizualnego 0,12 s.

**Luki i niepewne dane:**
- **Matrice 4T – tryby C i N:** brak danych o prędkościach poziomych, wznoszeniu i opadaniu
  (`null`, „do uzupełnienia”). Model używa wtedy wartości z trybu S (max) i pokazuje to w HUD.
- **Matrice 4T – zakres gimbala:** przyjęto −90…+70°, ale źródła są sprzeczne (**35° vs 70°**) –
  do sprawdzenia w DJI Pilot 2 (`verified: false`).

**Inne założenia modelu i interfejsu:**
- progi throttle: start z ziemi > 0,5, lądowanie < −0,5 (poniżej 0,3 m),
- FOV z profilu traktowany jako kąt po przekątnej kadru (do potwierdzenia),
- pochylenie wizualne liczone tylko z przyspieszenia (atan(a/g), max 35°); przy stałej prędkości dron leci poziomo,
- brak wiatru i oporu powietrza; przeszkody nie mają kolizji,
- strefa martwa: 1% dla drążków, 3% dla kółka kamery; kierunki osi RC-N1 nie zostały sprawdzone na sprzęcie,
- ramki 06/26 z RC-N1 (tryb push) są pokazywane wyłącznie surowo, bez interpretacji,
- skala modelu M4T (1,6× Mini) jest tylko wizualna,
- profil „Test” gimbala w `src/config.js` (strona testu wejścia) ma wartości umowne bez jednostek.

## Źródła i podziękowania

- [IvanYaky/DJI_RC-N1_SIMULATOR_FLY_DCL](https://github.com/IvanYaky/DJI_RC-N1_SIMULATOR_FLY_DCL)
  (`main.py`) – pakiety zapytań do RC-N1 (06/24 tryb symulatora, 06/01 drążki, bajty nadawcy/odbiorcy/typu),
  offsety drążków w ramce odpowiedzi, zakres wartości 364 / 1024 / 1684, ziarna CRC.
  Repozytorium jest forkiem [Matsemann/mDjiController](https://github.com/Matsemann/mDjiController).
- [o-gs/dji-firmware-tools](https://github.com/o-gs/dji-firmware-tools)
  (`comm_dat2pcap.py`, `comm_mkdupc.py`) – referencja parametrów CRC8/CRC16, ziaren 0x77 / 0x3692
  i układu nagłówka DUML v1.

Z obu projektów wzięto wyłącznie informacje o protokole i parametry (wielomiany, ziarna, układ ramki,
offsety, stałe). Kod CRC, encoder i parser są napisane od nowa: tablice CRC powstają przy starcie
z wielomianów 0x8408 (CRC-16) i 0x8C (CRC-8), a testy sprawdzają je z wersją liczoną bit po bicie
oraz ze standardowymi wartościami kontrolnymi (CRC-16/KERMIT 0x2189, CRC-8/MAXIM 0xA1).

Dziękujemy autorom obu projektów za udostępnienie wyników inżynierii wstecznej.

### Licencje źródeł

Stan sprawdzony 20.11.2026 na podstawie plików `LICENSE` i nagłówków plików:

| Repozytorium | Licencja | Atrybucja |
|---|---|---|
| IvanYaky/DJI_RC-N1_SIMULATOR_FLY_DCL | **Apache License 2.0** (plik `LICENSE`; pole copyright w nim niewypełnione, brak pliku `NOTICE`) | **Tak** – przy redystrybucji trzeba dołączyć kopię licencji, zachować informacje o prawach autorskich i autorstwie oraz oznaczyć zmienione pliki (sekcja 4 licencji). |
| o-gs/dji-firmware-tools | **GNU GPL v3** („version 3 … or any later version” w nagłówkach, © 2017 Mefistotelis, © 2018 Original Gangsters) | **Tak** – trzeba zachować informacje o prawach autorskich; licencja copyleft: rozpowszechniany utwór zależny musi być udostępniony na GPL v3 (lub zgodnej) wraz z kodem źródłowym. |

**Uwaga o pochodzeniu kodu CRC.** Funkcje CRC w `main.py` (nazwy, np. `arr_2A103`, komentarze
z ziarnami) wyglądają na pochodzące z dji-firmware-tools (GPL v3), choć repozytorium `main.py` jest
na Apache 2.0. Ten projekt nie zawiera kodu ani tablic skopiowanych z żadnego z tych repozytoriów:
implementacja CRC jest własna, a tablice są generowane z wielomianów. Ocena prawna nie była tu
robiona; to nie jest porada prawna. Przed użyciem komercyjnym warto skonsultować się z prawnikiem
(prawa autorskie, a zwłaszcza znaki towarowe DJI).

## Licencja projektu

Brak – **wszystkie prawa zastrzeżone** (do decyzji). Repozytorium jest prywatne.
