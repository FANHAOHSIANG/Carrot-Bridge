"""Side-by-side wide100 SR test. Key is ephemeral and never exported."""
import re, os, hashlib, subprocess, struct, secrets
from zipfile import ZipFile, ZIP_DEFLATED
from pathlib import Path
from tempfile import TemporaryDirectory
sdk=Path(os.environ['ANDROID_HOME'])
bt=sdk/'build-tools/35.0.0'
lib=sdk/'platforms/android-35/android.jar'
base=Path('/tmp/base.apk')
out=Path('out')
out.mkdir(exist_ok=True)
apk=out/'Carrot-Bridge-wide101-SR-TW.apk'
assert hashlib.sha256(base.read_bytes()).hexdigest()=='71a2eb9dc2098294ec751542c8d37a0475bc9510806527ae522102662a44653e'
def run(*cmd):subprocess.run(cmd,check=True)
def output(*cmd):return subprocess.check_output(cmd,text=True)
primary=Path('/tmp/orig')
pkg='com.jixiexiaoge.drivingassist.wide'
alt=pkg[:-4]+'srtw'
for p in (primary/'com').rglob('*.smali'):
    s=p.read_text()
    if pkg in s:p.write_text(s.replace(pkg,alt))
def hook(file,signature,body):
    p=primary/(file+'.smali')
    s=p.read_text()
    matches=list(re.finditer(r'(?ms)^\.method [^\n]* '+re.escape(signature)+r'\n.*?^\.end method',s))
    assert len(matches)==1
    m=matches[0]
    h,n=re.subn(r'(?m)^    return-void[ \t]*$',body+'\n    return-void',m.group())
    assert n>0
    p.write_text(s[:m.start()]+h+s[m.end():])
hook('com/jixiexiaoge/drivingassist/MainActivity','onCreate(Landroid/os/Bundle;)V',
     '    invoke-static/range {p0 .. p0}, Lcom/navipilot/obf/SrTw;->attach(Landroid/app/Activity;)V')
# Capture is called only by the existing accepted-source hook.
source=(primary/'com/navipilot/obf/WideAmapSource.smali').read_text()
assert source.count('WideAutoObservation;->capture(Landroid/content/Intent;)V')==1
p=primary/'com/navipilot/obf/WideAutoObservation.smali'
s=p.read_text()
s,hits=re.subn(r'(?m)^\.method public static declared-synchronized capture\(Landroid/content/Intent;\)V\n    \.locals [0-9]+$',
                r'\g<0>\n    invoke-static/range {p0 .. p0}, Lcom/navipilot/obf/SrTw;->accepted(Landroid/content/Intent;)V',s)
assert hits==1
p.write_text(s)
html=Path('view.html').read_text().replace('/*SR_CODE*/','\n'.join(Path(n+'.js').read_text() for n in ('schema','engine','view')))
assert len(html)<500000
with TemporaryDirectory() as tmp:
    w=Path(tmp);classes=w/'classes';dex=w/'dex';dex.mkdir()
    run('javac','--release','8','-cp',lib,'-d',classes,'SrTw.java')
    run(bt/'d8','--min-api','31','--lib',lib,'--output',dex,*classes.rglob('*.class'))
    run('java','-cp','/tmp/apktool.jar','../wide69/Dalvik.java','assemble',primary,w/'bridge.dex')
    with ZipFile(base) as z,ZipFile(w/'new.apk','w') as new:
        m=z.read('AndroidManifest.xml')
        def replace(x,y):
            global m
            assert len(x)==len(y) and x in m
            m=m.replace(x,y)
        replace(pkg.encode('utf-16le'),alt.encode('utf-16le'))
        replace('wide100'.encode('utf-16le'),'sr101tw'.encode('utf-16le'))
        replace(struct.pack('<I',26110813),struct.pack('<I',26122701))
        changes={'AndroidManifest.xml':m,'classes.dex':(w/'bridge.dex').read_bytes()}
        for entry in z.infolist():
            name=entry.filename
            if re.fullmatch(r'META-INF/(?:MANIFEST\.MF|[^/]+\.(?:SF|RSA|DSA|EC))',name,re.I):continue
            new.writestr(entry,changes[name] if name in changes else z.read(entry))
        index=len([k for k in z.namelist() if re.fullmatch('classes[0-9]*.dex',k)])+1
        add=f'classes{index}.dex'
        assert add not in z.namelist()
        new.writestr(add,(dex/'classes.dex').read_bytes())
        new.writestr('assets/sr101.html',html.encode(),compress_type=ZIP_DEFLATED)
    run(bt/'zipalign','-P','16','-f','4',w/'new.apk',w/'aligned.apk')
    os.environ['BENCH_PASS']=secrets.token_hex(24)
    run('keytool','-genkeypair','-keystore',w/'bench.p12','-storepass:env','BENCH_PASS','-alias','srtest','-dname','CN=Carrot Bridge SR TW bench','-keyalg','RSA','-keysize','3072','-validity','3650')
    run(bt/'apksigner','sign','--ks',w/'bench.p12','--ks-pass','env:BENCH_PASS','--out',apk,w/'aligned.apk')
    run(bt/'apksigner','verify','--min-sdk-version','31','--verbose','--print-certs',apk)
    run(bt/'zipalign','-P','16','-c','4',apk)
    info=output(bt/'aapt','dump','badging',apk)
    print(info.splitlines()[0]); assert "name='"+alt+"'" in info and "versionName='sr101tw'" in info
    manifest=output(bt/'aapt','dump','xmltree',apk,'AndroidManifest.xml')
    assert pkg not in manifest and alt+'.fileprovider' in manifest
    with ZipFile(apk) as z,ZipFile(base) as original:
        assert z.testzip() is None
        assert b'Lcom/navipilot/obf/SrTw;' in z.read(add) and b'Lcom/navipilot/obf/SrTw;' in z.read('classes.dex')
        assert sum(n.startswith('assets/tw_hcop/') for n in z.namelist())==5927
        for n in original.namelist():
            if n not in changes and not n.startswith('META-INF/'): assert z.read(n)==original.read(n)
    digest=hashlib.sha256(apk.read_bytes()).hexdigest()
    print('APK SHA256',digest)
    (out/'SHA256SUMS.txt').write_text(digest+'  '+apk.name+'\n')
