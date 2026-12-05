"""Reconstruct exact already-signed wide100 APK using public signature bytes only."""
from pathlib import Path
import argparse, base64, hashlib, io, struct, zipfile, zlib
BASE_SHA = '3eff041b5be94a18087f91fd63e08773ddb28268abdaefdf92fc5fdbe6b461c5'
SIGNED_SHA = '71a2eb9dc2098294ec751542c8d37a0475bc9510806527ae522102662a44653e'

def rebuild(data, block):
    if hashlib.sha256(data).hexdigest()!=BASE_SHA:
        raise ValueError("Pinned unsigned APK hash mismatch")
    assert len(block)==4096 and block[-16:]==b'APK Sig Block 42'
    out=bytearray(); offsets={}
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        entries=z.infolist(); assert entries==sorted(entries,key=lambda x:x.header_offset)
        for i,x in enumerate(entries):
            start=x.header_offset
            end=entries[i+1].header_offset if i+1<len(entries) else z.start_dir
            assert data[start:start+4]==b'PK\x03\x04'
            n,e=struct.unpack_from('<HH',data,start+26)
            h=bytearray(data[start:start+30+n]); extra=data[start+30+n:start+30+n+e]
            assert not any(extra), 'unexpected unsigned local extra'
            offsets[start]=len(out)
            if x.compress_type==0:
                align=16384 if x.filename.startswith('lib/') and x.filename.endswith('.so') else 4
                pad=(-(len(out)+len(h)+6))%align
                extra=struct.pack('<HHH',0xd935,2+pad,align)+bytes(pad)
            else: assert not extra
            struct.pack_into('<H',h,28,len(extra)); out+=h+extra+data[start+30+n+e:end]
        out+=bytes((-len(out))%4096);out+=block
        central=len(out); p=z.start_dir
        for x in entries:
            assert data[p:p+4]==b'PK\x01\x02'
            n,e,c=struct.unpack_from('<HHH',data,p+28); end=p+46+n+e+c
            h=bytearray(data[p:end]);offset=struct.unpack_from('<I',h,42)[0];assert offset==x.header_offset
            struct.pack_into('<I',h,42,offsets[offset]);out+=h;p=end
        assert data[p:p+4]==b'PK\x05\x06' and p+22==len(data)
        tail=bytearray(data[p:]);struct.pack_into('<I',tail,16,central);out+=tail
    if hashlib.sha256(out).hexdigest()!=SIGNED_SHA:
        raise ValueError("Exact signed APK hash mismatch")
    return out

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('unsigned',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
    block=zlib.decompress(base64.b64decode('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',validate=True))
    result=rebuild(a.unsigned.read_bytes(),block)
    with a.output.open('xb') as f:f.write(result)
    print('Verified exact signed APK SHA-256', SIGNED_SHA)
