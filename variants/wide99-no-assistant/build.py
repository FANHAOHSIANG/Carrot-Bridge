"""Restore the exact verified wide92 application, bump only manifest version for upgrades."""
import hashlib,struct,subprocess,sys,zipfile
from pathlib import Path
base,out,bt=map(Path,sys.argv[1:])
expected='3f8e00eb2361969a87bd8ea8e0a98d384d427d9551c1afd6144e64a5c1ce1647'
assert hashlib.sha256(base.read_bytes()).hexdigest()==expected,'wrong wide92 base'
assert not out.exists()
tmp=out.with_suffix('.unaligned.apk')
with zipfile.ZipFile(base) as z:
    names=set(z.namelist())
    m=z.read('AndroidManifest.xml')
    for old,new in [('wide.92'.encode('utf-16le'),'wide.99'.encode('utf-16le')),(struct.pack('<I',26110804),struct.pack('<I',26110811))]:
        assert m.count(old)==1
        m=m.replace(old,new)
    with zipfile.ZipFile(tmp,'w') as w:
        for info in z.infolist():
            w.writestr(info,m if info.filename=='AndroidManifest.xml' else z.read(info))
subprocess.run([str(bt/'zipalign'),'-P','16','-f','4',str(tmp),str(out)],check=True)
subprocess.run([str(bt/'zipalign'),'-P','16','-c','4',str(out)],check=True)
with zipfile.ZipFile(base) as a,zipfile.ZipFile(out) as b:
    assert set(b.namelist())==names
    assert b.testzip() is None
    assert {n for n in names if a.read(n)!=b.read(n)}=={'AndroidManifest.xml'}
    assert not any('carrot-vosk' in n or 'carrot-poi95' in n or 'libvosk.so' in n for n in names)
tmp.unlink()
print('PASS: wide92 code, assets, permissions and layout unchanged; only manifest version differs.')
