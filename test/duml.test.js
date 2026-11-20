import { describe, it, expect } from 'vitest';
import {
  crc8Hdr,
  crc16,
  buildDuml,
  DumlEncoder,
  DumlParser,
  decodeSticks,
  isStickFrame,
  isStatusFrame,
  fromHex,
  toHex,
  SEQ_START,
  SRC_PC,
  DST_RC,
  CMD_TYPE_REQ,
  CMD_SET_RC,
  CMD_ID_STICKS,
  CMD_ID_STATUS,
  STICK_FIELDS,
  CRC16_TABLE,
  CRC8_TABLE,
} from '../src/input/duml.js';

// main.py:200 – zapytanie o drążki, seq 0x34eb
const QUERY = '55 0d 04 33 0a 06 eb 34 40 06 01 74 24';
// 06/1e z naszego zrzutu (payload zawiera bajt 0x55)
const STATUS = '55 13 04 03 06 0a 01 00 20 06 1e a2 08 00 00 55 01 6f a5';

function reflectedTable(poly, bits) {
  const t = [];
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ poly : c >>> 1;
    t.push(c & ((1 << bits) - 1));
  }
  return t;
}

// CRC bit po bicie, bez tablicy – niezależna implementacja do porównania.
function crcBitwise(data, seed, poly) {
  let reg = seed;
  for (const b of data) {
    reg ^= b;
    for (let k = 0; k < 8; k++) reg = reg & 1 ? (reg >>> 1) ^ poly : reg >>> 1;
  }
  return reg;
}

const ascii = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));

describe('tablice CRC (generowane z wielomianów)', () => {
  it('mają po 256 wpisów i odpowiadają odbitym wielomianom 0x8408 / 0x8C', () => {
    expect(CRC16_TABLE.length).toBe(256);
    expect(CRC8_TABLE.length).toBe(256);
    expect(Array.from(CRC16_TABLE)).toEqual(reflectedTable(0x8408, 16));
    expect(Array.from(CRC8_TABLE)).toEqual(reflectedTable(0x8c, 8));
  });

  it('wartości kontrolne "123456789" przy rejestrze 0: CRC-16/KERMIT 0x2189, CRC-8/MAXIM 0xA1', () => {
    expect(crc16(ascii('123456789'), 0)).toBe(0x2189);
    expect(crc8Hdr(ascii('123456789'), 0)).toBe(0xa1);
  });

  it('wersja tablicowa = wersja bit po bicie (losowe dane, ziarna DUML)', () => {
    let s = 12345;
    const rnd = () => (s = (s * 1103515245 + 12345) >>> 0) >>> 24;
    for (let n = 0; n < 50; n++) {
      const data = Uint8Array.from({ length: 1 + (n % 40) }, rnd);
      expect(crc16(data)).toBe(crcBitwise(data, 0x3692, 0x8408));
      expect(crc8Hdr(data)).toBe(crcBitwise(data, 0x77, 0x8c));
    }
  });
});

describe('encoder', () => {
  it('odtwarza wektor z main.py:200', () => {
    const pkt = buildDuml(SRC_PC, DST_RC, SEQ_START, CMD_TYPE_REQ, CMD_SET_RC, CMD_ID_STICKS);
    expect(toHex(pkt)).toBe(QUERY);
  });

  it('06/24 payload 01 identyczny z rcn1_probe.py build_duml()', () => {
    // python3: build_duml(0x0a, 0x06, 0x34eb, 0x40, 0x06, 0x24, b"\x01")
    expect(toHex(buildDuml(SRC_PC, DST_RC, SEQ_START, CMD_TYPE_REQ, CMD_SET_RC, 0x24, [0x01]))).toBe(
      '55 0e 04 66 0a 06 eb 34 40 06 24 01 d9 ec',
    );
  });

  it('CRC8 nagłówka i CRC16 wektora', () => {
    const b = fromHex(QUERY);
    expect(crc8Hdr(b.subarray(0, 3))).toBe(0x33);
    expect(crc16(b.subarray(0, 11))).toBe(0x2474);
  });

  it('inkrementuje seq od 0x34EB i zawija na 0xFFFF', () => {
    const enc = new DumlEncoder();
    const a = enc.encode(CMD_SET_RC, CMD_ID_STICKS);
    const b = enc.encode(CMD_SET_RC, CMD_ID_STICKS);
    expect(toHex(a)).toBe(QUERY);
    expect(b[6] | (b[7] << 8)).toBe(0x34ec);
    const p = new DumlParser();
    expect(p.feed(b)).toHaveLength(1); // poprawne CRC przy nowym seq
    const w = new DumlEncoder({ seq: 0xffff });
    w.encode(6, 1);
    expect(w.seq).toBe(0);
  });

  it('odrzuca za długi pakiet', () => {
    expect(() => buildDuml(0, 0, 0, 0, 0, 0, new Uint8Array(0x3ff))).toThrow();
  });
});

describe('parser', () => {
  it('parsuje ramkę 06/1e ze zrzutu', () => {
    const p = new DumlParser();
    const [f, ...rest] = p.feed(fromHex(STATUS));
    expect(rest).toHaveLength(0);
    expect(f.version).toBe(1);
    expect(f.raw.length).toBe(19);
    expect(f.src).toBe(0x06);
    expect(f.dst).toBe(0x0a);
    expect(f.seq).toBe(1);
    expect(f.cmdType).toBe(0x20);
    expect(f.cmdSet).toBe(0x06);
    expect(f.cmdId).toBe(CMD_ID_STATUS);
    expect(toHex(f.payload)).toBe('a2 08 00 00 55 01');
    expect(isStatusFrame(f)).toBe(true);
    expect(isStickFrame(f)).toBe(false);
  });

  it('składa ramki podzielone na kawałki po 1 bajcie', () => {
    const p = new DumlParser();
    const bytes = fromHex(`${STATUS} ${STATUS}`);
    const frames = [];
    for (const b of bytes) frames.push(...p.feed(Uint8Array.of(b)));
    expect(frames).toHaveLength(2);
    expect(p.stats.frames).toBe(2);
  });

  it('resync po błędnym CRC16, błędnym CRC8 i śmieciach', () => {
    const good = fromHex(STATUS);
    const badCrc16 = good.slice();
    badCrc16[12] ^= 0xff;
    const badHdr = good.slice();
    badHdr[3] ^= 0x01;
    const stream = new Uint8Array([0x00, 0x55, 0x13, ...badHdr, ...badCrc16, 0x55, ...good]);
    const p = new DumlParser();
    const frames = [];
    for (let i = 0; i < stream.length; i += 7) frames.push(...p.feed(stream.subarray(i, i + 7)));
    expect(frames).toHaveLength(1);
    expect(toHex(frames[0].raw)).toBe(STATUS);
    expect(p.stats.badCrc16).toBe(1);
    expect(p.stats.badHdrCrc).toBeGreaterThanOrEqual(1);
  });

  it('dekoduje drążki z ramki 06/01 (38 B), offsety RX=2 RY=5 LY=8 LX=11 CAM=14', () => {
    const payload = new Uint8Array(25);
    const vals = { RX: 1684, RY: 364, LY: 1024, LX: 1354, CAM: 694 };
    for (const [name, off] of STICK_FIELDS) {
      payload[off] = vals[name] & 0xff;
      payload[off + 1] = vals[name] >> 8;
    }
    const pkt = buildDuml(DST_RC, SRC_PC, 0x1234, 0xc0, CMD_SET_RC, CMD_ID_STICKS, payload);
    expect(pkt.length).toBe(38);
    const [f] = new DumlParser().feed(pkt);
    expect(isStickFrame(f)).toBe(true);
    expect(decodeSticks(f.payload)).toEqual(vals);
  });

  it('ramka 06/01 o innej długości nie jest ramką drążków', () => {
    const pkt = buildDuml(DST_RC, SRC_PC, 1, 0xc0, CMD_SET_RC, CMD_ID_STICKS, new Uint8Array(24));
    const [f] = new DumlParser().feed(pkt);
    expect(isStickFrame(f)).toBe(false);
  });
});
