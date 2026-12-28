"""Side-by-side wide103 SR test. Key is ephemeral and never exported."""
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
apk=out/'Carrot-Bridge-wide114-SR-TW.apk'
assert hashlib.sha256(base.read_bytes()).hexdigest()=='075e2b9794664711403fc2efc0e76e33bc0b5fb62d6f2843c5a5bfa37381bff1'
def run(*cmd):subprocess.run(cmd,check=True)
def output(*cmd):return subprocess.check_output(cmd,text=True)
primary=Path('/tmp/primary')
pkg='com.jixiexiaoge.drivingassist.sr30'
alt=pkg[:-4]+'sr95'
for p in (primary/'com').rglob('*.smali'):
    s=p.read_text()
    if pkg in s:p.write_text(s.replace(pkg,alt))
p=Path('/tmp/dex/com/navipilot/obf/SrTw.smali')
s=p.read_text()
edge='invoke-virtual {v2, p0}, Landroid/widget/TextView;->setOnLongClickListener(Landroid/view/View$OnLongClickListener;)V'
assert s.count(edge)==1
s=s.replace(edge,edge+'\n    invoke-static {v2}, Lcom/navipilot/obf/Edge107;->bind(Landroid/widget/TextView;)V')
call='Landroid/webkit/WebView;->addJavascriptInterface(Ljava/lang/Object;Ljava/lang/String;)V'
assert s.count(call)==1
s=s.replace(call,call+'\n    invoke-direct/range {p0 .. p0}, Lcom/navipilot/obf/SrTw;->addNav()V')
p.write_text(s+"""
.method private addNav()V
    .locals 2
    iget-object v0, p0, Lcom/navipilot/obf/SrTw;->host:Landroid/app/Activity;
    iget-object v1, p0, Lcom/navipilot/obf/SrTw;->web:Landroid/webkit/WebView;
    invoke-static {v0, v1}, Lcom/navipilot/obf/SrNav;->bind(Landroid/app/Activity;Landroid/webkit/WebView;)V
    return-void
.end method
""")
html=Path('/tmp/new.html').read_text()
assert 'srMotion' in html and len(html)<260000
with TemporaryDirectory() as tmp:
    w=Path(tmp);classes=w/'classes';dex=w/'dex';dex.mkdir()
    run('javac','--release','8','-cp',str(lib)+':/tmp/classes.jar','-d',classes,'SrNav.java','SrVision.java','SrNet.java','Position107.java','Edge107.java','Pair111.java','Journal111.java','Trips114.java','Nearby111.java')
    run(bt/'d8','--min-api','31','--lib',lib,'--output',dex,'/tmp/classes.jar',*classes.rglob('*.class'))
    run('java','-cp','/tmp/apktool.jar','../wide69/Dalvik.java','assemble',primary,w/'bridge.dex')
    run('java','-cp','/tmp/apktool.jar','../wide69/Dalvik.java','assemble','/tmp/dex',w/'sr.dex')
    with ZipFile(base) as z,ZipFile(w/'new.apk','w') as new:
        m=z.read('AndroidManifest.xml')
        def replace(x,y):
            global m
            assert len(x)==len(y) and x in m
            m=m.replace(x,y)
        replace(pkg.encode('utf-16le'),alt.encode('utf-16le'))
        # Avoid a signature permission collision with earlier SR test packages.
        perm='com.copilottw.srtw103x0.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'
        replace(perm.encode('utf-16le'),perm.replace('srtw103x0','srtw114x0').encode('utf-16le'))
        replace('sr103.0'.encode('utf-16le'),'sr114.0'.encode('utf-16le'))
        replace(struct.pack('<I',26122705),struct.pack('<I',26122814))
        def rename(data):
            for enc in ['utf-16le','utf-8']:
                data=data.replace('CarrotSR103.0'.encode(enc),'CarrotSR114.0'.encode(enc)).replace(pkg.encode(enc),alt.encode(enc))
            return data
        changes={'AndroidManifest.xml':rename(m),'resources.arsc':rename(z.read('resources.arsc')),'assets/sr103.html':html.encode(),'classes9.dex':(w/'sr.dex').read_bytes(),'classes.dex':(w/'bridge.dex').read_bytes()}
        with ZipFile('/tmp/counts.zip') as extra:
            assert len(extra.namelist())>100
            for name in extra.namelist():
                assert name.startswith('assets/tw_hcop/') and name.endswith('.json.gz') and name in z.namelist()
                changes[name]=extra.read(name)
            print('Enhanced tiles:',len(extra.namelist()))
        for entry in z.infolist():
            name=entry.filename
            if re.fullmatch(r'META-INF/(?:MANIFEST\.MF|[^/]+\.(?:SF|RSA|DSA|EC))',name,re.I):continue
            new.writestr(entry,changes[name] if name in changes else z.read(entry))
        index=len([k for k in z.namelist() if re.fullmatch('classes[0-9]*.dex',k)])+1
        add=f'classes{index}.dex'
        assert add not in z.namelist()
        new.writestr(add,(dex/'classes.dex').read_bytes())
        with ZipFile('/tmp/ort.aar') as ort:
            for n in ort.namelist():
                if n.startswith('jni/') and n.endswith('.so'):
                    dst='lib/'+n[4:]
                    assert dst not in z.namelist()
                    new.writestr(dst,ort.read(n),compress_type=0)
        for n in ('lstr.onnx','vehicle.onnx','lane.onnx'):
            data=Path('/tmp',n).read_bytes()
            assert hashlib.sha256(data).hexdigest() in Path('SrVision.java').read_text()
            if n!='lane.onnx':new.writestr('assets/sr106/'+n,data,compress_type=ZIP_DEFLATED)
        for n in ('ORT-LICENSE.txt','LSTR-LICENSE.txt','NOTICE.txt','LICENSE'):
            new.writestr('assets/sr106/'+n,Path('/tmp',n).read_bytes())
        new.writestr('assets/tw104.db',Path('/tmp/tw.db').read_bytes(),compress_type=ZIP_DEFLATED)
    run(bt/'zipalign','-P','16','-f','4',w/'new.apk',w/'aligned.apk')
    os.environ['BENCH_PASS']=secrets.token_hex(24)
    run('keytool','-genkeypair','-keystore',w/'bench.p12','-storepass:env','BENCH_PASS','-alias','srtest','-dname','CN=Carrot Bridge SR TW bench','-keyalg','RSA','-keysize','3072','-validity','3650')
    run(bt/'apksigner','sign','--ks',w/'bench.p12','--ks-pass','env:BENCH_PASS','--out',apk,w/'aligned.apk')
    run(bt/'apksigner','verify','--min-sdk-version','31','--verbose','--print-certs',apk)
    run(bt/'zipalign','-P','16','-c','4',apk)
    info=output(bt/'aapt','dump','badging',apk)
    print(info.splitlines()[0]); assert "name='"+alt+"'" in info and "versionName='sr114.0'" in info
    assert "application-label:'CarrotSR114.0'" in info
    manifest=output(bt/'aapt','dump','xmltree',apk,'AndroidManifest.xml')
    assert perm not in manifest and 'srtw114x0' in manifest and pkg not in manifest and alt+'.fileprovider' in manifest
    with ZipFile(apk) as z,ZipFile(base) as original:
        assert z.testzip() is None
        for n in ('lstr.onnx','vehicle.onnx'):
            assert z.read('assets/sr106/'+n)==Path('/tmp',n).read_bytes()
        assert b'Trips114;' in z.read(add)
        assert b'Edge107;' in z.read('classes9.dex') and b'Edge107;' in z.read(add) and b'Position107;' in z.read(add)
        assert b'Bridge111' in z.read('assets/sr103.html') and b'Nearby111;' in z.read(add) and b'Journal111;' in z.read(add)
        assert b'srSession109' in z.read('assets/sr103.html') and b'ageMs' in z.read('assets/sr103.html')
        assert b'/ws/sr110' in z.read('assets/sr103.html') and b'drawPark107' in z.read('assets/sr103.html')
        assert b'Lcom/navipilot/obf/SrVision;' in z.read(add) and b'Lai/onnxruntime/OrtEnvironment;' in z.read(add)
        for abi in ('arm64-v8a','armeabi-v7a','x86','x86_64'):
            for so in ('libonnxruntime.so','libonnxruntime4j_jni.so'):
                assert z.getinfo('lib/'+abi+'/'+so).compress_type==0
        assert b'Lcom/navipilot/obf/SrNav;' in z.read(add) and b'Lcom/navipilot/obf/SrNav;' in z.read('classes9.dex') and b'Lcom/navipilot/obf/SrTw;' in z.read('classes.dex')
        assert sum(n.startswith('assets/tw_hcop/') for n in z.namelist())==5927
        for n in original.namelist():
            if n not in changes and not n.startswith('META-INF/'): assert z.read(n)==original.read(n)
    digest=hashlib.sha256(apk.read_bytes()).hexdigest()
    print('APK SHA256',digest)
    (out/'SHA256SUMS.txt').write_text(digest+'  '+apk.name+'\n')
