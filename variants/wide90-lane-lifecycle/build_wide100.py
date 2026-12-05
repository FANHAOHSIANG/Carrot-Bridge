"""Build exact wide.88 with enhanced passive AMap Auto route diagnostics."""
import argparse,hashlib,re,struct,subprocess,tempfile
from pathlib import Path
from zipfile import ZipFile
from live_patch import apply
from native_pre_trace import apply as apply_native_pre
HERE=Path(__file__).resolve().parent
BASE='0cbe7761a024372a9064671064a04ab9268e8d818cd3e7fc307286c9b375ef5a'
SIG=re.compile(r'META-INF/(?:MANIFEST\.MF|[^/]+\.(?:SF|RSA|DSA|EC))',re.I)
def run(*cmd):subprocess.run([str(x) for x in cmd],check=True)
def auto_recording(pkg):
    """Start the bounded recorder once per process; retain existing logs."""
    p=pkg/'WideBridgeLog.smali'
    s=p.read_text()
    assert re.search(r'(?m)^\.field [^\n]*\brecording:Z$',s), 'unexpected recording field'
    assert re.search(r'(?m)^\.method [^\n]*\bevent\(Ljava/lang/String;Ljava/lang/Object;\)V$',s), 'unexpected event ABI'
    rx=re.compile(r'(?ms)^\.method [^\n]*\binit\(Landroid/content/Context;\)V\n.*?^\.end method')
    hits=list(rx.finditer(s))
    assert len(hits)==1, 'unexpected recorder init'
    m=hits[0]
    stores=list(re.finditer(r'(?m)^    sput-object [vp]\d+, Lcom/navipilot/obf/WideBridgeLog;->worker:Landroid/os/Handler;[ \t]*$',m.group()))
    assert len(stores)==1, 'unexpected worker init'
    hook='    invoke-static {}, Lcom/navipilot/obf/WideBridgeLog;->wide100AutoStart()V'
    assert 'wide100AutoStart' not in s
    pos=m.start()+stores[0].end()
    s=s[:pos]+'\n'+hook+'\n'+s[pos:]
    s+='\n.method private static wide100AutoStart()V\n    .locals 2\n    const/4 v0, 0x1\n    sput-boolean v0, Lcom/navipilot/obf/WideBridgeLog;->recording:Z\n    const-string v0, "auto_start"\n    const-string v1, "wide100"\n    invoke-static {v0, v1}, Lcom/navipilot/obf/WideBridgeLog;->event(Ljava/lang/String;Ljava/lang/Object;)V\n    return-void\n.end method\n'
    p.write_text(s)

def recording_indicator(pkg):
    """Diagnostics only: show green only after a successful event write."""
    log=pkg/'WideBridgeLog.smali'
    text=log.read_text()
    assert 'wide100Written:Z' not in text
    field=re.search(r'(?m)^\.field [^\n]*\brecording:Z$',text)
    assert field and re.search(r'(?m)^\.field [^\n]*\berror:Ljava/lang/String;',text)
    text=text[:field.end()]+'\n.field private static volatile wide100Written:Z\n'+text[field.end():]
    write=re.search(r'(?ms)^\.method [^\n]*\bwrite\(Ljava/lang/String;\)V\n.*?^\.end method',text)
    assert write
    calls=list(re.finditer(r'(?m)^\s*invoke-virtual(?:/range)? \{[^}]+\}, Ljava/io/FileOutputStream;->write\(\[B\)V[ \t]*$',write.group()))
    assert len(calls)==1, 'unexpected event writer'
    pos=write.start()+calls[0].end()
    text=text[:pos]+'\n    invoke-static {}, Lcom/navipilot/obf/WideBridgeLog;->wide100MarkWritten()V\n'+text[pos:]
    text+="""
.method private static wide100MarkWritten()V
    .locals 1
    const/4 v0, 0x1
    sput-boolean v0, Lcom/navipilot/obf/WideBridgeLog;->wide100Written:Z
    return-void
.end method

.method public static wide100IndicatorState()I
    .locals 1
    sget-boolean v0, Lcom/navipilot/obf/WideBridgeLog;->recording:Z
    if-eqz v0, :stopped
    sget-object v0, Lcom/navipilot/obf/WideBridgeLog;->error:Ljava/lang/String;
    invoke-static {v0}, Landroid/text/TextUtils;->isEmpty(Ljava/lang/CharSequence;)Z
    move-result v0
    if-eqz v0, :failed
    sget-boolean v0, Lcom/navipilot/obf/WideBridgeLog;->wide100Written:Z
    if-eqz v0, :pending
    const/4 v0, 0x2
    return v0
    :stopped
    const/4 v0, 0x0
    return v0
    :pending
    const/4 v0, 0x1
    return v0
    :failed
    const/4 v0, 0x3
    return v0
.end method
"""
    log.write_text(text)
    panel=pkg/'WideDiagnostics.smali'
    text=panel.read_text()
    assert 'wide100LogLight' not in text
    first=re.search(r'(?m)^\.field ',text)
    assert first
    text=text[:first.start()]+'.field private wide100LogLight:Landroid/widget/TextView;\n\n'+text[first.start():]
    ctor=re.search(r'(?ms)^\.method [^\n]*[ ]<init>\(Landroid/content/Context;\)V\n.*?^\.end method',text)
    assert ctor
    scroll=list(re.finditer(r'(?m)^    new-instance [vp]\d+, Landroid/widget/ScrollView;[ \t]*$',ctor.group()))
    assert len(scroll)==1
    pos=ctor.start()+scroll[0].start()
    text=text[:pos]+'    invoke-direct {p0}, Lcom/navipilot/obf/WideDiagnostics;->wide100CreateLogLight()V\n\n'+text[pos:]
    refresh=re.search(r'(?ms)^\.method [^\n]*\brefresh\(\)V\n.*?^\.end method',text)
    assert refresh
    ends=list(re.finditer(r'(?m)^    return-void[ \t]*$',refresh.group()))
    assert len(ends)==1
    pos=refresh.start()+ends[0].start()
    text=text[:pos]+'    invoke-direct {p0}, Lcom/navipilot/obf/WideDiagnostics;->wide100RefreshLogLight()V\n\n'+text[pos:]
    text+="""
.method private wide100CreateLogLight()V
    .locals 4
    invoke-virtual {p0}, Landroid/view/View;->getContext()Landroid/content/Context;
    move-result-object v0
    new-instance v1, Landroid/widget/TextView;
    invoke-direct {v1, v0}, Landroid/widget/TextView;-><init>(Landroid/content/Context;)V
    const/high16 v2, 0x41400000
    invoke-virtual {v1, v2}, Landroid/widget/TextView;->setTextSize(F)V
    const/high16 v2, 0x41200000
    invoke-static {v0, v2}, Lcom/navipilot/obf/WideUi;->dp(Landroid/content/Context;F)I
    move-result v2
    const/4 v3, 0x0
    invoke-virtual {v1, v2, v3, v2, v3}, Landroid/widget/TextView;->setPadding(IIII)V
    iput-object v1, p0, Lcom/navipilot/obf/WideDiagnostics;->wide100LogLight:Landroid/widget/TextView;
    const/4 v2, -0x1
    const/4 v3, -0x2
    invoke-virtual {p0, v1, v2, v3}, Landroid/widget/LinearLayout;->addView(Landroid/view/View;II)V
    invoke-direct {p0}, Lcom/navipilot/obf/WideDiagnostics;->wide100RefreshLogLight()V
    return-void
.end method

.method private wide100RefreshLogLight()V
    .locals 3
    iget-object v0, p0, Lcom/navipilot/obf/WideDiagnostics;->wide100LogLight:Landroid/widget/TextView;
    if-eqz v0, :done
    invoke-static {}, Lcom/navipilot/obf/WideBridgeLog;->wide100IndicatorState()I
    move-result v1
    if-eqz v1, :stopped
    const/4 v2, 0x2
    if-eq v1, v2, :active
    const/4 v2, 0x3
    if-eq v1, v2, :failed
    const-string v1, "● 自動紀錄啟動中"
    const v2, -0x3400
    goto :show
    :active
    const-string v1, "● 自動紀錄中（已寫入）"
    const v2, -0xb02470
    goto :show
    :failed
    const-string v1, "● 紀錄寫入異常"
    const v2, -0x3400
    goto :show
    :stopped
    const-string v1, "● 紀錄已停止"
    const v2, -0x444445
    :show
    invoke-virtual {v0, v1}, Landroid/widget/TextView;->setText(Ljava/lang/CharSequence;)V
    invoke-virtual {v0, v2}, Landroid/widget/TextView;->setTextColor(I)V
    :done
    return-void
.end method
"""
    panel.write_text(text)

def build(a,w):
    dalvik=('java','-cp',a.apktool,HERE.parent/'wide69/Dalvik.java')
    primary=w/'primary';classes=w/'classes';stubs=w/'stubs';tests=w/'tests';dex=w/'dex';dex.mkdir()
    with ZipFile(a.base) as z:(w/'old.dex').write_bytes(z.read('classes.dex'))
    run(*dalvik,'decode',w/'old.dex',primary)
    pkg=primary/'com/navipilot/obf'
    source=pkg/'WideAmapSource.smali'
    s=source.read_text()
    assert s.count('WideAutoObservation;->capture(Landroid/content/Intent;)V')==1,'expected existing accepted receiver hook'
    old=list(pkg.glob('WideAutoObservation*.smali'))
    assert len(old)>=2,'expected original observation classes'
    for p in old:p.unlink()
    trace=pkg/'WideAmapLinkTrace.smali'
    assert trace.is_file(),'expected Link trace hook class'
    trace.unlink()
    apply(pkg)
    apply_native_pre(pkg)
    auto_recording(pkg)
    recording_indicator(pkg)
    run('python3',HERE/'native_pre_sync_review.py','--self-test')
    run('python3','-m','unittest','discover','-s',HERE,'-p','test_native_pre*.py')
    run('python3','-m','unittest','discover','-s',HERE,'-p','test_pre_deadline_curve.py')
    for name in ('WideBridgeLog','WideBridge','WideTelemetry','WideCamera'):
        for p in pkg.glob(name+'*.smali'):
            s=p.read_text()
            if 'wide.88' in s:p.write_text(s.replace('wide.88','wide100'))
    run('javac','--release','8','-cp',a.json,'-d',stubs,*sorted((HERE.parent/'wide88/stubs').rglob('*.java')))
    run('javac','--release','8','-cp',str(stubs)+':'+str(a.json),'-d',classes,HERE/'WideAutoObservation.java',HERE/'WideAmapLinkTrace.java',HERE/'WideLaneCandidate.java',HERE/'WideLaneLive.java',HERE/'WideLinkPhasePreview.java')
    run('javac','--release','8','-cp',str(stubs)+':'+str(a.json)+':'+str(classes),'-d',tests,HERE/'AutoChecks.java',HERE/'ObservationChecks.java',HERE/'PhaseChecks.java')
    run('java','-cp',':'.join(map(str,[stubs,a.json,classes,tests])),'com.navipilot.obf.AutoChecks')
    run('java','-cp',':'.join(map(str,[stubs,a.json,classes,tests])),'com.navipilot.obf.ObservationChecks')
    run('java','-cp',':'.join(map(str,[stubs,a.json,classes,tests])),'com.navipilot.obf.PhaseChecks')
    run(a.sdk/'d8','--min-api','31','--lib',a.androidjar,'--classpath',stubs,'--output',dex,*sorted(classes.rglob('*.class')))
    run(*dalvik,'decode',dex/'classes.dex',primary)
    run(*dalvik,'assemble',primary,w/'new.dex')
    with ZipFile(a.base) as z:
        manifest=z.read('AndroidManifest.xml')
        for old,new in [('wide.88'.encode('utf-16le'),'wide100'.encode('utf-16le')),(struct.pack('<I',26110800),struct.pack('<I',26110813))]:
            assert manifest.count(old)==1
            manifest=manifest.replace(old,new)
        changes={'classes.dex':(w/'new.dex').read_bytes(),'AndroidManifest.xml':manifest}
        with ZipFile(w/'unaligned.apk','w') as out:
            for entry in z.infolist():
                if not SIG.fullmatch(entry.filename):out.writestr(entry,changes.get(entry.filename,z.read(entry)))
    run(a.sdk/'zipalign','-P','16','-f','4',w/'unaligned.apk',a.output)
    run(a.sdk/'zipalign','-P','16','-c','4',a.output)
    with ZipFile(a.base) as old,ZipFile(a.output) as new:
        assert new.testzip() is None
        entries={n for n in old.namelist() if not SIG.fullmatch(n)}
        assert set(new.namelist())==entries
        assert {n for n in entries if old.read(n)!=new.read(n)}==set(changes)
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for n in ('base','sdk','androidjar','apktool','json','output'):p.add_argument(n,type=lambda x:Path(x).resolve())
    a=p.parse_args()
    if hashlib.sha256(a.base.read_bytes()).hexdigest()!=BASE:p.error('Expected exact signed wide.88')
    if a.output.exists():p.error('choose unused output path')
    with tempfile.TemporaryDirectory(prefix='wide100-') as t:build(a,Path(t))
