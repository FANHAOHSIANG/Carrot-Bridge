// Display coordinates only. Never alter the GNSS measurements or C4 objects.
const srMotion=(()=>{
 let pose=null,base=null,last=0,stamp=0,src='',offset=0,aim=0,lastMatch=null;
 const wrap=a=>((a+540)%360)-180;
 function reset(){pose=base=lastMatch=null;last=0;offset=aim=stamp=0;src=''}
 function alignment(hit,candidates,nav,fix){
   if(!hit||fix.accuracy>16||hit.distance>Math.min(11,fix.accuracy+4))return null;
   if(nav&&nav.road&&!named(hit.row,nav.road))return null;
   const [x,z]=hit.foot;
   if(Math.abs(z)>Math.max(1.3,Math.abs(x)*.45))return null;
   if(candidates.some(h=>h!==hit&&Math.abs(h.foot[0]-x)>2.5&&h.cost-hit.cost<4))return null;
   const a=hit.pts[hit.i-1],b=hit.pts[hit.i],dir=hit.reverse?-1:1;
   const angle=Math.atan2((b[0]-a[0])*dir,(b[1]-a[1])*dir)/rad;
   if(Math.abs(angle)>24)return null;
   return {x,z,angle,count:hit.row[9]?.[hit.reverse?1:0]||0};
 }
 function bind(f,source,m,r,now){
   if(!f){reset();return}
   const t=Number.isFinite(f.ts)?f.ts:now;
   if(!pose||now-last>1200||Math.hypot((pose.lon-f.lon)*101000,(pose.lat-f.lat)*110900)>55)reset();
   if(!base||stamp!==t||src!==source||base.heading!==f.heading||base.lon!==f.lon||base.lat!==f.lat){
     stamp=t;src=source;base=f;
   }
   const a=m.align;
   lastMatch=a&&(!r||!r.path.length||Math.abs(r.path[0][0]-a.x)<3)?a:null;
   offset=lastMatch?lastMatch.x:0;
   aim=lastMatch?lastMatch.angle*.32:0;
 }
 function step(now){
   if(!base)return null;
   let dt=Math.max(0,Math.min(.15,(now-last)*.001));last=now;
   let speed=Number.isFinite(base.speed)&&base.speed>=1.3&&base.speed<=65?base.speed:0;
   const d=speed*Math.min(1.05,Math.max(0,(now-stamp)*.001));
   const heading=(base.heading+aim+360)%360,h=heading*rad;
   const mx=111320*Math.cos(base.lat*rad);
   const north=d*Math.cos(h)-offset*Math.sin(base.heading*rad);
   const east=d*Math.sin(h)+offset*Math.cos(base.heading*rad);
   const lon=base.lon+east/mx,lat=base.lat+north/110900;
   if(!pose)pose={lon,lat,heading};
   else {
     const turn=wrap(heading-pose.heading);
     const k=1-Math.exp(-dt/(speed?.155:.4));
     if(speed||Math.hypot((pose.lon-lon)*mx,(pose.lat-lat)*110900)>3){
       pose.lon+=(lon-pose.lon)*k;pose.lat+=(lat-pose.lat)*k
     }
     if(speed)pose.heading=(pose.heading+turn*(1-Math.exp(-dt/.17))+360)%360;
   }
   const [x,z]=local(base)([pose.lon,pose.lat]),a=wrap(pose.heading-base.heading)*rad;
   return {x,z,c:Math.cos(a),s:Math.sin(a)};
 }
 function status(){return !base?'等待有效方向與定位':src+' ±'+Math.round(base.accuracy)+' m · '+(lastMatch?'道路對齊 '+Math.abs(offset).toFixed(1)+' m':'原始定位')+' · 僅供顯示'}
 return {reset,alignment,bind,step,status}
})();
let srCamera=null;
function srVisible(m){
 if(!m.edges)return;
 // Bound drawing cost without pruning the topology used to match a road.
 const keep=new Set();
 for(const line of m.edges){
   for(let i=1;i<line.length;i++){
     const [x,z]=line[i-1],[u,v]=line[i];
     if(Math.max(z,v)<-100||Math.min(z,v)>460||Math.min(x,u)>400||Math.max(x,u)<-400)continue;
     keep.add(line);break
   }
 }
 m.edges=Array.from(keep);
 if(m.labels)m.labels=m.labels.filter(row=>keep.has(row[1]))
}

// Topology and building conversion only when the road tile, fix, layer or guidance changes.
let srCache=null,srMapFrames=0,srMapStart=0,srFps='—';
function srCount(now){
 if(!srMapStart||now-srMapStart>4000){srMapStart=now;srMapFrames=0}
 else if(now-srMapStart>=1000){
   srFps=Math.round((srMapFrames+1)*1000/(now-srMapStart));
   srMapFrames=0;srMapStart=now
 }else srMapFrames++
}
function srMatch(fix,nav){
 const key=[fix.lat,fix.lon,fix.heading,fix.accuracy,nav&&nav.road,nav&&nav.next,nav&&nav.distance,srLight(),show3d].join('|');
 if(srCache&&srCache.key===key&&srCache.rows===rows&&srCache.data===nearby3d)return {...srCache.m};
 let m=match(rows,fix,nav);srVisible(m);
 if(!srLight()&&show3d)m.atlas=sceneData(fix,nearby3d);
 srCache={key,rows,data:nearby3d,m};return {...m}
}
// Project short road segments using the local perspective width. Keep full
// polygon rendering available in the building view. Group similar widths.
function srInk(m){
 const paths=new Map();
 // Adjacent segments share a projected vertex only within this camera frame.
 for(const line of m.edges){
  let endPoint=null;
  for(let i=1;i<line.length;i++){
   const shared=endPoint;endPoint=null;
   let [x,z]=line[i-1],[u,v]=line[i];
   const cam=srCamera;
   let a=(x-cam.x)*cam.s+(z-cam.z)*cam.c,b=(u-cam.x)*cam.s+(v-cam.z)*cam.c;
   if(Math.max(a,b)<-16||Math.min(a,b)>310)continue;
   let low=0,high=1;
   if(a!==b){
     let t=(-16-a)/(b-a),s=(310-a)/(b-a);
     low=Math.max(0,Math.min(t,s));high=Math.min(1,Math.max(t,s))
   }
   const dx=u-x,dz=v-z;
   let first=low===0&&shared?shared:project(x+dx*low,z+dz*low);
   const last=high===1?project(u,v):project(x+dx*high,z+dz*high);
   if(high===1)endPoint=last;
   if(first[0]<-110&&last[0]<-110||first[0]>W+110&&last[0]>W+110)continue;
   const n=Math.min(16,1+Math.floor(Math.abs(first[2]-last[2])*.7));
   for(let j=1;j<=n;j++){
     const t=low+(high-low)*j/n;
     const second=j===n?last:project(x+dx*t,z+dz*t);
     // At the horizon a transverse road projects to a much thinner strip.
     const run=Math.abs(second[0]-first[0]),rise=Math.abs(second[1]-first[1]);
     const perspective=overhead?1:Math.max(.13,Math.min(1,rise/Math.max(.1,Math.hypot(run,rise))+.32/(1+Math.max(a,b,0)*.02)));
     const width=Math.max(2,Math.round((first[2]+second[2])*(overhead?1.8:2.8)*perspective/2)*2);
     let path=paths.get(width);
     if(!path){path=new Path2D();paths.set(width,path)}
     path.moveTo(first[0],first[1]);path.lineTo(second[0],second[1]);first=second
   }
  }
 }
 ctx.save();ctx.lineCap='round';ctx.strokeStyle=(typeof enhance125!=='undefined'&&enhance125.active()?enhance125.sunny():light)?'#afbfce':'#273c52';
 for(const [width,path] of paths){ctx.lineWidth=width;ctx.stroke(path)}
 ctx.restore()
}
