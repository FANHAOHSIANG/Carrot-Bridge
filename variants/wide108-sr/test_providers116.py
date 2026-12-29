"""Browser contract tests. No Maps network, Google credentials or APK."""
from test_dashboard116 import load_page, sync_playwright, shutil, SENSORS


def test():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),
                              args=['--no-sandbox'])
        page, errors = load_page(b, width=1280, height=488)
        page.evaluate(SENSORS.replace('meters:{set:', 'meters:{steer:opt.src,set:'))
        run = page.evaluate
        run('driveTest(0,{src:"model"})')
        assert run("el('mode116').textContent==='MODEL' && parseFloat(getComputedStyle(el('speed')).fontSize)>82")
        assert run("el('leadSpeed121').textContent==='72 km/h'&&parseFloat(getComputedStyle(el('lead116')).fontSize)>18")
        assert run("""()=>{
          const check=(lead,car)=>dashboard116.leadReadout121({status:true,dRel:32,...lead},car).join('|');
          return check({vLead:0,vRel:-18})==='0 km/h|32 m'&&
            check({vRel:-10},{vEgo:20})==='36 km/h|32 m'&&check({vRel:5})==='—|32 m'&&
            check({vRel:10},{vEgo:12,canTimeout:true})==='—|32 m'&&check({vLead:Infinity})==='—|32 m'&&
            check({status:false,vLead:12})==='—|—'&&check({vLead:10,dRel:-3})==='—|—'
        }""")
        run("driveTest(200,{src:'lane'})")
        assert run("el('mode116').textContent==='LANE'")
        run("driveTest(400,{src:'parallax'})")
        assert run("el('mode116').textContent==='PARALLAX'")
        run("driveTest(600,{src:'off'})")
        assert run("el('mode116').textContent==='待命'")
        run("driveTest(1400,{gap116:true})")
        assert run("el('mode116').hidden && !el('mode116').textContent")
        run("""()=>{
          window.Bridge111={status:()=> 'preview'};
          perception116.status({});
        }""")
        assert run("el('vision116').textContent==='尚未配對 C4'")
        run("delete window.Bridge111;perception116.status({status:'disabled',reason:'offroad'})")
        assert run("el('vision116').textContent==='C4 尚未行駛'")
        run("perception116.status({status:'ok',lenses:['road'],objects:[]})")
        assert run("el('vision116').textContent.includes('0 個物件')")
        run("""()=>{
          Places.google116=q=>window.opened116=q;
          Places.paste116=id=>window.pasteId116=id;
          el('source116').click()
        }""")
        assert run("el('embedded116').disabled&&!el('picker116').hidden")
        run("el('openGoogle116').click()")
        assert run("opened116===''&&!el('panel104').hidden")
        run("el('close104').click();el('source116').click();el('import116').click()")
        run("srPaste116(pasteId116,'https://maps.google.com/?q=24.8,121.02')")
        assert run("!el('picked104').hidden&&el('addr104').textContent.includes('24.80000, 121.02000')&&!sr108.active")
        run("el('paste116').click();el('close104').click();srPaste116(pasteId116,'25,121')")
        assert run("el('panel104').hidden")
        run("""()=>{
          window.pending=[];Places.resolve116=(id,url)=>pending.push(id);
          Places.openMapLink116=url=>window.originalUrl=url;
          el('dest104').click();
          for(const code of ['aaa111','bbb222']){
            el('paste116').click();srPaste116(pasteId116,'https://maps.app.goo.gl/'+code);
          }
          srResolved116(pending[0],'https://maps.google.com/?q=25,121')
        }""")
        assert run("el('picked104').hidden")
        run("srResolved116(pending[1],'https://maps.google.com/?ftid=0x123');el('original116').click()")
        assert run("el('picked104').hidden&&el('msg104').textContent.includes('編號')&&originalUrl.endsWith('bbb222')")
        run("srPick116(24.81,121.02)")
        assert run("el('addr104').textContent.includes('24.81000, 121.02000')&&!sr108.active")
        run("""()=>{
          el('close104').click();
          window.nativeFrames=[];
          window.GooglePanel116={available:()=>true,hide(){nativeFrames.push(null)},update(m){nativeFrames.push(JSON.parse(m))}};
          el('source116').click();el('embedded116').click()
        }""")
        run("driveTest(1600,{src:'model'});driveTest(1900,{src:'model'})")
        assert run("nativeFrames.some(f=>f&&f.path.length>0&&f.lat>21&&f.lon>118&&Number.isFinite(f.bearing)&&f.w<=.5&&f.h===1&&f.y===0&&f.controls.length>2)")
        run("srMapLoaded119();window.originalUrl='';el('birdFind121').click()")
        assert run("!el('panel104').hidden&&el('panel104').classList.contains('side121')&&document.activeElement===el('query104')")
        run("el('query104').value='24.81,121.02';el('go104').click()")
        assert run("!el('picked104').hidden&&!el('routeOptions121').hidden&&!originalUrl&&!sr108.active")
        run("el('routeMaps121').click()")
        assert run("new URL(originalUrl).searchParams.get('destination')==='24.810000,121.020000'&&!sr108.active")
        run("el('query104').dispatchEvent(new Event('input'))")
        assert run("el('routeOptions121').hidden&&el('picked104').hidden")
        run("srDual122(true,false);el('close104').click();driveTest(2000,{src:'model'})")
        assert run("!document.body.classList.contains('split116')&&!document.body.classList.contains('native116')&&srPrefs.googleMap116")
        run("srDual122(false,false);driveTest(2100,{src:'model'})")
        assert run("document.body.classList.contains('split116')&&srPrefs.googleMap116")
        run("el('close104').click();driveTest(2200,{src:'model'});el('source116').click()")
        assert run("nativeFrames.at(-1)===null")
        run("el('closePicker116').click();driveTest(2400,{src:'model'});srMapFailed116()")
        assert run("!srPrefs.googleMap116&&el('picker116').hidden&&!document.body.classList.contains('native116')")
        run("el('closePicker116').click()")
        for i, (w,h) in enumerate(((1280,488),(1024,400),(960,360),(820,310),(1920,720))):
            page.set_viewport_size({'width':w,'height':h})
            run("driveTest("+str(2800+i*400)+",{src:'parallax'});el('speed').textContent='118'")
            layout = run("""()=>{
              const rect=k=>el(k).getBoundingClientRect();
              const s=rect('speedBox'),m=rect('map116'),f=rect('forecast'),t=rect('trip'),u=rect('navControls116');
              const b=rect('birdFind121');
              return [b.left>=m.left,b.bottom<=u.top,b.top>=rect('title').bottom,s.right<=m.left,s.top>=f.bottom||f.width===0,s.left>=t.right||!t.width,u.x>=m.x,s.left>m.x/2]
            }""")
            assert all(layout), (w,h,layout)
        # Exercise the two entry points without ever sending a key to the page.
        run("""()=>{
          window.nooState='empty';window.edits=[];
          Object.assign(GooglePanel116,{
            keyState:()=>nooState,
            available:()=>['stored','active'].includes(nooState),
            editKey:(...args)=>edits.push(args)
          });
          srKeyChanged116();el('source116').click()
        }""")
        assert run("el('embedded116').disabled&&!el('keyInfo116').disabled&&el('keyLabel116').textContent==='尚未設定'")
        assert run("!el('picker116').querySelector('input')&&!document.body.innerText.includes('SR_GOOGLE_MAPS_ANDROID_KEY')")
        run("el('keyInfo116').click();nooState='stored';srKeyChanged116()")
        assert run("!el('embedded116').disabled&&el('keyLabel116').textContent==='已儲存'")
        run("el('embedded116').click();driveTest(5200);nooState='restart';srKeyChanged116();el('source116').click()")
        assert run("!srPrefs.googleMap116&&el('embedded116').disabled&&el('providerNote116').textContent.includes('完整關閉')")
        run("nooState='active';srKeyChanged116();el('embedded116').click();driveTest(5600);nooState='empty';srKeyChanged116()")
        assert run("!srPrefs.googleMap116&&!document.body.classList.contains('native116')")
        run("driveTest(6000,{park:true});el('dest104').click()")
        assert run("document.body.classList.contains('park107')&&!el('panel104').hidden")
        assert page.locator('#searchKey116').is_visible()
        run("el('searchKey116').click()")
        assert run("JSON.stringify(edits)==='[[],[]]'")
        # The first result and the route actions precede every settings group.
        run("""()=>{
          Places.find=(id,q)=>srFound(id,Array.from({length:10},(_,i)=>({
             name:q+i,kind:'地點',addr:'新竹市',lat:24.8,lon:121.02
          })));
          el('query104').value='新竹車站'
        }""")
        for w,h in [(1280,488),(1024,400),(820,310),(390,844),(320,620)]:
            page.set_viewport_size({'width':w,'height':h})
            run("el('go104').click()")
            assert run("""()=>{
              const panel=el('panel104'),list=el('list104'),y=id=>el(id).getBoundingClientRect().top;
              return panel.scrollWidth<=panel.clientWidth+1&&list.children.length===10&&
                list.firstChild.getBoundingClientRect().bottom<=innerHeight&&
                ['google116','paste116','saved104','query104'].every(k=>y(k)<y('list104'))&&
                ['searchKey116','updates116','lite104','pair108','setting112'].every(k=>y(k)>y('list104'))
            }"""),(w,h)
            run("el('list104').firstChild.click()")
            assert run("el('plan108').getBoundingClientRect().top<el('updates116').getBoundingClientRect().top")
        run("el('panel104').scrollTop=9999;el('close104').click();el('dest104').click()")
        assert run("el('panel104').scrollTop===0&&el('picked104').hidden")
        assert not errors,errors
        print('PASS mode freshness, camera states, provider choices, paste, confirmation, native MapView contract, fallback, 5 sizes and shared NOO settings in split and park')
        b.close()


if __name__=='__main__':
    test()
