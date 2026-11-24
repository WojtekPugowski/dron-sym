// FOV kamery. Założenie: FOV z profilu to kąt po przekątnej kadru (tak zwykle podaje DJI –
// do potwierdzenia w specyfikacji). three.js PerspectiveCamera przyjmuje FOV pionowy.
export function verticalFovFromDiagonal(diagDeg, aspect) {
  const t = Math.tan((diagDeg * Math.PI) / 360) / Math.sqrt(1 + aspect * aspect);
  return (2 * Math.atan(t) * 180) / Math.PI;
}

/** Polskie nazwy obiektywów (HUD). */
export const LENS_LABELS = Object.freeze({ szeroka: 'szeroki', 'sredni-tele': 'średni tele', tele: 'tele' });

/**
 * Obiektyw i FOV (przekątna) dla krotności powiększenia – renderowanie, poza symulacją (P4 etap 3).
 * Krotność liczona względem obiektywu szerokiego; obiektyw i = ostatni, którego ogniskowa / ogniskowa szerokiego ≤ k
 * (progi „4T”: 70/24 ≈ 2,92× i 168/24 = 7× – wyliczenie, ILUSTRACYJNE). W obrębie obiektywu powiększenie cyfrowe:
 * tan(FOV/2) = tan(FOV_obiektywu/2) / (k / k_obiektywu) – ILUSTRACYJNE (src/profiles.js, bsp-4t.md poz. 15).
 * @param {{ lenses: Array<{ id: string, fovDeg: number, focalEqMm: number|null }> }} camera
 * @param {number} factor – krotność (≥ 1)
 * @returns {{ lensId: string, lensFactor: number, fovDiagDeg: number }}
 */
export function zoomOptics(camera, factor) {
  const lenses = camera.lenses;
  const base = lenses[0].focalEqMm;
  const k = Number.isFinite(factor) && factor > 1 ? factor : 1;
  let lens = lenses[0];
  let lensFactor = 1;
  if (base) {
    for (const l of lenses) {
      const lf = l.focalEqMm / base;
      if (lf <= k + 1e-12) {
        lens = l;
        lensFactor = lf;
      }
    }
  }
  const half = (lens.fovDeg * Math.PI) / 360;
  const fovDiagDeg = (2 * Math.atan(Math.tan(half) / (k / lensFactor)) * 180) / Math.PI;
  return { lensId: lens.id, lensFactor, fovDiagDeg };
}
