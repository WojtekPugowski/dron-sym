// Paczka kursowa (npm run build:kurs, decyzje z 01.01.2027): znacznik paczki oraz konto i „Wyloguj” w panelu bocznym.
// Poza SIM_PATHS. W zwykłym buildzie i w npm run dev znacznik jest fałszem, a ten kod nie działa. W trakcie lotu nie ma
// żadnych żądań do serwera, więc wygaśnięcie sesji lotu nie przerywa.
/* global __KURS__ */
export const KURS = typeof __KURS__ === 'boolean' && __KURS__;

/** Teksty robocze – docs/wiedza/komunikaty.md, „Logowanie i paczka kursowa”. */
export const MSG_LOGOUT_FAILED = 'Nie udało się wylogować. Spróbuj ponownie.';
export const TITLE_LOGOUT_LOCKED = 'Wylogowanie tylko na ziemi';

export class CourseAccount {
  /** @param {(id: string) => HTMLElement} $ @param {{ canLogout: () => boolean, fetchFn?: typeof fetch, goTo?: (url: string) => void }} o */
  constructor($, { canLogout, fetchFn = (...a) => fetch(...a), goTo = (url) => location.replace(url) }) {
    this.canLogout = canLogout;
    this.fetchFn = fetchFn;
    this.goTo = goTo;
    this.button = $('btn-logout');
    this.error = $('account-error');
    this.button.addEventListener('click', () => this.logout());
    this.ready = this.#showName($('account-name'));
  }

  async #showName(el) {
    try {
      const res = await this.fetchFn('/konto');
      if (res.ok) el.textContent = (await res.json()).nazwa;
    } catch {
      /* brak nazwy nie przeszkadza w locie */
    }
  }

  setLocked(locked) {
    this.button.disabled = locked;
    this.button.title = locked ? TITLE_LOGOUT_LOCKED : '';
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
