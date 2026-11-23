// Wartości wzorcowe poprawnie zaokrąglone (P3, decyzja z 23.11.2026) – BigInt w stałym przecinku.
// Tylko narzędzia i testy (generator stałych src/sim/core/dmath.js, test dokładności, test „jak w przeglądarce”);
// NIE używać w symulacji (wolne). Implementacja własna: szeregi Taylora i wzór Machina – patrz docs/wiedza/zrodla.md.
//
// Liczby: wartość = F / 2^P (F – BigInt). Zaokrąglenie do double: Number(BigInt) zaokrągla do najbliższej
// (remis – do parzystej), dzielenie przez potęgę dwójki jest dokładne, o ile wynik nie jest podnormalny.

// Funkcje natywne zapamiętane przy wczytaniu – test „jak w przeglądarce” podmienia Math.* na czas nagrania.
const NATIVE = { atan2: Math.atan2, exp: Math.exp, hypot: Math.hypot };

export const P = 400n;
export const ONE = 1n << P;
const P_NUM = 400;

/** Dokładna wartość double jako F (obcięcie poniżej 2^-P – w testach argumenty są większe). */
export function toFixed(x) {
  if (!Number.isFinite(x)) throw new Error(`toFixed: ${x}`);
  const b = new DataView(new ArrayBuffer(8));
  b.setFloat64(0, x);
  const bits = b.getBigUint64(0);
  const neg = bits >> 63n === 1n;
  const e = Number((bits >> 52n) & 0x7ffn);
  let m = bits & ((1n << 52n) - 1n);
  let exp;
  if (e === 0) exp = -1074;
  else {
    m |= 1n << 52n;
    exp = e - 1075;
  }
  const sh = BigInt(exp) + P;
  const v = sh >= 0n ? m << sh : m >> -sh;
  return neg ? -v : v;
}

/** F → double, poprawnie zaokrąglone (dla wyników w zakresie normalnym). */
export function fromFixed(f) {
  return Number(f) * 2 ** -P_NUM;
}

const atanInv = (n) => {
  // atan(1/n) = Σ (-1)^k / ((2k+1) n^(2k+1))
  const N = BigInt(n);
  const n2 = N * N;
  let term = ONE / N;
  let sum = term;
  let k = 1n;
  let sign = -1n;
  while (term !== 0n) {
    term /= n2;
    sum += (sign * term) / (2n * k + 1n);
    k += 1n;
    sign = -sign;
  }
  return sum;
};
/** π ze wzoru Machina: π = 16 atan(1/5) − 4 atan(1/239). */
export const PI_F = 16n * atanInv(5) - 4n * atanInv(239);

export function isqrt(n) {
  if (n < 0n) throw new Error('isqrt < 0');
  if (n < 2n) return n;
  let x = 1n << BigInt((n.toString(2).length + 1) >> 1);
  for (;;) {
    const y = (x + n / x) >> 1n;
    if (y >= x) return x;
    x = y;
  }
}

/** sin i cos w stałym przecinku dla F (redukcja do [−π, π], szereg Taylora). */
export function sinCosFixed(f) {
  const TWO_PI = 2n * PI_F;
  let r = f % TWO_PI;
  if (r > PI_F) r -= TWO_PI;
  if (r < -PI_F) r += TWO_PI;
  const r2 = (r * r) >> P;
  let s = r;
  let c = ONE;
  let ts = r;
  let tc = ONE;
  for (let k = 1n; ts !== 0n || tc !== 0n; k++) {
    tc = -((tc * r2) >> P) / ((2n * k - 1n) * (2n * k));
    ts = -((ts * r2) >> P) / ((2n * k) * (2n * k + 1n));
    c += tc;
    s += ts;
  }
  return { s, c };
}

/** atan(F) dla F ≥ 0 (stały przecinek). */
export function atanFixed(f) {
  if (f < 0n) return -atanFixed(-f);
  if (f > ONE) return PI_F / 2n - atanFixed((ONE * ONE) / f);
  let r = f;
  for (let i = 0; i < 8; i++) r = (r * ONE) / (ONE + isqrt(ONE * ONE + r * r)); // atan(r) = 2 atan(r / (1 + √(1 + r²)))
  const r2 = (r * r) >> P;
  let term = r;
  let sum = r;
  for (let k = 1n; term !== 0n; k++) {
    term = -((term * r2) >> P);
    sum += term / (2n * k + 1n);
  }
  return sum * 256n;
}

export function exactSin(x) {
  if (!Number.isFinite(x)) return NaN;
  if (x === 0) return x;
  return fromFixed(sinCosFixed(toFixed(x)).s);
}

export function exactCos(x) {
  if (!Number.isFinite(x)) return NaN;
  return fromFixed(sinCosFixed(toFixed(x)).c);
}

/** atan2 poprawnie zaokrąglone (przypadki szczególne – jak w specyfikacji ECMAScript). */
export function exactAtan2(y, x) {
  if (Number.isNaN(x) || Number.isNaN(y) || !Number.isFinite(x) || !Number.isFinite(y)) return NATIVE.atan2(y, x);
  if (y === 0 || x === 0) return NATIVE.atan2(y, x); // wyniki dokładne: ±0, ±π, ±π/2 (zaokrąglone stałe)
  const ay = toFixed(Math.abs(y));
  const ax = toFixed(Math.abs(x));
  let a = atanFixed((ay * ONE) / ax);
  if (x < 0) a = PI_F - a;
  return fromFixed(y < 0 ? -a : a);
}

/** e^x poprawnie zaokrąglone dla wyników normalnych (|x| ≤ ok. 708). */
export function exactExp(x) {
  if (!Number.isFinite(x)) return NATIVE.exp(x);
  const LN2 = lnTwoFixed();
  const f = toFixed(x);
  // k = round(x / ln 2)
  const k = (f * 2n + LN2) / (2n * LN2) - (f < 0n ? 1n : 0n);
  const r = f - k * LN2;
  let term = ONE;
  let sum = ONE;
  for (let i = 1n; term !== 0n; i++) {
    term = ((term * r) >> P) / i;
    sum += term;
  }
  return scale2(Number(sum) * 2 ** -P_NUM, Number(k));
}

let LN2_CACHE = null;
/** ln 2 = 2 atanh(1/3) = 2 Σ 1 / ((2k+1) 3^(2k+1)). */
export function lnTwoFixed() {
  if (LN2_CACHE) return LN2_CACHE;
  let term = ONE / 3n;
  let sum = term;
  for (let k = 1n; term !== 0n; k++) {
    term /= 9n;
    sum += term / (2n * k + 1n);
  }
  LN2_CACHE = 2n * sum;
  return LN2_CACHE;
}

/** v · 2^n mnożeniem przez potęgi dwójki w krokach (bez przepełnienia potęgi przed mnożeniem). */
function scale2(v, n) {
  let r = v;
  let k = n;
  while (k > 1000) {
    r *= 2 ** 1000;
    k -= 1000;
  }
  while (k < -1000) {
    r *= 2 ** -1000;
    k += 1000;
  }
  return r * 2 ** k;
}

/** √(a² + b²) poprawnie zaokrąglone (argumenty przeskalowane potęgą dwójki – dokładnie – do ok. 1). */
export function exactHypot(a, b) {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return NATIVE.hypot(a, b);
  const m = Math.max(Math.abs(a), Math.abs(b));
  if (m === 0) return 0;
  const e = Math.floor(Math.log2(m));
  const fa = toFixed(scale2(a, -e));
  const fb = toFixed(scale2(b, -e));
  return scale2(Number(isqrt(fa * fa + fb * fb)) * 2 ** -P_NUM, e);
}

/** Odległość w ulp między dwiema liczbami double (0 – identyczne bitowo; ±0 traktowane jako równe). */
export function ulpDistance(a, b) {
  if (Number.isNaN(a) && Number.isNaN(b)) return 0;
  if (a === b) return 0;
  const toOrdered = (v) => {
    const d = new DataView(new ArrayBuffer(8));
    d.setFloat64(0, v);
    const i = d.getBigInt64(0);
    return i < 0n ? -(i & 0x7fffffffffffffffn) : i;
  };
  const d = toOrdered(a) - toOrdered(b);
  return Number(d < 0n ? -d : d);
}

/** Liczba przesunięta o n ulp (do testu z zaburzonymi funkcjami Math.*). */
export function nudgeUlp(x, n) {
  if (!Number.isFinite(x) || x === 0) return x;
  const d = new DataView(new ArrayBuffer(8));
  d.setFloat64(0, x);
  d.setBigInt64(0, d.getBigInt64(0) + BigInt(n));
  return d.getFloat64(0);
}
