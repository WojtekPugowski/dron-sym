// Makieta P2 – dane i teksty interfejsu (atrapa, bez logiki lotu).
// Wszystkie teksty widoczne w makiecie są tutaj (test/makieta.test.js sprawdza je automatycznie).
// Źródła: docs/wiedza/ (komunikaty.md, strefy-szkoleniowe.md, tryby-lotu.md, bsp-4t.md, decyzje.md, przepisy.md).
// Stan na 22.11.2026. Wartości bez źródła: ilustracyjne: true albo „do uzupełnienia”.

export const STAN_NA = '22.11.2026';

export const MOCKUP_BADGE = (step) => (step ? `atrapa – logika w ${step}` : 'atrapa – brak w planie');

// ---------- kategorie, profile, kontrolery, obszary ----------

export const CATEGORIES = [
  { id: 'open', label: 'otwarta (A1 / A2 / A3)', logika: 'P3' },
  { id: 'special', label: 'szczególna (STS-01)', logika: 'P3' },
];

// Pozycja „później” – bez wyboru (decyzja z 21.11.2026: STS-02 poza zakresem).
export const CATEGORY_LATER = { label: 'STS-02', reason: 'później – osobny moduł, teraz nieplanowany' };

// Macierz profil × kategoria – decyzja Wojtka 22.11.2026 (decyzje.md, sekcja „22.11.2026 – P2”).
export const PROFILES = [
  { id: 'mini4', label: 'Mini4', categories: ['open'], reasonOther: 'tylko kategoria otwarta' },
  { id: '4t', label: '4T', categories: ['open', 'special'], reasonOther: '' },
  { id: '4t-c5', label: '4T + zestaw C5', categories: ['special'], reasonOther: 'tylko kategoria szczególna (STS-01)' },
  { id: 'c6', label: 'profil z klasą C6', categories: [], reasonOther: 'STS-02 – później', later: true },
];

export const PROFILE_BASIS_NOTE =
  'Decyzja Wojtka 22.11.2026; podstawa prawna (2019/945, 2019/947 część A) do potwierdzenia w EUR-Lex.';

// Czysta funkcja: dostępność profilu w kategorii (bramka tylko na poziomie grupy otwarta / szczególna).
export function profileAvailability(profileId, categoryId) {
  const p = PROFILES.find((x) => x.id === profileId);
  if (!p) return { available: false, reason: 'nieznany profil' };
  if (p.categories.includes(categoryId)) return { available: true, reason: '' };
  return { available: false, reason: p.reasonOther };
}

export const CONTROLLERS = [
  { id: 'keyboard', label: 'klawiatura' },
  { id: 'usb-pilot', label: 'pilot USB' },
  { id: 'gamepad', label: 'pad (Gamepad API)' },
  { id: 'usb-serial', label: 'kontroler USB (port szeregowy)' },
];

export const AREAS = [
  {
    id: 'area1',
    label: 'Obszar 1 – Przybysławice',
    size: '2,5 × 2,5 km (założenie, do potwierdzenia)',
    reference: '50.155191755, 19.907535648',
    notice:
      'Źródło danych: GUGiK, geoportal.gov.pl – ortofotomapa RRRR, NMT RRRR, NMPT RRRR, pobrano DD.MM.RRRR',
    noticeNote: 'atrapa – lata warstw i data pobrania zostaną wstawione po pobraniu danych (P5)',
    sideKm: 2.5,
  },
  {
    id: 'test',
    label: 'Obszar testowy',
    size: '1 × 1 km',
    reference: 'do uzupełnienia',
    notice: 'Obszar testowy – bez danych GUGiK',
    noticeNote: '',
    sideKm: 1,
  },
];

export const GUGIK_NOTICE = AREAS[0].notice;
export const TEST_AREA_NOTICE = AREAS[1].notice;

export const ZONES_DISCLAIMER = 'Dane szkoleniowe, nie do planowania lotów';

// ---------- strefy obszaru 1 (strefy-szkoleniowe.md, odczyt z 22.11.2026) ----------

export const ZONES_AREA1 = [
  { name: 'CTR EPKK', type: 'CTR', note: 'granice do uzupełnienia' },
  {
    name: 'KK RPA52',
    type: 'RPA (wg nazwy); opis na mapie: „DRA-RH geozone”',
    note: 'granice do uzupełnienia; podstrefa w CTR EPKK, obejmuje część obszaru 1',
  },
  { name: 'EPKKRMZ', type: 'RMZ', note: 'granice do uzupełnienia' },
  {
    name: 'NAVIGATION WARNING FIR EPWW',
    type: 'ostrzeżenie nawigacyjne',
    note: 'treść i okres obowiązywania do uzupełnienia',
  },
];

export const KK_RPA52_PROCEDURE = [
  'Sprawdzić aktywność strefy.',
  'Przed każdym lotem – check-in w aplikacji DroneTower.',
  'Zgłosić zakończenie lotu w DroneTower.',
];

// Warunki według kategorii i progu 100 m AGL – zapis jak na mapie (strefy-szkoleniowe.md).
export const KK_RPA52_CONDITIONS = {
  open: [
    { range: 'do 100 m AGL', plan: 'nie wymagany', checkIn: 'tak', wait: 'nie', other: '–' },
    {
      range: 'powyżej 100 m AGL',
      plan: 'zatwierdzony',
      checkIn: 'tak',
      wait: 'tak',
      other: 'kompetencje pilota z kategorii szczególnej (np. STS)',
    },
  ],
  special: [
    { range: 'do 100 m AGL', plan: 'zatwierdzony', checkIn: 'tak', wait: 'nie', other: '–' },
    { range: 'powyżej 100 m AGL', plan: 'zatwierdzony', checkIn: 'tak', wait: 'tak', other: '–' },
  ],
};

// ---------- komunikaty (wyłącznie z docs/wiedza/komunikaty.md) ----------

export const MSG_STATUS_DRAFT = 'tłumaczenie robocze';
export const MSG_STATUS_OWN = 'tekst własny symulatora, do zatwierdzenia';
export const MSG_TODO = 'do uzupełnienia';

export const MESSAGES = [
  { pl: 'Osiągnięto maksymalną wysokość lotu.', status: MSG_STATUS_DRAFT, logika: 'P12' },
  { pl: 'Osiągnięto maksymalną odległość lotu.', status: MSG_STATUS_DRAFT, logika: 'P12' },
  { pl: 'Niski poziom baterii – powrót', status: MSG_STATUS_DRAFT, logika: 'P12' },
  { pl: 'W pobliżu wykryto załogowy statek powietrzny. Leć ostrożnie.', status: MSG_STATUS_DRAFT, logika: 'P12' },
  { pl: 'Ryzyko kolizji. Natychmiast obniż lub zwiększ wysokość.', status: MSG_STATUS_DRAFT, logika: 'P12' },
  {
    pl: 'Uwaga: wlot w strefę {nazwa strefy}. Dane szkoleniowe, nie do planowania lotów.',
    status: MSG_STATUS_OWN,
    logika: 'P16',
    note: 'tylko gdy włączone w ćwiczeniu; domyślnie wyłączone',
  },
  { pl: MSG_TODO, status: 'brak komunikatu w katalogu – utrata połączenia kontrolera z dronem', logika: 'P12', todo: true },
];

// ---------- ekran lotu: elementy (c) z planu ----------

export const FLIGHT_BAR = [
  { id: 'mode', label: 'Tryb', value: 'F / N / S', logika: 'P3' },
  { id: 'gnss', label: 'GNSS', value: '0–5 (skala ilustracyjna)', logika: 'P6', ilustracyjne: true },
  { id: 'link', label: 'Sygnał łącza', value: '—', logika: 'P6', ilustracyjne: true },
  { id: 'battery', label: 'Bateria', value: '—', logika: 'P10' },
  { id: 'warn', label: 'Ostrzeżenia', value: '—', logika: 'P12' },
];

// Etykiety: polski opis pierwszy, skrót w nawiasie (decyzje z 22.11.2026; docs/wiedza/telemetria-4t.md).
// Wartości „—” – atrapa, bez symulacji. ALT to wysokość względem startu, nie AGL.
// side: kolumna dolnego pasa względem kompasu (left / right).
export const TELEMETRY = [
  { id: 'ws', side: 'left', label: 'Prędkość wiatru (WS)', abbr: 'WS', hint: 'kierunek względem drona; jednostka do potwierdzenia', value: '— m/s', logika: 'P6' },
  { id: 'spd', side: 'left', label: 'Prędkość pozioma (SPD)', abbr: 'SPD', hint: '', value: '— m/s', logika: 'P12' },
  { id: 'd', side: 'left', label: 'Odległość od punktu startu (D)', abbr: 'D', hint: 'w poziomie; skrót do potwierdzenia na sprzęcie', value: '— m', logika: 'P12' },
  { id: 'vs', side: 'right', label: 'Prędkość pionowa (VS)', abbr: 'VS', hint: 'jednostka do potwierdzenia', value: '— m/s', logika: 'P12' },
  { id: 'alt', side: 'right', label: 'Wysokość względem startu (ALT)', abbr: 'ALT', hint: 'względem punktu startu', value: '— m', logika: 'P12' },
  { id: 'amsl', side: 'right', label: 'Wysokość nad poziomem morza (AMSL)', abbr: 'AMSL', hint: 'w aplikacji: ASL; układ odniesienia do potwierdzenia', value: '— m', logika: 'P12' },
];

// Kafelek: mały polski opis (bez skrótu), wartość, skrót w nawiasie; pełna etykieta i znacznik atrapy – w podpowiedzi.
export const tileLabel = (t) => t.label.replace(/ \([^)]+\)$/, '');
export const tileTitle = (t) => [t.label, MOCKUP_BADGE(t.logika), t.hint].filter(Boolean).join(' · ');

// Bateria nie ma kafelka w pasie – tylko w pasku stanu na górze (FLIGHT_BAR).
export const TELEMETRY_OTHER = [];

export const TELEMETRY_NOTE =
  'ALT i D: wysokość i odległość względem punktu startu, nie względem terenu. Odległość od terenu nie jest pokazywana na ekranie pilota.';

// Wskaźnik położenia (kompas) – atrapa; wg docs/wiedza/telemetria-4t.md.
// Środek bez dodatkowych danych. Informacje o przeszkodach (NA / OFF / TOF, ramki, pasek, nazwa trybu) – poza makietą P2, wracają w P11.
// Kurs i położenie znaczników: ILUSTRACYJNE.
export const COMPASS = {
  title: 'Wskaźnik położenia (kompas)',
  logika: 'P12',
  heading: 265,
  headingLabel: 'Kurs',
  cardinals: ['N', 'E', 'S', 'W'],
  tickEvery: 10,
  numberEvery: 30,
  home: { label: 'punkt startu', symbol: 'H', bearing: 120 },
  pilot: { label: 'kontroler', bearing: 150 },
  legend: [
    'Ikona drona stała, grotem w górę (przód w kolorze akcentu); obraca się pierścień ze stronami świata, a znaczniki obracają się razem z nim.',
    'Żółte „H” – punkt startu; niebieska kropka – kontroler.',
  ],
  note: 'Atrapa – kurs i położenie znaczników ILUSTRACYJNE.',
};

export const CONTROLLER_BUTTONS = [
  { id: 'f', label: 'Przełącznik F / N / S', logika: 'P3' },
  { id: 'rth', label: 'Powrót do punktu startu (RTH)', logika: 'P11' },
  { id: 'pause', label: 'Pauza lotu', logika: 'P11' },
  { id: 'zoom', label: 'Zoom (oś wejścia)', logika: 'P4' },
  { id: 'settings', label: 'Ustawienia', logika: 'P3' },
];

// ---------- panel ustawień ----------

export const SETTINGS_REF = 'docs/wiedza/bsp-4t.md, sekcja „Do sprawdzenia w aplikacji na zestawie 4T”';

export const SETTINGS = [
  {
    id: 'f-position',
    label: 'Pozycja F',
    options: ['T (tryb niskiej prędkości)', 'A (ATTI)'],
    def: 'A (ATTI)',
    source: 'decyzje.md (domyślnie A); w dronie – brak w instrukcji; instr. s. 25',
    ilustracyjne: false,
    logika: 'P3',
  },
  {
    id: 'multi-modes',
    label: 'Wiele trybów lotu (Multiple Flight Modes)',
    options: ['włączone', 'wyłączone'],
    def: 'do uzupełnienia',
    source: 'instr. s. 25–26 (nazwa opcji); wartość domyślna – brak w źródłach',
    ilustracyjne: true,
    logika: 'P3',
  },
  {
    id: 'battery-low',
    label: 'Próg niskiego poziomu baterii',
    options: ['do uzupełnienia'],
    def: 'do uzupełnienia',
    source: 'brak w źródłach',
    ilustracyjne: true,
    logika: 'P10',
  },
  {
    id: 'battery-critical',
    label: 'Próg krytycznego poziomu baterii',
    options: ['do uzupełnienia'],
    def: 'do uzupełnienia',
    source: 'brak w źródłach',
    ilustracyjne: true,
    logika: 'P10',
  },
  {
    id: 'signal-lost',
    label: 'Akcja po utracie sygnału (Signal Lost Action)',
    options: ['RTH', 'Zawis', 'Lądowanie'],
    def: 'RTH',
    source: 'RTH – instr. s. 40; Zawis i Lądowanie – decyzja z 21.11.2026',
    ilustracyjne: true,
    logika: 'P11',
  },
  {
    id: 'rth-altitude',
    label: 'Wysokość RTH',
    options: ['zakres: do uzupełnienia'],
    def: '100 m',
    source: 'instr. s. 37 (domyślna 100 m); zakres – brak w instrukcji',
    ilustracyjne: false,
    logika: 'P11',
  },
  {
    id: 'rth-type',
    label: 'Rodzaj RTH',
    options: ['Optymalny (Optimal)', 'Zadany (Preset)', 'Zadany + lądowanie bezpośrednie (Direct Landing)'],
    def: 'Zadany (Preset)',
    source: 'instr. s. 42–43 (rodzaje); wybór domyślnego – decyzja Wojtka 22.11.2026',
    ilustracyjne: true,
    logika: 'P11',
  },
  {
    id: 'max-limits',
    label: 'Maksymalna wysokość i odległość',
    options: ['do uzupełnienia'],
    def: 'do uzupełnienia',
    source: 'brak domyślnych wartości w instrukcji',
    ilustracyjne: true,
    logika: 'P11',
  },
  {
    id: 'obstacle-action',
    label: 'Akcja omijania przeszkód (Obstacle Avoidance Action)',
    options: ['Omijanie (Avoid)', 'Hamowanie (Brake)', 'Wyłączone'],
    def: 'do uzupełnienia',
    source: 'instr. s. 45 (opcje); domyślna – brak w źródłach',
    ilustracyjne: true,
    logika: 'P11',
  },
];

// ---------- nakładka szkoleniowa (decyzja Wojtka 22.11.2026, pkt 1) ----------

export const OVERLAY = {
  title: 'Nakładka szkoleniowa',
  // Domyślnie wyłączona; włącza instruktor (analogicznie do ostrzeżenia o strefach).
  defaultEnabled: false,
  toggleLabel: 'Włącz nakładkę szkoleniową (zależną od kategorii lotu)',
  logika: 'P12',
  logikaTerrain: 'P5',
  logikaToggle: 'P13',
  variants: {
    open: {
      title: 'Kategoria otwarta',
      rows: [
        {
          label: 'Odległość od najbliższego punktu terenu',
          value: '— m',
          limit: 'limit 120 m (przepisy.md, do potwierdzenia w EUR-Lex)',
          note: 'atrapa – wymaga NMT (P5)',
        },
        {
          label: 'Wysokość nad terenem (AGL)',
          value: '— m',
          limit: '',
          note: 'atrapa – wymaga NMT (P5); tylko w nakładce, nie na ekranie pilota',
        },
      ],
    },
    special: {
      title: 'Kategoria szczególna (STS-01)',
      rows: [
        { label: 'Obszar operacji', value: 'do uzupełnienia', limit: '', note: 'wartości wyłącznie z przepisy.md' },
        { label: 'Bufor', value: 'do uzupełnienia', limit: '', note: 'wartości wyłącznie z przepisy.md' },
      ],
    },
  },
  note: 'Nakładka nie zmienia ekranu telemetrii „4T” – jest dodatkiem dla kursanta i instruktora.',
};

// ---------- omówienie i panel instruktora ----------

export const DEBRIEF_BLOCKS = [
  'Oś czasu (zdarzenia, polecenia, komunikaty)',
  'Ślad lotu: wysokość · prędkość · bateria',
  'Sytuacje: czas do reakcji pilota',
  'Zachowania ilustracyjne w tym locie',
  'Odległość od najbliższego punktu terenu w czasie lotu',
  'Odtworzenie lotu z dziennika',
];

export const INSTRUCTOR_BLOCKS = [
  {
    label: 'Zapis lotu – automatyczny',
    logika: 'P3',
    note: 'dziennik lotu (format P1): inputs, settings, commands, events, samples; domyślnie zapis przy każdym locie',
    actions: [
      { label: 'Pobierz dziennik', logika: 'P13' },
      { label: 'Odtwórz', logika: null },
    ],
  },
  { label: 'Kategoria i profil ćwiczenia', logika: 'P13' },
  { label: 'Stan drona, czujniki, bateria', logika: 'P13' },
  { label: 'Komunikaty', logika: 'P13' },
  { label: 'Dziennik', logika: 'P13' },
  {
    label: 'Katalog sytuacji',
    logika: 'P14',
    disabledReason: 'niedostępne – brak przypisanej kategorii (etap 7)',
  },
  { label: 'Polecenia pojedyncze', logika: 'P13' },
  { label: 'Odległość od najbliższego punktu terenu', value: '— m', logika: 'P5', note: 'wymaga NMT' },
];

// ---------- teksty ogólne ----------

export const UI = {
  title: 'Makieta P2 – interfejs symulatora',
  banner: `Makieta (atrapa) – bez logiki lotu, bez danych GUGiK. Stan na ${STAN_NA}. Do akceptacji właściciela.`,
  screens: [
    { id: 'exercise', label: '1. Wybór ćwiczenia' },
    { id: 'zones', label: '2. Strefy przed lotem' },
    { id: 'flight', label: '3. Lot' },
    { id: 'debrief', label: '4. Omówienie' },
    { id: 'instructor', label: '5. Panel instruktora' },
  ],
  exercise: {
    heading: 'Nowe ćwiczenie',
    category: 'Kategoria lotu',
    profile: 'Profil',
    area: 'Obszar',
    controller: 'Kontroler',
    selfStudy: 'Samokształcenie (sytuacja w ukrytym momencie)',
    next: 'Dalej →',
  },
  zones: {
    heading: 'Strefy przed lotem',
    map: 'Mapa (atrapa)',
    mapNote: 'Atrapa: punkt odniesienia i obrys obszaru; granice stref do uzupełnienia.',
    zonesHeading: 'Strefy w obszarze',
    procedure: 'Procedura KK RPA52',
    conditions: 'Warunki dla wybranej kategorii (próg 100 m AGL)',
    colRange: 'Wysokość',
    colPlan: 'Plan misji',
    colCheckIn: 'Check-in',
    colWait: 'Czekanie na akceptację',
    colOther: 'Inne wymagania',
    questions: 'Pytania przed lotem (atrapa – treść w P16)',
    checked: 'Sprawdziłem strefy',
    back: '← Wstecz',
    start: 'Start lotu →',
    noZones: 'Obszar testowy – strefy do uzupełnienia.',
  },
  flight: {
    heading: 'Lot – ekran kontrolera „4T”',
    camera: 'Widok kamery (zaślepka)',
    messages: 'Komunikaty (podgląd katalogu)',
    settingsHeading: 'Ustawienia',
    settingsOpen: 'Ustawienia',
    settingsClose: 'Zamknij ustawienia',
    colSetting: 'Ustawienie',
    colOptions: 'Zakres',
    colDefault: 'Domyślnie',
    colSource: 'Źródło',
    illustrative: 'ILUSTRACYJNE – do sprawdzenia w aplikacji',
    end: 'Zakończ lot →',
  },
  debrief: { heading: 'Omówienie po locie', back: '← Wróć do wyboru ćwiczenia' },
  instructor: {
    heading: 'Panel instruktora',
    overlayHeading: 'Nakładka szkoleniowa',
    previewHeading: 'Podgląd obu wariantów (tylko w makiecie)',
    blocksHeading: 'Zapis lotu i pozostałe pozycje',
  },
};
