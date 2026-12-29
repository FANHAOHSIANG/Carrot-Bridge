"""Desktop acceptance with the actual SR WS handler and Taiwan tar/places."""
import asyncio, shutil, json, gzip, zipfile
from pathlib import Path
from aiohttp import web, ClientSession
from playwright.async_api import async_playwright
from openpilot.selfdrive.carrot.server.features.sr108 import register, secure
from openpilot.selfdrive.carrot.sr_pair import rotate
from unittest.mock import patch
from tempfile import TemporaryDirectory
async def test():
 app=web.Application()
 with TemporaryDirectory() as temp:
  path=Path(temp)/'key'
  key=rotate(path)
  with patch.object(secure,'KEY_FILE',path):
   register(app,Path('navdata').resolve())
  from openpilot.selfdrive.carrot.server.features.sr108 import traffic
  import time
  service=next(r.handler.__self__ for r in app.router.routes() if r.method=='POST')
  route=await service.handle({},dict(op='route',start=[120.968,24.804],end=[121.04039,24.80749],style='fast'))
  grid=traffic.build(json.dumps([dict(SectionID='fixture',Geometry={'type':'LineString','coordinates':route['path']})]).encode())
  service.traffic.sources=(('Freeway',grid,{'fixture':(12,time.time()-5)}),)
  service.traffic.version+=1
  await exercise(app,key)

async def exercise(app,key):
 runner=web.AppRunner(app);await runner.setup()
 site=web.TCPSite(runner,'127.0.0.1',0);await site.start()
 async def state(expected):
  async with ClientSession() as http:
   for _ in range(60):
    async with http.post(f'http://127.0.0.1:{runner.addresses[0][1]}/api/sr108/guidance',headers={'X-SR-Guidance':'1'}) as response:
     response.raise_for_status()
     data=await response.json()
     if data.get('state')==expected:
      print('C4 snapshot',expected,data.get('generation'),data.get('sequence'))
      return data
    await asyncio.sleep(.05)
   raise AssertionError((expected,data.get('state'),await page.evaluate('sr108.active?.session?.label()')))
 try:
  async with async_playwright() as p:
   b=await p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
   page=await b.new_page(viewport={'width':1200,'height':520},has_touch=True)
   page.set_default_timeout(6000)
   await page.context.grant_permissions(["local-network-access"],origin="http://localhost")
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('console',lambda e: print(e.text[:160]) if e.type=='error' else None)
   await page.route('http://localhost/',lambda r:r.fulfill(content_type='text/html',body=Path('/tmp/new.html').read_text()))
   await page.add_init_script('window.calls122=[];window.Dual122={open(...args){calls122.push(args)}}')
   await page.goto('http://localhost/')
   with zipfile.ZipFile('/tmp/counts.zip') as z:
    roads=[t for y in (1239,1240) for t in json.loads(gzip.decompress(z.read(f'assets/tw_hcop/6048_{y}.json.gz')))['r']]
   mount="""async ([port,roads,hex])=>{
    const Native=window.WebSocket;
    window.WebSocket=class extends Native{constructor(addr,proto){super(addr.replace('192.168.1.128:7000','127.0.0.1:'+port),proto)}};
    window.Local={roads(x,y){mapRows(x,y,roads,"")},save(){}};
    window.Places={...window.Places,save(){},find(id){srFound(id,[])}};
    const key=await crypto.subtle.importKey('raw',new Uint8Array(hex.match(/../g).map(h=>parseInt(h,16))),'AES-GCM',false,['encrypt','decrypt']);
    Places.paired110=()=>true;
    Places.frame110=async(aad,value)=>{
      const enc=new TextEncoder(),send=aad.includes('/c/');
      const buf=send?enc.encode(value):Uint8Array.from(atob(value),c=>c.charCodeAt(0));
      const iv=send?crypto.getRandomValues(new Uint8Array(12)):buf.slice(0,12);
      const opts={name:'AES-GCM',iv,additionalData:enc.encode(aad)};
      if(send)return btoa(String.fromCharCode(...iv,...new Uint8Array(await crypto.subtle.encrypt(opts,key,buf))));
      return new TextDecoder().decode(await crypto.subtle.decrypt(opts,key,buf.slice(12)))
    };
    boot('');ip='192.168.1.128';permit107(true,true,true);
    window.loc={lat:24.804,lon:120.968,speed:0,age:0,accuracy:6};
    window.gpsTimer=setInterval(()=>phoneFix(loc),300)
   }"""
   async def bind():
    await page.evaluate(mount,[runner.addresses[0][1],roads,key])
   await bind()
   await page.wait_for_timeout(650)
   await page.evaluate("""async()=>{
    if(!sr108.rpc)throw Error("missing secure settings interface");
    el("traffic").click();
    await syncDisplay113(ip);
    const reply=await sr108.rpc("display113");
    if(reply.prefs.showCars!==false)throw Error("display save");
    el("traffic").click();
    dirty113=false;delete srPrefs.display113;loaded113="";
    await syncDisplay113(ip);
    if(showCars!==false)throw Error("display restore");
    el("traffic").click();
   }""")
   print("PASS authenticated display backup and restore")
   c=await page.context.new_cdp_session(page)
   for t,pts in [('touchStart',[(420,230),(620,230)]),('touchMove',[(360,205),(680,265)]),('touchEnd',[])]:
    await c.send('Input.dispatchTouchEvent',dict(type=t,touchPoints=[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(pts)]))
   await page.wait_for_timeout(220)
   print('touch',await page.evaluate('[bearing116(position107.q),zoom]'))
   assert await page.evaluate('zoom>1.35 && bearing116(position107.q)===null')
   await page.tap('#home107')
   # Actual Valhalla route calls against the paired test service. Stand-ins
   # for Android deliver a pin and record outgoing Maps requests.
   await page.evaluate('''()=>{
     srDual122(true,false);
     window.pin122='https://maps.google.com/?q=24.806165,121.040605';
     window.queue122=[];window.sent122=[];
     Dual122.pending=()=>queue122.shift()||'';
     Dual122.automatic=()=>true;
     Dual122.navigate=(...args)=>sent122.push(args)
   }''')
   async def incoming():
    await page.evaluate("queue122.push(pin122)")
    await page.wait_for_selector('#timer122',timeout=18000)
   await incoming()
   await page.click('#keep122')
   assert await page.evaluate("el('timer122').hidden&&!sr108.active&&!sent122.length")
   await page.click('#close104')
   await incoming()
   await page.evaluate("clearInterval(gpsTimer)")
   await page.wait_for_function("()=>el('timer122').hidden",timeout=4500)
   assert await page.evaluate("!sr108.active&&!sent122.length")
   await page.click('#close104')
   await page.evaluate("phoneFix(loc);window.gpsTimer=setInterval(()=>phoneFix(loc),300)")
   await page.wait_for_timeout(500)
   await incoming()
   await page.wait_for_function("()=>!!sr108.active&&!!view.nav",timeout=24000)
   assert await page.evaluate('''()=>sr108.active.local122&&!sr108.active.session&&
       JSON.stringify(sent122)===JSON.stringify([[24.806165,121.040605,true]])''')
   await page.evaluate('''()=>{
     window.snapshotAuto='';
     Places.navCheckpoint119=x=>snapshotAuto=x;Places.navPending119=()=>snapshotAuto;
     suspendSR()
   }''')
   assert await page.evaluate("JSON.parse(snapshotAuto).local122===true")
   await page.evaluate("resumeSR()")
   await page.wait_for_function("()=>!!sr108.active&&!!view.nav",timeout=18000)
   assert await page.evaluate("sr108.active.local122&&!sr108.active.session&&sent122.length===1")
   await page.click('#dest104')
   await page.click('#link122')
   await page.wait_for_function("()=>!!sr108.active?.session&&!!view.nav",timeout=18000)
   await state('active')
   await page.click('#dest104');await page.click('#end108');await page.click('#close104')
   await state('end')
   await page.evaluate("srDual122(false,false);delete Dual122.navigate;delete Dual122.automatic;delete Dual122.pending")
   print('PASS SR122 timed start, cancellation, stale GPS, single Google request, navigation-only resume and confirmed C4 sync')
   await page.click('#dest104');await page.fill('#query104','https://www.google.com/maps/place/高鐵新竹站/@25,121,13z');await page.click('#go104')
   await page.wait_for_selector('.item',timeout=5500)
   assert '依地名搜尋' in await page.inner_text('#msg104')
   print('search',await page.inner_text('#osm108'),await page.inner_text('#msg104'),errors)
   await page.locator('.item').first.click()
   await page.click('#plan108');await page.wait_for_selector('#choices108 button',timeout=20000)
   print('choices',await page.inner_text('#choices108'),await page.inner_text('#msg104'),errors)
   assert 'TDX' in await page.inner_text('#choices108')
   await page.screenshot(path='/tmp/choices.png')
   assert await page.evaluate("el('overview108').getBoundingClientRect().right<=el('panel104').getBoundingClientRect().right")
   assert await page.locator('#choices108 button').count()>0
   assert await page.evaluate("!calls122.length&&!sr108.active")
   await page.click('#both122');await page.wait_for_function('()=>!!view.nav&&!!sr108.active',timeout=18000)
   assert await page.evaluate("JSON.stringify(calls122)===JSON.stringify([[true,sr108.active.dest.lat,sr108.active.dest.lon]])")
   print('PASS SR122 same endpoint after offline navigation starts')
   print('guidance',await page.evaluate('[sr108.active?.path.length,view.nav,el("source").textContent]'),errors)
   assert await page.evaluate('!!sr108.active&&!!view.nav')
   live=await state('active')
   assert live.get('paired') is True
   assert 1<len(live['naviV2']['route']['polyline'])<=4096
   await page.wait_for_function("()=>sr108.active.session?.label().startsWith('C4 僅核對')")
   assert abs(live['navInstructionCarrot']['maneuverDistance']-await page.evaluate('view.nav.distance'))<3
   await page.wait_for_function("()=>!!sr108.active?.session?.traffic?.get(clock())")
   print('PASS simulated TDX speed overlay on real Hsinchu road',await page.evaluate("el('source').textContent"))
   await page.screenshot(path='/tmp/guidance.png')
   # A shared pin previews an alternative. Neither the old route nor its
   # service generation may be changed by a preview or a failed link.
   await page.evaluate('''()=>{
     window.beforeShare=sr108.active;
     window.inbox122=['https://maps.google.com/?q=24.806,120.976'];
     Dual122.pending=()=>inbox122.shift()||''
   }''')
   await page.wait_for_selector('#choices108 button',timeout=16000)
   assert await page.evaluate("beforeShare===sr108.active&&calls122.length===1&&el('addr104').textContent.includes('24.80600')")
   await page.click('#close104')
   await page.evaluate("inbox122.push('https://www.google.com/maps/@25,121,17z')")
   await page.wait_for_function("()=>!el('panel104').hidden&&el('msg104').textContent.includes('座標')")
   assert await page.evaluate("beforeShare===sr108.active&&el('preview108').hidden&&el('picked104').hidden")
   assert (await state('active'))['generation']==live['generation']
   await page.click('#close104')
   print('PASS SR122 share preview, ambiguous centre rejected, original trip and C4 session retained')
   await page.tap('#fit116')
   assert await page.evaluate("parkFit119 && parkRoute119===sr108.active.path")
   await page.tap('#home107')
   assert await page.evaluate("!parkFit119")
   # Withdraw both display fields during a GPS outage, even if the App stays connected.
   await page.evaluate("clearInterval(gpsTimer)")
   waiting=await state('waiting')
   assert 'naviV2' not in waiting and 'navInstructionCarrot' not in waiting
   await page.evaluate("phoneFix(loc);window.gpsTimer=setInterval(()=>phoneFix(loc),300)")
   recovered=await state('active')
   assert recovered['generation']==live['generation']
   # Match Android's pause/resume callbacks. Never reuse stale C4 instructions.
   await page.evaluate("""()=>{
     window.snapshot119='';
     Places.navCheckpoint119=x=>snapshot119=x;Places.navPending119=()=>snapshot119;
     window.dest119=[sr108.active.dest.lon,sr108.active.dest.lat,sr108.active.style];
     clearInterval(gpsTimer);suspendSR()
   }""")
   assert await page.evaluate("!sr108.active&&sr108.pending&&!view.r&&!view.nav&&snapshot119.length<512")
   await page.evaluate("resumeSR()")
   await page.wait_for_timeout(1050)
   assert await page.evaluate("sr108.pending&&!sr108.active&&!view.nav")
   await page.screenshot(path='/tmp/SR-Resume-Wait.png')
   await page.evaluate("phoneFix(loc);window.gpsTimer=setInterval(()=>phoneFix(loc),300)")
   await page.wait_for_function("()=>!!sr108.active&&!!view.nav&&!sr108.pending",timeout=16000)
   resumed=await state('active')
   assert resumed['generation']>live['generation']
   assert await page.evaluate("!snapshot119&&JSON.stringify(dest119)===JSON.stringify([sr108.active.dest.lon,sr108.active.dest.lat,sr108.active.style])")
   print('PASS SR background, fresh GPS required, same destination/style and new C4 session')
   await page.wait_for_timeout(550)
   assert await page.evaluate("!el('copied119').hidden && el('copied119').textContent.includes('已接續')")
   await page.screenshot(path='/tmp/SR-Resumed.png')
   # Rebuild the page from scratch. Only the short-lived private checkpoint is available.
   data=await page.evaluate("()=>{suspendSR();return JSON.parse(snapshot119)}")
   assert sorted(data)==['end','host','style','time']
   await page.add_init_script(script='window.snapshot119='+json.dumps(json.dumps(data))+
      ';window.Places={navPending119:()=>snapshot119,navCheckpoint119:s=>snapshot119=s}')
   await page.reload()
   assert await page.evaluate('sr108.pending&&!sr108.active&&!view.nav')
   await bind()
   await page.wait_for_function("()=>!!sr108.active&&!!view.nav&&!sr108.pending",timeout=16000)
   rebuilt=await state('active')
   assert rebuilt['generation']>resumed['generation']
   assert await page.evaluate("()=>!snapshot119")
   assert await page.evaluate('[sr108.active.dest.lon,sr108.active.dest.lat]')==data['end']
   print('PASS full WebView page reload and paired C4 route recovery')
   # Explicit stop should remove the old plan immediately and permit a new session.
   await page.click('#dest104');await page.click('#end108')
   assert await state('end')=={'state':'end'}
   await page.evaluate("suspendSR();resumeSR()")
   await page.wait_for_timeout(900)
   assert await page.evaluate("!sr108.active&&!sr108.pending&&!snapshot119")
   await page.fill('#query104','高鐵新竹站');await page.click('#go104')
   await page.wait_for_selector('.item',timeout=5500)
   await page.locator('.item').first.click()
   await page.click('#plan108');await page.wait_for_selector('#choices108 button',timeout=20000)
   # The native service owns the in-memory plan. No second route request on return.
   await page.evaluate('''()=>{
     window.Nav120={revision:0,n:0,state(){return JSON.stringify(this.info||{})},
       start(s){this.saved=s;this.info={id:'unit'+(++this.n),at:0,revision:0,live:true,ready:true};return this.info.id},
       route(){return this.saved},position(){this.fixed=true},voice(){},here(){this.visible=true},
       away(){this.visible=false},stop(){this.info=null}}
   }''')
   await page.click('#begin108');await page.wait_for_function('()=>!!view.nav&&!!sr108.active',timeout=18000)
   restarted=await state('active')
   assert restarted['generation']>live['generation']
   print('PASS GPS expiry, recovery, explicit stop and new route generation')
   key=await page.evaluate('sr108.key')
   await page.evaluate("""()=>{let p=sr108.active.path;let first=p[0],next=p[1];Object.assign(loc,{speed:9,heading:(360+Math.atan2(.91*(next[0]-first[0]),next[1]-first[1])*180/Math.PI)%360,lat:first[1],lon:first[0]})}""")
   await page.wait_for_timeout(700)
   print('moving',await page.evaluate('[!!view.r,view.nav?.distance,el("source").textContent]'),errors)
   assert await page.evaluate('!!view.r')
   await page.evaluate("window.previousPath=sr108.active.path;suspendSR()")
   assert await page.evaluate("sr108.active.id120&&!Nav120.visible&&Nav120.fixed&&!view.nav")
   await state('waiting')
   await page.wait_for_timeout(700)
   await page.evaluate("resumeSR()")
   await page.wait_for_function('k=>sr108.active?.key===k&&!!view.r&&!!view.nav&&Nav120.visible',arg=key,timeout=16000)
   assert (await state('active'))['generation']==restarted['generation']
   assert await page.evaluate('previousPath===sr108.active.path&&Nav120.n===1')
   print('PASS moving SR120 suspend/resume, same route object, C4 generation and projected route')
   await page.evaluate('Object.assign(loc,{lon:120.983,lat:24.817,speed:8,heading:90})')
   paused=await state('off_route')
   assert 'naviV2' not in paused and 'navInstructionCarrot' not in paused
   await page.wait_for_function('k=>sr108.active && sr108.active.key>k',arg=key,timeout=22000)
   print('reroute',await page.evaluate('[sr108.active?.key,el("source").textContent]'),errors)
   assert await page.evaluate('sr108.active.key')>key
   await page.evaluate('''()=>{const [a,b]=sr108.active.path;Object.assign(loc,{lon:a[0],lat:a[1],heading:(360+Math.atan2(.91*(b[0]-a[0]),b[1]-a[1])*180/Math.PI)%360})}''')
   await page.wait_for_timeout(850)
   assert await page.evaluate('!!view.r&&!!view.nav')
   rerouted=await state('active')
   assert rerouted['generation']>live['generation']
   await page.evaluate("autoNav(JSON.stringify({road:'光復路',gen:2,distance:250,remaining:1200}),0)")
   await page.wait_for_timeout(400)
   assert await page.evaluate("!sr108.active&&view.nav.road==='光復路'")
   assert await page.evaluate("!Nav120.info")
   assert await state('amap')=={'state':'amap'}
   await page.evaluate("window.courseBeforeStop=bearing116(view.fix);autoNav('',0);Object.assign(loc,{speed:0})")
   await page.wait_for_timeout(700)
   await page.set_viewport_size({'width':560,'height':330})
   assert await page.locator('#plus').is_visible()
   await page.tap('#plus');await page.wait_for_timeout(250)
   assert await page.evaluate('zoom>1')
   assert await page.evaluate("!position107 && view.rest116 && Number.isFinite(courseBeforeStop) && bearing116(view.rest116.point)===courseBeforeStop")
   assert not await page.locator('#home107').is_visible()
   assert await page.evaluate("document.body.classList.contains('drive116') && !overhead")
   await page.tap('#minus');await page.wait_for_timeout(250)
   assert await page.evaluate('Math.abs(zoom-1)<.001')
   print('PASS Amap takeover and compact zoom',errors)
   assert not errors,errors
   await b.close()
 finally:await runner.cleanup()
asyncio.run(test())
