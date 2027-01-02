// Wynik strony „Sprawdź stanowisko” (bez DOM): część A (komputer), część B (kontroler) i jeden obiekt do wysłania w etapie 1b.
import { CzescB } from './kontroler.js';
import { PROGI } from './progi.js';
import { ocenSrodowisko } from './srodowisko.js';

const BRAK = Object.freeze({ stan: 'nie-sprawdzono', przyczyna: null });
const DOBRZE = Object.freeze({ stan: 'dobrze', przyczyna: null });
const zle = (przyczyna) => ({ stan: 'do-poprawy', przyczyna });

export class CzescA {
  /** @param {ReturnType<import('./srodowisko.js').rozpoznajSrodowisko>} srodowisko */
  constructor(srodowisko) {
    this.srodowisko = srodowisko;
    this.szerokoscPx = null;
    this.dzwiek = null; // 'slysze' | 'nie-slysze' | 'niedostepny'
    this.plynnosc = null; // wynik PomiarPlynnosci albo { blad: 'brak-webgl' }
    this.sterownik = null; // 'zainstalowany' | 'jeszcze-nie' – odpowiedź kursanta
    this.sterownikPotwierdzony = false; // zaliczona część B; zostaje, bo dotyczy komputera, nie kontrolera
  }

  /** Pozycje części A w kolejności na stronie; sterownik tylko w Windows. */
  get pozycje() {
    const { dzwiek, plynnosc } = this;
    const p = {
      przegladarka: ocenSrodowisko(this.srodowisko),
      okno: this.szerokoscPx === null ? BRAK : this.szerokoscPx >= PROGI.oknoMinPx ? DOBRZE : zle('waskie-okno'),
      dzwiek: dzwiek === null ? BRAK : dzwiek === 'slysze' ? DOBRZE : zle(dzwiek === 'niedostepny' ? 'dzwiek-niedostepny' : 'brak-dzwieku'),
      plynnosc: plynnosc === null ? BRAK : plynnosc.blad ? zle(plynnosc.blad) : plynnosc.stan === 'do-poprawy' ? zle('malo-klatek') : { stan: plynnosc.stan, przyczyna: null },
    };
    if (this.srodowisko.system === 'windows') {
      p.sterownik = this.sterownikPotwierdzony || this.sterownik === 'zainstalowany' ? DOBRZE : this.sterownik === null ? BRAK : zle('brak-sterownika');
    }
    return p;
  }

  /** „brakuje” – pozycje jeszcze niesprawdzone, także niesprawdzona przeglądarka. */
  get ocena() {
    const wpisy = Object.entries(this.pozycje);
    const przyczyny = wpisy.filter(([, p]) => p.stan === 'do-poprawy').map(([, p]) => p.przyczyna);
    const brakuje = wpisy.filter(([, p]) => p.stan === 'nie-sprawdzono' || p.stan === 'niesprawdzona').map(([id]) => id);
    return { stan: przyczyny.length ? 'do-poprawy' : brakuje.length ? 'nie-sprawdzono' : 'gotowe', przyczyny, brakuje };
  }

  wynik() {
    const { stan, przyczyny } = this.ocena;
    const pozycje = Object.fromEntries(Object.entries(this.pozycje).map(([id, p]) => [id, p.stan]));
    const pomiar = this.plynnosc?.klS === undefined ? null : { klS: this.plynnosc.klS, p95Ms: this.plynnosc.p95Ms };
    return { stan, przyczyny, pozycje, pomiar };
  }
}

export class Stanowisko {
  constructor(srodowisko) {
    this.a = new CzescA(srodowisko);
    this.b = new CzescB();
  }

  /** Oceny obu części; gotowa część B potwierdza sterownik. */
  ocen() {
    const b = this.b.ocena;
    if (b.stan === 'gotowe') this.a.sterownikPotwierdzony = true;
    return { a: this.a.ocena, b };
  }

  /** „Inny kontroler”: wynik części B znika, część A zostaje. */
  innyKontroler() {
    this.ocen(); // potwierdzenie sterownika przed wyczyszczeniem
    this.b.zacznijOdNowa();
  }

  /** Komplet danych dla instruktora: bez user agent, numerów seryjnych i nazw portów. @param {number} czasMs – Date.now() */
  wynik(czasMs) {
    this.ocen();
    const { system, przegladarka, wersja } = this.a.srodowisko;
    return { wersja: 1, czasMs, system, przegladarka: { nazwa: przegladarka, wersja }, czescA: this.a.wynik(), czescB: this.b.wynik() };
  }
}
