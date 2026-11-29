"""Build an unsigned assistant-only candidate from the exact verified wide.92 unsigned APK."""
import argparse,hashlib,re,struct,subprocess,tempfile,shutil
from pathlib import Path
from zipfile import ZipFile
from manifest_voice import add_wake94
HERE=Path(__file__).resolve().parent
BASE='3f8e00eb2361969a87bd8ea8e0a98d384d427d9551c1afd6144e64a5c1ce1647'
SIG=re.compile(r'META-INF/(?:MANIFEST\.MF|[^/]+\.(?:SF|RSA|DSA|EC))',re.I)
def run(*args): subprocess.run([str(a) for a in args],check=True)
def build(a,w):
    dalvik=('java','-cp',a.apktool,HERE.parent/'wide69/Dalvik.java')
    primary=w/'primary'; classes=w/'classes'; tests=w/'tests'; dex=w/'dex'; dex.mkdir()
    with ZipFile(a.base) as z: (w/'old.dex').write_bytes(z.read('classes.dex'))
    run(*dalvik,'decode',w/'old.dex',primary)
    settings=primary/'com/navipilot/obf/WideSettings.smali'
    s=settings.read_text()
    match=re.search(r'(?ms)^\.method [^\n]*\binstall\(Landroid/app/Activity;\)V\n.*?^\.end method',s)
    if not match: raise ValueError('WideSettings.install hook missing')
    body=match.group()
    if body.count('    return-void')!=1: raise ValueError('unexpected hook shape')
    hook='    invoke-static {p0}, Lcom/navipilot/obf/WideAssistant;->install(Landroid/app/Activity;)V\n    return-void'
    s=s[:match.start()]+body.replace('    return-void',hook)+s[match.end():]
    # Add the assistant to the existing display/layout settings dialog, never to its main content root.
    show=re.search(r'(?ms)^\.method [^\n]*\bshow\(Landroid/app/Activity;Landroid/view/ViewGroup;\)V\n.*?^\.end method',s)
    if not show:raise ValueError('WideSettings.show hook missing')
    dialog=show.group()
    content=list(re.finditer(r'(?m)^([ \t]*)invoke-virtual(?:/range)? \{([^}]+)\}, Landroid/app/Dialog;->setContentView\(Landroid/view/View;\)V[ \t]*
    run('python3','-m','unittest','discover','-s',HERE,'-p','test_manifest_voice.py')
    jars=[]; native={}
    for aar in (a.vosk,a.jna):
        with ZipFile(aar) as z:
            jar=w/(aar.stem+'.jar');jar.write_bytes(z.read('classes.jar'));jars.append(jar)
            for name in z.namelist():
                if re.fullmatch(r'jni/[^/]+/[^/]+\.so',name):
                    target='lib/'+name[4:]
                    val=z.read(name)
                    if target in native and native[target]!=val:raise ValueError('dependency library collision '+target)
                    native[target]=val
    cp=':'.join(map(str,[a.androidjar,*jars]))
    sources=['AssistantCommands.java','WideAssistant.java','Destination94.java','DestinationShare94.java','WakeService94.java','LocalPoi95.java']
    run('javac','--release','8','-cp',cp,'-d',classes,*(HERE/n for n in sources))
    run('javac','--release','8','-cp',classes,'-d',tests,HERE/'CommandChecks.java',HERE/'DestinationChecks94.java')
    for test in ('CommandChecks','DestinationChecks94'):
        run('java','-cp',str(classes)+':'+str(tests),'com.navipilot.obf.'+test)
    run(a.sdk/'d8','--min-api','31','--lib',a.androidjar,'--output',dex,*sorted(classes.rglob('*.class')),*jars)
    # ART resolves all application dex files; avoid expanding already large primary DEX.
    sdkattrs=subprocess.check_output(['javap','-constants','-classpath',str(a.androidjar),'android.R$attr'],text=True)
    attr_ids={}
    for attr in ('name','exported','foregroundServiceType','mimeType'):
        match=re.search(r'\b'+attr+r'\s*=\s*(\d+);',sdkattrs)
        if not match:raise ValueError('Android attr missing: '+attr)
        attr_ids[attr]=int(match.group(1))

    run(*dalvik,'assemble',primary,w/'new.dex')
    with ZipFile(a.base) as z:
        m=z.read('AndroidManifest.xml')
        for old,new in [('wide.92'.encode('utf-16le'),'wide.98'.encode('utf-16le')),(struct.pack('<I',26110804),struct.pack('<I',26110810))]:
            if m.count(old)!=1: raise ValueError('unexpected manifest')
            m=m.replace(old,new)
        m=add_wake94(m,attr_ids)
        changes={'classes.dex':(w/'new.dex').read_bytes(),'AndroidManifest.xml':m}
        existing=set(z.namelist())
        numbers=[1 if n=='classes.dex' else int(re.fullmatch(r'classes(\d+)\.dex',n).group(1)) for n in existing if re.fullmatch(r'classes(?:\d+)?\.dex',n)]
        additions={}
        for i,src in enumerate(sorted(dex.glob('classes*.dex')),max(numbers)+1):
            additions[f'classes{i}.dex']=src.read_bytes()
        # Keep original native libraries unchanged. A collision requires explicit review.
        for n,val in native.items():
            if n in existing:
                if z.read(n)!=val:raise ValueError('base native library collision: '+n)
            else:additions[n]=val
        if not any(n.endswith('/libvosk.so') for n in native):raise ValueError('Vosk native library missing')
        additions['assets/carrot-vosk-cn94.zip']=a.model.read_bytes()
        additions['assets/carrot-poi95.tsv']=a.poi.read_bytes()
        if existing.intersection(additions):raise ValueError('unexpected added file collision')
        with ZipFile(w/'unaligned.apk','w') as out:
            for entry in z.infolist():
                if not SIG.fullmatch(entry.filename):out.writestr(entry,changes.get(entry.filename,z.read(entry)))
            for n,val in additions.items():out.writestr(n,val)

    run(a.sdk/'zipalign','-P','16','-f','4',w/'unaligned.apk',a.output)
    run(a.sdk/'zipalign','-P','16','-c','4',a.output)
    with ZipFile(a.base) as old,ZipFile(a.output) as new:
        assert new.testzip() is None
        names={n for n in old.namelist() if not SIG.fullmatch(n)}
        assert names|set(additions)==set(new.namelist())
        assert {n for n in names if old.read(n)!=new.read(n)}==set(changes)
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for n in ('base','sdk','androidjar','apktool','vosk','jna','model','poi','output'): p.add_argument(n,type=lambda x:Path(x).resolve())
    a=p.parse_args()
    if hashlib.sha256(a.base.read_bytes()).hexdigest()!=BASE: p.error('Expected exact verified unsigned wide.92')
    if a.output.exists(): p.error('choose unused output path')
    with tempfile.TemporaryDirectory(prefix='assistant-v1-') as t: build(a,Path(t))
,dialog))
    if len(content)!=1:raise ValueError('expected one settings dialog content hook')
    call=content[0]
    reg=re.split(r'\s*(?:,|\.\.)\s*',call.group(2))[-1].strip()
    if not re.fullmatch(r'[vp]\d+',reg):raise ValueError('unexpected settings content register')
    inject='\n'+call.group(1)+'invoke-static/range {'+reg+' .. '+reg+'}, Lcom/navipilot/obf/WideAssistant;->addSettingsEntry(Landroid/view/View;)V'
    dialog=dialog[:call.end()]+inject+dialog[call.end():]
    s=s[:show.start()]+dialog+s[show.end():]
    settings.write_text(s)
    assert s.count('WideAssistant;->addSettingsEntry(Landroid/view/View;)V')==1
    assistant_source=(HERE/'WideAssistant.java').read_text()
    assert 'root.addView(' not in assistant_source and 'Gravity.BOTTOM' not in assistant_source

    run('python3','-m','unittest','discover','-s',HERE,'-p','test_manifest_voice.py')
    jars=[]; native={}
    for aar in (a.vosk,a.jna):
        with ZipFile(aar) as z:
            jar=w/(aar.stem+'.jar');jar.write_bytes(z.read('classes.jar'));jars.append(jar)
            for name in z.namelist():
                if re.fullmatch(r'jni/[^/]+/[^/]+\.so',name):
                    target='lib/'+name[4:]
                    val=z.read(name)
                    if target in native and native[target]!=val:raise ValueError('dependency library collision '+target)
                    native[target]=val
    cp=':'.join(map(str,[a.androidjar,*jars]))
    sources=['AssistantCommands.java','WideAssistant.java','Destination94.java','DestinationShare94.java','WakeService94.java','LocalPoi95.java']
    run('javac','--release','8','-cp',cp,'-d',classes,*(HERE/n for n in sources))
    run('javac','--release','8','-cp',classes,'-d',tests,HERE/'CommandChecks.java',HERE/'DestinationChecks94.java')
    for test in ('CommandChecks','DestinationChecks94'):
        run('java','-cp',str(classes)+':'+str(tests),'com.navipilot.obf.'+test)
    run(a.sdk/'d8','--min-api','31','--lib',a.androidjar,'--output',dex,*sorted(classes.rglob('*.class')),*jars)
    # ART resolves all application dex files; avoid expanding already large primary DEX.
    sdkattrs=subprocess.check_output(['javap','-constants','-classpath',str(a.androidjar),'android.R$attr'],text=True)
    attr_ids={}
    for attr in ('name','exported','foregroundServiceType','mimeType'):
        match=re.search(r'\b'+attr+r'\s*=\s*(\d+);',sdkattrs)
        if not match:raise ValueError('Android attr missing: '+attr)
        attr_ids[attr]=int(match.group(1))

    run(*dalvik,'assemble',primary,w/'new.dex')
    with ZipFile(a.base) as z:
        m=z.read('AndroidManifest.xml')
        for old,new in [('wide.92'.encode('utf-16le'),'wide.98'.encode('utf-16le')),(struct.pack('<I',26110804),struct.pack('<I',26110809))]:
            if m.count(old)!=1: raise ValueError('unexpected manifest')
            m=m.replace(old,new)
        m=add_wake94(m,attr_ids)
        changes={'classes.dex':(w/'new.dex').read_bytes(),'AndroidManifest.xml':m}
        existing=set(z.namelist())
        numbers=[1 if n=='classes.dex' else int(re.fullmatch(r'classes(\d+)\.dex',n).group(1)) for n in existing if re.fullmatch(r'classes(?:\d+)?\.dex',n)]
        additions={}
        for i,src in enumerate(sorted(dex.glob('classes*.dex')),max(numbers)+1):
            additions[f'classes{i}.dex']=src.read_bytes()
        # Keep original native libraries unchanged. A collision requires explicit review.
        for n,val in native.items():
            if n in existing:
                if z.read(n)!=val:raise ValueError('base native library collision: '+n)
            else:additions[n]=val
        if not any(n.endswith('/libvosk.so') for n in native):raise ValueError('Vosk native library missing')
        additions['assets/carrot-vosk-cn94.zip']=a.model.read_bytes()
        additions['assets/carrot-poi95.tsv']=a.poi.read_bytes()
        if existing.intersection(additions):raise ValueError('unexpected added file collision')
        with ZipFile(w/'unaligned.apk','w') as out:
            for entry in z.infolist():
                if not SIG.fullmatch(entry.filename):out.writestr(entry,changes.get(entry.filename,z.read(entry)))
            for n,val in additions.items():out.writestr(n,val)

    run(a.sdk/'zipalign','-P','16','-f','4',w/'unaligned.apk',a.output)
    run(a.sdk/'zipalign','-P','16','-c','4',a.output)
    with ZipFile(a.base) as old,ZipFile(a.output) as new:
        assert new.testzip() is None
        names={n for n in old.namelist() if not SIG.fullmatch(n)}
        assert names|set(additions)==set(new.namelist())
        assert {n for n in names if old.read(n)!=new.read(n)}==set(changes)
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for n in ('base','sdk','androidjar','apktool','vosk','jna','model','poi','output'): p.add_argument(n,type=lambda x:Path(x).resolve())
    a=p.parse_args()
    if hashlib.sha256(a.base.read_bytes()).hexdigest()!=BASE: p.error('Expected exact verified unsigned wide.92')
    if a.output.exists(): p.error('choose unused output path')
    with tempfile.TemporaryDirectory(prefix='assistant-v1-') as t: build(a,Path(t))
