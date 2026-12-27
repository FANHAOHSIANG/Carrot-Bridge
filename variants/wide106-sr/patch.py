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
    sub('function disconnect(){lane105.clear();','function disconnect(){reset106();lane105.clear();')
    s=s.replace('SR 103','SR 106').replace('SR103.0','SR106.0')
    sub('</script></html>' , '\n'+Path('motion.js').read_text()+'\n</script>'+Path('nav.html').read_text()+'<script>'+Path('nav.js').read_text()+'\n'+Path('lanes.js').read_text()+'\n'+Path('integration.js').read_text()+'\n'+'\n'.join(Path(f+'.js').read_text() for f in ['evidence','corridor','display'])+'</script></html>')
    Path('/tmp/new.html').write_text(s)
    return s
if __name__=='__main__':patch()
