// Konfiguracja symulatora.

export const GIMBAL = {
  // 'rate' – kółko CAM steruje prędkością (wartość całkowana w czasie),
  // 'angle' – położenie kółka = kąt (kółko jest samopowrotne, więc gimbal wraca do środka zakresu).
  defaultMode: 'rate',
  defaultProfile: 'test',
  // Maksymalny krok czasu przy całkowaniu [s] – chroni przed skokiem po powrocie do karty.
  maxDt: 0.1,
  profiles: {
    // Profil testowy, BEZ jednostek – wartości umowne, NIE pochodzą ze specyfikacji żadnego drona.
    test: { label: 'Test (umowny, bez jednostek)', unit: '', pitchMin: -1, pitchMax: 1, maxRate: 1 },
    // TODO: uzupełnić ze specyfikacji producenta (zakres pochylenia gimbala [°] i maks. prędkość [°/s]).
    mini4pro: { label: 'Mini4', unit: '°', pitchMin: null, pitchMax: null, maxRate: null },
    // TODO: uzupełnić ze specyfikacji producenta (zakres pochylenia gimbala [°] i maks. prędkość [°/s]).
    m4t: { label: '4T', unit: '°', pitchMin: null, pitchMax: null, maxRate: null },
  },
};

export const RC = {
  baudRate: 115200,
  pollIntervalMs: 50, // 06/01 co 50 ms
  autoReconnect: true,
};
