// Miary oceny ćwiczeń 1–9 (P17 etap 4; plan §f; decyzje Wojtka z 05.12.2026 – „P17 etap 4”). Bez DOM, poza SIM_PATHS.
//
// - Jeden kod na żywo i z odtworzenia: `observe(loop)` po każdym kroku – w aplikacji przez opakowanie stepTick instancji
//   pętli (`obserwujKroki`), w Node przez `replay(log, { onStep })`. Przy rozbiciu finish() i ocenaFn działają wewnątrz
//   stepTick, przed obserwacją kroku – dlatego ocenaFn najpierw woła `observe(loop)` (dolicza ostatni krok), a każdy krok
//   liczy się raz (strażnik numeru kroku).
// - Tylko odczyt stanu (pos, vel, heading, landed, crash, ostatnia ramka wejścia); bez zmiany modelu i skrótów.
// - Arytmetyka jak w scenariuszach: + − × ÷, Math.sqrt/abs/floor/min/max i dmath (Chrome = Node). Liczby merytoryczne
//   (progi, zatrzymanie, punkt, STS-01) – z cwiczenia.json, nie z kodu.
//
// Przebieg toru (decyzje 1, 2, 5, 7 z 05.12.2026 i odpowiedzi Wojtka z tego dnia):
//   czeka → zawis (zatrzymanie w punkcie początkowym: do `punkt.promienM` w poziomie, ±`punkt.wysokoscM` od wysokości
//   zadanej) → lot (od wylotu – reguła niżej; w ćw. 1 kurs odniesienia = kurs w kroku startu oceny) → koniec
//   przebiegu (na ostatnim elemencie rzut mija koniec toru) → następny przebieg od zawisu w jego punkcie początkowym
//   (nawrót i powrót w ćw. 9 – bez oceny) → tor ukończony. Rzut tylko na bieżący i następny element.
// Wylot z zawisu (decyzja Wojtka z 08.12.2026, wariant A; wersja miar 3) – pierwszy z warunków: (a) prędkość ≥ progu
// zatrzymania (`zatrzymanie.predkoscMs`, ta sama prędkość co przy zatrzymaniu) nieprzerwanie co najmniej
// `zatrzymanie.czasS`; (b) odległość pozioma od punktu startu > `punkt.promienM`. Start oceny (czasS, miary, kurs
// odniesienia) cofnięty do pierwszego kroku trwającej serii ≥ progu (bez serii – krok przekroczenia promienia): kroki
// serii w zawisie są zapamiętywane (`seria`, najwyżej czasS · hz kroków) i przy wylocie liczone po kolei tym samym kodem
// co lot. Seria krótsza niż czasS (korekta w zawisie) jest porzucana bez śladu w miarach. Liczby ILUSTRACYJNE.
// Bezpieczeństwo (decyzja 6): obrys K1–K4 od pierwszego zawisu do końca toru (z nawrotem); rozbicie, prędkość (tylko
// kategoria szczególna) i odległość od ziemi – przez cały lot. Ocena kończy się (jedna próba na sesję, decyzja 7)
// przy rozbiciu albo przyziemieniu po starcie; po ukończeniu toru do tego czasu liczy się tylko bezpieczeństwo.
import { CWICZENIA, exerciseById } from './cwiczenia.js';
import { budujTor, rzut, wysokoscW, diffDeg, bearingDeg, odlegloscPozaObrysem } from './tor.js';

/** Ocena instruktora dla kryterium (decyzja 9): wartości w dzienniku. */
export const OCENY_INSTRUKTORA = Object.freeze(['nie-oceniono', 'zaliczone', 'do-poprawy']);
export const domyslnaOcenaInstruktora = () => Object.fromEntries(CWICZENIA.kryteria.map((_, i) => [String(i + 1), 'nie-oceniono']));

/** Akumulator miary z progiem: największa odchyłka, średnia, odsetek kroków w progu. */
class Prog {
  constructor(prog) {
    this.prog = prog;
    this.n = 0;
    this.suma = 0;
    this.maks = 0;
    this.wProgu = 0;
  }

  add(v) {
    this.n += 1;
    this.suma += v;
    if (v > this.maks) this.maks = v;
    if (v <= this.prog) this.wProgu += 1;
  }

  wynik() {
    if (this.n === 0) return { prog: this.prog, maks: null, srednia: null, procentWProgu: null };
    return { prog: this.prog, maks: this.maks, srednia: this.suma / this.n, procentWProgu: (this.wProgu * 100) / this.n };
  }
}

/** Zestaw miar przebiegu (albo całości). */
class Miary {
  constructor(progi) {
    this.kroki = 0;
    this.wys = new Prog(progi.wysokoscM);
    this.tor = new Prog(progi.torM);
    this.kurs = new Prog(progi.kursDeg);
    this.nDrazki = 0;
    this.drazki2 = 0;
    this.nPrzysp = 0;
    this.przysp2 = 0;
  }

  wynik(hz) {
    return {
      czasS: this.kroki / hz,
      wysokosc: this.wys.wynik(),
      tor: this.tor.wynik(),
      kurs: this.kurs.wynik(),
      stabilnosc: {
        drazkiRms: this.nDrazki ? Math.sqrt(this.drazki2 / this.nDrazki) : null,
        przyspieszenieRms: this.nPrzysp ? Math.sqrt(this.przysp2 / this.nPrzysp) : null,
      },
    };
  }
}

const AXES = ['roll', 'pitch', 'yaw', 'throttle'];

export class OcenaCwiczenia {
  /**
   * @param {object} o
   * @param {object} o.cwiczenie – wpis z cwiczenia.json (z polem `tor`)
   * @param {string|null} o.wariant
   * @param {object} o.coneData – plik pachołków (OBJECT_FILES.szkoleniowy.data)
   * @param {'otwarta'|'szczegolna'} o.flightCategory
   * @param {object} [o.dane] – całe cwiczenia.json (parametry `ocena`, `bezpieczenstwo`)
   */
  constructor({ cwiczenie, wariant, coneData, flightCategory, dane = CWICZENIA }) {
    this.cw = cwiczenie;
    this.tor = budujTor(cwiczenie, wariant, coneData);
    this.progi = cwiczenie.progi;
    this.p = dane.ocena;
    this.bp = dane.bezpieczenstwo;
    this.szczegolna = flightCategory === 'szczegolna';
    this.tick = 0;
    this.hz = null;
    this.faza = 'czeka';
    this.zamknieta = null; // null | 'przyziemienie' | 'rozbicie'
    this.wPowietrzu = false;
    this.stopKroki = 0;
    this.nrZatrzymania = 0; // numer trwającego (albo ostatniego) zatrzymania – rośnie w chwili jego potwierdzenia
    this.prev = null; // { vx, vz, frame }
    this.seria = []; // w zawisie: kroki trwającej serii prędkości ≥ progu zatrzymania (stan do liczenia miar wstecz)
    this.przedSeria = null; // `prev` sprzed pierwszego kroku serii
    this.iP = 0;
    this.iE = 0;
    this.kursOdniesienia = null;
    this.obrysAktywny = false;
    this.przebiegi = this.tor.przebiegi.map(() => ({ miary: new Miary(this.progi), ukonczony: false, zatrzymania: new Map() }));
    this.calosc = new Miary(this.progi);
    this.bez = {
      rozbicie: null,
      obrysKroki: 0, obrysMaks: 0,
      vMaks: 0, vKroki: 0,
      hMaks: 0, hKroki: 0,
    };
  }

  /** Obserwacja kroku `loop.tick` (idempotentna: każdy krok liczony raz). */
  observe(loop) {
    if (loop.tick <= this.tick) return;
    this.tick = loop.tick;
    this.hz = loop.hz;
    this._krok(loop.model, loop._lastFrame); // ramka wejścia ostatniego kroku (tylko odczyt)
  }

  get ukonczony() {
    return this.faza === 'ukonczony';
  }

  /** Wynik do pokazania: po ukończeniu toru, po przyziemieniu albo po rozbiciu (decyzja 7). */
  get gotowy() {
    return this.ukonczony || this.zamknieta !== null;
  }

  _krok(m, frame) {
    if (this.zamknieta) return;
    const hz = this.hz;
    const { x, y, z } = m.pos;
    const { x: vx, y: vy, z: vz } = m.vel;
    const v3 = Math.sqrt(vx * vx + vy * vy + vz * vz);
    const vh = Math.sqrt(vx * vx + vz * vz);
    const pz = this.p.zatrzymanie;
    if (v3 < pz.predkoscMs) this.stopKroki += 1;
    else this.stopKroki = 0;
    const stopKrokow = Math.floor(pz.czasS * hz);
    const zatrzymany = this.stopKroki >= stopKrokow;
    if (this.stopKroki === stopKrokow) this.nrZatrzymania += 1;
    if (!m.landed) this.wPowietrzu = true;

    // bezpieczeństwo – przez cały lot (rozbicie, prędkość, odległość od ziemi: płaska ziemia y = 0)
    const b = this.bez;
    if (this.szczegolna) {
      if (vh > b.vMaks) b.vMaks = vh;
      if (vh >= this.bp.predkoscMs) b.vKroki += 1;
    }
    if (y > b.hMaks) b.hMaks = y;
    if (y > this.bp.odlegloscOdZiemiM) b.hKroki += 1;

    // tor
    if (this.faza === 'czeka') {
      const t = this.tor.przebiegi[this.iP];
      const h0 = wysokoscW(t.profil, 0);
      const d = Math.sqrt((x - t.start.x) * (x - t.start.x) + (z - t.start.z) * (z - t.start.z));
      if (zatrzymany && !m.landed && d <= this.p.punkt.promienM && Math.abs(y - h0) <= this.p.punkt.wysokoscM) {
        this.faza = 'zawis';
        this.obrysAktywny = true;
      }
    }
    let wylot = null; // kroki do policzenia przy wylocie (od cofniętego startu do bieżącego)
    if (this.faza === 'zawis') {
      const t = this.tor.przebiegi[this.iP];
      const stan = {
        pos: { x, y, z }, vel: { x: vx, y: vy, z: vz }, heading: m.heading, zatrzymany,
        frame: { roll: frame.roll, pitch: frame.pitch, yaw: frame.yaw, throttle: frame.throttle },
      };
      if (this.stopKroki === 0) { // prędkość ≥ progu zatrzymania
        if (this.seria.length === 0) this.przedSeria = this.prev;
        this.seria.push(stan);
      } else {
        this.seria = [];
        this.przedSeria = null;
      }
      const d = Math.sqrt((x - t.start.x) * (x - t.start.x) + (z - t.start.z) * (z - t.start.z));
      if (this.seria.length >= stopKrokow || d > this.p.punkt.promienM) {
        wylot = this.seria.length ? this.seria : [stan];
        if (!this.seria.length) this.przedSeria = this.prev;
        this.faza = 'lot';
        this.iE = 0;
        if (this.kursOdniesienia === null) this.kursOdniesienia = wylot[0].heading;
      }
    }
    if (this.obrysAktywny) {
      const d = odlegloscPozaObrysem(this.tor.obrys, x, z);
      if (d > b.obrysMaks) b.obrysMaks = d;
      if (d > this.progi.marginesObrysuM) b.obrysKroki += 1;
    }
    if (wylot) {
      // kroki od cofniętego startu – po kolei, z `prev` każdego z nich (jak gdyby lot trwał od pierwszego)
      this.prev = this.przedSeria;
      for (const k of wylot) {
        if (this.faza !== 'lot') break;
        this._lot(k, k.frame, k.zatrzymany);
        this.prev = { vx: k.vel.x, vz: k.vel.z, frame: k.frame };
      }
      this.seria = [];
      this.przedSeria = null;
    } else if (this.faza === 'lot') this._lot(m, frame, zatrzymany);

    this.prev = { vx, vz, frame };
    if (m.crash) {
      b.rozbicie = { przyczyna: m.crash.przyczyna, obiekt: typeof m.crashObiekt === 'string' ? m.crashObiekt : null };
      this.zamknieta = 'rozbicie';
    } else if (m.landed && this.wPowietrzu) {
      this.zamknieta = 'przyziemienie';
    }
  }

  /** Krok lotu po torze; `m` – model albo zapamiętany stan kroku ({ pos, vel, heading }). */
  _lot(m, frame, zatrzymany) {
    const t = this.tor.przebiegi[this.iP];
    const pb = this.przebiegi[this.iP];
    const { x, y, z } = m.pos;
    const el = t.elementy;
    let r = rzut(el[this.iE], x, z);
    if (this.iE + 1 < el.length) {
      const r2 = rzut(el[this.iE + 1], x, z);
      if (r2.d < r.d) {
        this.iE += 1;
        r = r2;
      }
    }
    const s = t.s0[this.iE] + r.t;
    // kurs wymagany
    const k = this.tor.kurs;
    let wym = null;
    if (k.regula === 'odniesienie') wym = this.kursOdniesienia;
    else if (k.regula === 'staly') wym = k.deg;
    else if (k.regula === 'styczny') wym = r.kurs;
    else if (k.regula === 'na-pacholek') {
      const e = el[this.iE];
      wym = bearingDeg(e.cx - x, e.cz - z);
    }
    const bezKursu = t.wylaczeniaKursu.some(([a, c]) => s >= a && s <= c);
    const dh = Math.abs(y - wysokoscW(t.profil, s));
    const dk = wym === null || bezKursu ? null : Math.abs(diffDeg(m.heading, wym));
    // stabilność: zmiana wychyleń drążków na sekundę, przyspieszenie poziome (z różnicy prędkości kroków)
    let drazki = null, przysp = null;
    if (this.prev) {
      let s2 = 0;
      for (const a of AXES) {
        const d = frame[a] - this.prev.frame[a];
        s2 += d * d;
      }
      drazki = Math.sqrt(s2) * this.hz;
      const ax = m.vel.x - this.prev.vx, az = m.vel.z - this.prev.vz;
      przysp = Math.sqrt(ax * ax + az * az) * this.hz;
    }
    for (const mi of [pb.miary, this.calosc]) {
      mi.kroki += 1;
      mi.wys.add(dh);
      mi.tor.add(r.d);
      if (dk !== null) mi.kurs.add(dk);
      if (drazki !== null) {
        mi.nDrazki += 1;
        mi.drazki2 += drazki * drazki;
        mi.nPrzysp += 1;
        mi.przysp2 += przysp * przysp;
      }
    }
    // wymagane zatrzymania w narożnikach (ćw. 1–3; decyzja z 05.12.2026 – „P17 etap 4, poprawka”): zaliczone, gdy
    // w dowolnym kroku trwającego zatrzymania (prędkość < progu od co najmniej wymaganego czasu) dron jest do promienia
    // punktu w poziomie od narożnika; liczy się pierwsze zaliczone zatrzymanie, zapisana najmniejsza odległość z kroków
    // tego zatrzymania (dopóki trwa).
    if (this.tor.zatrzymania && zatrzymany) {
      for (const n of t.narozniki) {
        const d = Math.sqrt((x - n.x) * (x - n.x) + (z - n.z) * (z - n.z));
        const z0 = pb.zatrzymania.get(n.id);
        if (z0 === undefined) {
          if (d <= this.p.punkt.promienM) pb.zatrzymania.set(n.id, { d, nr: this.nrZatrzymania });
        } else if (z0.nr === this.nrZatrzymania && d < z0.d) z0.d = d;
      }
    }
    // koniec przebiegu: ostatni element, rzut minął koniec toru
    if (this.iE === el.length - 1 && r.u >= el[this.iE].L) {
      pb.ukonczony = true;
      this.iP += 1;
      if (this.iP < this.tor.przebiegi.length) {
        this.faza = 'czeka';
      } else {
        this.faza = 'ukonczony';
        this.obrysAktywny = false;
      }
    }
  }

  /** Miary do meta.exercise.ocena.miary (liczby bez zaokrągleń; zaokrągla widok). */
  wynik() {
    const hz = this.hz ?? 1;
    const b = this.bez;
    const zatrz = (pb, t) => (this.tor.zatrzymania
      ? t.narozniki.map((n) => ({ punkt: n.id, zatrzymano: pb.zatrzymania.has(n.id), odlegloscM: pb.zatrzymania.get(n.id)?.d ?? null }))
      : null);
    const przebiegi = this.przebiegi.map((pb, i) => ({
      nr: i + 1,
      ukonczony: pb.ukonczony,
      ...pb.miary.wynik(hz),
      zatrzymania: zatrz(pb, this.tor.przebiegi[i]),
    }));
    const wszystkie = przebiegi.flatMap((p) => p.zatrzymania ?? []);
    return {
      tor: this.ukonczony ? 'ukonczony' : 'niepelny',
      koniec: this.zamknieta,
      kursOdniesieniaDeg: this.tor.kurs.regula === 'odniesienie' ? this.kursOdniesienia : null,
      przebiegi,
      calosc: {
        ...this.calosc.wynik(hz),
        zatrzymania: this.tor.zatrzymania ? { wymagane: wszystkie.length, brak: wszystkie.filter((z) => !z.zatrzymano).length } : null,
      },
      bezpieczenstwo: {
        rozbicie: b.rozbicie,
        obrys: { margines: this.progi.marginesObrysuM, czasPozaS: b.obrysKroki / hz, maksOdlegloscM: b.obrysMaks },
        predkosc: this.szczegolna ? { prog: this.bp.predkoscMs, maksMs: b.vMaks, czasPowyzejS: b.vKroki / hz } : null,
        odlegloscOdZiemi: { prog: this.bp.odlegloscOdZiemiM, maksM: b.hMaks, czasPowyzejS: b.hKroki / hz },
      },
    };
  }
}

/** Ocena ćwiczenia `exerciseId` (tor z danych i położeń pachołków); błąd danych / geometrii – wyjątek. */
export function utworzOcene({ exerciseId, wariant = null, coneData, flightCategory }) {
  const cwiczenie = exerciseById(exerciseId);
  if (!cwiczenie || !cwiczenie.tor) throw new Error(`Ćwiczenie ${exerciseId}: brak toru zadanego`);
  return new OcenaCwiczenia({ cwiczenie, wariant, coneData, flightCategory });
}

/**
 * Obserwacja kroków na żywo: opakowuje stepTick tej instancji pętli (bez zmian w loop.js i session.js). Po każdym kroku
 * `ocena.observe(loop)`; krok rozbicia doliczony już przez ocenaFn w finish() – strażnik numeru kroku nie liczy go drugi raz.
 */
export function obserwujKroki(loop, ocena) {
  const step = loop.stepTick;
  loop.stepTick = function stepTickZOcena(input) {
    step.call(this, input);
    ocena.observe(this);
  };
  return loop;
}
