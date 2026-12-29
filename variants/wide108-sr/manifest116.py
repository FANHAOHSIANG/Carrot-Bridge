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


def with_update_job(blob):
    return _add_service(blob, False)


def with_guidance(blob):
    return _add_service(blob, True)


def _add_service(blob, location):
    """Copy the base app's non-exported, system-bound JobService declaration."""
    job = 'com.navipilot.obf.UpdateJob116'
    template = 'com.google.android.datatransport.runtime.scheduling.jobscheduling.JobInfoSchedulerService'
    if location:
        job = 'com.navipilot.obf.Guidance120'
        template = 'com.navdashn.navigation.NavService'
    if struct.unpack_from('<HHI', blob) != (3, 8, len(blob)):
        raise ValueError('unknown AXML')
    kind, header, size, count, styles, flags, start, style_start = struct.unpack_from('<HHIIIIII', blob, 8)
    if (kind, header, styles, flags, start, style_start) != (1, 28, 0, 0, 28 + 4 * count, 0):
        raise ValueError('unexpected string pool')

    def string(i):
        if i >= count:
            raise ValueError('bad string index')
        off = 8 + start + struct.unpack_from('<I', blob, 8 + header + 4 * i)[0]
        length = struct.unpack_from('<H', blob, off)[0]
        return blob[off + 2:off + 2 + length * 2].decode('utf-16le')

    at, insert, present = 8 + size, None, False
    while at < len(blob):
        typ, head, length = struct.unpack_from('<HHI', blob, at)
        if length < 8 or at + length > len(blob):
            raise ValueError('invalid node')
        if typ == 0x102 and head == 16 and string(struct.unpack_from('<I', blob, at + 20)[0]) == 'service':
            attr, width, number = struct.unpack_from('<HHH', blob, at + 24)
            if width == 20 and number == 3 and 16 + attr + number * width == length:
                values = {}
                for i in range(number):
                    pos = 16 + attr + i * width
                    key = string(struct.unpack_from('<I', blob, at + pos + 4)[0])
                    value = struct.unpack_from('<I', blob, at + pos + 16)[0]
                    values[key] = string(value) if blob[at + pos + 15] == 3 else value
                    if key == 'name':
                        name_pos = pos
                if values.get('name') in (template, job):
                    expected = {'foregroundServiceType': 8} if location else {'permission': 'android.permission.BIND_JOB_SERVICE'}
                    if values != dict(expected, name=values['name'], exported=0):
                        raise ValueError('unsafe job template')
                    if values['name'] == job:
                        present = True
                    else:
                        end = at + length
                        if struct.unpack_from('<HHI', blob, end) != (0x103, 16, 24) or insert is not None:
                            raise ValueError('unexpected job template')
                        insert = end + 24
                        node = bytearray(blob[at:insert])
                        struct.pack_into('<I', node, name_pos + 16, count)
                        struct.pack_into('<I', node, name_pos + 8, count)
        at += length
    if present:
        return blob
    if insert is None:
        raise ValueError('missing system-bound job template')
    entry = struct.pack('<H', len(job)) + job.encode('utf-16le') + bytes(2)
    entry += bytes(-len(entry) % 4)
    new = bytearray(blob[:8 + start] + struct.pack('<I', size - start) + blob[8 + start:8 + size] +
                    entry + blob[8 + size:insert] + node + blob[insert:])
    struct.pack_into('<I', new, 4, len(new))
    struct.pack_into('<II', new, 12, size + 4 + len(entry), count + 1)
    struct.pack_into('<I', new, 28, start + 4)
    return bytes(new)
