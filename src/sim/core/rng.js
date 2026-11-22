// Generator liczb pseudolosowych z ziarnem – jedyne źródło losowości symulacji.
//
// Algorytm: xorshift32 (G. Marsaglia, „Xorshift RNGs”, Journal of Statistical Software 8(14), 2003),
// trójka przesunięć (13, 17, 5). Stan: jedna liczba uint32 ≠ 0. Implementacja własna z opisu algorytmu.
// Jakość wystarczająca do symulacji szkoleniowej (nie do kryptografii).

const ZERO_SEED_STATE = 0x9e3779b9; // stan zastępczy dla ziarna 0 (xorshift nie może mieć stanu 0)

/** Normalizuje ziarno do uint32. Rzuca błąd dla wartości niecałkowitych. */
export function normalizeSeed(seed) {
  if (!Number.isInteger(seed)) throw new Error(`Ziarno musi być liczbą całkowitą, otrzymano: ${seed}`);
  return seed >>> 0;
}

export function createRng(seed) {
  const s = normalizeSeed(seed);
  let state = s === 0 ? ZERO_SEED_STATE : s;
  const nextUint = () => {
    let x = state;
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    state = x;
    return x;
  };
  return {
    seed: s,
    /** uint32 */
    nextUint,
    /** [0, 1) */
    next: () => nextUint() / 4294967296,
    /** liczba całkowita z [0, n) */
    nextInt: (n) => {
      if (!Number.isInteger(n) || n <= 0) throw new Error(`Zakres musi być dodatnią liczbą całkowitą, otrzymano: ${n}`);
      return Math.floor((nextUint() / 4294967296) * n);
    },
    getState: () => state,
    setState: (v) => {
      if (!Number.isInteger(v) || v >>> 0 === 0) throw new Error('Nieprawidłowy stan generatora');
      state = v >>> 0;
    },
  };
}
