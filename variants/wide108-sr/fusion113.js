// Display only. Same GPS-course + yaw principle as Tony's scene_pose.py.
// Measurements retained for the navigation freshness checks. No invented GPS fixes.
function tracker113(){
 let candidate=null,prev=null,source='',course=null,stamp=null,at=null,lastGood=0,outlier=null,logAt=-Infinity;
 const gap=(a,b)=>Math.hypot((a.lat-b.lat)*110900,(a.lon-b.lon)*111320*Math.cos(b.lat*rad));
 const delta=x=>((x+540)%360)-180;
 function reset(){candidate=prev=course=stamp=at=outlier=null;source='';lastGood=0}
 function choose(phone,c4,now,vehicle,pose){
  const moving=vehicle?.vEgo>=2;
  const rank=(p,k)=>{
   if(!goodFix(p)||!Number.isFinite(p.ts)||p.ts>now+50||now-p.ts>2500)return Infinity;
   return p.accuracy+(now-p.ts)*.006+(source&&source!==k?3:0)+(moving&&!(p.speed>=1.3)?18:0)+(k==='C4 GPS'?-1:0)
  };
  const a=rank(phone,'Android GPS'),b=rank(c4,'C4 GPS');
  if(!Number.isFinite(Math.min(a,b)))return null;
  // A healthy C4 fix wins even when Android advertises a smaller error.
  // Require two distinct fixes to switch back after a drop, never two paints.
  const healthy=Number.isFinite(b)&&c4.accuracy<=12&&now-c4.ts<=1600&&(!moving||c4.speed>=1.3);
  let prefer=healthy||b<=a;
  if(!prefer||!Number.isFinite(b)||source!=='Android GPS')candidate=null;
  if(prefer&&source==='Android GPS'&&Number.isFinite(a)&&now-prev.ts<2500){
    if(!candidate||now-candidate.at>1800)candidate={ts:c4.ts,at:now};
    prefer=c4.ts>candidate.ts+50
  }
  if(prefer)candidate=null;
  let p=prefer?c4:phone,k=prefer?'C4 GPS':'Android GPS';
  if(prev&&now-prev.ts<3000){
   const implausible=f=>{
    const dt=(f.ts-prev.ts)*.001;
    const speed=Math.max(6,vehicle?.vEgo||0,prev.speed||0,f.speed||0);
    const allowance=Math.max(15,Math.min(30,prev.accuracy+f.accuracy+5));
    if(gap(f,prev)>allowance+Math.abs(dt)*speed)return true;
    if(!moving||Math.abs(dt)>1.3||course==null)return false;
    const east=(f.lon-prev.lon)*111320*Math.cos(prev.lat*rad),north=(f.lat-prev.lat)*110900;
    const lateral=east*Math.cos(course*rad)-north*Math.sin(course*rad);
    return Math.abs(lateral)>Math.max(9,Math.min(16,prev.accuracy+f.accuracy))+3*Math.abs(dt)
   };
   if(implausible(p)){
    const alt=p===c4?phone:c4;
    if(Number.isFinite(Math.max(a,b))&&!implausible(alt)){
     k=p===c4?'Android GPS':'C4 GPS';p=alt
    }else if(!outlier||gap(p,outlier)>20||p.ts-outlier.ts<240){
     if(!outlier||gap(p,outlier)>20){outlier=p;journal111('gps_outlier')}
     return now-prev.ts<1300?{fix:prev,source,displayHeading:course??prev.heading}:null
    }else{course=null;stamp=null}
   }
  }
  outlier=null;
  if(source&&source!==k)journal111('gps_switch');
  const changed=source!==k||stamp!==p.ts;
  const v=Number.isFinite(vehicle?.vEgo)?vehicle.vEgo:p.speed;
  const dt=at==null?0:(now-at)*.001;
  const w=pose?.angularVelocityDevice;
  const yaw=pose?.inputsOK&&pose?.sensorsOK&&w?.valid&&Number.isFinite(w.z)&&Math.abs(w.z)<1.6&&w.zStd>=0&&w.zStd<.2?w.z:null;
  if(dt>1||dt<0||now-lastGood>3000)course=null;
  if(course!=null&&yaw!=null&&v>.25)course+=yaw*dt/rad;
  if(changed&&v>=2&&p.speed>=1.3&&p.accuracy<=15){
   if(course==null)course=p.heading;
   else {
    const change=delta(p.heading-course);
    const step=yaw!=null?7:Math.max(9,Math.min(45,Math.abs(p.ts-stamp)*.045));
    course+=Math.max(-step,Math.min(step,change*(yaw!=null?.35:.64)))
   }
   lastGood=now
  }
  if(course!=null)course=(course+360)%360;
  at=now;source=k;stamp=p.ts;prev=p;
  if(now-logAt>5000){journal111(k==='C4 GPS'?'fix_c4':'fix_android');journal111(p.accuracy>15?'gps_weak':'gps_ok',{accuracy_m:p.accuracy});logAt=now}
  return {fix:p,source,displayHeading:course==null?p.heading:(course+360)%360,yaw}
 }
 return {choose,reset}
}
const tracker=tracker113();
// No second road mesh. Render only the accepted path on the OSM camera.
function mapOnly113(m,r,camera){
 road106=null;
 el('badge105').hidden=true;
 srCamera=camera;
 try{
  paintMap(m);
  if(!camera||!view.nav||!view.fix||view.fix.accuracy>15)return;
  const path=r?r.path:m.align?m.path:null;
  if(!path||path.length<2||r&&r.distance>10)return;
  if(!r){
    stroke(path,light?'#94642f':'#f3c682',3,true);
    return
  }
  // Short sections follow the perspective scale even through a right-angle turn.
  const points=[];
  for(let i=1,dist=0;i<path.length&&dist<270;i++){
   const [x,z]=path[i-1],[u,v]=path[i],d=hypot(u-x,v-z);
   if(!Number.isFinite(d)||d>450)break;
   const parts=Math.max(1,Math.ceil(d/7));
   for(let j=0;j<parts&&dist<270;j++,dist+=d/parts){
    let t=j/parts,s=(j+1)/parts;
    const a=project(x+t*(u-x),z+t*(v-z)),b=project(x+s*(u-x),z+s*(v-z));
    if(Math.min(a[1],b[1])>H+40)continue;
    points.push([a,b,Math.min(26,Math.max(3,(a[2]+b[2])*.53))])
   }
  }
  ctx.save();ctx.lineCap='round';
  for(const [color,border] of [[light?'#2464ad':'#10436e',2],[light?'#328cf0':'#43bcff',0]]){
   ctx.strokeStyle=color;
   for(const [a,b,w] of points){
    ctx.lineWidth=w+border;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()
   }
  }
  ctx.restore()
 }finally{srCamera=null}
}
