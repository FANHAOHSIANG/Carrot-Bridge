from pathlib import Path
import re
def patch():
    s=Path('/tmp/ui.html').read_text()
    def sub(old,new):
        nonlocal s
        assert s.count(old)==1,(old,s.count(old))
        s=s.replace(old,new)
    sub('function autoLanes(flags){','function autoLanes(flags){received105=clock();')
    sub('function disconnect(){','function disconnect(){lane105.clear();received105=-Infinity;')
    sub('const roadInk=new Path2D();','if((srLight()||unified106()&&demo)&&srCamera){srInk(m)}else{const roadInk=new Path2D();')
    sub('ctx.fill(roadInk);','ctx.fill(roadInk);}')
    sub('return;frameAt=now;', 'return;frameAt=now;srCount(now);')
    sub('return {edges,labels,path,distance:hit.distance','return {edges,labels,path,align:srMotion.alignment(hit,candidates,nav,fix),distance:hit.distance')
    sub('const fromC4=c4fix(g,Date.now());',"""const fromC4=c4fix(g,Date.now());
  if(fromC4)fromC4.ts=frames.gpsLocationExternal.ts;
  """)
    sub('if(!goodFix(f)&&goodFix(fromC4))','if(goodFix(fromC4)&&(!goodFix(f)||now-f.ts>1500||fromC4.accuracy+6<f.accuracy))')
    sub('m=match(rows,fix,nav);m.atlas=sceneData(fix,nearby3d)','m=srMatch(fix,nav)')
    sub('if(!nav)m.path=[];',"""srMotion.bind(fix,source,m,r,now);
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
  if(!phone||ts>phone.ts){phone={...f,ts};atMap=0}
}""")
    sub('const path=forward(hit), visited=', 'const matched=new Set([hit.pts]);const path=forward(hit), visited=')
    sub('last=choice.e;visited.add', 'last=choice.e;matched.add(last.pts);visited.add')
    sub('return {edges,labels,path,align:', 'return {edges,labels,path,matched,align:')
    sub('const scale=zoom;', 'const scale=zoom*(unified106()&&!overhead?1.22:1);')
    sub('H*.030,W*.033','H*(unified106()?.039:.030),W*(unified106()?.041:.033)')
    sub('srCamera=camera;\n  try{if(camera)', """const folded=unified106();
  const filtered=filtered105(model,radar,now);
  const p106=showPrediction?prediction(model,demo?null:fresh('carState',800)):[];
  if(folded)scene106(m,r,camera,filtered,p106,now);
  else{
  srCamera=camera;
  try{if(camera)""")
    sub('surface(filtered105(model,radar,now));','surface(filtered);')
    sub("srCamera=null; const predicted=showPrediction?prediction(model,demo?null:fresh('carState',800)):[];","srCamera=null;} const predicted=p106;")
    sub('if(predicted.length)rainbow','if(!folded&&predicted.length)rainbow')
    sub('const drawn=[];for(const a of leads){',"""const labels106=classify106(leads,folded&&now-lastSeen106<1200?seen106:null);
    const drawn=[];for(const a of leads){""")
    sub('drawn.push(a);car(-a.yRel,a.dRel,false,a===radar.leadOne)','drawn.push(a);car(-a.yRel,a.dRel,false,a===radar.leadOne);label106(a,labels106.get(a))')
    sub('k*(ego?2.58:2.18)','k*(unified106()?(ego?1.97:1.84):(ego?2.58:2.18))')
    sub("const state=!showPrediction?'off':!predicted.length?'none':demo?'demo':'live';","const state=!showPrediction?'off':folded&&road106?.painted?(demo?'demo':'lane'):!predicted.length?'none':demo?'demo':'live';")
    sub("live:'C4 預測'", "lane:'車道示意',live:'C4 預測'")
    sub('function suspendSR(){srMotion.reset();','function suspendSR(){stop106();srMotion.reset();')
    sub('function disconnect(){lane105.clear();','function disconnect(){locations107.removeC4();reset106();lane105.clear();')
    sub('if(socket===ws){\n    socket=null;frames={};','if(socket===ws){\n    locations107.removeC4();socket=null;frames={};')
    s=s.replace('SR 103','SR 112').replace('SR103.0','SR112.0')
    sub("function boot(saved){if(validIP(saved)){ip=saved;el('ip').value=ip;connect()}else el('settings').hidden=false}", """function boot(saved){
      if(window.Bridge111){watch111()}else if(validIP(saved)){ip=saved;el('ip').value=ip;connect()}
      heartbeat107()
    }""")
    sub('function suspendSR(){stop106();','function suspendSR(){journal111("sr_close");sr108.end();if(window.Position107)Position107.pause();stop106();')
    sub('function resumeSR(){paused=false;', 'function resumeSR(){paused=false;journal111("sr_open");heartbeat107();')
    sub('const fix=goodFix(f)?f:null;',"""locate107(now,g,fromC4);
  const live107=goodFix(f)&&f.speed>=1.3;
  position107=locations107.mode(now,fresh('carState',800),currentModel(),live107);
  const fix=!position107&&goodFix(f)?f:null;""")
    sub("if(demo&&previewCity>=0){cityPreview(now);return}", """if(demo){position107=null;document.body.classList.remove('park107');parkCache107=null}
  if(demo&&previewCity>=0){cityPreview(now);return}""")
    sub("update(now);atMap=statsAt=now", "update(now);if(!demo)updatePark107(now);atMap=statsAt=now")
    sub("const camera=demo?null:srMotion.step(now);", """if(!demo&&position107){
    if(road106||lane105.info(now).active){lane105.clear();road106=null}
    el('badge105').hidden=true;
    drawPark107();return
  }
  const camera=demo?null:srMotion.step(now);""")
    sub("function phoneFix(f){\n  const ts=clock()-f.age;", """function phoneFix(f){
  const ts=clock()-f.age;
  if(!Number.isFinite(ts)||f.age<0||f.age>3200||grant107===false||!enabled107)return;""")
    sub('<div id="actions">','<div id="actions"><button id="dest104" aria-label="搜尋目的地"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="10" cy="10" r="6.8"/><path d="M15 15L21 21"/></svg><span>搜尋</span></button>')
    sub('</script></html>' , '\n'+Path('motion.js').read_text()+'\n</script>'+Path('nav.html').read_text()+'<script>'+Path('nav.js').read_text()+'\n'+Path('lanes.js').read_text()+'\n'+Path('integration.js').read_text()+'\n'+'\n'.join(Path(f+'.js').read_text() for f in ['evidence','corridor','display','location','park','traffic','sync','offline'])+'</script></html>')
    sub("const nav=now-autoAt<4500?auto:null,c=", "const external=now-autoAt<4500?auto:null;let nav=external;const c=")
    sub("if(fix){\n    const delta=cell?", """const guide108=sr108.tick(fix,position107?.q,now,external);
  if(guide108){nav=guide108.nav;r=guide108.line}
  if(fix){
    const delta=cell?""")
    sub("r=route(c,fix,nav);", "if(!guide108)r=route(c,fix,nav);")
    sub("showLanes(nav&&now-autoAt", "showLanes(!guide108&&nav&&now-autoAt")
    sub("gauges(nav,fresh('carState',800),c,", "gauges(nav,fresh('carState',800),guide108?null:c,")
    sub("const mode=!nav&&fix?", "const mode=guide108?guide108.status:!nav&&fix?")
    sub("const action=nav?direction(nav.icon):'',after=", "const action=nav?.action||(nav?direction(nav.icon):''),after=")
    sub("if(!demo)updatePark107(now);", "if(!demo){updatePark107(now);sr108.caption()}")
    sub("function setDemo(on){srMotion", "function setDemo(on){if(on)sr108.end();srMotion")
    sub("el('disconnect').onclick=()=>{ip=", "el('disconnect').onclick=()=>{window.Bridge111?.stop();sr108.end();ip=")
    sub("ip=a;Local.save(ip);", "if(ip!==a)sr108.end();ip=a;Local.save(ip);window.Bridge111?.retry(a);")
    sub("srCamera=null;} const predicted=p106;", "srCamera=null;} const predicted=p106;")
    Path('/tmp/new.html').write_text(s)
    return s
if __name__=='__main__':patch()
