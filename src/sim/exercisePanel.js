// Zakładka „Ćwiczenie” w panelu bocznym (P17 etap 3): wypełnianie elementów z index.html danymi z src/training/.
// Tylko DOM; logika i teksty ćwiczeń w src/training/. Poza SIM_PATHS.
import { CWICZENIA, exerciseById } from '../training/cwiczenia.js';
import { routeSchema, routeSvg } from '../training/schemat.js';
import { OBJECT_FILES } from '../areas/loader.js';
import { MINUS } from './screenLogic.js';

const SCHEMA_TITLE = 'Schemat trasy (widok z góry)'; // komunikaty.md (tłumaczenie robocze)

const fillList = (el, items) => {
  el.replaceChildren(...items.map((t) => Object.assign(document.createElement('li'), { textContent: t })));
};

/** Pokazuje ćwiczenie `exerciseId` z wariantem; null – nic (zakładka ukryta przez wywołującego). */
export function renderExercisePanel($, { exerciseId, wariant }) {
  const c = exerciseById(exerciseId);
  if (!c) return;
  $('exercise-title').textContent = `${c.numer}. ${c.tytul}`;
  $('variant-wrap').hidden = c.warianty.length === 0;
  $('variant').replaceChildren(...c.warianty.map((w) => new Option(w.etykieta, w.id)));
  if (wariant !== null) $('variant').value = wariant;
  fillList($('exercise-passes'), c.przebiegi);
  $('exercise-passes').hidden = c.przebiegi.length === 0;
  fillList($('exercise-instruction'), c.instrukcja);
  $('exercise-description-wrap').hidden = c.opis === null;
  $('exercise-description').textContent = c.opis ?? '';
  fillList($('exercise-skills'), c.pozwalaOpanowac);
  fillList($('exercise-criteria'), CWICZENIA.kryteria);
  const schema = c.id === 'cw9';
  $('exercise-schema-wrap').hidden = !schema;
  $('exercise-schema').innerHTML = schema // treść wyłącznie z plików repozytorium
    ? routeSvg(routeSchema(OBJECT_FILES.szkoleniowy.data, c.kolejnoscPacholkow), SCHEMA_TITLE)
    : '';
}

// ---------- P17 etap 4: wynik oceny i ocena instruktora ----------
// Teksty – komunikaty.md, „P17 – wynik oceny (etap 4)” (tłumaczenie robocze). Liczby z miar (src/training/ocena.js);
// tu tylko zaokrąglenie do wyświetlenia.
export const WYNIK_TEKSTY = Object.freeze({
  wskazowka: 'Ocena automatyczna to wskazówka – decyduje instruktor.',
  ukonczony: 'Tor ukończony.',
  niepelny: 'Tor niepełny.',
  przyziemienie: 'Koniec oceny: przyziemienie.',
  rozbicie: 'Koniec oceny: rozbicie.',
  miara: 'Miara',
  calosc: 'Całość',
  przebieg: 'Przebieg',
  czas: 'Czas oceny [s]',
  kursOdniesienia: 'Kurs odniesienia [°]',
  wysokosc: 'Wysokość: odchyłka największa / średnia [m], w progu [%]',
  tor: 'Tor: odchyłka największa / średnia [m], w progu [%]',
  kurs: 'Kurs: odchyłka największa / średnia [°], w progu [%]',
  drazki: 'Drążki: zmiana na sekundę, średnia kwadratowa [1/s]',
  przyspieszenie: 'Przyspieszenie poziome, średnia kwadratowa [m/s²]',
  zatrzymania: 'Zatrzymania w narożnikach',
  brak: 'brak',
  bezpieczenstwo: 'Bezpieczeństwo',
  rozbicieWiersz: 'Rozbicie',
  tak: 'tak',
  nie: 'nie',
  obrys: 'Poza obrysem K1–K4 (ponad margines): czas [s], największa odległość [m]',
  predkosc: 'Prędkość względem ziemi: największa [m/s], czas od 5 m/s [s]',
  odlegloscOdZiemi: 'Odległość od ziemi: największa [m], czas ponad 120 m [s]',
  bladMiar: 'Miary niedostępne:',
  ocenaInstruktora: 'Ocena instruktora',
  'nie-oceniono': 'nie oceniono',
  zaliczone: 'zaliczone',
  'do-poprawy': 'do poprawy',
});
const T = WYNIK_TEKSTY;
const NO_DATA = '—';

/** Liczba do wyświetlenia: `d` miejsc po przecinku, przecinek dziesiętny; null – kreska. */
export const fmt = (v, d = 2) => (v === null || v === undefined ? NO_DATA : v.toFixed(d).replace('.', ',').replace('-', MINUS));
const progCell = (m, d) => (m.maks === null ? NO_DATA : `${fmt(m.maks, d)} / ${fmt(m.srednia, d)} / ${fmt(m.procentWProgu, 0)} %`);
const stopsCell = (z) => (z === null ? NO_DATA : z.map((s) => `${s.punkt} ${s.zatrzymano ? `${fmt(s.odlegloscM)} m` : T.brak}`).join('; '));

/** Tabela wyniku (tekst HTML z liczb i stałych tekstów – bez treści od użytkownika). */
export function resultTableHtml(miary) {
  const cols = [miary.calosc, ...(miary.przebiegi.length > 1 ? miary.przebiegi : [])];
  const head = [T.calosc, ...(miary.przebiegi.length > 1 ? miary.przebiegi.map((p) => `${T.przebieg} ${p.nr}`) : [])];
  const row = (label, f) => `<tr><th scope="row">${label}</th>${cols.map((c) => `<td>${f(c)}</td>`).join('')}</tr>`;
  const rows = [
    row(T.czas, (c) => fmt(c.czasS, 1)),
    row(T.wysokosc, (c) => progCell(c.wysokosc, 2)),
    row(T.tor, (c) => progCell(c.tor, 2)),
    row(T.kurs, (c) => progCell(c.kurs, 1)),
    row(T.drazki, (c) => fmt(c.stabilnosc.drazkiRms, 2)),
    row(T.przyspieszenie, (c) => fmt(c.stabilnosc.przyspieszenieRms, 2)),
  ];
  if (miary.calosc.zatrzymania) {
    // całość = lista z jedynego przebiegu (ćw. 1–3 mają jeden przebieg); przy kilku przebiegach – w ich kolumnach
    rows.push(row(T.zatrzymania, (c) => stopsCell(c === miary.calosc ? (cols.length === 1 ? miary.przebiegi[0].zatrzymania : null) : c.zatrzymania)));
  }
  if (miary.kursOdniesieniaDeg !== null) rows.push(row(T.kursOdniesienia, (c) => (c === cols[0] ? fmt(miary.kursOdniesieniaDeg, 1) : NO_DATA)));
  const b = miary.bezpieczenstwo;
  const one = (label, v) => `<tr><th scope="row">${label}</th><td colspan="${cols.length}">${v}</td></tr>`;
  const safety = [
    one(T.rozbicieWiersz, b.rozbicie ? `${T.tak}${b.rozbicie.obiekt ? ` (${b.rozbicie.obiekt})` : ''}` : T.nie),
    one(T.obrys, `${fmt(b.obrys.czasPozaS, 1)} / ${fmt(b.obrys.maksOdlegloscM)}`),
    ...(b.predkosc ? [one(T.predkosc, `${fmt(b.predkosc.maksMs)} / ${fmt(b.predkosc.czasPowyzejS, 1)}`)] : []),
    one(T.odlegloscOdZiemi, `${fmt(b.odlegloscOdZiemi.maksM, 1)} / ${fmt(b.odlegloscOdZiemi.czasPowyzejS, 1)}`),
  ];
  return `<table class="result"><thead><tr><th>${T.miara}</th>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead>` +
    `<tbody>${rows.join('')}<tr><th colspan="${cols.length + 1}">${T.bezpieczenstwo}</th></tr>${safety.join('')}</tbody></table>`;
}

/** Wynik oceny w zakładce (po ukończeniu toru, przyziemieniu albo rozbiciu – decyzja 7); inaczej ukryty. */
export function renderExerciseResult($, ocena, bladMiar, wskazowki = '') {
  const wrap = $('exercise-result-wrap');
  $('exercise-result-hints').textContent = bladMiar ? '' : wskazowki; // „Lot ze wskazówkami” / „Lot bez wskazówek”
  if (bladMiar) {
    wrap.hidden = false;
    $('exercise-result-status').textContent = `${T.bladMiar} ${bladMiar}`;
    $('exercise-result').innerHTML = '';
    return;
  }
  if (!ocena || !ocena.gotowy) {
    wrap.hidden = true;
    return;
  }
  const m = ocena.wynik();
  wrap.hidden = false;
  $('exercise-result-status').textContent = [m.tor === 'ukonczony' ? T.ukonczony : T.niepelny, m.koniec ? T[m.koniec] : ''].filter(Boolean).join(' ');
  $('exercise-result').innerHTML = resultTableHtml(m);
}

/** Pola oceny instruktora: kryterium i lista „nie oceniono” / „zaliczone” / „do poprawy” (decyzja 9). */
export function renderGrades($, grades) {
  const rows = CWICZENIA.kryteria.map((k, i) => {
    const id = String(i + 1);
    const sel = Object.assign(document.createElement('select'), { id: `grade-${id}` });
    sel.dataset.kryterium = id;
    sel.setAttribute('aria-label', `${id}. ${k}`);
    for (const v of ['nie-oceniono', 'zaliczone', 'do-poprawy']) sel.append(new Option(T[v], v));
    sel.value = grades[id];
    const tr = document.createElement('tr');
    const th = Object.assign(document.createElement('th'), { scope: 'row', textContent: `${id}. ${k}` });
    const td = document.createElement('td');
    td.append(sel);
    tr.append(th, td);
    return tr;
  });
  $('exercise-grades').replaceChildren(...rows);
}
