// Only the visualization consumes this tracker. Never feed filtered data back to C4.
function sideTracker114(){
 let tracks=[],stamp=-1,logged=-Infinity;
 function reset(){tracks=[];stamp=-1}
 function select(leads,primary,labels,ts,ego){
  if(!Number.isFinite(ts))return [];
  if(ts<stamp||ts-stamp>450)reset();
  const next=[],chosen=[],used=new Set();
  for(const p of leads){
   if(!Number.isFinite(p.dRel+p.yRel)||Math.abs(p.yRel)>15)continue;
   const cls=labels.get(p);
   if(cls==='單車'||cls==='機車'||cls==='行人')continue;
   const center=Math.abs(p.yRel)<1.65&&(!Number.isFinite(p.dPath)||Math.abs(p.dPath)<1.9);
   if(center&&(p===primary||p.modelProb>=.75)){chosen.push(p);continue}
   const id=p.radarTrackId,rel=Number.isFinite(p.vRel)?p.vRel:0;
   let best=null,cost=Infinity;
   for(const t of tracks){
    if(used.has(t)||id>0&&t.id>0&&id!==t.id)continue;
    const d=Math.abs(t.z+t.rel*(ts-t.last)*.001-p.dRel),x=Math.abs(t.x-p.yRel);
    if(x<.85&&d<2.4&&d+2*x<cost){cost=d+2*x;best=t}
   }
   if(best)used.add(best);
   const abs=Number.isFinite(p.vLead)?p.vLead:Number.isFinite(ego)&&Number.isFinite(p.vRel)?ego+rel:NaN;
   const moving=Math.abs(abs)>2&&Math.abs(abs)<75&&(!Number.isFinite(ego)||!Number.isFinite(p.vRel)||Math.abs(ego+rel-abs)<4);
   const image=['汽車','巴士','貨車'].includes(cls);
   const reliable=image||p.modelProb>=.75;
   const ok=reliable||moving&&p.radar===true&&id>=0;
   const t={x:p.yRel,z:p.dRel,rel,id,last:ts,since:ok&&best?.ok?best.since:ts,ok,
     n:ok?(best?.n||0)+Number(ts!==best?.last):0};
   next.push(t);
   if(t.n>=3&&ts-t.since>=(reliable?250:500))chosen.push(p)
  }
  if(stamp!==ts){stamp=ts;tracks=next}
  if(ts-logged>=5000){
   window.Bridge111?.objects?.(leads.length,chosen.length,labels.size);logged=ts
  }
  return chosen
 }
 return {select,reset}
}
const sides114=sideTracker114();
let deviceStamp114=-1;
function diary114(now){
 if(demo||paused||!window.Bridge111?.trip)return;
 const state=fresh('deviceState',3500),stamp=frames.deviceState?.ts;
 if(typeof state?.started!=='boolean'||!Number.isFinite(stamp)||deviceStamp114===stamp)return;
 deviceStamp114=stamp;
 Bridge111.trip(state.started)
}
// The blue route follows real map vertices. Ease out of the measured centre on a
// straight section and release it immediately at a fork. Never bend the rainbow.
function underlay114(path,camera,road){
 if(!camera||!path?.length)return null;
 const line=[];
 let length=0;
 for(const [x,z] of path){
  const u=x-camera.x,v=z-camera.z;
  const p={x:u*camera.c-v*camera.s,z:u*camera.s+v*camera.c};
  if(!Number.isFinite(p.x+p.z))return null;
  const last=line.at(-1);
  if(last){
   const d=Math.hypot(p.x-last.x,p.z-last.z);
   if(d<.05)continue;
   if(d>450)break;
   length+=d
  }
  line.push({...p,d:length});
  if(length>235)break
 }
 if(line.length<2)return null;
 const first=line[0],skip=Math.max(0,Math.min(35,-first.z));
 if(Math.abs(first.x)>8||first.z>7||first.z< -36)return null;
 const pts=[];
 let idx=1,limit=road.end;
 for(const p of line){
  const a=line[idx-1],b=line[idx];
  if(!b)break;
  const n=Math.ceil((b.d-a.d)/1.5);
  for(let k=0;k<n;k++){
   const f=k/n,d=a.d+(b.d-a.d)*f-skip;
   if(d<0||d>190)continue;
   pts.push({x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,d})
  }
  idx++
 }
 const last=line.at(-1);
 if(last.d-skip<=190)pts.push({...last,d:last.d-skip});
 if(pts.length<2)return null;
 const near=road.nodes.filter(p=>p.d>=0);
 let i=1;
 const x0=pts[0].x;
 for(const p of pts){
  while(i<near.length-1&&near[i].d<p.d)i++;
  const a=near[i-1],b=near[i];
  if(!b||p.d>limit)break;
  const t=(p.d-a.d)/(b.d-a.d);
  const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
  if(Math.hypot(p.x-x0-x,p.z-z)>2.1||Math.abs(x0)>3.5){limit=Math.max(0,p.d-3);break}
  p.cx=x;p.cz=z
 }
 for(const p of pts){
  if(p.cx==null)continue;
  const k=Math.max(0,Math.min(1,(limit-p.d)/8));
  p.x+=(p.cx-p.x)*k;p.z+=(p.cz-p.z)*k
 }
 if(Math.hypot(pts[0].x,pts[0].z)<3)pts.unshift({x:0,z:-1,d:-1});
 return {pts,limit}
}
function drawBlue114(pts){
 ctx.save();ctx.lineCap='round';
 for(let i=1;i<pts.length;i++){
  const a=project(pts[i-1].x,pts[i-1].z),b=project(pts[i].x,pts[i].z);
  if(!Number.isFinite(a[0]+a[1]+b[0]+b[1])||Math.min(a[1],b[1])>H+50)continue;
  ctx.lineWidth=Math.max(3,Math.min(95,(a[2]+b[2])*1.30));
  ctx.strokeStyle=light?'#177ee8':'#259eff';
  ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()
 }
 ctx.restore()
}
