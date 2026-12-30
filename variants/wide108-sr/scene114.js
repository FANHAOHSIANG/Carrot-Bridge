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
// A multi-lane road can have the same lateral offset in both road maps.
// Only keep this visual underlay when the authenticated offline projection,
// unambiguous local segment and near model shape agree. Never move a GPS fix.
function ambiguousBlue126(m){
 return m?.reason==='高架／平面不明'||m?.reason==='分岔待確認'||m?.reason==='路口待確認'
}
function sharedOffset116(r,m,fix,pred){
 const a=m?.align,foot=r?.path?.[0];
 if(!r?.paired116||r.held||!a||!foot||ambiguousBlue126(m)||
    !(fix?.accuracy>0&&fix.accuracy<=10&&fix.speed>3&&r.distance<=Math.min(11,fix.accuracy+4)&&
      Math.abs(a.x-foot[0])<.7&&Math.abs(foot[1])<1.5&&Math.abs(a.angle)<10))return false;
 // At larger offsets require the *current* matched road along the whole
 // approach as well. A common starting point alone cannot resolve a fork.
 const checkRoad=fix.accuracy>4||r.distance>=5.5;
 function atZ(points,z){
   for(let i=1;i<(points?.length||0);i++){
     const [x1,y1]=points[i-1],[x2,y2]=points[i];
     if(y2<y1-.1)return NaN;
     if(y2>=z&&y2-y1>.01&&y1<=z)return x1+(x2-x1)*(z-y1)/(y2-y1)
   }
   return NaN
 }
 for(const z of [6,12,18]){
   const x=atZ(r.path,z),dx=x-foot[0],modelX=atZ(pred,z);
   if(!(Math.abs(dx-modelX)<1.25&&Math.abs(dx)<2.6))return false;
   if(checkRoad&&!(Math.abs(x-atZ(m.path,z))<.7))return false
 }
 return true
}

function underlay114(path,camera,road,joined=false,measured=false){
 if(!camera||!path?.length)return null;
 // Round only a verified cartographic corner. The tangent distances
 // bound the maximum change to 1.5 m and preserve both approach bearings.
 if(joined){
  const rounded=[path[0]];
  for(let i=1;i<path.length-1;i++){
   const [x,z]=path[i],u=path[i-1][0]-x,v=path[i-1][1]-z;
   const a=path[i+1][0]-x,b=path[i+1][1]-z,l=Math.hypot(u,v),h=Math.hypot(a,b);
   const turn=-(u*a+v*b)/(l*h);
   if(!(l>4&&h>4&&turn>.1&&turn<.995)){rounded.push(path[i]);continue}
   const d=Math.min(.35*l,.35*h,6,6/Math.hypot(u/l+a/h,v/l+b/h));
   for(let j=0;j<=6;j++){
    const t=j/6,r=d*(1-t)**2/l,s=d*t*t/h;
    rounded.push([x+u*r+a*s,z+v*r+b*s])
   }
  }
  rounded.push(path.at(-1));path=rounded
 }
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
 // Start at the plane through the car, not at the GPS fix behind it.
 // Moving 20 m/s between fixes can put a whole segment behind the eye.
 const first=line[0];
 // A new fix may advance the route origin while the display camera is
 // still catching up. Test the measured foot before camera translation.
 const liveFoot=measured&&Math.hypot(path[0][0],path[0][1])<=11;
 if((first.z>7&&!liveFoot)||first.z< -110||first.z>=190)return null;
 let skip=0,leg=1;
 while(leg<line.length-1&&line[leg].z<0&&line[leg].d<=110)leg++;
 const u=line[leg-1],v=line[leg];
 if(v.z<0||v.z<=u.z&&first.z<0)return null;
 if(u.z<0)skip=u.d+(v.d-u.d)*(-u.z)/(v.z-u.z);
 const pts=[];
 for(let i=leg;i<line.length;i++){
  const a=line[i-1],b=line[i];
  const begin=Math.max(skip,a.d),stop=Math.min(b.d,skip+190-Math.max(0,first.z));
  if(begin>=stop)continue;
  const n=Math.ceil((stop-begin)/1.5);
  for(let k=pts.length?1:0;k<=n;k++){
   const d=begin+(stop-begin)*k/n,t=(d-a.d)/(b.d-a.d);
   pts.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,d:d-skip})
  }
 }
 if(pts.length<2)return null;
 const origin=pts[0],dx=origin.x,dz=origin.z;
 if(Math.abs(dx)>=(liveFoot?14:10)||(Math.abs(dz)>7&&!liveFoot))return null;
 const near=road?.nodes?.filter(p=>p.d>=0)||[];
 const ahead=pts.find(p=>p.d>=5)||pts.at(-1);
 const angle=Math.abs(Math.atan2(ahead.x-dx,ahead.z-dz));
 // Fade registration as headings diverge. A small heading change at the
 // old hard cutoff could translate the entire line by several metres.
 const weight=Math.max(0,Math.min(1,(.46-angle)/.18));
 const aligned=!road?.wait&&near.length>1&&road.end>=6&&weight>0;
 // A constant cross-track bias on parallel geometry is not a fork. Anchor
 // only when both streams agree on direction. Preserve real turns and exits.
 // Do not fill the gap behind a real route start. Register at its actual
 // distance along the visible corridor, including on short final segments.
 let limit=aligned?Math.max(0,road.end-dz):0,i=1;
 if(aligned)for(const p of pts){
  const along=p.d+dz;
  while(i<near.length-1&&near[i].d<along)i++;
  const a=near[i-1],b=near[i];
  if(!b||p.d>limit)break;
  const t=(along-a.d)/(b.d-a.d);
  const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
  if(Math.hypot(p.x-dx-x,p.z-z)>2.1){limit=Math.max(0,p.d-3);break}
  p.cx=x;p.cz=z
 }
 if(aligned)for(const p of pts){
  // Translation is constant along the visible path. Tapering it off
  // would invent a bend on a straight road. All segment bearings survive.
  p.x-=dx*weight;
  if(p.cx==null)continue;
  const k=weight*Math.max(0,Math.min(1,(limit-p.d)/8));
  p.x+=(p.cx-p.x)*k;p.z+=(p.cz-p.z)*k
 }
 if(Math.hypot(pts[0].x,pts[0].z)<.35)pts.unshift({x:0,z:-1,d:-1});
 return {pts,limit}
}
function drawBlue114(pts){
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 for(let i=1;i<pts.length;i++){
  const a=project(pts[i-1].x,pts[i-1].z),b=project(pts[i].x,pts[i].z);
  if(!Number.isFinite(a[0]+a[1]+b[0]+b[1])||Math.min(a[1],b[1])>H+50)continue;
  ctx.lineWidth=Math.max(3,Math.min(160,(a[2]+b[2])*1.39));
  ctx.strokeStyle=light?'#096be5':'#1e8aff';
  ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()
 }
 ctx.restore()
}
// On a mapped city turn a road centreline often meets the next street at
// a square corner. Follow the measured arc only when both paths turn the
// same way and lead into the same outgoing leg. Never update navigation.
function turnOverlay116(r,m,fix,now,camera,road){
 const turn=r?.corner116;
 if(!turn||r.held||!camera||!road?.near||ambiguousBlue126(m)||
    !(r.distance<8.5&&fix?.accuracy>0&&fix.accuracy<=5&&fix.speed>=1.5&&fix.speed<16&&
      now>=fix.ts&&now-fix.ts<1200&&Math.abs(turn.left)<=36&&road.end>=10))return null;
 const [a,b,c]=turn.points.map(([x,z])=>{
   const u=x-camera.x,v=z-camera.z;
   return [u*camera.c-v*camera.s,u*camera.s+v*camera.c]
 });
 const angle=(x,z)=>Math.atan2(x,z),wrap=t=>Math.atan2(Math.sin(t),Math.cos(t));
 const entry=angle(b[0]-a[0],b[1]-a[1]),exit=angle(c[0]-b[0],c[1]-b[1]);
 const sweep=wrap(exit-entry)*turn.sign;
 if(!(sweep>.45&&sweep<2.47&&Math.abs(exit)<2.25&&exit*turn.sign>-.08))return null;
 const pts=road.nodes.filter(p=>p.d>=0&&p.d<=road.end&&p.src!=='map').map(({x,z,d})=>({x,z,d}));
 if(pts.length<5)return null;
 const last=pts.at(-1),before=pts.at(-4),near=pts.find(p=>p.d>=8);
 const bearing=angle(last.x-before.x,last.z-before.z);
 if(!(near&&last.d>=10&&near.x*turn.sign>-.4&&turn.sign*bearing>.14&&
      Math.abs(wrap(exit-bearing))<1.05&&Math.abs(last.x)>1.2))return null;
 // Check the perpendicular error against the outgoing line. No extrapolated
 // measurement beyond the last model sample. Keep genuine forks separate.
 const sx=Math.sin(exit),sz=Math.cos(exit),len=Math.hypot(c[0]-b[0],c[1]-b[1]);
 const along=(last.x-b[0])*sx+(last.z-b[1])*sz;
 const across=(last.x-b[0])*sz-(last.z-b[1])*sx;
 if(!(along>=-1.5&&along<len&&Math.abs(across)<(turn.left>16?13:9)&&len>=12))return null;
 // Join with a bounded tangent, not a sideways snap to the cartographic
 // intersection. Stop at the next route vertex or the display horizon.
 let t=bearing;
 for(let d=2;d<=Math.min(85,len-along);d+=2){
   const q=pts.at(-1);
   const error=(q.x-b[0])*sz-(q.z-b[1])*sx;
   const correction=Math.max(-.32,Math.min(.32,Math.atan2(error,10)));
   t+=Math.max(-.12,Math.min(.12,wrap(exit-correction-t)*.32));
   pts.push({x:q.x+2*Math.sin(t),z:q.z+2*Math.cos(t),d:q.d+2})
 }
 pts.unshift({x:0,z:-1,d:-1});
 return {pts,limit:last.d,turn:true}
}
