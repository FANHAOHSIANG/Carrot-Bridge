// No map requests and no outputs to the vehicle. The user's right map is untouched.
// Read the same immutable generation as SR roads, once at page startup.
function selectedTunnel124(){
  try{const raw=window.Places?.tunnelData124?.();
    if(raw){const geo=JSON.parse(raw);if(Array.isArray(geo.roads)&&geo.roads.length&&Array.isArray(geo.exits))return createTunnel124(geo)}
  }catch(_){}
  return createTunnel124(twGeo124)
}
const portal124=selectedTunnel124();
let active124=null,light124=null;
const vision124=new Map();
function clear124(){
 portal124.reset();active124=light124=null;vision124.clear();roadObjects124.clear()
}
function onDetector124(d,at){
 if(!Number.isFinite(at)||!Number.isInteger(d.src)||!d.engine124)return;
 roadObjects124.push(d,at);
 const wide=d.src===1||d.src===2;
 if(!wide)light124={at,value:d.luma124};
 const candidates=d.boxes.filter(a=>Array.isArray(a)&&a.length>=8&&a.slice(0,8).every(Number.isFinite)&&a[7]>=2&&a[4]>=.48&&a[4]<=1&&a[2]-a[0]>=4&&a[3]-a[1]>=8);
 vision124.set(wide,{at,src:d.src,boxes:candidates});
}
function localHints124(leads,now,hints){
 // Never use pixel size as an independent range estimate.
 for(const [wide,entry] of [...vision124].sort((a,b)=>Number(b[0])-Number(a[0]))){
   if(now-entry.at>=1050||now<entry.at)continue;
   const boxes=entry.boxes.map(([l,t,r,b,p,id,track,hits,lit])=>({x:(l+r)/2,w:r-l,b,id,track,lit,label:['行人','單車','汽車','機車',null,'巴士',null,'貨車'][id]}));
   if(!wide&&entry.src===0)continue;
   const eligible=leads.filter(a=>wide?a.dRel<=14:true);
   const image={boxes,rgb:true,focal124:wide?132:353};
   for(const [a,name] of classify106(eligible,image))if(!hints.has(a))hints.set(a,name)
 }
}
function isRed124(x,z,now){
 for(const [wide,entry] of vision124){
   if(now-entry.at>820||now<entry.at||wide&&z>15)continue;
   const focal=wide?132:353;
   const px=208+x*focal/(z+1.5);
   const candidates=entry.boxes.filter(b=>b[8]&&Math.abs((b[0]+b[2])/2-px)<Math.max(6,(b[2]-b[0])*.35)&&
     Math.abs(Math.log((b[2]-b[0])*(z+1.5)/((b[5]===2?1.86:2.5)*focal)))<.48);
   if(candidates.length===1)return true
 }
 return false
}
function start124(now,route){
 const cs=fresh('carState',650);
 if(demo||paused||overhead||document.hidden||srPrefs.lanes113===false||!unified106()||!cs){
   active124=null;portal124.reset();return
 }
 active124=portal124.step(now,view.fix,cs,light124&&now-light124.at<1000?light124.value:null,route?.path);
}
function paint124(pred){
 let s=active124;if(!s||s.mix<=0)return;
 const mid=z=>{
  if(z<=0||!pred?.length)return 0;
  let last=[0,0];
  for(let p of pred){
    if(p[1]>=z)return Math.max(-12,Math.min(12,last[0]+(p[0]-last[0])*(z-last[1])/Math.max(.01,p[1]-last[1])));
    last=p
  }
  return Math.max(-12,Math.min(12,last[0]))
 };
 const lens=optics124(W,H,s,mid);
 shell124(ctx,W,H,s,lens);
}
const style124=el('style124');
function refresh124(){style124.textContent='路徑 · '+(srPrefs.ice124?'冰藍':'彩虹')}
style124.onclick=()=>{srPrefs.ice124=!srPrefs.ice124;refresh124();window.Places?.save(JSON.stringify(srPrefs))};refresh124();
