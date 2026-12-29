"""Parked controls, shortcuts and return-to-navigation in the patched WebView page.
Native callbacks and C4 status replies are fixtures. No credentials or live API calls.
"""
import gzip
import json
import os
import time
from pathlib import Path
import shutil
import zipfile

from playwright.sync_api import sync_playwright

html = Path('/tmp/new.html').read_text()
with zipfile.ZipFile('/tmp/counts.zip') as z:
    data = gzip.decompress(z.read('assets/tw_hcop/%d_%d.json.gz' % (int(121.515/.02), int(25.046/.02))))
    roads = [r for r in json.loads(data)['r']
             if any(abs(x-121.515)<.003 and abs(y-25.046)<.003 for x,y in r[6])]
assert len(roads)>5
legacy = {'home':dict(name='臺北車站',lat=25.0478,lon=121.517),
          'work':dict(name='臺北郵局',lat=25.047,lon=121.511),
          'recent':[dict(name='北門',lat=25.0478,lon=121.5102)]}
init = """
window.Places={
 load:()=>JSON.stringify(savedPrefs),save:s=>savedPrefs=JSON.parse(s),
 copyCoords119(lat,lon){window.copied=[lat,lon];srCopied119(true)},
 navPending119:()=>checkpoint,navCheckpoint119:s=>checkpoint=s,paired110:()=>true
};
window.mapState='empty';window.mapFrames=[];
window.GooglePanel116={available:()=>['stored','active'].includes(mapState),
 keyState:()=>mapState,update:s=>mapFrames.push(JSON.parse(s)),hide(){},editKey(){}};
"""

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
    errors = []
    def until(p,expression):
        for _ in range(80):
            if p.evaluate(expression):
                return
            p.wait_for_timeout(40)
        raise AssertionError((expression,errors))
    def open_page(prefs, checkpoint=''):
        p = b.new_page(viewport=dict(width=1340,height=570))
        p.set_default_timeout(3200)
        p.on('pageerror',lambda e:errors.append(str(e)))
        code = 'window.savedPrefs='+json.dumps(prefs)+';window.checkpoint='+json.dumps(checkpoint)+';'+init
        p.set_content(html.replace('<title>', '<script>'+code+'</script><title>',1))
        p.evaluate("""r=>{
            window.Local={roads(x,y){mapRows(x,y,r,'')},allowGps(){},save(){}};
            boot('');permit107(true,true,true);
            window.parkFix=()=>{
              frames.carState={ts:clock(),x:{vEgo:0,gearShifter:'park'}};
              if(window.network121){
                loc107({lat:25.046,lon:121.515,speed:0,accuracy:100,network:true,age:0,cached:network121===2})
              }else phoneFix({lat:25.046,lon:121.515,speed:0,accuracy:9,age:0})
            };parkFix();setInterval(parkFix,350)
        }""",roads)
        until(p,'position107?.q&&!position107.q.last&&painted107>5')
        return p

    opted=open_page(dict(legacy,vision116=False))
    assert not opted.evaluate("perception116.request().scene")
    opted.close()
    page=open_page(legacy)
    assert page.evaluate("perception116.request().scene && el('front116').hidden")
    page.evaluate("el('sense116').click()")
    assert page.evaluate("!perception116.request().scene && savedPrefs.vision116===false")
    page.evaluate("el('sense116').click()")
    assert page.evaluate("perception116.request().scene && savedPrefs.vision116===true")
    js, click=page.evaluate,page.click
    def wait(expression):
        until(page,expression)
    def snap(name):
        if os.environ.get('SR_UI_PNG'):
            page.screenshot(path=Path(os.environ['SR_UI_PNG'])/(name+'.png'))
    for w,h in [(1920,720),(820,310),(720,330),(360,720),(320,620),(1340,570)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.wait_for_timeout(230)
        for key in ['source116','dest104','address107','home107','plus','minus']:
            assert js("""key=>{const b=el(key).getBoundingClientRect();
              return b.width>0&&b.left>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&
                document.elementFromPoint(b.x+b.width/2,b.y+b.height/2).closest('button')===el(key)}""",key), (w,key,errors)
        click('#source116')
        assert page.is_disabled('#embedded116')
        click('#closePicker116')
        click('#home107')
    click('#address107')
    assert js("copied")==[25.046,121.515] and '已複製' in page.inner_text('#copied119')
    snap('SR-Park')
    click('#source116')
    snap('SR-Sources')
    js("mapState='stored';srKeyChanged116()")
    assert js("el('providerNote116').dataset.tone==='idle'")
    click('#embedded116')
    wait("mapFrames.length>0")
    assert js("""()=>{const {x,y,w,h,park,controls,inset}=mapFrames.at(-1);
        return park&&x===0&&y===0&&w===1&&h===1&&inset>0&&
          ['source116','dest104','address107','home107','plus','minus','title'].every(id=>{
            const b=el(id).getBoundingClientRect(),u=(b.left+b.right)/2/innerWidth,v=(b.top+b.bottom)/2/innerHeight;
            return controls.some(([l,t,r,d])=>l<u&&r>u&&t<v&&d>v)
          })}""")
    js("mapState='active';srMapLoaded119()")
    # Restore an Android-owned navigation session in Park and check the actual
    # coordinates passed to the MapView without creating a new route.
    js("""()=>{
      const route={host:'192.168.1.128',style:'fast',dest:{lat:25.056,lon:121.515},
        path:[[121.515,25.046],[121.515,25.05],[121.515,25.056]],
        steps:[{at:0,seconds:50,type:'depart'},{at:2,seconds:0,type:'arrive'}]};
      window.pulses=[];
      window.Nav120={state:()=>JSON.stringify({id:'restored',live:true,linked121:true,
         at:0,revision:0,connection121:'等待 C4 路線確認'}),route:()=>JSON.stringify(route),
         stop(){},here(){},away(){window.handoff=true},position(){},
         pulse121(...args){pulses.push(args)},receipt121(){return ''}};
      sr108.restore119()
    }""")
    wait("mapFrames.at(-1).path?.length===3 && pulses.some(a=>a[1]==='active')")
    assert js("mapFrames.at(-1).park && mapFrames.at(-1).path[2][0]===25.056")
    assert js("""()=>{const p=sr108.active.path,n=pulses.length;
      sr108.suspend119();const ok=handoff&&n===pulses.length;
      sr108.restore119();return ok&&p===sr108.active.path}""")
    js("sr108.end();delete window.Nav120")
    wait("!mapFrames.at(-1).path.length")
    print("PASS Android route handover, no waiting on hide, Park Google route and end")
    assert js("getComputedStyle(el('screen')).visibility==='hidden'")
    js("permit107(false,false,true);permit107(true,true,true);window.network121=1;parkFix()")
    wait("mapFrames.at(-1).accuracy===100&&!mapFrames.at(-1).lastFix&&mapFrames.at(-1).uncertain")
    assert js("el('maneuver').textContent==='概略位置'&&!phone")
    js("network121=2;parkFix()")
    wait("mapFrames.at(-1).lastFix&&mapFrames.at(-1).accuracy===100&&mapFrames.at(-1).h===1")
    assert js("el('maneuver').textContent==='上次位置'&&!phone")
    js("network121=0;parkFix()")
    wait("!mapFrames.at(-1).uncertain&&mapFrames.at(-1).accuracy===9")
    assert js("document.body.classList.contains('nativeReady120')&&srPrefs.googleMap116")
    click('#source116')
    assert js("el('googleState119').dataset.tone==='ok'&&el('providerNote116').textContent.includes('載入成功')")
    click('#closePicker116')
    wait("document.body.classList.contains('native116')")
    js('srMapFailed116()')
    assert js("getComputedStyle(el('screen')).visibility==='visible'")
    assert js("!srPrefs.googleMap116&&el('googleState119').dataset.tone==='warn'")
    js("mapState='empty';srKeyChanged116()")
    print('PASS parked buttons at six sizes, copy, Google bounds, loaded and failure callbacks')
    click('#dest104')
    assert page.locator('.quick119').count()==2
    click('#openSource119')
    click('#localMap116')
    for i,label in enumerate(['充電站','接送區','停車場','備用入口']):
        js('(i)=>srPick116(25.047+i*.0001,121.514)',i)
        click('#bookmark119')
        if i==3:
            assert page.is_disabled('#save119')
            assert len(js('savedPrefs.quick119'))==5
            page.select_option('#slot119','2')
        page.fill('#label119',label)
        click('#save119')
        assert js('savedPrefs.quick119.length')==min(i+3,5)
    click('#saved104')
    assert page.locator('.quick119').count()==5
    wait("el('copied119').hidden")
    snap('SR-Quick')
    page.locator('.quick119 button+button').first.click()
    page.fill('#label119','備用入口')
    click('#save119')
    assert '名稱已使用' in page.inner_text('#error119')
    page.fill('#label119','車站')
    click('#save119')
    assert js("savedPrefs.quick119[0].label==='車站'&&savedPrefs.quick119[0].place.name==='臺北車站'")
    page.locator('#list104>button').last.click()
    page.locator('#list104>button').last.click()
    assert js("savedPrefs.quick119.length===5&&!savedPrefs.recent.length")
    page.locator('.quick119 button+button').last.click()
    click('#remove119')
    click('#remove119')
    assert js('savedPrefs.quick119.length===4')
    prefs=js('savedPrefs')
    print('PASS legacy shortcuts, add, full, explicit replace, duplicate rejection, rename, clear recent, remove')
    js("""()=>{
        ip='192.168.1.128';window.calls=[];
        window.road={mode:'tdx',tdx:'failed',state:'live',sources:['Public'],interval:120};
        pairedSocket110=()=>{
         const ws={close(){},send(data){
          const q=JSON.parse(data);calls.push(q);
          if(q.op==='traffic_settings')road.mode=q.mode;
          setTimeout(()=>ws.onmessage({data:JSON.stringify({id:q.id,ready:true,roadState:road})}),1)
         }};
         setTimeout(()=>ws.onopen(),1);return ws
        };return sr108.refresh()
    }""")
    assert js("el('trafficStatus112').dataset.tone==='warn'&&el('roadNote119').textContent.includes('備援')")
    for state,tdx,sources,tone in [('live','partial',['Freeway'],'warn'),('stale','ok',['Freeway','Highway'],'warn'),
                                   ('loading','ok',[],'idle'),('live','ok',['Freeway','Highway'],'ok')]:
        js('s=>{Object.assign(road,s);return sr108.refresh()}',dict(state=state,tdx=tdx,sources=sources))
        assert js("el('trafficStatus112').dataset.tone") == tone, errors
    assert js("calls.every(q=>q.op==='status')")
    click('#setting112>summary')
    page.once('dialog',lambda dialog:dialog.dismiss())
    click('#checkTDX119')
    assert js("!calls.some(q=>q.op==='traffic_settings')")
    page.once('dialog',lambda dialog:dialog.accept())
    click('#checkTDX119')
    wait("calls.some(q=>q.op==='traffic_settings')")
    assert js("""()=>{const q=calls.find(v=>v.op==='traffic_settings');
        return q.reuse===true&&!q.client_secret&&!q.client_id&&q.interval===120}""")
    print('PASS TDX fallback, partial, stale, loading, success and explicit test consent')
    js('''()=>{
       window.hasBackup=false;
       Places.kept120=()=>hasBackup;
       Places.store120=(host,id,sec)=>hasBackup=id==='dummy'&&sec==='dummy-test';
       Places.forgetTDX120=()=>hasBackup=false
    }''')
    wait("!el('checkTDX119').disabled")
    page.select_option('#mode112','off')
    page.once('dialog',lambda d:d.dismiss())
    click('#save112')
    assert js("road.mode==='tdx'")
    page.select_option('#mode112','tdx')
    page.fill('#id112','dummy')
    page.fill('#secret112','dummy-test')
    page.once('dialog',lambda d:d.accept())
    click('#save112')
    wait("hasBackup&&!el('setting112').open")
    for mode in ['public','off','tdx']:
        click('#setting112>summary')
        page.select_option('#mode112',mode)
        page.once('dialog',lambda d:d.accept())
        click('#save112')
        wait(f"road.mode==='{mode}'&&!el('setting112').open")
        assert js("hasBackup&&!JSON.stringify(savedPrefs).includes('dummy')")
    assert js("calls.filter(q=>q.op==='traffic_settings').at(-1).restoreTDX120===ip")
    print('PASS TDX encrypted backup bridge, public/off and explicit restore without plaintext preferences')
    js("ip='';autoNav(JSON.stringify({road:'開封街',gen:3,distance:250,remaining:1200}),0)")
    assert js("()=>{const before=autoAt;suspendSR();resumeSR();return auto?.gen===3&&autoAt===before}")
    assert js("()=>{suspendSR();autoWall119-=5000;resumeSR();return auto===null}")
    assert js("()=>{autoNav(JSON.stringify({gen:5}),0);suspendSR();autoNav('',0);resumeSR();return auto===null}")
    print('PASS recent Amap broadcast preserved without extending expiry or reversing an explicit stop')
    page.close()
    check=dict(end=[121.515,25.046],style='fast',host='192.168.1.128')
    for age in [0,7201000]:
        check['time']=int(time.time()*1000)-age
        p=open_page(prefs,json.dumps(check))
        assert p.evaluate('srPrefs.quick119.length===4')
        assert p.evaluate('sr108.pending')==(age==0),errors
        if not age:
            assert p.evaluate("!sr108.active && !view.nav && checkpoint.length>0")
            p.evaluate("sr108.tick(null,null,clock(),{gen:1})")
        assert p.evaluate("!sr108.pending&&!checkpoint")
        p.close()
    assert not errors,errors
    print('PASS fresh WebView state, missing C4, Amap takeover, expired checkpoint')
    b.close()
