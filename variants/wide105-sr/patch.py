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
    sub('const roadInk=new Path2D();','if(srLight()&&srCamera){srInk(m)}else{const roadInk=new Path2D();')
    sub('ctx.fill(roadInk);','ctx.fill(roadInk);}')
    sub('return;frameAt=now;', 'return;frameAt=now;srCount(now);')
    sub('return {edges,labels,path,distance:hit.distance','return {edges,labels,path,align:srMotion.alignment(hit,candidates,nav,fix),distance:hit.distance')
    sub('const fromC4=c4fix(g,Date.now());',"""const fromC4=c4fix(g,Date.now());
  if(fromC4)fromC4.ts=frames.gpsLocationExternal.ts;
  """)
    sub('if(!goodFix(f)&&goodFix(fromC4))','if(goodFix(fromC4)&&(!goodFix(f)||now-f.ts>1500||fromC4.accuracy+6<f.accuracy))')
    sub('m=match(rows,fix,nav);m.atlas=sceneData(fix,nearby3d)','m=srMatch(fix,nav)')
    sub('if(!nav)m.path=[];',"""srMotion.bind(fix,source,m,r,now);
  if(!nav)m.path=[];""")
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
    sub('</script></html>', '\n'+Path('motion.js').read_text()+'\n</script>'+Path('nav.html').read_text()+'<script>'+Path('nav.js').read_text()+'\n'+Path('lanes.js').read_text()+'\n'+Path('integration.js').read_text()+'</script></html>')
    Path('/tmp/new.html').write_text(s)
    return s
if __name__=='__main__':patch()
