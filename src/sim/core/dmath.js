// Deterministyczna matematyka symulacji (P3, decyzja z 23.11.2026).
//
// Powód: Math.sin, Math.cos i Math.atan2 dają w Chrome i w Node inne wyniki w ostatnim bicie (np.
// Math.sin(5.423575132487519): Chrome −0.7575881686824787, Node −0.7575881686824788), więc lot nagrany w
// przeglądarce nie odtwarzał się w teście (test-reczny.md krok 14, dziennik ~/lot-p3.json). Specyfikacja
// ECMAScript nie określa dokładności tych funkcji; dokładnie określone (poprawnie zaokrąglone, IEEE 754)
// są tylko + − × ÷ i Math.sqrt, a Math.abs i Math.floor są dokładne.
//
// Zasada: w kodzie symulacji (src/sim/core/, flightModel.js, session.js) funkcje sin, cos, atan2, exp, hypot
// wyłącznie z tego modułu; zakaz Math.sin/cos/atan2/exp/hypot/pow i ** (test/core.test.js).
// Ten moduł używa tylko + − × ÷, Math.sqrt, Math.abs, Math.floor i stałych literalnych, w stałej kolejności
// działań – wynik jest bitowo taki sam w każdym silniku JavaScript.
//
// Algorytmy (implementacja własna; opis i źródła – docs/wiedza/zrodla.md, „Matematyka deterministyczna”):
//   sin, cos – redukcja argumentu x = k·π/2 + r (π/2 w 6 częściach po 24 bity + reszta, k·część dokładne
//              dla |k| < 2^29), |r| ≤ π/4, szereg Taylora (do r^17 / r^18); w cos część 1 − r²/2 z dokładnym
//              błędem zaokrąglenia (Fast2Sum).
//   atan2    – t = min(|x|,|y|) / max(|x|,|y|) ∈ [0, 1], środki c ∈ {0, ¼, ½, ¾, 1}:
//              atan t = atan c + atan((t − c) / (1 + t·c)), |u| ≤ 0,125, szereg Taylora do u^21; ćwiartki
//              przez π/2 − a i π − a w arytmetyce dwóch liczb (TwoSum).
//   exp      – x = k·ln 2 + r (ln 2 w dwóch częściach), |r| ≤ ½ ln 2, szereg Taylora do r^14, 1 + r przez
//              TwoSum, skalowanie przez 2^k mnożeniem przez dokładne potęgi dwójki.
//   hypot    – √(a² + b²) z przeskalowaniem przez 2^±600 dla bardzo dużych i bardzo małych argumentów.
// Stałe – tools/dmath-constants.mjs (BigInt: π ze wzoru Machina, ln 2 z atanh(1/3), atan(c) z Taylora).
//
// Dokładność (test/dmath.test.js, siatka argumentów, wzorzec poprawnie zaokrąglony z tools/exact-math.mjs):
// sin, cos, atan2 ≤ 2 ulp, exp, hypot ≤ 1 ulp na badanej siatce (stan na 23.11.2026); |x| > 2^28·π
// (ok. 8,4·10^8 rad) – wynik nadal deterministyczny, dokładność maleje.

// ---------- stałe (node tools/dmath-constants.mjs) ----------
const PIO2_1 = 1.570796251296997;
const PIO2_2 = 7.549789415861596e-8;
const PIO2_3 = 5.390302529957765e-15;
const PIO2_4 = 3.282003415807913e-22;
const PIO2_5 = 1.270655753080676e-29;
const PIO2_6 = 1.2293330898111133e-36;
const PIO2_7 = 2.73370075490633e-44;
const INV_PIO2 = 0.6366197723675814;
const PI_HI = 3.141592653589793;
const PI_LO = 1.2246467991473532e-16;
const PIO2_HI = 1.5707963267948966;
const PIO2_LO = 6.123233995736766e-17;
const PIO4_HI = 0.7853981633974483;
const PIO4_LO = 3.061616997868383e-17;
const ATAN_Q1_HI = 0.24497866312686414;
const ATAN_Q1_LO = 1.0698755618734451e-17;
const ATAN_Q2_HI = 0.4636476090008061;
const ATAN_Q2_LO = 2.2698777452961687e-17;
const ATAN_Q3_HI = 0.6435011087932844;
const ATAN_Q3_LO = 1.5834785051444286e-17;
const LN2_HI = 0.6931471803691238;
const LN2_LO = 1.9082149292705877e-10;
const INV_LN2 = 1.4426950408889634;

/** Granica dokładnej redukcji argumentu sin/cos: |k| < 2^29. */
const REDUCE_LIMIT = 536870912 * PIO2_1;

// Współczynniki Taylora: 1/n! (n! ≤ 18! – liczby całkowite dokładne w double), 1/(2n+1).
const S3 = -1 / 6;
const S5 = 1 / 120;
const S7 = -1 / 5040;
const S9 = 1 / 362880;
const S11 = -1 / 39916800;
const S13 = 1 / 6227020800;
const S15 = -1 / 1307674368000;
const S17 = 1 / 355687428096000;
const C4 = 1 / 24;
const C6 = -1 / 720;
const C8 = 1 / 40320;
const C10 = -1 / 3628800;
const C12 = 1 / 479001600;
const C14 = -1 / 87178291200;
const C16 = 1 / 20922789888000;
const C18 = -1 / 6402373705728000;
const A3 = -1 / 3;
const A5 = 1 / 5;
const A7 = -1 / 7;
const A9 = 1 / 9;
const A11 = -1 / 11;
const A13 = 1 / 13;
const A15 = -1 / 15;
const A17 = 1 / 17;
const A19 = -1 / 19;
const A21 = 1 / 21;
const E2 = 1 / 2;
const E3 = 1 / 6;
const E4 = 1 / 24;
const E5 = 1 / 120;
const E6 = 1 / 720;
const E7 = 1 / 5040;
const E8 = 1 / 40320;
const E9 = 1 / 362880;
const E10 = 1 / 3628800;
const E11 = 1 / 39916800;
const E12 = 1 / 479001600;
const E13 = 1 / 6227020800;
const E14 = 1 / 87178291200;

/** 2^n dokładnie (|n| ≤ 1023), potęgowanie przez podnoszenie do kwadratu. */
function pow2(n) {
  let m = n < 0 ? -n : n;
  let b = n < 0 ? 0.5 : 2;
  let r = 1;
  while (m > 0) {
    const half = Math.floor(m / 2);
    if (m - 2 * half === 1) r *= b;
    b *= b;
    m = half;
  }
  return r;
}
const TWO_600 = pow2(600);
const TWO_M600 = pow2(-600);
const TWO_500 = pow2(500);
const TWO_M500 = pow2(-500);
const TWO_1000 = pow2(1000);
const TWO_M1000 = pow2(-1000);

/** y · 2^k – mnożenie przez potęgi dwójki (jedno zaokrąglenie tylko przy wyniku podnormalnym). */
function scale2(y, k) {
  let v = y;
  let n = k;
  while (n > 1000) {
    v *= TWO_1000;
    n -= 1000;
  }
  while (n < -1000) {
    v *= TWO_M1000;
    n += 1000;
  }
  return v * pow2(n);
}

/** Suma a + b jako para (s, e): s = zaokrąglona suma, e – dokładny błąd (TwoSum, Knuth). */
function twoSum(a, b) {
  const s = a + b;
  const bb = s - a;
  const e = a - (s - bb) + (b - bb);
  return [s, e];
}

// ---------- sin, cos ----------

/** sin r dla |r| ≤ π/4 (z niewielkim zapasem). */
function kernelSin(r) {
  if (r === 0) return r; // zachowuje −0
  const z = r * r;
  const p = S3 + z * (S5 + z * (S7 + z * (S9 + z * (S11 + z * (S13 + z * (S15 + z * S17))))));
  return r + r * z * p;
}

/** cos r dla |r| ≤ π/4. 1 − z/2 liczone z dokładnym błędem zaokrąglenia (Fast2Sum, |1| ≥ |z/2|). */
function kernelCos(r) {
  const z = r * r;
  const hz = 0.5 * z;
  const w = 1 - hz;
  const err = 1 - w - hz;
  const q = C4 + z * (C6 + z * (C8 + z * (C10 + z * (C12 + z * (C14 + z * (C16 + z * C18))))));
  return w + (err + z * z * q);
}

const TWO_29 = 536870912;
const mod4 = (k) => k - 4 * Math.floor(k / 4);

/** x − k·π/2 (części π/2 w stałej kolejności; k·część dokładne, gdy k ma ≤ 29 bitów znaczących). */
function subtractPio2(x, k) {
  let r = x - k * PIO2_1;
  r -= k * PIO2_2;
  r -= k * PIO2_3;
  r -= k * PIO2_4;
  r -= k * PIO2_5;
  r -= k * PIO2_6;
  r -= k * PIO2_7;
  return r;
}

/** Redukcja: x = k·π/2 + r, |r| ≤ π/4 (z niewielkim zapasem). Zwraca [r, n], n = k mod 4. */
function reduce(x) {
  let v = x;
  let n = 0;
  // |x| > 2^29·π/2: kroki wstępne z k obciętym do 29 bitów znaczących (iloczyny nadal dokładne);
  // wynik deterministyczny, dokładność maleje z |x| (narastający kurs w symulacji jest daleko poniżej).
  while (Math.abs(v) > REDUCE_LIMIT) {
    const k = Math.floor(v * INV_PIO2);
    let p = 1;
    while (Math.abs(k) / p >= TWO_29) p *= 2;
    const kb = Math.floor(k / p) * p;
    n = mod4(n + mod4(kb));
    v = subtractPio2(v, kb);
  }
  const k = Math.floor(v * INV_PIO2 + 0.5);
  return [subtractPio2(v, k), mod4(n + mod4(k))];
}

export function sin(x) {
  if (!(x - x === 0)) return NaN; // NaN, ±Infinity
  if (Math.abs(x) <= PIO4_HI) return kernelSin(x);
  if (x < 0) return -sin(-x); // nieparzystość zachowana także dla dużych |x|
  const [r, n] = reduce(x);
  if (n === 0) return kernelSin(r);
  if (n === 1) return kernelCos(r);
  if (n === 2) return -kernelSin(r);
  return -kernelCos(r);
}

export function cos(x) {
  if (!(x - x === 0)) return NaN;
  if (Math.abs(x) <= PIO4_HI) return kernelCos(x);
  const [r, n] = reduce(Math.abs(x)); // parzystość
  if (n === 0) return kernelCos(r);
  if (n === 1) return -kernelSin(r);
  if (n === 2) return -kernelCos(r);
  return kernelSin(r);
}

// ---------- atan2 ----------

/** atan u dla |u| ≤ 0,125 (szereg Taylora do u^21). */
function kernelAtan(u) {
  if (u === 0) return u;
  const z = u * u;
  const q = A3 + z * (A5 + z * (A7 + z * (A9 + z * (A11 + z * (A13 + z * (A15 + z * (A17 + z * (A19 + z * A21))))))));
  return u + u * z * q;
}

/** (aHi + aLo) − (bHi + bLo) jako para (hi, lo). */
function subPair(aHi, aLo, bHi, bLo) {
  const [s, e] = twoSum(aHi, -bHi);
  return [s, e + (aLo - bLo)];
}

export function atan2(y, x) {
  if (y !== y || x !== x) return NaN;
  const negY = y < 0 || (y === 0 && 1 / y < 0);
  const negX = x < 0 || (x === 0 && 1 / x < 0);
  if (y === 0) return negX ? (negY ? -PI_HI : PI_HI) : y; // ±0 albo ±π
  if (x === 0) return negY ? -PIO2_HI : PIO2_HI;
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  let hi;
  let lo;
  if (ax === Infinity || ay === Infinity) {
    if (ax === Infinity && ay === Infinity) [hi, lo] = negX ? [3 * PIO4_HI, 3 * PIO4_LO] : [PIO4_HI, PIO4_LO];
    else if (ay === Infinity) [hi, lo] = [PIO2_HI, PIO2_LO];
    else [hi, lo] = negX ? [PI_HI, PI_LO] : [0, 0];
    const res = hi + lo;
    return negY ? -res : res;
  }
  const swap = ay > ax;
  const t = swap ? ax / ay : ay / ax;
  let c;
  let cHi;
  let cLo;
  if (t < 0.125) [c, cHi, cLo] = [0, 0, 0];
  else if (t < 0.375) [c, cHi, cLo] = [0.25, ATAN_Q1_HI, ATAN_Q1_LO];
  else if (t < 0.625) [c, cHi, cLo] = [0.5, ATAN_Q2_HI, ATAN_Q2_LO];
  else if (t < 0.875) [c, cHi, cLo] = [0.75, ATAN_Q3_HI, ATAN_Q3_LO];
  else [c, cHi, cLo] = [1, PIO4_HI, PIO4_LO];
  const u = c === 0 ? t : (t - c) / (1 + t * c);
  hi = cHi;
  lo = cLo + kernelAtan(u);
  if (swap) [hi, lo] = subPair(PIO2_HI, PIO2_LO, hi, lo);
  if (negX) [hi, lo] = subPair(PI_HI, PI_LO, hi, lo);
  const res = hi + lo;
  return negY ? -res : res;
}

// ---------- exp ----------

export function exp(x) {
  if (x !== x) return NaN;
  if (x > 710) return Infinity; // także +Infinity; e^710 > największa liczba double
  if (x < -746) return 0; // także −Infinity; e^−746 < połowa najmniejszej liczby podnormalnej
  const k = Math.floor(x * INV_LN2 + 0.5);
  const r = x - k * LN2_HI - k * LN2_LO;
  const q = E2 + r * (E3 + r * (E4 + r * (E5 + r * (E6 + r * (E7 + r * (E8 + r * (E9 + r * (E10 + r * (E11 + r * (E12 + r * (E13 + r * E14)))))))))));
  const [s, e] = twoSum(1, r);
  const y = s + (e + r * r * q);
  return k === 0 ? y : scale2(y, k);
}

// ---------- hypot ----------

/** √(a² + b²) bez przepełnienia; Infinity, gdy którykolwiek argument jest nieskończony (także przy NaN). */
export function hypot(a, b) {
  const ax = Math.abs(a);
  const ay = Math.abs(b);
  if (ax === Infinity || ay === Infinity) return Infinity;
  if (ax !== ax || ay !== ay) return NaN;
  const m = ax > ay ? ax : ay;
  if (m === 0) return 0;
  if (m > TWO_500) {
    const sx = ax * TWO_M600;
    const sy = ay * TWO_M600;
    return Math.sqrt(sx * sx + sy * sy) * TWO_600;
  }
  if (m < TWO_M500) {
    const sx = ax * TWO_600;
    const sy = ay * TWO_600;
    return Math.sqrt(sx * sx + sy * sy) * TWO_M600;
  }
  return Math.sqrt(ax * ax + ay * ay);
}

/** Granica dokładnej redukcji argumentu sin/cos (do testów i dokumentacji). */
export const DMATH_REDUCE_LIMIT = REDUCE_LIMIT;
