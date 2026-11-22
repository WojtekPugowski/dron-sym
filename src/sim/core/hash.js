// Skrót stanu do porównań (odtwarzanie, dziennik).
// FNV-1a 32-bit po kanonicznej serializacji: klucze obiektów sortowane, liczby jako 8 bajtów Float64
// (dokładna reprezentacja, bez zaokrągleń tekstowych). Implementacja własna z opisu algorytmu FNV.

const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

export function stateHash(value) {
  let h = FNV_OFFSET;
  const byte = (b) => {
    h ^= b & 0xff;
    h = Math.imul(h, FNV_PRIME) >>> 0;
  };
  const buf = new DataView(new ArrayBuffer(8));
  const str = (s) => {
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      byte(c);
      byte(c >>> 8);
    }
  };
  const walk = (v) => {
    if (v === null || v === undefined) return byte(0);
    switch (typeof v) {
      case 'number':
        byte(1);
        buf.setFloat64(0, v);
        for (let i = 0; i < 8; i++) byte(buf.getUint8(i));
        return;
      case 'boolean':
        return byte(v ? 2 : 3);
      case 'string':
        byte(4);
        str(v);
        return byte(0);
      case 'object':
        if (Array.isArray(v)) {
          byte(5);
          for (const x of v) walk(x);
          return byte(6);
        }
        byte(7);
        for (const k of Object.keys(v).sort()) {
          str(k);
          byte(0);
          walk(v[k]);
        }
        return byte(8);
      default:
        throw new Error(`Nieobsługiwany typ w skrócie stanu: ${typeof v}`);
    }
  };
  walk(value);
  return h.toString(16).padStart(8, '0');
}
