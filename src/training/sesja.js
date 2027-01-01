// Sesja ćwiczenia z oceną (P17 etapy 3–4; decyzje z 05.12.2026). Bez DOM, poza SIM_PATHS – session.js i loop.js bez zmian:
// exerciseId, wariant i ocenaFn idą przez opcje sesji, a kroki na żywo obserwuje opakowanie stepTick instancji pętli.
// - Przy ćwiczeniu: meta.exercise.ocena = { wersja: OCENA_WERSJA (3), cwiczeniaSha256, miary, ocenaInstruktora, uwagiInstruktora }
//   (ćw. 9 także `nakladkaPrzelot2`: null – przelot 1 nieukończony, inaczej czy użyto wskazówek w przelocie 2);
//   lot swobodny – ocena null. Błąd budowy toru (np. dane pachołków niezgodne z kształtem toru) nie blokuje sesji:
//   miary null, opis w `bladMiar`.
// - Wskazówki (etap 6): obok `miary` pole `wskazowki` – czy były włączone w którymś kroku od startu do końca oceny;
//   stan przełącznika w `this.wskazowki` (src/sim/hints.js). Bez wpływu na miary, ich wersję i odtworzenie.
// - Miary (src/training/ocena.js) liczone na żywo tym samym kodem co przy odtworzeniu (replay + onStep).
// - Uwagi i ocena instruktora (6 kryteriów: „zaliczone” / „do poprawy” / „nie oceniono”, domyślnie „nie oceniono” –
//   decyzja 9) trafiają do dziennika przy końcu sesji (ocenaFn w finish()); po rozbiciu (dziennik już zamknięty) dalsza
//   edycja aktualizuje ten dziennik aż do nowej sesji.
// - Nowa sesja czyści uwagi i ocenę instruktora; wyjątek: poprzednia sesja bez startu (brak dziennika) – zostają.
import { OCENA_WERSJA } from './cwiczenia.js';
import { utworzOcene, obserwujKroki, domyslnaOcenaInstruktora, OCENY_INSTRUKTORA } from './ocena.js';
import { OBJECT_FILES } from '../areas/loader.js';
import { HintsSwitch } from '../sim/hints.js';

const hadFlight = (loop) => !!loop && loop.log.events.some((e) => e.type === 'lot.start');

export class ExerciseSession {
  /**
   * @param {object} o
   * @param {import('../sim/session.js').FlightSession} o.session
   * @param {string} o.cwiczeniaSha256 – gotowa przed pierwszą sesją
   * @param {object} [o.coneData] – plik pachołków (domyślnie obszaru szkoleniowego)
   */
  constructor({ session, cwiczeniaSha256, coneData = OBJECT_FILES.szkoleniowy.data }) {
    if (!/^[0-9a-f]{64}$/.test(cwiczeniaSha256)) throw new Error('Brak sumy SHA-256 pliku ćwiczeń');
    this.session = session;
    this.sha = cwiczeniaSha256;
    this.coneData = coneData;
    this.notes = '';
    this.grades = domyslnaOcenaInstruktora();
    /** Ocena bieżącej sesji (OcenaCwiczenia) albo null (lot swobodny, błąd toru). */
    this.ocena = null;
    this.bladMiar = null;
    this.wskazowki = new HintsSwitch();
  }

  /**
   * Nowa sesja (jak FlightSession.start). Poprzednia jest zamykana ze swoją funkcją oceny i bieżącymi uwagami;
   * pola czyszczone dopiero potem.
   */
  start(options, end = {}, { exerciseId = null, wariant = null } = {}) {
    const clear = hadFlight(this.session.loop);
    let ocena = null, blad = null;
    if (exerciseId !== null) {
      try {
        ocena = utworzOcene({ exerciseId, wariant, coneData: this.coneData, flightCategory: options.flightCategory });
      } catch (err) {
        blad = String((err && err.message) || err);
      }
    }
    const loop = this.session.start({ ...options, exerciseId, wariant, ocenaFn: exerciseId === null ? null : this._ocenaFn(exerciseId, ocena, blad) }, end);
    if (ocena) {
      obserwujKroki(loop, ocena);
      this._obserwujWskazowki(loop, ocena);
    }
    this.wskazowki.nowaSesja(); // po session.start: ocenaFn starej sesji odczytała już swój stan
    this.ocena = ocena;
    this.bladMiar = blad;
    if (clear) {
      this.notes = '';
      this.grades = domyslnaOcenaInstruktora();
    }
    return loop;
  }

  /** Po każdym kroku przed końcem oceny (także kroku przyziemienia) – stan przełącznika. */
  _obserwujWskazowki(loop, ocena) {
    const sw = this.wskazowki;
    const step = loop.stepTick;
    loop.stepTick = function stepTickZeWskazowkami(input) {
      const otwarta = !ocena.zamknieta;
      step.call(this, input);
      if (otwarta) sw.krok(ocena);
    };
  }

  /** Funkcja oceny jednej sesji; po nowej sesji stara pętla jest już zakończona i nie wywoła jej ponownie. */
  _ocenaFn(exerciseId, ocena, blad) {
    const cwiczeniaSha256 = this.sha;
    return (loop) => {
      if (ocena) {
        ocena.observe(loop); // krok rozbicia: finish() działa wewnątrz stepTick, przed obserwacją kroku
        if (ocena.zamknieta === 'rozbicie') this.wskazowki.krok(ocena);
      }
      return {
        wersja: OCENA_WERSJA,
        cwiczeniaSha256,
        miary: ocena ? ocena.wynik() : null,
        ...(blad ? { bladMiar: blad } : {}),
        ...(ocena ? { wskazowki: this.wskazowki.used } : {}),
        ...(exerciseId === 'cw9' ? { nakladkaPrzelot2: ocena ? this.wskazowki.przelot2(ocena) : null } : {}),
        ocenaInstruktora: { ...this.grades },
        uwagiInstruktora: this.notes,
      };
    };
  }

  /** Ocena w dzienniku zamkniętym rozbiciem (edycja do nowej sesji) albo null. */
  _closedOcena() {
    return this.session.lastAutoFinished?.meta.exercise.ocena ?? null;
  }

  setNotes(text) {
    this.notes = String(text);
    const o = this._closedOcena();
    if (o) o.uwagiInstruktora = this.notes;
  }

  /** Ocena instruktora kryterium `kryterium` (1–6): 'zaliczone' | 'do-poprawy' | 'nie-oceniono'. */
  setGrade(kryterium, value) {
    const k = String(kryterium);
    if (!(k in this.grades)) throw new Error(`Nieznane kryterium oceny: ${kryterium}`);
    if (!OCENY_INSTRUKTORA.includes(value)) throw new Error(`Nieznana ocena instruktora: ${value} (dozwolone: ${OCENY_INSTRUKTORA.join(', ')})`);
    this.grades[k] = value;
    const o = this._closedOcena();
    if (o?.ocenaInstruktora) o.ocenaInstruktora[k] = value;
  }
}
