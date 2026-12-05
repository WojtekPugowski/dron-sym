// Sesja ćwiczenia z uwagami instruktora (P17 etap 3; decyzje z 05.12.2026). Bez DOM, poza SIM_PATHS – session.js bez zmian:
// exerciseId, wariant i ocenaFn idą przez opcje sesji.
// - Przy ćwiczeniu: meta.exercise.ocena = { wersja: 0, cwiczeniaSha256, uwagiInstruktora }; lot swobodny – ocena null.
// - Uwagi trafiają do dziennika przy końcu sesji (ocenaFn w finish()); po rozbiciu (dziennik już zamknięty) dalsze
//   wpisywanie aktualizuje ten dziennik aż do nowej sesji.
// - Nowa sesja czyści uwagi; wyjątek: poprzednia sesja bez startu (brak dziennika) – tekst zostaje.
import { OCENA_WERSJA } from './cwiczenia.js';

const hadFlight = (loop) => !!loop && loop.log.events.some((e) => e.type === 'lot.start');

export class ExerciseSession {
  /**
   * @param {object} o
   * @param {import('../sim/session.js').FlightSession} o.session
   * @param {string} o.cwiczeniaSha256 – gotowa przed pierwszą sesją
   */
  constructor({ session, cwiczeniaSha256 }) {
    if (!/^[0-9a-f]{64}$/.test(cwiczeniaSha256)) throw new Error('Brak sumy SHA-256 pliku ćwiczeń');
    this.session = session;
    this.sha = cwiczeniaSha256;
    this.notes = '';
  }

  /**
   * Nowa sesja (jak FlightSession.start). Poprzednia jest zamykana ze swoją funkcją oceny i bieżącymi uwagami;
   * pole czyszczone dopiero potem.
   */
  start(options, end = {}, { exerciseId = null, wariant = null } = {}) {
    const clear = hadFlight(this.session.loop);
    const loop = this.session.start({ ...options, exerciseId, wariant, ocenaFn: exerciseId === null ? null : this._ocenaFn() }, end);
    if (clear) this.notes = '';
    return loop;
  }

  /** Funkcja oceny jednej sesji; po nowej sesji stara pętla jest już zakończona i nie wywoła jej ponownie. */
  _ocenaFn() {
    const cwiczeniaSha256 = this.sha;
    return () => ({ wersja: OCENA_WERSJA, cwiczeniaSha256, uwagiInstruktora: this.notes });
  }

  setNotes(text) {
    this.notes = String(text);
    const ocena = this.session.lastAutoFinished?.meta.exercise.ocena; // dziennik zamknięty rozbiciem
    if (ocena) ocena.uwagiInstruktora = this.notes;
  }
}
