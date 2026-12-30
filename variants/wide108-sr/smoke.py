from playwright.sync_api import sync_playwright
from pathlib import Path
import sqlite3, shutil
db=sqlite3.connect('file:/tmp/tw.db?mode=ro',uri=True)
assert db.execute('pragma quick_check').fetchone()[0]=='ok'
for key in ['台北車站','新竹','高雄']:
    assert db.execute('select name from poi where instr(q,?)>0 limit 1',(key,)).fetchone()
print('Verified',db.execute('select count(*) from poi').fetchone()[0],'offline entries')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':912,'height':500})
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m:print(m.text[:160]) if m.type=='error' else None)
 page.set_content(Path('/tmp/new.html').read_text())
 page.evaluate("""window.Local={roads(){},save(){}};
 window.calls=[];
 window.Places={save(){},find(id,q){srFound(id,[{name:q,lat:25,lon:121,kind:'地點'}])},send(...args){calls.push(args)}};boot('')""")
 page.wait_for_timeout(250)
 assert not errors,errors
 assert not page.locator('#settings').is_visible()
 page.click('#setup')
 page.click('#close',timeout=3000)
 page.evaluate("""()=>{
 const xy=(x,y)=>[121+x/101000,25+y/110900];
 phoneFix({lat:25,lon:121,speed:10,heading:0,accuracy:6,age:0});
 mapRows(121,25,[[1,['中山路'],1,'0',0,0,[xy(-5,-12),xy(-5,40),xy(5,70),xy(38,130)],1,2],[2,['和平路'],0,'0',0,0,[xy(-66,40),xy(0,40),xy(55,40)],2,3]],'');
 autoNav(JSON.stringify({road:'中山路',next:'和平路',distance:40,remaining:800}),0);
 }""")
 page.wait_for_timeout(300)
 print(page.evaluate('srMotion.status()'),page.inner_text('#source'),errors)
 assert page.evaluate('!!view.m.align&&Math.abs(view.m.align.x+5)<.1&&srLight()&&!srCamera')
 assert 'OSM' in page.inner_text('#source')
 page.set_default_timeout(4000)
 page.click('#dest104')
 assert page.evaluate("!srPrefs.lanes113&&!road106&&document.body.classList.contains('simple113')")
 page.click('#lanes113')
 page.click('#road106')
 assert page.evaluate('!unified106()')
 page.wait_for_timeout(130)
 page.click('#road106')
 assert page.evaluate('unified106()')
 page.click('#toggle105')
 assert page.evaluate('srPrefs.stable===false')
 page.click('#toggle105')
 assert page.evaluate('srPrefs.stable===true')
 page.click('#close104')
 import struct
 for on in [True,False]:
  frame=struct.pack("<4sBBHbfHffBB",b"CVS1",3,0,15,23,31.,2,30.,35.,4,on)
  raw=struct.pack("<4sHI",b"CVB1",1,len(frame))+frame
  got=page.evaluate("""arr=>unpack(new Uint8Array(arr).buffer)[0]?.x?.started""",list(raw))
  assert got is on,(got,on)
 print("C4 deviceState.started ignition proxy decoded")
 sample=Path('../wide101-sr/sample.b64').read_text().strip()
 page.evaluate("""s=>{
 const list=unpack(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
 window.sendTest=()=>{
    for(const f of list){
      if(f.name==='modelV2')f.x.frameId++;
      frames[f.name]={...f,ts:clock(),changed:clock()}
    }
 };
 autoNav(JSON.stringify({road:'中山路',distance:140,gen:2}),0);autoLanes('010');
 sendTest();window.testTimer=setInterval(sendTest,50)
 }""",sample)
 page.wait_for_timeout(1050)
 print('corridor',page.evaluate('({near:road106?.near,painted:road106?.painted,length:road106?.end,types:road106?.bounds, model:!!currentModel()})'),errors)
 assert page.evaluate('road106?.painted&&road106.near&&road106.end>6')
 assert page.evaluate("el('forecast').dataset.state==='lane'")
 assert page.evaluate("el('dest104').parentElement.id==='actions'")
 assert page.evaluate("!document.body.innerText.includes('SR 103')")
 print('SR 108 compact replay:',page.evaluate('laneStatus105()'),errors)
 assert page.evaluate('lane105.info(clock()).total===3&&lane105.info(clock()).quality===2')
 assert page.locator('#badge105').is_visible()
 page.evaluate('clearInterval(testTimer)')
 page.wait_for_timeout(820)
 assert not page.locator('#badge105').is_visible()
 assert not page.evaluate('lane105.info(clock()).active')
 page.click('#dest104')
 page.fill('#query104','台北車站')
 page.click('#go104');page.click('.item');page.click('#bookmark119');page.click('#suggest119 button:first-child');page.click('#save119')
 page.click('#route104');page.click('#start104');page.click('#stop104')
 assert page.evaluate('calls.map(c=>c[0])')==['route','start','stop']
 page.click('#saved104')
 assert '住家' in page.inner_text('#list104') and '最近' in page.inner_text('#list104')
 page.click('#lite104');page.click('#close104');page.wait_for_timeout(290)
 assert page.evaluate('!srLight()')
 page.set_viewport_size({'width':360,'height':720})
 page.click('#dest104');page.fill('#query104','25.01,121.57');page.click('#go104')
 assert 'WGS84' in page.inner_text('#addr104')
 page.click('#close104')
 page.wait_for_timeout(3600)
 assert page.evaluate('!view.fix&&!view.nav')
 assert not errors,errors
 page.evaluate('''()=>{
  // Select local detection explicitly. Feed two frames 200 ms apart even
  // when the browser assigns both calls the same performance.now() value.
  if(using106)throw Error("unexpected local detection");
  chooseVision127("android");
  let seq=0;
  window.Vision={start(){},poll(s){return JSON.stringify({age:seq===0?216:16,status:"TEST",data:{rgb:true,lines:[],curves:[],engine124:"YOLO11s",width124:1344,height124:760,boxes:[[175,180,201,280,.8,0,1,seq+1]],src:0,seq:++seq}})},stop(){}};
  ip='192.168.1.12';socket={readyState:1,close(){}};lease=clock();
  poll106();
  if(seen106?.boxes.length)throw Error("single frame accepted");
  poll106();
  if(!roadObjects124.read(clock()).some(row=>row[0]==='person'))throw Error("missing pedestrian projection")
 }''')
 assert page.evaluate("seen106?.boxes[0].label==='行人'")
 page.evaluate("Vision.poll=()=>JSON.stringify({age:1300,status:'expired'});poll106()")
 assert page.evaluate("!seen106&&el('watch106').hidden&&roadObjects124.read(clock()).length===0")
 page.evaluate("chooseVision127('off');if(using106||live106)throw Error('failed to stop detection');socket=null;ip='';setDemo(true)")
 page.wait_for_timeout(380)
 assert page.evaluate('unified106()&&road106?.painted')
 print("demo",page.evaluate("({active:unified106(),road:!!road106})"),errors)
 assert not errors,errors
 page.evaluate('''()=>{
   setDemo(false);
   window.testLinks=[];
   window.WebSocket=class {
     constructor(url){testLinks.push(url);this.readyState=1}
     close(){this.readyState=3}
   };
   window.Bridge111={status:()=>'preview',address:()=>'192.168.1.90',log(){},retry(){throw Error('unexpected pairing')}};
   window.Local.save=()=>{};boot('');
 }''')
 page.wait_for_timeout(150)
 assert page.evaluate("testLinks.length===1&&testLinks[0].includes('compact_state')&&testLinks[0].includes('livePose')&&testLinks[0].includes('deviceState')&&ip==='192.168.1.90'")
 page.evaluate("Bridge111.address=()=>'192.168.1.91'")
 page.wait_for_timeout(1200)
 assert page.evaluate("ip==='192.168.1.91'&&testLinks.length===2")
 assert not errors,errors
 print('PASS unattended map discovery and IP change')
 print('SR108 smoke OK: road lock, expiry, two viewports, search, intent dispatch mocks, favorites & layers')
 b.close()
