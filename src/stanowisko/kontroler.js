// Część B: test kontrolera RC-N1 krok po kroku (bez DOM, bez zegara – czas jako argument). Ocena z wartości surowych
// przeliczonych domyślną kalibracją PRZED strefą martwą, więc strefa martwa niczego nie ukrywa.
import { AXES, DEFAULT_CALIBRATION, MODE2, normalizeAxis } from '../input/calibration.js';
import { MSG_NO_STICKS } from '../input/rcn1-webserial.js';
import { PROGI } from './progi.js';

const P = PROGI.kontroler;

/** Kroki kierunków: oś i znak według obecnego mapowania (Mode 2: gaz i obrót – lewy, pochylenie i przechylenie – prawy). */
const KIERUNKI = [
  ['lewy-gora', 'throttle', 1], ['lewy-dol', 'throttle', -1], ['lewy-lewo', 'yaw', -1], ['lewy-prawo', 'yaw', 1],
  ['prawy-gora', 'pitch', 1], ['prawy-dol', 'pitch', -1], ['prawy-lewo', 'roll', -1], ['prawy-prawo', 'roll', 1],
].map(([id, kanal, znak]) => Object.freeze({ id, os: MODE2[kanal], znak }));

export const KROKI = Object.freeze([Object.freeze({ id: 'srodek' }), ...KIERUNKI, Object.freeze({ id: 'kolko' })]);
export const OPOZNIENIA = Object.freeze(['od-razu', 'lekkie', 'wyrazne']);

/** Surowe → −1…1 bez strefy martwej. */
export function przelicz(raw) {
  const v = {};
  for (const os of AXES) v[os] = normalizeAxis(raw[os], { ...DEFAULT_CALIBRATION[os], deadzone: 0 });
  return v;
}

/** Stan połączenia z pól RCN1WebSerial; 'error' ustawia tylko nieudane otwarcie portu – zwykle port zajęty. */
export function stanPolaczenia(rc) {
  switch (rc.state) {
    case 'connected': return rc.noData ? 'brak-danych' : rc.raw ? 'ok' : 'laczenie';
    case 'connecting': return 'laczenie';
    case 'disconnected': return rc.error === MSG_NO_STICKS ? 'brak-danych' : 'odlaczony';
    case 'error': return 'zajety';
    default: return 'brak';
  }
}

/** Połączenia, które same są przyczyną „do poprawy” (dopóki test nie jest skończony). */
const ZLE_POLACZENIA = new Set(['zajety', 'brak-danych', 'odlaczony']);

export class CzescB {
  constructor() {
    this.polaczenie = 'brak';
    this.zacznijOdNowa();
  }

  /** Czyści wynik; połączenie zostaje. */
  zacznijOdNowa() {
    this.nr = 0; // numer bieżącego kroku; KROKI.length – koniec
    this.powrot = false; // przed krokiem czekamy na puszczenie drążków
    this.bezPowrotu = false; // kursant zgłosił, że drążki nie wracają – kolejne kroki bez czekania
    this.kroki = {}; // id → { stan: 'dobrze' | 'nie-dziala', wykryto: string[] }
    this.opoznienie = null;
    this.wstrzymany = false;
    this.polozenie = null; // ostatnie −1…1 do podglądu
    this.ostatnia = null; // czas ostatniej ramki albo powrotu do karty
    this.#nowyKrok();
  }

  #nowyKrok() {
    this.okno = [];
    this.wykryto = []; // bieżąca uwaga: osie poza środkiem albo wykryte złe wychylenie
    this.konce = { min: false, max: false }; // kółko kamery
  }

  get krok() {
    return KROKI[this.nr] ?? null;
  }

  get koniec() {
    return this.nr >= KROKI.length;
  }

  /** Test idzie dalej tylko z połączonym kontrolerem i gdy nie czeka na decyzję po odłączeniu. */
  get trwa() {
    return this.polaczenie === 'ok' && !this.wstrzymany && !this.koniec;
  }

  ustawPolaczenie(stan) {
    if (stan === this.polaczenie) return;
    if (this.polaczenie === 'ok') {
      this.polozenie = null;
      this.#nowyKrok();
      if (this.nr > 0 && !this.koniec) this.wstrzymany = true;
    }
    this.polaczenie = stan;
    this.ostatnia = null; // czas bez ramek liczony od nowa (tik)
  }

  /** Ramka drążków (surowe wartości), czas [ms]. */
  probka(raw, t) {
    if (this.polaczenie !== 'ok') return;
    const v = przelicz(raw);
    this.polozenie = v;
    this.ostatnia = t;
    if (!this.trwa) return;
    if (this.powrot) {
      if (this.#pozaPowrotem().length) return;
      this.powrot = false;
    }
    if (this.krok.id === 'srodek') this.#srodek(v, t);
    else if (this.krok.id === 'kolko') this.#kolko(v);
    else this.#kierunek(v);
  }

  #srodek(v, t) {
    this.okno.push({ t, v });
    while (this.okno.length > 1 && t - this.okno[1].t >= P.srodekMs) this.okno.shift();
    if (t - this.okno[0].t < P.srodekMs || this.okno.length < P.srodekRamek) return;
    this.wykryto = AXES.filter((os) => this.okno.some((r) => Math.abs(r.v[os]) > P.srodek));
    if (!this.wykryto.length) this.#zapisz('dobrze');
  }

  #kierunek(v) {
    const { os, znak } = this.krok;
    if (v[os] * znak >= P.pelne) {
      this.#zapisz('dobrze');
      return;
    }
    const zly = KIERUNKI.find((k) => v[k.os] * k.znak >= P.pelne)?.id ?? (Math.abs(v.CAM) >= P.pelne ? 'kolko' : null);
    if (zly) this.wykryto = [zly];
  }

  #kolko(v) {
    if (v.CAM <= -P.pelne) this.konce.min = true;
    if (v.CAM >= P.pelne) this.konce.max = true;
    if (this.konce.min && this.konce.max) {
      this.#zapisz('dobrze');
      return;
    }
    const zly = KIERUNKI.find((k) => v[k.os] * k.znak >= P.pelne);
    if (zly) this.wykryto = [zly.id];
  }

  #zapisz(stan) {
    const srodek = this.krok.id === 'srodek';
    this.kroki[this.krok.id] = { stan, wykryto: stan === 'dobrze' ? [] : this.wykryto };
    this.nr++;
    this.powrot = !srodek && !this.bezPowrotu && !this.koniec;
    this.#nowyKrok();
  }

  /** „Nie działa”: krok niezaliczony, dalej następny. W czasie czekania na powrót – niezaliczony środek. */
  nieDziala() {
    if (!this.trwa) return;
    if (this.powrot) {
      this.kroki.srodek = { stan: 'nie-dziala', wykryto: this.#pozaPowrotem() };
      this.powrot = false;
      this.bezPowrotu = true;
      return;
    }
    if (this.krok.id === 'srodek' && this.#pozaPowrotem().length) this.bezPowrotu = true; // czekanie nic by nie dało
    this.#zapisz('nie-dziala');
  }

  #pozaPowrotem() {
    return AXES.filter((os) => Math.abs(this.polozenie?.[os] ?? 0) > P.powrot);
  }

  /** Po ponownym połączeniu: dalej od bieżącego kroku, najpierw puszczone drążki. */
  dokoncz() {
    if (!this.wstrzymany || this.polaczenie !== 'ok') return;
    this.wstrzymany = false;
    this.powrot = !this.bezPowrotu;
  }

  odpowiedz(opoznienie) {
    if (OPOZNIENIA.includes(opoznienie)) this.opoznienie = opoznienie;
  }

  /** Karta znowu na wierzchu – brak ramek liczony od teraz (w tle przeglądarka spowalnia odpytywanie). */
  wznow(t) {
    this.ostatnia = t;
  }

  /** Co pewien czas: połączony, ale ramki przestały przychodzić. */
  tik(t) {
    this.ostatnia ??= t;
    if (this.polaczenie === 'ok' && t - this.ostatnia > P.brakRamekMs) this.ustawPolaczenie('brak-danych');
  }

  /** { stan: 'gotowe' | 'do-poprawy' | 'nie-sprawdzono', przyczyny: string[] } */
  get ocena() {
    const przyczyny = KROKI.filter((k) => this.kroki[k.id]?.stan === 'nie-dziala').map((k) => `krok-${k.id}`);
    if (!this.koniec && ZLE_POLACZENIA.has(this.polaczenie)) przyczyny.unshift(`polaczenie-${this.polaczenie}`);
    if (przyczyny.length) return { stan: 'do-poprawy', przyczyny };
    return { stan: this.koniec && this.opoznienie ? 'gotowe' : 'nie-sprawdzono', przyczyny };
  }

  wynik() {
    const kroki = Object.fromEntries(KROKI.map(({ id }) => {
      const k = this.kroki[id];
      return [id, k ? { stan: k.stan, wykryto: [...k.wykryto] } : { stan: 'nie-sprawdzono', wykryto: [] }];
    }));
    return { ...this.ocena, kroki, opoznienie: this.opoznienie };
  }
}
