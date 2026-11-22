// Skrót stanu do porównań (odtwarzanie, dziennik).
// FNV-1a 32-bit (offset basis 2166136261 = 0x811c9dc5, prime 16777619 = 0x01000193; RFC 9923).
// Mnożenie modulo 2^32 przez Math.imul – bez utraty bitów (zwykłe * na liczbach > 2^53 traci bity).
// Kanoniczna serializacja: klucze obiektów sortowane, liczby jako 8 bajtów Float64 (dokładna
// reprezentacja, bez zaokrągleń tekstowych). Implementacja własna z opisu algorytmu.

export const FNV_OFFSET = 0x811c9dc5;
export const FNV_PRIME = 0x01000193;

/** Przyrostowy FNV-1a 32: update(bajt) …, digest() → uint32. */
export function createFnv1a32() {
  let h = FNV_OFFSET;
  return {
    update(b) {
      h ^= b & 0xff;
      h = Math.imul(h, FNV_PRIME) >>> 0;
    },
    digest: () => h >>> 0,
  };
}

/** FNV-1a 32 po tablicy bajtów (Uint8Array albo tablica liczb 0–255). */
export function fnv1a32(bytes) {
  const f = createFnv1a32();
  for (const b of bytes) f.update(b);
  return f.digest();
}

export function stateHash(value) {
  const f = createFnv1a32();
  const byte = f.update;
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
  return f.digest().toString(16).padStart(8, '0');
}
