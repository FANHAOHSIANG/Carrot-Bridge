"""Produce aligned, unsigned APKs only. Signing runs separately."""
from version import VERSION, CODE, PACKAGE, CERT
import re, os, hashlib, subprocess, struct
from zipfile import ZipFile, ZIP_DEFLATED
from pathlib import Path
from tempfile import TemporaryDirectory
sdk=Path(os.environ['ANDROID_HOME'])
bt=sdk/'build-tools/35.0.0'
lib=sdk/'platforms/android-35/android.jar'
base=Path('/tmp/base.apk')
out=Path('out')
out.mkdir(exist_ok=True)
apk=out/'unsigned.apk'
assert hashlib.sha256(base.read_bytes()).hexdigest()=='075e2b9794664711403fc2efc0e76e33bc0b5fb62d6f2843c5a5bfa37381bff1'
def run(*cmd):subprocess.run(cmd,check=True)
def output(*cmd):return subprocess.check_output(cmd,text=True)
run("python3","local124/assemble.py")
run("javac","--release","8","-cp","/tmp/json.jar","-d","/tmp/tests","Guide120.java","GuideTest120.java")
run("java","-ea","-cp","/tmp/tests:/tmp/json.jar","com.navipilot.obf.GuideTest120")
primary=Path('/tmp/primary')
pkg='com.jixiexiaoge.drivingassist.sr30'
alt=PACKAGE
assert 116<=VERSION<=999
assert len(alt)==len(pkg) and alt=='com.jixiexiaoge.drivingassist.srtw'
updates=Path('Update116.java').read_text()
assert f'PACKAGE="{alt}"' in updates and f'PIN="{CERT}"' in updates
der=subprocess.check_output(['openssl','x509','-in','signer.pem','-outform','der'])
assert hashlib.sha256(der).hexdigest()==CERT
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
from map_hooks124 import patch as patch_map124
patch_map124(p)
from shield_hooks116 import patch as patch_shield116
patch_shield116(primary, '/tmp/dex')
from clock125 import patch as clock125
clock125(primary)
html=Path('/tmp/new.html').read_text()
assert 'srMotion' in html and 'sceneMode125' in html and len(html.encode('utf-8'))<550000
with TemporaryDirectory() as tmp:
    w=Path(tmp);classes=w/'classes';dex=w/'dex';dex.mkdir()
    journal=Path("Journal111.java").read_text().replace("@SR_VERSION@",str(VERSION))
    (w/"Journal111.java").write_text(journal)
    run('javac','--release','8','-cp',str(lib)+':/tmp/classes.jar','-d',classes,'SrNav.java','Scenery125.java','MapPack124.java','MapUpdate124.java','Share122.java','Guide120.java','RouteLink120.java','Guidance120.java','House116.java','Minute125.java','Shield116.java','Update116.java','UpdateJob116.java','Maps116.java','SrVision.java','VisionBudget127.java','Camera116.java','SrNet.java','Detector124.java','Position107.java','Edge107.java','Pair111.java',w/'Journal111.java','Trips114.java','Nearby111.java')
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
        replace(perm.encode('utf-16le'),perm.replace('srtw103x0','srtw116x0').encode('utf-16le'))
        replace('sr103.0'.encode('utf-16le'),f'sr{VERSION}.0'.encode('utf-16le'))
        replace(struct.pack('<I',26122705),struct.pack('<I',CODE))
        from manifest116 import with_install_permission, with_update_job, with_guidance, with_share122
        m=with_share122(with_guidance(with_update_job(with_install_permission(m))))
        assert 'com.google.android.geo.API_KEY'.encode('utf-16le') not in m
        # Keep the original shared NOO settings and its encrypted private storage.
        noo=z.read('classes5.dex')
        for symbol in (b'Lcom/navipilot/google/GoogleKeySettings;',b'google-key-v1.bin',
                       b'Lcom/navipilot/google/GoogleKeyGate$Result;',b'RESTART_REQUIRED'):
            assert symbol in noo
        def rename(data):
            for enc in ['utf-16le','utf-8']:
                data=data.replace('CarrotSR103.0'.encode(enc),f'CarrotSR{VERSION}.0'.encode(enc)).replace(pkg.encode(enc),alt.encode(enc))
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
        candidate=Path("local124/yolo11s.onnx").read_bytes()
        assert hashlib.sha256(candidate).hexdigest() in Path("SrVision.java").read_text()
        new.writestr("assets/sr106/yolo11s.onnx",candidate,compress_type=ZIP_DEFLATED)
        for n in ('lstr.onnx','vehicle.onnx','lane.onnx'):
            data=Path('/tmp',n).read_bytes()
            assert hashlib.sha256(data).hexdigest() in Path('SrVision.java').read_text()
            if n!='lane.onnx':new.writestr('assets/sr106/'+n,data,compress_type=ZIP_DEFLATED)
        for n in ('ORT-LICENSE.txt','LSTR-LICENSE.txt','NOTICE.txt','LICENSE'):
            new.writestr('assets/sr106/'+n,Path('/tmp',n).read_bytes())
        from houses116 import build_houses
        build_houses(Path("navdata"), w/'houses116.db')
        new.write(w/'houses116.db','assets/houses116.db',compress_type=ZIP_DEFLATED)
        new.writestr('assets/tw104.db',Path('/tmp/tw.db').read_bytes(),compress_type=ZIP_DEFLATED)
        new.write('local124/scenery125.pack','assets/scenery125.pack',compress_type=0)
    run(bt/'zipalign','-P','16','-f','4',w/'new.apk',apk)
    # Same application, lower version code for a real install -r upgrade check.
    old=struct.pack('<I',CODE)
    assert changes['AndroidManifest.xml'].count(old)==1
    with ZipFile(w/'new.apk') as src, ZipFile(w/'prior.apk','w') as dst:
        for item in src.infolist():
            data=src.read(item)
            if item.filename=='AndroidManifest.xml':
                data=data.replace(old,struct.pack('<I',CODE-(2 if VERSION == 127 else 1)))
            dst.writestr(item,data)
    run(bt/'zipalign','-P','16','-f','4',w/'prior.apk',out/'prior.apk')
    run(bt/'zipalign','-P','16','-c','4',apk)
    info=output(bt/'aapt','dump','badging',apk)
    print(info.splitlines()[0]); assert "name='"+alt+"'" in info and f"versionName='sr{VERSION}.0'" in info
    assert f"application-label:'CarrotSR{VERSION}.0'" in info
    manifest=output(bt/'aapt','dump','xmltree',apk,'AndroidManifest.xml')
    assert perm not in manifest and 'srtw116x0' in manifest and pkg not in manifest and alt+'.fileprovider' in manifest
    assert 'com.jixiexiaoge.drivingassist.sr96' not in manifest and 'srtw096x0' not in manifest
    assert 'android.permission.REQUEST_INSTALL_PACKAGES' in manifest
    # aapt may print a decoded name and its Raw value on the same attribute.
    # Count the service name attributes, not occurrences in the rendered line.
    assert manifest.count('="com.navipilot.obf.Share122"') == 1
    assert 'android.intent.action.SEND' in manifest and 'android:mimeType' in manifest and 'text/plain' in manifest
    assert manifest.count('="com.navipilot.obf.Guidance120"') == 1
    for p in ['FOREGROUND_SERVICE_LOCATION', 'ACCESS_FINE_LOCATION', 'FOREGROUND_SERVICE']:
        assert 'android.permission.'+p in manifest
    assert 'android.intent.action.TTS_SERVICE' in manifest
    job='com.navipilot.obf.UpdateJob116'
    job_names=[line for line in manifest.splitlines() if 'A: android:name' in line and '="'+job+'"' in line]
    assert len(job_names)==1, job_names
    assert 'android.permission.POST_NOTIFICATIONS' in manifest, 'missing notification permission'
    assert 'android.permission.RECEIVE_BOOT_COMPLETED' in manifest, 'persistent update job requires boot permission'
    print('Verified update service, notification and persistent job permissions')
    with ZipFile(apk) as z,ZipFile(base) as original:
        assert z.testzip() is None
        assert z.getinfo("assets/scenery125.pack").compress_type==0 and z.read("assets/scenery125.pack")==Path("local124/scenery125.pack").read_bytes()
        assert b"Scenery125;" in z.read(add) and b"enhance125" in z.read("assets/sr103.html")
        assert z.getinfo('assets/houses116.db').file_size==(w/'houses116.db').stat().st_size
        assert z.read("assets/sr106/yolo11s.onnx")==Path("local124/yolo11s.onnx").read_bytes()
        for n in ('lstr.onnx','vehicle.onnx'):
            assert z.read('assets/sr106/'+n)==Path('/tmp',n).read_bytes()
        assert CERT.encode() in z.read(add) and alt.encode() in z.read(add)
        assert b'Trips114;' in z.read(add)
        # The independent NOO feature belongs to the base APK.
        assert z.read('classes5.dex')==original.read('classes5.dex')
        sr_dex=z.read(add)
        sr_page=z.read('assets/sr103.html')
        for symbol in (b'GooglePanel116',b'Noo116;',b'Dual122;',b'com.google.android.gms.maps',b'com/google/android/gms/maps',b'GoogleKeySettings'):
            assert symbol not in sr_dex and symbol not in z.read('classes9.dex'),symbol
        for symbol in (b'GooglePanel116',b'Dual122',b'embedded116',b'fusionLive125',b'pose125',b'keyInfo116',b'searchKey116',b'googleState119'):
            assert symbol not in sr_page,symbol
        assert b'Share122;' in sr_dex and b'pending122' in sr_dex
        assert b'sceneMode125' in sr_page
        assert b'VisionBudget127;' in sr_dex
        for symbol in (b'visionMode127', b'macState', b'macResultMs', b'dataset.mode', b'source127'):
            assert symbol in sr_page, symbol
        print('Verified SR local renderers, external sharing and absence of the embedded Maps bridge')
        assert b'Lcom/navipilot/obf/UpdateJob116;' in z.read(add) and b'Lcom/navipilot/obf/Update116;' in z.read(add)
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
