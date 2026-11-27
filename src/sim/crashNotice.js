// Komunikat o rozbiciu (P5 etap 4B, decyzja 8 z 27.11.2026): własny symulatora (nie producenta), tłumaczenie robocze –
// katalog docs/wiedza/komunikaty.md. Bez DOM; app.js pokazuje go w miejscu komunikatów obszaru (pod kursem i kompasem).
// Po rozbiciu model jest zamrożony, wyjście tylko resetem (albo zmianą profilu, kategorii lub obszaru – nowa sesja).

/** Liczba z jednym miejscem po przecinku, przecinek dziesiętny (np. 9,4). */
export const fmtSpeed = (v) => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');

export const MSG_CRASH_OBJECT = 'Rozbicie – zderzenie z przeszkodą. Lot zakończony – naciśnij Reset.';
export const msgCrashTerrain = (normalMs) => `Rozbicie – uderzenie w teren (${fmtSpeed(normalMs)} m/s). Lot zakończony – naciśnij Reset.`;

/**
 * Treść komunikatu dla `model.crash` ({ przyczyna, predkosc: { calkowita, normalna } }); null – brak rozbicia.
 * Teren: prędkość = składowa wzdłuż normalnej powierzchni (ta sama, którą porównuje próg `progTerenuMs`).
 */
export function crashMessage(crash) {
  if (!crash) return null;
  if (crash.przyczyna === 'teren') return msgCrashTerrain(crash.predkosc.normalna);
  return MSG_CRASH_OBJECT;
}
