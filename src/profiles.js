// Profile dronów dla modelu lotu (profil = model + akcesoria, docs/architektura-fizyki.md §2.3).
//
// Liczby oznaczone "DJI specs, stan 20.11.2026" zostały podane przez użytkownika jako dane ze
// specyfikacji DJI i porównane 21.11.2026 ze stroną spec. (bsp-4t.md). Pole `verified` mówi, czy
// wartość pochodzi ze specyfikacji (true) czy jest ilustracyjna / niepewna (false).
// Wartości ilustracyjne (yawRate, stałe czasowe) są edytowalne w UI symulatora.
//
// Tryby (P3, decyzje z 21.11.2026 i 23.11.2026):
//   - pozycje przełącznika (`modes`): „4T” – F / N / S; „Mini4” – A / N / S (A zastępuje C),
//   - tryby regulatora (klucze w ascent / descent / horizontal): T (niska prędkość), A (ATTI), N, S.
//     Pozycja F = T albo A (ustawienie pilota, domyślnie A – tylko na ziemi).
//   null = brak danych dla trybu ("do uzupełnienia"); łańcuch zastępczy w FALLBACK_CHAIN.
//   Dane trybu C „Mini4” zostają w docs/wiedza/bsp-mini4.md – symulator ich nie używa.
//   Tryb A w P3 ma wyłącznie nazwę i limity – bez dryfu i samoczynnego hamowania (P8).

// Tekst pokazywany w UI (bez nazw producenta). Komentarze przy liczbach poniżej wskazują źródło: DJI specs.
export const SPEC_SOURCE = 'specyfikacja producenta, stan 20.11.2026';

/** Kategorie lotu ćwiczenia – tylko grupa (decyzja z 21.11.2026). */
export const FLIGHT_CATEGORIES = Object.freeze(['otwarta', 'szczegolna']);
export const CATEGORY_LABELS = Object.freeze({ otwarta: 'otwarta (A1 / A2 / A3)', szczegolna: 'szczególna (STS-01)' });

/** Tryby regulatora (warstwa 7). */
export const REGULATOR_MODES = Object.freeze(['T', 'A', 'N', 'S']);
/** Pozycje F (ustawienie pilota): T albo A. */
export const F_POSITIONS = Object.freeze(['T', 'A']);
/** Domyślna pozycja F – decyzja z 21.11.2026 (w dronie: brak w instrukcji). */
export const DEFAULT_F_POSITION = 'A';
/** Pozycja przełącznika przed lotem: N (instr. 4T s. 21 – lista kontrolna). */
export const DEFAULT_SWITCH = 'N';

/**
 * Łańcuch zastępczy przy braku danych (null) – kolejne tryby, z których bierzemy wartość.
 * T → N: tryb niskiej prędkości „based on Normal mode”, pion bez limitu (instr. 4T s. 25).
 * Dojście do S oznacza brak danych – flaga `fallback` w HUD („użyto wartości S (max)”).
 */
export const FALLBACK_CHAIN = Object.freeze({ T: ['N', 'S'], A: ['S'], N: ['S'], S: [] });

// Parametry ilustracyjne – NIE pochodzą ze specyfikacji (verified: false).
const ILLUSTRATIVE = {
  yawRateDeg: 90, // °/s przy pełnym wychyleniu – ilustracyjne
  tauAccel: 0.8, // s, stała czasowa rozpędzania – ilustracyjne
  tauBrake: 0.5, // s, stała czasowa hamowania – ilustracyjne
  tauYaw: 0.15, // s, stała czasowa obrotu – ilustracyjne
  tauTilt: 0.12, // s, wygładzanie pochylenia wizualnego – ilustracyjne
};

/** Akcesoria (§2.3). Lista otwarta. */
export const ACCESSORIES = Object.freeze({
  'zestaw-c5': Object.freeze({
    id: 'zestaw-c5',
    namePl: 'zestaw C5',
    massDeltaG: 185, // g – źródło wtórne (oferta megadron.pl, bsp-4t.md / decyzje.md 21.11.2026)
    uasClass: 'C5', // źródło wtórne; podstawa w przepisy.md – do sprawdzenia
    equipment: Object.freeze(['FTS']),
    // Wyposażenie FTS – niezweryfikowane: przykład z architektury §2.3, do potwierdzenia: 2019/945 część 16 (EUR-Lex).
    equipmentSource: 'przykład z architektury §2.3, do potwierdzenia: 2019/945 część 16 (EUR-Lex)',
    equipmentVerified: false,
    emergencies: Object.freeze([]), // własne sytuacje – szkic (P14)
    // do uzupełnienia z dokumentacji producenta spadochronu (decyzje.md 21.11.2026)
    params: Object.freeze({ triggerAltitudeM: null, minAltitudeM: null, descentSpeedMs: null, mtomG: null }),
    // Związek z limitami „z akcesoriami” (6/6 m/s) – do uzupełnienia (decyzja z 23.11.2026: niezależne pole wyboru).
    source: 'źródło wtórne: oferta megadron.pl (decyzje.md 21.11.2026)',
    verified: false,
  }),
});

/** Największa wartość liczbowa w obiekcie trybów (null pomijane). */
const maxOfModes = (o) => Object.values(o).reduce((m, v) => (typeof v === 'number' && v > m ? v : m), 0);

/**
 * Próg prędkości uderzenia w teren [m/s] – składowa prędkości wzdłuż normalnej powierzchni (w stronę powierzchni):
 * powyżej – rozbicie, do progu – przyziemienie. ILUSTRACYJNE do P9 (decyzja z 27.11.2026): największa prędkość opadania
 * profilu ze wszystkich trybów + 1 m/s – lądowanie bez zwalniania (P9) nie kończy się rozbiciem.
 */
export const TERRAIN_MARGIN_MS = 1;
export const terrainCrashSpeed = (descent) => maxOfModes(descent) + TERRAIN_MARGIN_MS;

const MINI4 = {
  id: 'mini4pro',
  label: 'Mini4',
  model: 'mini4pro',
  modes: ['A', 'N', 'S'], // A zastępuje C (decyzja z 21.11.2026)
  // A = górny limit N – ILUSTRACYJNE (ATTI to dodatek symulatora; decyzja z 21.11.2026, bsp-mini4.md)
  ascent: { A: 5, N: 5, S: 5 }, // m/s – N, S: DJI specs, stan 20.11.2026; A: ilustracyjne
  descent: { A: 5, N: 5, S: 5 }, // m/s – N, S: DJI specs, stan 20.11.2026; A: ilustracyjne
  horizontal: { A: 12, N: 12, S: 16 }, // m/s, bez podziału na kierunki – N, S: DJI specs, stan 20.11.2026; A: ilustracyjne
  maxTiltDeg: 35, // ° – DJI specs, stan 20.11.2026
  gimbalTilt: [-90, 60], // ° – DJI specs, stan 20.11.2026
  gimbalRateDeg: 100, // °/s – DJI specs, stan 20.11.2026
  fovDeg: 82.1, // ° – DJI specs, stan 20.11.2026
  // Zoom (P4 etap 3): wyłączony – stałe 1× (decyzja z 24.11.2026, pyt. 8); parametry zoomu „Mini4” – do uzupełnienia
  // (bsp-mini4.md). FOV jako przekątna – założenie, ilustracyjne (bsp-mini4.md).
  camera: {
    lenses: [{ id: 'szeroka', fovDeg: 82.1, focalEqMm: null }],
    zoomMax: 1,
    zoomDoublingsPerS: 0,
  },
  maxWind: 10.7, // m/s – DJI specs, stan 20.11.2026
  accessoryLimits: null, // brak limitów „z akcesoriami”
  accessories: [],
  massG: null, // do uzupełnienia (bsp-mini4.md)
  uasClass: null, // do uzupełnienia (bsp-mini4.md)
  equipment: [],
  allowedCategories: ['otwarta'], // decyzja z 22.11.2026
  // Kolizje (P5 etap 4A, decyzje z 27.11.2026) – poza `params`: poza skrótem stanu i panelem edycji; zapis w nagłówku
  // dziennika – format 3 (etap 4B). Kula drona: środek r nad pozycją modelu (pozycja = podstawa, ziemia y = 0).
  collision: {
    // ½ przekątnej obrysu po rozłożeniu: spec. „Unfolded (with propellers): 298×373×101 mm (L×W×H)” (www.dji.com/mini-4-pro/specs,
    // odczyt 27.11.2026) → ½ · √(298² + 373²) mm = 238,7 mm; wymiary ze śmigłami – bez dodatku (bsp-mini4.md)
    promienKuliM: 0.2387,
    progTerenuMs: null, // = terrainCrashSpeed(descent): 5 + 1 = 6 m/s – ILUSTRACYJNE (przypisanie pod definicją)
  },
  params: { ...ILLUSTRATIVE },
  verified: {
    ascent: true,
    descent: true,
    horizontal: true,
    modeA: false,
    promienKuliM: true, // z wymiarów spec.; sposób (kula opisana na obrysie) – decyzja z 27.11.2026
    progTerenuMs: false, // limity A – ilustracyjne
    maxTiltDeg: true,
    gimbalTilt: true,
    gimbalRateDeg: true,
    fovDeg: true,
    maxWind: true,
    yawRateDeg: false,
    tauAccel: false,
    tauBrake: false,
    tauYaw: false,
    tauTilt: false,
  },
  notes: {
    modeA: 'tryb A – dodatek symulatora, limity = górny limit N (ilustracyjne); bez dryfu do P8',
  },
  visualScale: 1, // tylko wizualnie – nie ze specyfikacji
};

const M4T = {
  id: 'm4t',
  label: '4T',
  model: 'm4t',
  modes: ['F', 'N', 'S'],
  // Strona spec. i instrukcja (wyszukiwanie 23.11.2026) nie podają prędkości dla trybu N ani pionu T.
  ascent: { T: null, A: null, N: null, S: 10 }, // m/s, podano tylko max – DJI specs, stan 20.11.2026; T: wg N (instr. s. 25); A, N: do uzupełnienia
  descent: { T: null, A: null, N: null, S: 8 }, // m/s, podano tylko max – DJI specs, stan 20.11.2026; T: wg N (instr. s. 25); A, N: do uzupełnienia
  horizontal: {
    T: 2.8, // m/s – tryb niskiej prędkości (UE), instr. s. 25 (tryby-lotu.md); wszystkie kierunki
    A: null, // do uzupełnienia – zastępczo S (ilustracyjne)
    N: null, // do uzupełnienia
    S: { forward: 21, backward: 18, sideways: 19 }, // m/s, tylko max – DJI specs, stan 20.11.2026
  },
  maxTiltDeg: 35, // ° – DJI specs, stan 20.11.2026 (w trybie A – do uzupełnienia, 35° = założenie)
  gimbalTilt: [-90, 70], // ° – DJI specs, stan 20.11.2026; sprzeczne źródła (35 vs 70) – sprawdź w DJI Pilot 2
  gimbalRateDeg: 100, // °/s – DJI specs, stan 20.11.2026
  fovDeg: 82, // ° (kamera szeroka) – DJI specs, stan 20.11.2026
  // Zoom kamery gimbala (P4 etap 3, decyzje z 24.11.2026). Źródło: bsp-4t.md, sekcja „Kamery” (strona spec.,
  // stan na 21.11.2026): FOV obiektywów 82° / 35° / 15°, ekw. ogniskowe 24 / 70 / 168 mm, zoom cyfrowy 16× (tele),
  // hybrydowy 112×. Wyliczenia – ilustracyjne, do sprawdzenia na sprzęcie (bsp-4t.md, „Do sprawdzenia”, poz. 15):
  // progi zmiany obiektywu = ogniskowa / 24 mm (ok. 2,92× i 7×); 112× = 7 × 16; zoom ciągły; FOV w obrębie
  // obiektywu: tan(FOV/2) = tan(FOV_obiektywu/2) / k (src/sim/optics.js); FOV jako przekątna – założenie.
  // Prędkość: pełne wychylenie = ×2 na sekundę (1 podwojenie/s) – ilustracyjne (pyt. 7). Termowizja – poza P4.
  camera: {
    lenses: [
      { id: 'szeroka', fovDeg: 82, focalEqMm: 24 },
      { id: 'sredni-tele', fovDeg: 35, focalEqMm: 70 },
      { id: 'tele', fovDeg: 15, focalEqMm: 168 },
    ],
    zoomMax: 112,
    zoomDoublingsPerS: 1,
  },
  maxWind: 12, // m/s – DJI specs, stan 20.11.2026 (start i lądowanie)
  // Z zamontowanymi akcesoriami: wznoszenie 6, opadanie 6 m/s – DJI specs, stan 20.11.2026 (pole wyboru w UI,
  // niezależne od profilu „4T + zestaw C5” – decyzja z 23.11.2026)
  accessoryLimits: { ascent: 6, descent: 6 },
  accessories: [],
  massG: 1219, // g – masa startowa, śmigła standardowe – spec. (bsp-4t.md)
  uasClass: 'C2', // instr. s. 101 (bsp-4t.md)
  equipment: [],
  allowedCategories: ['otwarta', 'szczegolna'], // decyzja z 22.11.2026
  // Kolizje (P5 etap 4A, decyzje z 27.11.2026) – poza `params` (jak w „Mini4”).
  collision: {
    // spec. (enterprise.dji.com/matrice-4-series/specs, odczyt 27.11.2026): „Unfolded: 307.0×387.5×149.5 mm (L×W×H)”,
    // „Maximum dimensions excluding propellers.”, „Propeller Size: 10.8 in” (rozmiar śmigła odczytany jako średnica):
    // ½ · √(307,0² + 387,5²) mm = 247,19 mm + ½ · 10,8 in (274,32 mm) = 137,16 mm → 384,35 mm (bsp-4t.md)
    promienKuliM: 0.3843,
    progTerenuMs: null, // = terrainCrashSpeed(descent): 8 + 1 = 9 m/s – ILUSTRACYJNE (przypisanie pod definicją)
  },
  params: { ...ILLUSTRATIVE },
  verified: {
    promienKuliM: true, // z wymiarów spec.; „10.8 in” jako średnica śmigła – odczyt, strona nie pisze „diameter”
    progTerenuMs: false,
    ascent: true,
    descent: true,
    horizontal: true, // tylko wartości S i T; A/N brak
    maxTiltDeg: true,
    gimbalTilt: false, // sprzeczne źródła
    gimbalRateDeg: true,
    fovDeg: true,
    maxWind: true,
    accessories: true,
    yawRateDeg: false,
    tauAccel: false,
    tauBrake: false,
    tauYaw: false,
    tauTilt: false,
  },
  notes: {
    gimbalTilt: 'sprzeczne źródła (35 vs 70) – sprawdź w aplikacji producenta',
    horizontal: 'tryby N i A = null – do uzupełnienia; T pionowo wg N',
  },
  visualScale: 1.6, // tylko wizualnie – nie ze specyfikacji
};

// Próg uderzenia w teren z pola `descent` profilu (jedno źródło liczb).
MINI4.collision.progTerenuMs = terrainCrashSpeed(MINI4.descent);
M4T.collision.progTerenuMs = terrainCrashSpeed(M4T.descent);

/** Profil = model + akcesoria: masa, klasa i wyposażenie z akcesoriów. */
export function composeProfile(base, { id, label, accessoryIds, allowedCategories }) {
  const acc = accessoryIds.map((a) => {
    if (!ACCESSORIES[a]) throw new Error(`Nieznane akcesorium: ${a}`);
    return ACCESSORIES[a];
  });
  const last = (k) => acc.map((a) => a[k]).filter((v) => v != null).at(-1);
  return {
    ...structuredClone(base),
    id,
    label,
    accessories: acc.map((a) => a.id),
    massG: base.massG === null ? null : base.massG + acc.reduce((s, a) => s + a.massDeltaG, 0),
    uasClass: last('uasClass') ?? base.uasClass,
    equipment: [...new Set([...base.equipment, ...acc.flatMap((a) => a.equipment)])],
    // Wyposażenie z akcesoriów – niezweryfikowane, gdy którekolwiek akcesorium ma equipmentVerified: false.
    verified: { ...base.verified, equipment: acc.every((a) => a.equipmentVerified !== false) },
    allowedCategories,
  };
}

export const PROFILES = {
  mini4pro: MINI4,
  m4t: M4T,
  // „4T + zestaw C5” – tylko kategoria szczególna (decyzja z 21.11.2026; podstawa prawna do potwierdzenia).
  'm4t-c5': composeProfile(M4T, { id: 'm4t-c5', label: '4T + zestaw C5', accessoryIds: ['zestaw-c5'], allowedCategories: ['szczegolna'] }),
  // Profilu z klasą C6 brak (STS-02 – później, decyzja z 22.11.2026).
};

/** Tryb regulatora z pozycji przełącznika i pozycji F. */
export function effectiveMode(profile, switchPos, fPosition = DEFAULT_F_POSITION) {
  if (!profile.modes.includes(switchPos)) throw new Error(`Pozycja przełącznika ${switchPos} nie istnieje w profilu „${profile.label}” (dostępne: ${profile.modes.join(' / ')})`);
  if (switchPos !== 'F') return switchPos;
  if (!F_POSITIONS.includes(fPosition)) throw new Error(`Pozycja F musi być „T” albo „A”, otrzymano: ${fPosition}`);
  return fPosition;
}

/** Tryby regulatora dostępne w profilu (z pozycji przełącznika). */
export function regulatorModes(profile) {
  return profile.modes.flatMap((m) => (m === 'F' ? F_POSITIONS : [m]));
}

const REASON = {
  otwarta: 'tylko kategoria otwarta',
  szczegolna: 'tylko kategoria szczególna (STS-01)',
};

/** Dostępność profilu w kategorii (bramka tylko na poziomie grupy). */
export function profileAvailability(profileId, category, profiles = PROFILES) {
  const p = profiles[profileId];
  if (!p) return { available: false, reason: 'nieznany profil' };
  if (!FLIGHT_CATEGORIES.includes(category)) return { available: false, reason: `nieznana kategoria lotu: ${category}` };
  if (p.allowedCategories.includes(category)) return { available: true, reason: '' };
  const only = p.allowedCategories.length === 1 ? REASON[p.allowedCategories[0]] : 'niedostępny w tej kategorii';
  return { available: false, reason: only };
}

/**
 * Lista profili dla wyboru w interfejsie przy danej kategorii: każdy profil z dostępnością i przyczyną
 * (`text` = etykieta z przyczyną, gdy niedostępny). Kolejność jak w PROFILES.
 */
export function profileOptions(category, profiles = PROFILES) {
  return Object.values(profiles).map((p) => {
    const a = profileAvailability(p.id, category, profiles);
    return { id: p.id, label: p.label, available: a.available, reason: a.reason, text: a.available ? p.label : `${p.label} – ${a.reason}` };
  });
}

/** Profil po zmianie kategorii: ten sam, gdy dostępny, inaczej pierwszy dostępny (null, gdy brak). */
export function resolveProfile(profileId, category, profiles = PROFILES) {
  if (profiles[profileId] && profileAvailability(profileId, category, profiles).available) return profileId;
  return Object.keys(profiles).find((id) => profileAvailability(id, category, profiles).available) ?? null;
}

/**
 * Nazwa trybu regulatora w interfejsie (HUD): „4T” – F·T niska prędkość, F·A ATTI, N normalny, S sportowy;
 * „Mini4” – A ATTI (dodatek symulatora), N, S. Polski termin pierwszy (decyzja z 23.11.2026).
 */
export function modeDisplay(profile, mode) {
  const viaF = profile.modes.includes('F');
  if (mode === 'T') return { code: 'F·T', name: 'niska prędkość' };
  if (mode === 'A') return { code: viaF ? 'F·A' : 'A', name: 'ATTI' };
  if (mode === 'N') return { code: 'N', name: 'normalny' };
  if (mode === 'S') return { code: 'S', name: 'sportowy' };
  throw new Error(`Nieznany tryb regulatora: ${mode}`);
}

/** Profile w formacie GimbalController (src/input/gimbal.js), bez zmian w module wejścia. */
export function gimbalProfiles() {
  const out = {};
  for (const [id, p] of Object.entries(PROFILES)) {
    out[id] = { label: p.label, unit: '°', pitchMin: p.gimbalTilt[0], pitchMax: p.gimbalTilt[1], maxRate: p.gimbalRateDeg };
  }
  return out;
}
