// Wyniki lotów w paczce kursowej (decyzje z 01.01.2027): zapis sesji kursanta (ZapisLotu) i kolejka do serwera
// (KolejkaWynikow). Bez DOM, poza SIM_PATHS; symulację i ocenę tylko czyta. Zapisywane są wyłącznie loty kursanta
// w zajęciach „Szkolenie z wynikami”; w trenażerze nic nie trafia ani do kolejki, ani na serwer.
import { OCENA_WERSJA } from '../training/cwiczenia.js';
import { FlightTimer } from './screenLogic.js';

export const PRZEDROSTEK = 'dron-sym.kurs.wynik.'; // klucz localStorage: przedrostek + identyfikator wpisu
// Wartości przyjęte (bez źródła w przepisach lub normach):
export const LIMIT_KOLEJKI = 200; // wpisów na komputer, wszystkie konta razem (ok. 0,4 MB z 5 MB localStorage)
export const WYSYLKA_CO_MS = 15_000; // odstęp ponawiania po nieudanej wysyłce
export const WYSYLKA_LIMIT_MS = 5000; // najdłuższe czekanie na odpowiedź
export const WYLOGOWANIE_LIMIT_MS = 3000; // polecenie Wojtka, 01.01.2027: najwyżej 3 s

/** Teksty robocze – docs/wiedza/komunikaty.md, „Wyniki lotów i tryby zajęć”. */
export const TEKSTY_WYNIKOW = Object.freeze({
  wyniki: 'Wyniki lotów widzi instruktor',
  trenazer: 'Trenażer – wyniki nie są zapisywane',
  wskazowkaTrenazera: 'Ocena automatyczna to wskazówka.',
  czeka: 'Wyniki do wysłania: {N}',
  odrzucone: 'Serwer odrzucił wyniki: {N}',
  niezapisane: 'Wynik niezapisany na tym komputerze. Nie zamykaj karty, powiedz instruktorowi.',
});

/**
 * Kolejka wpisów w localStorage. Każdy wpis ma osobny klucz i konto, więc dwie karty nie nadpisują sobie całej kolejki,
 * a wpisy innego konta nigdy nie wychodzą pod bieżącym. Wpis znika dopiero po potwierdzeniu tej samej lub nowszej zmiany.
 */
export class KolejkaWynikow {
  /** @param {{ storage: Storage|null, fetchFn?: typeof fetch, naZiemi: () => boolean }} o */
  constructor({ storage, fetchFn = (...a) => fetch(...a), naZiemi }) {
    this.storage = storage;
    this.fetchFn = fetchFn;
    this.naZiemi = naZiemi;
    /** Wpisy, których nie dało się zapisać w localStorage (limit, brak miejsca) – wysyłane, ale giną z kartą. */
    this.pamiec = new Map();
    /** Odrzucone trwale: id → zmiana. Zostają w kolejce; kolejna próba dopiero po ponownym wejściu na stronę. */
    this.odrzucone = new Map();
    this.konto = null;
    this.trwa = null; // trwająca wysyłka
    this.nextAt = -Infinity;
    this.stan = { czeka: 0, odrzucone: 0, niezapisane: 0 };
  }

  #klucze() {
    try {
      return Array.from({ length: this.storage.length }, (_, i) => this.storage.key(i)).filter((k) => k?.startsWith(PRZEDROSTEK));
    } catch {
      return []; // brak localStorage
    }
  }

  #odczyt(klucz) {
    try {
      const w = JSON.parse(this.storage.getItem(klucz));
      return typeof w?.konto === 'string' && Number.isInteger(w.wpis?.zmiana) && klucz === PRZEDROSTEK + w.wpis.id ? w : null;
    } catch {
      return null; // obcy albo uszkodzony zapis – pomijany, nie kasowany
    }
  }

  /** Wpisy konta od najstarszego lotu (z localStorage i z pamięci). */
  wpisy(konto) {
    return [...this.#klucze().map((k) => this.#odczyt(k)), ...this.pamiec.values()]
      .filter((w) => w?.konto === konto)
      .map((w) => w.wpis)
      .sort((a, b) => a.start - b.start);
  }

  #czyOdrzucony = (w) => this.odrzucone.get(w.id) >= w.zmiana;

  #policz() {
    const wpisy = this.konto === null ? [] : this.wpisy(this.konto);
    const odrzucone = wpisy.filter(this.#czyOdrzucony).length;
    this.stan = { czeka: wpisy.length - odrzucone, odrzucone, niezapisane: this.pamiec.size };
  }

  /** Zapis synchroniczny (także w pagehide). Nad limitem nic nie jest kasowane – nowy wpis zostaje tylko w pamięci karty. */
  zapisz(konto, wpis) {
    const klucz = PRZEDROSTEK + wpis.id;
    try {
      const klucze = this.#klucze();
      if (!klucze.includes(klucz) && klucze.length >= LIMIT_KOLEJKI) throw new Error('limit');
      this.storage.setItem(klucz, JSON.stringify({ konto, wpis }));
      this.pamiec.delete(wpis.id);
    } catch {
      this.pamiec.set(wpis.id, { konto, wpis });
    }
    this.nextAt = -Infinity;
    this.#policz();
  }

  #potwierdz(id, zmiana) {
    if (this.pamiec.get(id)?.wpis.zmiana <= zmiana) this.pamiec.delete(id);
    const klucz = PRZEDROSTEK + id;
    if (this.#odczyt(klucz)?.wpis.zmiana <= zmiana) this.storage.removeItem(klucz); // nowsza zmiana w czasie wysyłki – zostaje
  }

  /** Co klatkę: wysyłka tylko na ziemi, jedna naraz. `konto` – zalogowany kursant albo null. */
  tick(nowMs, konto) {
    if (konto !== this.konto) {
      this.konto = konto;
      this.nextAt = -Infinity;
      this.#policz();
    }
    if (konto === null || this.trwa || nowMs < this.nextAt || !this.naZiemi()) return;
    this.nextAt = nowMs + WYSYLKA_CO_MS;
    this.#start(konto);
  }

  #start(konto, sygnal = null) {
    const trwa = this.#runda(konto, sygnal).finally(() => {
      if (this.trwa === trwa) this.trwa = null;
      this.#policz();
    });
    this.trwa = trwa;
    return trwa;
  }

  async #runda(konto, sygnal) {
    for (const wpis of this.wpisy(konto)) {
      if (this.#czyOdrzucony(wpis)) continue;
      if (!this.naZiemi() || sygnal?.aborted || this.konto !== konto) return;
      if (!(await this.#wyslij(konto, wpis, sygnal))) return;
    }
  }

  /** true – można wysyłać następne; false – koniec rundy (sieć, sesja, inne konto). */
  async #wyslij(konto, wpis, sygnal) {
    const limit = AbortSignal.timeout(WYSYLKA_LIMIT_MS);
    try {
      const res = await this.fetchFn('/loty', {
        method: 'POST',
        // konto strony – serwer odmówi, gdy w tej przeglądarce zalogował się ktoś inny (konto wpisu bierze z sesji)
        headers: { 'Content-Type': 'application/json', 'X-Dronsym-Konto': konto },
        body: JSON.stringify(wpis),
        signal: sygnal ? AbortSignal.any([limit, sygnal]) : limit,
      });
      if (res.ok) this.#potwierdz(wpis.id, (await res.json()).zmiana);
      else if ([400, 404, 409, 413].includes(res.status)) {
        console.warn(`Wynik lotu odrzucony przez serwer (${res.status})`);
        this.odrzucone.set(wpis.id, wpis.zmiana);
      }
      return ![401, 403, 412].includes(res.status);
    } catch {
      return false;
    }
  }

  /** Przed wylogowaniem: próba wysłania wszystkiego w WYLOGOWANIE_LIMIT_MS. Zwraca liczbę wpisów konta, które zostały. */
  async wyslijPrzedWylogowaniem() {
    const { konto } = this;
    if (konto === null) return 0;
    const przerwij = new AbortController();
    let t;
    const koniec = new Promise((r) => { t = setTimeout(r, WYLOGOWANIE_LIMIT_MS); });
    const wysylka = (async () => {
      await this.trwa;
      if (!przerwij.signal.aborted) await this.#start(konto, przerwij.signal);
    })();
    await Promise.race([wysylka, koniec]);
    clearTimeout(t);
    przerwij.abort();
    this.#policz();
    return this.wpisy(konto).length;
  }
}

/**
 * Jeden wpis na sesję z co najmniej jednym startem: powstaje po przyziemieniu, uzupełniany po następnych i przy końcu
 * sesji. Zajęcia, tryb i konto ustalone przy pierwszym starcie. Zmiana ma nowy numer tylko wtedy, gdy różni się treść.
 */
export class ZapisLotu {
  /**
   * @param {object} o
   * @param {KolejkaWynikow} o.kolejka
   * @param {import('./zajecia.js').Zajecia} o.zajecia
   * @param {import('../training/sesja.js').ExerciseSession} o.cwiczenia
   * @param {() => number} [o.teraz] @param {() => string} [o.noweId]
   */
  constructor({ kolejka, zajecia, cwiczenia, teraz = Date.now, noweId = () => crypto.randomUUID() }) {
    Object.assign(this, { kolejka, zajecia, cwiczenia, teraz, noweId });
    this.#nowaSesja(null);
  }

  #nowaSesja(loop) {
    this.loop = loop;
    this.next = 0; // pierwsze nieprzeczytane zdarzenie dziennika
    this.starty = 0;
    this.przynaleznosc = null; // { id, tryb, konto, rola } z chwili pierwszego startu
    this.id = null;
    this.zmiana = 0;
    this.ostatnia = null; // treść ostatniej zapisanej zmiany
    this.start = 0;
    this.koniec = 0;
    this.licznik = new FlightTimer();
  }

  /** Tryb, który obowiązuje bieżącą sesję: z pierwszego startu, a przed nim – otwartych zajęć; null – zajęcia zamknięte. */
  get tryb() {
    return this.przynaleznosc ? this.przynaleznosc.tryb : this.zajecia.id === null ? null : this.zajecia.tryb;
  }

  #teraz() {
    return Math.max(this.koniec, this.start, this.teraz()); // zegar komputera mógł się cofnąć
  }

  /** Po krokach każdej klatki. */
  tick(loop) {
    if (loop !== this.loop) this.#nowaSesja(loop);
    const { events } = loop.log;
    let ladowanie = false;
    for (; this.next < events.length; this.next++) {
      const { type } = events[this.next];
      if (type === 'lot.start') {
        if (this.starty === 0) {
          const { id, tryb, konto, rola } = this.zajecia;
          this.przynaleznosc = { id, tryb, konto, rola };
          this.start = this.koniec = this.teraz();
        }
        this.starty += 1;
      } else if (type === 'lot.przyziemienie' || type === 'lot.rozbicie') {
        this.koniec = this.#teraz();
        ladowanie = true;
      }
    }
    if (ladowanie) this.#zapisz(loop.log.end?.przyczyna ?? null);
  }

  /** Tuż przed końcem sesji (Reset, zmiana ustawień, zamknięcie karty, wylogowanie); po rozbiciu przyczyna zostaje. */
  koniecSesji(loop, przyczyna) {
    if (!loop) return;
    this.tick(loop);
    if (this.starty === 0) return;
    if (!loop.finished && !loop.model.landed) this.koniec = this.#teraz();
    this.#zapisz(loop.log.end?.przyczyna ?? przyczyna);
  }

  #zapisz(przyczynaKonca) {
    const { id, tryb, konto, rola } = this.przynaleznosc;
    if (rola !== 'kursant' || tryb !== 'wyniki' || id === null || konto === null) return;
    const dane = { zajecia: id, start: this.start, koniec: this.koniec, ...this.#lot(), przyczynaKonca };
    const tresc = JSON.stringify(dane);
    if (tresc === this.ostatnia) return;
    this.ostatnia = tresc;
    this.id ??= this.noweId();
    this.zmiana += 1;
    this.kolejka.zapisz(konto, { id: this.id, zmiana: this.zmiana, ...dane });
  }

  #lot() {
    const { loop, cwiczenia } = this;
    const { exercise, modelRevision } = loop.log.meta;
    const { ocena } = cwiczenia;
    const m = loop.model;
    const jest = exercise.exerciseId !== null;
    return {
      czasLotuS: this.licznik.ticks(loop.log, loop.tick) / loop.hz,
      starty: this.starty,
      cwiczenie: exercise.exerciseId,
      wariant: exercise.wariant,
      kategoria: exercise.flightCategory,
      profil: exercise.profileId,
      kontroler: loop.controller,
      wskazowki: ocena ? cwiczenia.wskazowki.used : null,
      miary: ocena ? ocena.wynik() : null,
      wersjaMiar: jest ? OCENA_WERSJA : null,
      cwiczeniaSha256: jest ? cwiczenia.sha : null,
      rozbicie: m.crash ? { przyczyna: m.crash.przyczyna, obiekt: m.crashObiekt } : null,
      rewizjaModelu: modelRevision,
    };
  }
}
