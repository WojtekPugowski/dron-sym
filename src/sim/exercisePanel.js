// Zakładka „Ćwiczenie” w panelu bocznym (P17 etap 3): wypełnianie elementów z index.html danymi z src/training/.
// Tylko DOM; logika i teksty ćwiczeń w src/training/. Poza SIM_PATHS.
import { CWICZENIA, exerciseById } from '../training/cwiczenia.js';
import { routeSchema, routeSvg } from '../training/schemat.js';
import { OBJECT_FILES } from '../areas/loader.js';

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
