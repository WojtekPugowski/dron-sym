// Paczka kursowa (npm run build:kurs, decyzje z 01.01.2027): znacznik paczki oraz konto, „Wyloguj”, „Sprawdź stanowisko” i
// „Panel instruktora” na panelu dolnym. Przed wylogowaniem – wysyłka wyników lotów (wyniki.js). Rola z /konto służy tylko do pokazania przycisku – o dostępie do /instruktor decyduje serwer.
// Poza SIM_PATHS. W zwykłym buildzie i w npm run dev znacznik jest fałszem, a ten kod nie działa. W trakcie lotu nie ma
// żadnych żądań do serwera, więc wygaśnięcie sesji lotu nie przerywa.
/* global __KURS__ */
export const KURS = typeof __KURS__ === 'boolean' && __KURS__;

/** Teksty robocze – docs/wiedza/komunikaty.md, „Logowanie i paczka kursowa”. */
export const MSG_LOGOUT_FAILED = 'Nie udało się wylogować. Spróbuj ponownie.';
export const MSG_RESULTS_LEFT = 'Niewysłane wyniki: {N}. Zostają na tym komputerze.';
export const TITLE_LOGOUT_LOCKED = 'Wylogowanie tylko na ziemi';
export const TITLE_INSTRUCTOR_LOCKED = 'Panel instruktora tylko na ziemi';
export const TITLE_STATION_LOCKED = 'Sprawdzanie stanowiska tylko na ziemi';

export class CourseAccount {
  /**
   * @param {(id: string) => HTMLElement} $
   * @param {{ canLogout: () => boolean, beforeLogout?: () => Promise<number>, beforeStation?: () => Promise<void>, fetchFn?: typeof fetch, goTo?: (url: string) => void, open?: (url: string) => void }} o
   *   `canLogout` – dron na ziemi (warunek wszystkich przycisków); `beforeLogout` – wysyłka wyników, zwraca liczbę niewysłanych; `beforeStation` – zwolnienie portu pilota USB; `goTo` – po wylogowaniu, bez powrotu „Wstecz”; `open` – ta sama karta
   */
  constructor($, { canLogout, beforeLogout = async () => 0, beforeStation = async () => {}, fetchFn = (...a) => fetch(...a), goTo = (url) => location.replace(url), open = (url) => location.assign(url) }) {
    this.canLogout = canLogout;
    this.fetchFn = fetchFn;
    this.goTo = goTo;
    this.button = $('btn-logout');
    this.error = $('account-error');
    this.button.addEventListener('click', () => this.logout());
    this.beforeLogout = beforeLogout;
    this.busy = false; // trwa wylogowanie – kolejne kliknięcia bez skutku
    this.anyway = $('btn-logout-anyway'); // widoczny tylko obok ostrzeżenia o niewysłanych wynikach
    this.anyway.addEventListener('click', () => this.logout({ force: true }));
    this.instructor = $('btn-instructor');
    this.open = open;
    this.instructor.addEventListener('click', () => this.openInstructor());
    this.beforeStation = beforeStation;
    this.station = $('btn-station'); // dla obu ról, także przy zamkniętych zajęciach
    this.station.addEventListener('click', () => this.openStation());
    this.name = $('account-name');
    this.ready = this.refresh();
  }

  /** Nazwa i rola z serwera; ponownie, gdy w tej przeglądarce zalogowało się inne konto. */
  async refresh() {
    try {
      const res = await this.fetchFn('/konto');
      if (!res.ok) return;
      const { nazwa, rola } = await res.json();
      this.name.textContent = nazwa;
      this.instructor.hidden = rola !== 'instruktor';
    } catch {
      /* brak nazwy nie przeszkadza w locie */
    }
  }

  setLocked(locked) {
    this.button.disabled = locked;
    this.button.title = locked ? TITLE_LOGOUT_LOCKED : '';
    this.anyway.disabled = locked;
    this.instructor.disabled = locked;
    this.instructor.title = locked ? TITLE_INSTRUCTOR_LOCKED : '';
    this.station.disabled = locked;
    this.station.title = locked ? TITLE_STATION_LOCKED : '';
  }

  openInstructor() {
    if (this.canLogout()) this.open('/instruktor');
  }

  /** Port zwolniony przed przejściem – strona stanowiska otwiera go od nowa. Start w tym czasie – zostajemy w locie. */
  async openStation() {
    if (!this.canLogout()) return;
    await this.beforeStation();
    if (this.canLogout()) this.open('/stanowisko');
  }

  #message(text, canForce = false) {
    this.error.textContent = text;
    this.error.hidden = text === '';
    this.anyway.hidden = !canForce;
  }

  /** Najpierw wysyłka wyników; gdy coś zostanie – ostrzeżenie i „Wyloguj mimo to” (`force`). */
  async logout({ force = false } = {}) {
    if (this.busy || !this.canLogout()) return;
    this.busy = true;
    try {
      const left = force ? 0 : await this.beforeLogout();
      if (left > 0) {
        this.#message(MSG_RESULTS_LEFT.replace('{N}', String(left)), true);
        return;
      }
      this.#message('');
      if (!this.canLogout()) return; // start w czasie wysyłki
      const res = await this.fetchFn('/wyloguj', { method: 'POST' });
      if (!res.ok) throw new Error(String(res.status));
      // start w czasie oczekiwania na odpowiedź – lotu nie przerywamy; „Wyloguj” znowu po lądowaniu
      if (this.canLogout()) this.goTo('/logowanie');
    } catch {
      this.#message(MSG_LOGOUT_FAILED);
    } finally {
      this.busy = false;
    }
  }
}
