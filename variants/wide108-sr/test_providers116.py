"""Browser contract tests. No Maps network, Google credentials or APK."""
from test_dashboard116 import load_page, sync_playwright, shutil, SENSORS


def test():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),
                              args=['--no-sandbox'])
        page, errors = load_page(b, width=1280, height=488)
        page.evaluate(SENSORS.replace('meters:{set:', 'meters:{steer:opt.src,set:'))
        run = page.evaluate
        # Remove the UI and the bridge, including any deferred activation path.
        assert run("""()=>[...document.scripts].every(script=>
          !/GooglePanel116|Dual122|srMapLoaded119|srMapFailed116|srKeyChanged116|pose125|openDual122/.test(script.textContent))""")
        assert run("""()=>!document.querySelector(
          '#embedded116,#fusion125,#keyInfo116,#searchKey116,#googleState119,#dual122,#splitMaps122,#both122,#send122,#timer122'
        )""")
        run("""()=>{
          window.oldCalls=[];
          for(const key of ['GooglePanel116','Dual122'])
            Object.defineProperty(window,key,{get(){oldCalls.push(key);return undefined}});
          Object.assign(srPrefs,{googleMap116:true,fusion125:true,auto122:'both'});
          driveTest(0,{src:'model'})
        }""")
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
        assert run("!el('picker116').hidden&&el('picker116').textContent.includes('SR 離線地圖')")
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
        run("el('close104').click();driveTest(1600,{src:'model'});driveTest(1900,{src:'model'})")
        assert run("document.body.classList.contains('split116')&&!oldCalls.length")
        assert run("""()=>{
          const map=el('map116'),ctx=map.getContext('2d');
          return getComputedStyle(map).visibility==='visible'&&map.offsetWidth>0&&
            ctx.getImageData(0,0,map.width,map.height).data.some((v,i)=>i%4===3&&v>0)
        }""")
        run("window.originalUrl='';el('birdFind121').click()")
        assert run("!el('panel104').hidden&&el('panel104').classList.contains('side121')&&document.activeElement===el('query104')")
        run("el('query104').value='24.81,121.02';el('go104').click()")
        assert run("!el('picked104').hidden&&!el('routeOptions121').hidden&&!originalUrl&&!sr108.active")
        run("el('routeMaps121').click()")
        assert run("new URL(originalUrl).searchParams.get('destination')==='24.810000,121.020000'&&!sr108.active")
        run("el('query104').dispatchEvent(new Event('input'))")
        assert run("el('routeOptions121').hidden&&el('picked104').hidden")
        run("el('close104').click();driveTest(2200,{src:'model'});el('source116').click()")
        assert run("!el('picker116').hidden&&!el('picker116').querySelector('input')&&!oldCalls.length")
        run("el('closePicker116').click();driveTest(2400,{src:'model'})")
        assert run("el('picker116').hidden&&el('map116').offsetWidth>0&&!document.body.classList.contains('native116')")
        for i, (w,h) in enumerate(((1280,488),(1024,400),(960,360),(820,310),(1920,720))):
            page.set_viewport_size({'width':w,'height':h})
            run("driveTest("+str(2800+i*400)+",{src:'parallax'});el('speed').textContent='118'")
            layout = run("""()=>{
              const rect=k=>el(k).getBoundingClientRect();
              const s=rect('speedBox'),m=rect('map116'),f=rect('forecast'),t=rect('trip'),u=rect('navControls116');
              const b=rect('birdFind121');
              return [b.left>=m.left,b.bottom<=u.top,b.top>=rect('title').bottom,s.right<=m.left,s.top>=f.bottom||f.width===0,s.left>=t.right||s.top>=t.bottom||!t.width,u.x>=m.x,s.left>m.x/2]
            }""")
            assert all(layout), (w,h,layout)
        run("driveTest(6000,{park:true});el('dest104').click()")
        assert run("document.body.classList.contains('park107')&&!el('panel104').hidden&&!oldCalls.length")
        assert page.locator('#openSource119').is_visible()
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
                ['openSource119','updates116','lite104','pair108','setting112'].every(k=>y(k)>y('list104'))
            }"""),(w,h)
            run("el('list104').firstChild.click()")
            assert run("el('plan108').getBoundingClientRect().top<el('updates116').getBoundingClientRect().top")
        run("el('panel104').scrollTop=9999;el('close104').click();el('dest104').click()")
        assert run("el('panel104').scrollTop===0&&el('picked104').hidden")
        assert run("!oldCalls.length")
        assert not errors,errors
        print('PASS mode freshness, camera states, SR-only map, paste, external intent, 5 sizes, no embedded map or dual-navigation bridge')
        b.close()


if __name__=='__main__':
    test()
