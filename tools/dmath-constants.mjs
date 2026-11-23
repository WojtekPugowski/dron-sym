// Generator stałych dla src/sim/core/dmath.js (P3, decyzja z 23.11.2026).
// Użycie: node tools/dmath-constants.mjs – wypisuje stałe jako literały JS (najkrótszy zapis odtwarzający
// dokładnie tę samą liczbę double). Wartości liczone od zera w BigInt (tools/exact-math.mjs):
// π ze wzoru Machina, ln 2 z szeregu atanh(1/3), atan(c) z szeregu Taylora.
import { ONE, PI_F, toFixed, fromFixed, atanFixed, lnTwoFixed } from './exact-math.mjs';

const bitLength = (n) => n.toString(2).length;

/** Rozkład dodatniej wartości F na części: `bits` bitów znaczących w każdej z `parts` części + reszta zaokrąglona. */
function split(F, bits, parts) {
  const out = [];
  let rem = F;
  for (let i = 0; i < parts; i++) {
    const L = bitLength(rem);
    const sh = BigInt(L - bits);
    const hiF = (rem >> sh) << sh;
    out.push(fromFixed(hiF));
    rem -= hiF;
  }
  out.push(fromFixed(rem));
  return out;
}

/** hi = najbliższa liczba double, lo = najbliższa double reszty. */
function hiLo(F) {
  const hi = fromFixed(F);
  return [hi, fromFixed(F - toFixed(hi))];
}

const PIO2_F = PI_F / 2n;
const PIO4_F = PI_F / 4n;
const LN2_F = lnTwoFixed();

const lines = [];
const out = (name, v) => {
  if (Number(String(v)) !== v) throw new Error(`${name}: zapis nie odtwarza liczby`);
  lines.push(`const ${name} = ${String(v)};`);
};

// π/2 w 6 częściach po 24 bity + reszta: k · część dokładne dla |k| < 2^29.
split(PIO2_F, 24, 6).forEach((v, i) => out(`PIO2_${i + 1}`, v));
out('INV_PIO2', fromFixed((2n * ONE * ONE) / PI_F));
const [pi, piLo] = hiLo(PI_F);
out('PI_HI', pi);
out('PI_LO', piLo);
const [p2, p2Lo] = hiLo(PIO2_F);
out('PIO2_HI', p2);
out('PIO2_LO', p2Lo);
const [p4, p4Lo] = hiLo(PIO4_F);
out('PIO4_HI', p4);
out('PIO4_LO', p4Lo);
for (const [name, c] of [['ATAN_Q1', ONE / 4n], ['ATAN_Q2', ONE / 2n], ['ATAN_Q3', (3n * ONE) / 4n]]) {
  const [h, l] = hiLo(atanFixed(c));
  out(`${name}_HI`, h);
  out(`${name}_LO`, l);
}
// ln 2: część wysoka 32 bity (k · LN2_HI dokładne dla |k| < 2^21), reszta zaokrąglona.
const [ln2Hi, ln2Lo] = split(LN2_F, 32, 1);
out('LN2_HI', ln2Hi);
out('LN2_LO', ln2Lo);
out('INV_LN2', fromFixed((ONE * ONE) / LN2_F));

console.log(lines.join('\n'));
