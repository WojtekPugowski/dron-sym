# Architektura fizyki „4T”

**Cel pliku:** projekt architektury etapu „fizyka 4T” – warstwy kroku symulacji, typy danych, zdarzenia, polecenia instruktora, katalog sytuacji awaryjnych z bramkami dostępności, profile z akcesoriami, wejście, panel instruktora, mapa i teren, parametry i plan wdrożenia. **Dokument – bez implementacji.**

**Stan na 24.11.2026.** Wersja kodu: 1.0.0 (bez zmian). Uwzględnia decyzje właściciela z 21.11.2026, 22.11.2026, 23.11.2026 i 24.11.2026 ([decyzje.md](wiedza/decyzje.md)).

Podstawa: `CLAUDE.md`, [docs/wiedza/](wiedza/) – zwłaszcza [decyzje.md](wiedza/decyzje.md), [tryby-lotu.md](wiedza/tryby-lotu.md), [bsp-4t.md](wiedza/bsp-4t.md), [start-ladowanie.md](wiedza/start-ladowanie.md), [komunikaty.md](wiedza/komunikaty.md), [przepisy.md](wiedza/przepisy.md). Odwołania do instrukcji producenta: „instr. s. N” (DJI Matrice 4 Series User Manual v1.0 2025.01); do strony danych technicznych: „spec.”.

Zasady obowiązujące w całym dokumencie:
- Wartość liczbowa ma źródło (plik docs/wiedza + strona instrukcji) albo jest oznaczona **ILUSTRACYJNE** (w kodzie: `ilustracyjne`). Pełna lista – sekcja 8.
- Zachowanie BSP bez źródła jest oznaczone „do uzupełnienia” albo jest **decyzją projektową** (z datą w decyzje.md); implementacja oznacza je `ilustracyjne` i pokazuje w omówieniu po locie.
- **Dron nie wymusza przepisów** – limity prawne zna pilot; symulator odwzorowuje wyłącznie zachowanie BSP i ustawienia aplikacji. Symulator **zawsze odwzorowuje lot w UE**.
- Zakres: A1, A2, A3, STS-01. **STS-02** (planowanie trasy, obszar operacji, geo-caging) – osobny przyszły moduł, poza tym dokumentem. To, czy lot zamieni się w sytuację A3, zależy od decyzji kursanta – symulator tego nie blokuje.
- Typy zapisano w notacji TypeScript wyłącznie dla czytelności; kod pozostaje w JavaScript (JSDoc).

---

## 1. Krok symulacji 120 Hz – kolejność warstw

Krok stały `DT = 1/120 s` z akumulatorem i limitem nadrabiania (jak w wersji 1.0.0: `PHYS_HZ`, `MAX_FRAME_DT` w `src/sim/flightModel.js`). Każda warstwa jest czystą funkcją `(stan poprzedni, wejścia warstwy, dt) → (stan nowy, zdarzenia)`; losowość tylko z deterministycznego generatora z ziarnem (powtarzalność lotu i omówienia). Funkcje matematyczne w kodzie symulacji (`sin`, `cos`, `atan2`, `exp`, `hypot`) – wyłącznie z `src/sim/core/dmath.js` (decyzja z 23.11.2026): `Math.sin/cos/atan2` różnią się w ostatnim bicie między Chrome a Node, a lot nagrany w przeglądarce musi się odtworzyć bitowo w Node (test, omówienie, panel instruktora). dmath używa tylko `+ − × ÷`, `Math.sqrt`, `Math.abs`, `Math.floor`; reguła sprawdzana w `test/core.test.js`, zgodność „Chrome = Node” – `test/browser-math.test.js` i dziennik wzorcowy z Chrome (`test/chrome-log.test.js`, `test/fixtures/`).

```
 ┌─ polecenia z kolejki (instruktor / scenariusz / samokształcenie) – stosowane na początku kroku
 │
 1  Wejście            InputFrame        drążki, gimbal, zoom (oś), przyciski ekranowe
 2  Ustawienia         Settings          profil (model + akcesoria), tryb F (T/A), limity, progi baterii …
 3  Otoczenie          Environment       wiatr stały + podmuchy, światło, GNSS, sygnał, temperatura, kompas
 4  Czujniki           SensorSet         stan sprawności każdego czujnika + przyczyna + nadpisanie zewnętrzne
 5  Źródło pozycji     PositionSource    GNSS → wizja → ATTI
 6  Maszyna stanów     DroneState        stan drona + zadania automatyczne z priorytetami
 7  Regulator trybu    ControlTarget     A / N / S / T → wartości zadane (prędkość lub pochylenie)
 8  Dynamika           Kinematics        τ, wiatr, efekt przypowierzchniowy
 9  Ziemia i kolizje   ContactState      teren (NMT), przeszkody (NMPT − NMT), przyziemienie, rozbicie
10  Bateria            BatteryState      zużycie, temperatura, progi
11  Komunikaty         ActiveMessages    reguły z komunikaty.md (PL), priorytety, wygaszanie
12  Szyna zdarzeń      SimEvent[]        zebranie zdarzeń kroku, kolejność deterministyczna
13  Dziennik/transport FlightLog         zapis lotu + wysyłka do panelu instruktora (z ograniczeniem częstotliwości)
```

Uwagi do kolejności:
- **Bateria po dynamice** – zużycie liczone z mocy bieżącego kroku; skutki (RTH z niskiej baterii, autolądowanie) widzi maszyna stanów w **następnym** kroku (opóźnienie 1/120 s – deterministyczne).
- **Kolizje po dynamice** – wynik (rozbicie) przełącza maszynę stanów w następnym kroku; w bieżącym kroku pozycja jest korygowana do granicy przeszkody/ziemi.
- **Polecenia instruktora** nie omijają warstw: zmieniają wyłącznie otoczenie, nadpisania czujników, stan baterii, łącza lub akcesoriów (sekcja 3) – zachowanie drona wynika z logiki warstw 4–10.
- Renderowanie (scena, HUD, ekran telemetrii 4T) czyta migawkę stanu po kroku – nie jest warstwą fizyki. Kategoria lotu ćwiczenia **nie** trafia do telemetrii.

### 1.1. Warstwy – zakres i źródła zachowań

| # | Warstwa | Zakres | Źródło zachowań |
|---|---|---|---|
| 1 | Wejście | normalizacja osi z kontrolerów (sekcja 5), oś zoomu, przyciski ekranowe (F/N/S, RTH, pauza; bez nagrywania i migawki – decyzja z 22.11.2026) | [decyzje.md](wiedza/decyzje.md), [pilot-rcn1.md](wiedza/pilot-rcn1.md) |
| 2 | Ustawienia | profil drona, tryb pozycji F, maks. wysokość i odległość, wysokość RTH, rodzaj RTH, „Direct Landing”, akcja unikania przeszkód, akcja po utracie sygnału, progi baterii, „Multiple Flight Modes” | [tryby-lotu.md](wiedza/tryby-lotu.md); instr. s. 25–26, 37, 42–43, 45 |
| 3 | Otoczenie | wiatr stały + podmuchy; natężenie światła; jakość GNSS (0–5); jakość łącza; temperatura; zakłócenia kompasu; widoczność | modele ILUSTRACYJNE; progi światła instr. s. 46, 49 |
| 4 | Czujniki | wizja (przód/tył/boki/dół), podczerwień 3D, GNSS, kompas, IMU, łącze kontrolera; stan sprawności | [bsp-4t.md](wiedza/bsp-4t.md); instr. s. 45–47 |
| 5 | Źródło pozycji | GNSS → wizja → ATTI; zakłócony kompas bez wizji → ATTI (decyzja projektowa) | instr. s. 25, 37, 41, 46; [decyzje.md](wiedza/decyzje.md) |
| 6 | Maszyna stanów | stany drona, zadania automatyczne, limity wysokości/odległości z ustawień i ze słabego GNSS | [tryby-lotu.md](wiedza/tryby-lotu.md), [start-ladowanie.md](wiedza/start-ladowanie.md) |
| 7 | Regulator trybu | N, S, T (= tryb niskiej prędkości, zawsze UE: 2,8 m/s), A (ATTI – bez utrzymania pozycji); w „Mini4” A jako dodatek symulatora całkowicie zastępuje C (prędkości = górny limit N, ILUSTRACYJNE) | instr. s. 25–26; [decyzje.md](wiedza/decyzje.md) |
| 8 | Dynamika | filtr I rzędu (τ), siła wiatru, efekt przypowierzchniowy; masa z profilu (z akcesoriami) | τ – ILUSTRACYJNE; efekt przypowierzchniowy – brak źródła |
| 9 | Ziemia i kolizje | teren i przeszkody z danych obszaru ćwiczeń (sekcja 7), przyziemienie, ochrona przy lądowaniu, twarde lądowanie, rozbicie | [start-ladowanie.md](wiedza/start-ladowanie.md); progi – brak źródła |
| 10 | Bateria | stan naładowania, napięcie, temperatura, czas lotu; „wymiana baterii” | [bsp-4t.md](wiedza/bsp-4t.md); instr. s. 31–32, 39 |
| 11 | Komunikaty | reguły wyzwalania i teksty PL wyłącznie z [komunikaty.md](wiedza/komunikaty.md) | `CLAUDE.md` |
| 12–13 | Zdarzenia, dziennik, transport | szyna zdarzeń, dziennik lotu, panel instruktora | [decyzje.md](wiedza/decyzje.md) |

### 1.2. Maszyna stanów drona (warstwa 6)

Stany podstawowe:

```
WYŁĄCZONY ─(włączenie)→ GOTOWY ─(CSC)→ SILNIKI_ON ─(gaz w górę)→ LOT
LOT ─(przyziemienie)→ NA_ZIEMI ─(gaz w dół / CSC)→ GOTOWY
LOT ─(kolizja / wyłączenie silników w locie / bateria 0%)→ UPADEK → ROZBITY
LOT ─(wyzwolenie FTS – tylko profil z akcesorium)→ OPADANIE_FTS → NA_ZIEMI | ROZBITY   (do uzupełnienia)
NA_ZIEMI ─(twarde lądowanie)→ ROZBITY
```

- CSC – dwa warianty; zatrzymanie silników po wylądowaniu: gaz w dół albo CSC ([start-ladowanie.md](wiedza/start-ladowanie.md), instr. s. 22; opis z rysunków – do weryfikacji na zestawie 4T).
- Zatrzymanie silników w locie CSC – tylko przy błędzie krytycznym sterownika (instr. s. 23); błąd krytyczny jest pozycją katalogu sytuacji (szkic), komunikat wyłącznie ze źródła.
- Start zablokowany: strefa GEO (instr. s. 13–14), niska bateria (instr. s. 27); drążki niewyśrodkowane – sygnalizacja (instr. s. 54).
- Stan OPADANIE_FTS i jego przebieg (wyzwolenie, silniki, prędkość opadania) – do uzupełnienia z dokumentacji producenta spadochronu; do tego czasu ILUSTRACYJNE.

Zadania automatyczne (stos z priorytetami; wyższe wypiera niższe, niższe wraca po zakończeniu wyższego, jeśli warunki nadal obowiązują):

| Priorytet | Zadanie | Wyzwolenie | Pilot może | Źródło |
|---|---|---|---|---|
| 1 (najwyższy) | UPADEK | rozbicie, bateria 0%, wyłączenie silników w locie | nic | instr. s. 23, 39 |
| 2 | LĄDOWANIE_WYMUSZONE | Failsafe RTH przy nieprawidłowym pozycjonowaniu (ATTI + lądowanie, instr. s. 37); półautomatyczne opadanie w strefie GEO (instr. s. 14); utrata sygnału z akcją „lądowanie” (decyzja projektowa, ILUSTRACYJNE – zniżanie w miejscu z ochroną przy lądowaniu) | GEO: wszystkie drążki poza gazem + RTH; pozostałe: do uzupełnienia | instr. s. 14, 37; [decyzje.md](wiedza/decyzje.md) |
| 3 | AUTOLĄDOWANIE | niska bateria po anulowaniu RTH (energii tylko na zejście) | drążki poziomo, gaz zmienia prędkość opadania; nie da się anulować | instr. s. 32, 39 |
| 4 | RTH | przycisk RTH, niska bateria, utrata sygnału (akcja = RTH) | przerwać (RTH/pauza, przy dobrym sygnale), drążek pochylenia – prędkość; pełne pociągnięcie = hamowanie i wyjście | instr. s. 38–40 |
| 5 | ZAWIS_AUTO | pauza lotu (tylko z GNSS lub wizją); utrata sygnału z akcją „zawis” (decyzja projektowa, ILUSTRACYJNE – w miejscu do powrotu sygnału; przy niskiej baterii przejście do akcji niskiej baterii); APAS przy słabnącym świetle | wznowienie po wyśrodkowaniu drążków (APAS) / po 3 s (pauza z APAS) | instr. s. 10, 48–49; [decyzje.md](wiedza/decyzje.md) |
| 6 | LOT_RĘCZNY | brak zadań | pełne sterowanie | – |

Fazy RTH: `HAMOWANIE → (WZNOSZENIE do wys. RTH) → PRZELOT → NAD_PUNKTEM → LĄDOWANIE` (ochrona przy lądowaniu, lądowanie precyzyjne); warianty Optymalny / Zadany / Po trasie przelotu i progi 5 m / 50 m – [tryby-lotu.md](wiedza/tryby-lotu.md), instr. s. 40–44. Planowanie trasy „Optymalny” – w symulatorze uproszczone, ILUSTRACYJNE.

Limity: maks. wysokość i odległość z ustawień (wartości domyślne ILUSTRACYJNE); przy słabym GNSS 60 m / 3 m / 60 m zależnie od światła i podczerwieni 3D; zdjęcie limitu po GNSS ≥ 2 w skali 0–5 (instr. s. 16–17; skala ILUSTRACYJNE).

---

## 2. Typy danych i zdarzenia

### 2.1. Typy warstw

```ts
type Vec3 = { x: number; y: number; z: number };   // m, układ lokalny sceny (y = w górę), sekcja 7
type SensorHealth = 'SPRAWNY' | 'ZDEGRADOWANY' | 'NIEDOSTĘPNY' | 'AWARIA';

// 1. Wejście
interface InputFrame {
  roll: number; pitch: number; yaw: number; throttle: number;  // −1…1, Mode 2 (istniejący getState())
  gimbal: number;                                              // −1…1 (tryb „prędkość”/„kąt”)
  zoom: number;                                                // oś −1…1: ekran, spusty pada, pokrętło RC Plus 2
  buttons: Partial<Record<'modeF'|'modeN'|'modeS'|'rth'|'pause'|'record'|'shutter', boolean>>;
  source: ControllerKind | 'ekran';
}

// 2. Ustawienia
interface Settings {
  profileId: string;                          // profil = model + akcesoria (sekcja 2.3)
  modeSwitch: 'F' | 'N' | 'S';
  fPosition: 'T' | 'A';                       // domyślnie 'A'; T = tryb niskiej prędkości (bez osobnego ustawienia)
  multipleFlightModes: boolean;               // instr. s. 25–26
  maxAltitude: number; maxDistance: number;   // m – domyślne ILUSTRACYJNE, do sprawdzenia w aplikacji
  rthAltitude: number;                        // m – domyślnie 100 (instr. s. 37)
  rthMode: 'Optymalny' | 'Zadany'; directLanding: boolean;
  obstacleAction: 'Avoid' | 'Brake' | 'Wyłączone';
  signalLostAction: 'RTH' | 'Zawis' | 'Lądowanie';  // RTH – instr. s. 40; Zawis/Lądowanie – decyzja projektowa
  batteryLowPct: number; batteryCriticalPct: number; // ustawialne; domyślne ILUSTRACYJNE
}

// 3. Otoczenie
interface Environment {
  windMean: { speed: number; dirDeg: number };          // m/s, skąd wieje
  gust: { amplitude: number; period: number };          // ILUSTRACYJNE
  windAt: Vec3;                                         // wiatr w bieżącym kroku (stały + podmuch)
  lightLux: number;
  gnss: { satellites: number; level: 0|1|2|3|4|5 };     // level z liczby satelitów – ILUSTRACYJNE
  link: { quality: number; lost: boolean };             // 0…1
  temperatureC: number;
  compassInterference: boolean;
  visibilityM: number;                                  // instr. s. 47: nie latać < 100 m
}

// 4. Czujniki
type SensorId = 'wizja.przod'|'wizja.tyl'|'wizja.boki'|'wizja.dol'|'podczerwien3d'|'gnss'|'kompas'|'imu'|'lacze';
interface SensorStatus {
  id: SensorId;
  health: SensorHealth;
  reason: string | null;           // np. 'swiatlo<0,5lx', 'tryb S', 'instruktor:AWARIA'
  override: { health: SensorHealth; reason: string; by: CommandSource; until?: number } | null;
}
type SensorSet = Record<SensorId, SensorStatus>;      // health = override ?? wynik z otoczenia

// 5. Źródło pozycji
interface PositionSource { kind: 'GNSS' | 'WIZJA' | 'ATTI'; since: number; reason: string }

// 6. Maszyna stanów
type DroneMode = 'WYŁĄCZONY'|'GOTOWY'|'SILNIKI_ON'|'LOT'|'NA_ZIEMI'|'UPADEK'|'OPADANIE_FTS'|'ROZBITY';
type AutoTaskKind = 'UPADEK'|'LĄDOWANIE_WYMUSZONE'|'AUTOLĄDOWANIE'|'RTH'|'ZAWIS_AUTO';
interface AutoTask { kind: AutoTaskKind; priority: number; phase?: string; cause: string; since: number }
interface DroneState {
  mode: DroneMode;
  flightMode: 'N' | 'S' | 'T' | 'A';   // efektywny (A także automatycznie)
  tasks: AutoTask[];                   // posortowane wg priorytetu
  home: { pos: Vec3; valid: boolean; recordedAt: number } | null;
  limits: { altitude: number | null; distance: number | null; reason: string };
}

// 7. Regulator
interface ControlTarget {
  kind: 'PREDKOSC' | 'POCHYLENIE';     // N/S/T: prędkość zadana; A: pochylenie (bez utrzymania pozycji)
  velocity?: Vec3; tiltDeg?: { pitch: number; roll: number };
  yawRateDeg: number; holdPosition: boolean;
}

// 8. Dynamika
interface Kinematics { pos: Vec3; vel: Vec3; headingDeg: number; tiltDeg: { pitch: number; roll: number }; airspeed: Vec3; massG: number }

// 9. Ziemia i kolizje
interface ContactState {
  onGround: boolean; heightAgl: number;          // nad NMT
  touchdown?: { vVert: number; vHoriz: number; hard: boolean };
  collision?: { with: 'teren' | 'przeszkoda' | 'obiekt'; speed: number };
}

// 10. Bateria
interface BatteryState {
  socPct: number; voltage: number; temperatureC: number;
  remainingFlightS: number | null;     // instr. s. 59
  rthReserve: boolean; landReserve: boolean; depleted: boolean;
}

// 11. Komunikaty
interface ActiveMessage {
  ruleId: string;                      // id wiersza w komunikaty.md
  textPl: string;                      // wyłącznie z komunikaty.md
  status: 'robocze' | 'zatwierdzone';
  level: 'info' | 'ostrzezenie' | 'krytyczny'; since: number;
}

// 12–13. Zdarzenia i dziennik
interface SimEvent { t: number; seq: number; type: EventType; data: object }
interface FlightLog {
  meta: { simVersion: string; profileId: string; areaId: string; seed: number; startedAt: string;
          exercise: ExerciseSession };
  events: SimEvent[];
  samples: Array<{ t: number; pos: Vec3; vel: Vec3; socPct: number; mode: string }>; // co N kroków
  commands: Command[];
}
```

### 2.2. Lista zdarzeń (`EventType`)

| Grupa | Zdarzenia |
|---|---|
| Sesja | `sesja.start`, `sesja.koniec`, `sesja.pauza`, `sesja.wznowienie`, `sesja.reset`, `strefy.sprawdzone` |
| Polecenia | `polecenie.przyjete`, `polecenie.odrzucone` (z przyczyną, w tym bramka dostępności), `polecenie.wykonane` |
| Ustawienia | `ustawienia.zmiana` (klucz, stara, nowa) |
| Silniki | `silniki.start`, `silniki.stop`, `silniki.stop_w_locie`, `start.zablokowany` (przyczyna) |
| Lot | `lot.start`, `lot.przyziemienie`, `lot.twarde_ladowanie`, `lot.rozbicie`, `lot.kolizja` |
| Tryby | `tryb.zmiana` (z/do, ręczna/automatyczna), `tryb.atti_wejscie`, `tryb.atti_wyjscie` |
| Pozycja | `pozycja.zrodlo` (GNSS/WIZJA/ATTI), `punkt_startu.zapisany`, `punkt_startu.uniewazniony` |
| Czujniki | `czujnik.stan` (id, z, do, przyczyna), `czujnik.nadpisanie`, `czujnik.nadpisanie_koniec` |
| Otoczenie | `otoczenie.zmiana` (parametr, wartość) |
| Łącze | `lacze.utrata`, `lacze.przywrocenie`, `lacze.slabe` |
| Limity | `limit.wysokosc`, `limit.odleglosc` |
| Zadania | `zadanie.start` (rodzaj, przyczyna), `zadanie.faza`, `zadanie.koniec`, `zadanie.przerwane` |
| Przeszkody | `przeszkoda.ostrzezenie`, `przeszkoda.hamowanie`, `przeszkoda.omijanie` |
| Lądowanie | `ladowanie.ochrona_podloze_ok`, `ladowanie.ochrona_zawis`, `ladowanie.precyzyjne`, `ladowanie.precyzyjne_rezygnacja` |
| Bateria | `bateria.niska`, `bateria.krytyczna`, `bateria.rezerwa_rth`, `bateria.rezerwa_ladowania`, `bateria.wyczerpana`, `bateria.wymiana` |
| Akcesoria | `akcesorium.wyzwolenie` (np. FTS), `akcesorium.usterka` – przebieg do uzupełnienia |
| Komunikaty | `komunikat.pokaz`, `komunikat.ukryj`, `komunikat.potwierdzony` |
| Sytuacje awaryjne | `awaria.zaplanowana` (ukryta przed pilotem), `awaria.start` (id katalogu), `awaria.krok`, `awaria.koniec`, `reakcja.pilota` (RTH, pauza, lądowanie, zmiana trybu) |

Kolejność deterministyczna: `(t, seq)`, `seq` rośnie w obrębie sesji. `awaria.zaplanowana` trafia do dziennika i panelu instruktora, nie do interfejsu pilota.

### 2.3. Profil, ćwiczenie, kontroler

```ts
type Equipment = 'FTS' | string;                       // wyposażenie z akcesoriów; lista otwarta
interface Accessory {
  id: string;                         // np. 'zestaw-c5'
  namePl: string;
  massDeltaG: number;                 // zestaw C5: +185 g (źródło wtórne)
  uasClass?: string;                  // zmienia klasę, np. 'C5' (źródło wtórne)
  equipment: Equipment[];             // np. ['FTS']
  emergencies: string[];              // id własnych sytuacji z katalogu (szkic, ILUSTRACYJNE)
  params: Record<string, number | null>;  // wyzwalanie, min. wysokość, prędkość opadania… – do uzupełnienia
  source: string; verified: boolean;
}
interface DroneProfile {
  id: string;                         // np. 'm4t', 'm4t+c5'
  label: string;                      // UI bez nazw producenta: „4T”, „4T + zestaw C5”
  model: 'm4t' | 'mini4pro';
  accessories: Accessory[];
  // wynik złożenia modelu i akcesoriów:
  massG: number; uasClass: string; equipment: Equipment[];
  modes: Array<'F'|'N'|'S'> | Array<'A'|'N'|'S'>;  // 4T: F/N/S; Mini4: A (dodatek symulatora, zastępuje C)/N/S
  allowedCategories: FlightCategory[];  // „4T + zestaw C5”: ['szczegolna'] – do potwierdzenia w przepisy.md; „Mini4”: ['otwarta'] (decyzja z 22.11.2026)
}

type FlightCategory = 'otwarta' | 'szczegolna';
interface ExerciseSession {
  flightCategory: FlightCategory;     // tylko grupa; wybór przy rozpoczęciu ćwiczenia; niewidoczna w telemetrii
  profileId: string;                  // profil musi mieć flightCategory w allowedCategories
  areaId: string;                     // obszar ćwiczeń (sekcja 7)
  zonesChecked: boolean;              // krok „sprawdzenie stref przed lotem” (sekcja 7.1)
  zoneWarningsInFlight: boolean;      // ostrzeżenie o wlocie w strefę w locie – opcja instruktora / ustawień, domyślnie false (sekcja 7.1)
  selfStudy: boolean;                 // „Samokształcenie” włączone przed startem
  seed: number;
  maxConcurrentEmergencies: number;   // interfejs: domyślnie 1; silnik: dowolnie
}

type ControllerKind = 'rcn1' | 'pad' | 'rcplus2' | 'keyboard';
// Mapowanie (P4 etap 1, 24.11.2026 – src/input/mapping.js, kreator: src/input/mappingWizard.js).
// Identyfikator urządzenia z Gamepad API (`gamepad.id`) – wyłącznie w kluczu localStorage
// („dron-sym.mapping.v1:” + id), nie w obiekcie mapowania, interfejsie ani eksporcie (decyzja z 24.11.2026).
type MappingElement =
  | { kind: 'button'; index: number }                          // wartość 0…1 (przycisk, spust cyfrowy lub analogowy)
  | { kind: 'axis'; index: number; rest: number; full: number }; // oś od spoczynku do pełnego wychylenia → 0…1
type AxisBinding =
  | { type: 'axis'; index: number; invert: boolean; min: number; center: number; max: number; deadzone?: number }
  | { type: 'pair'; plus: MappingElement; minus: MappingElement; deadzone?: number };  // wartość = plus − minus
interface ControllerMapping {        // wynik kreatora mapowania (pad; ewentualnie RC Plus 2)
  schema: 1;                         // inny numer → mapowanie odrzucone, kreator od nowa
  kind: ControllerKind;
  deadzone: number;                  // 0…0,5; domyślnie 0,05 – ILUSTRACYJNE
  axes: Partial<Record<'roll'|'pitch'|'yaw'|'throttle'|'gimbal'|'zoom', AxisBinding>>; // roll/pitch/yaw/throttle wymagane
  buttons: Partial<Record<'switch1'|'switch2'|'switch3'|'fPosition'|'camera', MappingElement>>; // akcje jak klawisze 1/2/3, T, C (P4 etap 2)
  createdAt: string | null;          // podaje wywołujący (moduł nie czyta zegara)
}
```

Dostępność sytuacji awaryjnej (sekcja 4.2) liczy się z `ExerciseSession.flightCategory` i `DroneProfile.equipment`; dostępność profilu – z `DroneProfile.allowedCategories`.

---

## 3. Format poleceń

Jeden format dla panelu instruktora, scenariuszy i przebiegu sytuacji awaryjnych z katalogu.

```ts
type CommandSource = 'instruktor' | 'scenariusz' | 'samoksztalcenie' | 'system';
interface Command {
  v: 1;
  id: string;                    // unikalny w sesji
  source: CommandSource;
  emergencyId?: string;          // gdy polecenie jest krokiem sytuacji z katalogu
  at?: number;                   // czas symulacji [s] – bezwzględny
  after?: number;                // [s] od początku przebiegu sytuacji
  when?: Condition;              // opcjonalny warunek wykonania
  cmd: CommandName;
  args: object;
}
interface Condition { field: string; op: '<'|'<='|'>'|'>='|'=='|'in'; value: number | string | string[] }
```

Polecenia – wyłącznie wpływ na świat, nie bezpośrednio na zachowanie drona:

| Polecenie | Argumenty | Warstwa |
|---|---|---|
| `otoczenie.wiatr` | `{ speed, dirDeg }` | 3 |
| `otoczenie.podmuchy` | `{ amplitude, period }` | 3 |
| `otoczenie.swiatlo` | `{ lux }` | 3 |
| `otoczenie.gnss` | `{ satellites }` (poziom 0–5 wyliczany) | 3 |
| `otoczenie.lacze` | `{ quality }` / `{ lost: true }` | 3 |
| `otoczenie.temperatura` | `{ celsius }` | 3 |
| `otoczenie.kompas` | `{ interference: boolean }` | 3 |
| `otoczenie.widocznosc` | `{ meters }` | 3 |
| `czujnik.nadpisz` | `{ sensor: SensorId, health, reason, durationS? }` | 4 |
| `czujnik.zwolnij` | `{ sensor }` | 4 |
| `bateria.ustaw` | `{ socPct?, temperatureC? }` | 10 |
| `bateria.usterka` | `{ kind }` – rodzaje: do uzupełnienia | 10 |
| `sterownik.blad_krytyczny` | `{}` – sytuacja katalogu „szkic” | 6 |
| `akcesorium.usterka` | `{ accessory, kind }` – tylko gdy profil ma akcesorium; do uzupełnienia | 6 |
| `sesja.pauza` / `sesja.wznow` / `sesja.koniec` | `{}` | – |
| `komunikat.instruktora` | `{ text }` – tekst instruktora, nie komunikat drona | 11 |

Walidacja: nieznana nazwa, złe argumenty, niespełnione warunki wstępne albo **bramka dostępności** (sekcja 4.2) → `polecenie.odrzucone` z przyczyną. Polecenia trafiają do kolejki i są stosowane na początku kroku.

---

## 4. Sytuacje awaryjne

### 4.1. Wspólny katalog

Plik danych (np. `src/sim/emergencies/catalog.json`) – jedno źródło dla samokształcenia i panelu instruktora.

```ts
interface Emergency {
  id: string;                         // stały między wersjami (np. 'AW-ATTI-01')
  namePl: string;
  description: string;
  categories: Array<'A1'|'A2'|'A3'|'STS-01'>;  // przypisuje właściciel (dydaktycznie), później weryfikacja z przepisy.md; bramka używa tylko grupy; puste = sytuacja niedostępna (świadomy stan do etapu 7 – P14)
  difficulty: number | null;          // decyzja właściciela w etapie 7 (P14) – do tego czasu null
  assessment: string[] | null;        // kryteria oceny – etap 7 (P14), do tego czasu null
  weight: number;                     // waga losowania (≥ 0; 0 = tylko instruktor)
  requiredEquipment: Equipment[];     // bramka (b), np. ['FTS']
  preconditions: Condition[];         // np. stan LOT, wysokość > 10 m, źródło pozycji = GNSS
  steps: Command[];                   // przebieg – polecenia z 'after'
  expectedReaction: string[];         // oczekiwana reakcja pilota (ze źródłem)
  source: string;                     // plik docs/wiedza + strona instrukcji
  status: 'szkic' | 'zweryfikowana';
}
```

Przykłady (szkice; kategorie, trudność i kryteria – do uzupełnienia przez właściciela; reakcja wyłącznie ze źródeł):

| id | Nazwa PL | Wyposażenie | Przebieg (skrót) | Oczekiwana reakcja | Źródło | Status |
|---|---|---|---|---|---|---|
| `AW-ATTI-01` | Utrata GNSS i wizji – ATTI | – | `otoczenie.gnss` (mało satelitów) + `czujnik.nadpisz wizja.dol NIEDOSTĘPNY` | korygować dryf drążkami, jak najszybciej wylądować | tryby-lotu.md; instr. s. 25 | szkic |
| `AW-LACZE-01` | Utrata sygnału kontrolera | – | `otoczenie.lacze {lost: true}`, po N s `{lost: false}` | obserwować akcję po utracie sygnału; przy RTH dron pozostaje w RTH po odzyskaniu sygnału; w razie potrzeby przerwać przyciskiem RTH/pauzy | tryby-lotu.md; instr. s. 39–40 | szkic |
| `AW-BAT-01` | Niska bateria w dużej odległości | – | `bateria.ustaw {socPct}` | potwierdzić RTH albo lądować; nie podnosić ciągle gazu przy autolądowaniu | bsp-4t.md; instr. s. 32, 39 | szkic |
| `AW-GNSS-01` | Utrata GNSS – automatyczne przejście w ATTI (decyzja z 23.11.2026; samokształcenie i instruktor; kategoria: otwarta i szczególna – do potwierdzenia przez Wojtka) | – | `otoczenie.gnss` (mało satelitów) przy niedostępnej wizji → źródło pozycji ATTI → `tryb.zmiana` z `sposob: 'automatyczna'` (pozycja przełącznika i pozycja F pilota bez zmian); fizyka – P8, katalog i wyzwalanie – P14 | korygować dryf drążkami, jak najszybciej wylądować | tryby-lotu.md; instr. s. 25 | szkic |
| `AW-KOMPAS-01` | Zakłócenia kompasu bez wizji | – | `otoczenie.kompas {interference: true}` + słabe światło | jak ATTI | instr. s. 17, 25 | szkic |
| `AW-SILNIKI-01` | Błąd krytyczny – wyłączenie silników w locie | – | `sterownik.blad_krytyczny` | do uzupełnienia (instrukcja opisuje tylko CSC przy błędzie krytycznym i skutek – upadek) | start-ladowanie.md; instr. s. 23, 27 | szkic |
| `AW-FTS-01` | Wyzwolenie spadochronu (tylko kategoria szczególna – profil z zestawem C5) | FTS | do uzupełnienia (dokumentacja producenta spadochronu) | do uzupełnienia | bsp-4t.md (zestaw C5 – źródło wtórne) | szkic, ILUSTRACYJNE |

### 4.2. Bramki dostępności i wyzwalanie

Dwie **twarde bramki** – obowiązują przy losowaniu i u instruktora:

| Bramka | Warunek dostępności | Źródło danych |
|---|---|---|
| (a) Kategoria lotu – **tylko grupa** | grupa `ExerciseSession.flightCategory` występuje w `Emergency.categories` (otwarta = dowolna z A1/A2/A3, szczególna = STS-01); puste `categories` → niedostępna z przyczyną „brak przypisanej kategorii” (decyzja z 22.11.2026; **świadomy stan do etapu 7 (P14)**, gdy właściciel przypisze kategorie razem z trudnością i kryteriami – nie błąd) | wybór przy rozpoczęciu ćwiczenia; niewidoczna w telemetrii |
| (b) Wyposażenie | każdy element `Emergency.requiredEquipment` jest w `DroneProfile.equipment` | profil = model + akcesoria |

Ta sama bramka (a) obowiązuje przy wyborze profilu: „4T + zestaw C5” – tylko kategoria szczególna (do potwierdzenia w przepisy.md); „Mini4” – tylko kategoria otwarta (decyzja z 22.11.2026); niedostępny profil wyszarzony z przyczyną.

Niedostępna sytuacja: w panelu instruktora **wyszarzona z przyczyną** (np. „wymaga FTS”, „tylko kategoria szczególna”, „brak przypisanej kategorii”) i nie da się jej włączyć; w losowaniu pomijana. Warunki wstępne (`preconditions`) są osobne od bramek – niespełnione → sytuacja chwilowo niedostępna (np. dron na ziemi).

| Źródło wyzwolenia | Kiedy | Wybór |
|---|---|---|
| „Samokształcenie” | przycisk **przed startem** włącza tryb; sytuacja pojawia się w locie w wylosowanym, **ukrytym** momencie | losowanie ważone (`weight`) wśród dostępnych pozycji; generator z ziarnem (ziarno w dzienniku → lot powtarzalny); moment – z okna czasu, ILUSTRACYJNE |
| Instruktor | dowolny moment lotu | dowolna dostępna pozycja z katalogu albo pojedyncze polecenia |

Kilka sytuacji naraz: silnik obsługuje dowolną liczbę; interfejs domyślnie dopuszcza 1 (`maxConcurrentEmergencies`).

### 4.3. Omówienie po locie

Na podstawie `FlightLog`: oś czasu (zdarzenia, polecenia, komunikaty, moment zaplanowanej sytuacji), ślad lotu (wysokość, prędkość, bateria), dla każdej sytuacji – czas od `awaria.start` do pierwszej `reakcja.pilota` i porównanie z `expectedReaction`. Kryteria oceny – decyzja właściciela w etapie 7 (P14); do tego czasu omówienie pokazuje fakty bez oceny. Na końcu – lista zachowań `ilustracyjne`, które wystąpiły w locie.

---

## 5. Wejście i kontrolery

| Kontroler | Połączenie | Funkcje | Uwagi |
|---|---|---|---|
| RC-N1 | Web Serial (DUML) | **tylko** drążki (Mode 2) i gimbal (kółko CAM) | istniejący `src/input/` bez zmian protokołu ([pilot-rcn1.md](wiedza/pilot-rcn1.md)); RC-N1 nie steruje zoomem; przełącznik trybu i przycisk RTH / pauza – nieobsługiwane (odłożone do pkt 9 planu działania; ramka 06/01 poza 5 kanałami nieopisana) |
| Pad zgodny z Nintendo Switch 2 (USB-C) | Gamepad API | drążki, gimbal, **zoom ze spustów analogowych**, opcjonalnie przyciski | wyłącznie przez **kreator mapowania** (`ControllerMapping`): użytkownik porusza każdą osią/przyciskiem, kreator zapisuje indeks, kierunek i zakres (localStorage, try/catch). Brak osi wpisanych na stałe |
| DJI RC Plus 2 | do sprawdzenia: HID / port szeregowy / tylko pliki | docelowo drążki, gimbal, pokrętło zoomu | brak danych w docs/wiedza; **24.11.2026: macOS nie widzi kontrolera** (`system_profiler SPUSBHostDataType`, `ls /dev/cu.*` – wynik taki sam bez kontrolera i z kontrolerem) – w P4 bez kodu (wariant b); jeśli HID – przez kreator; jeśli tylko pliki – bez sterowania na żywo |
| Klawiatura | – | jak w 1.0.0 | awaryjnie |
| Ekran | – | zoom, F/N/S, RTH, pauza, ustawienia, potwierdzenia (bez nagrywania, migawki i ustawień ekspozycji – decyzja z 22.11.2026) | funkcjonalnie wg kontrolera 4T (instr. s. 10–11), własny wygląd, bez nazw i grafiki producenta |

**Zoom to oś wejścia** (`InputFrame.zoom`), niezależna od urządzenia: ekran, spusty pada, pokrętło RC Plus 2 (do sprawdzenia na sprzęcie). Zakresy kamer – [bsp-4t.md](wiedza/bsp-4t.md) (FOV 82° / 35° / 15°, zoom cyfrowy 16×, hybrydowy 112×, termowizja 28×). Przebieg zoomu (decyzje z 24.11.2026, P4 etap 3): tryb „prędkość”, zoom ciągły 1–112× w kamerze „Gimbal (z drona)” z przełączaniem obiektywów według ekw. ogniskowych (`src/sim/zoom.js`, `src/sim/optics.js`; parametry – §8.5); „Mini4” – stałe 1× (do uzupełnienia); termowizja – poza P4. Wejście zoomu: pad (z kreatora), klawisze Z / X i przyciski ekranowe „+” / „−” przy każdym źródle; wygrywa wartość większa co do modułu (`src/input/combine.js`).

---

## 6. Panel instruktora

- Osobne okno lub karta przeglądarki (`instructor.html`), ta sama domena co symulator.
- Transport za interfejsem – symulator i panel nie znają implementacji:

```ts
interface Transport {
  send(msg: TransportMsg): void;
  onMessage(handler: (msg: TransportMsg) => void): () => void;
  close(): void;
}
type TransportMsg =
  | { kind: 'polecenie'; command: Command }                 // panel → symulator
  | { kind: 'stan'; t: number; snapshot: object }           // symulator → panel (ograniczona częstotliwość)
  | { kind: 'zdarzenie'; event: SimEvent }                  // symulator → panel
  | { kind: 'katalog'; emergencies: Array<Emergency & { available: boolean; reason?: string }> }
  | { kind: 'hello'; role: 'symulator' | 'panel'; sessionId: string };
```

- Implementacja 1: `BroadcastChannelTransport` (kanał nazwany identyfikatorem sesji). Miejsce na `WebSocketTransport` – poza zakresem planu.
- Częstotliwość migawek stanu do panelu – ILUSTRACYJNE; zdarzenia – natychmiast.
- Panel pokazuje: kategorię lotu i profil ćwiczenia, stan drona, czujniki, baterię, komunikaty, katalog sytuacji z filtrami (niedostępne wyszarzone z przyczyną), pojedyncze polecenia, dziennik; po locie – omówienie.

---

## 7. Mapa i teren

- Scena **georeferencyjna**: punkt odniesienia obszaru zapisany **wyłącznie** w WGS84 (EPSG:4326) w formacie Google – stopnie dziesiętne „szer., dł.” (decyzja z 22.11.2026). PUWG 1992 (EPSG:2180) – **tylko obliczany wewnętrznie** do pracy z danymi GUGiK (zapytania WCS, rastry), nie jako zapis źródłowy. W symulacji **układ lokalny w metrach** (x – wschód, z – południe lub północ wg konwencji sceny, y – w górę). Przeliczenie WGS84 → EPSG:2180 – z definicji układu ze źródła (nie z pamięci; [zrodla.md](wiedza/zrodla.md)).
- Źródło terenu: **Geoportal GUGiK** – ortofotomapa (tekstura) i NMT (wysokości terenu); przeszkody z **NMPT − NMT**. NMPT (EVRF2007, 2018–2021) **wystarcza na start**; ręczne poprawki przeszkód (`origin: 'reczny'`) tylko w wybranych obszarach ćwiczeń (decyzja z 22.11.2026).
- Obszar ćwiczeń: **Kraków i okolice** (decyzja z 21.11.2026); na start **jeden obszar** (22.11.2026):
  - **Obszar 1 – Przybysławice** (okolice Krakowa): punkt odniesienia = środek obszaru **50.155191755, 19.907535648** (WGS84; DMS: 50°9'18.69"N, 19°54'27.128"E); kwadrat **2,5 × 2,5 km** (6,25 km² – jeden fragment WCS). Rola punktu i wielkość – założenie, **do potwierdzenia przez właściciela**.
- Fragmenty pobierane **raz** i serwowane statycznie z aplikacji – wg stron Geoportalu (21.11.2026) dane są bezpłatne i „możliwe do dowolnego wykorzystania”. Narzędzie WCS w Geoportalu: maks. 7 km² naraz – większy obszar z kilku fragmentów.
- Aplikacja **zawsze wyświetla** napis „Źródło danych: GUGiK, geoportal.gov.pl – ortofotomapa RRRR, NMT RRRR, NMPT RRRR, pobrano DD.MM.RRRR” – rok wykonania **każdej użytej warstwy** (`RasterLayer.acquiredYears`) i data pobrania (`RasterLayer.downloadedAt`); decyzja z 22.11.2026, [zrodla.md](wiedza/zrodla.md).
- **Kategoria otwarta – odległość od terenu** (wymaganie, bez implementacji): telemetria i ocena lotu muszą umieć liczyć **odległość do najbliższego punktu terenu z NMT** (odległość geometryczna), a nie tylko wysokość AGL pod dronem – istotne na zboczach. Przypadki testowe z przykładów w [przepisy.md](wiedza/przepisy.md): lot pod górę (wznoszenie razem z terenem), lot ze szczytu nad doliną (wysokość H względem startu ujemna, odległość liczona od dna doliny lub zbocza), przeszkoda sztuczna > 105 m (wyjątek +15 m w promieniu 50 m). Wysokość H na ekranie telemetrii „4T” pozostaje względem punktu startu (instr. s. 103–104). Podstawa: limit 120 m od najbliższego punktu powierzchni Ziemi ([przepisy.md](wiedza/przepisy.md), do potwierdzenia w EUR-Lex). Symulator nie wymusza limitu.
- Scena 1×1 km z przeszkodami (1.0.0) zostaje jako **obszar testowy bez georeferencji**.

```ts
interface GeoAnchor {                          // punkt odniesienia = środek obszaru (obszar 1 – założenie do potwierdzenia)
  wgs84: { lat: number; lon: number };         // °, zapis źródłowy: stopnie dziesiętne „szer., dł.”
  epsg2180?: { x: number; y: number };         // m, PUWG 1992 – tylko obliczany z wgs84, nie zapisywany w danych źródłowych
  heightAmsl: number | null;                    // m – z NMT w punkcie zaczepienia
}
interface RasterLayer {                         // ortofotomapa / NMT / NMPT
  kind: 'ortofoto' | 'nmt' | 'nmpt';
  file: string;                                 // ścieżka w zasobach statycznych
  resolutionM: number;                          // rozmiar piksela – z metadanych źródła
  bounds: { minX: number; minZ: number; maxX: number; maxZ: number };  // m, układ lokalny
  source: string;
  acquiredYears: string | null;                 // rok (lub zakres lat) wykonania tej warstwy dla obszaru – osobno dla ortofotomapy, NMT i NMPT; w napisie „… – ortofotomapa RRRR, NMT RRRR, NMPT RRRR, …”
  downloadedAt: string;                         // data pobrania (DD.MM.RRRR) – w napisie „…, pobrano DD.MM.RRRR”
  license: string | null;                       // nazwa licencji – teraz nie ustalana (decyzja z 22.11.2026)
}
interface Obstacle {                            // z NMPT − NMT (lub ręcznie)
  id: string; kind: 'budynek' | 'drzewa' | 'linia' | 'inne';
  footprint: Array<{ x: number; z: number }>;   // m, układ lokalny
  heightM: number;                               // nad terenem
  origin: 'nmpt-nmt' | 'reczny';
}
interface ExerciseArea {
  id: string; namePl: string;                   // obszar 1: 'przybyslawice', „Przybysławice”
  anchor: GeoAnchor;
  sizeM: { x: number; z: number };              // obszar 1: 2500 × 2500 (założenie do potwierdzenia)
  layers: RasterLayer[];
  obstacles: Obstacle[];
  takeoffPoints: Array<{ id: string; pos: { x: number; z: number }; namePl: string }>;
  notes: string;                                 // np. ograniczenia, przeznaczenie dydaktyczne
  status: 'szkic' | 'zweryfikowany';
}
```

Układ wysokościowy danych (PL-EVRF2007-NH albo PL-KRON86-NH) zapisywany w `RasterLayer.source`; NMT i NMPT z tego samego układu.

### 7.1. Strefy szkoleniowe

PAŻP nie publikuje stref do pobrania (ED-269) – **żadnego automatycznego pobierania** z dronemap.pansa.pl. Strefy w symulatorze to dane szkoleniowe wpisywane ręcznie przez właściciela; treść – do uzupełnienia. Typy stref i odniesienie wysokości (nad terenem – AGL / nad poziomem morza – AMSL) – **jak na mapie PAŻP**, zapisywane przy każdej strefie (decyzja z 22.11.2026).

```ts
interface TrainingZone {
  id: string;
  namePl: string;
  zoneType: string;                    // typ strefy jak na mapie PAŻP (wpis ręczny właściciela)
  boundary: Array<{ lat: number; lon: number }>;   // granice (WGS84, stopnie dziesiętne „szer., dł.”); przeliczane do układu lokalnego
  lowerM: number | null; upperM: number | null;    // wysokości; odniesienie w polu niżej
  altitudeRef: 'AGL' | 'AMSL' | null;  // jak na mapie PAŻP, przy każdej strefie
  conditions: string;                  // warunki (np. zgoda, godziny) – tekst
  mapDescription: string | null;       // opis z mapy PAŻP dosłownie, np. „DRA-RH geozone”
  procedure: string[];                 // kroki z mapy, np. sprawdzić aktywność → check-in → zgłosić koniec lotu
  rules: ZoneRule[];                   // warunki zależne od kategorii i progu wysokości AGL
  notes: string[];                     // uwagi z mapy (np. plan misji ≥ 24 h przed lotem)
  validAsOf: string;                   // „stan na” DD.MM.RRRR
  disclaimer: 'dane szkoleniowe, nie do planowania lotów';  // stałe oznaczenie, pokazywane zawsze
  areaId: string;                      // obszar ćwiczeń
}
interface ZoneRule {                   // jeden wiersz warunków strefy – zapis jak na mapie, bez interpretacji
  category: FlightCategory;            // 'otwarta' | 'szczegolna'
  operation: Array<'VLOS' | 'BVLOS'>;
  mtomMaxKg: number | null;            // np. 25 (z mapy)
  altitude: { thresholdM: number; ref: 'AGL'; side: 'do' | 'powyzej' };  // np. 100 m AGL
  requirements: {
    missionPlan: 'nie' | 'zatwierdzony';   // plan misji (DRONY.GOV.PL)
    checkIn: boolean;                      // check-in przed lotem (DroneTower)
    waitForCheckInAcceptance: boolean;     // czekanie na akceptację check-in
    reportEndOfFlight: boolean;            // zgłoszenie zakończenia lotu
    other: string[];                       // np. „kompetencje pilota z kategorii szczególnej (np. STS)”
  };
}
```

Strefy bez granic są dopuszczalne tylko w dokumentacji ([strefy-szkoleniowe.md](wiedza/strefy-szkoleniowe.md), adnotacja „granice do uzupełnienia”); do pliku danych stref (P16) wchodzą **dopiero po przerysowaniu granic** przez właściciela (`boundary` wymagane). Ograniczenia odczytane dla punktu (górna część okna mapy) nie są przypisywane do stref. Decyzje z 22.11.2026.

Warunki strefy zależą od kategorii lotu i progu wysokości AGL (`ZoneRule`; decyzja z 22.11.2026) – pierwszy przypadek: KK RPA52 w obszarze 1 ([strefy-szkoleniowe.md](wiedza/strefy-szkoleniowe.md)). Pytania kursanta przed lotem (krok niżej) mogą korzystać z `rules`, `procedure` i `notes` – np. „czy przy planowanej wysokości trzeba czekać na akceptację check-in?”. Symulator tylko pokazuje i pyta – nie wymusza warunków. **Bez implementacji.**

Krok **„sprawdzenie stref przed lotem”**: w przebiegu ćwiczenia przed startem kursant ogląda strefy szkoleniowe obszaru (mapa + lista z oznaczeniem „dane szkoleniowe, nie do planowania lotów”) i potwierdza sprawdzenie (`ExerciseSession.zonesChecked`, zdarzenie `strefy.sprawdzone`). Symulator **nie blokuje** lotu w strefie i nie wymusza ograniczeń (dron nie wymusza przepisów). Domyślnie strefy są widoczne **tylko na mapie przed lotem** – kursant musi znać swoją lokalizację i strefy PRZED startem. Ostrzeżenie o wlocie w strefę w locie – **opcja** włączana przez instruktora albo w ustawieniach (`ExerciseSession.zoneWarningsInFlight`), **domyślnie wyłączona**; treść ostrzeżenia – komunikat własny symulatora z [komunikaty.md](wiedza/komunikaty.md) (tłumaczenie robocze, do zatwierdzenia). Decyzje z 22.11.2026.

Dane stref obszaru 1 (odczyt właściciela z 22.11.2026, w jednym punkcie – bez granic; opis KK RPA52 z warunkami): [strefy-szkoleniowe.md](wiedza/strefy-szkoleniowe.md). Wysokość terenu wyliczona z mapy (ok. 306 m n.p.m.) – punkt kontrolny dla NMT.

Warstwa 9 pyta teren o wysokość (`heightAt(x, z)` z NMT) i przeszkody; warstwa 4 (wizja, podczerwień 3D) korzysta z tych samych danych do wykrywania przeszkód.

---

## 8. Parametry

Kolumna „Źródło”: plik docs/wiedza + strona instrukcji / „spec.” albo **ILUSTRACYJNE**. „do uzupełnienia” – brak wartości; implementacja wymaga decyzji albo źródła.

### 8.1. Osiągi, tryby, profil

| Nazwa | Wartość | Jednostka | Źródło |
|---|---|---|---|
| Krok fizyki | 120 | Hz | `src/sim/flightModel.js` (decyzja projektowa) |
| Maks. prędkość pozioma przód / tył / bok | 21 / 18 / 19 | m/s | bsp-4t.md (spec.) – bez przypisania do trybu |
| Maks. prędkość wznoszenia / opadania | 10 / 8 | m/s | bsp-4t.md (spec.) |
| Wznoszenie / opadanie z akcesoriami | 6 / 6 | m/s | bsp-4t.md (spec.) |
| Prędkości w trybie N | do uzupełnienia – brak w instrukcji i na stronie spec. (wyszukiwanie 23.11.2026); w kodzie wartość S z flagą w HUD | m/s | bsp-4t.md |
| Tryb T (= tryb niskiej prędkości; symulator zawsze w UE) – maks. pozioma | 2,8 | m/s | tryby-lotu.md; instr. s. 25 |
| „Mini4” – ATTI: limity prędkości | = górny limit N (5 / 5 / 12) | m/s | ILUSTRACYJNE (bsp-mini4.md; dane C nieużywane) |
| Tryb T – pion | bez limitu (wg N); N bez danych → w kodzie wartość S z flagą | – | tryby-lotu.md; instr. s. 25 |
| Tryb A „4T” – limity prędkości | do uzupełnienia; w kodzie wartość S z flagą (ILUSTRACYJNE) | m/s | – |
| Maks. pochylenie | 35 | ° | bsp-4t.md (spec.) |
| Pochylenie w trybie A – maks. | do uzupełnienia (35° = założenie) | ° | – |
| Prędkość obrotu (yaw) przy pełnym wychyleniu | 90 | °/s | ILUSTRACYJNE (bsp-4t.md) |
| `tauAccel` / `tauBrake` / `tauYaw` / `tauTilt` | 0,8 / 0,5 / 0,15 / 0,12 | s | ILUSTRACYJNE (bsp-4t.md) |
| Droga hamowania rośnie z wysokością | jakościowo | – | bsp-4t.md; instr. s. 18 – współczynnik ILUSTRACYJNE |
| Masa startowa „4T” | 1219 (1229 śmigła cichsze) | g | bsp-4t.md (spec.) |
| MTOM „4T” | 1420 / 1430 | g | bsp-4t.md (spec.; instr. s. 101) |
| Klasa UAS „4T” | C2 | – | bsp-4t.md; instr. s. 101 |
| Zestaw C5 – masa dodatkowa | +185 | g | bsp-4t.md – źródło wtórne |
| Zestaw C5 – klasa UAS | C5 | – | bsp-4t.md – źródło wtórne; przepisy.md – do sprawdzenia |
| Zestaw C5 – wyzwalanie, min. wysokość, prędkość opadania, MTOM | do uzupełnienia | m, m/s, g | dokumentacja producenta spadochronu |
| Zestaw C5 – dostępność | tylko kategoria szczególna | – | decyzje.md; do potwierdzenia w przepisy.md |

### 8.2. Otoczenie i czujniki

| Nazwa | Wartość | Jednostka | Źródło |
|---|---|---|---|
| Maks. prędkość wiatru (start i lądowanie) | 12 | m/s | bsp-4t.md (spec., przypis) |
| Wiatr stały – zakres w symulatorze | ILUSTRACYJNE | m/s | – |
| Podmuchy – amplituda, okres | ILUSTRACYJNE | m/s, s | – |
| Siła wiatru na drona (opór) | ILUSTRACYJNE | – | brak danych aerodynamicznych |
| Wizja – nie działa poniżej / powyżej | 0,5 / 40 000 | lx | bsp-4t.md; instr. s. 46 |
| APAS – ostrożność poniżej / powyżej | 300 / 10 000 | lx | tryby-lotu.md; instr. s. 49 |
| Wizja dolna – pozycjonowanie bez GNSS, najlepiej | 0,5 … 30 | m nad ziemią | bsp-4t.md; instr. s. 46 |
| Światło pomocnicze – auto do wysokości | 5 | m | bsp-4t.md; instr. s. 45 |
| Zasięg wizji przód / tył (dwuokularowy) | 0,4 … 22,5 | m | bsp-4t.md (spec.) |
| Zasięg wizji boki | 0,5 … 32 | m | bsp-4t.md (spec.) |
| Zasięg wizji dół | 0,3 … 18,8 | m | bsp-4t.md (spec.) |
| Unikanie przeszkód – maks. prędkość poziomo / w dół | 21 / 10 | m/s | bsp-4t.md (spec.) |
| FOV wizji przód/tył; boki; dół | 90°×135°; 90°×90°; 160°×160° | ° | bsp-4t.md (spec.) |
| Odległość ostrzegania / hamowania przed przeszkodą | do uzupełnienia (ustawialne) | m | tryby-lotu.md; instr. s. 60 |
| Widoczność minimalna | 100 | m | bsp-4t.md; instr. s. 47 |
| Dokładność zawisu: wizja / GNSS / RTK | ±0,1 / ±0,5 / ±0,1 | m | bsp-4t.md (spec.) |
| GNSS – skala jakości 0–5 z liczby satelitów | ILUSTRACYJNE (przeliczenie) | – | decyzje.md |
| GNSS – próg „silny” (zdjęcie limitu wysokości) | ≥ 2 | poziom | tryby-lotu.md; instr. s. 17 |
| Progi stanów czujników z otoczenia | ILUSTRACYJNE (poza progami światła wyżej) | – | – |
| Zasięg łącza (CE) | 12 | km | bsp-4t.md (spec.) – model jakości łącza ILUSTRACYJNE |
| Czas od utraty łącza do reakcji drona | ILUSTRACYJNE | s | tryby-lotu.md – brak w instrukcji |
| Temperatura pracy | −10 … 40 | °C | bsp-4t.md (spec.; instr. s. 3) |

### 8.3. Limity, RTH, lądowanie

| Nazwa | Wartość | Jednostka | Źródło |
|---|---|---|---|
| Maks. wysokość / odległość (domyślne, ustawialne) | ILUSTRACYJNE, do sprawdzenia w aplikacji | m | decyzje.md; instr. s. 16 |
| Limit wysokości, słaby GNSS, dobre światło | 60 | m od startu | tryby-lotu.md; instr. s. 17 |
| Limit wysokości, słaby GNSS, słabe światło, podczerwień 3D działa | 3 | m nad ziemią | tryby-lotu.md; instr. s. 17 |
| Limit wysokości, słaby GNSS, słabe światło, podczerwień 3D nie działa | 60 | m od startu | tryby-lotu.md; instr. s. 17 |
| Bez GNSS – nie latać wyżej niż (zalecenie) | 30 | m nad ziemią | tryby-lotu.md; instr. s. 37 |
| Ostrzeżenie HUD – wysokość (bez wymuszania) | 120 | m nad startem (1.0.0) | komunikaty.md; podstawa – przepisy.md: 2019/947 art. 4 ust. 1 lit. e, UAS.OPEN.010 pkt 2–3 (do potwierdzenia w EUR-Lex); przepis mierzy odległość od najbliższego punktu powierzchni Ziemi – rozbieżność, sekcja 10 |
| Wysokość RTH domyślna | 100 | m | tryby-lotu.md; instr. s. 37 |
| Zakres wysokości RTH | do uzupełnienia | m | tryby-lotu.md |
| Progi odległości RTH | 5 / 50 | m | tryby-lotu.md; instr. s. 40–41, 43 |
| Cofanie po trasie przelotu (utrata sygnału, złe warunki) | 50 | m | tryby-lotu.md; instr. s. 40 |
| Prędkość przelotu RTH | ILUSTRACYJNE | m/s | – |
| „Low Battery RTH” niewyświetlany bliżej niż | 5 | m (poziomo) | komunikaty.md; instr. s. 102 |
| Lądowanie precyzyjne – pionowe wznoszenie po starcie | ≥ 7 | m | start-ladowanie.md; instr. s. 44 |
| Ochrona przy lądowaniu (ręcznie) – gaz w dół | ≥ 5 | s | start-ladowanie.md; instr. s. 49 |
| Ochrona przy lądowaniu (RTH, nie działa) – komunikat na wysokości | 0,5 | m | start-ladowanie.md; instr. s. 44 |
| … potwierdzenie gazem w dół | 1 | s | start-ladowanie.md; instr. s. 44 |
| Wysokość zawisu ochrony przy lądowaniu | ILUSTRACYJNE | m | start-ladowanie.md – brak w instrukcji |
| Pauza lotu z APAS – zawis | 3 | s | tryby-lotu.md; instr. s. 48 |
| Odliczanie w strefie GEO | 100 | s | tryby-lotu.md; instr. s. 13–14 |
| Próg wysokości przyziemienia | 0,3 | m | ILUSTRACYJNE (`LAND_ALT` w 1.0.0) |
| Próg gazu: start / lądowanie | 0,5 / −0,5 | – | ILUSTRACYJNE (1.0.0) |
| Czas przytrzymania gazu do zatrzymania silników | ILUSTRACYJNE | s | start-ladowanie.md – brak w instrukcji |
| Twarde lądowanie / rozbicie – prędkość przyziemienia | ILUSTRACYJNE | m/s | start-ladowanie.md – brak w instrukcji |
| Efekt przypowierzchniowy – zasięg, siła | ILUSTRACYJNE | m, – | start-ladowanie.md – brak w instrukcji |
| Kolizja z przeszkodą – próg rozbicia | ILUSTRACYJNE | m/s | – |
| Samokształcenie – okno losowania momentu sytuacji | ILUSTRACYJNE | s | decyzje.md |
| Pobieranie WCS (Geoportal) – maks. obszar naraz | 7 | km² | zrodla.md (strony Geoportalu, 21.11.2026) |
| Obszar 1 Przybysławice – punkt odniesienia (środek) | 50.155191755, 19.907535648 | ° (WGS84, szer., dł.) | decyzje.md (22.11.2026); rola punktu – do potwierdzenia |
| Obszar 1 Przybysławice – wielkość | 2,5 × 2,5 (6,25 km²) | km | decyzje.md (22.11.2026) – założenie do potwierdzenia |
| Ostrzeżenie o wlocie w strefę w locie – domyślnie | wyłączone | – | decyzje.md (22.11.2026) |
| NMT – siatka podstawowa | 1 × 1 | m | zrodla.md |
| NMPT – siatka (miasta / pozostałe) | 0,5 / 1 | m | zrodla.md |

### 8.4. Bateria

| Nazwa | Wartość | Jednostka | Źródło |
|---|---|---|---|
| Pojemność / energia | 6741 / 99,5 | mAh / Wh | bsp-4t.md (spec.) |
| Napięcie nominalne / maks. | 14,76 / 17,0 | V | bsp-4t.md (spec.) |
| Ogniwa | Li-ion 4S | – | bsp-4t.md (spec.) |
| Maks. czas lotu / zawisu (bez wiatru) | 49 / 42 | min | bsp-4t.md (spec.) – do kalibracji modelu zużycia |
| Model zużycia (moc od prędkości, wiatru, wznoszenia, masy) | ILUSTRACYJNE (kalibrowany do 49/42 min) | W | – |
| Krzywa napięcie(SOC) | ILUSTRACYJNE | V | – |
| Próg niski / krytyczny (domyślny, ustawialny) | ILUSTRACYJNE, do sprawdzenia w aplikacji | % | decyzje.md; bsp-4t.md – brak w źródłach |
| Rezerwa na powrót / na zejście | wyliczana z modelu zużycia | % | tryby-lotu.md; instr. s. 39 (zasada) |
| Bateria nie działa poniżej | −10 | °C | bsp-4t.md; instr. s. 31 |
| Spadek pojemności w niskiej temperaturze | ILUSTRACYJNE (jakościowo: instr. s. 31–32) | %/°C | bsp-4t.md |
| Nagrzewanie baterii w locie / zawisie | ILUSTRACYJNE (jakościowo: instr. s. 31) | °C/s | bsp-4t.md |

### 8.5. Wejście i kamera gimbala (P4)

| Nazwa | Wartość | Jednostka | Źródło |
|---|---|---|---|
| „4T” – obiektywy: FOV szeroki / średni tele / tele | 82 / 35 / 15 | ° | bsp-4t.md (spec., stan na 21.11.2026); FOV jako przekątna – założenie (bsp-4t.md) |
| „4T” – ekw. ogniskowe obiektywów | 24 / 70 / 168 | mm | bsp-4t.md (spec., stan na 21.11.2026) |
| „4T” – zoom cyfrowy (tele) / hybrydowy | 16 / 112 | × | bsp-4t.md (spec., stan na 21.11.2026) |
| „4T” – zakres zoomu w symulatorze | 1 … 112 (ciągły) | × | 112 = 7 × 16 – wyliczenie; zoom ciągły – ILUSTRACYJNE (decyzja z 24.11.2026; bsp-4t.md „Do sprawdzenia”, poz. 15) |
| „4T” – progi zmiany obiektywu | ok. 2,92 (70/24) / 7 (168/24) | × | wyliczenie z ekw. ogniskowych – ILUSTRACYJNE, do sprawdzenia na sprzęcie (poz. 15) |
| FOV w obrębie obiektywu | tan(FOV/2) = tan(FOV_obiektywu/2) / k | – | ILUSTRACYJNE (`src/sim/optics.js`) |
| Prędkość zoomu przy pełnym wychyleniu osi | ×2 na sekundę (1 podwojenie/s) | – | ILUSTRACYJNE (decyzja z 24.11.2026, pyt. 7) |
| „Mini4” – zoom | wyłączony (stałe 1×) | – | do uzupełnienia (bsp-mini4.md; decyzja z 24.11.2026, pyt. 8) |
| Termowizja „4T” (DFOV 45°, zoom cyfrowy 28×) | poza P4 | – | bsp-4t.md (spec.); otwarta kwestia bez kroku (decyzje.md 24.11.2026) |
| Strefa martwa pada (domyślna, ustawialna 0–50%) | 5 | % | ILUSTRACYJNE (wartość z 1.0.0, bez źródła) |
| Próg wykrycia ruchu w kreatorze mapowania | 0,5 | – | ILUSTRACYJNE (`src/input/mappingWizard.js`) |
| Próg wciśnięcia elementu przypisanego do akcji | 0,5 | – | ILUSTRACYJNE (`src/input/mapping.js`) |

---

### 8.6. Teren i kolizje (P5, `src/sim/terrain.js`; od etapu 4A w `SIM_PATHS`)

| Parametr | Wartość | Jednostka | Źródło |
|---|---|---|---|
| Blok piramidy `nearestTerrainDistance` | 16 × 16 komórek | komórki | ILUSTRACYJNE (decyzja 3b z 25.11.2026) |
| Budżet czasu zapytania o odległość od terenu | brak – tylko pomiar i wypisanie | – | decyzja z 25.11.2026 (zniesiony; pomiar 2B: mediana ≤ 0,06 ms, maks. 0,18 ms przy AGL 120 m na danych obszaru 1, Node 24) |
| Częstość liczenia odległości od terenu | 10 | razy na sekundę | ILUSTRACYJNE |
| Siatka obliczeń (NMT) / siatka obrazu terenu | 1 / 2 (NMT) | m | obliczenia – decyzje z 24.11.2026; obraz 2 m – ILUSTRACYJNE (decyzje z 25.11.2026 i 26.11.2026; dawne 5 m zastąpione) |
| Próg słupa NMPT − NMT / komórka słupa / jasność ścian | 2 m / 2 m / 0,6 | – | ILUSTRACYJNE (decyzja z 26.11.2026, wariant b) |
| Wyrównanie pod lądowiskiem: płasko / przejście | 4,83 / 6 | m | ILUSTRACYJNE (promień lądowiska 2 m z kodu sceny + przekątna komórki; decyzja 2a z 26.11.2026) |
| Odstęp kamery od terenu i przeszkód | 0,5 (przeszkody w promieniu 1 m) | m | ILUSTRACYJNE (decyzja 4 z 26.11.2026) |
| Mgła / zasięg kamery / cienie wokół drona (obszar z danych) | 800–2500 / 4000 / ±250 | m | ILUSTRACYJNE (decyzja z 25.11.2026) |
| Promień kuli drona (`profile.collision.promienKuliM`) | „Mini4” 0,2387; „4T” / „4T + zestaw C5” 0,3843 | m | ½ przekątnej obrysu po rozłożeniu – strony producenta, odczyt 27.11.2026 (bsp-mini4.md, bsp-4t.md); decyzja z 27.11.2026 |
| Próg uderzenia w teren (`profile.collision.progTerenuMs`) – składowa wzdłuż normalnej | największe opadanie profilu + 1: „Mini4” 6, „4T” 9 | m/s | ILUSTRACYJNE do P9 (decyzja z 27.11.2026); powyżej – rozbicie, do progu – przyziemienie |
| Obiekt w rastrze (kolizje) | NMPT − NMT > 2 → prostopadłościan 1 × 1 m od NMT do NMPT | m | ILUSTRACYJNE (decyzja z 27.11.2026); zderzenie = rozbicie przy każdej prędkości |
| Tolerancja wypychania kuli z terenu | 1e-9 | m | numeryczna, ILUSTRACYJNE (`PUSH_EPS`) |
| Ortofotomapa obszaru 1 w aplikacji | 4000 × 4000 px (0,625 m), JPEG jakość 90 | px, – | ILUSTRACYJNE (decyzja 7 z 24.11.2026) |
| Płaszczyzna za kwadratem – kolor ziemi | 0x8a7f6a | – | ILUSTRACYJNE (decyzja z 25.11.2026) |
| Położenie komunikatów obszaru / napisu źródła | 112 od góry, do 560 szer. / 8 od dołu | px | ILUSTRACYJNE (decyzja z 26.11.2026) |
| Autopilot scenariuszy testowych (`src/scenarios/`, poza `SIM_PATHS`): wzmocnienia położenia / kursu; wysokość przelotu | 0,5 / 2; 40 | 1/s; m | ILUSTRACYJNE (28.11.2026) |

## 9. Plan implementacji (kolejność zależności)

- **P1** – Szkielet potoku: typy danych, szyna zdarzeń, dziennik, generator z ziarnem i kolejka poleceń, bez zmiany obecnego zachowania lotu. **Zrobione 22.11.2026** (`src/sim/core/`, testy `test/core.test.js`); `app.js` jeszcze nie korzysta z pętli (podłączenie – P3). Ustalenia implementacji (zaakceptowane 22.11.2026 – [decyzje.md](wiedza/decyzje.md)):
  - `SimEvent.t` = numer kroku (tick), nie sekundy; czas [s] = tick / 120.
  - `FlightLog` ma dodatkowe strumienie potrzebne do odtwarzania: `inputs` (ramki wejścia – tylko zmiany), `settings` (tryb, parametry, akcesoria), `end` (krok i skrót końcowy); `meta`: `format`, `appVersion`, `modelRevision` (od formatu 2, 23.11.2026), `seed`, `hz`, `sampleEvery`, `exercise` (`profileId`, `flightCategory`, `areaId`), `init`, `savedAt` (metadana zapisu, podaje wywołujący); `samples` co 120 kroków (ILUSTRACYJNE) z polem `hash`, `socPct: null` do P10.
  - Wejście sterowania nie jest zdarzeniem szyny (strumień `inputs`); zmiana trybu – `tryb.zmiana`, pozostałe ustawienia – `ustawienia.zmiana`.
  - Polecenia bez zarejestrowanej obsługi → `polecenie.odrzucone` („nieobsługiwane w tej wersji”); `after` i `when` – odrzucane do P14.
  - Generator: xorshift32 (13, 17, 5), ziarno 1…4294967295 (0 odrzucane); skrót stanu: FNV-1a 32 po kanonicznej serializacji (liczby jako Float64).
  - Wejścia gimbala i zoomu są w strumieniu `inputs` – odtwarzanie może odtworzyć widok kamery.
- **P2** – Makieta interfejsu: układ ekranu telemetrii 4T, przycisków ekranowych, wyboru ćwiczenia (kategoria, profil, obszar, samokształcenie) i panelu instruktora – bez logiki, do akceptacji właściciela. **Zrobione 22.11.2026 – makieta zaakceptowana przez Wojtka (commit `cbe5064`):** osobna strona `makieta-p2.html` + `src/makieta/`, testy `test/makieta.test.js`; plan: [plan-p2.md](plan-p2.md). Decyzje z 22.11.2026 ([decyzje.md](wiedza/decyzje.md), sekcja „22.11.2026 – P2”): jeden ekran telemetrii „4T” dla obu kategorii oraz **nakładka szkoleniowa** zależna od kategorii (otwarta: odległość do najbliższego punktu terenu względem 120 m; szczególna: obszar operacji i bufor), włączana przez instruktora, domyślnie wyłączona; macierz profil × kategoria (C5, C6 tylko w szczególnej). Logika nakładki – propozycja bez zmiany numeracji: wyświetlanie w P12, odległość od terenu (NMT) w P5, przełącznik w panelu instruktora w P13.
- **P3** – **Zaakceptowane 23.11.2026 (test ręczny Wojtka, kroki 1–15)**; test ręczny: [test-reczny.md](test-reczny.md). Commity P3: `11844b9` (etap 1), `be28eac` (etap 2), `5960ec9` (etap 3), `a660c2a` (etap 4), `9ddfc17` (start sesji w N), `efb294e` (T/A w locie), `ad58a44` (skróty przeglądarki, jednokrotna zmiana trybu), `c5ebfad` (T/A tylko przy F), `48a7922` (dokumentacja T/A), `0602bc3` (deterministyczna matematyka, dziennik format 2), zamknięcie – commit „P3: zamknięcie – dziennik wzorcowy z Chrome, dokumentacja”. Stan zaakceptowany P2 = `cbe5064`; commit zamykający P2 (decyzje zamykające, znacznik „Odtwórz” → P14) = `d17b401`. Profile = model + akcesoria („4T”, „4T + zestaw C5”) oraz ustawienia i tryby F/N/S (T/A, domyślnie A) zamiast C/N/S; w „Mini4” A zamiast C. **Na początku P3** (po akceptacji makiety P2) – podłączenie pętli `SimLoop` z P1 do `app.js`, razem ze zmianą trybów C/N/S → F/N/S (decyzja z 22.11.2026). Gimbal w `app.js` całkowany dziś z czasem klatki – przy podłączeniu przenieść na krok symulacji, żeby widok kamery dał się odtworzyć z `inputs`.
  - Plan P3 zaakceptowany 23.11.2026 (odpowiedzi na pytania – [decyzje.md](wiedza/decyzje.md), sekcja „23.11.2026 – P3”); wykonanie w 4 etapach. **Etap 1 (rdzeń i profile) – zrobiony 23.11.2026:** `src/profiles.js` (pozycje przełącznika `modes`: „4T” F / N / S, „Mini4” A / N / S; tryby regulatora T / A / N / S; łańcuch zastępczy T → N → S; `allowedCategories`, profil `m4t-c5`, `profileAvailability`, brak profilu C6; dane C „Mini4” usunięte z kodu), `SimLoop` (`setSwitch` – także w locie, `setFPosition` – (zmiana 23.11.2026: na ziemi i w locie, tylko przy przełączniku w F), `setGimbalMode`, walidacja trybu wg `profile.modes` i profilu wg kategorii, nowe pola `meta.init`, `tryb.zmiana` tylko przy zmianie trybu regulatora z polem `sposob`). Etapy 2–4: pętla w `app.js` i zapis lotu, interfejs, test z pliku dziennika i dokumentacja.
  - W P3 tryb A ma tylko nazwę i limity (bez dryfu – P8). **Pozycja F (T/A) – zmiana na ziemi i w locie, wyłącznie przy przełączniku w F; w N/S niedostępna (decyzja 23.11.2026).** Zastępuje odpowiedź nr 2 „tylko na ziemi” (zmiana po teście ręcznym; commity po `9ddfc17`: „P3: zmiana pozycji F także w locie (decyzja 23.11)”, „P3: T/A tylko w pozycji F, skróty przeglądarki, jednokrotna zmiana trybu (test ręczny)”). Zapamiętana pozycja (domyślnie A) obowiązuje po przełączeniu na F.
  - **Etap 2 (zrobiony):** `src/sim/session.js` – `FlightSession` (pętla `SimLoop` + gimbal na krok symulacji po `stepTick`, limit 30 kroków na klatkę, cykl sesji, ostatnie 5 dzienników w pamięci karty – ILUSTRACYJNE); `app.js`: ziarno `crypto.getRandomValues` albo `?seed=N`, `savedAt` z `app.js`, dostęp z konsoli `__sim.logs`, `__sim.logJson(i)`.
  - **Etap 3 (zrobiony):** wybór kategorii lotu i filtr profili w `app.js` (zmiana tylko na ziemi, reset i nowa sesja), tryby F / N / S („Mini4”: A / N / S), pozycja F (przyciski i klawisz T), polskie podpowiedzi, nazwy trybów w HUD, komunikat „[do uzupełnienia]” przy odrzuconej zmianie pozycji F w locie (usunięty 23.11.2026 – zmiana pozycji F w F przyjmowana także w locie; w N/S niedostępna).
  - **Etap 4 (zrobiony):** `test/replay-file.test.js` (kontrola determinizmu z pliku dziennika, zmienna `DZIENNIK`), aktualizacja dokumentacji i test-reczny.md.
  - **Po teście ręcznym (23.11.2026):** krok 14 nie przeszedł – przyczyna: `Math.sin/cos/atan2` w Chrome ≠ Node (ostatni bit). Poprawka: deterministyczna matematyka `src/sim/core/dmath.js` w modelu lotu, dziennik **format 2** z rewizją modelu (`meta.modelRevision`), import formatu 1 odrzucany, inna rewizja przy odtwarzaniu – ostrzeżenie ([decyzje.md](wiedza/decyzje.md), 23.11.2026). Krok 14 powtórzony z nowym dziennikiem – zaliczony (rewizja `0602bc3`, 114/114 próbek, skrót końcowy `277a2472`); dziennik wzorcowy z Chrome: `test/fixtures/dziennik-chrome.json` (`test/chrome-log.test.js`). Rewizja modelu = ostatni commit zmieniający pliki symulacji (`tools/model-revision.mjs`), a nie HEAD; przy innej rewizji test wzorcowy jest pomijany z ostrzeżeniem (wariant a).
  - Nie wchodzi w P3: pobieranie dziennika (P13), odtwarzanie w interfejsie (P14), dryf w ATTI (P8), zwalnianie przy ziemi (P9), prędkości „4T” w trybie N (do uzupełnienia).
- **P4 (zrobione, zaakceptowane 24.11.2026)** – Kontrolery: wspólna warstwa wejścia z osią zoomu, kreator mapowania pada, RC-N1 tylko drążki i gimbal, rozpoznanie sposobu podłączenia RC Plus 2.
  - Plan P4 zaakceptowany 24.11.2026 (odpowiedzi na pytania 1–18 i poprawki – [decyzje.md](wiedza/decyzje.md), sekcja „24.11.2026 – P4”); wykonanie w 4 etapach: (1) wspólna warstwa wejścia i mapowanie, (2) kreator w interfejsie i przyciski pada jako akcje (przez polecenia jak klawisze), (3) zoom (`src/sim/zoom.js`, krok symulacji, nowa rewizja modelu i nowy dziennik wzorcowy z Chrome; HUD „Powiększenie 2,0×”), (4) rozpoznanie RC Plus 2 (wariant po kolejnym teście Wojtka) i dokumentacja. Dziennik zostaje w formacie 2.
  - **Etap 1 (zrobiony 24.11.2026):** `src/input/mapping.js` (`ControllerMapping` – §2.3; oś analogowa albo para elementów, strefa martwa, localStorage ze schematem 1, osobno dla urządzenia), `src/input/mappingWizard.js` (logika kreatora bez DOM: kroki „+” i „−” każdej osi, wykrycie elementu względem spoczynku – próg 0,5 ILUSTRACYJNE, kolizje, pomijanie kroków opcjonalnych, anulowanie, strefa martwa ustawialna), `src/input/combine.js` (urządzenie + ekran; zoom – większa co do modułu), `src/input/gamepad.js` (odczyt wyłącznie przez mapowanie; stałe mapowanie z 1.0.0 usunięte), `src/input/rcn1-webserial.js` (`zoom: 0`). Pliki symulacji bez zmian – rewizja modelu bez zmian (`0602bc3`). **Stan przejściowy do etapu 2:** pad bez mapowania nie steruje, a kreatora w interfejsie jeszcze nie ma. Brak pada u Wojtka – kreator sprawdzony tylko testami na danych udających pad.
  - **Etap 2 (zrobiony 24.11.2026):** kreator w interfejsie w obu miejscach (okno w panelu wejścia symulatora i na stronie testu wejścia; `src/input/padUi.js` – statusy, podpowiedzi z mapowania i sterowanie oknem bez DOM, `src/input/wizardPanel.js` – DOM), przyciski pada jako akcje przełącznika, pozycji F i kamery – **te same akcje co klawisze** (`createSimActions` w `src/sim/keys.js`, wykrywanie zbocza w `src/input/actions.js`), więc te same polecenia pętli i odtwarzanie z dziennika; `InputFrame.buttons` i format dziennika (2) bez zmian. Pliki symulacji bez zmian – rewizja modelu `0602bc3`. Zoom do etapu 3 nie jest przekazywany do sesji. Kreator nie sprawdzony na sprzęcie (brak pada) – kroki testu ręcznego z padem odłożone do pkt 9 planu działania (testy na sprzęcie). Stan przejściowy z etapu 1 (pad nie steruje bez mapowania) obowiązuje dalej, ale kreator jest już dostępny.
  - **Stan P4 (24.11.2026): zrobione i zaakceptowane** (etapy 1–4). Test ręczny Wojtka: P4-1…P4-6, Z-1…Z-5 i Z-6 OK; nowy dziennik wzorcowy z Chrome (rewizja `fd3e0c7`, ziarno 3959639262, 94/94 próbek, skrót końcowy `13eba456`, gimbal 70°, powiększenie 20,2755×) w `test/fixtures/dziennik-chrome.json`; stary wzorzec z P3 zachowany jako `dziennik-p3-bez-zoomu.json` (zgodność wsteczna). Kroki z padem – odłożone do pkt 9 planu działania.
  - **Etap 3 (zrobiony 24.11.2026):** (A) pad wstrzymany także w stanie „gotowe do zapisu” kreatora – do zapisu albo anulowania (`blocksPad`); (B) powiększenie: `src/sim/zoom.js` (`ZoomController` – start 1×, tryb „prędkość” ×2 na sekundę, całkowanie w krokach symulacji, tylko dmath, przycięcie do zakresu profilu; w `SIM_PATHS` i pod regułą dmath i zakazu zegara), `src/sim/optics.js` (`zoomOptics` – obiektyw i FOV, renderowanie), dane kamer w `src/profiles.js` (§8.5), zoom w `src/sim/session.js` po gimbalu (`session.zoom`, `zoomFromLog`; reset, nowa sesja, zmiana profilu lub kategorii → 1×), wejście: pad, klawisze Z / X, przyciski ekranowe „+” / „−” (przy każdym źródle), FOV tylko kamery „Gimbal (z drona)”, HUD „Powiększenie 2,0×” z nazwą obiektywu. Zoom poza stanem symulacji i skrótem – wyniki modelu bez zmian (wzorzec z Chrome rewizji `0602bc3` odtwarza się bez rozbieżności); dziennik w formacie 2. **Nowa rewizja modelu** – `test/chrome-log.test.js` pominięty z ostrzeżeniem do nagrania nowego wzorca przez Wojtka (krok Z-6, zamknięcie P4).
  - **Etap 4 (zrobiony 24.11.2026, tylko dokumentacja i test komunikatu):** RC Plus 2 – wariant (b), **bez kodu i bez panelu rozpoznania**: macOS nie widzi kontrolera (wynik rozpoznania identyczny bez kontrolera i z kontrolerem; panel ma sens dopiero, gdy system zobaczy urządzenie). RC-N1: przełącznik trybu i przycisk RTH / pauzy nieobsługiwane (zgodnie z zakresem „tylko drążki i gimbal”; nie regresja) – odłożone razem z padem i RC Plus 2 do pkt 9 planu działania; pozycja przełącznika w ramce 06/01 – do sprawdzenia zrzutem ramek, przełącznik poszedłby przez te same polecenia co klawisze 1 / 2 / 3, RTH i pauza – logika w P11. Pad: dodatkowe akcje przycisków – po podłączeniu pada. Ostrzeżenie testu wzorcowego odsyła do kroku Z-6 (zastępuje krok 14). Pliki symulacji bez zmian – rewizja modelu `fd3e0c7`, format dziennika 2.
- **P5** – Mapa i teren: obszar 1 Przybysławice (2,5 × 2,5 km) z punktem odniesienia w WGS84 (EPSG:2180 obliczany wewnętrznie), NMT, ortofotomapa i przeszkody z NMPT − NMT, serwowane statycznie, napis „Źródło danych: GUGiK, geoportal.gov.pl – ortofotomapa RRRR, NMT RRRR, NMPT RRRR, pobrano DD.MM.RRRR”; **Wymaganie (decyzja z 22.11.2026):** etykiety mapy na ekranie stref mają stały rozmiar, niezależny od powiększenia mapy; scena 1×1 km jako obszar testowy.
  - **P5 – kolizje z terenem i obiektami (decyzje z 25.11.2026, [decyzje.md](wiedza/decyzje.md), sekcja „P5: kolizje z terenem i obiektami”; [plan-p5.md](plan-p5.md)):** dron nie przenika przez obiekty; obraz: teren z NMT (siatka 2 m – ILUSTRACYJNE) i **przeszkody jako słupy 2 m z pionowymi ścianami** (wariant b z 26.11.2026, próg 2 m – ILUSTRACYJNY), kolizje na rastrze 1 m (zderzenie z obiektem = rozbicie, teren: przyziemienie poniżej progu prędkości, powyżej – rozbicie; kula drona); **etap 4: moduł terenu w `SIM_PATHS`, nowa rewizja modelu, format dziennika 3 (suma kontrolna danych obszaru, rodzaj kontrolera, usunięcie record/shutter z `BUTTONS`), nowy wzorzec Z-6**. Mapa 2D ze stałymi etykietami i wybór punktu startu na mapie – **w P16**; wyjątek 105 m / +15 m zamrożony. Etap 2 (moduł terenu `src/sim/terrain.js`, test na danych) zamknięty 25.11.2026; etap 3A (scena obszaru 1) – 25.11.2026, poprawka po teście ręcznym P5-3 – 26.11.2026 (teren z NMT + słupy, kamera obserwatora, wyrównanie pod lądowiskiem, odstęp kamery od powierzchni).
  - **Etap 3 zamknięty 27.11.2026** (P5-4…P5-6 OK, Wojtek). **Etap 4A (27.11.2026, commit „P5 etap 4A: model kolizji…”):** model kolizji – kula drona (`profile.collision`), teren z wyrównaniem pod lądowiskiem (funkcja wspólna z obrazem), płaszczyzna poza kwadratem, obiekty z NMPT − NMT, przeszkody obszaru testowego z pliku wspólnego ze sceną, podkroki, rozbicie (`lot.rozbicie`, koniec sesji); `terrain.js` i `src/areas/test-1x1-przeszkody.json` w `SIM_PATHS` – nowa rewizja modelu, format dziennika 2 bez zmian (oba dzienniki wzorcowe – skróty zgodne). 4B: format 3, komunikat o rozbiciu, odblokowanie obszaru 1, odtworzenie w Node ([plan-p5.md](plan-p5.md), etap 4).
  - **Plan P5 zaakceptowany 24.11.2026** (decyzje 1–13 i dodatki – [decyzje.md](wiedza/decyzje.md), sekcja „24.11.2026 – P5 (plan)”): [plan-p5.md](plan-p5.md). ~~Teren w P5 tylko w obrazie i w odległości od terenu (poza stanem symulacji) – rewizja modelu i format dziennika (2) bez zmian~~ – **zmienione 25.11.2026** (kolizje w etapie 4; niżej).
  - **Stan P5 (05.12.2026): ZAMKNIĘTE.** Etapy 1–5 zamknięte (etap 5 – test ręczny P5-12 i P5-13 OK, akceptacja Wojtka 05.12.2026; etap 4 – test ręczny 28.11.2026: P5-7…P5-11 i Z-6 OK; rewizja modelu `2d33b0d`, dziennik format 3). Commity: plan `0fc1c7b`; etap 1 – `c42e484`, `a9af58b`, `53bbeef`, `867da53`, `1b6f880`; etap 2 – `dcbc3a2` (2A), `ef2ef7a` (2B); etap 3 – `a10e190`, `02274b6` (3A), `f0c85f7` (3B); etap 4 – `b4b4c2f` (4A), `2d33b0d` (4B), `55b3726` (scenariusze lotu), `d9b4939` (zamknięcie testu); etap 5 – `7b5555b` (usunięcie `nmt-5m.f32`, komunikat przy braku plików, dokumentacja; bez zmian plików symulacji). Następny krok: P17, etap 0 ([plan-szkolenie.md](plan-szkolenie.md)).
- **P6** – Otoczenie: wiatr stały z podmuchami, światło, GNSS (poziom 0–5), łącze, temperatura, kompas, widoczność.
- **P7** – Czujniki ze stanem sprawności i nadpisaniem zewnętrznym oraz wybór źródła pozycji GNSS → wizja → ATTI.
- **P8** – Regulator trybów A/N/S/T i dynamika z wiatrem i masą z profilu (dryf w ATTI, tryb niskiej prędkości w T). Dodatkowo (decyzja z 23.11.2026): fizyka sytuacji `AW-GNSS-01` „Utrata GNSS – automatyczne przejście w ATTI” – źródło pozycji GNSS → wizja → ATTI, dryf; przejście automatyczne zgłaszane jako `tryb.zmiana` z `sposob: 'automatyczna'`, bez zmiany pozycji przełącznika i pozycji F pilota.
- **P9** – Ziemia na terenie z P5: CSC, start i lądowanie, **zwalnianie przy lądowaniu**, ochrona przy lądowaniu, efekt przypowierzchniowy, twarde lądowanie. **Bez kolizji z terenem i obiektami** – te są w P5, etap 4 (decyzja z 25.11.2026); progi przyziemienia i rozbicia (ILUSTRACYJNE) do sprawdzenia w P9.
  - **Stan (05.12.2026): P9 nie rozpoczęte.** Część wykonana wcześniej w P5, etap 4: kolizje z terenem i obiektami, przyziemienie / rozbicie z progiem (ILUSTRACYJNE), `src/sim/terrain.js` w `SIM_PATHS` – commity `b4b4c2f` (4A), `2d33b0d` (4B).
  - Zadanie (decyzja Wojtka z 28.11.2026): **warunek na prędkość poziomą (styczną) przy kontakcie z terenem** – dziś liczy się tylko składowa wzdłuż normalnej, więc z zawisu 1,5 m AGL pełną prędkością dron „wjeżdża” po łagodnym stoku bez rozbicia. Próg ILUSTRACYJNY; przypadek testowy – scenariusz P5-10a z zawisu 1,5 m AGL.
  - Wymaganie: **stan silników osobno od `landed`** (model 1.0.0 nie ma stanu silników – „wylądowany” oznacza zatrzymane silniki). Od P12 części 3 (31.12.2026) stan silników dla pada i pilota USB jest w warstwie wejścia (`src/input/engines.js`: rozruch drążkami, zatrzymanie gazem) – model i dziennik bez zmian; do P9 zostaje przeniesienie do maszyny stanów modelu i zdarzenia `silniki.*`.
  - Przypadek testowy ze zgłoszenia z 22.11.2026 (test ręczny): zawis na 10 m, gaz −1 do końca. Model 1.0.0 (Mini4, N): prędkość przy kontakcie ok. 4,8 m/s (−4,84 m/s w ostatnim kroku przed kontaktem), zatrzymanie w jednym kroku, bez zwalniania (`src/sim/flightModel.js:192–209`). Po P9: zwalnianie przy ziemi, gdy wizja dostępna (instr. 4T s. 45 – bez wizji dron nie zwalnia samoczynnie; [start-ladowanie.md](wiedza/start-ladowanie.md)), albo twarde lądowanie / rozbicie wg kryteriów P9. Progi (wysokość i prędkość zwalniania, prędkość twardego lądowania i rozbicia) – do ustalenia: źródło albo ILUSTRACYJNE.
- **P10** – Bateria: zużycie, temperatura, progi ustawialne, rezerwy na powrót i zejście, przycisk „wymiana baterii” po wylądowaniu z rozładowaną baterią. Dodatkowo (decyzja z 23.11.2026): wymuszenie ustawienia „Multiple Flight Modes” – bez niego nie można przejść z N do innego trybu (instr. 4T s. 25–26).
- **P11** – Maszyna stanów i zadania automatyczne: RTH, autolądowanie, lądowanie wymuszone, pauza lotu, akcje po utracie sygnału (RTH/zawis/lądowanie), limity, unikanie przeszkód w N, stan FTS dla profilu z akcesorium.
- **P12** – Reguły komunikatów z komunikaty.md (PL, ze statusem) i ekran telemetrii 4T wg makiety z P2. Do rozstrzygnięcia w P12 (decyzje z 22.11.2026): zawijanie pasa telemetrii na niskich oknach i stała `--above`, skalowanie typografii, jednostki w kafelkach, ostateczne sprawdzenie układu na prawdziwym monitorze. **Propozycja** (bez zmiany numeracji): tryb pełnoekranowy ekranu lotu (przycisk / F11).
  - **Część 3 zrobiona 31.12.2026:** stała wielkość ekranu przy panelach, rozruch silników drążkami (`src/input/engines.js`), dźwięk drona (`src/sim/sound.js`, synteza Web Audio – brzmienie umowne); model, format dziennika i ocena bez zmian.
  - **Część 2 zrobiona 31.12.2026:** kolory placu i drzewa w tle w obszarze szkoleniowym (tylko obraz, `src/sim/yardLook.js`), kamery nad ziemią w obszarach płaskich, domyślny profil „4T” w obszarze szkoleniowym, poprawki paneli i ekranu; model, format dziennika i ocena bez zmian.
  - **Część 1 zrobiona 31.12.2026:** ekran lotu według szkicu [szkice/ekran-lotu-4t.html](szkice/ekran-lotu-4t.html) (zastępuje układ makiety P2): telemetria, pasek stanu, kafelki, mapa placu i widok pilota z ziemi w obszarze szkoleniowym, chowany panel dolny, skalowanie jednostką z szerokości i wysokości; model, format dziennika i ocena bez zmian. **Zostaje** (rozruch i dźwięk – zrobione w części 3): reguły komunikatów z komunikaty.md, GNSS / sygnał / bateria / WS / AMSL (dziś „—”; zależą od P6, P10 i danych), kompas z przeszkodami (P11), nakładka szkoleniowa, sprawdzenie układu na monitorze, tryb pełnoekranowy (propozycja), krawędź lądowiska w obszarze testowym.
- **P13** – Transport (BroadcastChannel za interfejsem) i panel instruktora z poleceniami pojedynczymi. (Format dziennika 3 – już w P5, etap 4; decyzja z 25.11.2026.)
- **P14** – Katalog sytuacji awaryjnych z bramkami dostępności (grupa kategorii lotu, wyposażenie; także dla profili), „Samokształcenie” z ukrytym momentem i ziarnem oraz omówienie po locie. Dodatkowo (decyzja z 22.11.2026): **ręczne odtwarzanie lotu z pliku** (dziennik P1) razem z omówieniem; ocena układu ekranu omówienia. Kontrola determinizmu odtwarzania – test, nie funkcja interfejsu. Katalog obejmuje sytuację `AW-GNSS-01` „Utrata GNSS – automatyczne przejście w ATTI” (decyzja z 23.11.2026): samokształcenie i instruktor, wyzwalanie, trudność i kryteria oceny; kategoria – do potwierdzenia przez Wojtka. (Format dziennika 3 z sumą kontrolną danych obszaru i rodzajem kontrolera – już w P5, etap 4; decyzja z 25.11.2026.)
- **P15** – Grafika: model 3D drona, tekstury terenu z ortofotomapy, przeszkody, oświetlenie i pora dnia zgodne z otoczeniem. (Z P5, 26.11.2026: wariant c obrazu przeszkód – modele drzew, budynki z obrysów BDOT10k – ewentualnie tutaj; w P5 przeszkody to słupy 2 m z pionowymi ścianami. Cel Wojtka po teście P5-3 (26.11.2026): **drzewa jako schematyczne kształty podobne do drzew z obszaru testowego**, ustawione w miejscach koron z NMPT − NMT; budynki – bryły. Także **odcień terenu zmieniający się z kątem patrzenia** (zielony → lekko brązowy) – przypuszczalnie mipmapy przy patrzeniu nisko i mgła; przyczyna niepotwierdzona, poprawa tutaj. Kolizje – z rastra 1 m, bez zmian.)
- **P16** – Strefy szkoleniowe (ręcznie wpisane przez właściciela; typy i odniesienie wysokości jak na mapie PAŻP) i krok „sprawdzenie stref przed lotem” w przebiegu ćwiczenia (strefy tylko na mapie przed lotem); opcjonalne ostrzeżenie o wlocie w strefę w locie, domyślnie wyłączone; warunki strefy zależne od kategorii i progu AGL (`ZoneRule`) jako podstawa pytań kursanta przed lotem.
  - **Z P5 (decyzja z 25.11.2026):** mapa obszaru 2D ze stałymi etykietami (rozmiar niezależny od powiększenia – wymaganie z 22.11.2026; logika bez DOM `src/map/areaMap.js` + warstwa DOM), wybór punktu startu na mapie, granice obszaru lotu (STS-02); krok testu P5-9 → P16. Szczegóły: [plan-p5.md](plan-p5.md).
- **P17** – Obszar szkoleniowy „pachołki” i ćwiczenia manewrów STS-01 (po P5, poza kolejnością numerów): [plan-szkolenie.md](plan-szkolenie.md); dziennik format 4, ocena, przeloty wzorcowe. Zależności: ćwiczenie 10 (ATTI) – P8; panel ćwiczenia przechodzi do panelu instruktora w P13; mapa 2D – P16. **Stan (05.12.2026): etapy 0–3 zamknięte** (etap 1: commit `6b8c16b` i commit zamykający; rewizja modelu `6b8c16b`, dziennik format 4, wzorzec Z-6 – skrót końcowy `7f86aa73`; etap 2 – scena i obszar szkoleniowy: `3b2ecce`, `49e1c9e`, wzorzec Z-7 – `f4c09842`; etap 3 – lista „Ćwiczenie” i panel ćwiczenia: `942597e` i commit zamykający, P17-4 OK; model bez zmian od etapu 1; ocena bez miar – wersja 0); następny – etap 4 (miary oceny, Opus).

Poza planem: moduł STS-02 (planowanie trasy, obszar operacji, geo-caging); `WebSocketTransport`.

---

## 10. Rozbieżności z docs/wiedza

1. **„Lądowanie wymuszone”** – w źródłach to różne mechanizmy: półautomatyczne opadanie (GEO, instr. s. 14), lądowanie w ATTI przy Failsafe RTH (instr. s. 37), plus decyzja projektowa „lądowanie” po utracie sygnału. Sterowanie przez pilota w Failsafe/ATTI – do uzupełnienia.
2. **APAS w „Normal i Cine”** (instr. s. 48) – 4T nie ma trybu Cine; dokument przyjmuje APAS tylko w N.
3. **LiDAR** – instrukcja (s. 43) wspomina przedni LiDAR przy RTH, strona spec. go nie wymienia. Model czujników nie zawiera LiDAR do czasu wyjaśnienia.
4. **Wiatr 12 m/s** – według spec. dotyczy startu i lądowania; brak danych o wpływie wiatru w locie i o podmuchach.
5. **Gimbal 4T** – zakres sterowalny +70° vs limit programowy +35° (bsp-4t.md); kod używa +70°, `verified: false`.
6. **Limit 120 m** – kod 1.0.0 (`ALT_LIMIT`) porównuje 120 m z wysokością nad punktem startu; przepis (przepisy.md, do potwierdzenia w EUR-Lex) – odległość od najbliższego punktu powierzchni Ziemi. Wartość w kodzie bez zmian; sposób pomiaru – wymaganie w sekcji 7.
7. **Odległość od terenu a ekran pilota** – ekran pilota pokazuje H względem punktu startu; odległość do najbliższego punktu terenu (limit 120 m) tylko w nakładce szkoleniowej, omówieniu i panelu instruktora (decyzja z 22.11.2026). Wymaga NMT (P5).
8. **Ziemia i kolizje w modelu** (od 27.11.2026 – etap 4A: kolizje w modelu, w obszarze testowym także z przeszkodami sceny; obszar 1 odblokowany od 4B, 27.11.2026, commit `2d33b0d`. Zmienione 25.11.2026; dawniej decyzja 3a z 24.11.2026 – „teren tylko w obrazie do P9”) – do etapu 4 P5 ziemia w modelu lotu to płaszczyzna na wysokości startu, a lot w obszarze 1 jest zablokowany w interfejsie („w przygotowaniu”); od etapu 4 kolizje z terenem i obiektami na powierzchni NMPT (część P9 przeniesiona do P5). Przykład „ze szczytu nad doliną” (H < 0) – test modułu terenu.
14. **Drzewa i budynki jako słupy, brak pni i cienkich obiektów** (P5, decyzje z 25.11.2026 i 26.11.2026) – NMPT to powierzchnia widziana z góry co 1 m: drzewo = pełna bryła od gruntu do wierzchołka korony (bez pni i prześwitów pod koronami), cienkie obiekty (linie, maszty kratowe) mogą nie występować w danych, stan danych 2023. **Obraz** (wariant b): przeszkody jako słupy z pionowymi ścianami – komórka 2 m, wysokość = maksimum NMPT − NMT z 4 komórek 1 m, słup tylko powyżej progu 2 m (ILUSTRACYJNY), wierzch nigdy niższy niż NMPT w rastrze 1 m; **kolizje** (etap 4) – z rastra 1 m. Oba uproszczenia po stronie bezpiecznej (rozbicie wcześniej, nie później); wariant c (modele drzew, obrysy BDOT10k) – ewentualnie P15.
9. **Północ siatki a północ geograficzna** (P5, decyzja 2a) – układ lokalny obszaru 1 ma −z = północ siatki EPSG:2180; kompas i kurs zakładają −z = północ. Różnica = zbieżność południków w punkcie odniesienia obszaru 1: **0,6968°** (0,69681428° – `proj -V`, PROJ 9.9.0, kontrola `cs2cs`: −0,696819°; [zrodla.md](wiedza/zrodla.md), 24.11.2026). Konwencja: północ geograficzna leży 0,6968° na zachód od północy siatki – **kurs geograficzny = kurs w siatce + 0,6968°**.
10. **Ortofotomapa w P5 i P15** – §9 wymienia ortofotomapę w P5 i „tekstury terenu z ortofotomapy” w P15; podział (decyzja 11a): P5 – prosta tekstura 4000 × 4000 px, P15 – kafle, szczegóły przy zbliżeniu, oświetlenie.
11. **Płaszczyzna i ostrzeżenie „120 m nad startem” na pofalowanym terenie** – w obszarze 1 bardziej mylące niż na płaskiej scenie testowej (rozbieżność nr 6); wartość i tekst bez zmian, poprawny pomiar – nakładka szkoleniowa (P12).
12. **Etykiety mapy ze stałym rozmiarem** – wymaganie dotyczy ekranu stref i mapy obszaru – **w P16** (uproszczenie P5 z 25.11.2026: panel „Mapa obszaru” przeniesiony z P5; decyzja 10a z 24.11.2026 – zastąpiona).
13. **Rok wykonania warstwy** – obszar 1 obejmuje arkusze z różnych lat (skorowidze 24.11.2026: NMPT 2021, 2023, 2025; ortofotomapa wysokiej rozdzielczości 2017, 2021, 2023, 2025). Decyzja z 24.11.2026: **jeden rocznik na warstwę** z arkuszy M-34 – ortofotomapa 2024, NMT 2023, NMPT 2023 – więc w napisie źródła jeden rok na warstwę; `RasterLayer.acquiredYears` zostaje tekstem (zakres lat możliwy w innych obszarach).

Uwaga (decyzja z 25.11.2026, zmienia decyzję z 24.11.2026): **suma kontrolna danych obszaru w dzienniku** – w **formacie 3, w P5 etap 4** (razem z rodzajem kontrolera i usunięciem record/shutter z `BUTTONS`; wcześniej planowane P13/P14). Od etapu 4B (27.11.2026) dziennik jest w formacie 3; do tego czasu był w formacie 2.

## 11. Pytania do właściciela

Brak otwartych – odpowiedzi z 21.11.2026 i 22.11.2026 wpisane do [decyzje.md](wiedza/decyzje.md). Kwestie do sprawdzenia (sprzęt, aplikacja, EUR-Lex, GUGiK) – sekcja „Otwarte kwestie” w decyzje.md.
