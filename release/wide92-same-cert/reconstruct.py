"""Reconstruct exact already-signed wide92 APK using public signature bytes only."""
from pathlib import Path
import argparse, base64, hashlib, io, struct, zipfile, zlib
BASE_SHA = '3f8e00eb2361969a87bd8ea8e0a98d384d427d9551c1afd6144e64a5c1ce1647'
SIGNED_SHA = '82f3c9e17a5a547a2726600024195465f93a3fe2f1de232330c27280e395dc34'

def candidate(data, block, page, scope, preserve, block_align):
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
                align=page if x.filename.endswith('.so') and (scope=='all' or x.filename.startswith('lib/')) else 4
                if not (preserve and (len(out)-start)%align==0):
                    pad=(-(len(out)+len(h)+6))%align
                    extra=struct.pack('<HHH',0xd935,2+pad,align)+bytes(pad)
            else: assert not extra
            struct.pack_into('<H',h,28,len(extra)); out+=h+extra+data[start+30+n+e:end]
        out+=bytes((-len(out))%block_align);out+=block
        central=len(out); p=z.start_dir
        for x in entries:
            assert data[p:p+4]==b'PK\x01\x02'
            n,e,c=struct.unpack_from('<HHH',data,p+28); end=p+46+n+e+c
            h=bytearray(data[p:end]);offset=struct.unpack_from('<I',h,42)[0];assert offset==x.header_offset
            struct.pack_into('<I',h,42,offsets[offset]);out+=h;p=end
        assert data[p:p+4]==b'PK\x05\x06' and p+22==len(data)
        tail=bytearray(data[p:]);struct.pack_into('<I',tail,16,central);out+=tail
    return out

def rebuild(data, block):
    # Try known Android signer alignment policies; never accept a different digest.
    # AOSP classifies all stored .so entries, not only lib/ paths.
    for page in (16384,4096):
        for scope in ('all','lib'):
            for preserve in (False,True):
                for block_align in (4096,16384,1):
                    out=candidate(data,block,page,scope,preserve,block_align)
                    digest=hashlib.sha256(out).hexdigest()
                    print('alignment',page,scope,preserve,block_align,digest,flush=True)
                    if digest==SIGNED_SHA:
                        return out
    raise ValueError('No exact signed APK match; recover the complete original signed APK. No alternate digest accepted.')

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('unsigned',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
    block=zlib.decompress(base64.b64decode(Path(__file__).with_name('public-block.zlib.b64').read_text().strip(),validate=True))
    result=rebuild(a.unsigned.read_bytes(),block)
    with a.output.open('xb') as f:f.write(result)
    print('Verified exact signed APK SHA-256', SIGNED_SHA)
