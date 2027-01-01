// Nakładka prowadząca „Wskazówki” (P17 etap 6; decyzja Wojtka z 31.12.2026): stan przełącznika, teksty podpowiedzi
// i geometria rysunku. Bez DOM, poza SIM_PATHS; ocenę (OcenaCwiczenia) i model tylko czyta.
// - Geometria wyłącznie z toru oceny (ocena.tor – budujTor, punktElementu) i danych ćwiczenia; obraz bez kolizji.
// - Teksty: docs/wiedza/komunikaty.md, „P17 – wskazówki (etap 6)” (tłumaczenie robocze).
// - Ćw. 9 (pyt. 24): po przelocie 1 obowiązuje osobny przełącznik przelotu 2, domyślnie wyłączony; do startu przelotu 2
//   zostaje sama podpowiedź o powrocie (bez linii).
import { punktElementu, wysokoscW } from '../training/tor.js';
import { formatNumber } from './screenLogic.js';

export const TEKSTY = Object.freeze({
  wlaczone: 'Wskazówki: włączone',
  wylaczone: 'Wskazówki: wyłączone',
  start: 'Wystartuj i leć do punktu początkowego',
  doPunktu: 'Leć do punktu początkowego – {X} m',
  wysokosc: 'Ustaw wysokość {H} m',
  zatrzymaj: 'Zatrzymaj się na {T} s',
  torKolejnosc: 'Leć po torze: {K}',
  tor: 'Leć po torze',
  okrag: 'Leć po okręgu {KIERUNEK}',
  przodemDo: ', przodem do {P}',
  dwaOkregi: 'Leć po torze – najpierw wokół {P} {KIERUNEK}',
  powrot: 'Przebieg {N} ukończony. Wróć do punktu początkowego i zatrzymaj się',
  koniec: 'Tor ukończony – wyląduj',
  koniecOceny: 'Koniec oceny – naciśnij Reset',
  lotZe: 'Lot ze wskazówkami',
  lotBez: 'Lot bez wskazówek',
  zablokowaneKrotko: 'Wskazówki zablokowane', // na przycisku – pełny tekst się nie mieści
  zablokowane: 'Wskazówki zablokowane przez instruktora',
  brakDanych: 'brak danych o wskazówkach',
});

const KIERUNKI = Object.freeze({ zgodnie: 'zgodnie z ruchem wskazówek zegara', przeciwnie: 'przeciwnie do ruchu wskazówek zegara' });

/** Linia w „Wyniku”; `ocena` – meta.exercise.ocena (dzienniki sprzed etapu 6 nie mają pola). */
export function opisWskazowek(ocena) {
  if (typeof ocena?.wskazowki !== 'boolean') return TEKSTY.brakDanych;
  return ocena.wskazowki ? TEKSTY.lotZe : TEKSTY.lotBez;
}

/** Ćw. 9 po ukończeniu przelotu 1. */
export const poPrzelocie1 = (ocena) => !!ocena && ocena.cw.id === 'cw9' && ocena.przebiegi[0].ukonczony;

/**
 * Stan przełącznika „Wskazówki” jednej karty: `pref` – wybór kursanta (zapamiętywany), przelot 2 ćw. 9 – osobno;
 * `used` / `used2` – czy wskazówki były włączone w którymś kroku od startu do końca oceny (woła `krok` po kroku).
 * Blokada instruktora (paczka kursowa): `zadana` – ostatnia z serwera, `blokada` – obowiązująca; zmienia się tylko przed
 * startem (`zastosujBlokade`) albo z nową sesją. Wybór kursanta (`pref`, `pref2`) zostaje i wraca po zdjęciu blokady.
 */
export class HintsSwitch {
  constructor(pref = true) {
    this.pref = pref;
    this.zadana = false;
    this.nowaSesja();
  }

  nowaSesja() {
    this.blokada = this.zadana;
    this.pref2 = false;
    this.zmieniony2 = false; // kursant sam przełączył w przelocie 2
    this.used = false;
    this.used2 = false;
  }

  /** @param {boolean} zablokowane @param {boolean} przedStartem – w bieżącej sesji nie było jeszcze startu */
  ustawBlokade(zablokowane, przedStartem) {
    this.zadana = zablokowane;
    if (przedStartem) this.blokada = zablokowane;
  }

  wlaczone(ocena) {
    if (this.blokada) return false;
    return poPrzelocie1(ocena) ? this.pref2 : this.pref;
  }

  toggle(ocena) {
    if (this.blokada) return;
    if (poPrzelocie1(ocena)) {
      this.pref2 = !this.pref2;
      this.zmieniony2 = true;
    } else this.pref = !this.pref;
  }

  krok(ocena) {
    if (!ocena.wPowietrzu || !this.wlaczone(ocena)) return;
    this.used = true;
    if (poPrzelocie1(ocena)) this.used2 = true;
  }

  /** nakladkaPrzelot2: null – przelot 1 nieukończony, inaczej czy użyto wskazówek w przelocie 2. */
  przelot2(ocena) {
    return poPrzelocie1(ocena) ? this.used2 : null;
  }
}

const liczba = (v) => (Number.isInteger(v) ? String(v) : formatNumber(v));

/** „Leć po torze” wraz z kierunkiem, z danych ćwiczenia. */
function tekstToru(cw, iP) {
  const d = cw.tor;
  if (d.ksztalt === 'okrag') {
    const t = TEKSTY.okrag.replace('{KIERUNEK}', KIERUNKI[d.kierunki[iP]]);
    return d.kurs.regula === 'na-pacholek' ? t + TEKSTY.przodemDo.replace('{P}', d.pacholek) : t;
  }
  if (d.ksztalt === 'dwa-okregi') {
    return TEKSTY.dwaOkregi.replace('{P}', d.pacholki[0]).replace('{KIERUNEK}', KIERUNKI[d.kierunki[iP][0]]);
  }
  return TEKSTY.torKolejnosc.replace('{K}', cw.kolejnoscPacholkow.join('→'));
}

/** Przyziemienie przed ukończeniem toru – ocena zamknięta, tor niepełny. */
const przerwana = (ocena) => ocena.zamknieta === 'przyziemienie' && ocena.faza !== 'ukonczony';

/**
 * Czy schować podpowiedź: rozłączenie kontrolera i rozruch silników mają pierwszeństwo; wyjątek (decyzja Wojtka) –
 * „Koniec oceny – naciśnij Reset” widać także obok podpowiedzi rozruchu.
 */
export const podpowiedzUkryta = (text, { rozlaczenie, rozruch }) =>
  text === '' || rozlaczenie || (rozruch && text !== TEKSTY.koniecOceny);

/**
 * Podpowiedź u góry ekranu albo '' (brak).
 * @param {import('../training/ocena.js').OcenaCwiczenia|null} ocena
 * @param {{ pos: {x:number,y:number,z:number}, landed: boolean, crash: object|null }} model
 * @param {HintsSwitch} sw
 */
export function tekstPodpowiedzi(ocena, model, sw) {
  if (!ocena || model.crash) return '';
  const wl = sw.wlaczone(ocena);
  // po końcu oceny: tylko po przyziemieniu przed końcem toru (do resetu)
  if (ocena.zamknieta) return wl && przerwana(ocena) ? TEKSTY.koniecOceny : '';
  // ćw. 9 przed startem przelotu 2: sam tekst o powrocie, dopóki kursant nie użył przełącznika
  const sam = !wl && !sw.blokada && poPrzelocie1(ocena) && sw.pref && !sw.zmieniony2 && (ocena.faza === 'czeka' || ocena.faza === 'zawis');
  if (!wl && !sam) return '';
  if (ocena.faza === 'ukonczony') return TEKSTY.koniec;
  if (ocena.faza === 'zawis' && sam) return TEKSTY.tor;
  if (ocena.faza !== 'czeka') return tekstToru(ocena.cw, ocena.iP);

  if (model.landed && ocena.iP === 0) return TEKSTY.start;
  const t = ocena.tor.przebiegi[ocena.iP];
  const dx = model.pos.x - t.start.x, dz = model.pos.z - t.start.z;
  const d = Math.sqrt(dx * dx + dz * dz);
  const wPunkcie = d <= ocena.p.punkt.promienM;
  const h0 = wysokoscW(t.profil, 0);
  if (wPunkcie && Math.abs(model.pos.y - h0) > ocena.p.punkt.wysokoscM) return TEKSTY.wysokosc.replace('{H}', liczba(h0));
  if (ocena.iP > 0) return TEKSTY.powrot.replace('{N}', String(ocena.iP));
  if (!wPunkcie) return TEKSTY.doPunktu.replace('{X}', formatNumber(d));
  return TEKSTY.zatrzymaj.replace('{T}', liczba(ocena.p.zatrzymanie.czasS));
}

/** Najkrótszy odstęp między zmianami tekstu podpowiedzi [ms] – ILUSTRACYJNE. */
export const PODPOWIEDZ_CO_MS = 300;

/** Bez migotania: pokazywany tekst zmienia się nie częściej niż co PODPOWIEDZ_CO_MS; `reset` – zmiana od razu. */
export class HintThrottle {
  constructor() {
    this.reset();
  }

  reset() {
    this.text = '';
    this.at = -Infinity;
  }

  update(text, nowMs) {
    if (text !== this.text && nowMs - this.at >= PODPOWIEDZ_CO_MS) {
      this.text = text;
      this.at = nowMs;
    }
    return this.text;
  }
}

/** Gęstość linii i odstęp strzałek [m] – ILUSTRACYJNE, tylko obraz. */
export const LINIA_KROK_M = 0.25;
export const STRZALKA_CO_M = 4;

/** Przebieg do narysowania (indeks) albo null: wskazówki wyłączone, brak ćwiczenia, tor ukończony albo przerwany. */
export function przebiegNakladki(ocena, sw) {
  if (!ocena || !sw.wlaczone(ocena) || przerwana(ocena) || ocena.iP >= ocena.tor.przebiegi.length) return null;
  return ocena.iP;
}

/**
 * Geometria jednego przebiegu toru oceny (układ symulacji, płaszczyzna x–z):
 * { linia: [[{x, z}…] na element], start: {x, z, r}, strzalki: [{x, z, ux, uz}], zatrzymania: [{x, z, r}] }.
 */
export function geometriaNakladki(ocena, iP) {
  const t = ocena.tor.przebiegi[iP];
  const r = ocena.p.punkt.promienM;
  const linia = t.elementy.map((e) => {
    const n = Math.max(1, Math.ceil(e.L / LINIA_KROK_M));
    return Array.from({ length: n + 1 }, (_, i) => punktElementu(e, (e.L * i) / n));
  });
  const ile = Math.max(1, Math.floor(t.dlugosc / STRZALKA_CO_M));
  const strzalki = [];
  for (let k = 0; k < ile; k++) {
    const s = ((k + 0.5) * t.dlugosc) / ile;
    let i = 0;
    while (i + 1 < t.elementy.length && t.s0[i + 1] <= s) i++;
    const e = t.elementy[i];
    const u = s - t.s0[i];
    const a = punktElementu(e, Math.max(0, u - 0.05)), b = punktElementu(e, Math.min(e.L, u + 0.05));
    const len = Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.z - a.z) * (b.z - a.z));
    strzalki.push({ ...punktElementu(e, u), ux: (b.x - a.x) / len, uz: (b.z - a.z) / len });
  }
  const zatrzymania = ocena.tor.zatrzymania ? t.narozniki.map((n) => ({ x: n.x, z: n.z, r })) : [];
  return { linia, start: { x: t.start.x, z: t.start.z, r }, strzalki, zatrzymania };
}
