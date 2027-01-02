// „Sprawdź stanowisko” (02.01.2027, paczka kursowa): przycisk w grupie „Konto” (kurs.js), strona w src/stanowisko/.
// Wyniki lotów (01.01.2027, paczka kursowa): zapis sesji kursanta i kolejka do serwera (src/sim/wyniki.js) – po krokach
// klatki, w startSession i pagehide tuż przed końcem sesji; tryb zajęć na panelu dolnym i przy wyniku.
// Zajęcia (01.01.2027, paczka kursowa): stan z serwera (src/sim/zajecia.js) – blokada startu przez flightBlocked() i
// silniki, komunikat nad obrazem, blokada wskazówek całej grupy (HintsSwitch).
// Serwer kursowy, RC-N1 (01.01.2027): pilot USB domyślnym źródłem (src/input/source.js), „Zmień port”, wskazówka
// o podłączeniu pilota zamiast podpowiedzi rozruchu, konto na panelu dolnym (paczka kursowa).
// P17 etap 6 (31.12.2026): „Wskazówki” – tor na placu i mapie, podpowiedź u góry, przełącznik (przycisk, pole w panelu,
// klawisz N); logika w src/sim/hints.js, zapis w meta.exercise.ocena przez ExerciseSession.
// P12 część 1 (31.12.2026): ekran lotu według szkicu (hud.js, screenLogic.js), panel dolny chowany (M) i zamykany przy
// starcie, mapa placu (yardMap.js) i małe okno z drugim widokiem sceny – oba tylko w obszarze szkoleniowym.
// P17 etap 3: lista „Ćwiczenie” i zakładka ćwiczenia (src/training/, src/sim/exercisePanel.js); exerciseId, wariant i ocenaFn
// przez opcje sesji (ExerciseSession), uwagi instruktora w meta.exercise.ocena.
// P17 etap 4: miary oceny na żywo (ExerciseSession – opakowanie stepTick pętli, src/training/ocena.js), wynik w zakładce
// po ukończeniu toru, przyziemieniu albo rozbiciu; ocena instruktora (6 kryteriów) w meta.exercise.ocena.
// P17 etap 1 (05.12.2026): dziennik format 4 – suma SHA-256 pliku obiektów obszaru (meta.przeszkodySha256; liczona przed
// pierwszą sesją, także w obszarze testowym), świat kolizji ze wspólnej funkcji areaCollisionWorld (areaSelect.js).
// P17 etap 2: scena z plikiem obiektów obszaru (OBJECT_FILES), obszar szkoleniowy na liście, kamery z opisu obszaru.
// P5 (28.11.2026): scenariusze lotu z konsoli (__sim.scenariusz – src/scenarios/, poza SIM_PATHS): w trakcie scenariusza
// drążki i przełącznik z urządzeń pomijane (wejście z autopilotu scenariusza), gimbal, zoom i kamery – działają.
// P5 etap 4B: obszar 1 odblokowany (kolizje), komunikat o rozbiciu (src/sim/crashNotice.js), dziennik format 3 – rodzaj
// kontrolera (CONTROLLER_OF_SOURCE), sumy SHA-256 siatek obszaru, przyczyna końca sesji.
// P5 etap 3B: lista „Obszar”, napis źródła danych, komunikaty obszaru, areaId w dzienniku (src/sim/areaSelect.js).
// Symulator v1: wejście (bez zmian w src/input/) → sesja (SimLoop 120 Hz + gimbal na krok) → scena, kamery, HUD.
// P3 etap 3: wybór kategorii lotu i filtr profili, tryby F/N/S (A/N/S), pozycja F (klawisz T), polskie teksty.
// P3 etap 2: pętla rdzenia P1 (src/sim/core/loop.js) przez src/sim/session.js; zapis lotu automatyczny,
// dzienniki w pamięci karty – dostęp tylko z konsoli (__sim.logs, __sim.logJson(i)).
import * as THREE from 'three';
import { RCN1WebSerial } from '../input/rcn1-webserial.js';
import { GamepadSource } from '../input/gamepad.js';
import { KeyboardSource } from '../input/keyboard.js';
import { Calibration } from '../input/calibration.js';
import { ActionTracker, runActions } from '../input/actions.js';
import { padStatus, padHint } from '../input/padUi.js';
import { WizardPanel } from '../input/wizardPanel.js';
import { zeroState } from '../input/mapping.js';
import { combineInputs } from '../input/combine.js';
import { EngineGate } from '../input/engines.js';
import { LinkGuard } from '../input/linkLoss.js';
import { initialSource, portHint, releasePort } from '../input/source.js';
import { DroneSound, soundLoad, DEFAULT_VOLUME } from './sound.js';
import { stepRpm } from './motorSpin.js';
import { zoomOptics } from './optics.js';
import {
  PROFILES, SPEC_SOURCE, DEFAULT_F_POSITION, F_POSITIONS, FLIGHT_CATEGORIES, CATEGORY_LABELS,
  regulatorModes, profileOptions, resolveProfile,
} from '../profiles.js';
import { FlightSession, sessionStartOptions, CONTROLLER_OF_SOURCE } from './session.js';
import { handleSimKey, fPositionButtons, createSimActions } from './keys.js';
import { createWorld } from './scene.js';
import { AREAS, OBJECT_FILES, objectFilesSha256 } from '../areas/loader.js';
import {
  defaultAreaId, areaOptions, areaLabel, sourceNotice, resolveInitialArea, selectArea, msgLoading, msgDataMissing, areaCollisionWorld,
} from './areaSelect.js';
import { KURS, CourseAccount } from './kurs.js';
import { Zajecia } from './zajecia.js';
import { KolejkaWynikow, ZapisLotu, TEKSTY_WYNIKOW } from './wyniki.js';
import { createTerrainConsole } from './terrainConsole.js';
import { crashMessage } from './crashNotice.js';
import { CameraRig, configureCameras, CAMERA_LABELS } from './cameras.js';
import { Hud } from './hud.js';
import { YardMap } from './yardMap.js';
import {
  FlightTimer, panelClosedAfter, sideCollapsedAtStart, profileFor, fallbackText, migrateSettings, mapCoveredByHud, linkLostText, MINUS,
} from './screenLogic.js';
import { FixedStepClock } from './core/clock.js';
import { PHYS_HZ, MAX_FRAME_DT } from './flightModel.js';
import { ScenarioRun } from '../scenarios/autopilot.js';
import { findScenario, scenarioList } from '../scenarios/p5.js';
import { TRAINING_AREA_ID, exerciseById, exerciseOptions, resolveExercise, cwiczeniaSha256 } from '../training/cwiczenia.js';
import { ExerciseSession } from '../training/sesja.js';
import { renderExercisePanel, renderExerciseResult, renderGrades, WYNIK_TEKSTY } from './exercisePanel.js';
import { TEKSTY as HINT_TEKSTY, HintThrottle, tekstPodpowiedzi, przebiegNakladki, geometriaNakladki, poPrzelocie1, opisWskazowek, podpowiedzUkryta } from './hints.js';

const $ = (id) => document.getElementById(id);

// ---------- ustawienia (localStorage, try/catch) ----------
const KEY = 'dron-sym.sim.v1';
const settings = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
})();
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* brak storage */
  }
};
settings.params ??= {};

// ---------- wejście ----------
// Ta sama kalibracja co na stronie testu wejścia; paczka kursowa – zawsze wartości domyślne, bez localStorage (decyzja z 02.01.2027).
const calibration = new Calibration(KURS ? { storage: null } : {});
const rc = new RCN1WebSerial({ calibration, mode: 'poll' });
const sources = { rc, gamepad: new GamepadSource(), keyboard: new KeyboardSource() };
let sourceName = initialSource(settings.source, RCN1WebSerial.supported);
// Silniki (P12, część 3): pad i pilot USB – rozruch drążkami (src/input/engines.js); klawiatura i scenariusze – bez.
const engines = new EngineGate();
// Rozłączenie kontrolera w locie (P12, część 4) – zawis do ponownego połączenia z drążkami na środku.
const link = new LinkGuard();
let rpm = 0; // obroty do obrazu i dźwięku (0…1)

// ---------- profil, model, gimbal ----------
// Kategoria lotu pochodzi wyłącznie z wyboru użytkownika (domyślnie otwarta); profil niedostępny w kategorii
// → pierwszy dostępny. Zapisany tryb C z 1.0.0 → N.
let category = FLIGHT_CATEGORIES.includes(settings.category) ? settings.category : 'otwarta';
// Zapisywany jest tylko profil wybrany przez użytkownika; bez wyboru domyślny zależy od obszaru (profileFor).
let storedProfile = PROFILES[settings.profile] ? settings.profile : null;
let profileId = profileFor({ stored: storedProfile, areaId: null, category });
settings.category = category;
if (storedProfile) settings.profile = storedProfile = profileId;
let fPosition = F_POSITIONS.includes(settings.fPosition) ? settings.fPosition : DEFAULT_F_POSITION;
// Pozycja przełącznika (F/N/S, A/N/S) NIE jest zapamiętywana ani przenoszona między sesjami: każda nowa sesja
// startuje w N (instr. s. 21; błąd z testu ręcznego 23.11.2026). Stare wartości w localStorage są usuwane i ignorowane.
delete settings.switchPos;
delete settings.mode;
if (migrateSettings(settings)) save(); // gimbal zawsze „rate” (P12, część 4)

// ---------- ziarno (poza rdzeniem – decyzja z 23.11.2026) ----------
const SEED_MAX = 4294967295;
function urlSeed() {
  const raw = new URLSearchParams(location.search).get('seed');
  if (raw === null) return null;
  const n = /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (Number.isInteger(n) && n >= 1 && n <= SEED_MAX) return n;
  console.warn(`Nieprawidłowe ziarno w adresie („seed=${raw}”) – dozwolone liczby całkowite od 1 do ${SEED_MAX}; użyto ziarna losowego.`);
  return null;
}
const fixedSeed = urlSeed();
function newSeed() {
  if (fixedSeed !== null) return fixedSeed;
  let v = 0;
  while (v === 0) v = crypto.getRandomValues(new Uint32Array(1))[0]; // 0 odrzucane (xorshift32)
  return v;
}
const nowIso = () => new Date().toISOString(); // savedAt – metadana poza symulacją

// ---------- sesja ----------
// Obszar (P5 etap 3B): `areaId` trafia do session.start przez `...o` → meta.exercise.areaId w dzienniku (bez zmian w session.js).
const session = new FlightSession({ profiles: PROFILES });
// Ćwiczenie (P17 etap 3): suma SHA-256 pliku ćwiczeń gotowa przed pierwszą sesją; wybór zapamiętany jak obszar.
const exercises = new ExerciseSession({ session, cwiczeniaSha256: await cwiczeniaSha256() });
settings.warianty ??= {};
exercises.wskazowki.pref = settings.hints !== false; // „Wskazówki” domyślnie włączone (decyzja z 31.12.2026)
const hintThrottle = new HintThrottle();
/** Narysowana nakładka: scena, ocena i przebieg – przebudowa tylko przy zmianie. */
let shownTrack = { world: null, ocena: null, pass: null };
/** Ćwiczenie i wariant dla bieżącego obszaru (poza obszarem szkoleniowym – lot swobodny). */
const currentExercise = () => resolveExercise({ areaId, exerciseId: settings.exercise, warianty: settings.warianty });
let areaId = defaultAreaId(); // ustawiany niżej, po wyborze i załadowaniu obszaru
/** Trwający scenariusz lotu (__sim.scenariusz): { scn, run, resolve, clock } albo null. */
let scenario = null;
let scenarioStarting = false; // nowa sesja na start scenariusza – bez przerywania go
let exerciseNumber = null; // numer ćwiczenia bieżącej sesji (pasek stanu i kafelek)
let wasLanded = true; // stan z poprzedniej klatki – start zamyka panel
/**
 * Nowa sesja; poprzednia (jeśli trwa) zamykana z przyczyną `przyczyna` (END_REASONS: 'reset' – przycisk,
 * 'zmiana-ustawien' – profil, kategoria, obszar). Format 3: rodzaj kontrolera i sumy SHA-256 siatek obszaru w nagłówku;
 * format 4: suma SHA-256 pliku obiektów obszaru (null – obszar bez pliku obiektów).
 */
function startSession(przyczyna = 'reset') {
  if (scenario && !scenarioStarting) abortScenario(przyczyna === 'reset' ? 'Reset' : 'zmiana ćwiczenia (profil, kategoria albo obszar)');
  results?.koniecSesji(session.loop, przyczyna); // przed zamknięciem: ocena i wskazówki jeszcze tej sesji
  exercises.start(
    sessionStartOptions({
      profileId,
      flightCategory: category,
      areaId,
      seed: newSeed(),
      fPosition,
      gimbalMode: 'rate',
      withAccessories: !!settings.accessories,
      params: settings.params[profileId],
      world: collisionWorld(),
      areaSha256: areaData ? areaData.sha256 : null,
      przeszkodySha256: OBJECT_SHA256[areaId] ?? null,
      controller: CONTROLLER_OF_SOURCE[sourceName],
    }),
    { savedAt: nowIso(), przyczyna },
    currentExercise(),
  );
  exerciseNumber = exerciseById(currentExercise().exerciseId)?.numer ?? null;
  wasLanded = true; // nowa sesja – dron na ziemi
  link.reset();
  engines.off(); // nowa sesja (reset, zmiana ustawień) – silniki wyłączone, od razu cisza
  rpm = 0;
  world.resetLabelLift(); // nowa sesja (reset, zmiana ustawień) – napis K6 od razu wyżej
  hintThrottle.reset();
  renderExercise();
}

// ---------- UI: zakładki i panel ćwiczenia ----------
let activeTab = 'exercise'; // pokazywana tylko przy wybranym ćwiczeniu
function renderTabs() {
  const has = currentExercise().exerciseId !== null;
  const tab = has ? activeTab : 'settings';
  $('tabs').hidden = !has;
  $('tab-settings').hidden = tab !== 'settings';
  $('tab-exercise').hidden = tab !== 'exercise';
  for (const t of ['settings', 'exercise']) {
    $(`tab-btn-${t}`).classList.toggle('on', t === tab);
    $(`tab-btn-${t}`).setAttribute('aria-selected', String(t === tab));
  }
  $('btn-open-exercise').disabled = !has; // zakładka istnieje tylko przy wybranym ćwiczeniu
}
/** Stan listy, panelu i pola uwag po nowej sesji. */
function renderExercise() {
  const e = currentExercise();
  $('exercise-select-wrap').hidden = areaId !== TRAINING_AREA_ID;
  $('exercise').value = e.exerciseId ?? '';
  renderExercisePanel($, e);
  $('exercise-notes').value = exercises.notes;
  renderGrades($, exercises.grades);
  renderResult();
  renderTabs();
}
/** Wynik oceny bieżącej sesji (odświeżany co 0,5 s – pętla klatek). */
function renderResult() {
  renderExerciseResult($, exercises.ocena, exercises.bladMiar, opisWskazowek({ wskazowki: exercises.wskazowki.used }));
}

// ---------- wskazówki (P17 etap 6) – tylko obraz; ćwiczenia 1–9 (exercises.ocena istnieje tylko w obszarze szkoleniowym) ----------
let shownHintButton = '';
function renderHintSwitch() {
  const on = exercises.wskazowki.wlaczone(exercises.ocena);
  const locked = exercises.wskazowki.blokada; // blokada instruktora (paczka kursowa)
  const available = exercises.ocena !== null && !locked;
  const key = `${on}|${available}|${locked}`;
  if (key === shownHintButton) return;
  shownHintButton = key;
  $('btn-hints').textContent = locked ? HINT_TEKSTY.zablokowaneKrotko : on ? HINT_TEKSTY.wlaczone : HINT_TEKSTY.wylaczone;
  $('btn-hints').title = locked ? HINT_TEKSTY.zablokowane : 'Wskazówki (N)';
  $('btn-hints').setAttribute('aria-pressed', String(on));
  $('btn-hints').disabled = !available;
  $('exercise-overlay').checked = on;
  $('exercise-overlay').disabled = !available;
  $('exercise-overlay').parentElement.title = locked ? HINT_TEKSTY.zablokowane : '';
}

/** Blokada wskazówek z serwera: od razu przed pierwszym startem sesji, inaczej od następnej (HintsSwitch). */
function syncHintLock() {
  if (!lessons) return;
  const sw = exercises.wskazowki;
  const was = sw.blokada;
  const beforeStart = model().landed && !session.loop.log.events.some((e) => e.type === 'lot.start');
  sw.ustawBlokade(lessons.blokadaWskazowek, beforeStart);
  if (sw.blokada !== was) hintThrottle.reset(); // tekst znika albo wraca od razu
}

/** Działa na ziemi i w locie, bez resetu; wybór zapamiętywany (poza przelotem 2 ćw. 9 – ten jest tylko dla sesji). */
function toggleHints() {
  if (exercises.ocena === null || exercises.wskazowki.blokada) return;
  const przelot2 = poPrzelocie1(exercises.ocena);
  exercises.wskazowki.toggle(exercises.ocena);
  if (!przelot2) {
    settings.hints = exercises.wskazowki.pref;
    save();
  }
  hintThrottle.reset(); // zmiana od kursanta widoczna od razu
  renderHintSwitch();
}

/** Tor bieżącego przebiegu na placu i mapie oraz podpowiedź; `zajete` – { rozlaczenie, rozruch }. */
function renderHints(m, t, zajete) {
  renderHintSwitch();
  const ocena = exercises.ocena;
  const pass = przebiegNakladki(ocena, exercises.wskazowki);
  if (shownTrack.world !== world || shownTrack.ocena !== ocena || shownTrack.pass !== pass) {
    shownTrack = { world, ocena, pass };
    const geometry = pass === null ? null : geometriaNakladki(ocena, pass);
    world.setTrack(geometry);
    yardMap.setTrack(geometry);
  }
  const text = hintThrottle.update(tekstPodpowiedzi(ocena, m, exercises.wskazowki), t);
  const el = $('wskazowka');
  if (el.textContent !== text) el.textContent = text;
  // zamknięte zajęcia: na ziemi komunikat zamiast podpowiedzi; trwający lot bez zmian
  el.hidden = (lessonClosed() && (m.landed || m.crash !== null)) || podpowiedzUkryta(text, zajete);
}
/**
 * Świat kolizji (P5 etap 4A, P17 etap 1): obszar testowy – domyślny w rdzeniu (null); obszar z danych – teren, wyrównanie
 * pod lądowiskiem, płaszczyzna za kwadratem i obiekty z NMPT − NMT; obszar szkoleniowy – pachołki z pliku obiektów.
 * Wspólna funkcja areaCollisionWorld (ta sama co przy odtwarzaniu w Node), budowana raz na obszar i dane.
 */
let collisionCache = null;
function collisionWorld() {
  if (collisionCache?.areaId !== areaId || collisionCache?.data !== areaData) {
    collisionCache = { areaId, data: areaData, world: areaCollisionWorld(areaId, areaData) };
  }
  return collisionCache.world;
}
const model = () => session.loop.model;

// ---------- obszar: wybór, ładowanie, komunikaty, napis źródła ----------
// Pierwszeństwo przy starcie strony: parametr adresu ?obszar=… (skrót dewelopera, NIE zmienia zapisu) → localStorage
// (settings.area) → obszar testowy. Zmiana listy „Obszar” – tylko na ziemi, z resetem i nową sesją; zapis w localStorage.
// Obszar z danych: scena z NMT / NMPT / ortofotomapy (loader.js); od P5 etapu 4B lot z kolizjami (blokada „w przygotowaniu”
// usunięta). Brak plików danych albo niezgodna suma SHA-256 → komunikat (z poleceniem przygotowania danych) i powrót do
// obszaru testowego na liście. Element `area-notice` (pod kursem i kompasem) – komunikat o rozbiciu (frame).
const msgLoadingEl = $('area-loading');
const msgNotice = $('area-notice');
const msgError = $('area-error');
function showMsg(el, text) {
  el.textContent = text;
  el.hidden = false;
}
let areaLoading = false; // trwa ładowanie danych obszaru – lot zablokowany, listy wyłączone
// Paczka kursowa: lot tylko przy otwartych zajęciach (instruktor – zawsze). Listy i ustawienia działają bez zmian.
const lessons = KURS ? new Zajecia() : null;
const lessonClosed = () => lessons !== null && !lessons.wolnoStartowac;
const flightBlocked = () => areaLoading || lessonClosed();
// Wyniki lotów kursanta (src/sim/wyniki.js): tylko szkolenie z wynikami; kolejka w localStorage, wysyłka tylko na ziemi.
function browserStorage() {
  try {
    return localStorage;
  } catch {
    return null; // zablokowany – wyniki tylko w pamięci karty, z komunikatem
  }
}
const queue = lessons && new KolejkaWynikow({ storage: browserStorage(), naZiemi: () => session.canChangeExercise() });
const results = lessons && new ZapisLotu({ kolejka: queue, zajecia: lessons, cwiczenia: exercises });
function applyAreaMessages(sel) {
  msgError.hidden = true;
  if (sel.message) {
    console.error(sel.error);
    showMsg(msgError, sel.message);
  }
  if (sel.data) console.info(`Obszar „${areaLabel(sel.id)}”: sumy SHA-256 siatek (NMT 1 m, NMPT − NMT 1 m) zgodne z opisem – ${sel.data.sha256Ms.toFixed(0)} ms.`);
  $('area-source').textContent = sourceNotice(AREAS[areaId]);
}

/** Ładuje dane obszaru z informacją na ekranie; obszar testowy – bez ładowania. */
async function chooseArea(requestedId, currentId) {
  areaLoading = true;
  msgError.hidden = true;
  showMsg(msgLoadingEl, msgLoading(areaLabel(requestedId)));
  try {
    return await selectArea({ requestedId, currentId, canChange: session.canChangeExercise() });
  } finally {
    areaLoading = false;
    msgLoadingEl.hidden = true;
  }
}
/** Scena dla wyniku wyboru; błąd budowy sceny z danych = jak brak danych (powrót do obszaru testowego). */
function buildWorld(sel) {
  if (sel.data) {
    try {
      return { sel, world: createWorld(renderer, sel.data) };
    } catch (e) {
      return buildWorld({ changed: true, id: defaultAreaId(), data: null, error: e, message: msgDataMissing(areaLabel(sel.id), e) });
    }
  }
  return { sel, world: createWorld(renderer, null, OBJECT_FILES[sel.id].data) };
}

// ---------- scena ----------
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
// Sumy SHA-256 plików obiektów obszarów (format 4) – gotowe przed pierwszą sesją (także obszar testowy).
const OBJECT_SHA256 = await objectFilesSha256();
const initialArea = resolveInitialArea({ search: location.search, stored: settings.area });
for (const w of initialArea.warnings) console.warn(w);
let areaData = null;
let terrainCache = null; // __sim.terrain – tworzone przy pierwszym użyciu, zerowane przy zmianie obszaru
let world;
{
  const first = buildWorld(await chooseArea(initialArea.id, defaultAreaId()));
  world = first.world;
  areaId = first.sel.id;
  areaData = first.sel.data;
  if (initialArea.from !== 'adres') {
    settings.area = areaId; // skrót z adresu nie zmienia zapisanego wyboru; powrót do obszaru testowego – zapisany
    save();
  }
  profileId = profileFor({ stored: storedProfile, areaId, category });
  startSession();
  applyAreaMessages(first.sel);
}
const rig = new CameraRig();
/** Kamery wg obszaru (cameras.js): z danych – zasięg 4000 m, odstęp od powierzchni, obserwator; z opisu – `kamery`. */
function configureRig() {
  configureCameras(rig, { view: world.area, kamery: AREAS[areaId].kamery, domElement: canvas });
}
configureRig();
/** Podpisy pachołków: przełącznik tylko w obszarze szkoleniowym, domyślnie włączony; po każdej budowie sceny. */
function renderConeLabels() {
  const on = settings.coneLabels !== false;
  $('cone-labels-wrap').hidden = areaId !== TRAINING_AREA_ID;
  $('cone-labels').checked = on;
  world.setConeLabels(on);
}
renderConeLabels();
// pierwsze uruchomienie (brak zapisanego wyboru): „Gimbal (z drona)”
rig.mode = rig.modes.includes(settings.camera) ? settings.camera : 'fpv';
rig.setFov(PROFILES[profileId].fovDeg);
const hud = new Hud(document.body);
// Telemetria stoi tuż nad napisem źródła danych: jego wysokość (1 albo 2 linie, zależnie od obszaru i okna) w --source-h.
new ResizeObserver(() => $('ekran').style.setProperty('--source-h', `${$('area-source').offsetHeight}px`)).observe($('area-source'));

// ---------- mapa placu i małe okno z drugim widokiem (tylko obszar szkoleniowy) ----------
const stage = $('ekran');
const yardMap = new YardMap($('yard-map').querySelector('canvas'), OBJECT_FILES[TRAINING_AREA_ID].data);
/** Prostokąt małego okna w układzie renderera (piksele CSS, od lewego dolnego rogu) – placeInset. */
const inset = { shown: false, x: 0, y: 0, w: 0, h: 0 };
const size = { w: 1, h: 1 };

function resize() {
  size.w = Math.max(1, stage.clientWidth);
  size.h = Math.max(1, stage.clientHeight);
  renderer.setSize(size.w, size.h, false);
  rig.setAspect(size.w / size.h);
  coverMap();
  placeInset();
}

/** Położenie drugiego renderu pod ramką małego okna – także po otwarciu i zamknięciu paneli (#ekran się nie zmienia). */
function placeInset() {
  const el = $('pilot-window');
  inset.shown = !el.hidden && el.offsetWidth > 0;
  if (inset.shown) {
    inset.x = el.offsetLeft;
    inset.y = size.h - el.offsetTop - el.offsetHeight;
    inset.w = el.offsetWidth;
    inset.h = el.offsetHeight;
    rig.setInsetAspect(inset.w / inset.h);
  }
}

/** Mapa placu ukryta, gdy przy otwartym panelu bocznym telemetria by na nią zachodziła (sim.css: body.map-covered). */
function coverMap() {
  const open = !document.body.classList.contains('panel-collapsed') && !document.body.classList.contains('panel-closed');
  const side = open ? $('panel').offsetWidth : 0;
  document.body.classList.toggle('map-covered', mapCoveredByHud({ width: size.w, height: size.h, side, hudWidth: document.querySelector('.hud').offsetWidth }));
  yardMap.resize(); // po ponownym pokazaniu płótno trzeba przerysować
}

/** Po otwarciu i zamknięciu paneli: układ prawej kolumny i mapy, małe okno nad panelem dolnym. */
function relayout() {
  coverMap();
  placeInset();
  renderViews();
}

/** Mapa placu i małe okno: tylko w obszarze szkoleniowym; mapę można wyłączyć (domyślnie włączona). */
function renderYard() {
  const yard = areaId === TRAINING_AREA_ID;
  const map = settings.yardMap !== false;
  $('yard-map-wrap').hidden = !yard;
  $('yard-map-toggle').checked = map;
  $('yard-map').hidden = !yard || !map;
  $('pilot-window').hidden = !yard;
  resize();
}
renderYard();
// zmiana rozmiaru okna (panele go nie zmieniają); rysowanie od razu – zmiana rozmiaru czyści płótno
new ResizeObserver(() => {
  resize();
  renderViews();
}).observe(stage);
$('yard-map-toggle').addEventListener('change', (e) => {
  settings.yardMap = e.target.checked;
  save();
  renderYard();
  e.target.blur();
});

/** Obraz: kamera główna na całym ekranie i – w obszarze szkoleniowym – drugi render tej samej sceny w małym oknie. */
function renderViews() {
  renderer.render(world.scene, rig.active);
  if (!inset.shown) return;
  world.setConeLabels(false); // podpisy pachołków w małym oknie byłyby nieczytelnymi plamami
  renderer.shadowMap.autoUpdate = false; // mapa cieni z pierwszego renderu
  renderer.setScissorTest(true);
  renderer.setViewport(inset.x, inset.y, inset.w, inset.h);
  renderer.setScissor(inset.x, inset.y, inset.w, inset.h);
  renderer.render(world.scene, rig.insetCamera());
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, size.w, size.h);
  renderer.shadowMap.autoUpdate = true;
  world.setConeLabels(settings.coneLabels !== false);
}

// ---------- UI: wejście ----------
$('source').value = sourceName;
$('source').addEventListener('change', (e) => {
  sourceName = e.target.value;
  engines.off(); // zmiana źródła wejścia – silniki wyłączone (w locie następna klatka utrzymuje je włączone)
  link.reset();
  settings.source = sourceName;
  save();
  session.setController(CONTROLLER_OF_SOURCE[sourceName]); // format 3: wpis `settings` od następnego kroku
  renderInput();
});
$('btn-connect').addEventListener('click', async () => {
  try {
    await rc.requestAndConnect();
  } catch (e) {
    if (e?.name !== 'NotFoundError') console.warn(e);
  }
  renderInput();
});
// „Zmień port”: okno wyboru także przy połączonym pilocie, tylko na ziemi (start w czasie otwartego okna – bez zmiany).
$('btn-change-port').addEventListener('click', async () => {
  if (!session.canChangeExercise()) return;
  try {
    await rc.requestAndConnect({ allow: () => session.canChangeExercise() });
  } catch (e) {
    if (e?.name !== 'NotFoundError') console.warn(e);
  }
  renderInput();
});
$('btn-reconnect').addEventListener('click', async () => {
  try {
    await rc.reconnect();
  } catch (e) {
    rc.error = String(e?.message ?? e);
  }
  renderInput();
});
$('btn-disconnect').addEventListener('click', () => rc.disconnect().then(renderInput));
rc.addEventListener('state', renderInput);

// Podpowiedź pada jest generowana z mapowania (padHint – tylko numery elementów, bez identyfikatora urządzenia).
const HINTS = {
  rc: `Układ drążków: Mode 2. ${KURS ? '' : 'Kalibracja i odwracanie osi: strona testu wejścia. '}Powiększenie: klawisze Z / X albo przyciski ekranowe.`,
  keyboard:
    'W/S – gaz (throttle), A/D – obrót (yaw), ↑/↓ – pochylenie (pitch), ←/→ – przechylenie (roll), R/F – gimbal w górę / w dół, Z/X – powiększenie (przybliż / oddal), 1/2/3 – tryb F/N/S (Mini4: A/N/S), T – pozycja F: T/A. M – panel, N – wskazówki.',
};
$('port-hint').textContent = portHint(navigator.userAgentData?.platform ?? navigator.platform);
const hintText = () => (sourceName === 'gamepad' ? padHint(sources.gamepad.mapping, sources.gamepad.connected) : HINTS[sourceName]);

function renderInput() {
  $('rc-controls').hidden = sourceName !== 'rc';
  $('port-hint').hidden = sourceName !== 'rc';
  renderPortButton();
  $('input-hint').textContent = hintText();
  $('pad-controls').hidden = sourceName !== 'gamepad';
  const el = $('input-status');
  let text;
  let cls = '';
  if (sourceName === 'rc') {
    if (!RCN1WebSerial.supported) {
      text = 'Web Serial niedostępne (Chrome/Edge)';
      cls = 'bad';
    } else {
      const map = { idle: 'niepołączony', connecting: 'łączenie…', connected: 'połączony', disconnected: 'rozłączony', error: 'błąd' };
      text = map[rc.state] + (rc.error ? ` – ${rc.error}` : '');
      cls = rc.connected ? 'ok' : rc.state === 'idle' ? '' : 'bad';
      if (rc.connected && rc.noData) {
        text = 'połączony, brak danych z drążków – wybierz drugi port';
        cls = 'bad';
      }
    }
    // w trakcie próby ponownego połączenia „Połącz” i „Rozłącz” działają (przerywają ją)
    $('btn-connect').disabled = !RCN1WebSerial.supported || (rc.state === 'connecting' && !rc.auto);
    $('btn-reconnect').disabled = !rc.port || rc.connected || rc.state === 'connecting';
    $('btn-disconnect').disabled = !(rc.connected || rc.state === 'connecting');
  } else if (sourceName === 'gamepad') {
    ({ text, cls } = padStatus(sources.gamepad, GamepadSource.supported));
  } else {
    text = 'klawiatura aktywna';
    cls = 'ok';
  }
  el.textContent = text;
  el.className = `status ${cls}`;
}

/** „Zmień port” – tylko na ziemi (stan odświeża też renderLocks). */
function renderPortButton() {
  const flying = !session.canChangeExercise();
  $('btn-change-port').disabled = flying || !RCN1WebSerial.supported || (rc.state === 'connecting' && !rc.auto);
  $('btn-change-port').title = flying ? 'Zmiana portu tylko na ziemi' : '';
}

// Kreator mapowania pada: okno w panelu wejścia; jedna logika (src/input/padUi.js) także na stronie testu wejścia.
const padPanel = new WizardPanel({ root: $('pad-controls'), gamepad: sources.gamepad, now: nowIso, onChange: renderInput });

// ---------- UI: obszar, kategoria i profil ----------
for (const e of exerciseOptions()) {
  const o = new Option(e.text, e.value);
  o.disabled = e.disabled;
  $('exercise').append(o);
}
$('exercise').value = currentExercise().exerciseId ?? '';
$('exercise').addEventListener('change', (e) => applyTraining(() => {
  settings.exercise = e.target.value || null;
  activeTab = 'exercise';
}));
$('variant').addEventListener('change', (e) => applyTraining(() => {
  settings.warianty[currentExercise().exerciseId] = e.target.value;
}));
for (const [id, type] of [['btn-hints', 'click'], ['exercise-overlay', 'change']]) {
  $(id).addEventListener(type, (e) => {
    toggleHints();
    e.currentTarget.blur(); // klawisze wracają do sterowania
  });
}
for (const t of ['settings', 'exercise']) {
  $(`tab-btn-${t}`).addEventListener('click', () => {
    activeTab = t;
    $('exercise-notes').blur();
    renderTabs();
  });
}
// Uwagi instruktora: w polu klawisze nie sterują dronem ani nie wywołują skrótów (isTyping – tu i w KeyboardSource);
// Esc i kliknięcie w scenę oddają klawisze scenie (kamera obserwatora blokuje domyślne zdjęcie fokusu – stąd blur()).
$('exercise-notes').addEventListener('input', (e) => exercises.setNotes(e.target.value));
$('exercise-grades').addEventListener('change', (e) => {
  if (e.target.dataset.kryterium) exercises.setGrade(e.target.dataset.kryterium, e.target.value);
});
$('exercise-notes').addEventListener('keydown', (e) => {
  if (e.code === 'Escape') e.target.blur();
});
$('view').addEventListener('pointerdown', () => document.activeElement?.blur?.(), { capture: true });

for (const a of areaOptions()) {
  const o = document.createElement('option');
  o.value = a.id;
  o.textContent = a.text;
  $('area').append(o);
}
$('area').value = areaId;
$('area').addEventListener('change', (e) => applyArea(e.target.value));
// Podpisy pachołków – tylko obraz: także w locie, bez nowej sesji i bez wpisu w dzienniku.
$('cone-labels').addEventListener('change', (e) => {
  settings.coneLabels = e.target.checked;
  save();
  renderConeLabels();
  e.target.blur(); // klawisze wracają do sterowania
});

for (const c of FLIGHT_CATEGORIES) {
  const o = document.createElement('option');
  o.value = c;
  o.textContent = CATEGORY_LABELS[c];
  $('category').append(o);
}
$('category').value = category;
$('category').addEventListener('change', (e) => applyExercise(e.target.value, profileId));

// Niedostępne profile wyszarzone, z przyczyną w etykiecie (profileAvailability).
function renderProfileOptions() {
  const sel = $('profile');
  sel.innerHTML = '';
  for (const p of profileOptions(category)) {
    const o = document.createElement('option');
    o.value = p.id;
    o.textContent = p.text;
    o.disabled = !p.available;
    sel.append(o);
  }
  sel.value = profileId;
}
renderProfileOptions();
$('profile').addEventListener('change', (e) => applyExercise(category, e.target.value));
$('accessories').checked = !!settings.accessories;
// Przyciski trybów: F / N / S („4T”) albo A / N / S („Mini4”) z pozycji przełącznika profilu.
let shownControls = '';
/** Odświeża przyciski, gdy stan sesji (przełącznik, pozycja F) różni się od pokazanego – po każdej klatce. */
function syncControls() {
  const c = `${session.loop.switchPos}|${session.loop.fPosition}|${profileId}`;
  if (c !== shownControls) renderModeButtons();
}
function renderModeButtons() {
  shownControls = `${session.loop.switchPos}|${session.loop.fPosition}|${profileId}`;
  [...$('modes').children].forEach((b, i) => {
    b.dataset.mode = PROFILES[profileId].modes[i];
    b.textContent = b.dataset.mode;
    b.classList.toggle('on', b.dataset.mode === session.loop.switchPos); // stan z sesji, nie z osobnej zmiennej
  });
  $('fpos-wrap').hidden = !PROFILES[profileId].modes.includes('F'); // pozycja F tylko w „4T”
  // T/A tylko przy przełączniku w F: w N / S przyciski nieaktywne i niepodświetlone (stan z sesji)
  const fb = fPositionButtons(session.loop.switchPos, session.loop.fPosition);
  for (const b of $('fpos').children) {
    b.disabled = !fb.active;
    b.classList.toggle('on', fb.on[b.dataset.fpos]);
  }
  $('fpos-note').hidden = !fb.noteVisible;
}

// Paczka kursowa: konto, „Wyloguj”, „Sprawdź stanowisko” i „Panel instruktora” na panelu dolnym (elementy wstawia vite.kurs.config.js).
const account = KURS ? new CourseAccount($, {
  canLogout: () => session.canChangeExercise(),
  beforeLogout: () => {
    results.koniecSesji(session.loop, 'zamkniecie-karty'); // wylogowanie opuszcza stronę – pagehide nic już nie dopisze
    return queue.wyslijPrzedWylogowaniem();
  },
  beforeStation: () => releasePort(rc),
}) : null;

// Kategorię, obszar i profil zmienia się tylko na ziemi: w locie wszystkie trzy listy zablokowane
// (obszar także na czas ładowania danych).
let shownLocked = null;
function renderLocks() {
  const locked = !session.canChangeExercise();
  shownLocked = locked;
  $('category').disabled = locked;
  $('profile').disabled = locked;
  $('area').disabled = locked || areaLoading;
  $('exercise').disabled = locked || areaLoading;
  $('variant').disabled = locked || areaLoading;
  $('exercise-lock').hidden = !locked;
  account?.setLocked(locked);
  renderPortButton();
  // tłumaczenie robocze (komunikaty.md): w obszarze szkoleniowym także „ćwiczenie”
  $('exercise-lock').textContent = areaId === TRAINING_AREA_ID
    ? 'Kategorię, obszar, ćwiczenie i profil można zmienić tylko na ziemi (zmiana = reset na punkt startu).'
    : 'Kategorię, obszar i profil można zmienić tylko na ziemi (zmiana = reset na punkt startu).';
}
$('accessories').addEventListener('change', (e) => {
  session.loop.setAccessories(e.target.checked); // od następnego kroku
  settings.accessories = e.target.checked;
  save();
  renderSpec();
});

/**
 * Zmiana obszaru – tylko na ziemi (jak kategoria i profil). Ładuje dane, przeładowuje scenę (stara zwolniona),
 * zapisuje wybór w localStorage, zaczyna nową sesję (reset na punkt startu). Brak plików danych → komunikat
 * i obszar testowy na liście. Parametr adresu ?obszar=… po zmianie listy znika z adresu (żeby nie wracał po odświeżeniu).
 */
async function applyArea(requestedId) {
  if (areaLoading || !session.canChangeExercise() || requestedId === areaId) {
    $('area').value = areaId; // w locie, w trakcie ładowania albo ten sam obszar – bez zmiany
    renderLocks();
    return;
  }
  $('area').disabled = true;
  $('category').disabled = true;
  $('profile').disabled = true;
  $('exercise').disabled = true;
  $('variant').disabled = true;
  const r = buildWorld(await chooseArea(requestedId, areaId));
  const old = world;
  world = r.world;
  old.dispose();
  areaId = r.sel.id;
  areaData = r.sel.data;
  terrainCache = null;
  activeTab = 'settings'; // zmiana obszaru – zostajemy przy liście, także z zapamiętanym ćwiczeniem
  settings.area = areaId;
  save();
  if (new URLSearchParams(location.search).has('obszar')) {
    const u = new URL(location.href);
    u.searchParams.delete('obszar');
    history.replaceState(null, '', u);
  }
  $('area').value = areaId;
  configureRig();
  renderConeLabels();
  renderYard();
  renderCamera(); // kamera obserwatora znika z obszaru testowego (jeśli była aktywna → pościgowa)
  const nextProfile = profileFor({ stored: storedProfile, areaId, category });
  const profileChanged = nextProfile !== profileId;
  profileId = nextProfile;
  startSession('zmiana-ustawien'); // zamyka poprzednią sesję, nowa sesja = reset na punkt startu
  rig.snap();
  applyAreaMessages(r.sel);
  if (profileChanged) renderProfile();
  renderModeButtons();
  renderLocks();
}

/** Zmiana ćwiczenia lub wariantu – tylko na ziemi; nowa sesja (poprzednia zamknięta ze swoim ćwiczeniem). */
function applyTraining(change) {
  if (areaLoading || !session.canChangeExercise()) {
    renderExercise(); // w locie – bez zmiany
    renderLocks();
    return;
  }
  change(); // tylko ustawienia – stara sesja ma już swoje exerciseId i funkcję oceny
  save();
  startSession('zmiana-ustawien');
  rig.snap();
  renderModeButtons();
  renderLocks();
}

/**
 * Zmiana kategorii lub profilu – tylko na ziemi. Profil niedostępny w nowej kategorii → pierwszy dostępny.
 * Zmiana = reset na punkt startu i nowa sesja (poprzednia zamknięta).
 */
function applyExercise(newCategory, newProfileId) {
  const chosen = storedProfile !== null || newProfileId !== profileId; // wybór z listy „Profil” (teraz albo wcześniej)
  const id = chosen ? resolveProfile(newProfileId, newCategory) : profileFor({ stored: null, areaId, category: newCategory });
  if (!session.canChangeExercise() || id === null) {
    $('category').value = category; // w locie – bez zmiany
    $('profile').value = profileId;
    renderLocks();
    return;
  }
  category = newCategory;
  profileId = id;
  settings.category = category;
  if (chosen) settings.profile = storedProfile = id;
  save();
  $('category').value = category;
  startSession('zmiana-ustawien'); // zamyka poprzednią sesję, nowa sesja = reset na punkt startu
  rig.snap();
  renderModeButtons();
  renderLocks();
  renderProfile();
}

/** Wszystko, co zależy od profilu (po rozpoczęciu jego sesji). */
function renderProfile() {
  renderProfileOptions();
  rig.setFov(PROFILES[profileId].fovDeg);
  renderSpec();
  renderParams();
}

// Pozycja F (T / A) – na ziemi i w locie (decyzja z 23.11.2026); zmiana obowiązuje od następnego kroku.
function showFResult(r) {
  if (r.ok) {
    fPosition = r.position;
    settings.fPosition = fPosition;
    save();
    renderModeButtons();
  }
}
for (const b of $('fpos').children) b.addEventListener('click', () => { if (!scenario) showFResult(session.setFPosition(b.dataset.fpos)); });

function renderSpec() {
  const p = PROFILES[profileId];
  const L = model().limits;
  const MODES = regulatorModes(p);
  const fmtMode = (t) => MODES.map((m) => `${m}:${t[m] ?? '—'}`).join(' ');
  $('acc-wrap').hidden = !p.accessoryLimits;
  const v = (k) => (p.verified[k] ? '' : ' class="unv"');
  const h = (x) => (x === null ? '—' : typeof x === 'number' ? x : `${x.forward}/${x.backward}/${x.sideways}`);
  $('spec').innerHTML = `
    <dt>wznoszenie</dt><dd${v('ascent')}>${fmtMode(p.ascent)} m/s</dd>
    <dt>opadanie</dt><dd${v('descent')}>${fmtMode(p.descent)} m/s</dd>
    <dt>poziomo</dt><dd${v('horizontal')}>${MODES.map((m) => `${m}:${h(p.horizontal[m])}`).join(' ')} m/s</dd>
    <dt>teraz (${model().mode})</dt><dd>${L.forward}/${L.backward}/${L.sideways} ↑${L.up} ↓${L.down} m/s</dd>
    <dt>max pochylenie</dt><dd${v('maxTiltDeg')}>${p.maxTiltDeg}°</dd>
    <dt>gimbal</dt><dd${v('gimbalTilt')}>${String(p.gimbalTilt[0]).replace('-', MINUS)}…${p.gimbalTilt[1]}°, ${p.gimbalRateDeg}°/s</dd>
    <dt>FOV</dt><dd${v('fovDeg')}>${p.fovDeg}°</dd>
    <dt>wiatr</dt><dd${v('maxWind')}>${p.maxWind} m/s</dd>`;
  const fallback = fallbackText(model().mode, L.fallback);
  $('spec-fallback').textContent = fallback;
  $('spec-fallback').hidden = !fallback;
  const notes = Object.values(p.notes);
  $('spec-notes').innerHTML =
    `<span class="muted">Źródło: ${SPEC_SOURCE}. Poziomo: przód/tył/bok. Żółte = verified: false.</span>` +
    (notes.length ? `<br>${notes.map((n) => `• ${n}`).join('<br>')}` : '');
}

// ---------- UI: tryb, kamera, gimbal ----------
// Klawisze 1 / 2 / 3, T, C i przyciski pada (switch1 / switch2 / switch3, fPosition, camera) wykonują te same akcje
// (createSimActions) – te same polecenia pętli i te same reguły, więc odtwarzają się z dziennika (P4 etap 2).
// Przyciski odświeża pętla po kroku, w którym zmiana obowiązuje (frame → syncControls).
const actions = createSimActions({ session, getModes: () => PROFILES[profileId].modes, nextCamera, onFResult: showFResult });
// W trakcie scenariusza przełącznik i pozycję F ustawia tylko scenariusz (tymi samymi wywołaniami – actions.setSwitch).
const unlessScenario = (f) => (...a) => { if (!scenario) f(...a); };
const setSwitch = unlessScenario(actions.setSwitch);
const toggleFPosition = unlessScenario(actions.fPosition);
const switchAt = (i) => unlessScenario(actions[`switch${i + 1}`]);
const cameraOnlyActions = { camera: actions.camera }; // pad w trakcie scenariusza – tylko kamera
for (const b of $('modes').children) b.addEventListener('click', () => setSwitch(b.dataset.mode));

function renderCamera() {
  $('btn-camera').textContent = `Kamera: ${CAMERA_LABELS[rig.mode]} ›`;
  // podpis małego okna zgodny z tym, co w nim widać (rig.insetCamera)
  $('pilot-window-label').textContent = rig.mode === 'pilot' ? 'Widok z gimbala' : 'Widok pilota z ziemi';
}
function nextCamera() {
  rig.next();
  rig.snap();
  settings.camera = rig.mode;
  save();
  renderCamera();
}
$('btn-camera').addEventListener('click', nextCamera);

// ---------- UI: parametry ilustracyjne ----------
const PARAM_DEFS = [
  ['yawRateDeg', 'yawRate [°/s]', 5, 1],
  ['tauAccel', 'τ rozpędzania [s]', 0.05, 0.01],
  ['tauBrake', 'τ hamowania [s]', 0.05, 0.01],
  ['tauYaw', 'τ obrotu [s]', 0.01, 0.01],
  ['tauTilt', 'τ pochylenia [s]', 0.01, 0.01],
];
function renderParams(values = { ...model().params, ...(settings.params[profileId] ?? {}) }) {
  const box = $('params');
  box.innerHTML = '';
  for (const [k, label, step, min] of PARAM_DEFS) {
    const l = document.createElement('label');
    l.textContent = label;
    const i = document.createElement('input');
    i.type = 'number';
    i.step = step;
    i.min = min;
    i.value = values[k];
    i.addEventListener('change', () => {
      const v = Number(i.value);
      if (!(v >= min)) {
        i.value = settings.params[profileId]?.[k] ?? model().params[k];
        return;
      }
      session.loop.setParams({ [k]: v }); // od następnego kroku
      (settings.params[profileId] ??= {})[k] = v;
      save();
    });
    box.append(l, i);
  }
}
$('btn-params-reset').addEventListener('click', () => {
  delete settings.params[profileId];
  save();
  session.loop.setParams({ ...PROFILES[profileId].params });
  renderParams({ ...PROFILES[profileId].params });
});

// ---------- powiększenie: przyciski ekranowe „+” / „−” (przytrzymanie = ciągły zoom, bez „1×”) ----------
let screenZoom = 0;
for (const b of $('zoom-buttons').children) {
  const v = Number(b.dataset.zoom);
  b.addEventListener('pointerdown', (e) => {
    screenZoom = v;
    b.setPointerCapture?.(e.pointerId);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => { if (screenZoom === v) screenZoom = 0; });
}
addEventListener('blur', () => { screenZoom = 0; });

// ---------- dźwięk (P12, część 3) – tylko prezentacja ----------
const sound = new DroneSound();
// przeglądarka pozwala na dźwięk dopiero po kliknięciu albo klawiszu (przycisk pada się nie liczy)
for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => sound.unlock(), { capture: true });
let volume = Number.isFinite(settings.volume) ? Math.min(100, Math.max(0, settings.volume)) : DEFAULT_VOLUME;
$('volume').value = String(volume);
$('volume').addEventListener('input', (e) => {
  volume = Number(e.target.value);
  settings.volume = volume;
  save();
});
$('volume').addEventListener('change', (e) => e.target.blur()); // klawisze wracają do sterowania

// ---------- reset, panel, klawisze ----------
function reset() {
  startSession('reset'); // zamyka sesję (dziennik, gdy był start) i zaczyna nową na punkcie startu (przełącznik w N)
  rig.snap();
  renderModeButtons();
  renderLocks();
}
$('btn-reset').addEventListener('click', reset);

// Panel dolny („dock”) chowany razem z bocznym; osobno zapamiętane: zamknięcie całości (dockClosed) i zwinięcie panelu
// bocznego (panelCollapsed – przycisk ⟩ w panelu; otwierają go „Ćwiczenie” i „Ustawienia”).
let dockClosed = false;
function setDockClosed(closed) {
  dockClosed = closed;
  document.body.classList.toggle('panel-closed', closed);
  $('btn-dock').textContent = closed ? 'Otwórz panel ▴' : 'Zamknij panel ▾';
  $('btn-dock').setAttribute('aria-expanded', String(!closed));
  if (closed && document.activeElement?.closest?.('#panel, #panel-dock')) document.activeElement.blur();
  relayout();
  if (!!settings.dockClosed !== closed) {
    settings.dockClosed = closed;
    save();
  }
}
const toggleDock = () => setDockClosed(!dockClosed);
/** `remember: false` – zwinięcie bez zmiany zapisanego wyboru (rozbicie). */
function setSideCollapsed(collapsed, { remember = true } = {}) {
  document.body.classList.toggle('panel-collapsed', collapsed);
  relayout();
  if (!remember) return;
  settings.panelCollapsed = collapsed;
  save();
}
$('btn-dock').addEventListener('click', (e) => {
  toggleDock();
  e.currentTarget.blur();
});
$('panel-toggle').addEventListener('click', () => setSideCollapsed(true));
for (const [id, tab] of [['btn-open-exercise', 'exercise'], ['btn-open-settings', 'settings']]) {
  $(id).addEventListener('click', (e) => {
    activeTab = tab;
    renderTabs();
    setSideCollapsed(false);
    e.currentTarget.blur();
  });
}
document.body.classList.toggle('panel-collapsed', sideCollapsedAtStart(settings.panelCollapsed));
setDockClosed(!!settings.dockClosed);

const isTyping = (el) =>
  !!el && ((el.tagName === 'INPUT' && el.type === 'number') || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');

// Faza capture na window: klawisze symulatora nie trafiają do KeyboardSource.
// Reset tymczasowo tylko przyciskiem na ekranie – R zostaje dla gimbala (KeyboardSource: R/F).
addEventListener(
  'keydown',
  (e) => {
    handleSimKey(e, { KeyC: nextCamera, KeyM: toggleDock, KeyN: toggleHints, KeyT: toggleFPosition, Digit1: switchAt(0), Digit2: switchAt(1), Digit3: switchAt(2) }, isTyping(e.target));
  },
  { capture: true },
);
// Po zmianie listy (select) oddaj fokus scenie, żeby klawisze sterowały dronem.
for (const s of document.querySelectorAll('select')) s.addEventListener('change', () => s.blur());

// ---------- scenariusze lotu (konsola: __sim.scenariusz) ----------
// Scenariusz (src/scenarios/p5.js) startuje tylko na ziemi, w wymaganym obszarze i profilu, w NOWEJ sesji (jak Reset –
// krok 0, przełącznik w N, ziarno z adresu ?seed=…), więc przy ?seed=1 skrót końcowy = skrót z npm test
// (test/scenarios-p5.test.js), o ile gimbal i zoom nie były ruszane (osie gimbala i zoomu są w ramce wejścia i w skrócie
// stanu). Lot w czasie rzeczywistym: krok 120 Hz z akumulatora pętli; jeden krok = jedna ramka wejścia scenariusza.
// Przełącznik – actions.setSwitch (te same wywołania co klawisze 1 / 2 / 3). Dziennik: zwykłe `inputs` i `settings`.
const scenarioLabelEl = $('scenario-label');
const SCENARIO_STATES = { zakonczony: 'zakończony', blad: 'błąd', przerwany: 'przerwany' };
/** Nazwa ustawień do komunikatu (lista profili). */
const profileLabelOf = (id) => PROFILES[id]?.label ?? id;

/** Przyczyna odmowy uruchomienia (po polsku, z tym, co wybrać) albo null. */
function scenarioRefusal(scn, id) {
  const ids = scenarioList().map((s) => s.id).join(', ');
  if (!scn) return `Nieznany scenariusz „${id}” – dostępne: ${ids} (opis: __sim.scenariusz.lista()).`;
  if (scenario) return `Scenariusz ${scenario.scn.id} już trwa – przerwij go: __sim.scenariusz.przerwij() albo przyciskiem „Reset”.`;
  if (areaLoading) return `Trwa ładowanie obszaru – uruchom scenariusz ${scn.id} po załadowaniu.`;
  if (areaId !== scn.obszar || !areaData) {
    return `Scenariusz ${scn.id} wymaga obszaru „${areaLabel(scn.obszar)}” – wybierz go z listy „Obszar” (teraz: „${areaLabel(areaId)}”), potem uruchom ponownie.`;
  }
  if (profileId !== scn.profil) {
    return `Scenariusz ${scn.id} wymaga profilu „${profileLabelOf(scn.profil)}” – wybierz go z listy „Profil” (teraz: „${profileLabelOf(profileId)}”), potem uruchom ponownie.`;
  }
  if (session.running && !model().landed) return `Scenariusz ${scn.id} uruchomisz tylko na ziemi przed startem – wyląduj albo naciśnij „Reset”.`;
  return null;
}

/** Wynik do console.table: jedna para pole – wartość w wierszu (obiekty jako JSON). */
const tableOf = (r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, { 'wartość': v !== null && typeof v === 'object' ? JSON.stringify(v) : v }]));

/** Krótka linia wyniku: stan, najważniejsze pola, skrót końcowy i ziarno. */
function scenarioLine(r) {
  const skip = new Set(['scenariusz', 'stan', 'blad', 'ziarno', 'krokow', 'skrotKoncowy']);
  const fields = Object.entries(r).filter(([k]) => !skip.has(k)).map(([k, v]) => `${k}: ${v !== null && typeof v === 'object' ? JSON.stringify(v) : v}`);
  const head = `Scenariusz ${r.scenariusz}: ${SCENARIO_STATES[r.stan] ?? r.stan}${r.blad ? ` (${r.blad})` : ''}`;
  return `${head} – ${[...fields, `skrót końcowy ${r.skrotKoncowy}`, `ziarno ${r.ziarno}`, `kroków ${r.krokow}`].join('; ')}`;
}

function endScenario() {
  const s = scenario;
  scenario = null;
  scenarioLabelEl.hidden = true;
  renderModeButtons();
  renderLocks();
  const r = s.run.result;
  console.table(tableOf(r));
  (r.stan === 'zakonczony' ? console.info : console.warn)(scenarioLine(r));
  s.resolve(r);
}

/** Przerwanie: __sim.scenariusz.przerwij(), Reset, zmiana ćwiczenia, zamknięcie karty. */
function abortScenario(why = '__sim.scenariusz.przerwij()') {
  if (!scenario) return null;
  const r = scenario.run.abort(why);
  endScenario();
  return r;
}

/** Krok(i) scenariusza w klatce: sesja trwa – akumulator pętli (120 Hz); po rozbiciu – własny (model zamrożony). */
function stepScenario(dt, input) {
  const run = scenario.run;
  const extra = { gimbal: input.gimbal, zoom: input.zoom };
  const n = session.running ? session.loop.clock.advance(dt) : scenario.clock.advance(dt);
  for (let i = 0; i < n && run.step(extra); i++);
  if (run.done) endScenario();
}

function startScenario(id) {
  const scn = findScenario(id);
  const refusal = scenarioRefusal(scn, id);
  if (refusal) {
    console.warn(refusal);
    return Promise.resolve({ scenariusz: scn?.id ?? String(id), stan: 'odrzucony', blad: refusal });
  }
  if (fixedSeed !== 1) console.warn(`Ziarno ${fixedSeed ?? 'losowe'} (nie 1) – skrót końcowy nie będzie porównywalny z wypisanym przez npm test; adres z ziarnem: ${location.origin}/?seed=1`);
  if (settings.accessories || Object.keys(settings.params[profileId] ?? {}).length) {
    console.warn('Zmienione parametry albo akcesoria – wynik i skrót końcowy mogą się różnić od npm test (przywróć parametry domyślne i wyłącz akcesoria).');
  }
  scenarioStarting = true;
  try {
    startSession('reset'); // nowa sesja na punkcie startu (krok 0, przełącznik w N)
  } finally {
    scenarioStarting = false;
  }
  rig.snap();
  const run = new ScenarioRun(scn, { session, world: collisionWorld(), teren: terrainConsole, setSwitch: actions.setSwitch });
  scenarioLabelEl.textContent = `Scenariusz: ${scn.id}`;
  scenarioLabelEl.hidden = false;
  console.info(`Scenariusz ${scn.id} (${scn.krok}): ${scn.opis}. Oczekiwane: ${scn.oczekiwane}. Ziarno ${session.loop.rng.seed}.`);
  return new Promise((resolve) => {
    scenario = { scn, run, resolve, clock: new FixedStepClock({ hz: PHYS_HZ, maxFrameDt: MAX_FRAME_DT }) };
    renderModeButtons();
    renderLocks();
  });
}

/** __sim.terrain – zapytania o teren (obszar z danych), tworzone przy pierwszym użyciu. */
function terrainConsole() {
  if (!areaData) return null;
  terrainCache ??= createTerrainConsole(areaData, () => model().pos);
  return terrainCache;
}

// ---------- pętla ----------
// Wejście czytane raz na klatkę; akumulator i limit nadrabiania (MAX_FRAME_DT = 0,25 s → maks. 30 kroków)
// w FixedStepClock pętli; w każdym kroku stepTick, potem gimbal z tą samą ramką (session.js).
// Renderowanie z czasem klatki, bez interpolacji (jak w 1.0.0).
const padActions = new ActionTracker();
let last = performance.now();
let lastUi = 0;
let shownMode = null;
let shownCrash = null;
const flightTimer = new FlightTimer();
/** Stan dla ekranu lotu – jeden obiekt, uzupełniany w każdej klatce. */
const screen = { hz: PHYS_HZ };
let optics = null;
let opticsFactor = NaN;
let opticsProfile = '';
/** Komunikat o zajęciach nad obrazem – tylko na ziemi (albo po rozbiciu); element wstawia vite.kurs.config.js. */
function renderLesson(m) {
  const el = $('lesson-msg');
  const text = m.landed || m.crash ? lessons.komunikat : null;
  if (el.textContent !== (text ?? '')) el.textContent = text ?? '';
  el.hidden = text === null;
}
/** Panel dolny: tryb zajęć (kursant) i wyniki czekające na wysłanie; przy wyniku – uwaga zależna od trybu. Elementy jak wyżej. */
let shownAccount = null;
function renderLessonMode() {
  const { czeka, odrzucone, niezapisane } = queue.stan;
  const texts = {
    'lesson-mode': lessons.rola === 'kursant' && !niezapisane ? TEKSTY_WYNIKOW[results.tryb] ?? '' : '',
    'results-queue': niezapisane ? TEKSTY_WYNIKOW.niezapisane : [
      czeka ? TEKSTY_WYNIKOW.czeka.replace('{N}', String(czeka)) : '',
      odrzucone ? TEKSTY_WYNIKOW.odrzucone.replace('{N}', String(odrzucone)) : '',
    ].filter(Boolean).join('. '),
    'exercise-result-note': results.tryb === 'trenazer' ? TEKSTY_WYNIKOW.wskazowkaTrenazera : WYNIK_TEKSTY.wskazowka,
  };
  for (const [id, text] of Object.entries(texts)) if ($(id).textContent !== text) $(id).textContent = text;
  // w tej przeglądarce (inna karta) zalogowało się inne konto: na ziemi nowa sesja, żeby jego loty nie trafiły do poprzedniego
  if (lessons.konto !== shownAccount && session.canChangeExercise()) {
    if (shownAccount !== null) {
      account.refresh();
      reset();
    }
    shownAccount = lessons.konto;
  }
}
function frame(t) {
  const dt = Math.min((t - last) / 1000, 0.25);
  last = t;
  lessons?.tick(t, session.canChangeExercise()); // żądania tylko na ziemi
  syncHintLock(); // przed krokami symulacji – blokada obowiązuje od startu
  // Pad: kreator w toku albo gotowy do zapisu wstrzymuje sterowanie i akcje (do zapisu albo anulowania);
  // przyciski pada → akcje (jedno naciśnięcie = jedna zmiana).
  const deviceRaw = sourceName === 'gamepad' && padPanel.blocksPad ? zeroState() : sources[sourceName].getState();
  // Blokada startu przy zamkniętych zajęciach (paczka kursowa) i na czas ładowania obszaru (blokada obszaru 1 „w przygotowaniu” usunięta w P5 etapie 4B): na ziemi gaz co najwyżej 0 – próg startu
  // (TAKEOFF_THROTTLE = 0,5) nie zostaje przekroczony, więc model się nie unosi. Bez zmian w flightModel.js;
  // zablokowany gaz trafia też do dziennika (dziennik zapisuje wejście po blokadzie).
  const unblocked = flightBlocked() && model().landed ? { ...deviceRaw, throttle: Math.min(deviceRaw.throttle ?? 0, 0) } : deviceRaw;
  // Silniki (P12, część 3): przy padzie i pilocie USB ta sama warstwa wejścia blokuje gaz do czasu rozruchu drążkami.
  const comboSource = !scenario && sourceName !== 'keyboard';
  // Najpierw rozłączenie w locie (P12, część 4; pilot USB: `ready` dopiero od pierwszej ramki), potem silniki.
  const source = sources[sourceName];
  const state = { landed: model().landed, crashed: model().crash !== null };
  const device = comboSource
    ? engines.update(link.update(unblocked, { ...state, ready: source.ready ?? source.connected }), dt, { ...state, connected: source.connected, locked: lessonClosed() })
    : unblocked;
  if (link.lost) $('link-lost').textContent = linkLostText(sourceName);
  $('link-lost').hidden = !link.lost;
  if (sourceName === 'gamepad' && !padPanel.blocksPad) {
    const pad = sources.gamepad;
    runActions(padActions.update(pad.connected && pad.mapping ? pad.getActions() : null), scenario ? cameraOnlyActions : actions);
  } else {
    padActions.reset();
  }
  padPanel.tick();
  // Zoom: urządzenie (pad), klawisze Z / X i przyciski ekranowe „+” / „−” – przy każdym źródle wejścia
  // (RC-N1: tylko ekran i klawiatura); wygrywa wartość większa co do modułu (combine.js).
  const auxZoom = combineInputs({ zoom: sources.keyboard.getState().zoom }, { zoom: screenZoom }).zoom;
  if (scenario) stepScenario(dt, combineInputs(device, { zoom: auxZoom })); // drążki z urządzenia pomijane; gimbal i zoom – z urządzenia
  else session.advance(dt, combineInputs(device, { zoom: auxZoom }));
  const m = model();
  const gimbal = session.gimbal;
  syncControls(); // przyciski i HUD pokazują stan z sesji najpóźniej po kroku, w którym zmiana obowiązuje
  results?.tick(session.loop); // przyziemienie i rozbicie – wpis do kolejki
  queue?.tick(t, lessons.rola === 'kursant' ? lessons.konto : null);
  if (session.canChangeExercise() === shownLocked) renderLocks(); // lot ↔ ziemia: blokada list
  // rozbicie (P5 etap 4A): rdzeń zamknął sesję – dziennik już w session.logs, savedAt – metadana z tej strony;
  // komunikat o rozbiciu (4B) pod kursem i kompasem do resetu (nowa sesja – model bez rozbicia, komunikat znika)
  if (session.lastAutoFinished && session.lastAutoFinished.meta.savedAt === null) session.lastAutoFinished.meta.savedAt = nowIso();
  let crashedNow = false;
  if (m.crash !== shownCrash) {
    shownCrash = m.crash;
    crashedNow = shownCrash !== null;
    if (shownCrash) showMsg(msgNotice, crashMessage(shownCrash));
    else msgNotice.hidden = true;
  }
  if (m.mode !== shownMode) {
    shownMode = m.mode;
    renderSpec(); // limity zmieniają się od następnego kroku po przełączeniu
  }

  const scale = PROFILES[profileId].visualScale;
  // silniki w obrazie i dźwięku: pad / pilot USB – stan rozruchu; klawiatura i scenariusz – stan lotu
  const motorsOn = !m.crash && (comboSource ? engines.running : !m.landed);
  rpm = m.crash ? 0 : stepRpm(rpm, motorsOn, dt);
  const airborne = !m.landed && !m.crash;
  const gas = scenario ? m.vel.y / m.limits.up : device.throttle;
  sound.update({ rpm, load: soundLoad({ airborne, throttle: gas, speed: Math.sqrt(m.vel.x * m.vel.x + m.vel.z * m.vel.z) }), volume });
  world.updateDrone(m, scale, dt, rpm);
  // start zamyka panel dolny; rozbicie go otwiera (Reset), a boczny zostaje zwinięty
  if (crashedNow) setSideCollapsed(true, { remember: false });
  const closed = panelClosedAfter(dockClosed, wasLanded, m.landed, crashedNow);
  if (closed !== dockClosed) setDockClosed(closed);
  wasLanded = m.landed;
  const zoom = session.zoom;
  if (zoom.factor !== opticsFactor || profileId !== opticsProfile) {
    opticsFactor = zoom.factor;
    opticsProfile = profileId;
    optics = zoomOptics(PROFILES[profileId].camera, zoom.factor);
  }
  rig.setFov(optics.fovDiagDeg); // tylko kamera „Gimbal (z drona)”
  rig.update(m, gimbal.pitch, scale, world.drone.cameraOffset, dt);
  // rozłączenie i podpowiedź rozruchu (hud.js: pad / pilot USB na ziemi, silniki wyłączone) mają pierwszeństwo
  renderHints(m, t, { rozlaczenie: link.lost, rozruch: comboSource && m.landed && !m.crash && (!engines.running || (sourceName === 'rc' && rc.connected && rc.noData)) });
  renderViews();

  screen.model = m;
  screen.gimbalPitch = gimbal.pitch;
  screen.gimbalError = gimbal.error;
  screen.zoomFactor = zoom.factor;
  screen.zoomEnabled = zoom.enabled;
  screen.lensId = optics.lensId;
  screen.profileId = profileId;
  screen.cameraMode = rig.mode;
  screen.exerciseNumber = exerciseNumber;
  screen.flightTicks = flightTimer.ticks(session.loop.log, session.loop.tick);
  screen.sticks = deviceRaw; // prawdziwe położenie drążków, nie wejście po blokadzie
  screen.engine = !comboSource ? null : engines.running ? 'on' : engines.progress > 0 ? 'arming' : 'off';
  screen.engineProgress = engines.progress;
  screen.needsPilot = comboSource && sourceName === 'rc' && !rc.connected;
  screen.needsPort = comboSource && sourceName === 'rc' && rc.connected && rc.noData;
  screen.lessonClosed = lessonClosed();
  if (lessons) {
    renderLesson(m);
    renderLessonMode();
  }
  hud.update(screen);
  if (!$('yard-map').hidden) yardMap.draw(m.pos.x, m.pos.z, m.heading);
  if (t - lastUi > 500) {
    lastUi = t;
    if (exercises.ocena) renderResult();
    if (sourceName === 'gamepad') {
      renderInput();
      padPanel.render();
    }
  }
  requestAnimationFrame(frame);
}

renderModeButtons();
renderLocks();
renderInput();
renderSpec();
renderParams();
renderCamera();
requestAnimationFrame(frame);

// Zamknięcie karty: zamknij sesję (dziennik zostaje w pamięci tylko do rozładowania strony).
// Powrót z pamięci podręcznej przeglądarki (bfcache) – nowa sesja.
addEventListener('pagehide', () => {
  abortScenario('zamknięcie karty');
  results?.koniecSesji(session.loop, 'zamkniecie-karty'); // zapis w localStorage, wysyłka po powrocie na stronę
  session.finish({ savedAt: nowIso(), przyczyna: 'zamkniecie-karty' });
});
addEventListener('pageshow', (e) => {
  if (e.persisted && !session.running) {
    startSession();
    renderModeButtons();
    renderLocks();
  }
});

// do debugowania w konsoli; dzienniki lotów – tylko stąd (bez interfejsu do P13)
window.__sim = {
  get model() { return model(); },
  get gimbal() { return session.gimbal; },
  get loop() { return session.loop; },
  get logs() { return session.logs; },
  logJson: (i = 0) => session.logJson(i),
  get world() { return world; },
  get areaId() { return areaId; },
  /**
   * Zapytania o teren w układzie symulacji (tylko obszar z danych; w obszarze testowym – null). Bez argumentów –
   * bieżąca pozycja drona: heightAt(x?, z?), aglAt(x?, y?, z?), nearestTerrainDistance(x?, y?, z?),
   * highestObstacleWithin(R, x?, z?). Tworzone przy pierwszym użyciu (kilkadziesiąt ms).
   */
  get terrain() {
    return terrainConsole();
  },
  /**
   * Scenariusze lotu do testu ręcznego P5-7…P5-10 (src/scenarios/p5.js): lista() – identyfikatory, opis, wymagany obszar
   * i profil; uruchom(id) – tylko na ziemi, w wymaganym obszarze i profilu (nowa sesja jak Reset), zwraca Promise
   * z wynikiem; przerwij() – też przyciskiem Reset. W trakcie: drążki i przełącznik z urządzeń pomijane.
   */
  scenariusz: Object.freeze({
    lista: () => {
      const l = scenarioList();
      console.table(Object.fromEntries(l.map((s) => [s.id, { krok: s.krok, obszar: areaLabel(s.obszar), profil: profileLabelOf(s.profil), opis: s.opis }])));
      return l;
    },
    uruchom: (id) => startScenario(id),
    przerwij: () => abortScenario(),
    get trwa() { return scenario ? { id: scenario.scn.id, faza: scenario.run.phaseName } : null; },
  }),
  session, rig, sources,
};
