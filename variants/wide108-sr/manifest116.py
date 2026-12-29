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


def with_share122(blob):
    """Append one ACTION_SEND text/plain activity, keeping existing string indices."""
    pack = struct.pack
    def u(p):
        return struct.unpack_from('<I', blob, p)[0]

    size, count, start = u(12), u(16), u(28)
    end = 8 + size
    if (u(0), u(4), u(8), u(20), u(24), start, u(32), u(end)) != (
            0x80003, len(blob), 0x1c0001, 0, 0, 28 + 4*count, 0, 0x80180):
        raise ValueError('unknown AXML pool')
    strings = []
    for i in range(count):
        pos = 8 + start + u(36 + 4*i)
        n = struct.unpack_from('<H', blob, pos)[0]
        strings.append(blob[pos+2:pos+2+2*n].decode('utf-16le'))
    idx = strings.index
    activity = 'com.navipilot.obf.Share122'
    if activity in strings or 'mimeType' in strings:
        raise ValueError('unexpected existing share declaration')
    offsets, extra = bytearray(), bytearray()
    for value in ['mimeType', 'data', 'text/plain', activity, 'SR 雙導航',
                  'android.intent.action.SEND', 'android.intent.category.DEFAULT']:
        if value in strings:
            continue
        offsets += pack('<I', size - start + len(extra))
        extra += pack('<H', len(value)) + value.encode('utf-16le') + bytes(2)
        strings.append(value)
    extra += bytes(-len(extra) % 4)
    pool = bytearray(blob[8:8+start] + offsets + blob[8+start:end] + extra)
    struct.pack_into('<II', pool, 4, len(pool), len(strings))
    struct.pack_into('<I', pool, 20, start + len(offsets))
    nodes = end + u(end+4)
    # mimeType is android.R.attr.mimeType. Pad non-resource slots with zero.
    ids = bytearray(blob[end:nodes]) + bytes(8 + 4*idx('mimeType') - (nodes - end)) + pack('<I', 0x01010026)
    struct.pack_into('<I', ids, 4, len(ids))
    none = 0xffffffff
    ns = idx('http://schemas.android.com/apk/res/android')

    def element(tag, attrs=(), children=b''):
        attrs_bin = b''
        for key, value in attrs:
            raw, kind, data = (none, 18, none) if value is True else (idx(value), 3, idx(value))
            attrs_bin += pack('<IIIHBBI', ns, idx(key), raw, 8, 0, kind, data)
        opening = pack('<HHIIIII6H', 0x102, 16, 36+len(attrs_bin), 1, none, none,
                       idx(tag), 20, 20, len(attrs), 0, 0, 0)
        return opening + attrs_bin + children + pack('<HHIIIII', 0x103, 16, 24, 1, none, none, idx(tag))

    receiver = element('activity', [('label','SR 雙導航'), ('name',activity), ('exported',True)],
        element('intent-filter', children=(
            element('action',[('name','android.intent.action.SEND')]) +
            element('category',[('name','android.intent.category.DEFAULT')]) +
            element('data',[('mimeType','text/plain')]))))
    at = nodes
    while at < len(blob):
        length = u(at+4)
        if length < 8 or at+length > len(blob):
            raise ValueError('invalid XML node')
        if u(at) == 0x100103 and u(at+20) == idx('application'):
            result = pool + ids + blob[nodes:at] + receiver + blob[at:]
            return pack('<II', u(0), 8+len(result)) + result
        at += length
    raise ValueError('missing application')
