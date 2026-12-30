// Display only. Image coordinates are inverse-letterboxed to 416 per axis.
// IONIQ 5, C4 OS04C10 front lens, rlog segments 18/19. Distances start at bumper.
// This plane is approximate on hills. Wide/fallback feeds need a measured C4
// contact, never reuse narrow intrinsics for another lens.
function createRoadObjects124(camera={fx:1141.5*416/1344,fy:1141.5*416/760,cx:209.37,cy:206,height:1.24,nose:1.5}){
 const types=['person','bicycle','car','motorcycle',null,'bus',null,'truck'];
 const vehicle=k=>['car','truck','bus','van'].includes(k);
 const rider=k=>k==='bicycle'||k==='motorcycle';
 const tracks=new Map(),ttl=950;
 let last=-Infinity;
 function clear(){last=-Infinity;tracks.clear()}
 function ground(box){
   if(!Array.isArray(box)||box.length<8||!box.slice(0,8).every(Number.isFinite))return;
   const [l,t,r,b,p,cls,id,hits]=box,kind=types[cls];
   if(!kind||p<.4||p>1||hits<2||!Number.isInteger(id)||l<0||t<0||r>416||b>=405||
      r-l<4||b-t<8||b<=camera.cy+12)return;
   const depth=camera.height*camera.fy/(b-camera.cy);
   const z=depth-camera.nose,x=((l+r)/2-camera.cx)*depth/camera.fx;
   if(!(z>=1&&z<=48&&Math.abs(x)<7.5))return;
   // A clipped outer edge biases the centre inwards. Suppress large truncation.
   if((l<1||r>415)&&r-l<.55*camera.fx*(vehicle(kind)?1.8:.6)/depth)return;
   // An SUV is sometimes labelled as a lorry. Require a plausible body height.
   const height=(b-t)*depth/camera.fy;
   const type=(kind==='truck'||kind==='bus')&&height<1.88&&t>1?'car':kind;
   return {id,kind:type,x,z,box}
 }
 function push(d,at){
   if(!Number.isFinite(at)||at<=last||d.src!==0||!Array.isArray(d.boxes))return;
   if(at-last>=ttl)clear();
   last=at;
   const aspect=Number.isFinite(d.width124)&&Number.isFinite(d.height124)&&d.height124>=192?d.width124/d.height124:0;
   if(!(aspect>=1.55&&aspect<=1.82)){tracks.clear();return}
   const points=d.boxes.slice(0,48).map(ground).filter(Boolean);
   for(const [id,a] of tracks)if(at-a.at>=ttl)tracks.delete(id);
   const assigned=new Set();
   const bikes=d.boxes.slice(0,48).filter(b=>Array.isArray(b)&&(b[5]===1||b[5]===3)&&b[4]>=.4);
   const attached=(l,t,r,b)=>bikes.some(([u,v,w,h])=>
     (l+r)/2>u-.1*(w-u)&&(l+r)/2<w+.1*(w-u)&&b>=v&&b<h+.16*(h-v)&&t<v);
   for(const [id,a] of tracks)if(a.kind==='person'&&attached(...a.box))tracks.delete(id);
   for(const obj of points){
     const {kind,id,x,z,box:[l,t,r,b]}=obj;
     if(kind==='person'&&attached(l,t,r,b))continue;
     if(assigned.has(id))continue;
     let prev,score=Infinity;
     for(const a of tracks.values()){
       if(assigned.has(a.id)||(a.kind!==kind&&!(vehicle(a.kind)&&vehicle(kind))))continue;
       const dt=(at-a.at)/1000;
       const dx=Math.abs(x-a.x-a.vx*dt),dz=Math.abs(z-a.z-a.vz*dt);
       const error=Math.hypot(dx/(.48+dt*3+.025*z),dz/(1.1+dt*12+.14*z));
       const cost=error+(a.id===id?0:.42);
       if(cost<score&&cost<1.2){prev=a;score=cost}
     }
     // Confirmation is stricter when a dim reflection has a squat silhouette.
     const confidence=obj.box[4];
     if(confidence<.48&&(!prev||prev.id!==id||at-prev.at>540||obj.box[7]<3))continue;
     if(!prev){
       if(kind==='person'&&d.luma124<38&&confidence<.7&&(b-t)*camera.fx<2.4*(r-l)*camera.fy)continue;
       if(vehicle(kind)&&confidence<.57)continue;
     }
     const cur={kind,id,at,x,z,vx:0,vz:0,box:obj.box};
     if(prev&&prev.kind!==kind&&confidence<.7)cur.kind=prev.kind;
     if(prev){
       tracks.delete(prev.id);
       const dt=(at-prev.at)/1000;
       const alpha=1-Math.exp(-dt/.14);
       for(const [axis,limit] of [['x',kind==='person'?2.6:5],['z',22]]){
         const v='v'+axis;
         // Once the side of a vehicle leaves the frame, its visible centre
         // drifts towards the ego lane. Hold the last observed lateral position.
         if(axis==='x'&&vehicle(kind)&&(l<1||r>415)&&
           Math.sign(prev.x)===Math.sign(x)&&Math.abs(x)<Math.abs(prev.x)){
           cur.x=prev.x;cur.vx=0;continue
         }
         const residual=cur[axis]-(prev[axis]+dt*prev[v]);
         cur[axis]-=(1-alpha)*residual;
         cur[v]=Math.max(-limit,Math.min(limit,prev[v]+.43*residual/dt))
       }
     }
     assigned.add(id);tracks.set(id,cur)
   }
   // Drop contacts that leave the field of view or miss consecutive updates.
   for(const [id,a] of tracks)if(!assigned.has(id)){
     if(a.box[0]<8||a.box[2]>408||at-a.at>=650||a.z<6&&at-a.at>=350)tracks.delete(id)
   }
 }
 function lane(model,z,x){
   function line(i){
     const a=model?.laneLines?.[i];
     if(!(model?.laneLineProbs?.[i]>.55&&a?.x&&a?.y))return NaN;
     for(let j=1;j<Math.min(a.x.length,a.y.length,64);j++){
       const lo=a.x[j-1],hi=a.x[j];
       if(lo<=z&&z<=hi&&hi>lo)return a.y[j-1]+(a.y[j]-a.y[j-1])*(z-lo)/(hi-lo)
     }
     return NaN
   }
   const l=line(1),r=line(2);
   if(!(r-l>2&&r-l<5.5))return null;
   return x<l? -1:x>r?1:0
 }
 function read(now,objects=[],model,refine){
   const out=[];
   let claims;
   for(const [id,a] of tracks){
     const age=now-a.at;
     if(age>=ttl||age<0){tracks.delete(id);continue}
     // Bound motion compensation. Never drift through a missed detection.
     const dt=Math.min(age,180)/1000;
     const x=a.x+dt*a.vx,z=a.z+dt*a.vz;
     if(z<1||z>48||Math.abs(x)>12)continue;
     const side=lane(model,z,x);
     // Count all plausible matches before refining any C4 display row. A
     // second car or a second local contact makes the association ambiguous.
     let matches=0,index=-1;
     for(let i=0;i<objects.length;i++){
       const [k,d,u]=objects[i];
       if(!(k===a.kind||vehicle(k)&&vehicle(a.kind)||rider(k)&&rider(a.kind)))continue;
       if(!(Math.abs(d-z)<1.35+.28*z&&Math.abs(u-x)<(vehicle(k)?1.55:.68)+.027*z))continue;
       const other=lane(model,d,u);
       if(side!=null&&other!=null&&side!==other&&Math.abs(u-x)>1)continue;
       matches++;
       if(!refine||!model||!vehicle(a.kind))break;
       if(k!=='car')continue;
       if(!claims)claims=new Array(objects.length);
       const seen=claims[i]!==undefined;
       claims[i]=null;
       // Narrower than the duplicate gate. Require three same-class hits
       // on the current road-camera track and a complete, confident box.
       const [l,t,r,,prob,cls,,hits]=a.box;
       if(!seen&&side!=null&&side===other&&a.at===last&&hits>=3&&prob>=.75&&
          (a.kind==='truck'||a.kind==='bus')&&types[cls]===a.kind&&l>=1&&r<=415&&t>1&&
          Math.abs(d-z)<1+.10*z&&Math.abs(u-x)<.55+.012*z)index=i
     }
     if(!matches)out.push([a.kind,z,x]);
     else if(matches===1&&index>=0)claims[index]=a.kind
   }
   if(claims)claims.forEach((kind,i)=>{if(kind)refine(i,kind)});
   return out
 }
 return {push,read,clear,ground,lane}
}
const roadObjects124=createRoadObjects124();
function scene124(p,now){
 const car=fresh('carState',650);
 if(!showCars||demo||paused||document.hidden||position107||srPrefs.vision116===false||!using106||
   car?.gearShifter!=='drive'||fresh('deviceState',3000)?.started===false){
   roadObjects124.clear();return p
 }
 const rows=p.objects||[];
 let display;
 const extra=roadObjects124.read(now,rows,fresh('modelV2',400),(i,kind)=>{
   // Copy only changed rows. Preserve C4 coordinates, metadata and bike keys.
   if(!display)display=rows.slice();
   display[i]=rows[i].slice();display[i][0]=kind
 });
 if(extra.length)display=(display||rows).concat(extra);
 return display?{...p,objects:display}:p
}
