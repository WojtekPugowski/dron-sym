// Ćwiczenia obszaru szkoleniowego (P17 etap 3): dane, wybór ćwiczenia i wariantu, pozycje listy. Bez DOM, poza SIM_PATHS.
// cwiczenia.json importowany jako tekst (`?raw`) – SHA-256 i JSON.parse z TEGO SAMEGO tekstu (jak pliki obiektów obszarów).
import text from './cwiczenia.json?raw';
import { sha256Text } from '../areas/loader.js';

export const CWICZENIA_TEXT = text;
export const CWICZENIA = JSON.parse(text);

/** Obszar, w którym są ćwiczenia; poza nim lista i zakładka są ukryte, a exerciseId = null. */
export const TRAINING_AREA_ID = 'szkoleniowy';
export const LABEL_FREE_FLIGHT = 'Lot swobodny'; // komunikaty.md, „P17 – teksty interfejsu” (tłumaczenie robocze)

/**
 * Wersja miar w meta.exercise.ocena: 0 = bez miar (etap 3), 1 = miary etapu 4 (src/training/ocena.js), 2 = poprawka
 * etapu 4 (05.12.2026): zatrzymanie w narożniku zaliczane w dowolnym kroku trwającego zatrzymania, najmniejsza odległość;
 * 3 = reguła wylotu z zawisu (08.12.2026, wariant A): prędkość ≥ progu przez czas zatrzymania albo odległość > promienia
 * punktu, start oceny cofnięty do początku serii prędkości ≥ progu (src/training/ocena.js).
 */
export const OCENA_WERSJA = 3;

let shaPromise = null;
/** SHA-256 tekstu cwiczenia.json – liczona raz; wywołujący czeka na nią przed pierwszą sesją. */
export function cwiczeniaSha256() {
  shaPromise ??= sha256Text(CWICZENIA_TEXT);
  return shaPromise;
}

export const exerciseById = (id) => CWICZENIA.cwiczenia.find((c) => c.id === id) ?? null;
/** Ćwiczenie dostępne do wyboru (bez `wymaga`). */
export const isSelectable = (c) => !!c && !c.wymaga;

/** Pozycje listy „Ćwiczenie”; wartość '' = lot swobodny. */
export function exerciseOptions() {
  return [
    { value: '', text: LABEL_FREE_FLIGHT, disabled: false },
    ...CWICZENIA.cwiczenia.map((c) => ({
      value: c.id,
      text: c.wymaga ? `${c.numer}. ${c.nazwa} – wymaga ${c.wymaga}` : `${c.numer}. ${c.nazwa}`,
      disabled: !isSelectable(c),
    })),
  ];
}

/**
 * Ćwiczenie i wariant sesji z zapisanego wyboru: poza obszarem szkoleniowym, przy nieznanym lub zablokowanym ćwiczeniu –
 * lot swobodny; wariant tylko w ćwiczeniach z wariantami (nieznany albo brak → pierwszy), w pozostałych null.
 * @param {{ areaId: string, exerciseId?: string|null, warianty?: Record<string, string> }} o
 * @returns {{ exerciseId: string|null, wariant: string|null }}
 */
export function resolveExercise({ areaId, exerciseId = null, warianty = {} }) {
  const c = areaId === TRAINING_AREA_ID ? exerciseById(exerciseId) : null;
  if (!isSelectable(c)) return { exerciseId: null, wariant: null };
  const saved = warianty?.[c.id];
  const wariant = c.warianty.length ? (c.warianty.find((w) => w.id === saved) ?? c.warianty[0]).id : null;
  return { exerciseId: c.id, wariant };
}
