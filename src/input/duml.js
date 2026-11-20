// DUML v1 – port 1:1 z rcn1_probe.py (CRC, encoder, strumieniowy parser).
//
// Układ ramki:
//   0     0x55
//   1..2  LE16: bity 0..9 = długość całej ramki, bity 10..15 = wersja (1)
//   3     CRC8 bajtów 0..2 (seed 0x77)
//   4     nadawca, 5 odbiorca
//   6..7  LE16 numer sekwencyjny
//   8     cmd_type (bit7 = odpowiedź), 9 cmd_set, 10 cmd_id
//   11..  payload
//   n-2   LE16 CRC16 bajtów 0..n-3 (seed 0x3692)

// --- CRC ---
// Odbite (LSB-first) CRC z tablicą 256 wpisów, generowaną przy ładowaniu modułu z wielomianu:
//   CRC-16: wielomian 0x1021 w zapisie odbitym 0x8408, bez XOR na wyjściu
//   CRC-8:  wielomian 0x31 w zapisie odbitym 0x8C, bez XOR na wyjściu
// Ziarna (wartości początkowe) protokołu DUML v1: CRC8 nagłówka 0x77, CRC16 ramki 0x3692.
export const CRC16_POLY_REFLECTED = 0x8408;
export const CRC8_POLY_REFLECTED = 0x8c;
export const CRC8_HDR_SEED = 0x77;
export const CRC16_SEED = 0x3692;

/** Tablica odbitego CRC: wpis i = CRC jednego bajtu i przy rejestrze startowym 0. */
export function makeReflectedTable(poly, ArrayType) {
  const table = new ArrayType(256);
  for (let i = 0; i < 256; i++) {
    let reg = i;
    for (let bit = 0; bit < 8; bit++) reg = reg & 1 ? (reg >>> 1) ^ poly : reg >>> 1;
    table[i] = reg;
  }
  return table;
}

export const CRC16_TABLE = makeReflectedTable(CRC16_POLY_REFLECTED, Uint16Array);
export const CRC8_TABLE = makeReflectedTable(CRC8_POLY_REFLECTED, Uint8Array);

export const DUML_HDR_LEN = 11;
export const DUML_MIN_LEN = 13;

// Stałe RC-N1 (rcn1_probe.py / main.py)
export const SRC_PC = 0x0a;
export const DST_RC = 0x06;
export const CMD_TYPE_REQ = 0x40;
export const SEQ_START = 0x34eb;
export const CMD_SET_RC = 0x06;
export const CMD_ID_STICKS = 0x01;
export const CMD_ID_STATUS = 0x1e;
export const CMD_ID_SIM_ENABLE = 0x24;
export const CMD_ID_PUSH = 0x26; // obserwowane w zrzucie, bez interpretacji
export const STICK_FRAME_LEN = 38;

export function crc8Hdr(data, seed = CRC8_HDR_SEED) {
  let c = seed;
  for (let i = 0; i < data.length; i++) c = CRC8_TABLE[(data[i] ^ c) & 0xff];
  return c;
}

export function crc16(data, seed = CRC16_SEED) {
  let v = seed;
  for (let i = 0; i < data.length; i++) v = (v >> 8) ^ CRC16_TABLE[(data[i] ^ v) & 0xff];
  return v;
}

export function buildDuml(src, dst, seq, cmdType, cmdSet, cmdId, payload = new Uint8Array(0)) {
  const pl = payload instanceof Uint8Array ? payload : Uint8Array.from(payload);
  const length = DUML_MIN_LEN + pl.length;
  if (length > 0x3ff) throw new RangeError('packet too large');
  const pkt = new Uint8Array(length);
  pkt[0] = 0x55;
  pkt[1] = length & 0xff;
  pkt[2] = (length >> 8) | 0x04; // wersja 1 w bitach 10..15
  pkt[3] = crc8Hdr(pkt.subarray(0, 3));
  pkt[4] = src;
  pkt[5] = dst;
  pkt[6] = seq & 0xff;
  pkt[7] = (seq >> 8) & 0xff;
  pkt[8] = cmdType;
  pkt[9] = cmdSet;
  pkt[10] = cmdId;
  pkt.set(pl, DUML_HDR_LEN);
  const c = crc16(pkt.subarray(0, length - 2));
  pkt[length - 2] = c & 0xff;
  pkt[length - 1] = c >> 8;
  return pkt;
}

/** Encoder z numerem sekwencyjnym rosnącym od 0x34EB (mod 0x10000). */
export class DumlEncoder {
  constructor({ src = SRC_PC, dst = DST_RC, cmdType = CMD_TYPE_REQ, seq = SEQ_START } = {}) {
    this.src = src;
    this.dst = dst;
    this.cmdType = cmdType;
    this.seq = seq & 0xffff;
  }

  encode(cmdSet, cmdId, payload) {
    const pkt = buildDuml(this.src, this.dst, this.seq, this.cmdType, cmdSet, cmdId, payload);
    this.seq = (this.seq + 1) & 0xffff;
    return pkt;
  }
}

export function parseFrame(raw) {
  return {
    raw,
    version: raw[2] >> 2,
    src: raw[4],
    dst: raw[5],
    seq: raw[6] | (raw[7] << 8),
    cmdType: raw[8],
    cmdSet: raw[9],
    cmdId: raw[10],
    isResponse: (raw[8] & 0x80) !== 0,
    payload: raw.subarray(DUML_HDR_LEN, raw.length - 2),
  };
}

/** Przyrostowy parser DUML v1, resync o 1 bajt po błędnym CRC8/CRC16/wersji/długości. */
export class DumlParser {
  constructor() {
    this.buf = new Uint8Array(0);
    this.resetStats();
  }

  resetStats() {
    this.stats = { frames: 0, badHdrCrc: 0, badCrc16: 0, badVersion: 0, badLength: 0, junkBytes: 0 };
  }

  feed(data) {
    // doklejenie do bufora
    if (data && data.length) {
      const nb = new Uint8Array(this.buf.length + data.length);
      nb.set(this.buf, 0);
      nb.set(data, this.buf.length);
      this.buf = nb;
    }
    const out = [];
    let buf = this.buf;
    let pos = 0;
    const st = this.stats;
    for (;;) {
      const start = buf.indexOf(0x55, pos);
      if (start < 0) {
        st.junkBytes += buf.length - pos;
        pos = buf.length;
        break;
      }
      st.junkBytes += start - pos;
      pos = start;
      if (buf.length - pos < 4) break;
      if (crc8Hdr(buf.subarray(pos, pos + 3)) !== buf[pos + 3]) {
        st.badHdrCrc++;
        pos++;
        continue;
      }
      const verLen = buf[pos + 1] | (buf[pos + 2] << 8);
      const length = verLen & 0x03ff; // 10 bitów: bajt1 + 2 młodsze bity bajtu2
      const version = verLen >> 10;
      if (version !== 1) {
        st.badVersion++;
        pos++;
        continue;
      }
      if (length < DUML_MIN_LEN) {
        st.badLength++;
        pos++;
        continue;
      }
      if (buf.length - pos < length) break;
      const raw = buf.slice(pos, pos + length);
      if (crc16(raw.subarray(0, length - 2)) !== (raw[length - 2] | (raw[length - 1] << 8))) {
        st.badCrc16++;
        pos++;
        continue;
      }
      out.push(parseFrame(raw));
      st.frames++;
      pos += length;
    }
    this.buf = buf.slice(pos);
    return out;
  }
}

// --- RC-N1: drążki (rcn1_probe.py STICK_FIELDS; offsety payloadu = offsety main.py − 11) ---

export const STICK_FIELDS = [
  ['RX', 2], // main.py:230
  ['RY', 5], // main.py:231
  ['LY', 8], // main.py:233
  ['LX', 11], // main.py:234
  ['CAM', 14], // main.py:236
];
export const CHANNELS = ['RX', 'RY', 'LX', 'LY', 'CAM'];

export function isStickFrame(f) {
  return f.cmdSet === CMD_SET_RC && f.cmdId === CMD_ID_STICKS && f.raw.length === STICK_FRAME_LEN;
}

export function isStatusFrame(f) {
  return f.cmdSet === CMD_SET_RC && f.cmdId === CMD_ID_STATUS;
}

export function decodeSticks(payload) {
  const v = {};
  for (const [name, off] of STICK_FIELDS) v[name] = payload[off] | (payload[off + 1] << 8);
  return v;
}

export const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(' ');
export const fromHex = (s) => Uint8Array.from(s.trim().split(/\s+/).filter(Boolean), (h) => parseInt(h, 16));
