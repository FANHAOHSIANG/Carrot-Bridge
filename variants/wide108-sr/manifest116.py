"""Add one permission to the pinned SR103 UTF-16 Android binary manifest."""
import struct

INSTALL = 'android.permission.REQUEST_INSTALL_PACKAGES'


def with_install_permission(blob):
    if struct.unpack_from('<HHI', blob) != (3, 8, len(blob)):
        raise ValueError('unknown AXML')
    kind, header, size, count, styles, flags, start, style_start = struct.unpack_from('<HHIIIIII', blob, 8)
    if (kind, header, styles, flags, start, style_start) != (1, 28, 0, 0, 28 + 4 * count, 0):
        raise ValueError('unexpected string pool')

    def string(index):
        offset = 8 + start + struct.unpack_from('<I', blob, 8 + header + 4 * index)[0]
        length = struct.unpack_from('<H', blob, offset)[0]
        return blob[offset + 2:offset + 2 + 2 * length].decode('utf-16le')

    at = 8 + size
    insert = None
    while at < len(blob):
        typ, head, length = struct.unpack_from('<HHI', blob, at)
        if length < 8 or at + length > len(blob):
            raise ValueError('truncated XML')
        if typ == 0x102 and head == 16 and string(struct.unpack_from('<I', blob, at + 20)[0]) == 'uses-permission':
            attr, width, number = struct.unpack_from('<HHH', blob, at + 24)
            pos = 16 + attr
            if width == 20 and number == 1 and blob[at + pos + 15] == 3:
                value = string(struct.unpack_from('<I', blob, at + pos + 16)[0])
                if value == INSTALL:
                    return blob
                if value == 'android.permission.INTERNET':
                    end = at + length
                    if struct.unpack_from('<HHI', blob, end) != (0x103, 16, 24):
                        raise ValueError('unexpected permission layout')
                    element = bytearray(blob[at:end + 24])
                    struct.pack_into('<I', element, pos + 16, count)
                    if struct.unpack_from('<I', element, pos + 8)[0] != 0xffffffff:
                        struct.pack_into('<I', element, pos + 8, count)
                    insert = end + 24
        at += length
    if insert is None:
        raise ValueError('permission template missing')
    entry = struct.pack('<H', len(INSTALL)) + INSTALL.encode('utf-16le') + bytes(2)
    entry += bytes(-len(entry) % 4)
    new = bytearray(blob[:8 + start] + struct.pack('<I', size - start) + blob[8 + start:8 + size] +
                    entry + blob[8 + size:insert] + element + blob[insert:])
    struct.pack_into('<I', new, 4, len(new))
    struct.pack_into('<II', new, 12, size + 4 + len(entry), count + 1)
    struct.pack_into('<I', new, 28, start + 4)
    return bytes(new)
