// Paczka kursowa (npm run build:kurs, decyzje z 01.01.2027): znacznik paczki oraz konto, „Wyloguj” i „Panel instruktora” na
// panelu dolnym. Rola z /konto służy tylko do pokazania przycisku – o dostępie do /instruktor decyduje serwer.
// Poza SIM_PATHS. W zwykłym buildzie i w npm run dev znacznik jest fałszem, a ten kod nie działa. W trakcie lotu nie ma
// żadnych żądań do serwera, więc wygaśnięcie sesji lotu nie przerywa.
/* global __KURS__ */
export const KURS = typeof __KURS__ === 'boolean' && __KURS__;

/** Teksty robocze – docs/wiedza/komunikaty.md, „Logowanie i paczka kursowa”. */
export const MSG_LOGOUT_FAILED = 'Nie udało się wylogować. Spróbuj ponownie.';
export const TITLE_LOGOUT_LOCKED = 'Wylogowanie tylko na ziemi';
export const TITLE_INSTRUCTOR_LOCKED = 'Panel instruktora tylko na ziemi';

export class CourseAccount {
  /**
   * @param {(id: string) => HTMLElement} $
   * @param {{ canLogout: () => boolean, fetchFn?: typeof fetch, goTo?: (url: string) => void, open?: (url: string) => void }} o
   *   `canLogout` – dron na ziemi (warunek obu przycisków); `goTo` – po wylogowaniu, bez powrotu „Wstecz”; `open` – ta sama karta
   */
  constructor($, { canLogout, fetchFn = (...a) => fetch(...a), goTo = (url) => location.replace(url), open = (url) => location.assign(url) }) {
    this.canLogout = canLogout;
    this.fetchFn = fetchFn;
    this.goTo = goTo;
    this.button = $('btn-logout');
    this.error = $('account-error');
    this.button.addEventListener('click', () => this.logout());
    this.instructor = $('btn-instructor');
    this.open = open;
    this.instructor.addEventListener('click', () => this.openInstructor());
    this.ready = this.#showAccount($('account-name'));
  }

  async #showAccount(el) {
    try {
      const res = await this.fetchFn('/konto');
      if (!res.ok) return;
      const { nazwa, rola } = await res.json();
      el.textContent = nazwa;
      this.instructor.hidden = rola !== 'instruktor';
    } catch {
      /* brak nazwy nie przeszkadza w locie */
    }
  }

  setLocked(locked) {
    this.button.disabled = locked;
    this.button.title = locked ? TITLE_LOGOUT_LOCKED : '';
    this.instructor.disabled = locked;
    this.instructor.title = locked ? TITLE_INSTRUCTOR_LOCKED : '';
  }

  openInstructor() {
    if (this.canLogout()) this.open('/instruktor');
  }

  async logout() {
    if (!this.canLogout()) return;
    this.error.hidden = true;
    try {
      const res = await this.fetchFn('/wyloguj', { method: 'POST' });
      if (!res.ok) throw new Error(String(res.status));
      // start w czasie oczekiwania na odpowiedź – lotu nie przerywamy; „Wyloguj” znowu po lądowaniu
      if (this.canLogout()) this.goTo('/logowanie');
    } catch {
      this.error.textContent = MSG_LOGOUT_FAILED;
      this.error.hidden = false;
    }
  }
}
