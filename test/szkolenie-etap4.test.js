// P17 etap 4: tor zadany (geometria ćw. 1–9 z wariantami), miary oceny na torze syntetycznym (znane odchyłki → znane
// miary), bezpieczeństwo (obrys, prędkość w obu kategoriach, 120 m, rozbicie), brak zatrzymania, tor niepełny, kurs na
// przejściu 359°/0°; ten sam lot: ocena na żywo = ocena z odtworzenia (także z rozbiciem); arytmetyka deterministyczna.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { PROFILES } from '../src/profiles.js';
import { FlightSession, sessionStartOptions } from '../src/sim/session.js';
import { SimLoop, replay } from '../src/sim/core/loop.js';
import { importLog, exportLog } from '../src/sim/core/flightLog.js';
import { areaCollisionWorld } from '../src/sim/areaSelect.js';
import { OBJECT_FILES } from '../src/areas/loader.js';
import { SIM_PATHS } from '../tools/model-revision.mjs';
import { CWICZENIA, OCENA_WERSJA, cwiczeniaSha256, exerciseById } from '../src/training/cwiczenia.js';
import { ExerciseSession } from '../src/training/sesja.js';
import { budujTor, rzut, punktElementu, wysokoscW, diffDeg, wrap360, bearingDeg, odlegloscPozaObrysem } from '../src/training/tor.js';
import { OcenaCwiczenia, utworzOcene, obserwujKroki } from '../src/training/ocena.js';
import { WYNIK_TEKSTY, resultTableHtml } from '../src/sim/exercisePanel.js';
import { holdAt, settledAt } from '../src/scenarios/autopilot.js';

const CONES = OBJECT_FILES.szkoleniowy.data;
const SHA = await cwiczeniaSha256();
const HZ = 120;
const kom = readFileSync('docs/wiedza/komunikaty.md', 'utf8');
const r3 = (v) => Math.round(v * 1000) / 1000;
const warianty = (c) => (c.warianty.length ? c.warianty.map((w) => w.id) : [null]);
const z0 = (v) => (Object.is(v, -0) ? 0 : v);

// ---------- geometria ----------
describe('tor zadany – geometria', () => {
  // [ćwiczenie, wariant] → przebiegi: [długość, start (x, z), koniec (x, z), kurs na starcie, kurs na końcu]
  const EXPECTED = {
    cw1: [[80, -10, -5, -10, -5, 90, 180]],
    cw2: [[80, -10, -5, -10, -5, 90, 180]],
    cw3: [[80, -10, -5, -10, -5, 90, 180]],
    cw4: [[71.416, -8.536, -6.464, -8.536, -6.464, 135, 135]],
    cw5: [[62.832, 0, -15, 0, -15, 90, 90]],
    cw6: [[25.133, 0, -6, 0, -6, 90, 90], [25.133, 0, -6, 0, -6, 270, 270]],
    cw7: [[25.133, 0, -6, 0, -6, 90, 90], [25.133, 0, -6, 0, -6, 270, 270]],
    cw8: [[62.832, 0, -15, 0, -15, 270, 270], [62.832, 0, -15, 0, -15, 90, 90]],
    cw9: [[78.416, -10, -5, 10, -5, 63.435, 146.31], [78.416, -10, -5, 10, -5, 63.435, 146.31]],
  };

  it('każde ćwiczenie i wariant: długość, początek, koniec, kierunek (kurs styczny na starcie i końcu)', () => {
    for (const c of CWICZENIA.cwiczenia.filter((x) => x.tor)) {
      for (const w of warianty(c)) {
        const t = budujTor(c, w, CONES);
        const got = t.przebiegi.map((p) => {
          const e0 = p.elementy[0], eN = p.elementy.at(-1);
          return [p.dlugosc, p.start.x, p.start.z, p.koniec.x, p.koniec.z, rzut(e0, p.start.x, p.start.z).kurs, rzut(eN, p.koniec.x, p.koniec.z).kurs].map((v) => z0(r3(v)));
        });
        expect(got, `${c.id} ${w}`).toEqual(EXPECTED[c.id]);
        // ciągłość: koniec elementu = początek następnego
        for (const p of t.przebiegi) {
          for (let i = 1; i < p.elementy.length; i++) {
            const a = punktElementu(p.elementy[i - 1], p.elementy[i - 1].L), b = punktElementu(p.elementy[i], 0);
            expect(Math.hypot(a.x - b.x, a.z - b.z), `${c.id} element ${i}`).toBeLessThan(1e-9);
          }
        }
      }
    }
    expect(exerciseById('cw10').tor).toBeNull();
  });

  it('profil wysokości: stały 2 m; ćw. 3 i ćw. 4 „zmiana” – liniowo między pachołkami (środek łuku w ćw. 4)', () => {
    const prof = (id, w = null) => budujTor(exerciseById(id), w, CONES).przebiegi[0].profil.map((p) => [r3(p.s), p.h]);
    expect(prof('cw1')).toEqual([[0, 2], [80, 2]]);
    expect(prof('cw3')).toEqual([[0, 2], [20, 4], [40, 2], [60, 4], [80, 2]]);
    expect(prof('cw4', 'stala')).toEqual([[0, 2], [71.416, 2]]);
    expect(prof('cw4', 'zmiana')).toEqual([[0, 2], [17.854, 4], [35.708, 2], [53.562, 4], [71.416, 2]]);
    const p3 = budujTor(exerciseById('cw3'), null, CONES).przebiegi[0].profil;
    expect(wysokoscW(p3, 10)).toBe(3); // w połowie K1→K4: 2 → 4 m
    expect(wysokoscW(p3, 50)).toBe(3);
  });

  it('kurs bez oceny: ćw. 2, 3, 9 – 1 m przed i za narożnikiem; ćw. 8 – 3 m przy przejściu K5→K6; zatrzymania – ćw. 1–3', () => {
    const t = (id) => budujTor(exerciseById(id), id === 'cw4' ? 'stala' : null, CONES);
    expect(t('cw1').przebiegi[0].wylaczeniaKursu).toEqual([]);
    expect(t('cw2').przebiegi[0].wylaczeniaKursu).toEqual([[19, 21], [39, 41], [59, 61]]);
    expect(t('cw3').przebiegi[0].narozniki.map((n) => n.id)).toEqual(['K4', 'K3', 'K2']);
    expect(t('cw9').przebiegi[1].wylaczeniaKursu).toHaveLength(4);
    const w8 = t('cw8').przebiegi[0].wylaczeniaKursu;
    expect(w8.map(([a, b]) => r3(b - a))).toEqual([6]);
    expect(r3((w8[0][0] + w8[0][1]) / 2)).toBe(r3(10 * Math.PI)); // pełny okrąg K5 (r = 5 m)
    expect(['cw1', 'cw2', 'cw3', 'cw4', 'cw9'].map((id) => t(id).zatrzymania)).toEqual([true, true, true, false, false]);
  });

  it('rzut: odcinek i łuk (punkty za końcem, poza łukiem); obrys; kąty 359°/0°', () => {
    const tor6 = budujTor(exerciseById('cw6'), null, CONES).przebiegi[0];
    const q = tor6.elementy[0]; // ćwiartka okręgu K5 (0, −10), r = 4, od (0, −6) przeciwnie do zegara → na wschód
    const a = rzut(q, 0, -4); // 2 m od okręgu na zewnątrz, przy początku
    expect(r3(a.d)).toBe(2);
    expect(r3(a.t)).toBe(0);
    expect(r3(a.kurs)).toBe(90);
    const end = rzut(q, 4, -10); // koniec ćwiartki
    expect(r3(end.u)).toBe(r3(2 * Math.PI));
    expect(rzut(q, 4, -11).u).toBeGreaterThan(q.L); // za końcem – minięcie końca
    const seg = budujTor(exerciseById('cw1'), null, CONES).przebiegi[0].elementy[0];
    expect(rzut(seg, 12, -6)).toMatchObject({ u: 22, t: 20 });
    const obrys = budujTor(exerciseById('cw1'), null, CONES).obrys;
    expect(odlegloscPozaObrysem(obrys, 0, -15)).toBe(0);
    expect(odlegloscPozaObrysem(obrys, 0, -2)).toBe(3);
    expect(r3(odlegloscPozaObrysem(obrys, 13, -1))).toBe(5);
    expect(diffDeg(359, 1)).toBe(-2);
    expect(diffDeg(1, 359)).toBe(2);
    expect(wrap360(-90)).toBe(270);
    expect(bearingDeg(0, -1)).toBe(0);
    expect(bearingDeg(-1, 0)).toBe(270);
  });

  it('tor niezgodny z układem pachołków – błąd z opisem (np. okręgi nie są styczne)', () => {
    const inne = { ...CONES, uklad: { ...CONES.uklad, odsuniecieSrodkowychM: 4 } };
    expect(() => budujTor(exerciseById('cw8'), null, inne)).toThrow(/nie są styczne/);
  });
});

// ---------- tor syntetyczny: pętla zastępcza (tylko pola czytane przez ocenę) ----------
class FakeLoop {
  constructor() {
    this.tick = 0;
    this.hz = HZ;
    this.model = { pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, heading: 0, landed: true, crash: null, crashObiekt: null };
    this._lastFrame = { roll: 0, pitch: 0, yaw: 0, throttle: 0, gimbal: 0, zoom: 0 };
  }
}

/** Generator lotu: położenie po położeniu, prędkość z różnicy, ramka – roll na przemian 0 / 0,1 (zmiana 12 /s). */
function pilot(ocena) {
  const L = new FakeLoop();
  const m = L.model;
  const step = (x, y, z, heading, { landed = false } = {}) => {
    L.tick += 1;
    m.vel = { x: (x - m.pos.x) * HZ, y: (y - m.pos.y) * HZ, z: (z - m.pos.z) * HZ };
    m.pos = { x, y, z };
    m.heading = heading;
    m.landed = landed;
    L._lastFrame = { ...L._lastFrame, roll: (L.tick & 1) * 0.1 };
    ocena.observe(L);
  };
  const api = {
    L,
    /** Lot po prostej do (x, y, z) z prędkością v [m/s]; zwraca liczbę kroków. */
    to(x, y, z, heading, v = 1) {
      const p0 = { ...m.pos };
      const d = Math.hypot(x - p0.x, y - p0.y, z - p0.z);
      const n = Math.max(1, Math.ceil((d * HZ) / v));
      for (let k = 1; k <= n; k++) step(p0.x + ((x - p0.x) * k) / n, p0.y + ((y - p0.y) * k) / n, p0.z + ((z - p0.z) * k) / n, heading);
      return n;
    },
    hover(n, heading = m.heading) {
      for (let k = 0; k < n; k++) step(m.pos.x, m.pos.y, m.pos.z, heading);
    },
    land() {
      step(m.pos.x, 0, m.pos.z, m.heading, { landed: true });
    },
    step,
  };
  return api;
}

const nowa = (id, wariant = null, flightCategory = 'otwarta') => new OcenaCwiczenia({ cwiczenie: exerciseById(id), wariant, coneData: CONES, flightCategory });

/** Ćw. 1 po kwadracie odsuniętym 0,5 m do środka i 0,5 m wyżej; K4→K3 z kursem 50° (odchyłka 20°). */
function cw1(ocena, { stopK3 = true, hoverStart = 180 } = {}) {
  const p = pilot(ocena);
  p.hover(10, 30);
  p.L.model.landed = true;
  p.to(0, 2.5, 0, 30);
  p.to(-9.5, 2.5, -5.5, 30, 2);
  p.hover(hoverStart);
  p.to(9.5, 2.5, -5.5, 30);
  p.hover(180);
  const n50 = p.to(9.5, 2.5, -24.5, 50);
  if (stopK3) p.hover(180, 30);
  p.to(-9.5, 2.5, -24.5, 30);
  p.hover(180);
  p.to(-9.5, 2.5, -4.5, 30); // mija koniec toru (K1) – przebieg ukończony
  return { p, n50 };
}

describe('miary na torze syntetycznym', () => {
  it('ćw. 1: znane odchyłki wysokości, toru i kursu → znane miary; kurs odniesienia z chwili wylotu; zatrzymania; drążki', () => {
    const o = nowa('cw1');
    const { p, n50 } = cw1(o);
    expect(o.ukonczony).toBe(true);
    const w = o.wynik();
    expect(w.tor).toBe('ukonczony');
    expect(w.koniec).toBeNull();
    expect(w.kursOdniesieniaDeg).toBe(30);
    const c = w.calosc;
    const n = c.czasS * HZ;
    expect(c.wysokosc).toEqual({ prog: 1, maks: 0.5, srednia: 0.5, procentWProgu: 100 });
    expect(c.tor.maks).toBeCloseTo(0.5, 12);
    expect(c.tor.srednia).toBeCloseTo(0.5, 12);
    expect(c.tor.procentWProgu).toBe(100);
    expect(c.kurs.maks).toBe(20);
    expect(c.kurs.srednia).toBeCloseTo((20 * n50) / n, 12);
    expect(c.kurs.procentWProgu).toBeCloseTo(((n - n50) * 100) / n, 12);
    expect(c.stabilnosc.drazkiRms).toBeCloseTo(12, 9);
    expect(c.stabilnosc.przyspieszenieRms).toBeGreaterThan(0);
    expect(w.przebiegi).toHaveLength(1);
    expect(w.przebiegi[0]).toMatchObject({ nr: 1, ukonczony: true, czasS: c.czasS });
    expect(w.przebiegi[0].zatrzymania.map((z) => [z.punkt, z.zatrzymano, r3(z.odlegloscM)])).toEqual([['K4', true, 0.707], ['K3', true, 0.707], ['K2', true, 0.707]]);
    expect(c.zatrzymania).toEqual({ wymagane: 3, brak: 0 });
    // po ukończeniu toru miary stoją, liczy się tylko bezpieczeństwo; przyziemienie kończy ocenę
    p.to(0, 2.5, 0, 30);
    expect(o.wynik().calosc).toEqual(c);
    p.land();
    expect(o.wynik().koniec).toBe('przyziemienie');
    expect(o.wynik().tor).toBe('ukonczony');
  });

  it('brak wymaganego zatrzymania – odnotowany, ocena toru trwa dalej (decyzja 2)', () => {
    const o = nowa('cw1');
    cw1(o, { stopK3: false });
    const w = o.wynik();
    expect(w.tor).toBe('ukonczony');
    expect(w.przebiegi[0].zatrzymania.map((z) => [z.punkt, z.zatrzymano])).toEqual([['K4', true], ['K3', false], ['K2', true]]);
    expect(w.przebiegi[0].zatrzymania[1].odlegloscM).toBeNull();
    expect(w.calosc.zatrzymania).toEqual({ wymagane: 3, brak: 1 });
  });

  /** Ćw. 1 z innym dolotem do K4 (`doK4` – od K1 po wylocie do miejsca, z którego lot idzie dalej do K3). */
  const cw1K4 = (o, doK4) => {
    const p = pilot(o);
    p.to(0, 2.5, 0, 30);
    p.to(-9.5, 2.5, -5.5, 30, 2);
    p.hover(180);
    doK4(p);
    p.to(9.5, 2.5, -24.5, 30);
    p.hover(180);
    p.to(-9.5, 2.5, -24.5, 30);
    p.hover(180);
    p.to(-9.5, 2.5, -4.5, 30);
    expect(o.ukonczony).toBe(true);
    return o.wynik().przebiegi[0].zatrzymania[0];
  };

  it('wolny dolot do narożnika (0,25 m/s od 2 m) i zawis nad pachołkiem – zaliczone, z najmniejszą odległością', () => {
    // prędkość < 0,3 m/s już od początku dolotu: 1 s mija ok. 1,8 m od K4, a zawis nad pachołkiem trwa dalej
    const k4 = cw1K4(nowa('cw1'), (p) => {
      p.to(7.5, 2.5, -5.5, 30); // 2,5 m przed K4 (x = 10)
      p.to(10.3, 2.5, -5.5, 30, 0.25); // wolno; najbliżej K4 przy x = 10 (0,5 m), koniec 0,58 m
      p.hover(180);
    });
    expect(k4.punkt).toBe('K4');
    expect(k4.zatrzymano).toBe(true);
    expect(k4.odlegloscM).toBeCloseTo(0.5, 6); // krok dyskretny: x = 10 ± 0,001 m
    expect(k4.odlegloscM).toBeLessThan(Math.hypot(0.3, 0.5) - 0.05); // najmniejsza, nie z końca zatrzymania (0,58 m)
  });

  it('liczy się pierwsze zaliczone zatrzymanie w narożniku – późniejsze, bliższe nie zmienia odległości', () => {
    const k4 = cw1K4(nowa('cw1'), (p) => {
      p.to(9.2, 2.5, -5.4, 30); // 0,89 m od K4
      p.hover(180);
      p.to(9.9, 2.5, -5.1, 30); // 0,14 m od K4
      p.hover(180);
    });
    expect(k4.zatrzymano).toBe(true);
    expect(r3(k4.odlegloscM)).toBe(r3(Math.hypot(0.8, 0.4)));
  });

  it('zatrzymanie w całości dalej niż 1 m od narożnika – niezaliczone; postój krótszy niż 1 s – niezaliczony', () => {
    const daleko = cw1K4(nowa('cw1'), (p) => {
      p.to(8.6, 2.5, -5.5, 30); // 1,49 m od K4
      p.hover(240);
      p.to(9.5, 2.5, -5.5, 30); // dalej bez zatrzymania nad K4
    });
    expect(daleko).toMatchObject({ punkt: 'K4', zatrzymano: false, odlegloscM: null });
    const krotko = cw1K4(nowa('cw1'), (p) => {
      p.to(9.5, 2.5, -5.5, 30);
      p.hover(100); // < 1 s (120 kroków)
    });
    expect(krotko).toMatchObject({ punkt: 'K4', zatrzymano: false, odlegloscM: null });
  });

  it('bez zawisu (krótszego niż 1 s) w punkcie początkowym ocena toru nie rusza; przyziemienie → tor niepełny', () => {
    const o = nowa('cw1');
    const { p } = cw1(o, { hoverStart: 100 });
    expect(o.wynik().calosc.czasS).toBe(0);
    expect(o.wynik().calosc.wysokosc.maks).toBeNull();
    p.land();
    const w = o.wynik();
    expect(w).toMatchObject({ tor: 'niepelny', koniec: 'przyziemienie' });
    expect(w.przebiegi[0].ukonczony).toBe(false);
  });

  // Wylot z zawisu (decyzja Wojtka z 08.12.2026, wariant A; wersja miar 3): pierwszy z warunków – prędkość ≥ 0,3 m/s
  // przez ≥ 1 s albo odległość > 1 m od punktu startu; start oceny cofnięty do początku serii ≥ 0,3 m/s (ILUSTRACYJNE).
  describe('wylot z zawisu (start oceny toru)', () => {
    /** Zawis nad K1 (−10, 2, −5) – ćw. 1, potwierdzony (150 kroków > 1 s). */
    const zawisK1 = () => {
      const o = nowa('cw1');
      const p = pilot(o);
      p.to(0, 2, 0, 0);
      p.to(-10, 2, -5, 0, 2);
      p.hover(150);
      expect(o.faza).toBe('zawis');
      return { o, p };
    };
    const czas = (o) => o.wynik().calosc.czasS;

    it('(a) ostre korekty (0,5 m/s przez 0,1 s, dron nadal nad K1) nie startują oceny', () => {
      const { o, p } = zawisK1();
      for (let i = 0; i < 4; i++) {
        p.to(-10 + (i % 2 ? 0 : 0.05), 2, -5, 0, 0.5); // 0,05 m w 12 krokach = 0,5 m/s
        p.hover(60);
      }
      expect(o.faza).toBe('zawis');
      expect(czas(o)).toBe(0);
      expect(o.wynik().calosc.wysokosc.maks).toBeNull();
      expect(o.wynik().kursOdniesieniaDeg).toBeNull();
    });

    it('(b) powolny wylot (0,2 m/s, poniżej progu): start w kroku przekroczenia 1 m, kurs odniesienia z tego kroku', () => {
      const { o, p } = zawisK1();
      for (let k = 1; k <= 900; k++) { // 1,5 m w 900 krokach = 0,2 m/s; heading = numer kroku (mod 360)
        p.step(-10 + (1.5 * k) / 900, 2, -5, k % 360);
        if (k === 600) { // dokładnie 1 m – jeszcze zawis
          expect(o.faza).toBe('zawis');
          expect(czas(o)).toBe(0);
        }
        if (k === 601) expect(czas(o)).toBe(1 / HZ);
      }
      expect(czas(o)).toBeCloseTo(300 / HZ, 12); // kroki 601–900
      expect(o.wynik().kursOdniesieniaDeg).toBe(601 % 360);
    });

    it('(c) wylot ≥ 0,3 m/s przez ≥ 1 s w promieniu 1 m: start po 1 s, czasS cofnięty do początku serii, kurs z pierwszego kroku serii', () => {
      const { o, p } = zawisK1();
      for (let k = 1; k <= 180; k++) { // 0,5 m/s: po 1 s (120 kroków) 0,5 m od K1
        p.step(-10 + (0.5 * k) / HZ, 2, -5, k === 1 ? 30 : 40);
        if (k === 119) expect(czas(o)).toBe(0);
        if (k === 120) {
          expect(o.faza).toBe('lot');
          expect(czas(o)).toBe(1); // kroki 1–120 policzone wstecz
        }
      }
      const w = o.wynik();
      expect(w.calosc.czasS).toBe(1.5);
      expect(w.kursOdniesieniaDeg).toBe(30);
      expect(w.calosc.kurs).toMatchObject({ maks: 10 }); // 40° wobec odniesienia 30° – od kroku 2
      expect(w.calosc.kurs.srednia).toBeCloseTo((10 * 179) / 180, 12); // krok 1 (30°) też policzony
      expect(w.calosc.wysokosc).toEqual({ prog: 1, maks: 0, srednia: 0, procentWProgu: 100 });
      expect(w.calosc.stabilnosc.drazkiRms).toBeCloseTo(12, 9); // prev pierwszego kroku = krok sprzed serii
    });

    it('(c) szybki wylot (2 m/s): przekroczenie 1 m przed upływem 1 s – start też od początku serii', () => {
      const { o, p } = zawisK1();
      p.to(-8, 2, -5, 0, 2); // 120 kroków; 1 m po 60 krokach
      expect(czas(o)).toBe(1);
    });

    it('(d) seria ≥ 0,3 m/s trwająca 0,9 s i wygaszona nie startuje oceny i nie zostawia śladu w miarach', () => {
      const { o, p } = zawisK1();
      expect(p.to(-9.55, 2, -5, 50, 0.5)).toBe(108); // 0,9 s
      p.hover(150);
      expect(o.faza).toBe('zawis');
      expect(czas(o)).toBe(0);
      expect(o.wynik().kursOdniesieniaDeg).toBeNull();
      const n = p.to(-5, 2, -5, 0, 1); // właściwy wylot
      const w = o.wynik();
      expect(w.calosc.czasS * HZ).toBeCloseTo(n, 9); // tylko kroki właściwego wylotu
      expect(w.kursOdniesieniaDeg).toBe(0);
      expect(w.calosc.kurs.maks).toBe(0);
    });
  });

  it('przerwanie w połowie (przyziemienie) – tor niepełny; dalsze kroki nie zmieniają oceny (jedna próba)', () => {
    const o = nowa('cw1');
    const p = pilot(o);
    p.to(0, 2, 0, 0);
    p.to(-10, 2, -5, 0, 2);
    p.hover(150);
    p.to(10, 2, -5, 0);
    p.land();
    const w = o.wynik();
    expect(w).toMatchObject({ tor: 'niepelny', koniec: 'przyziemienie' });
    expect(w.calosc.czasS).toBeGreaterThan(19);
    p.to(10, 2, -5, 0); // kolejny start w tej samej sesji – bez oceny
    p.hover(200);
    expect(o.wynik()).toEqual(w);
  });

  it('kurs na przejściu 359°/0° (ćw. 6, kurs stały 0°): odchyłka 0,5°, nie 359,5°; dwa przebiegi z nawrotem bez oceny', () => {
    const o = nowa('cw6');
    const p = pilot(o);
    p.to(0, 2, 0, 0);
    p.to(0, 2, -6, 0);
    p.hover(150);
    const circle = (dir, nawrot) => {
      for (let k = 1; k <= 3200; k++) { // ok. 2π·4 m przy 1 m/s = 3016 kroków + zapas za końcem
        const th = Math.PI + (dir * k) / (4 * HZ);
        p.step(4 * Math.sin(th), 2, -10 - 4 * Math.cos(th), k & 1 ? 359.5 : 0.5);
      }
      p.to(0, 2, -6, 0);
      if (nawrot) p.hover(150, 180); // nawrót: obrót na zawisie – bez oceny
      p.hover(150, 0);
    };
    circle(-1, true);
    expect(o.wynik().przebiegi[0].ukonczony).toBe(true);
    expect(o.wynik().tor).toBe('niepelny');
    circle(1, false);
    const w = o.wynik();
    expect(w.tor).toBe('ukonczony');
    for (const pb of w.przebiegi) {
      expect(pb.ukonczony).toBe(true);
      expect(pb.kurs).toEqual({ prog: 10, maks: 0.5, srednia: 0.5, procentWProgu: 100 });
      expect(pb.tor.maks).toBeLessThan(0.01);
    }
    expect(w.calosc.czasS).toBeCloseTo(w.przebiegi[0].czasS + w.przebiegi[1].czasS, 9);
  });
});

// ---------- przelot idealny po torze z danych: każde ćwiczenie i wariant ----------
function idealny(id, wariant) {
  const o = nowa(id, wariant);
  const T = o.tor;
  const p = pilot(o);
  const kursW = (e, x, z, pb) => {
    if (T.kurs.regula === 'staly') return T.kurs.deg;
    if (T.kurs.regula === 'odniesienie') return 0;
    if (T.kurs.regula === 'na-pacholek') return bearingDeg(e.cx - x, e.cz - z);
    return rzut(e, x, z).kurs;
  };
  p.to(0, 2, 0, 0);
  T.przebiegi.forEach((pb) => {
    const h0 = wysokoscW(pb.profil, 0);
    const e0 = pb.elementy[0];
    p.to(pb.start.x, h0, pb.start.z, p.L.model.heading, 2);
    p.hover(150, kursW(e0, pb.start.x, pb.start.z, pb));
    pb.elementy.forEach((e, i) => {
      const last = i === pb.elementy.length - 1;
      const kmax = last ? Math.ceil(e.L * HZ) + 2 : Math.floor(e.L * HZ); // bez wyjścia za koniec elementu w środku toru
      for (let k = 1; k <= kmax; k++) {
        const t = k / HZ;
        const q = punktElementu(e, t);
        p.step(q.x, wysokoscW(pb.profil, pb.s0[i] + Math.min(t, e.L)), q.z, kursW(e, q.x, q.z, pb));
      }
      if (!last && T.zatrzymania) p.hover(150);
    });
  });
  return o;
}

describe('przelot idealny po torze zadanym – każde ćwiczenie i wariant', () => {
  it('tor ukończony, odchyłki ≈ 0, 100 % w progu; zatrzymania zaliczone', () => {
    for (const c of CWICZENIA.cwiczenia.filter((x) => x.tor)) {
      for (const w of warianty(c)) {
        const o = idealny(c.id, w);
        const r = o.wynik();
        const tag = `${c.id} ${w}`;
        expect(r.tor, tag).toBe('ukonczony');
        expect(r.przebiegi.every((pb) => pb.ukonczony), tag).toBe(true);
        expect(r.calosc.wysokosc.maks, tag).toBeLessThan(1e-9);
        expect(r.calosc.tor.maks, tag).toBeLessThan(0.02);
        expect(r.calosc.kurs.maks, tag).toBeLessThan(1e-6);
        expect(r.calosc.kurs.procentWProgu, tag).toBe(100);
        expect(r.calosc.czasS, tag).toBeGreaterThan(o.tor.przebiegi[0].dlugosc * o.tor.przebiegi.length - 1);
        if (r.calosc.zatrzymania) expect(r.calosc.zatrzymania.brak, tag).toBe(0);
        expect(r.bezpieczenstwo.obrys.czasPozaS, tag).toBe(0);
      }
    }
  });
});

// ---------- bezpieczeństwo ----------
describe('bezpieczeństwo (decyzja 6)', () => {
  it('obrys: od wejścia w tor; czas ponad margines 1 m i największa odległość', () => {
    const o = nowa('cw1');
    const p = pilot(o);
    p.to(0, 2, 0, 0);
    p.to(0, 2, 3, 0); // dolot poza obrysem (8 m) – przed wejściem w tor, nie liczy się
    p.to(-10, 2, -5, 0, 2);
    p.hover(150);
    p.to(0, 2, -2, 0); // 3 m poza bokiem K1–K4
    p.to(10, 2, -5, 0);
    const b = o.wynik().bezpieczenstwo.obrys;
    expect(b.maksOdlegloscM).toBeCloseTo(3, 12);
    // kroki z odległością > 1 m: z > −4 na obu odcinkach (liniowo od −5 do −2 i z powrotem)
    expect(b.czasPozaS).toBeGreaterThan(0);
    expect(b.czasPozaS).toBeLessThan(o.wynik().calosc.czasS);
    expect(b.margines).toBe(1);
  });

  it('prędkość względem ziemi (pozioma) – tylko w kategorii szczególnej, przez cały lot (także dolot); 120 m – w obu', () => {
    const lot = (cat) => {
      const o = nowa('cw1', null, cat);
      const p = pilot(o);
      p.to(0, 2, 0, 0);
      p.to(0, 121, 0, 0, 10); // wznoszenie 10 m/s – prędkość pionowa nie liczy się do prędkości względem ziemi
      p.hover(240);
      p.to(0, 2, 0, 0, 10);
      const n6 = p.to(-12, 2, 0, 0, 6);
      p.to(-10, 2, -5, 0, 1);
      return { w: o.wynik().bezpieczenstwo, n6 };
    };
    const s = lot('szczegolna');
    expect(s.w.predkosc.prog).toBe(5);
    expect(s.w.predkosc.maksMs).toBeCloseTo(6, 9);
    expect(s.w.predkosc.czasPowyzejS).toBe(s.n6 / HZ);
    expect(s.w.odlegloscOdZiemi.maksM).toBe(121);
    expect(s.w.odlegloscOdZiemi.czasPowyzejS).toBeGreaterThanOrEqual(240 / HZ);
    const o = lot('otwarta');
    expect(o.w.predkosc).toBeNull();
    expect(o.w.odlegloscOdZiemi).toEqual(s.w.odlegloscOdZiemi);
  });

  it('rozbicie: koniec oceny, tor niepełny, przyczyna i obiekt; kolejne kroki bez zmian', () => {
    const o = nowa('cw7');
    const p = pilot(o);
    p.to(0, 2, 0, 0);
    p.to(0, 2, -6, 0);
    p.hover(150);
    p.to(1, 2, -7, 0);
    p.L.model.crash = { przyczyna: 'obiekt', predkosc: 1, miejsce: { x: 1, y: 2, z: -7 } };
    p.L.model.crashObiekt = 'K5';
    p.hover(1);
    const w = o.wynik();
    expect(w).toMatchObject({ tor: 'niepelny', koniec: 'rozbicie' });
    expect(w.bezpieczenstwo.rozbicie).toEqual({ przyczyna: 'obiekt', obiekt: 'K5' });
    p.hover(100);
    expect(o.wynik()).toEqual(w);
  });
});

// ---------- prawdziwy lot: na żywo = z odtworzenia ----------
const options = (seed = 7, flightCategory = 'otwarta') => sessionStartOptions({
  profileId: 'm4t', flightCategory, seed, areaId: 'szkoleniowy', world: areaCollisionWorld('szkoleniowy'),
});

/** Lot autopilotem po punktach { x, y, z, heading, hold, vmax }; po każdym punkcie zawis `hold` kroków. */
function flyPlan(session, plan) {
  for (const wp of plan) {
    for (let n = 0; n < 120 * 60 && session.running; n++) {
      const m = session.loop.model;
      if (settledAt(m, wp.x, wp.y, wp.z, { tolPos: 0.15, heading: wp.heading, tolHeading: 1 })) break;
      session.stepTick(holdAt(m, wp.x, wp.y, wp.z, { heading: wp.heading, vmax: wp.vmax ?? 2 }));
    }
    for (let n = 0; n < (wp.hold ?? 0) && session.running; n++) session.stepTick(holdAt(session.loop.model, wp.x, wp.y, wp.z, { heading: wp.heading }));
  }
}
const CW1_PLAN = [
  { x: 0, y: 2, z: 0, heading: 0 },
  { x: -10, y: 2, z: -5, heading: 0, hold: 180 },
  { x: 10, y: 2, z: -5, heading: 0, hold: 180 },
  { x: 10, y: 2, z: -25, heading: 0, hold: 180 },
  { x: -10, y: 2, z: -25, heading: 0, hold: 180 },
  { x: -10, y: 2, z: -4, heading: 0, vmax: 1 },
  { x: 0, y: 2, z: 0, heading: 0 },
];

function sesja() {
  const session = new FlightSession({ profiles: PROFILES });
  return { session, ex: new ExerciseSession({ session, cwiczeniaSha256: SHA }) };
}

/** Ocena z odtworzenia dziennika: replay + onStep, ocena dopisana przez ocenaFn (ten sam kod co na żywo). */
function zOdtworzenia(log) {
  const l = importLog(exportLog(log));
  const { exerciseId, wariant, flightCategory } = l.meta.exercise;
  const o = utworzOcene({ exerciseId, wariant, coneData: CONES, flightCategory });
  const r = replay(l, {
    profiles: PROFILES, world: areaCollisionWorld('szkoleniowy'),
    onStep: (loop) => o.observe(loop),
    ocenaFn: (loop) => {
      o.observe(loop);
      return { wersja: OCENA_WERSJA, miary: o.wynik() };
    },
  });
  expect(r.mismatches).toEqual([]);
  return { miary: r.loop.log.meta.exercise.ocena.miary, o, r };
}

describe('ten sam lot: ocena na żywo = ocena z odtworzenia', () => {
  it('ćw. 1 autopilotem: tor ukończony, przyziemienie; miary z dziennika = z odtworzenia (przez JSON)', () => {
    const { session, ex } = sesja();
    ex.start(options(), {}, { exerciseId: 'cw1', wariant: null });
    ex.setGrade(4, 'do-poprawy');
    flyPlan(session, CW1_PLAN);
    for (let n = 0; n < 2000 && !session.loop.model.landed; n++) session.stepTick({ throttle: -1 });
    expect(ex.ocena.wynik()).toMatchObject({ tor: 'ukonczony', koniec: 'przyziemienie' });
    const log = session.finish({ przyczyna: 'reset' });
    const zapis = JSON.parse(exportLog(log)).meta.exercise.ocena;
    expect(zapis).toMatchObject({ wersja: 3, cwiczeniaSha256: SHA, uwagiInstruktora: '' });
    expect(zapis.ocenaInstruktora).toEqual({ 1: 'nie-oceniono', 2: 'nie-oceniono', 3: 'nie-oceniono', 4: 'do-poprawy', 5: 'nie-oceniono', 6: 'nie-oceniono' });
    expect(zapis.miary.calosc.zatrzymania).toEqual({ wymagane: 3, brak: 0 });
    expect(zapis.miary.calosc.wysokosc.procentWProgu).toBe(100);
    expect(zOdtworzenia(log).miary).toEqual(zapis.miary);
  });

  it('ćw. 1 autopilotem z wolnym dolotem do K4 (0,25 m/s od 2 m): zatrzymanie zaliczone; na żywo = z odtworzenia', () => {
    const { session, ex } = sesja();
    ex.start(options(3), {}, { exerciseId: 'cw1', wariant: null });
    flyPlan(session, [
      ...CW1_PLAN.slice(0, 2),
      { x: 8, y: 2, z: -5, heading: 0 },
      { x: 10, y: 2, z: -5, heading: 0, hold: 180, vmax: 0.25 },
      ...CW1_PLAN.slice(3),
    ]);
    for (let n = 0; n < 2000 && !session.loop.model.landed; n++) session.stepTick({ throttle: -1 });
    const log = session.finish({ przyczyna: 'reset' });
    const live = JSON.parse(exportLog(log)).meta.exercise.ocena.miary;
    expect(live).toMatchObject({ tor: 'ukonczony', koniec: 'przyziemienie' });
    expect(live.przebiegi[0].zatrzymania[0]).toMatchObject({ punkt: 'K4', zatrzymano: true });
    expect(live.przebiegi[0].zatrzymania[0].odlegloscM).toBeLessThan(0.2);
    expect(live.calosc.zatrzymania).toEqual({ wymagane: 3, brak: 0 });
    expect(zOdtworzenia(log).miary).toEqual(live);
  });

  it('rozbicie (ćw. 7, kategoria szczególna): krok rozbicia policzony raz; na żywo = z odtworzenia', () => {
    const { session, ex } = sesja();
    ex.start(options(11, 'szczegolna'), {}, { exerciseId: 'cw7', wariant: null });
    let kroki = 0;
    const krok = ex.ocena._krok.bind(ex.ocena);
    ex.ocena._krok = (...a) => {
      kroki += 1;
      return krok(...a);
    };
    flyPlan(session, [
      { x: 0, y: 2, z: 0, heading: 0 },
      { x: 0, y: 2, z: -6, heading: 180, hold: 180 },
      { x: 2, y: 2, z: -7, heading: 210, vmax: 0.5 },
      { x: 0, y: 0.2, z: -10, heading: 180, vmax: 1 }, // w pachołek K5
    ]);
    expect(session.running).toBe(false);
    const log = session.logs[0];
    expect(log.end.przyczyna).toBe('rozbicie');
    expect(kroki).toBe(log.end.tick); // każdy krok raz, także krok rozbicia (doliczony w ocenaFn)
    const live = log.meta.exercise.ocena.miary;
    expect(live).toMatchObject({ tor: 'niepelny', koniec: 'rozbicie' });
    expect(live.bezpieczenstwo.rozbicie).toEqual({ przyczyna: 'obiekt', obiekt: 'K5' });
    expect(live.bezpieczenstwo.predkosc).not.toBeNull();
    expect(live.calosc.czasS).toBeGreaterThan(0);
    const z = zOdtworzenia(log);
    expect(z.miary).toEqual(live);
    expect(z.o.tick).toBe(log.end.tick);
    // ocena instruktora po rozbiciu – edycja do nowej sesji
    ex.setGrade(6, 'zaliczone');
    expect(log.meta.exercise.ocena.ocenaInstruktora['6']).toBe('zaliczone');
    ex.start(options(), {}, { exerciseId: 'cw7', wariant: null });
    expect(ex.grades['6']).toBe('nie-oceniono');
    ex.setGrade(6, 'do-poprawy');
    expect(log.meta.exercise.ocena.ocenaInstruktora['6']).toBe('zaliczone');
  });

  it('obserwacja kroków przez opakowanie stepTick: bez zmian skrótów i zdarzeń wobec lotu bez oceny', () => {
    const base = { profiles: PROFILES, profileId: 'm4t', flightCategory: 'otwarta', seed: 5, areaId: 'szkoleniowy', world: areaCollisionWorld('szkoleniowy') };
    const a = new SimLoop(base);
    const b = obserwujKroki(new SimLoop({ ...base, exerciseId: 'cw1' }), utworzOcene({ exerciseId: 'cw1', coneData: CONES, flightCategory: 'otwarta' }));
    for (let t = 0; t < 600; t++) {
      const f = { throttle: t < 200 ? 1 : 0, pitch: t > 300 ? 0.5 : 0 };
      a.stepTick(f);
      b.stepTick(f);
    }
    expect(b.log.samples).toEqual(a.log.samples);
    expect(b.log.events).toEqual(a.log.events);
    expect(b.hash()).toBe(a.hash());
  });
});

// ---------- dane, teksty, determinizm ----------
describe('dane, teksty, determinizm', () => {
  it('ocena instruktora: domyślnie „nie oceniono”, wartości z decyzji 9; zła wartość – błąd', () => {
    const { ex } = sesja();
    expect(Object.values(ex.grades)).toEqual(Array(6).fill('nie-oceniono'));
    expect(() => ex.setGrade(7, 'zaliczone')).toThrow();
    expect(() => ex.setGrade(1, 'dobrze')).toThrow();
  });

  it('nowe liczby w cwiczenia.json, ILUSTRACYJNE; STS-01 z przepisy.md', () => {
    expect(CWICZENIA.ocena).toMatchObject({ zatrzymanie: { predkoscMs: 0.3, czasS: 1 }, punkt: { promienM: 1, wysokoscM: 1 }, status: 'ilustracyjne' });
    expect(CWICZENIA.bezpieczenstwo).toMatchObject({ predkoscMs: 5, odlegloscOdZiemiM: 120 });
    for (const c of CWICZENIA.cwiczenia.filter((x) => x.tor)) expect(c.tor.status, c.id).toBe('ilustracyjne');
  });

  it('teksty wyniku – w komunikaty.md; tabela wyniku z liczb', () => {
    for (const [k, t] of Object.entries(WYNIK_TEKSTY)) expect(kom, k).toContain(`„${t}”`);
    for (const t of ['Wynik', 'Ocena instruktora']) {
      expect(readFileSync('index.html', 'utf8')).toContain(`<h2>${t}</h2>`);
      expect(kom, t).toContain(`„${t}”`);
    }
    expect(readFileSync('index.html', 'utf8')).toContain(WYNIK_TEKSTY.wskazowka);
    const o = nowa('cw1');
    cw1(o);
    const html = resultTableHtml(o.wynik());
    expect(html).toContain('0,50 / 0,50 / 100 %');
    expect(html).toContain('K3 0,71 m');
  });

  it('src/training/tor.js i ocena.js: tylko + − × ÷, Math.sqrt/abs/floor/min/max i dmath; poza SIM_PATHS', () => {
    for (const f of ['src/training/tor.js', 'src/training/ocena.js']) {
      const code = readFileSync(f, 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
      const used = [...code.matchAll(/Math\.(\w+)/g)].map((x) => x[1]);
      expect(used.filter((u) => !['sqrt', 'abs', 'floor', 'min', 'max', 'PI'].includes(u)), f).toEqual([]);
      expect(code, f).not.toMatch(/\*\*|Date|performance|random|\s%\s/);
      expect(SIM_PATHS.includes(f)).toBe(false);
    }
  });
});
