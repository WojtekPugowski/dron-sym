// Zajęcia w paczce kursowej (decyzje z 01.01.2027): stan otwarcia, tryb i blokada wskazówek z serwera (GET /zajecia). Bez DOM,
// poza SIM_PATHS. Odczyt przy wejściu i co ZAJECIA_CO_MS, tylko gdy dron jest na ziemi; po lądowaniu od razu. W locie
// żadnych żądań. Blokada dotyczy wyłącznie startu – trwającego lotu nie przerywa (pilnuje app.js).
export const ZAJECIA_CO_MS = 5000; // polecenie Wojtka, 01.01.2027
export const ZAJECIA_LIMIT_MS = 5000; // wartość przyjęta: najdłuższe czekanie na odpowiedź

/** Teksty robocze – docs/wiedza/komunikaty.md, „Zajęcia i blokada wskazówek”. */
export const KOMUNIKATY_ZAJEC = Object.freeze({
  sprawdzam: 'Sprawdzam, czy zajęcia są otwarte…',
  'brak-polaczenia': 'Brak połączenia z serwerem',
  wygasla: 'Sesja wygasła – wyloguj się i zaloguj ponownie',
  zamkniete: 'Zajęcia zamknięte – poczekaj na instruktora',
});

export class Zajecia {
  /** @param {{ fetchFn?: typeof fetch }} [o] */
  constructor({ fetchFn = (...a) => fetch(...a) } = {}) {
    this.fetchFn = fetchFn;
    /** 'sprawdzam' | 'brak-polaczenia' | 'wygasla' | 'zamkniete' | 'otwarte' – ostatni znany. */
    this.stan = 'sprawdzam';
    this.blokadaWskazowek = false;
    /** Z ostatniej odpowiedzi: otwarte zajęcia (null – zamknięte), ich tryb ('wyniki' | 'trenazer') i zalogowane konto. */
    this.id = null;
    this.tryb = null;
    this.konto = null;
    this.rola = null;
    this.pending = null; // trwający odczyt
    this.nextAt = -Infinity;
    this.naZiemi = true;
  }

  get wolnoStartowac() {
    return this.stan === 'otwarte';
  }

  /** Komunikat zamiast podpowiedzi albo null (wolno startować). */
  get komunikat() {
    return KOMUNIKATY_ZAJEC[this.stan] ?? null;
  }

  /** Co klatkę: czas [ms] i czy dron jest na ziemi. */
  tick(nowMs, naZiemi) {
    const ladowanie = naZiemi && !this.naZiemi;
    this.naZiemi = naZiemi;
    if (!naZiemi) return;
    if (ladowanie) this.nextAt = -Infinity;
    if (this.pending || nowMs < this.nextAt) return;
    this.nextAt = nowMs + ZAJECIA_CO_MS;
    this.pending = this.#odczyt().finally(() => {
      this.pending = null;
    });
  }

  async #odczyt() {
    try {
      const res = await this.fetchFn('/zajecia', { signal: AbortSignal.timeout(ZAJECIA_LIMIT_MS) });
      if (res.status === 401) {
        this.stan = 'wygasla';
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const { otwarte, id, tryb, wskazowkiZablokowane, rola, konto } = await res.json();
      if (typeof otwarte !== 'boolean' || typeof wskazowkiZablokowane !== 'boolean' || typeof konto !== 'string'
        || !['wyniki', 'trenazer'].includes(tryb) || (otwarte ? typeof id !== 'string' : id !== null)) throw new Error('zła odpowiedź');
      Object.assign(this, { id, tryb, konto, rola });
      const instruktor = rola === 'instruktor'; // lata zawsze, bez blokady wskazówek
      this.stan = instruktor || otwarte ? 'otwarte' : 'zamkniete';
      this.blokadaWskazowek = !instruktor && wskazowkiZablokowane;
    } catch {
      // przerwa w sieci nie zmienia ostatniego znanego stanu
      if (this.stan === 'sprawdzam') this.stan = 'brak-polaczenia';
    }
  }
}
