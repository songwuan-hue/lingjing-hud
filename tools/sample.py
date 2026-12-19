"""Small deterministic RGBA fixture for visible dice. No camera, files or dependencies."""
from math import hypot
from struct import pack
from zlib import compress, crc32


def chunk(tag, data):
    return pack(">I", len(data)) + tag + data + pack(">I", crc32(tag + data))


def sample():
    w, h = 720, 340
    rows = []
    for y in range(h):
        level = 1 - ((y - 155) / 300) ** 2
        rows.append(bytearray([0]) + bytearray([14, int(67 * level), int(55 * level), 255]) * w)
    for x0, y0, face in [(139, 174, 4), (359, 156, 6), (579, 181, 3)]:
        points = [(a, b) for a in (-42, 42) for b in (-42, 42)]
        if face == 6:
            points += [(-42, 0), (42, 0)]
        if face == 3:
            points = [(-42, -42), (0, 0), (42, 42)]
        for y in range(-77, 78):
            row = rows[y0 + y]
            for x in range(-77, 78):
                d = hypot(max(0, abs(x) - 57), max(0, abs(y) - 57))
                if d > 20:
                    continue
                shade = round((y + 77) / 10 + max(0, d - 16) * 6)
                pixel = (252 - shade, 249 - shade, 238 - shade, 255)
                if any((x - a) ** 2 + (y - b) ** 2 <= 13 ** 2 for a, b in points):
                    pixel = (18, 24, 27, 255)
                i = 1 + 4 * (x0 + x)
                row[i:i + 4] = bytes(pixel)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", pack(">2I5B", w, h, 8, 6, 0, 0, 0)) +
            chunk(b"IDAT", compress(b"".join(rows), 9)) + chunk(b"IEND", b""))

