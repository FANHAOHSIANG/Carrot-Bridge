"""Build an unsigned assistant-only candidate from the exact released wide.91 APK."""
import argparse,hashlib,re,struct,subprocess,tempfile
from pathlib import Path
from zipfile import ZipFile
HERE=Path(__file__).resolve().parent
BASE='4cb0facca189d26c45f9c993e96f4f4bf161640aae1e3e45c3b11cf7460d017c'
SIG=re.compile(r'META-INF/(?:MANIFEST\\.MF|[^/]+\\.(?:SF|RSA|DSA|EC))',re.I)
def run(*args): subprocess.run([str(a) for a in args],check=True)
def build(a,w):
    dalvik=('java','-cp',a.apktool,HERE.parent/'wide69/Dalvik.java')
    primary=w/'primary'; classes=w/'classes'; tests=w/'tests'; dex=w/'dex'; dex.mkdir()
    with ZipFile(a.base) as z: (w/'old.dex').write_bytes(z.read('classes.dex'))
    run(*dalvik,'decode',w/'old.dex',primary)
    settings=primary/'com/navipilot/obf/WideSettings.smali'
    s=settings.read_text()
    match=re.search(r'(?ms)^\\.method [^\\n]*\\binstall\\(Landroid/app/Activity;\\)V\\n.*?^\\.end method',s)
    if not match: raise ValueError('WideSettings.install hook missing')
    body=match.group()
    if body.count('    return-void')!=1: raise ValueError('unexpected hook shape')
    hook='    invoke-static {p0}, Lcom/navipilot/obf/WideAssistant;->install(Landroid/app/Activity;)V\\n    return-void'
    settings.write_text(s[:match.start()]+body.replace('    return-void',hook)+s[match.end():])
    run('javac','--release','8','-cp',a.androidjar,'-d',classes,HERE/'AssistantCommands.java',HERE/'WideAssistant.java')
    run('javac','--release','8','-cp',classes,'-d',tests,HERE/'CommandChecks.java')
    run('java','-cp',str(classes)+':'+str(tests),'com.navipilot.obf.CommandChecks')
    run(a.sdk/'d8','--min-api','31','--lib',a.androidjar,'--output',dex,*sorted(classes.rglob('*.class')))
    run(*dalvik,'decode',dex/'classes.dex',primary)
    run(*dalvik,'assemble',primary,w/'new.dex')
    with ZipFile(a.base) as z:
        m=z.read('AndroidManifest.xml')
        for old,new in [('wide.91'.encode('utf-16le'),'wide.93'.encode('utf-16le')),(struct.pack('<I',26110803),struct.pack('<I',26110805))]:
            if m.count(old)!=1: raise ValueError('unexpected manifest')
            m=m.replace(old,new)
        changes={'classes.dex':(w/'new.dex').read_bytes(),'AndroidManifest.xml':m}
        with ZipFile(w/'unaligned.apk','w') as out:
            for entry in z.infolist():
                if not SIG.fullmatch(entry.filename): out.writestr(entry,changes.get(entry.filename,z.read(entry)))
    run(a.sdk/'zipalign','-P','16','-f','4',w/'unaligned.apk',a.output)
    run(a.sdk/'zipalign','-P','16','-c','4',a.output)
    with ZipFile(a.base) as old,ZipFile(a.output) as new:
        assert new.testzip() is None
        names={n for n in old.namelist() if not SIG.fullmatch(n)}
        assert names==set(new.namelist())
        assert {n for n in names if old.read(n)!=new.read(n)}==set(changes)
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for n in ('base','sdk','androidjar','apktool','output'): p.add_argument(n,type=lambda x:Path(x).resolve())
    a=p.parse_args()
    if hashlib.sha256(a.base.read_bytes()).hexdigest()!=BASE: p.error('Expected exact signed wide.91')
    if a.output.exists(): p.error('choose unused output path')
    with tempfile.TemporaryDirectory(prefix='assistant-v1-') as t: build(a,Path(t))
