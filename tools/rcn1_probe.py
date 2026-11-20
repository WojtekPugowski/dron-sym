#!/usr/bin/env python3
"""
rcn1_probe.py - read DJI RC-N1 (RC231) sticks over the DUML v1 serial protocol.

Dependencies: pyserial only.  Works on macOS / Linux (no vgamepad, no Windows code).

Protocol facts (query packets, payload offsets, value range) were learned from
IvanYaky/DJI_RC-N1_SIMULATOR_FLY_DCL main.py; CRC parameters (polynomials,
seeds) and the DUML v1 header layout were cross-checked against
o-gs/dji-firmware-tools. The CRC implementation here is our own.

DUML v1 frame layout:
    off  size  field
    0    1     0x55 start byte
    1    2     LE16: bits 0..9 = whole frame length, bits 10..15 = protocol version (1)
    3    1     CRC8 of bytes 0..2 (seed 0x77)
    4    1     sender   (type | index<<5)
    5    1     receiver (type | index<<5)
    6    2     LE16 sequence number
    8    1     cmd_type (bit7 = response, bits5-6 = ack type, bits0-3 = encryption)
    9    1     cmd_set
    10   1     cmd_id
    11   n     payload
    n+11 2     LE16 CRC16 of bytes 0..n+10 (seed 0x3692)

Usage:
    python3 rcn1_probe.py                       # default port, stick readout ~20 Hz
    python3 rcn1_probe.py /dev/cu.usbmodemXXXX   # other port
    python3 rcn1_probe.py --raw                 # dump every frame
    python3 rcn1_probe.py --selftest            # check CRC/encoder without hardware
"""

import argparse
import struct
import sys
import time

DEFAULT_PORT = "/dev/cu.usbmodem3QDCJ2R004NWD13"

# --------------------------------------------------------------------------
# CRC - reflected (LSB-first) table-driven CRC, tables generated at import
# from the polynomials (no copied tables):
#   CRC-16: polynomial 0x1021, reflected form 0x8408, no final XOR
#   CRC-8:  polynomial 0x31,   reflected form 0x8C,   no final XOR
# DUML v1 seeds (initial register values): header CRC8 0x77, frame CRC16 0x3692.
# --------------------------------------------------------------------------

CRC16_POLY_REFLECTED = 0x8408
CRC8_POLY_REFLECTED = 0x8C
CRC8_HDR_SEED = 0x77
CRC16_SEED = 0x3692


def make_reflected_table(poly):
    """Entry i = CRC of the single byte i with a zero start register."""
    table = []
    for i in range(256):
        reg = i
        for _ in range(8):
            reg = (reg >> 1) ^ poly if reg & 1 else reg >> 1
        table.append(reg)
    return table


CRC16_TABLE = make_reflected_table(CRC16_POLY_REFLECTED)
CRC8_TABLE = make_reflected_table(CRC8_POLY_REFLECTED)


def crc8_hdr(data, seed=CRC8_HDR_SEED):
    reg = seed
    for b in data:
        reg = CRC8_TABLE[(reg ^ b) & 0xFF]
    return reg


def crc16(data, seed=CRC16_SEED):
    reg = seed
    for b in data:
        reg = CRC16_TABLE[(reg ^ b) & 0xFF] ^ (reg >> 8)
    return reg


# --------------------------------------------------------------------------
# Encoder
# --------------------------------------------------------------------------

DUML_HDR_LEN = 11
DUML_MIN_LEN = 13  # header + CRC16, empty payload


def build_duml(src, dst, seq, cmd_type, cmd_set, cmd_id, payload=b""):
    """Same field layout as send_duml() in main.py:94-122."""
    length = DUML_MIN_LEN + len(payload)
    if length > 0x3FF:
        raise ValueError("packet too large")
    pkt = bytearray([0x55, length & 0xFF, (length >> 8) | 0x04])  # version 1 in bits 10..15
    pkt.append(crc8_hdr(pkt[:3]))
    pkt += bytes([src, dst])
    pkt += struct.pack("<H", seq & 0xFFFF)
    pkt += bytes([cmd_type, cmd_set, cmd_id])
    pkt += payload
    pkt += struct.pack("<H", crc16(pkt))
    return bytes(pkt)


# --------------------------------------------------------------------------
# Stream parser
# --------------------------------------------------------------------------

class Frame:
    __slots__ = ("raw", "src", "dst", "seq", "cmd_type", "cmd_set", "cmd_id", "payload", "version")

    def __init__(self, raw):
        self.raw = bytes(raw)
        self.version = raw[2] >> 2
        self.src = raw[4]
        self.dst = raw[5]
        self.seq = raw[6] | (raw[7] << 8)
        self.cmd_type = raw[8]
        self.cmd_set = raw[9]
        self.cmd_id = raw[10]
        self.payload = self.raw[DUML_HDR_LEN:-2]

    @property
    def is_response(self):
        return bool(self.cmd_type & 0x80)


class DumlParser:
    """Incremental DUML v1 parser with resync on bad CRC8 / CRC16."""

    def __init__(self):
        self.buf = bytearray()
        self.stats = {"frames": 0, "bad_hdr_crc": 0, "bad_crc16": 0, "bad_version": 0,
                      "bad_length": 0, "junk_bytes": 0}

    def feed(self, data):
        self.buf += data
        out = []
        buf = self.buf
        while True:
            start = buf.find(0x55)
            if start < 0:
                self.stats["junk_bytes"] += len(buf)
                buf.clear()
                break
            if start:
                self.stats["junk_bytes"] += start
                del buf[:start]
            if len(buf) < 4:
                break
            if crc8_hdr(buf[:3]) != buf[3]:
                self.stats["bad_hdr_crc"] += 1
                del buf[:1]
                continue
            ver_len = buf[1] | (buf[2] << 8)
            length = ver_len & 0x03FF          # 10 bits: byte1 + 2 LSBs of byte2
            version = ver_len >> 10
            if version != 1:
                self.stats["bad_version"] += 1
                del buf[:1]
                continue
            if length < DUML_MIN_LEN:
                self.stats["bad_length"] += 1
                del buf[:1]
                continue
            if len(buf) < length:
                break
            raw = buf[:length]
            if crc16(raw[:-2]) != (raw[-2] | (raw[-1] << 8)):
                self.stats["bad_crc16"] += 1
                del buf[:1]
                continue
            out.append(Frame(raw))
            self.stats["frames"] += 1
            del buf[:length]
        return out


# --------------------------------------------------------------------------
# RC-N1 specifics (from main.py)
# --------------------------------------------------------------------------

SRC_PC = 0x0A          # main.py:193,199 source
DST_RC = 0x06          # main.py:193,199 target
CMD_TYPE_REQ = 0x40    # main.py:193,199 cmd_type
SEQ_START = 0x34EB     # main.py:96 (original never increments it - see main.py:96/125)

CMD_SET_RC = 0x06
CMD_ID_SIM_ENABLE = 0x24   # main.py:193, payload 01
CMD_ID_STICKS = 0x01       # main.py:199, empty payload
CMD_ID_STATUS = 0x1E       # ~1 Hz status push, filtered out

STICK_FRAME_LEN = 38       # main.py:228

# Payload offsets = main.py frame offsets - 11 (header length).
# Effective mapping follows the st[] keys -> gamepad calls (main.py:176-177),
# not the (unused, swapped) name strings passed to parseInput().
STICK_FIELDS = (
    ("RX", 2),    # main.py:230 data[13:15] -> st["rh"] -> right_joystick X
    ("RY", 5),    # main.py:231 data[16:18] -> st["rv"] -> right_joystick Y
    ("LY", 8),    # main.py:233 data[19:21] -> st["lv"] -> left_joystick Y
    ("LX", 11),   # main.py:234 data[22:24] -> st["lh"] -> left_joystick X
    ("CAM", 14),  # main.py:236 data[25:27] -> camera
)
DISPLAY_ORDER = ("RX", "RY", "LX", "LY", "CAM")

# main.py:160: min 364, center 1024, max 1684
RAW_MIN, RAW_CENTER, RAW_MAX = 364, 1024, 1684
RAW_HALF_SPAN = RAW_CENTER - RAW_MIN  # 660


def normalize(raw):
    v = (raw - RAW_CENTER) / RAW_HALF_SPAN
    return max(-1.0, min(1.0, v))


def decode_sticks(payload):
    vals = {}
    for name, off in STICK_FIELDS:
        vals[name] = struct.unpack_from("<H", payload, off)[0]
    return vals


def is_stick_frame(f):
    return (f.cmd_set == CMD_SET_RC and f.cmd_id == CMD_ID_STICKS
            and len(f.raw) == STICK_FRAME_LEN)


# --------------------------------------------------------------------------
# Output
# --------------------------------------------------------------------------

def fmt_raw(f, t0):
    return ("{:9.3f}  {:02x}->{:02x} seq={:04x} type={:02x}{} ver={} "
            "cmd={:02x}/{:02x} len={:3d}  {}").format(
        time.monotonic() - t0, f.src, f.dst, f.seq, f.cmd_type,
        "R" if f.is_response else "Q", f.version, f.cmd_set, f.cmd_id,
        len(f.payload), f.payload.hex(" "))


def fmt_sticks(vals):
    parts = []
    for name in DISPLAY_ORDER:
        raw = vals[name]
        parts.append("{}={:4d} {:+.3f}".format(name, raw, normalize(raw)))
    return "  ".join(parts)


# --------------------------------------------------------------------------
# Self test
# --------------------------------------------------------------------------

def selftest():
    ok = True
    # Reference vector: main.py:200 (hard-coded stick query, seq 0x34eb)
    ref = bytes.fromhex("55 0d 04 33 0a 06 eb 34 40 06 01 74 24")
    got = build_duml(SRC_PC, DST_RC, SEQ_START, CMD_TYPE_REQ, CMD_SET_RC, CMD_ID_STICKS)
    print("query  ref:", ref.hex(" "))
    print("query  got:", got.hex(" "), "OK" if got == ref else "MISMATCH")
    ok &= got == ref

    # Parser round trip: garbage + split frames + corrupted frame + synthetic stick frame
    payload = bytearray(25)
    for (name, off), raw in zip(STICK_FIELDS, (1684, 364, 1024, 1354, 694)):
        struct.pack_into("<H", payload, off, raw)
    stick = build_duml(DST_RC, SRC_PC, 0x1234, 0xC0, CMD_SET_RC, CMD_ID_STICKS, bytes(payload))
    status = build_duml(DST_RC, SRC_PC, 0x0001, 0x00, CMD_SET_RC, CMD_ID_STATUS, b"\x01\x02")
    bad = bytearray(stick)
    bad[20] ^= 0xFF
    stream = b"\x00\x55\x13" + status + bytes(bad) + stick
    p = DumlParser()
    frames = []
    for i in range(0, len(stream), 5):
        frames += p.feed(stream[i:i + 5])
    kinds = [(f.cmd_set, f.cmd_id) for f in frames]
    print("parser frames:", kinds, p.stats)
    ok &= kinds == [(6, 0x1E), (6, 0x01)] and p.stats["bad_crc16"] == 1
    sticks = [f for f in frames if is_stick_frame(f)]
    ok &= len(sticks) == 1
    if sticks:
        vals = decode_sticks(sticks[0].payload)
        print("sticks:", fmt_sticks(vals))
        ok &= vals == {"RX": 1684, "RY": 364, "LY": 1024, "LX": 1354, "CAM": 694}
    print("SELFTEST", "PASSED" if ok else "FAILED")
    return 0 if ok else 1


# --------------------------------------------------------------------------
# Main loop
# --------------------------------------------------------------------------

def main():
    ap = argparse.ArgumentParser(description="DJI RC-N1 DUML stick probe (pyserial only)")
    ap.add_argument("port", nargs="?", default=DEFAULT_PORT,
                    help="serial port (default: %(default)s)")
    ap.add_argument("--raw", action="store_true",
                    help="dump every valid frame (cmd_set, cmd_id, payload hex)")
    ap.add_argument("--query-hz", type=float, default=50.0,
                    help="stick query rate (default: %(default)s)")
    ap.add_argument("--print-hz", type=float, default=20.0,
                    help="stick print rate (default: %(default)s)")
    ap.add_argument("--no-sim-enable", action="store_true",
                    help="do not send 06/24 'simulator mode' (main.py:193) at start")
    ap.add_argument("--selftest", action="store_true", help="offline CRC/parser test")
    args = ap.parse_args()

    if args.selftest:
        return selftest()

    import serial  # imported here so --selftest works without pyserial

    try:
        s = serial.Serial(args.port, baudrate=115200, timeout=0.005)
    except serial.SerialException as e:
        print("Could not open {}: {}".format(args.port, e), file=sys.stderr)
        return 1
    print("Opened", s.name, file=sys.stderr)

    seq = SEQ_START

    def send(cmd_id, payload=b""):
        nonlocal seq
        s.write(build_duml(SRC_PC, DST_RC, seq, CMD_TYPE_REQ, CMD_SET_RC, cmd_id, payload))
        seq = (seq + 1) & 0xFFFF

    parser = DumlParser()
    t0 = time.monotonic()
    query_period = 1.0 / args.query_hz
    print_period = 1.0 / args.print_hz
    next_query = t0
    next_print = t0
    last_sticks = None
    n_stick = n_status = n_other = 0

    try:
        if not args.no_sim_enable:
            send(CMD_ID_SIM_ENABLE, b"\x01")
        while True:
            now = time.monotonic()
            if now >= next_query:
                send(CMD_ID_STICKS)
                next_query += query_period
                if next_query < now:
                    next_query = now + query_period

            data = s.read(s.in_waiting or 1)
            if not data:
                continue
            for f in parser.feed(data):
                if args.raw:
                    print(fmt_raw(f, t0), flush=True)
                if f.cmd_set == CMD_SET_RC and f.cmd_id == CMD_ID_STATUS:
                    n_status += 1
                    continue
                if is_stick_frame(f):
                    n_stick += 1
                    last_sticks = decode_sticks(f.payload)
                else:
                    n_other += 1

            now = time.monotonic()
            if not args.raw and last_sticks is not None and now >= next_print:
                print(fmt_sticks(last_sticks), flush=True)
                next_print += print_period
                if next_print < now:
                    next_print = now + print_period
    except KeyboardInterrupt:
        pass
    except serial.SerialException as e:
        print("\nSerial error:", e, file=sys.stderr)
    finally:
        s.close()
        dt = time.monotonic() - t0
        print("\n{:.1f}s  stick={} status(06/1e)={} other={}  parser={}".format(
            dt, n_stick, n_status, n_other, parser.stats), file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
