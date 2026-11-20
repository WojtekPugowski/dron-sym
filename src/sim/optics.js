// FOV kamery. Założenie: FOV z profilu to kąt po przekątnej kadru (tak zwykle podaje DJI –
// do potwierdzenia w specyfikacji). three.js PerspectiveCamera przyjmuje FOV pionowy.
export function verticalFovFromDiagonal(diagDeg, aspect) {
  const t = Math.tan((diagDeg * Math.PI) / 360) / Math.sqrt(1 + aspect * aspect);
  return (2 * Math.atan(t) * 180) / Math.PI;
}
