from version import VERSION
from pathlib import Path
import re
def patch():
    s=Path('/tmp/ui.html').read_text()
    def sub(old,new):
        nonlocal s
        assert s.count(old)==1,(old,s.count(old))
        s=s.replace(old,new)
    sub("connect-src ws:;", "connect-src ws:; img-src data:;")
    sub('<button id="setup"', '<button id="frontButton116" aria-controls="front116" aria-pressed="false">前鏡頭</button><button id="setup"')
    sub('<script>const schema=', '<script>'+Path('webview126.js').read_text()+'\nconst schema=')
    # The new projector owns validation and coordinates for both SR and the split map.
    sub(s[s.index('function route(c,fix,nav){'):s.index('function validIP(s){')], '')
    sub('const n=text?JSON.parse(text):null;', 'const n=text?JSON.parse(text):null;if(n||auto)autoSeen116=true;')
    sub('function autoLanes(flags){','function autoLanes(flags){received105=clock();')
    sub('function disconnect(){','function disconnect(){lane105.clear();received105=-Infinity;')
    sub("el('leave').onclick=()=>{disconnect();", "el('leave').onclick=()=>{locations107.leave();lastBearing116=null;sr108.suspend119();disconnect();")
    sub('const roadInk=new Path2D();','if((srLight()||unified106()&&demo)&&srCamera){srInk(m)}else{const roadInk=new Path2D();')
    sub('ctx.fill(roadInk);','ctx.fill(roadInk);}')
    sub('return;frameAt=now;', 'return;frameAt=now;srCount(now);')
    sub('return {edges,labels,path,distance:hit.distance','return {edges,labels,path,align:srMotion.alignment(hit,candidates,nav,fix),distance:hit.distance')
    sub("g=fresh('gpsLocationExternal',2300);", """g=receiver116.fix(now,fresh('gpsLocationExternal',2300),frames.gpsLocationExternal?.ts);""")
    sub('const fromC4=c4fix(g,Date.now());', """const fromC4=c4fix(g);
  if(fromC4){
   const stamp=g.unixTimestampMillis;
   if(!gpsStamp113||gpsStamp113.time!==stamp)gpsStamp113={time:stamp,ts:g.ts};
   fromC4.ts=gpsStamp113.ts
  }""")
    # The paired C4 receiver reports monotonic age; compact packets use wall time in receiver116.
    sub('function c4fix(g,wall){','function c4fix(g){')
    sub('!(Math.abs(wall-g.unixTimestampMillis)<4000)||','')
    sub('!(g.bearingAccuracyDeg<40)', '!(g.bearingAccuracyDeg>0&&g.bearingAccuracyDeg<=25)')
    sub("if(!goodFix(f)&&goodFix(fromC4)){f=fromC4;source='C4 GPS'}", """const selection113=tracker.choose(f,fromC4,now,fresh('carState',650),fresh('livePose',300));
  if(selection113){f=selection113.fix;source=selection113.source}
  else if(goodFix(f))f=null;""")
    sub('function update(now){','let gpsStamp113=null;function update(now){diary114(now);')
    sub("gpsLocationExternal,carState'", "gpsLocationExternal,carState,livePose,deviceState'")
    sub("function unpack(buf){", """{
  // The compact reader has no i8 type. Skip two unused one-byte fields
  // with its one-byte boolean reader. Only started is consumed by SR.
  schema[3]=['deviceState',[['_skipMemory','bool'],['freeSpacePercent','f32'],['cpuTempC','f32_list'],['_skipType','bool'],['started','bool']]];
  const xyz=['struct',['x','y','z','xStd','yStd','zStd','valid'].map(k=>[k,k==='valid'?'bool':'f32'])];
  schema[20]=['livePose',[...['orientationNED','velocityDevice','accelerationDevice','angularVelocityDevice'].map(k=>[k,xyz]),
    ['inputsOK','bool'],['posenetOK','bool'],['sensorsOK','bool'],['timestamp','u64']]];
}
function unpack(buf){""")
    sub('m=match(rows,fix,nav);m.atlas=sceneData(fix,nearby3d)','m=srMatch(fix,nav)')
    sub('if(!nav)m.path=[];',"""if(nav?.fromC4&&!r)nav=null;
  const speed113=fresh('carState',650)?.vEgo;
  srMotion.bind(fix&&speed113>=0&&speed113<=65?{...fix,speed:speed113}:fix,source,m,r,now);
  m.corridor=m.path; if(!nav)m.path=[];""")
    sub('function suspendSR(){','function suspendSR(){srMotion.reset();')
    sub('function setDemo(on){','function setDemo(on){srMotion.reset();')
    sub("'附近建物 '+","laneStatus105(), srMotion.status()+' · '+srFps+' FPS', '附近建物 '+")
    sub('function project(x,z){',"""function project(x,z){
  if(srCamera){
    let {x:u,z:v,c,s}=srCamera,a=x-u,b=z-v;
    x=a*c-b*s;z=a*s+b*c
  }""")
    sub('roads(m);surface(model);',"""const camera=demo?null:srMotion.step(now);
  srCamera=camera;
  try{if(camera)paintMap(m);else roads(m)}finally{srCamera=null}
  surface(filtered105(model,radar,now));
  srCamera=camera;""")
    sub('const predicted=showPrediction?', 'srCamera=null; const predicted=showPrediction?')
    sub('let d=Math.min(2,devicePixelRatio);','let d=srLight()?1:Math.min(2,devicePixelRatio);')
    sub('if(W!==innerWidth||H!==innerHeight){','if(W!==innerWidth||H!==innerHeight||cv.dataset.lite!==String(srLight())){cv.dataset.lite=String(srLight());')
    sub('function phoneFix(f){phone={...f,ts:clock()-f.age}}',"""function phoneFix(f){
  const ts=clock()-f.age;
  if(!phone||ts>phone.ts+8||ts>=phone.ts-8&&goodFix(f)&&!goodFix(phone)){phone={...f,ts};atMap=0}
}""")
    sub('const path=forward(hit), visited=', 'let turn116=null;const matched=new Set([hit.pts]);const path=forward(hit), visited=')
    sub('last=choice.e;visited.add', 'if(choice.guided&&turn116==null)turn116=lengthOf(path);last=choice.e;matched.add(last.pts);visited.add')
    sub('return {edges,labels,path,align:', 'return {edges,labels,path,matched,turn116,align:')
    sub('const scale=zoom;', 'const scale=zoom*(unified106()&&!overhead?1.22:1);')
    sub('H*.030,W*.033','H*(unified106()?.039:.030),W*(unified106()?.041:.033)')
    sub('srCamera=camera;\n  try{if(camera)', """const simple113=!demo&&srPrefs.lanes113!==true;
  document.body.classList.toggle('simple113',simple113);
  const folded=simple113||unified106();
  const filtered=simple113?null:filtered105(model,radar,now);
  const p106=!simple113&&showPrediction?prediction(model,demo?null:fresh('carState',800)):[];
  if(simple113)mapOnly113(m,r,camera);else if(folded)scene106(m,r,camera,filtered,p106,now);
  else{
  srCamera=camera;
  try{if(camera)""")
    sub('surface(filtered105(model,radar,now));','surface(filtered);')
    sub("srCamera=null; const predicted=showPrediction?prediction(model,demo?null:fresh('carState',800)):[];","srCamera=null;} const predicted=p106;")
    sub("if(i&&(dz>25||Math.abs(x-px)>dz*1.25+.45))return [];", """if(i&&dz>25)return [];
    if(i&&Math.abs(x-px)>dz*1.25+.45){
      // A smooth bend can point outside the forward display. End the ribbon
      // at the last accepted point rather than discarding the near field.
      const previous=out.at(-2);
      if(!previous||out.length<4||pz<6||dz<=0)return [];
      const turn=Math.atan2(x-px,dz)-Math.atan2(px-previous[0],pz-previous[1]);
      if(Math.abs(turn)>.25)return [];
      break
    }""")
    sub('if(predicted.length)rainbow','if(!folded&&predicted.length)rainbow')
    sub('const drawn=[];for(const a of leads){',"""const labels106=classify106(leads,folded&&now-lastSeen106<1200?seen106:null);
    const visible114=demo?leads:sides114.select(leads,radar.leadOne,labels106,frames.radarState?.ts,fresh('carState',650)?.vEgo);
    const drawn=[];for(const a of visible114){""")
    sub('drawn.push(a);car(-a.yRel,a.dRel,false,a===radar.leadOne)',
        'drawn.push(a);targets116.push(a);if(labels106.has(a))types123.set(a,labels106.get(a))')
    sub(s[s.index('function car(x,z,ego,lead=false){'):s.index('function paintMap(m){')],
        Path('models123.js').read_text()+'\n')
    sub("const state=!showPrediction?'off':!predicted.length?'none':demo?'demo':'live';","const state=!showPrediction?'off':folded&&road106?.painted?(demo?'demo':'lane'):!predicted.length?'none':demo?'demo':'live';")
    sub("live:'C4 預測'", "lane:'車道示意',live:'C4 預測'")
    sub('function suspendSR(){srMotion.reset();','function suspendSR(){stop106();srMotion.reset();')
    sub('function disconnect(){lane105.clear();','function disconnect(){front116.close();receiver116.close();route116.clear();sides114.reset();tracker.reset();gpsStamp113=null;locations107.removeC4();reset106();lane105.clear();')
    sub('if(socket===ws){\n    socket=null;frames={};','if(socket===ws){\n    front116.close();receiver116.close();route116.clear();tracker.reset();gpsStamp113=null;locations107.removeC4();socket=null;frames={};')
    s=s.replace('SR 103',f'SR {VERSION}').replace('SR103.0',f'SR{VERSION}.0')
    sub("function boot(saved){if(validIP(saved)){ip=saved;el('ip').value=ip;connect()}else el('settings').hidden=false}", """function boot(saved){
      if(window.Bridge111){watch111()}else if(validIP(saved)){ip=saved;el('ip').value=ip;connect()}
      heartbeat107()
    }""")
    sub('function suspendSR(){stop106();','function suspendSR(){journal111("sr_close");sr108.suspend119();if(window.Position107)Position107.pause();stop106();')
    sub('function resumeSR(){paused=false;', 'function resumeSR(){paused=false;journal111("sr_open");sr108.restore119();heartbeat107();')
    sub('const fix=goodFix(f)?f:null;',"""locate107(now,g,fromC4);
  const live107=goodFix(f)&&f.speed>=1.3;
  const vehicle116=fresh('carState',800);
  position107=locations107.mode(now,vehicle116,currentModel(),live107);
  const rest116=position107?null:locations107.rest(now,vehicle116,live107);
  const stopped116=Math.abs(vehicle116?.vEgo)<.2;
  const raw113=!position107&&!stopped116&&!rest116&&goodFix(f)?f:null;
  const fix=raw113&&selection113?{...raw113,heading:selection113.displayHeading}:raw113||rest116?.plot||null;
  if(rest116)source=rest116.point.source;""")
    sub("if(demo&&previewCity>=0){cityPreview(now);return}", """if(demo){position107=null;document.body.classList.remove('park107');parkCache107=null}
  if(demo&&previewCity>=0){cityPreview(now);return}""")
    sub("update(now);atMap=statsAt=now", "update(now);if(!demo)updatePark107(now);atMap=statsAt=now")
    sub("const camera=demo?null:srMotion.step(now);", """if(!demo&&showPark107()){
    if(road106||lane105.info(now).active){lane105.clear();road106=null}
    el('badge105').hidden=true;
    drawPark107();return
  }
  const camera=demo?null:srMotion.step(now);""")
    sub("function phoneFix(f){\n  const ts=clock()-f.age;", """function phoneFix(f){
  const ts=clock()-f.age;
  if(!Number.isFinite(ts)||f.age<0||f.age>3200||grant107===false||!enabled107)return;""")
    sub('<div id="actions">','<div id="actions"><button id="dest104" aria-label="搜尋目的地"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="10" cy="10" r="6.8"/><path d="M15 15L21 21"/></svg><span>搜尋</span></button>')
    # A WebView can paint between the two scripts while parsing the page.
    # Start after the dashboard, trip log and update callbacks have registered.
    sub('\nrequestAnimationFrame(render);\n</script>', '\n</script>')
    sub('</script></html>' , '\n'+Path('motion.js').read_text()+'\n</script>'+Path('nav.html').read_text()+Path('dashboard116.html').read_text()+'<script>'+Path('search116.js').read_text()+'\n'+Path('nav.js').read_text()+'\n'+Path('lanes.js').read_text()+'\n'+Path('integration.js').read_text()+'\n'+'\n'.join(Path(f+'.js').read_text() for f in ['navigation116','scene114','evidence','corridor','display','location','park','traffic','sync','offline','fusion113','settings113','front116','perception116','speedAlerts116','dashboard116','updates116','map_ui124'])+'\nrequestAnimationFrame(render);\n</script></html>')
    sub("folded&&road106?.painted?", "folded&&road106?.wait?'wait':folded&&road106?.painted?")
    sub("lane:'車道示意'", "wait:'近端車道示意',lane:'車道示意'")
    # Patch only this generated variant. 106 uses the same base detector.
    sub('if(!labels[id]||p<.48', 'if(!Number.isInteger(id)||![l,t,r,b,p].every(Number.isFinite)||t<0||p>1||!labels[id]||p<.48')
    sub('if(boxes.some(o=>Math.max(0,Math.min(o.r,r)', """const heavy=i=>i===2||i===5||i===7;
   if(boxes.some(o=>(id===o.id||heavy(id)&&heavy(o.id))&&Math.max(0,Math.min(o.r,r)""")
    sub('const boxes=b.boxes.filter(o=>a.boxes.some(p=>p.id===o.id&&Math.abs(o.x-p.x)<Math.max(25,o.w)&&Math.abs(o.b-p.b)<45));', """const used=new Set(),boxes=[];
 for(const o of b.boxes){
   let best=null,cost=Infinity;
   for(const p of a.boxes){
     if(used.has(p)||p.id!==o.id||o.area<p.area*.4||o.area>p.area*2.5)continue;
     const x=Math.abs(o.x-p.x)/Math.max(12,Math.min(40,(o.w+p.w)*.45));
     const y=Math.abs(o.b-p.b)/Math.max(10,Math.min(40,(o.b-o.t+p.b-p.t)*.3));
     if(x<1&&y<1&&x+y<cost){best=p;cost=x+y}
   }
   if(best){used.add(best);boxes.push(o)}
 }""")
    # At walking speed a valid forward prediction can end short of the
    # normal 6 m grid. Keep a short measured line, never a held trajectory.
    sub('return out.length>=3&&pz>=5?out:[];', """const slow=car?.gearShifter==='drive'&&car.vEgo>=0&&car.vEgo<4;
  return out.length>=3&&pz>=(slow?4:5)?out:[];""")
    sub("for(let z=0;z<=42;z+=2)if(!add(sample(line,z),z,'path'))break",
        "const step=line.x.at(-1)<6?1:2;for(let z=0;z<=42;z+=step)if(!add(sample(line,z),z,'path'))break")
    sub("const nav=now-autoAt<4500?auto:null,c=", "const external=now-autoAt<4500?auto:null;let nav=external;const c=")
    sub("if(fix){\n    const delta=cell?", """const guide108=sr108.tick(raw113,position107?.q||rest116?.point,now,external,fix);
  if(!guide108&&!nav&&!sr108.active)nav=c4Cue116(c||fresh('carrotNavi',2600));
  if(guide108||!nav||!fix)route116.clear();
  if(guide108){nav=guide108.nav;r=guide108.line}
  if(fix){
    const delta=cell?""")
    sub("r=route(c,fix,nav);", "if(!guide108)r=route116.read(c,fix,nav,now,frames.carrotNavi?.ts,m);")
    sub("showLanes(nav&&now-autoAt", "showLanes(!guide108&&nav&&now-autoAt")
    sub("gauges(nav,fresh('carState',800),c,", "gauges(nav,fresh('carState',800),guide108?null:c,")
    # An active guidance session may have no current manoeuvre or drawable geometry.
    sub("el('maneuver').textContent=nav?nav.road||'高德導航':'自由行駛';", """const pending116=!nav&&!guide108&&c?.connected&&c.sessionId&&c.navigationStatus?.guidanceActive&&
     !c.navigationStatus.offRoute&&c.navigationStatus.routePresent;
  el('maneuver').textContent=nav?nav.road||'高德導航':pending116?'等待引導線':'自由行駛';""")
    sub("const mode=!nav&&fix?", "const mode=guide108?guide108.status:pending116?'C4 導航中 · 等待引導線':!nav&&fix?")
    sub("r?'C4 導航線 · 位置已匹配'", "r?.held?'C4 導航線 · 等待更新':r&&r.distance>=10?'路線偏差較大':r?'C4 導航線 · 位置已匹配'")
    sub("const action=nav?direction(nav.icon):'',after=", "const action=nav?.action||(nav?direction(nav.icon):''),after=")
    sub("if(!demo)updatePark107(now);", "if(!demo){updatePark107(now);sr108.caption()}")
    sub("function setDemo(on){srMotion", "function setDemo(on){if(on)sr108.end();srMotion")
    sub("el('disconnect').onclick=()=>{ip=", "el('disconnect').onclick=()=>{window.Bridge111?.stop();sr108.end();ip=")
    sub("ip=a;Local.save(ip);", "if(ip!==a)sr108.end();ip=a;Local.save(ip);window.Bridge111?.retry(a);")
    sub("srCamera=null;} const predicted=p106;", "srCamera=null;} const predicted=p106;")
    sub("const target=socket?.readyState===1&&validIP(ip)?ip:'';", "const target=socket?.readyState===1&&validIP(ip)&&(!window.Bridge111||Bridge111.status()==='verified'&&Bridge111.address()===ip)?ip:'';")
    sub("offset=lastMatch?lastMatch.x:0;", """const routeFoot=r?.path?.[0];
   const next=r?.path?.find(p=>p[1]>5||Math.abs(p[0])>8);
   const course=next&&routeFoot?Math.abs(Math.atan2(next[0]-routeFoot[0],next[1]-routeFoot[1])):Infinity;
   const supported=routeFoot&&r.distance<=6&&f.accuracy<=12&&Math.abs(routeFoot[1])<2.5&&course<.41&&
     Math.abs(routeFoot[0])<=Math.min(5,f.accuracy+1)&&
     (a?Math.abs(a.x-routeFoot[0])<2.5:Math.abs(routeFoot[0])<=2.5);
   if(r&&!supported||!r&&Math.abs(lastMatch?.x)>Math.min(5,f.accuracy+1))lastMatch=null;
   offset=supported?routeFoot[0]:lastMatch?lastMatch.x:0;
   if(now-(bind.log114??-Infinity)>5000){
     journal111(supported?'route_align':lastMatch?'road_align':'raw_fix',{accuracy_m:f.accuracy,lateral_m:r?.distance,gap_m:Math.abs(offset)});
     bind.log114=now
   }""")
    sub("aim=lastMatch?lastMatch.angle*.32:0;", "aim=lastMatch&&Math.abs(lastMatch.angle)<16?lastMatch.angle*.18:0;")
    sub("if(!n||!auto||n.gen!==auto.gen||clock()-autoAt>4500){","if(!n||!auto||n.gen!==auto.gen||clock()-autoAt>4500){route116.clear();")
    sub("Math.min(1.05,Math.max(0,(now-stamp)*.001))","Math.min(1.8,Math.max(0,(now-stamp)*.001))")
    sub("+(fix?source:'等待方向')", "+(fix?source+' ±'+Math.round(fix.accuracy)+' m'+(r?.held?' · 路線暫存':''):'等待方向')")
    sub("'高德 10001　'+(nav?", "'高德 10001　'+(nav?.fromC4?'C4 引導':nav?")
    sub('speed?.155:.4','speed?.093:.4')
    # The two views have independent projections. The parked map stays full width.
    sub('<button id="frontButton116"', '<button id="tray116" aria-expanded="false">版面</button><button id="frontButton116"')
    sub('<span id="gear">', '<span id="cruise116">定速<b id="set116">—</b></span><span id="gapLabel121">跟車<b id="gap116">—</b></span><span id="mode116" title="C4 橫向控制來源" hidden></span><span id="gear">')
    sub('<small>km/h</small></div>', '<small>km/h</small><div id="range116">前車 <b id="leadSpeed121">—</b><b id="lead116">—</b></div></div>')
    sub('<small id="remainTime">','<small>行程時間</small><span id="time116">—</span></div><div><small id="remainTime">')
    sub('  if(W!==innerWidth||H!==innerHeight', """  const gearSample116=fresh('carState',800);
  const toPark116=gearSample116?.gearShifter==='park'&&Math.abs(gearSample116.vEgo)<.7;
  const s116=frames.carrotNavi?.x;
  const withdrawn116=view.r&&!sr108.active&&s116&&(!s116.connected||!s116.navigationStatus?.guidanceActive||
    s116.navigationStatus.offRoute||s116.navigationStatus.routePresent===false);
  if(now-statsAt>200||!atMap||!demo&&(!!position107?.parked!==toPark116||withdrawn116)){update(now);if(!demo){updatePark107(now);sr108.caption()}atMap=statsAt=now}
  const driveWidth116=dashboard116.layout();
  // Park returns before the driving scene is drawn. Always retire the speech session.
  if(showPark107()||demo)speedAlerts116.tick(now,null);
  if(W!==driveWidth116||H!==innerHeight""")
    sub('W=innerWidth;H=innerHeight;', 'W=driveWidth116;H=innerHeight;')
    sub('  if(now-statsAt>200||!atMap){update(now);if(!demo){updatePark107(now);sr108.caption()}atMap=statsAt=now}\n  const {m,r}=view', '  const {m,r}=view')
    # Keep a still-current Amap broadcast on brief interruptions. Neither the
    # monotonic timestamp nor the wall-clock deadline is renewed on resume.
    sub("lanes='';auto=null;disconnect();","lanes='';disconnect();")
    sub('auto=null,autoAt=0,','auto=null,autoAt=0,autoWall119=0,')
    sub('auto=n;autoAt=clock()-age;', 'auto=n;autoAt=clock()-age;autoWall119=Date.now()-age;')
    sub('paused=false;journal111("sr_open");','paused=false;if(auto&&(clock()-autoAt>=4500||Date.now()-autoWall119>=4500||Date.now()<autoWall119))auto=null;journal111("sr_open");')
    sub('function suspendSR(){','function suspendSR(){speedAlerts116.stop();')
    sub('  if(radar&&showCars){', """  const data116=perception116.read(now),targets116=[],types123=new Map();
  dashboard116.frame(now,data116,radar);
  perception116.paintSpace(data116,radar);
  if(radar&&showCars){""")
    sub('  car(0,0,true);','  perception116.actors(scene124(data116,now),targets116,radar?.leadOne,types123);\n  models123.draw("ego",0,0);')
    sub('function label106(a,label){','function label106(a,label,roof){')
    sub('ctx.fillRect(x-width/2,y-3*k-16,width,19);','const base=Number.isFinite(roof)?roof-5:y-3*k;ctx.fillRect(x-width/2,base-16,width,19);')
    sub('ctx.fillText(label,x,y-3*k-2)','ctx.fillText(label,x,base-2)')
    sub(f'SR {VERSION} · ©', f'SR {VERSION} 測試 · ©')
    sub('view={fix,m,r,nav};','view={fix,m,r,nav,rest116};')
    # Omit whole-line JS comments from the embedded asset, keeping line breaks.
    s=re.sub(r'(?m)^[ \t]*//[^\n]*$', '', s)
    import json
    geo=Path("local124/tw124.json").read_text()
    assert json.loads(geo)['roads'] and '<' not in geo
    sub('let seen106=',Path("tunnel124.js").read_text()+'\nconst twGeo124='+geo+';\n'+Path('roadObjects124.js').read_text()+'\n'+Path('bridge124.js').read_text()+'\n'+Path('enhance125.js').read_text()+'\n'+Path('fusion125.js').read_text()+'\nlet seen106=')
    sub('const simple113=!demo','start124(now,r);const simple113=!demo')
    sub('function project(x,z){','function project(x,z){const raw124=projectRaw124(x,z);if(!active124||srCamera)return raw124;const lens=optics124(W,H,active124)(x,0,z);return raw124.map((v,i)=>v+(lens[i]-v)*active124.mix)}function projectRaw124(x,z){')
    sub('const data116=perception116.read(now)', 'if(blend125)fusion125.reveal();else paint124(p106);const data116=perception116.read(now)')
    sub('const visible114=demo?', 'if(!demo)localHints124(leads,now,labels106);const visible114=demo?')
    sub('const labels106=classify106(leads,folded&&now-lastSeen106<1200?seen106:null);', 'const labels106=new Map();')
    sub('const focal=seen.rgb?204:465;', 'const focal=seen.focal124||(seen.rgb?204:465);')
    sub('models123.draw("ego",0,0);','models123.draw("ego",0,0);if(active124)badge124(ctx,W,H,active124);')
    sub('function suspendSR(){','function suspendSR(){clear124();')
    sub('function disconnect(){','function disconnect(){clear124();')
    sub("  ['#ef506f',","  (srPrefs.ice124?['#0673ff','#178aff','#34bdff','#4bdcff','#5decff','#88f7ff','#d2ffff','#64d8ff']:['#ef506f',")
    sub("'#ed61e9'].forEach","'#ed61e9']).forEach")
    sub("if(simple113)mapOnly113(m,r,camera);", "enhance125.start(now,p106);const blend125=fusion125.begin(now,model);if(simple113)mapOnly113(m,r,camera);")
    sub('if(active124)badge124(ctx,W,H,active124);','if(blend125)fusion125.finish();else if(active124)badge124(ctx,W,H,active124);')
    sub('function suspendSR(){','function suspendSR(){enhance125.reset();fusion125.release();')
    sub('function disconnect(){','function disconnect(){enhance125.reset();fusion125.release();')
    sub('const portrait=W<610&&H>W;', 'if(enhance125.active()&&!overhead)return fusion125.project(x,z,enhance125.project3(x,z));const portrait=W<610&&H>W;')
    Path('/tmp/new.html').write_text(s)
    return s
if __name__=='__main__':patch()
