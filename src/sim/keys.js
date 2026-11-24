// Klawisze symulatora (poza sterowaniem dronem): C – kamera, T – pozycja F, 1/2/3 – przełącznik trybów.
// Logika bez DOM, żeby dało się ją sprawdzić w testach (src/sim/app.js tylko podaje akcje).

import { hasShortcutModifier } from '../input/keyboard.js';

/**
 * Obsługuje jedno zdarzenie keydown. Zwraca true, gdy klawisz został obsłużony (wtedy `e.preventDefault()`
 * i `e.stopPropagation()` – klawisz nie trafia do KeyboardSource).
 * - zdarzenia z Cmd / Ctrl / Alt są ignorowane i nie są blokowane (skróty przeglądarki działają);
 * - pole tekstowe (`typing`) – ignorowane;
 * - powtórzenie przy przytrzymaniu (`e.repeat`) jest blokowane, ale nie zmienia stanu ponownie.
 * @param {object} e – zdarzenie (code, repeat, metaKey, ctrlKey, altKey, preventDefault, stopPropagation)
 * @param {Record<string, () => void>} actions – kod klawisza → akcja
 * @param {boolean} [typing]
 */
export function handleSimKey(e, actions, typing = false) {
  if (typing || hasShortcutModifier(e)) return false;
  const action = Object.hasOwn(actions, e.code) ? actions[e.code] : null;
  if (!action) return false;
  e.stopPropagation();
  e.preventDefault();
  if (!e.repeat) action();
  return true;
}

/**
 * Stan przycisków „T – niska prędkość” / „A – ATTI” wyliczany z sesji (decyzja z 23.11.2026): aktywne i z podświetloną
 * bieżącą pozycją tylko przy przełączniku w F; w N / S nieaktywne i niepodświetlone, z podpisem poniżej.
 */
export function fPositionButtons(switchPos, fPosition) {
  const active = switchPos === 'F';
  return { active, on: { T: active && fPosition === 'T', A: active && fPosition === 'A' }, noteVisible: !active };
}

/**
 * Akcje sterowania, wspólne dla klawiszy (1 / 2 / 3, T, C) i przycisków pada (switch1 / switch2 / switch3,
 * fPosition, camera – P4 etap 2). Jedna tabela = te same polecenia pętli i te same reguły:
 * - przełącznik: tylko zmiana pozycji (jedno naciśnięcie = jeden wpis w `settings` dziennika), także w locie;
 * - pozycja F (T / A): tylko przy przełączniku w F i w profilu z pozycją F (inaczej ignorowana – decyzja z 23.11.2026);
 * - kamera: wybór oglądającego, poza dziennikiem.
 * Bez DOM i bez własnego stanu – stan jest w sesji.
 * @param {object} o
 * @param {import('./session.js').FlightSession} o.session
 * @param {() => string[]} o.getModes – pozycje przełącznika bieżącego profilu (profile.modes)
 * @param {() => void} o.nextCamera
 * @param {(r: { ok: boolean, position: string|null }) => void} [o.onFResult] – po zmianie pozycji F (odświeżenie interfejsu)
 */
export function createSimActions({ session, getModes, nextCamera, onFResult = () => {} }) {
  const setSwitch = (pos) => {
    if (session.running && session.loop.targetSwitchPos !== pos) session.loop.setSwitch(pos); // od następnego kroku
  };
  const switchAt = (i) => () => {
    const pos = getModes()[i];
    if (pos) setSwitch(pos);
  };
  return {
    setSwitch,
    switch1: switchAt(0),
    switch2: switchAt(1),
    switch3: switchAt(2),
    fPosition: () => onFResult(session.toggleFPosition()),
    camera: () => nextCamera(),
  };
}
