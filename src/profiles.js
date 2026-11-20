// Profile dronów dla modelu lotu.
//
// Liczby oznaczone "DJI specs, stan 20.11.2026" zostały podane przez użytkownika jako dane ze
// specyfikacji DJI (nie były tu niezależnie sprawdzane). Pole `verified` mówi, czy wartość
// pochodzi ze specyfikacji (true) czy jest ilustracyjna / niepewna (false).
// Wartości ilustracyjne (yawRate, stałe czasowe) są edytowalne w UI symulatora.
//
// Tryby: C = Cine, N = Normal, S = Sport. null = brak danych dla trybu ("do uzupełnienia");
// model lotu używa wtedy wartości z trybu S (max) i zgłasza to w HUD.

// Tekst pokazywany w UI (bez nazw producenta). Komentarze przy liczbach poniżej wskazują źródło: DJI specs.
export const SPEC_SOURCE = 'specyfikacja producenta, stan 20.11.2026';

// Parametry ilustracyjne – NIE pochodzą ze specyfikacji (verified: false).
const ILLUSTRATIVE = {
  yawRateDeg: 90, // °/s przy pełnym wychyleniu – ilustracyjne
  tauAccel: 0.8, // s, stała czasowa rozpędzania – ilustracyjne
  tauBrake: 0.5, // s, stała czasowa hamowania – ilustracyjne
  tauYaw: 0.15, // s, stała czasowa obrotu – ilustracyjne
  tauTilt: 0.12, // s, wygładzanie pochylenia wizualnego – ilustracyjne
};

export const PROFILES = {
  mini4pro: {
    id: 'mini4pro',
    label: 'Mini4',
    ascent: { C: 3, N: 5, S: 5 }, // m/s – DJI specs, stan 20.11.2026
    descent: { C: 3, N: 5, S: 5 }, // m/s – DJI specs, stan 20.11.2026
    horizontal: { C: 12, N: 12, S: 16 }, // m/s, bez podziału na kierunki – DJI specs, stan 20.11.2026
    maxTiltDeg: 35, // ° – DJI specs, stan 20.11.2026
    gimbalTilt: [-90, 60], // ° – DJI specs, stan 20.11.2026
    gimbalRateDeg: 100, // °/s – DJI specs, stan 20.11.2026
    fovDeg: 82.1, // ° – DJI specs, stan 20.11.2026
    maxWind: 10.7, // m/s – DJI specs, stan 20.11.2026
    accessories: null,
    params: { ...ILLUSTRATIVE },
    verified: {
      ascent: true,
      descent: true,
      horizontal: true,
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
    notes: {},
    visualScale: 1, // tylko wizualnie – nie ze specyfikacji
  },

  m4t: {
    id: 'm4t',
    label: '4T',
    ascent: { C: null, N: null, S: 10 }, // m/s, podano tylko max – DJI specs, stan 20.11.2026; C/N do uzupełnienia
    descent: { C: null, N: null, S: 8 }, // m/s, podano tylko max – DJI specs, stan 20.11.2026; C/N do uzupełnienia
    horizontal: {
      C: null, // do uzupełnienia
      N: null, // do uzupełnienia
      S: { forward: 21, backward: 18, sideways: 19 }, // m/s, tylko max – DJI specs, stan 20.11.2026
    },
    maxTiltDeg: 35, // ° – DJI specs, stan 20.11.2026
    gimbalTilt: [-90, 70], // ° – DJI specs, stan 20.11.2026; sprzeczne źródła (35 vs 70) – sprawdź w DJI Pilot 2
    gimbalRateDeg: 100, // °/s – DJI specs, stan 20.11.2026
    fovDeg: 82, // ° (kamera szeroka) – DJI specs, stan 20.11.2026
    maxWind: 12, // m/s – DJI specs, stan 20.11.2026
    // Z zamontowanymi akcesoriami: wznoszenie 6, opadanie 6 m/s – DJI specs, stan 20.11.2026 (flaga w UI)
    accessories: { ascent: 6, descent: 6 },
    params: { ...ILLUSTRATIVE },
    verified: {
      ascent: true,
      descent: true,
      horizontal: true, // tylko wartości S; C/N brak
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
      horizontal: 'tryb N (i C) = null – do uzupełnienia',
    },
    visualScale: 1.6, // tylko wizualnie – nie ze specyfikacji
  },
};

export const MODES = ['C', 'N', 'S'];

/** Profile w formacie GimbalController (src/input/gimbal.js), bez zmian w module wejścia. */
export function gimbalProfiles() {
  const out = {};
  for (const [id, p] of Object.entries(PROFILES)) {
    out[id] = { label: p.label, unit: '°', pitchMin: p.gimbalTilt[0], pitchMax: p.gimbalTilt[1], maxRate: p.gimbalRateDeg };
  }
  return out;
}
