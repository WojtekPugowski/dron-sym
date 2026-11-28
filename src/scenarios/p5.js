// Scenariusze lotu do testu ręcznego P5-7…P5-10 (docs/test-reczny.md, sekcja „Lot w obszarze 1 – P5 etap 4B”), 28.11.2026.
// Poza SIM_PATHS – tylko źródło wejścia (src/scenarios/autopilot.js). Te same scenariusze: w Node jako testy
// (test/scenarios-p5.test.js) i w przeglądarce z konsoli (__sim.scenariusz.uruchom('P5-10a'), src/sim/app.js).
//
// Współrzędne – układ symulacji (jak __sim.model.pos): x – wschód, z – południe (północ = −z), y = 0 na gruncie w punkcie
// startu. Punkty kontrolne z docs/test-reczny.md (P5-7…P5-10). Wysokość przelotu PRZELOT_Y – z danych obszaru 1
// (28.11.2026, Node): najwyższy wierzchołek terenu i obiektów NMPT − NMT w pasie ±8 m wzdłuż prostych od startu do
// (863, −288), (534, −201), (534, −206) i (534,1, −227,5) – ok. 20,5 m nad startem (przy x ≈ 240, z ≈ −95); zapas ok. 20 m – ILUSTRACYJNE.
// Każdy scenariusz deklaruje wymagany obszar i profil; startuje z lądowiska w nowej sesji (krok 0, przełącznik w N)
// i sam przełącza przełącznik (jak klawisze 1 / 2 / 3).

import {
  HZ, holdAt, settledAt, sticksForVelocity, throttleTo, touchingGround, groundY, objectDistance, posOf,
} from './autopilot.js';

/** Wysokość przelotu nad punktem startu [m] – ILUSTRACYJNE (zapas ok. 20 m nad najwyższą przeszkodą trasy). */
export const PRZELOT_Y = 40;
const AREA = 'przybyslawice';

// ---------- fazy wspólne ----------

/** Pionowe wznoszenie nad punktem (x, z) do y; koniec – zawis w punkcie. */
const climb = (y, { x = 0, z = 0, przelacznik } = {}) => ({
  nazwa: `wznoszenie na ${y} m`,
  przelacznik,
  wejscie: (m) => holdAt(m, x, y, z),
  koniec: (m) => !m.landed && settledAt(m, x, y, z),
  maxS: 60,
});

/** Dolot na wysokości y do (x, z); koniec – zawis nad punktem. */
const flyTo = (x, z, y = PRZELOT_Y) => ({
  nazwa: `dolot do (${x}, ${z}) na ${y} m`,
  wejscie: (m) => holdAt(m, x, y, z),
  koniec: (m) => settledAt(m, x, y, z),
  maxS: 240,
});

/** Zejście w pionie nad (x, z) do y (y – funkcja świata: wysokość zależna od terenu). */
const descendTo = (x, z, yOf, nazwa) => ({
  nazwa,
  start: (m, c) => { c.dane.cel = typeof yOf === 'function' ? yOf(c.world) : yOf; },
  wejscie: (m, c) => holdAt(m, x, c.dane.cel, z),
  koniec: (m, c) => c.dane.cel !== undefined && settledAt(m, x, c.dane.cel, z),
  maxS: 120,
});

/** Opadanie z gazem `throttle` (bez ruchu poziomego albo z zadaną prędkością) do kontaktu kuli z terenem. */
const descendToContact = ({ throttle, vx = 0, vz = 0, nazwa }) => ({
  nazwa,
  wejscie: (m) => ({ ...sticksForVelocity(m, vx, vz), throttle }),
  koniec: (m, c) => c.faza > 0 && touchingGround(m, c.world),
  poKoncu: (m, c) => { c.dane.kontakt = { pozycja: posOf(m), predkosc: { ...c.przed.vel } }; },
  maxS: 60,
});

/** Pełne opadanie (S przytrzymany – throttle −1) do przyziemienia (silniki stają – landed). */
const fullDescentToLanding = (nazwa = 'opadanie pełne (S przytrzymany) do przyziemienia') => ({
  nazwa,
  wejscie: () => ({ throttle: -1 }),
  koniec: (m, c) => c.faza > 0 && m.landed,
  poKroku: (m, c) => { if (!m.landed) c.dane.vyPrzed = m.vel.y; else c.dane.vyPrzyziemienia ??= c.przed.vel.y; },
  maxS: 60,
});

const r3 = (v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v);
const p3 = (p) => (p ? { x: r3(p.x), y: r3(p.y), z: r3(p.z) } : p);

// ---------- scenariusze ----------

/** @type {Array<{ id: string, krok: string, opis: string, obszar: string, profil: string, oczekiwane: string, fazy: () => object[] }>} */
export const SCENARIOS_P5 = [
  {
    id: 'P5-7a',
    krok: 'P5-7 (1)',
    opis: 'S: start z lądowiska, wznoszenie na 18 m, opadanie pełne (S przytrzymany) do przyziemienia na lądowisku',
    obszar: AREA,
    profil: 'm4t',
    oczekiwane: 'przyziemienie bez rozbicia (opadanie 8 m/s < próg 9 m/s), pos.y = 0',
    fazy: () => [
      climb(18, { przelacznik: 'S' }),
      {
        ...fullDescentToLanding(),
        poKoncu: (m, c) => {
          c.wynik.przyziemienie = m.landed;
          c.wynik.rozbicie = m.crash;
          c.wynik.pozycja = p3(posOf(m));
          c.wynik.predkoscOpadania = r3(-c.dane.vyPrzyziemienia);
        },
      },
    ],
  },
  {
    id: 'P5-7b',
    krok: 'P5-7 (2)–(3)',
    opis: `S: wznoszenie na ${PRZELOT_Y} m, dolot do (863, −288), zejście do ALT 30 m, zawis 3 s; AGL i odległość od terenu`,
    obszar: AREA,
    profil: 'm4t',
    oczekiwane: 'ALT 30 m: distance ≈ 44,7 wobec agl ≈ 54,0; punkt kontrolny (863, −4, −288): distance ≈ 11,3 wobec agl 20',
    fazy: () => [
      climb(PRZELOT_Y, { przelacznik: 'S' }),
      flyTo(863, -288),
      descendTo(863, -288, 30, 'zejście do ALT 30 m'),
      {
        nazwa: 'zawis 3 s',
        wejscie: (m) => holdAt(m, 863, 30, -288),
        koniec: (m, c) => c.faza >= 3 * HZ,
        poKoncu: (m, c) => {
          const t = c.teren;
          const d = t?.nearestTerrainDistance();
          const k = t?.nearestTerrainDistance(863, -4, -288);
          c.wynik.pozycja = p3(posOf(m));
          c.wynik.alt = r3(m.telemetry().altitude);
          c.wynik.agl = r3(t?.aglAt() ?? null);
          c.wynik.odleglosc = r3(d?.distance ?? null);
          c.wynik.kontrolnyAgl = r3(t?.aglAt(863, -4, -288) ?? null);
          c.wynik.kontrolnyOdleglosc = r3(k?.distance ?? null);
          c.wynik.rozbicie = m.crash;
        },
        maxS: 10,
      },
    ],
  },
  {
    id: 'P5-8',
    krok: 'P5-8',
    opis: `S: dolot do (534, −201) na ${PRZELOT_Y} m, zejście na 3 m nad stok; N: powolne opadanie bez ruchu poziomego do kontaktu, przyziemienie, 3 s pełnego S; potem start (W)`,
    obszar: AREA,
    profil: 'm4t',
    oczekiwane: 'przyziemienie na stoku bez rozbicia; pozycja po 3 s pełnego S = pozycja po przyziemieniu (bez ześlizgu); ponowny start',
    fazy: () => [
      climb(PRZELOT_Y, { przelacznik: 'S' }),
      flyTo(534, -201),
      descendTo(534, -201, (w) => groundY(w, 534, -201) + 3, 'zejście na 3 m nad stok'),
      { ...descendToContact({ throttle: -0.25, nazwa: 'N: powolne opadanie (2 m/s) do kontaktu ze stokiem' }), przelacznik: 'N' },
      {
        nazwa: 'przyziemienie (S przytrzymany)',
        wejscie: () => ({ throttle: -1 }),
        koniec: (m, c) => c.faza > 0 && m.landed,
        poKoncu: (m, c) => {
          c.dane.ladowanie = posOf(m);
          c.wynik.kontaktPredkoscPionowa = r3(c.dane.kontakt.predkosc.y);
          c.wynik.przyziemienie = m.landed;
          c.wynik.pozycjaPrzyziemienia = p3(c.dane.ladowanie);
        },
        maxS: 5,
      },
      {
        nazwa: '3 s pełnego S (opadanie) na ziemi',
        wejscie: () => ({ throttle: -1 }),
        koniec: (m, c) => c.faza >= 3 * HZ,
        poKoncu: (m, c) => {
          const a = c.dane.ladowanie, b = posOf(m);
          c.wynik.pozycjaPo3s = p3(b);
          c.wynik.bezZeslizgu = a.x === b.x && a.y === b.y && a.z === b.z && m.landed;
          c.wynik.rozbicie = m.crash;
        },
        maxS: 5,
      },
      {
        nazwa: 'start (W) ze stoku',
        wejscie: () => ({ throttle: 1 }),
        koniec: (m, c) => !m.landed && m.pos.y >= c.dane.ladowanie.y + 1,
        poKoncu: (m, c) => { c.wynik.wystartowal = !m.landed; },
        maxS: 5,
      },
      {
        nazwa: 'zawis po starcie',
        start: (m, c) => { c.dane.zawis = posOf(m); },
        wejscie: (m, c) => holdAt(m, c.dane.zawis.x, c.dane.zawis.y, c.dane.zawis.z),
        koniec: (m, c) => c.faza >= 2 * HZ,
        maxS: 5,
      },
    ],
  },
  {
    id: 'P5-9',
    krok: 'P5-9',
    opis: 'S: W do 2 m, na południe do z ≈ 3,5, potem na wschód w słup (4,6 m E / 3,0 m S); po rozbiciu 2 s wychyleń drążków',
    obszar: AREA,
    profil: 'm4t',
    oczekiwane: 'rozbicie „obiekt”; środek kuli ok. 0,38 m od ściany (promień „4T”); model zamrożony – pozycja bez zmian',
    fazy: () => [
      { ...climb(2, { przelacznik: 'S' }), nazwa: 'W do 2 m' },
      // zawis w z = 3,5 (środek komórki słupa 3,0…4,0 m S), żeby ruch na wschód nie znosił drona dalej na południe
      { nazwa: 'na południe do z = 3,5', wejscie: (m) => holdAt(m, 0, 2, 3.5), koniec: (m) => settledAt(m, 0, 2, 3.5, { tolPos: 0.05, tolVel: 0.02 }), maxS: 20 },
      {
        nazwa: 'na wschód w słup',
        wejscie: (m) => ({ roll: 0.5, throttle: throttleTo(m, 2) }),
        koniec: (m) => m.crash !== null,
        oczekujeRozbicia: true,
        poKoncu: (m, c) => {
          c.dane.miejsce = posOf(m);
          c.wynik.rozbicie = m.crash.przyczyna;
          c.wynik.miejsce = p3(m.crash.miejsce);
          c.wynik.predkosc = r3(m.crash.predkosc.calkowita);
          c.wynik.odlegloscOdSciany = r3(objectDistance(m, c.world));
        },
        maxS: 10,
      },
      {
        nazwa: '2 s wychyleń drążków po rozbiciu',
        poRozbiciu: true,
        wejscie: (m, c) => (c.faza < HZ ? { roll: 1, pitch: 1, throttle: 1, yaw: 1 } : { roll: -1, pitch: -1, throttle: -1, yaw: -1 }),
        koniec: (m, c) => c.faza >= 2 * HZ,
        poKoncu: (m, c) => {
          const a = c.dane.miejsce, b = posOf(m);
          c.wynik.zamrozony = a.x === b.x && a.y === b.y && a.z === b.z;
          c.wynik.pozycjaPo2s = p3(b);
        },
        maxS: 3,
      },
    ],
  },
  {
    id: 'P5-10a',
    krok: 'P5-10 (a)',
    opis: `S: dolot do (534,1, −227,5) na ${PRZELOT_Y} m, obrót na kurs 180°, przyziemienie, W do 1,5 m AGL, pełna prędkość na południe do uderzenia w stok`,
    obszar: AREA,
    profil: 'm4t',
    oczekiwane: 'rozbicie „teren”, predkosc.normalna ≈ 10,3 m/s (> próg 9,0), miejsce z między −206 a −200',
    // Manewr jak w test/area1-flight.test.js i docs/test-reczny.md P5-10 (a) („wyląduj… zejdź na 1–2 m”): start z ziemi
    // przy punkcie (534,1, −227,5) – punkt z area1-flight (≈ 534, −228) – gazem do 1,5 m AGL, potem pełne wychylenie
    // do przodu bez gazu; prędkość wznoszenia z chwili osiągnięcia 1,5 m unosi drona do ok. 2,6 m AGL. Uwaga (28.11.2026):
    // z dokładnego zawisu na 1,5 m AGL dron dotyka łagodnej części stoku (ok. z −216) poniżej progu i nie rozbija się.
    fazy: () => [
      climb(PRZELOT_Y, { przelacznik: 'S' }),
      flyTo(534.1, -227.5),
      {
        nazwa: 'obrót na kurs 180° (przodem na południe)',
        wejscie: (m) => holdAt(m, 534.1, PRZELOT_Y, -227.5, { heading: 180 }),
        koniec: (m) => settledAt(m, 534.1, PRZELOT_Y, -227.5, { heading: 180 }),
        maxS: 20,
      },
      descendTo(534.1, -227.5, (w) => groundY(w, 534.1, -227.5) + 3, 'zejście na 3 m nad teren'),
      descendToContact({ throttle: -0.25, nazwa: 'powolne opadanie (2 m/s) do kontaktu z terenem' }),
      {
        nazwa: 'przyziemienie (S przytrzymany)',
        wejscie: () => ({ throttle: -1 }),
        koniec: (m, c) => c.faza > 0 && m.landed,
        maxS: 5,
      },
      {
        nazwa: 'W do 1,5 m AGL',
        wejscie: () => ({ throttle: 1 }),
        koniec: (m, c) => !m.landed && m.pos.y >= groundY(c.world, m.pos.x, m.pos.z) + 1.5,
        poKoncu: (m, c) => { c.wynik.start = p3(posOf(m)); },
        maxS: 5,
      },
      {
        nazwa: 'pełna prędkość na południe do uderzenia w stok',
        wejscie: () => ({ pitch: 1 }),
        koniec: (m) => m.crash !== null,
        oczekujeRozbicia: true,
        poKoncu: (m, c) => {
          c.wynik.przyczyna = m.crash.przyczyna;
          c.wynik.predkoscNormalna = r3(m.crash.predkosc.normalna);
          c.wynik.predkoscCalkowita = r3(m.crash.predkosc.calkowita);
          c.wynik.miejsce = p3(m.crash.miejsce);
          c.wynik.prog = m.collision.progTerenuMs;
        },
        maxS: 20,
      },
    ],
  },
  {
    id: 'P5-10b',
    krok: 'P5-10 (b)',
    opis: `S: dolot do (534, −206) na ${PRZELOT_Y} m, zejście na 3 m nad stok; N: wolne opadanie (2 m/s) z lekkim ruchem na południe (0,5 m/s, w stronę stoku) do kontaktu, przyziemienie`,
    obszar: AREA,
    profil: 'm4t',
    oczekiwane: 'przyziemienie na stoku bez rozbicia',
    fazy: () => [
      climb(PRZELOT_Y, { przelacznik: 'S' }),
      flyTo(534, -206),
      descendTo(534, -206, (w) => groundY(w, 534, -206) + 3, 'zejście na 3 m nad stok'),
      { ...descendToContact({ throttle: -0.25, vz: 0.5, nazwa: 'N: wolne opadanie z ruchem w stronę stoku do kontaktu' }), przelacznik: 'N' },
      {
        nazwa: 'przyziemienie (S przytrzymany)',
        wejscie: () => ({ throttle: -1 }),
        koniec: (m, c) => c.faza > 0 && m.landed,
        poKoncu: (m, c) => {
          const v = c.dane.kontakt.predkosc;
          c.wynik.kontaktPredkosc = { x: r3(v.x), y: r3(v.y), z: r3(v.z) };
          c.wynik.przyziemienie = m.landed;
          c.wynik.rozbicie = m.crash;
          c.wynik.pozycja = p3(posOf(m));
        },
        maxS: 5,
      },
    ],
  },
  {
    id: 'P5-10c',
    krok: 'P5-10 (c)',
    opis: '„Mini4”, S: wznoszenie na 20 m nad lądowiskiem (płaskie, bez obiektów pod dronem), opadanie pełne (S przytrzymany) do przyziemienia',
    obszar: AREA,
    profil: 'mini4pro',
    oczekiwane: 'przyziemienie bez rozbicia (opadanie 5 m/s < próg 6 m/s)',
    fazy: () => [
      climb(20, { przelacznik: 'S' }),
      {
        ...fullDescentToLanding(),
        poKoncu: (m, c) => {
          c.wynik.przyziemienie = m.landed;
          c.wynik.rozbicie = m.crash;
          c.wynik.pozycja = p3(posOf(m));
          c.wynik.predkoscOpadania = r3(-c.dane.vyPrzyziemienia);
          c.wynik.prog = m.collision.progTerenuMs;
        },
      },
    ],
  },
];

/** Scenariusz po identyfikatorze (bez rozróżniania wielkości liter); null – brak. */
export function findScenario(id) {
  const k = String(id ?? '').toLowerCase();
  return SCENARIOS_P5.find((s) => s.id.toLowerCase() === k) ?? null;
}

/** Lista do konsoli: identyfikator, krok testu, opis, wymagany obszar i profil. */
export const scenarioList = () => SCENARIOS_P5.map(({ id, krok, opis, obszar, profil, oczekiwane }) => ({ id, krok, opis, obszar, profil, oczekiwane }));

