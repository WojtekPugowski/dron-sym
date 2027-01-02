// Źródło wejścia przy starcie i podpowiedź wyboru portu pilota USB (decyzje z 01.01.2027). Bez DOM. Poza SIM_PATHS.

export const SOURCES = Object.freeze(['rc', 'gamepad', 'keyboard']);

/** Zapisany wybór ma pierwszeństwo; bez zapisu pilot USB, a bez Web Serial – klawiatura. */
export const initialSource = (stored, serialSupported) => (SOURCES.includes(stored) ? stored : serialSupported ? 'rc' : 'keyboard');

/** Teksty robocze – docs/wiedza/komunikaty.md, „Pilot USB – wybór portu”; dane o porcie – docs/wiedza/pilot-rcn1.md. */
export const PORT_HINTS = Object.freeze({
  macos: 'macOS: wybierz port „usbmodem…” kończący się cyfrą 3, nie 5.',
  windows: 'Windows: wybierz „USB VCOM For Protocol”, nie „For Debug”. Jeśli portu nie ma na liście, potrzebny jest sterownik producenta.',
});

/** @param {string} [platform] – navigator.userAgentData.platform („macOS”, „Windows”) albo navigator.platform („MacIntel”, „Win32”) */
export function portHint(platform = '') {
  if (/^mac/i.test(platform)) return PORT_HINTS.macos;
  if (/^win/i.test(platform)) return PORT_HINTS.windows;
  return `${PORT_HINTS.macos} ${PORT_HINTS.windows}`;
}

/** Zwolnienie portu pilota USB przed przejściem na inną stronę; kończy się najpóźniej po `limitMs` (wartość przyjęta). */
export const releasePort = (rc, limitMs = 1000) => Promise.race([rc.disconnect().catch(() => {}), new Promise((r) => setTimeout(r, limitMs))]);
