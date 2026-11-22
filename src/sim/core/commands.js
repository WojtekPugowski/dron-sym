// Format i kolejka poleceń (docs/architektura-fizyki.md §3).
//
// Polecenia trafiają do kolejki i są stosowane na początku kroku. `at` [s] przeliczane na numer
// kroku: tick = round(at · hz). W P1 brak warstw, które obsługują polecenia – pętla przyjmuje
// polecenie tylko wtedy, gdy zarejestrowano dla niego obsługę; inaczej `polecenie.odrzucone`.

/** Nazwy poleceń wg §3. */
export const COMMAND_NAMES = Object.freeze([
  'otoczenie.wiatr', 'otoczenie.podmuchy', 'otoczenie.swiatlo', 'otoczenie.gnss', 'otoczenie.lacze',
  'otoczenie.temperatura', 'otoczenie.kompas', 'otoczenie.widocznosc',
  'czujnik.nadpisz', 'czujnik.zwolnij',
  'bateria.ustaw', 'bateria.usterka',
  'sterownik.blad_krytyczny', 'akcesorium.usterka',
  'sesja.pauza', 'sesja.wznow', 'sesja.koniec',
  'komunikat.instruktora',
]);
export const COMMAND_SOURCES = Object.freeze(['instruktor', 'scenariusz', 'samoksztalcenie', 'system']);
const NAMES = new Set(COMMAND_NAMES);
const SOURCES = new Set(COMMAND_SOURCES);

/** Walidacja formatu. Zwraca null (poprawne) albo przyczynę po polsku. */
export function validateCommand(c) {
  if (!c || typeof c !== 'object') return 'polecenie nie jest obiektem';
  if (c.v !== 1) return `nieobsługiwana wersja formatu polecenia: ${c.v}`;
  if (typeof c.id !== 'string' || !c.id) return 'brak identyfikatora polecenia';
  if (!SOURCES.has(c.source)) return `nieznane źródło polecenia: ${c.source}`;
  if (!NAMES.has(c.cmd)) return `nieznana nazwa polecenia: ${c.cmd}`;
  if (!c.args || typeof c.args !== 'object' || Array.isArray(c.args)) return 'argumenty polecenia muszą być obiektem';
  if (c.at !== undefined && !(Number.isFinite(c.at) && c.at >= 0)) return 'czas „at” musi być liczbą ≥ 0';
  if (c.after !== undefined || c.when !== undefined) return '„after” i „when” – nieobsługiwane w P1 (do uzupełnienia w P14)';
  return null;
}

/** Kolejka poleceń uporządkowana wg (tick wykonania, kolejność dodania). */
export class CommandQueue {
  constructor() {
    this._items = [];
    this._n = 0;
  }

  /** Dodaje polecenie wykonywane w kroku `dueTick`. */
  push(command, dueTick) {
    this._items.push({ command: structuredClone(command), dueTick, n: this._n++ });
    this._items.sort((a, b) => a.dueTick - b.dueTick || a.n - b.n);
  }

  /** Zdejmuje polecenia z dueTick ≤ tick. */
  takeDue(tick) {
    let i = 0;
    while (i < this._items.length && this._items[i].dueTick <= tick) i++;
    return this._items.splice(0, i);
  }

  get size() {
    return this._items.length;
  }
}
