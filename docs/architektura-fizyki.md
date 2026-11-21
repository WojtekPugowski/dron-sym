# Architektura fizyki „4T”

**Cel pliku:** projekt architektury etapu „fizyka 4T” (P0) – warstwy kroku symulacji, typy danych, zdarzenia, polecenia instruktora, katalog sytuacji awaryjnych, wejście, panel instruktora, parametry i plan wdrożenia. **Dokument – bez implementacji.**

**Stan na 21.11.2026.** Wersja kodu: 1.0.0 (bez zmian).

Podstawa: `CLAUDE.md`, [docs/wiedza/](wiedza/) – zwłaszcza [decyzje.md](wiedza/decyzje.md) (zakres etapu z 21.11.2026), [tryby-lotu.md](wiedza/tryby-lotu.md), [bsp-4t.md](wiedza/bsp-4t.md), [start-ladowanie.md](wiedza/start-ladowanie.md), [komunikaty.md](wiedza/komunikaty.md). Odwołania do instrukcji producenta: „instr. s. N” (DJI Matrice 4 Series User Manual v1.0 2025.01); do strony danych technicznych: „spec.”.

Zasady obowiązujące w całym dokumencie:
- Wartość liczbowa ma źródło (plik docs/wiedza + strona instrukcji) albo jest oznaczona **ILUSTRACYJNE** (w kodzie: `ilustracyjne`). Pełna lista – sekcja 7.
- Zachowanie BSP, którego nie opisuje żadne źródło, jest oznaczone „do uzupełnienia” – implementacja ma wtedy zachowanie zastępcze oznaczone `ilustracyjne` i widoczne w omówieniu po locie.
- Typy zapisano w notacji TypeScript wyłącznie dla czytelności; kod pozostaje w JavaScript (JSDoc).

---

## 1. Krok symulacji 120 Hz – kolejność warstw

Krok stały `DT = 1/120 s` z akumulatorem i limitem nadrabiania (jak w wersji 1.0.0: `PHYS_HZ`, `MAX_FRAME_DT` w `src/sim/flightModel.js`). Każda warstwa jest czystą funkcją `(stan poprzedni, wejścia warstwy, dt) → (stan nowy, zdarzenia)`; losowość tylko z deterministycznego generatora z ziarnem (powtarzalność lotu i omówienia).

```
 ┌─ polecenia z kolejki (instruktor / scenariusz / samokształcenie) – stosowane na początku kroku
 │
 1  Wejście            InputFrame        drążki, gimbal, zoom, przyciski ekranowe
 2  Ustawienia         Settings          tryb F (T/A), limity, progi baterii, akcja po utracie sygnału …
 3  Otoczenie          Environment       wiatr stały + podmuchy, światło, GNSS, sygnał, temperatura, kompas
 4  Czujniki           SensorSet         stan sprawności każdego czujnika + przyczyna + nadpisanie zewnętrzne
 5  Źródło pozycji     PositionSource    GNSS → wizja → ATTI
 6  Maszyna stanów     DroneState        stan drona + zadania automatyczne z priorytetami
 7  Regulator trybu    ControlTarget     A / N / S / T → wartości zadane (prędkość lub pochylenie)
 8  Dynamika           Kinematics        τ, wiatr, efekt przypowierzchniowy
 9  Ziemia i kolizje   ContactState      przyziemienie, twarde lądowanie, rozbicie, zderzenie
10  Bateria            BatteryState      zużycie, temperatura, progi
11  Komunikaty         ActiveMessages    reguły z komunikaty.md (PL), priorytety, wygaszanie
12  Szyna zdarzeń      SimEvent[]        zebranie zdarzeń kroku, kolejność deterministyczna
13  Dziennik/transport FlightLog         zapis lotu + wysyłka do panelu instruktora (z ograniczeniem częstotliwości)
```

Uwagi do kolejności:
- **Bateria po dynamice** – zużycie liczone z mocy bieżącego kroku; skutki (RTH z niskiej baterii, autolądowanie) widzi maszyna stanów w **następnym** kroku (opóźnienie 1/120 s – akceptowalne, deterministyczne).
- **Kolizje po dynamice** – wynik (rozbicie) przełącza maszynę stanów w następnym kroku; w bieżącym kroku pozycja jest korygowana do granicy przeszkody/ziemi.
- **Polecenia instruktora** nie omijają warstw: zmieniają wyłącznie otoczenie, nadpisania czujników, stan baterii lub łącza (sekcja 3) – zachowanie drona wynika z logiki warstw 4–10, jak w prawdziwym BSP.
- Renderowanie (scena, HUD, ekran telemetrii 4T) czyta migawkę stanu po kroku – nie jest warstwą fizyki.

### 1.1. Warstwy – zakres i źródła zachowań

| # | Warstwa | Zakres | Źródło zachowań |
|---|---|---|---|
| 1 | Wejście | normalizacja osi (istniejący `src/input/`), zoom i przyciski ekranowe (F/N/S, RTH, pauza, nagrywanie, migawka) | [decyzje.md](wiedza/decyzje.md), [pilot-rcn1.md](wiedza/pilot-rcn1.md) |
| 2 | Ustawienia | tryb pozycji F, maks. wysokość i odległość, wysokość RTH, rodzaj RTH (Optymalny/Zadany), „Direct Landing”, akcja unikania przeszkód (Avoid/Brake/wył.), akcja po utracie sygnału, progi baterii, „Multiple Flight Modes” | [tryby-lotu.md](wiedza/tryby-lotu.md); instr. s. 25–26, 37, 42–43, 45 |
| 3 | Otoczenie | wiatr stały + podmuchy; natężenie światła; jakość GNSS; jakość łącza; temperatura; zakłócenia kompasu | modele ILUSTRACYJNE; progi światła instr. s. 46, 49 |
| 4 | Czujniki | wizja (przód/tył/boki/dół), podczerwień 3D, GNSS, kompas, IMU, łącze kontrolera; stan sprawności | [bsp-4t.md](wiedza/bsp-4t.md) (czujniki); instr. s. 45–47 |
| 5 | Źródło pozycji | wybór GNSS / wizja / ATTI; przejście w ATTI | instr. s. 25, 37, 41, 46 |
| 6 | Maszyna stanów | stany drona, zadania automatyczne (RTH, autolądowanie, lądowanie wymuszone, zawis/pauza), limity wysokości/odległości | [tryby-lotu.md](wiedza/tryby-lotu.md), [start-ladowanie.md](wiedza/start-ladowanie.md) |
| 7 | Regulator trybu | N, S, T (z trybem niskiej prędkości UE), A (ATTI – bez utrzymania pozycji) | instr. s. 25–26 |
| 8 | Dynamika | filtr I rzędu (τ), siła wiatru, efekt przypowierzchniowy | τ – ILUSTRACYJNE ([bsp-4t.md](wiedza/bsp-4t.md)); efekt przypowierzchniowy – brak źródła |
| 9 | Ziemia i kolizje | przyziemienie, wyłączenie silników, ochrona przy lądowaniu, twarde lądowanie, rozbicie, zderzenie z przeszkodą | [start-ladowanie.md](wiedza/start-ladowanie.md); progi – brak źródła |
| 10 | Bateria | stan naładowania, napięcie, temperatura, czas lotu; „wymiana baterii” | [bsp-4t.md](wiedza/bsp-4t.md) (bateria); instr. s. 31–32, 39 |
| 11 | Komunikaty | reguły wyzwalania i teksty PL wyłącznie z [komunikaty.md](wiedza/komunikaty.md) | `CLAUDE.md` |
| 12–13 | Zdarzenia, dziennik, transport | szyna zdarzeń, dziennik lotu, panel instruktora | [decyzje.md](wiedza/decyzje.md) (panel instruktora) |

### 1.2. Maszyna stanów drona (warstwa 6)

Stany podstawowe:

```
WYŁĄCZONY ─(włączenie)→ GOTOWY ─(CSC)→ SILNIKI_ON ─(gaz w górę)→ LOT
LOT ─(przyziemienie)→ NA_ZIEMI ─(gaz w dół / CSC)→ GOTOWY
LOT ─(kolizja / wyłączenie silników w locie / bateria 0%)→ UPADEK → ROZBITY
NA_ZIEMI ─(twarde lądowanie)→ ROZBITY
```

- CSC (kombinacja drążków) – dwa warianty, zatrzymanie silników po wylądowaniu: gaz w dół albo CSC ([start-ladowanie.md](wiedza/start-ladowanie.md), instr. s. 22; opis z rysunków – do weryfikacji na zestawie 4T).
- Zatrzymanie silników w locie CSC – tylko gdy sterownik lotu zgłasza błąd krytyczny (instr. s. 23); czy w symulatorze błąd krytyczny jest awarią z katalogu – pytanie (sekcja 10).
- Start zablokowany: strefa GEO (instr. s. 13–14), niska bateria (instr. s. 27), drążki niewyśrodkowane – sygnalizacja (instr. s. 54).

Zadania automatyczne (stos z priorytetami; wyższe wypiera niższe, niższe wraca po zakończeniu wyższego, jeśli warunki nadal obowiązują):

| Priorytet | Zadanie | Wyzwolenie | Pilot może | Źródło |
|---|---|---|---|---|
| 1 (najwyższy) | UPADEK | rozbicie, bateria 0%, wyłączenie silników w locie | nic | instr. s. 23, 39 |
| 2 | LĄDOWANIE_WYMUSZONE | Failsafe RTH przy nieprawidłowym pozycjonowaniu (ATTI + lądowanie, instr. s. 37); półautomatyczne opadanie w strefie GEO (instr. s. 14) | GEO: wszystkie drążki poza gazem + RTH; Failsafe/ATTI: do uzupełnienia | instr. s. 14, 37 |
| 3 | AUTOLĄDOWANIE | niska bateria po anulowaniu RTH (energii tylko na zejście) | drążki poziomo, gaz zmienia prędkość opadania; nie da się anulować | instr. s. 32, 39 |
| 4 | RTH | przycisk RTH, niska bateria, utrata sygnału (akcja = RTH) | przerwać (RTH/pauza, przy dobrym sygnale), drążek pochylenia – prędkość; pełne pociągnięcie = hamowanie i wyjście | instr. s. 38–40 |
| 5 | ZAWIS_AUTO | pauza lotu (tylko z GNSS lub wizją); utrata sygnału z akcją „zawis” (do uzupełnienia); APAS przy słabnącym świetle | wznowienie po wyśrodkowaniu drążków (APAS) / po 3 s (pauza z APAS) | instr. s. 10, 48–49 |
| 6 | LOT_RĘCZNY | brak zadań | pełne sterowanie | – |

Fazy RTH (podstan zadania RTH): `HAMOWANIE → (WZNOSZENIE do wys. RTH) → PRZELOT → NAD_PUNKTEM → LĄDOWANIE (ochrona przy lądowaniu, lądowanie precyzyjne)`; warianty Optymalny / Zadany / Po trasie przelotu i progi 5 m / 50 m – [tryby-lotu.md](wiedza/tryby-lotu.md), instr. s. 40–44. Planowanie trasy „Optymalny” (omijanie, dobór wysokości) – w symulatorze uproszczone, ILUSTRACYJNE.

Limity (sprawdzane w warstwie 6, egzekwowane w 7): maks. wysokość i odległość z ustawień; przy słabym GNSS 60 m / 3 m / 60 m zależnie od światła i podczerwieni 3D; zdjęcie limitu po GNSS ≥ 2 (instr. s. 16–17).

---

## 2. Typy danych i zdarzenia

### 2.1. Typy warstw

```ts
type Vec3 = { x: number; y: number; z: number };   // m; y = w górę (jak w scenie three.js)
type SensorHealth = 'SPRAWNY' | 'ZDEGRADOWANY' | 'NIEDOSTĘPNY' | 'AWARIA';

// 1. Wejście
interface InputFrame {
  roll: number; pitch: number; yaw: number; throttle: number;  // −1…1, Mode 2 (istniejący getState())
  gimbal: number;                                              // −1…1 (tryb „prędkość”/„kąt”)
  zoom: number;                                                // −1…1 (pad: spusty) lub kroki z ekranu
  buttons: Partial<Record<'modeF'|'modeN'|'modeS'|'rth'|'pause'|'record'|'shutter', boolean>>;  // ekran
  source: 'rcn1' | 'gamepad' | 'keyboard' | 'ekran';
}

// 2. Ustawienia
interface Settings {
  modeSwitch: 'F' | 'N' | 'S';
  fPosition: 'T' | 'A';                       // domyślnie 'A' (decyzja 21.11.2026)
  multipleFlightModes: boolean;               // instr. s. 25–26
  euLowSpeed: boolean;                        // tryb niskiej prędkości UE w T (instr. s. 25)
  maxAltitude: number; maxDistance: number;   // m – domyślne: do uzupełnienia
  rthAltitude: number;                        // m – domyślnie 100 (instr. s. 37)
  rthMode: 'Optymalny' | 'Zadany'; directLanding: boolean;
  obstacleAction: 'Avoid' | 'Brake' | 'Wyłączone';
  signalLostAction: 'RTH' | 'Zawis' | 'Lądowanie';  // tylko RTH ma źródło (instr. s. 40)
  batteryLowPct: number; batteryCriticalPct: number; // ustawialne; domyślne ILUSTRACYJNE
  withAccessories: boolean;                   // spec.: 6 m/s wznoszenie/opadanie
}

// 3. Otoczenie
interface Environment {
  windMean: { speed: number; dirDeg: number };          // m/s, skąd wieje
  gust: { amplitude: number; period: number; seed: number }; // ILUSTRACYJNE
  windAt: Vec3;                                         // wiatr w bieżącym kroku (stały + podmuch)
  lightLux: number;                                     // natężenie światła
  gnss: { quality: number; satellites: number };        // skala jakości – do ustalenia (pytanie)
  link: { quality: number; lost: boolean };             // 0…1, utrata łącza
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
type DroneMode = 'WYŁĄCZONY'|'GOTOWY'|'SILNIKI_ON'|'LOT'|'NA_ZIEMI'|'UPADEK'|'ROZBITY';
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
interface Kinematics { pos: Vec3; vel: Vec3; headingDeg: number; tiltDeg: { pitch: number; roll: number }; airspeed: Vec3 }

// 9. Ziemia i kolizje
interface ContactState {
  onGround: boolean; heightAgl: number;
  touchdown?: { vVert: number; vHoriz: number; hard: boolean };
  collision?: { with: string; speed: number };
}

// 10. Bateria
interface BatteryState {
  socPct: number; voltage: number; temperatureC: number;
  remainingFlightS: number | null;     // do wskaźnika (instr. s. 59)
  rthReserve: boolean;                 // energii tylko na powrót
  landReserve: boolean;                // energii tylko na zejście
  depleted: boolean;
}

// 11. Komunikaty
interface ActiveMessage {
  ruleId: string;                      // id wiersza w komunikaty.md
  textPl: string;                      // wyłącznie z komunikaty.md
  status: 'robocze' | 'zatwierdzone';  // status PL z katalogu
  level: 'info' | 'ostrzezenie' | 'krytyczny'; since: number;
}

// 12–13. Zdarzenia i dziennik
interface SimEvent { t: number; seq: number; type: EventType; data: object }
interface FlightLog {
  meta: { simVersion: string; profile: 'm4t'; seed: number; startedAt: string; source: 'instruktor'|'samoksztalcenie'|'wolny' };
  events: SimEvent[];                  // pełne
  samples: Array<{ t: number; pos: Vec3; vel: Vec3; socPct: number; mode: string }>; // co N kroków
  commands: Command[];                 // wszystkie wykonane polecenia
}
```

### 2.2. Lista zdarzeń (`EventType`)

| Grupa | Zdarzenia |
|---|---|
| Sesja | `sesja.start`, `sesja.koniec`, `sesja.pauza`, `sesja.wznowienie`, `sesja.reset` |
| Polecenia | `polecenie.przyjete`, `polecenie.odrzucone` (z przyczyną), `polecenie.wykonane` |
| Ustawienia | `ustawienia.zmiana` (klucz, stara, nowa) |
| Silniki | `silniki.start`, `silniki.stop`, `silniki.stop_w_locie`, `start.zablokowany` (przyczyna) |
| Lot | `lot.start` (oderwanie), `lot.przyziemienie`, `lot.twarde_ladowanie`, `lot.rozbicie`, `lot.kolizja` |
| Tryby | `tryb.zmiana` (z/do, ręczna/automatyczna), `tryb.atti_wejscie`, `tryb.atti_wyjscie` |
| Pozycja | `pozycja.zrodlo` (GNSS/WIZJA/ATTI), `punkt_startu.zapisany`, `punkt_startu.uniewazniony` |
| Czujniki | `czujnik.stan` (id, z, do, przyczyna), `czujnik.nadpisanie`, `czujnik.nadpisanie_koniec` |
| Otoczenie | `otoczenie.zmiana` (parametr, wartość) |
| Łącze | `lacze.utrata`, `lacze.przywrocenie`, `lacze.slabe` |
| Limity | `limit.wysokosc`, `limit.odleglosc` |
| Zadania | `zadanie.start` (rodzaj, przyczyna), `zadanie.faza`, `zadanie.koniec`, `zadanie.przerwane` (przez pilota/wyższe zadanie) |
| Przeszkody | `przeszkoda.ostrzezenie`, `przeszkoda.hamowanie`, `przeszkoda.omijanie` |
| Lądowanie | `ladowanie.ochrona_podloze_ok`, `ladowanie.ochrona_zawis`, `ladowanie.precyzyjne`, `ladowanie.precyzyjne_rezygnacja` |
| Bateria | `bateria.niska`, `bateria.krytyczna`, `bateria.rezerwa_rth`, `bateria.rezerwa_ladowania`, `bateria.wyczerpana`, `bateria.wymiana` |
| Komunikaty | `komunikat.pokaz`, `komunikat.ukryj`, `komunikat.potwierdzony` (np. „Potwierdź” przy 0,5 m) |
| Sytuacje awaryjne | `awaria.start` (id katalogu), `awaria.krok`, `awaria.koniec`, `reakcja.pilota` (rozpoznana akcja: RTH, pauza, lądowanie, zmiana trybu) |

Kolejność deterministyczna: `(t, seq)`, `seq` rośnie w obrębie sesji.

---

## 3. Format poleceń

Jeden format dla panelu instruktora, scenariuszy i przebiegu sytuacji awaryjnych z katalogu.

```ts
type CommandSource = 'instruktor' | 'scenariusz' | 'samoksztalcenie' | 'system';
interface Command {
  v: 1;                          // wersja formatu
  id: string;                    // unikalny w sesji
  source: CommandSource;
  emergencyId?: string;          // gdy polecenie jest krokiem sytuacji z katalogu
  at?: number;                   // czas symulacji [s] – bezwzględny
  after?: number;                // [s] od początku przebiegu sytuacji (względny)
  when?: Condition;              // opcjonalny warunek wykonania (np. wysokość > 20 m)
  cmd: CommandName;
  args: object;
}
interface Condition { field: string; op: '<'|'<='|'>'|'>='|'=='; value: number | string }
```

Polecenia (`CommandName`) – wyłącznie wpływ na świat, nie bezpośrednio na zachowanie drona:

| Polecenie | Argumenty | Warstwa |
|---|---|---|
| `otoczenie.wiatr` | `{ speed, dirDeg }` | 3 |
| `otoczenie.podmuchy` | `{ amplitude, period }` | 3 |
| `otoczenie.swiatlo` | `{ lux }` | 3 |
| `otoczenie.gnss` | `{ quality, satellites }` | 3 |
| `otoczenie.lacze` | `{ quality }` / `{ lost: true }` | 3 |
| `otoczenie.temperatura` | `{ celsius }` | 3 |
| `otoczenie.kompas` | `{ interference: boolean }` | 3 |
| `otoczenie.widocznosc` | `{ meters }` | 3 |
| `czujnik.nadpisz` | `{ sensor: SensorId, health, reason, durationS? }` | 4 |
| `czujnik.zwolnij` | `{ sensor }` | 4 |
| `bateria.ustaw` | `{ socPct?, temperatureC? }` | 10 |
| `bateria.usterka` | `{ kind }` – rodzaje: do uzupełnienia (brak źródła) | 10 |
| `sterownik.blad_krytyczny` | `{}` – patrz pytania (sekcja 10) | 6 |
| `sesja.pauza` / `sesja.wznow` / `sesja.koniec` | `{}` | – |
| `komunikat.instruktora` | `{ text }` – tekst instruktora, nie komunikat drona | 11 |

Walidacja: polecenie z nieznaną nazwą, złymi argumentami albo niespełnionymi warunkami wstępnymi → `polecenie.odrzucone`. Polecenia trafiają do kolejki i są stosowane na początku kroku (deterministycznie).

---

## 4. Sytuacje awaryjne

### 4.1. Wspólny katalog

Plik danych (np. `src/sim/emergencies/catalog.json`) – jedno źródło dla samokształcenia i panelu instruktora.

```ts
interface Emergency {
  id: string;                         // stały, nie zmienia się między wersjami (np. 'AW-ATTI-01')
  namePl: string;
  description: string;
  categories: Array<'A1'|'A2'|'A3'|'STS-01'|'STS-02'>;
  difficulty: 1 | 2 | 3;              // skala – ILUSTRACYJNE (do ustalenia)
  weight: number;                     // waga losowania (≥ 0; 0 = tylko instruktor)
  preconditions: Condition[];         // np. LOT, wysokość > 10 m, źródło pozycji = GNSS
  steps: Command[];                   // przebieg – polecenia z 'after'
  expectedReaction: string[];         // oczekiwana reakcja pilota (ze źródłem)
  source: string;                     // plik docs/wiedza + strona instrukcji
  status: 'szkic' | 'zweryfikowana';
}
```

Przykłady (szkice – kategorie i trudność do ustalenia; reakcja wyłącznie ze źródeł):

| id | Nazwa PL | Przebieg (skrót) | Oczekiwana reakcja | Źródło | Status |
|---|---|---|---|---|---|
| `AW-ATTI-01` | Utrata GNSS i wizji – ATTI | `otoczenie.gnss {quality: słaby}` + `czujnik.nadpisz wizja.dol NIEDOSTĘPNY` | korygować dryf drążkami, jak najszybciej wylądować | [tryby-lotu.md](wiedza/tryby-lotu.md); instr. s. 25 | szkic |
| `AW-LACZE-01` | Utrata sygnału kontrolera | `otoczenie.lacze {lost: true}`, po N s `{lost: false}` | obserwować Failsafe RTH; dron pozostaje w RTH po odzyskaniu sygnału; przerwać przyciskiem RTH/pauzy, jeśli trzeba | [tryby-lotu.md](wiedza/tryby-lotu.md); instr. s. 39–40 | szkic |
| `AW-BAT-01` | Niska bateria w dużej odległości | `bateria.ustaw {socPct}` | potwierdzić RTH albo lądować; nie podnosić ciągle gazu przy autolądowaniu | [bsp-4t.md](wiedza/bsp-4t.md); instr. s. 32, 39 | szkic |
| `AW-KOMPAS-01` | Zakłócenia kompasu bez wizji | `otoczenie.kompas {interference: true}` + słabe światło | jak ATTI | instr. s. 17, 25 | szkic |

### 4.2. Wyzwalanie

| Źródło | Kiedy | Wybór | Uwagi |
|---|---|---|---|
| Przycisk „Samokształcenie” | przed lotem albo w locie (decyzja – pytanie) | losowanie ważone (`weight`) wśród pozycji spełniających `preconditions` i filtr kategorii; generator z ziarnem; moment startu losowany w zadanym oknie | ziarno zapisane w dzienniku → lot powtarzalny |
| Instruktor | w dowolnym momencie lotu | dowolna pozycja z katalogu albo pojedyncze polecenia | warunki wstępne sprawdzane; instruktor może je pominąć (flaga, zapis w dzienniku) |

Jednocześnie aktywna: jedna sytuacja z katalogu na raz (czy dopuścić więcej – pytanie). Polecenia pojedyncze instruktora dozwolone równolegle.

### 4.3. Omówienie po locie

Na podstawie `FlightLog`: oś czasu (zdarzenia, polecenia, komunikaty), ślad lotu (wysokość, prędkość, bateria), dla każdej sytuacji – czas od `awaria.start` do pierwszej `reakcja.pilota` i porównanie z `expectedReaction`. Kryteria oceny (np. limity czasu reakcji) – brak źródła, **do ustalenia przez właściciela**; do tego czasu omówienie pokazuje fakty bez oceny. Lista zachowań zastępczych `ilustracyjne`, które wystąpiły w locie – na końcu omówienia.

---

## 5. Wejście

| Urządzenie | Funkcje | Uwagi |
|---|---|---|
| Pilot USB (RC-N1) | **tylko** drążki (Mode 2) i gimbal (kółko CAM) | istniejący `src/input/` bez zmian protokołu; przełącznika trybów i przycisków nie odczytujemy ([pilot-rcn1.md](wiedza/pilot-rcn1.md)) |
| Ekran | zoom, przełącznik F/N/S, RTH (przytrzymanie / anulowanie), pauza lotu, nagrywanie, migawka, ustawienia, potwierdzenia komunikatów | funkcjonalnie wg kontrolera 4T (instr. s. 10–11), własny wygląd, bez nazw i grafiki producenta |
| Pad GameSir Nova 2 Lite | drążki, gimbal, zoom (**spusty analogowe → zoom**), opcjonalnie przyciski | przez **kreator mapowania**: użytkownik porusza każdą osią/przyciskiem, kreator zapisuje indeks osi, kierunek i zakres (localStorage, try/catch). Żadnych indeksów osi wpisanych na stałe – danych pada nie ma w docs/wiedza |
| Klawiatura | jak w 1.0.0 | bez zmian |

Interfejs wejścia rozszerzony o `zoom` i `buttons` (sekcja 2.1); `getState()` dla istniejących źródeł bez zmian (zoom = 0).

Zoom: zakresy kamer – [bsp-4t.md](wiedza/bsp-4t.md) (FOV 82° / 35° / 15°, zoom cyfrowy 16×, hybrydowy 112×, termowizja 28×). Sposób przełączania kamer i krok zoomu – do ustalenia.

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
  | { kind: 'katalog'; emergencies: Emergency[] }           // symulator → panel (przy połączeniu)
  | { kind: 'hello'; role: 'symulator' | 'panel'; sessionId: string };
```

- Implementacja 1: `BroadcastChannelTransport` (kanał nazwany identyfikatorem sesji). Implementacja docelowa: `WebSocketTransport` – miejsce przewidziane, poza zakresem P1–P12.
- Częstotliwość migawek stanu do panelu – ILUSTRACYJNE (np. kilka Hz); zdarzenia – natychmiast.
- Panel pokazuje: stan drona, czujniki, baterię, komunikaty, katalog sytuacji (z filtrami kategorii), pojedyncze polecenia, dziennik; po locie – omówienie.

---

## 7. Parametry

Kolumna „Źródło”: plik docs/wiedza + strona instrukcji / „spec.” albo **ILUSTRACYJNE** (wartość do dobrania, do zastąpienia danymi). „do uzupełnienia” – brak wartości; implementacja wymaga decyzji albo źródła.

### 7.1. Osiągi i tryby

| Nazwa | Wartość | Jednostka | Źródło |
|---|---|---|---|
| Krok fizyki | 120 | Hz | `src/sim/flightModel.js` (decyzja projektowa, nie dana BSP) |
| Maks. prędkość pozioma przód / tył / bok | 21 / 18 / 19 | m/s | bsp-4t.md (spec.) – bez przypisania do trybu; w kodzie jako S |
| Maks. prędkość wznoszenia / opadania | 10 / 8 | m/s | bsp-4t.md (spec.) |
| Wznoszenie / opadanie z akcesoriami | 6 / 6 | m/s | bsp-4t.md (spec.) |
| Prędkości w trybie N | do uzupełnienia | m/s | bsp-4t.md |
| Prędkości w trybie T (poza UE) | do uzupełnienia | m/s | tryby-lotu.md (instr. s. 25 – „ograniczona”, bez liczby) |
| Tryb niskiej prędkości UE (T) – maks. pozioma | 2,8 | m/s | tryby-lotu.md; instr. s. 25 |
| Tryb niskiej prędkości UE – pion | bez limitu (wg N) | – | tryby-lotu.md; instr. s. 25 |
| Maks. pochylenie | 35 | ° | bsp-4t.md (spec.) |
| Pochylenie w trybie A (ATTI) – maks. | do uzupełnienia (przyjęcie 35° = założenie) | ° | – |
| Prędkość obrotu (yaw) przy pełnym wychyleniu | 90 | °/s | ILUSTRACYJNE (bsp-4t.md) |
| `tauAccel` / `tauBrake` / `tauYaw` / `tauTilt` | 0,8 / 0,5 / 0,15 / 0,12 | s | ILUSTRACYJNE (bsp-4t.md) |
| Droga hamowania rośnie z wysokością | jakościowo | – | bsp-4t.md; instr. s. 18 – współczynnik ILUSTRACYJNE |
| Masa startowa | 1219 (1229 śmigła cichsze) | g | bsp-4t.md (spec.) |
| MTOM | 1420 / 1430 | g | bsp-4t.md (spec.; instr. s. 101) |

### 7.2. Otoczenie i czujniki

| Nazwa | Wartość | Jednostka | Źródło |
|---|---|---|---|
| Maks. prędkość wiatru (start i lądowanie) | 12 | m/s | bsp-4t.md (spec., przypis) |
| Wiatr stały – zakres w symulatorze | ILUSTRACYJNE | m/s | – |
| Podmuchy – amplituda, okres, widmo | ILUSTRACYJNE | m/s, s | – |
| Siła wiatru na drona (opór) | ILUSTRACYJNE | – | brak danych aerodynamicznych |
| Dryf w ATTI | wynik modelu wiatru | – | tryby-lotu.md; instr. s. 25 (jakościowo) |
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
| Próg „silny GNSS” (zdjęcie limitu wysokości) | siła ≥ 2 (skala nieznana) | – | tryby-lotu.md; instr. s. 17 |
| Progi stanów SPRAWNY/ZDEGRADOWANY/NIEDOSTĘPNY z otoczenia | ILUSTRACYJNE (poza progami światła wyżej) | – | – |
| Zasięg łącza (CE) | 12 | km | bsp-4t.md (spec.) – model jakości łącza ILUSTRACYJNE |
| Czas od utraty łącza do reakcji drona | do uzupełnienia | s | tryby-lotu.md |
| Temperatura pracy | −10 … 40 | °C | bsp-4t.md (spec.; instr. s. 3) |

### 7.3. Limity, RTH, lądowanie

| Nazwa | Wartość | Jednostka | Źródło |
|---|---|---|---|
| Maks. wysokość / odległość (domyślne) | do uzupełnienia (ustawialne) | m | tryby-lotu.md; instr. s. 16 |
| Limit wysokości, słaby GNSS, dobre światło | 60 | m od startu | tryby-lotu.md; instr. s. 17 |
| Limit wysokości, słaby GNSS, słabe światło, podczerwień 3D działa | 3 | m nad ziemią | tryby-lotu.md; instr. s. 17 |
| Limit wysokości, słaby GNSS, słabe światło, podczerwień 3D nie działa | 60 | m od startu | tryby-lotu.md; instr. s. 17 |
| Bez GNSS – nie latać wyżej niż | 30 | m nad ziemią | tryby-lotu.md; instr. s. 37 |
| Ostrzeżenie HUD – wysokość | 120 | m nad startem | komunikaty.md; podstawa prawna do uzupełnienia (przepisy.md) |
| Wysokość RTH domyślna | 100 | m | tryby-lotu.md; instr. s. 37 |
| Zakres wysokości RTH | do uzupełnienia | m | tryby-lotu.md |
| Progi odległości RTH | 5 / 50 | m | tryby-lotu.md; instr. s. 40–41, 43 |
| Cofanie po trasie przelotu (utrata sygnału, złe warunki) | 50 | m | tryby-lotu.md; instr. s. 40 |
| Prędkość przelotu RTH | do uzupełnienia → ILUSTRACYJNE | m/s | – |
| „Low Battery RTH” niewyświetlany bliżej niż | 5 | m (poziomo) | komunikaty.md; instr. s. 102 |
| Lądowanie precyzyjne – pionowe wznoszenie po starcie | ≥ 7 | m | start-ladowanie.md; instr. s. 44 |
| Ochrona przy lądowaniu (ręcznie) – gaz w dół | ≥ 5 | s | start-ladowanie.md; instr. s. 49 |
| Ochrona przy lądowaniu (RTH, nie działa) – komunikat na wysokości | 0,5 | m | start-ladowanie.md; instr. s. 44 |
| … potwierdzenie gazem w dół | 1 | s | start-ladowanie.md; instr. s. 44 |
| Wysokość zawisu ochrony przy lądowaniu | do uzupełnienia | m | start-ladowanie.md |
| Pauza lotu z APAS – zawis | 3 | s | tryby-lotu.md; instr. s. 48 |
| Odliczanie w strefie GEO | 100 | s | tryby-lotu.md; instr. s. 13–14 |
| Próg wysokości przyziemienia | 0,3 | m | ILUSTRACYJNE (`LAND_ALT` w 1.0.0) |
| Próg gazu: start / lądowanie | 0,5 / −0,5 | – | ILUSTRACYJNE (1.0.0) |
| Czas przytrzymania gazu do zatrzymania silników | do uzupełnienia → ILUSTRACYJNE | s | start-ladowanie.md |
| Twarde lądowanie / rozbicie – prędkość przyziemienia | do uzupełnienia → ILUSTRACYJNE | m/s | start-ladowanie.md |
| Efekt przypowierzchniowy – zasięg, siła | do uzupełnienia → ILUSTRACYJNE | m, – | start-ladowanie.md |
| Kolizja z przeszkodą – próg rozbicia | ILUSTRACYJNE | m/s | – |

### 7.4. Bateria

| Nazwa | Wartość | Jednostka | Źródło |
|---|---|---|---|
| Pojemność / energia | 6741 / 99,5 | mAh / Wh | bsp-4t.md (spec.) |
| Napięcie nominalne / maks. | 14,76 / 17,0 | V | bsp-4t.md (spec.) |
| Ogniwa | Li-ion 4S | – | bsp-4t.md (spec.) |
| Maks. czas lotu / zawisu (bez wiatru) | 49 / 42 | min | bsp-4t.md (spec.) – do kalibracji modelu zużycia |
| Model zużycia (moc w funkcji prędkości, wiatru, wznoszenia) | ILUSTRACYJNE (kalibrowany do 49/42 min) | W | – |
| Krzywa napięcie(SOC) | ILUSTRACYJNE | V | – |
| Próg niski / krytyczny (domyślny) | ILUSTRACYJNE (ustawialne) | % | bsp-4t.md – brak w źródłach |
| Rezerwa na powrót / na zejście | wyliczana z modelu zużycia | % | tryby-lotu.md; instr. s. 39 (zasada) |
| Bateria nie działa poniżej | −10 | °C | bsp-4t.md; instr. s. 31 |
| Spadek pojemności w niskiej temperaturze | ILUSTRACYJNE (jakościowo: instr. s. 31–32) | %/°C | bsp-4t.md |
| Nagrzewanie baterii w locie / zawisie | ILUSTRACYJNE (jakościowo: instr. s. 31) | °C/s | bsp-4t.md |
| Hibernacja (bezczynność) | < 10 | % | bsp-4t.md; instr. s. 32 – poza lotem, bez znaczenia dla fizyki |

---

## 8. Plan implementacji (kolejność zależności)

- **P1** – Szkielet potoku: typy danych, szyna zdarzeń, dziennik, generator z ziarnem i kolejka poleceń, bez zmiany obecnego zachowania lotu.
- **P2** – Ustawienia i tryby F/N/S (T/A, domyślnie A) zamiast C/N/S, z przełącznikiem trybów na ekranie.
- **P3** – Wejście: RC-N1 tylko drążki i gimbal, zoom i przyciski na ekranie, kreator mapowania pada (spusty → zoom).
- **P4** – Otoczenie: wiatr stały z podmuchami, światło, GNSS, łącze, temperatura, kompas, widoczność.
- **P5** – Czujniki ze stanem sprawności i nadpisaniem zewnętrznym oraz wybór źródła pozycji GNSS → wizja → ATTI.
- **P6** – Regulator trybów A/N/S/T i dynamika z wiatrem (dryf w ATTI, tryb niskiej prędkości UE).
- **P7** – Ziemia i kolizje: CSC, start i lądowanie, ochrona przy lądowaniu, efekt przypowierzchniowy, twarde lądowanie i rozbicie, zderzenia z przeszkodami.
- **P8** – Bateria: zużycie, temperatura, progi ustawialne, rezerwy na powrót i zejście, przycisk „wymiana baterii” po wylądowaniu z rozładowaną baterią.
- **P9** – Maszyna stanów i zadania automatyczne: RTH, autolądowanie, lądowanie wymuszone, pauza lotu, akcje po utracie sygnału, limity wysokości i odległości, unikanie przeszkód w N.
- **P10** – Reguły komunikatów z komunikaty.md (PL, ze statusem) i ekran telemetrii 4T.
- **P11** – Transport (BroadcastChannel za interfejsem) i panel instruktora z poleceniami pojedynczymi.
- **P12** – Katalog sytuacji awaryjnych, „Samokształcenie” z ziarnem i omówienie po locie.

---

## 9. Rozbieżności z docs/wiedza

1. **Tryby w kodzie** – kod 1.0.0 ma C/N/S; decyzja z 21.11.2026: F/N/S (T/A). `CLAUDE.md` opisuje tryby-lotu.md jako „tryby A/N/S” – nieaktualne wobec decyzji (powinno być F/N/S z T/A). Nie zmieniałem `CLAUDE.md`.
2. **Zoom** – decyzja w decyzje.md (21.11.2026, wpis 1): pilot USB obsługuje drążki, gimbal **i zoom** (sposób do ustalenia). Polecenie P0: RC-N1 tylko drążki i gimbal, zoom na ekranie. Dokument przyjmuje wersję z P0; decyzje.md do aktualizacji po Twoim potwierdzeniu.
3. **Akcja po utracie sygnału „zawis / lądowanie”** – w decyzjach jest, w instrukcji tylko RTH (tryby-lotu.md). Zachowania zawis/lądowanie po utracie sygnału bez źródła.
4. **Kolejność źródeł pozycji GNSS → wizja** – instrukcja nie podaje priorytetu; dokładność zawisu z wizją (±0,1 m) jest lepsza niż z GNSS (±0,5 m), a wizja „pozycjonuje, gdy GNSS jest niedostępny lub słaby” (instr. s. 45). Kolejność z P0 przyjęta jako decyzja projektowa.
5. **Warunek ATTI** – instrukcja: wizja niedostępna **oraz** (GNSS słaby **lub** zakłócenia kompasu). Zakłócenia kompasu przy silnym GNSS i braku wizji też dają ATTI – źródło pozycji „GNSS” nie wystarcza, gdy kompas jest zakłócony. Uwzględnione w warstwie 5.
6. **„Lądowanie wymuszone”** – w źródłach są trzy różne mechanizmy: autolądowanie (niska bateria), półautomatyczne opadanie (GEO), lądowanie w ATTI przy Failsafe RTH. Dokument grupuje dwa ostatnie jako LĄDOWANIE_WYMUSZONE; sterowanie przez pilota w Failsafe/ATTI – do uzupełnienia.
7. **APAS w „Normal i Cine”** (instr. s. 48) – 4T nie ma trybu Cine; dokument przyjmuje APAS tylko w N (tryby-lotu.md).
8. **LiDAR** – instrukcja (s. 43) wspomina przedni LiDAR przy RTH, strona spec. go nie wymienia (bsp-4t.md). Model czujników nie zawiera LiDAR do czasu wyjaśnienia.
9. **Wiatr 12 m/s** – według spec. dotyczy startu i lądowania; brak danych o wpływie wiatru w locie i o odporności na podmuchy.
10. **Kategorie A1/A2/A3/STS** w katalogu awarii – [przepisy.md](wiedza/przepisy.md) ma tylko szkielet; przypisanie kategorii do sytuacji nie ma podstawy prawnej w bazie.
11. **Pad GameSir Nova 2 Lite** – brak w docs/wiedza (ani w zrodla.md); stąd wyłącznie kreator mapowania, bez wartości wpisanych na stałe.
12. **Gimbal 4T** – zakres sterowalny +70° vs limit programowy +35° (bsp-4t.md); kod używa +70°, `verified: false`.

## 10. Pytania do właściciela

1. Zoom: potwierdzasz, że RC-N1 nie steruje zoomem (tylko ekran i pad)? Mam zaktualizować wpis 1 w decyzje.md i dopisać decyzje z P0 (pad przez kreator, BroadcastChannel, wspólny katalog awarii)?
2. Skala jakości GNSS: instrukcja mówi o „sile ≥ 2” – jaką skalę przyjąć w symulatorze (np. 0–5 jak wskaźnik w aplikacji)? Masz źródło skali?
3. Domyślne progi baterii (niski / krytyczny) i domyślne maks. wysokość / odległość – podasz wartości ze źródła (aplikacja), czy przyjąć ILUSTRACYJNE?
4. Akcja po utracie sygnału „Zawis” i „Lądowanie”: jak ma się zachować dron (czas do reakcji, czy wraca do RTH)? Bez źródła będzie `ilustracyjne`.
5. Błąd krytyczny sterownika (CSC w locie, kontrolka „Solid red”) – ma być pozycją katalogu awarii?
6. Samokształcenie: losowanie przed startem (sytuacja w nieznanym momencie lotu) czy przycisk w locie (natychmiast lub z losowym opóźnieniem)?
7. Czy dopuścić kilka sytuacji z katalogu jednocześnie?
8. Skala trudności (1–3?) i kryteria oceny w omówieniu (np. czas reakcji) – Twoja decyzja czy źródło szkoleniowe?
9. Kategorie A1/A2/A3/STS-01/STS-02 dla sytuacji: przypisujesz Ty, czy najpierw uzupełniamy przepisy.md z tekstu rozporządzeń?
10. Tryb niskiej prędkości UE w T: zawsze włączony (symulujemy lot w UE), czy jako ustawienie?
