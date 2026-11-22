// Szyna zdarzeń symulacji (warstwa 12, docs/architektura-fizyki.md §1, §2.2).
//
// Zdarzenie: { t, seq, type, data } – t = numer kroku (tick), seq rośnie w obrębie sesji.
// Kolejność deterministyczna: (t, seq). Zdarzenia kroku są zbierane i oddawane subskrybentom
// dopiero po zakończeniu kroku (flush) jako zamrożone kopie – subskrybent nie może zmienić stanu
// symulacji, a jego błąd nie przerywa kroku.

/** Typy zdarzeń wg §2.2 architektury. */
export const EVENT_TYPES = Object.freeze([
  // Sesja
  'sesja.start', 'sesja.koniec', 'sesja.pauza', 'sesja.wznowienie', 'sesja.reset', 'strefy.sprawdzone',
  // Polecenia
  'polecenie.przyjete', 'polecenie.odrzucone', 'polecenie.wykonane',
  // Ustawienia
  'ustawienia.zmiana',
  // Silniki
  'silniki.start', 'silniki.stop', 'silniki.stop_w_locie', 'start.zablokowany',
  // Lot
  'lot.start', 'lot.przyziemienie', 'lot.twarde_ladowanie', 'lot.rozbicie', 'lot.kolizja',
  // Tryby
  'tryb.zmiana', 'tryb.atti_wejscie', 'tryb.atti_wyjscie',
  // Pozycja
  'pozycja.zrodlo', 'punkt_startu.zapisany', 'punkt_startu.uniewazniony',
  // Czujniki
  'czujnik.stan', 'czujnik.nadpisanie', 'czujnik.nadpisanie_koniec',
  // Otoczenie
  'otoczenie.zmiana',
  // Łącze
  'lacze.utrata', 'lacze.przywrocenie', 'lacze.slabe',
  // Limity
  'limit.wysokosc', 'limit.odleglosc',
  // Zadania
  'zadanie.start', 'zadanie.faza', 'zadanie.koniec', 'zadanie.przerwane',
  // Przeszkody
  'przeszkoda.ostrzezenie', 'przeszkoda.hamowanie', 'przeszkoda.omijanie',
  // Lądowanie
  'ladowanie.ochrona_podloze_ok', 'ladowanie.ochrona_zawis', 'ladowanie.precyzyjne', 'ladowanie.precyzyjne_rezygnacja',
  // Bateria
  'bateria.niska', 'bateria.krytyczna', 'bateria.rezerwa_rth', 'bateria.rezerwa_ladowania', 'bateria.wyczerpana', 'bateria.wymiana',
  // Akcesoria
  'akcesorium.wyzwolenie', 'akcesorium.usterka',
  // Komunikaty
  'komunikat.pokaz', 'komunikat.ukryj', 'komunikat.potwierdzony',
  // Sytuacje awaryjne
  'awaria.zaplanowana', 'awaria.start', 'awaria.krok', 'awaria.koniec', 'reakcja.pilota',
]);
const KNOWN = new Set(EVENT_TYPES);

/** Głębokie zamrożenie (kopia jest już niezależna od stanu). */
function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}

export class EventBus {
  constructor({ startSeq = 0 } = {}) {
    this.seq = startSeq;
    this.tick = 0;
    this._pending = [];
    this._subs = new Set();
    /** Błędy subskrybentów – poza stanem symulacji (diagnostyka). */
    this.subscriberErrors = [];
  }

  /** Ustawia bieżący numer kroku (wywołuje pętla). */
  setTick(t) {
    this.tick = t;
  }

  /** Dodaje zdarzenie do bieżącego kroku. Zwraca zapisane zdarzenie (kopia danych). */
  emit(type, data = {}) {
    if (!KNOWN.has(type)) throw new Error(`Nieznany typ zdarzenia: ${type}`);
    const ev = { t: this.tick, seq: this.seq++, type, data: structuredClone(data) };
    this._pending.push(ev);
    return ev;
  }

  /** Subskrypcja. Zwraca funkcję wypisania. */
  subscribe(handler) {
    this._subs.add(handler);
    return () => this._subs.delete(handler);
  }

  /** Oddaje zdarzenia kroku subskrybentom (kolejność emisji) i zwraca je. */
  flush() {
    const batch = this._pending;
    this._pending = [];
    for (const ev of batch) {
      const copy = deepFreeze(structuredClone(ev));
      for (const h of this._subs) {
        try {
          h(copy);
        } catch (err) {
          this.subscriberErrors.push({ t: ev.t, seq: ev.seq, message: String(err?.message ?? err) });
        }
      }
    }
    return batch;
  }
}
