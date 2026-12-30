// Coordinates in metres [right, forward]. Use a single centre, normal and
// arc-length parameter at each cross-section for shoulders, paint and ribbon.
function corridor106(model,info,map,camera,pred,vision){
 const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
 function sample(line,z){
   if(!line||!line.x?.length)return NaN;
   const {x,y}=line;
   if(z<x[0]&&x[0]<4)return y[0];
   for(let i=1;i<x.length;i++)if(x[i-1]<=z&&x[i]>=z&&x[i]>x[i-1]){
     return y[i-1]+(y[i]-y[i-1])*(z-x[i-1])/(x[i]-x[i-1])
   }
   return NaN
 }
 const lane=(i,z)=>model?.laneLineProbs?.[i]>.44?sample(model.laneLines[i],z):NaN;
 let l=lane(1,6),r=lane(2,6);
 const marked=r-l>=2.5&&r-l<=4.8&&Math.abs(l+r)<5;
 let width=marked?clamp(info.width||r-l,2.7,4.4):3.5;
 const bounds=marked?[l-lane(0,6),lane(3,6)-r].map(gap=>+(gap>.68*width&&gap<1.32*width)):[0,0];
 const pair=marked?vision?.pair:null;
 if(marked&&info.total&&info.slot!=null&&info.slot>=bounds[0]&&info.total-info.slot-1>=bounds[1]){
   bounds[0]=info.slot;bounds[1]=info.total-info.slot-1
 }else if(pair&&pair.count<=6&&(!info.total||info.total===pair.count)){
   if(pair.sides.every((x,i)=>x>=bounds[i]))bounds.splice(0,2,...pair.sides)
 }
 const nodes=[];
 function add(x,z,src){
   let d=0;
   if(!Number.isFinite(x+z))return false;
   const last=nodes[nodes.length-1];
   if(last){
     const gap=Math.hypot(x-last.x,z-last.z);
     if(gap<.15||gap>3.5)return false;
     d=last.d+gap;
   }
   nodes.push({x,z,d,src});return true
 }
 if(marked){
   for(let z=0;z<=(typeof enhance125!=="undefined"&&enhance125.active()?80:58);z+=2){
     let a=lane(1,z),b=lane(2,z);
     if(!(b-a>2.3&&b-a<5.8)||!add((a+b)/2,z,'lane'))break
   }
 }
 if(nodes.length<4){
   nodes.length=0;
   if(pred.length>1){
     const line={x:pred.map(p=>p[1]),y:pred.map(p=>p[0])};
     for(let z=0;z<=42;z+=2)if(!add(sample(line,z),z,'path'))break
   }
 }
 const near=nodes.length>=4;
 if(!near)nodes.length=0;
 const painted=near&&nodes[0].src==='lane';
 const end=nodes[nodes.length-1]?.d||0;
 // Anchor the map at the vehicle, discard its lateral GNSS bias. For
 // unambiguous matches only, continue the measured tangent with map turns.
 let route=[],distance=0;
 if(camera)for(const [x,z] of map){
   const a=x-camera.x,b=z-camera.z;
   const p={x:a*camera.c-b*camera.s,z:a*camera.s+b*camera.c};
   if(!Number.isFinite(p.x+p.z))break;
   const last=route[route.length-1];
   if(last){
     const len=Math.hypot(p.x-last.x,p.z-last.z);
     if(len<.1)continue;
     distance+=len;
   }
   p.d=distance;route.push(p);
   if(distance>260)break
 }
 if(route.length>1){
   const a=route[0],b=route[1];
   let skip=clamp(-a.z,0,25);
   let tangent=Math.atan2(b.x-a.x,b.z-a.z);
   if(Math.abs(tangent)<.72&&Math.abs(a.x)<14&&a.z<10){
     if(!near)add(0,0,'map');
     else {
       let p=nodes[nodes.length-1],q=nodes[nodes.length-3];
       tangent=Math.atan2(p.x-q.x,p.z-q.z)
     }
     let j=1;
     for(let d=end+2;d<=Math.min(distance-skip,typeof enhance125!=="undefined"&&enhance125.active()?250:158);d+=2){
       while(j+1<route.length&&route[j].d<d+skip)j++;
       const u=route[j-1],v=route[j];
       const angle=Math.atan2(v.x-u.x,v.z-u.z);
       const delta=Math.atan2(Math.sin(angle-tangent),Math.cos(angle-tangent));
       if(Math.abs(delta)>1.97||Math.abs(angle)>2.1)break;
       tangent+=clamp(delta*.24,-.14,.14);
       const p=nodes[nodes.length-1];
       if(!add(p.x+2*Math.sin(tangent),p.z+2*Math.cos(tangent),'map'))break
     }
   }
 }
 if(nodes.length<3)return null;
 const first=nodes[0],next=nodes[1];
 for(let d=2;d<=16;d+=2)nodes.unshift({d:-d,z:first.z-d*(next.z-first.z)/next.d,x:first.x-d*(next.x-first.x)/next.d,src:first.src});
 nodes.forEach((p,i)=>{
   let a=nodes[Math.max(0,i-1)],b=nodes[Math.min(nodes.length-1,i+1)];
   let len=Math.hypot(b.x-a.x,b.z-a.z);
   p.nx=(b.z-a.z)/len;p.nz=(a.x-b.x)/len
 });
 return {nodes,width,bounds:painted?bounds:[0,0],painted,types:pair?.types||[],end,near}
}
