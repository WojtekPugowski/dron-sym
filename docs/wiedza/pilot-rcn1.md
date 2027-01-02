# Pilot USB (RC-N1) – protokół i kalibracja

**Cel pliku:** wiedza o komunikacji z pilotem RC-N1 przez USB (protokół DUML v1), ramkach, kalibracji i mapowaniu osi – podstawa dla `src/input/` i `tools/rcn1_probe.py`.

**Stan na 02.01.2027.** Informacje z README, `tools/rcn1_probe.py` i testów (stan na 20.11.2026), testu ponownego podłączenia kabla (31.12.2026) oraz testów z 02.01.2027 (Windows 11; kierunki drążków – Mac).

## Połączenie

| Parametr | Wartość | Źródło |
|---|---|---|
| Złącze pilota | dolny port USB-C (nie port dla telefonu) | README |
| Port na macOS | pilot wystawia dwa porty `cu.usbmodem…`; odpowiada ten kończący się na **…D13** (w testach `/dev/cu.usbmodem3QDCJ2R004NWD13`) | README, test na sprzęcie 20.11.2026 |
| Ponowne podłączenie kabla (macOS) | po wyjęciu i włożeniu kabla port nie pojawia się, dopóki kontroler nie zostanie wyłączony i włączony; po restarcie kontrolera port wraca | test na sprzęcie 31.12.2026 (Wojtek) |
| Prędkość | 115200 baud | `src/config.js`, `tools/rcn1_probe.py` |
| Przeglądarka | Chrome / Edge, Web Serial, bezpieczny kontekst (localhost lub HTTPS) | README |

## Wybór portu (01.01.2027)

- **Wniosek, do potwierdzenia na dwóch nowych sztukach:** końcówka „D1” w nazwie `…D13` jest prawdopodobnie częścią numeru seryjnego, a o porcie mówi ostatnia cyfra. Na macOS wybierać port `usbmodem…` kończący się cyfrą **3**, nie **5**. Podstawa: sztuka z testu 20.11.2026 (`…D13` odpowiada); podpowiedź w symulatorze według polecenia Wojtka z 01.01.2027.
- **Windows – potwierdzone na jednej sztuce 02.01.2027 (niżej);** wcześniej tylko ze źródeł wtórnych: port „USB VCOM For Protocol”, nie „For Debug”; gdy portu nie ma na liście, potrzebny jest sterownik producenta. Źródła (odczyt 01.01.2027): <https://github.com/Chris0571/DJI-RC-Nx-Simulator-Gamepad>, <https://steamcommunity.com/app/410340/discussions/1/565912032658026093/>.
- „Zmień port” dotyczy kontrolerów z tym samym protokołem co RC-N1; innych protokołów symulator nie obsługuje.

## Test na sprzęcie – Windows (02.01.2027)

Wojtek, Windows 11 Pro, Chrome, jedna sztuka RC-N1, oprogramowanie kontrolera V04.11.0500.

| Co | Wynik |
|---|---|
| Porty po instalacji DJI Assistant 2 (Consumer Drones Series) | „DEVICE USB VCOM For Protocol” (**właściwy**) i „DEVICE USB VCOM For Debug” |
| Częstotliwość ramek drążków | 19 Hz |
| Błędy CRC | 0 na 12 342 ramki |
| Środek | 1024 |
| Zakres drążków | 364–1684 |
| Kółko kamery – największa wartość | 1676 (domyślne maksimum w kodzie 1660, więc pełne wychylenie = 100%) |

**Nieustalone:** czy instalacja programu wymaga administratora; czy porty pojawiają się bez tego programu.

Wartości zgadzają się z kalibracją domyślną, dlatego w paczce kursowej działa tylko ona (decyzja z 02.01.2027, [decyzje.md](decyzje.md)). Zakres każdej sztuki sprawdza strona `/stanowisko`.

## Ramka DUML v1

| Offset | Rozmiar | Pole |
|---|---|---|
| 0 | 1 | bajt startu 0x55 |
| 1 | 2 | LE16: bity 0..9 = długość całej ramki, bity 10..15 = wersja protokołu (1) |
| 3 | 1 | CRC8 bajtów 0..2 |
| 4 | 1 | nadawca (typ \| indeks << 5) |
| 5 | 1 | odbiorca (typ \| indeks << 5) |
| 6 | 2 | LE16 numer sekwencyjny |
| 8 | 1 | cmd_type (bit 7 = odpowiedź, bity 5–6 = typ potwierdzenia, bity 0–3 = szyfrowanie) |
| 9 | 1 | cmd_set |
| 10 | 1 | cmd_id |
| 11 | n | payload |
| n+11 | 2 | LE16 CRC16 bajtów 0..n+10 |

Źródło: `tools/rcn1_probe.py` (układ potwierdzony z o-gs/dji-firmware-tools – źródło wtórne).

## Sumy kontrolne

| Parametr | CRC8 (nagłówek) | CRC16 (ramka) |
|---|---|---|
| Wielomian (zapis odbity) | 0x31 (0x8C) | 0x1021 (0x8408) |
| Ziarno (wartość początkowa) | 0x77 | 0x3692 |
| XOR na wyjściu | brak | brak |

Implementacja własna: tablice generowane z wielomianów (`src/input/duml.js`, `tools/rcn1_probe.py`). Ziarna i układ ramki: IvanYaky/DJI_RC-N1_SIMULATOR_FLY_DCL `main.py`, o-gs/dji-firmware-tools (źródła wtórne).
Wartości kontrolne użyte w testach (CRC-16/KERMIT 0x2189, CRC-8/MAXIM 0xA1 dla „123456789”) – źródło do uzupełnienia.

## Zapytania wysyłane do pilota

| Pole | Wartość | Źródło |
|---|---|---|
| Nadawca | 0x0A | `main.py` (linie 193, 199) |
| Odbiorca | 0x06 | `main.py` (linie 193, 199) |
| cmd_type | 0x40 | `main.py` (linie 193, 199) |
| Numer sekwencyjny | od 0x34EB, +1 przy każdym pakiecie | wartość startowa: `main.py:96`; oryginał nie zwiększa numeru (błąd w `main.py:96`) |

## Ramki

### 06/24 – tryb symulatora
- Wysyłana raz po połączeniu, payload `01` (`main.py:193`).
- Przykład (seq 0x34EB): `55 0e 04 66 0a 06 eb 34 40 06 24 01 d9 ec` (test `test/duml.test.js`).
- Odpowiedź pilota: ramka 06/24 z payloadem `00` (zrzut 20.11.2026).

### 06/01 – drążki (tryb „poll”)
- Zapytanie z pustym payloadem, w symulatorze co 50 ms. Wektor z `main.py:200`: `55 0d 04 33 0a 06 eb 34 40 06 01 74 24`.
- Odpowiedź: ramka 38 B (payload 25 B), `main.py:228`.
- Kanały – uint16 LE, offsety w payloadzie (= offsety w `main.py` − 11):

| Kanał | Offset | `main.py` | Funkcja (Mode 2) |
|---|---|---|---|
| RX | 2 | 230, `data[13:15]` | roll |
| RY | 5 | 231, `data[16:18]` | pitch |
| LY | 8 | 233, `data[19:21]` | throttle |
| LX | 11 | 234, `data[22:24]` | yaw |
| CAM | 14 | 236, `data[25:27]` | gimbal (kółko kamery) |

Mapowanie wynika z kluczy `st[...]` przekazywanych do gamepada w `main.py` (linie 176–177); nazwy przekazywane do `parseInput()` w oryginale są pozamieniane i nieużywane.

### 06/1e – status
- Pilot wysyła ją sam, ok. 1 Hz; symulator ją odfiltrowuje (`tools/rcn1_probe.py`).
- Przykład ze zrzutu: `55 13 04 03 06 0a 01 00 20 06 1e a2 08 00 00 55 01 6f a5` (test `test/duml.test.js`).
- Znaczenie payloadu: do uzupełnienia.

### 06/26 – push (tryb „push”)
- Ramki wysyłane przez pilota bez zapytania (nadawca 0x0E, payload 8 B), zaobserwowane w zrzucie 20.11.2026.
- W symulatorze pokazywane wyłącznie surowo (hex), bez interpretacji – do weryfikacji.
- Znaczenie payloadu: do uzupełnienia.

## Kalibracja

| Parametr | Wartość | Źródło / status |
|---|---|---|
| Zakres drążków | min 364, środek 1024, max 1684 | `main.py:160` |
| Normalizacja (narzędzie Python) | (wartość − 1024) / 660, przycięte do −1..1 | `tools/rcn1_probe.py` |
| CAM – max | 1660 | wartość domyślna w `src/input/calibration.js`; pochodzenie do uzupełnienia |
| CAM – spoczynek | 1024 (kółko samopowrotne) | `src/input/calibration.js` |
| Strefa martwa drążków | 1% | `ilustracyjne` (README) |
| Strefa martwa CAM | 3% | `ilustracyjne` (README) |
| Kalibracja w UI | 10 s zbierania min/max, środek bez zmian, zapis w `localStorage` | CHANGELOG, README |

W symulatorze normalizacja jest liczona osobno dla połówek osi (środek → min, środek → max).

## Mapowanie osi (Mode 2)

| | Pilot | Klawiatura |
|---|---|---|
| Throttle (pion) | lewy drążek góra/dół | W / S |
| Yaw (obrót) | lewy drążek lewo/prawo | A / D |
| Pitch (przód/tył) | prawy drążek góra/dół | ↑ / ↓ |
| Roll (bok) | prawy drążek lewo/prawo | ← / → |
| Gimbal | kółko kamery | R / F |

Źródło: README. **Kierunki drążków (lewy i prawy: góra, dół, lewo, prawo) potwierdzone na sprzęcie 02.01.2027** – Wojtek, strona `/stanowisko`, Chrome na Macu, jedna sztuka. **Kierunek kółka kamery nadal niepotwierdzony** – strona `/stanowisko` sprawdza tylko oba końce, bez oceny kierunku. Odwracanie osi: opcja „Odwróć” na stronie `/input-test.html`.

## Źródła

- [IvanYaky/DJI_RC-N1_SIMULATOR_FLY_DCL](https://github.com/IvanYaky/DJI_RC-N1_SIMULATOR_FLY_DCL) – `main.py` (źródło wtórne, Apache 2.0)
- [o-gs/dji-firmware-tools](https://github.com/o-gs/dji-firmware-tools) – `comm_dat2pcap.py`, `comm_mkdupc.py` (źródło wtórne, GPL v3)
- Zrzut ramek z pilota, 20.11.2026 (obserwacja własna)
- Pełna lista: [zrodla.md](zrodla.md)
