// Zakładka „Ćwiczenie” w panelu bocznym (P17 etap 3): wypełnianie elementów z index.html danymi z src/training/.
// Tylko DOM; logika i teksty ćwiczeń w src/training/. Poza SIM_PATHS.
import { CWICZENIA, exerciseById } from '../training/cwiczenia.js';
import { routeSchema, routeSvg } from '../training/schemat.js';
import { OBJECT_FILES } from '../areas/loader.js';
import { WYNIK_TEKSTY, resultRows, resultStatus } from './wynikTabela.js';

export { WYNIK_TEKSTY } from './wynikTabela.js';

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
// Teksty, zaokrąglenia i wiersze tabeli – wynikTabela.js (wspólne z panelem instruktora).
const T = WYNIK_TEKSTY;

/** Tabela wyniku (tekst HTML z liczb i stałych tekstów – bez treści od użytkownika). */
export function resultTableHtml(miary) {
  const { head, rows } = resultRows(miary);
  const tr = (r) => {
    if (r.section !== undefined) return `<tr><th colspan="${head.length}">${r.section}</th></tr>`;
    const cells = r.cells ? r.cells.map((t) => `<td>${t}</td>`).join('') : `<td colspan="${head.length - 1}">${r.value}</td>`;
    return `<tr><th scope="row">${r.label}</th>${cells}</tr>`;
  };
  return `<table class="result"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(tr).join('')}</tbody></table>`;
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
  $('exercise-result-status').textContent = resultStatus(m);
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
