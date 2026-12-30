from playwright.sync_api import sync_playwright
from pathlib import Path
import json, gzip, zipfile, shutil
lon,lat=121.515,25.046
with zipfile.ZipFile('/tmp/counts.zip') as z:
 roads=json.loads(gzip.decompress(z.read('assets/tw_hcop/%d_%d.json.gz'%(int(lon/.02),int(lat/.02)))))['r']
near=[r for r in roads if any(abs(x-lon)<.003 and abs(y-lat)<.003 for x,y in r[6])]
assert len(near)>5
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':912,'height':500})
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(Path('/tmp/new.html').read_text())
 page.evaluate("""r=>{
 window.Local={roads(x,y){mapRows(x,y,r,'')},allowGps(){},save(){}};
 boot('');permit107(true,true,true);
 phoneFix({lat:25.046,lon:121.515,speed:0,accuracy:9,age:0})
 }""",near)
 page.wait_for_timeout(600)
 print("Taipei, stopped with no course",page.evaluate("[position107,painted107,view.fix]"),errors)
 assert page.evaluate("position107.q&&!position107.q.last&&painted107>5&&!view.m.align&&!view.r")
 for w,h in [(1920,720),(912,500),(720,330),(640,360),(360,720),(320,620)]:
  page.set_viewport_size({'width':w,'height':h})
  page.wait_for_timeout(250)
  print("toolbar",w,page.evaluate("Array.from(el('actions').children).map(a=>[a.id,a.offsetLeft,a.offsetWidth])"))
  assert page.evaluate("""()=>{
   const b=el('dest104').getBoundingClientRect(),t=el('title').getBoundingClientRect();
   return b.width>=39 && b.height>=39 && (innerWidth>610?b.right<=t.left:b.top>=t.bottom) &&
     document.elementFromPoint(b.x+b.width/2,b.y+b.height/2).closest('button')===el('dest104')
  }""")
  assert page.evaluate("el('leave').getBoundingClientRect().right<=innerWidth+1")
  if w>=820:
   page.click('#more127',timeout=3000)
   page.click('#tray116',timeout=3000)
   page.click('#mirror116',timeout=3000)
   page.locator('body.mirror116').wait_for(state='attached',timeout=3000)
   assert page.evaluate("el('dest104').getBoundingClientRect().left>=el('title').getBoundingClientRect().right")
   page.click('#mirror116',timeout=3000)
   page.locator('body.mirror116').wait_for(state='detached',timeout=3000)
   page.click('#done116',timeout=3000)
  page.click('#dest104',timeout=3000)
  assert page.evaluate("el('query104').getBoundingClientRect().bottom<=innerHeight")
  page.click('#close104',timeout=3000)
 page.evaluate("disconnect();atHeading=-99999;phone.ts-=20000;locations107.removeDevice();atMap=0")
 page.wait_for_timeout(380)
 assert page.evaluate("position107.q.last&&!view.fix&&painted107>0")
 assert '上次位置' in page.inner_text('#source')
 page.evaluate("permit107(false,false,true)")
 page.wait_for_timeout(310)
 assert page.locator('#locate107').is_visible()
 page.evaluate("""()=>{frames.gpsLocationExternal={x:{hasFix:true,latitude:25.046,longitude:121.515,horizontalAccuracy:4,speed:0,unixTimestampMillis:Date.now()},ts:clock()};atMap=0}""")
 page.wait_for_timeout(310)
 assert page.evaluate("position107.q.source==='C4 GPS'&&!position107.q.last")
 page.evaluate("""()=>{disconnect();permit107(true,true,true);phoneFix({lat:25.046,lon:121.515,age:0,speed:9,heading:30,accuracy:5})}""")
 page.wait_for_timeout(300)
 assert page.evaluate("position107===null&&view.fix&&view.fix.heading===30")
 assert page.evaluate("locations107.choose(clock()).source==='Android GPS'")
 # A different, higher-accuracy stationary provider must not suppress a fresh driving course.
 assert page.evaluate('''()=>{
   const loc=makeLocation107(),t=clock();
   loc.add({lat:25,lon:121,speed:0,accuracy:3,ts:t},'Android 網路');
   if(loc.mode(t,null,null,true))return false;
   if(loc.rest(t,null,true))return false;
   const parked={gearShifter:'park',vEgo:0};
   if(!loc.mode(t,parked,null,false)?.parked||loc.mode(t,null,null,false))return false;
   for(const gearShifter of ['drive','neutral','reverse','unknown'])
     if(loc.mode(t,{gearShifter,vEgo:0},null,false))return false;
   if(loc.mode(t,{...parked,vEgo:7},null,true)||loc.mode(t,{gearShifter:'park'},null,false))return false;
   loc.leave();
   return loc.mode(t,parked,null,false).parked
 }''')
 # The startup screen is not selected by a stop or a temporary loss of both feeds.
 page.evaluate("phoneFix({lat:25.046,lon:121.515,speed:0,accuracy:5,age:0});atMap=0")
 page.wait_for_timeout(320)
 assert page.evaluate("!position107 && view.rest116 && bearing116(view.rest116.point)===30")
 page.evaluate("disconnect();permit107(false,false,false);atMap=0")
 page.wait_for_timeout(310)
 assert page.evaluate("!position107 && !view.fix && !view.rest116 && !view.r && perception116.request().scene && el('front116').hidden && document.body.classList.contains('drive116')")
 assert not errors,errors
 print("Stationary map, toolbar, lost signal, location permission, parked C4 fix and moving resume OK")
 b.close()
