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
    """Copy the base app's non-exported, system-bound JobService declaration."""
    job = 'com.navipilot.obf.UpdateJob116'
    template = 'com.google.android.datatransport.runtime.scheduling.jobscheduling.JobInfoSchedulerService'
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
                    if values.get('permission') != 'android.permission.BIND_JOB_SERVICE' or values.get('exported') != 0:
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


def with_maps_key(blob, key):
    """Opt-in native MapView. Add app metadata only to a configured build."""
    import re
    if not key:
        return blob
    if not re.fullmatch('[A-Za-z0-9_-]{35,64}', key):
        raise ValueError('Invalid Android Maps key format')
    name = 'com.google.android.geo.API_KEY'
    kind, header, size, count, styles, flags, start, style_start = struct.unpack_from('<HHIIIIII', blob, 8)
    if ((kind, header, styles, flags, start, style_start) != (1, 28, 0, 0, 28 + 4 * count, 0)
            or name.encode('utf-16le') in blob or struct.unpack_from('<HHI', blob) != (3, 8, len(blob))):
        raise ValueError('unexpected map metadata or manifest layout')

    def text(i):
        if i >= count:
            return ''
        pos = 8 + start + struct.unpack_from('<I', blob, 36 + 4*i)[0]
        length = struct.unpack_from('<H', blob, pos)[0]
        return blob[pos + 2:pos + 2 + length*2].decode('utf-16le')

    offset, depth, template = 8 + size, 0, None
    while offset < len(blob):
        typ, head, n = struct.unpack_from('<HHI', blob, offset)
        if n < 8 or offset + n > len(blob):
            raise ValueError('invalid manifest element')
        if typ == 0x102:
            if (depth == 2 and head == 16 and n == 76 and text(struct.unpack_from('<I', blob, offset+20)[0]) == 'meta-data'
                    and struct.unpack_from('<HHH', blob, offset+24) == (20, 20, 2)):
                attrs = {text(struct.unpack_from('<I', blob, offset+j+4)[0]): j for j in (36,56)}
                if (set(attrs) == {'name','value'} and
                        text(struct.unpack_from('<I', blob, offset+attrs['name']+16)[0]) == 'com.google.android.gms.version'):
                    if template or struct.unpack_from('<HHI', blob, offset+n) != (0x103, 16, 24):
                        raise ValueError('ambiguous map metadata template')
                    insert = offset+n+24
                    template = bytearray(blob[offset:insert])
                    for attr, idx in [('name',count), ('value',count+1)]:
                        struct.pack_into('<IHBBI',template,attrs[attr]+8,idx,8,0,3,idx)
            depth += 1
        elif typ == 0x103:
            depth -= 1
        offset += n
    if not template:
        raise ValueError('missing Play Services metadata')
    data = b''
    offsets = b''
    for string in (name,key):
        offsets += struct.pack('<I',size-start+len(data))
        data += struct.pack('<H',len(string)) + string.encode('utf-16le') + bytes(2)
    data += bytes(-len(data) % 4)
    new = bytearray(blob[:8+start] + offsets + blob[8+start:8+size] + data + blob[8+size:insert] + template + blob[insert:])
    struct.pack_into('<I',new,4,len(new))
    struct.pack_into('<II',new,12,size+8+len(data),count+2)
    struct.pack_into('<I',new,28,start+8)
    return bytes(new)
