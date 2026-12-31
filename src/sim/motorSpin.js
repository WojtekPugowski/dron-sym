// Obroty silników do obrazu i dźwięku (P12, część 3): 0 = stoją, 1 = pracują. Płynny rozruch i zatrzymanie.
// Tylko prezentacja – poza SIM_PATHS, bez wpływu na model, dziennik i ocenę.

/** Stałe czasowe według szkicu docs/szkice/ekran-lotu-4t.html – ILUSTRACYJNE. */
export const SPIN = Object.freeze({ upTauS: 0.45, downTauS: 0.6, stopBelow: 0.004, radPerS: 60 });

export function stepRpm(rpm, running, dt) {
  const tau = running ? SPIN.upTauS : SPIN.downTauS;
  const next = rpm + ((running ? 1 : 0) - rpm) * (1 - Math.exp(-Math.max(dt, 0) / tau));
  return !running && next < SPIN.stopBelow ? 0 : next;
}
