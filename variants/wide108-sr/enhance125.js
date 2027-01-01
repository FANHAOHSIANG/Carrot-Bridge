// All distances are for rendering only. Offsets never alter C4 observations.
const enhance125=(()=>{
 let enabled=false,speed=0,yaw=0,prev=0,serial=0,center=null,items=[],day=null,lux=null,req=-Infinity;
 let base=null,features=[],ink=[],blocks=[],lastItems=null,counts={};
 let scale=1,across=0,ahead=0,baseline=0;
 function clearGeometry(){base=null;features=[];ink=[];blocks=[];lastItems=null}
 const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
 function reset(){enabled=false;center=null;items=[];clearGeometry();serial++;prev=0;speed=yaw=0;lux=day=null;req=-Infinity}
 window.receive125=(n,x)=>{if(n===serial&&Array.isArray(x))items=x.slice(0,540)};
 function start(now,pred){
   const car=fresh('carState',650);
   const ok=sceneMode125.enhanced()&&!paused&&!demo&&!overhead&&unified106()&&srPrefs.lanes113===true&&
     !document.hidden&&!position107&&car?.gearShifter==='drive'&&!(active124?.mix>.01);
   if(!ok){if(enabled)reset();return}
   if(now-prev>1500||now<prev)reset();
   enabled=true;
   const dt=prev?limit((now-prev)/1000,0,.18):1;prev=now;
   const v=limit(+car.vEgo||0,0,55);
   speed+=(v-speed)*(1-Math.exp(-dt*3));
   const target=pred.find(q=>q[1]>Math.min(35,12+v*.75));
   const angle=target&&v>1.4?limit(Math.atan2(target[0],target[1]),-.29,.29):0;
   yaw+=(angle-yaw)*(1-Math.exp(-dt*3.3));
   // Frame-wide camera constants also serve the lane and road projections.
   const fast=limit(speed/31,0,1);
   scale=limit(zoom,.65,1.7)*(1.16-fast*.22);
   across=Math.min(H*.042,W*.045)*scale;
   ahead=H*(.0142-.0012*fast)*scale;
   baseline=H*(.786-fast*.017);
   if(light124&&now-light124.at<1050&&Number.isFinite(light124.value)){
      lux=lux==null?light124.value:lux+(light124.value-lux)*(1-Math.exp(-dt*1.4));
      if(lux>72)day=true;else if(lux<42)day=false
   }else if(!light124||now-light124.at>4000){day=lux=null}
   const f=view.fix;
   if(!goodFix(f)||f.accuracy>12||now-f.ts>1300||now<f.ts){if(base)clearGeometry();return}
   const dist=center?Math.hypot((f.lon-center.lon)*101000,(f.lat-center.lat)*111000):Infinity;
   if(dist>95&&now-req>1100){
      if(dist>200)items=[];
      center=f;req=now;serial++;
      try{window.Places?.scenery125?.(serial,f.lon,f.lat)}catch(_){}
   }
   if(f===base&&items===lastItems)return;
   base=f;lastItems=items;
   const convert=local(f);
   features=[];
   for(const [kind,lon,lat,name,h,shape] of items){
     const [x,z]=convert([lon,lat]);
     if(z< -90||z>420||Math.abs(x)>280)continue;
     features.push({kind,name,h,x,z,pts:shape.map(([a,b])=>convert([lon+a/1e6,lat+b/1e6]))})
   }
   features.sort((a,b)=>b.z-a.z);
   // Group scenery only when the map or fix changes. Projection remains live.
   ink=features.filter(a=>a.pts.length&&a.kind!=='block');
   blocks=features.filter(a=>a.kind==='block'&&a.z>3&&Math.abs(a.x)>6&&a.z<285&&Math.abs(a.x)<20+a.z*.45)
 }
 function project3(x,z){
   const depth=Math.max(.44,1+z*.020*scale),k=across/depth;
   return [W*.50+(x-yaw*.52*Math.max(0,z))*k,baseline-z*(ahead/depth),k]
 }
 const sunny=()=>typeof mapDay139==='function'&&srPrefs.mapTheme139!=='auto'?mapDay139():day??light;
 function line(pts,color,w){
   if(pts.length<2)return;
   ctx.beginPath();ctx.moveTo(...pts[0].slice(0,2));
   for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);
   ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()
 }
 function back(m){
   counts={};const sun=sunny(),g=ctx.createLinearGradient(0,0,0,H);
   (sun?['#86b6ce','#d9e8eb','#acbfbd','#8da6a7']:['#061425','#264663','#1a3447','#0c1f33']).forEach((c,i)=>g.addColorStop([0,.18,.35,1][i],c));
   ctx.save();ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
   const inc=k=>counts[k]=(counts[k]||0)+1;
   const clip=()=>{ctx.beginPath();ctx.rect(0,H*.11,W,H*.89);ctx.clip()};clip();
   for(const {kind,pts} of ink){
     if(kind==='bridge'||kind==='link')continue;
     const poly=pts.map(p=>project(...p));
     if(kind==='river')line(poly,sun?'#70afc8':'#185071',4);
     else polygon(poly,kind==='green'?(sun?'#83b493':'#155046'):(sun?'#82c7db':'#125077'));
     inc(kind)
   }
   if(srCamera)srInk(m);else for(const e of m.edges)stroke(e,sun?'#96a8b4':'#29415b',3);
   for(const {kind,pts} of ink){
     if(kind!=='bridge'&&kind!=='link')continue;
     const path=pts.map(p=>project(...p));
     const w=limit(path[Math.floor(path.length/2)][2]*4.2,2,44);
     line(path,sun?'#7e95a5':'#56718b',w+2);
     line(path,sun?'#b7c7cf':'#38516a',w);inc(kind)
   }
   if(show3d){
    for(let index=Math.max(0,blocks.length-(srLight()?38:105));index<blocks.length;index++){
     const b=blocks[index];
     const [cx,cy,k]=project(b.x,b.z);
     if(cx< -k*22||cx>W+k*22||cy>H*.85||Math.abs(cx-W*.5)<W*.105)continue;
     const pts=b.pts.map(p=>project(...p));
     if(pts.length<3||pts.some(p=>p[1]>H*1.12))continue;
     const up=Math.min(H*.22,k*b.h*.41);
     const roof=pts.map(([x,y])=>[x,y-up]);
     ctx.globalAlpha=limit(.98-b.z/365,.18,.86);
     for(let i=0;i<pts.length;i++){
       const j=(i+1)%pts.length;
       polygon([pts[i],pts[j],roof[j],roof[i]],(pts[i][0]-pts[j][0])*(pts[i][1]-pts[j][1])>0?(sun?'#92a9bc':'#28405a'):(sun?'#b6c8d3':'#364f67'))
     }
     polygon(roof,sun?'#dce7ed':'#47647c');inc('block')
    }
   }
   ctx.globalAlpha=1;
   const sky=ctx.createLinearGradient(0,0,0,H*.39);
   sky.addColorStop(0,sun?'#77aacb':'#07192e');sky.addColorStop(.34,sun?'#c5deebee':'#243e58ec');sky.addColorStop(.65,sun?'#d5e6ee66':'#33577955');sky.addColorStop(1,'#afcde100');
   ctx.fillStyle=sky;ctx.fillRect(0,0,W,H*.39);
   ctx.restore()
 }
 const legend={charge:'充電站',fuel:'加油站',landmark:'',exit:'交流道'};
 function labels(m,camera){
   if(!enabled||!camera||!base)return;
   const used=new Set(),pos=[];
   ctx.save();srCamera=camera;
   try{
    function tag(t,u,v,c){
     if(!t||used.has(t)||pos.length>=3||v<.145*H||v>.7*H||u< -50||u>W+50)return;
     const size=limit(W*.022,13,18);
     ctx.font='600 '+size+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
     const w=ctx.measureText(t).width+19;
     if(w>W*.32)return;
     const x=u<W*.5?limit(u,w/2+8,W*.33-w/2):limit(u,W*.67+w/2,W-w/2-8);
     if((x-w/2<190&&v<169)||(x+w/2>W-128&&v<235))return;
     if(pos.some(([a,b,l])=>Math.abs(a-x)<(w+l)/2+5&&Math.abs(b-v)<36))return;
     ctx.fillStyle=sunny()?'#183849d9':'#06192bdd';ctx.beginPath();ctx.roundRect(x-w/2,v-14,w,28,7);ctx.fill();
     ctx.fillStyle=c;ctx.fillText(t,x,v+.5);pos.push([x,v,w]);used.add(t)
    }
    for(let i=features.length-1;i>=0;i--){
     const a=features[i];if(a.z<12||a.z>285||!(a.kind in legend))continue;
     const [u,v]=project(a.x,a.z);
     const text=(a.name.includes(legend[a.kind])?a.name:[legend[a.kind],a.name].filter(Boolean).join(' · ')).slice(0,11);
     tag(text,u,v,'#88f4de')
    }
    for(const [nm,e] of m.labels||[]){
     if(!nm||used.has(nm)||[...used].some(t=>t.includes(nm)))continue;
     for(const [x,z] of e){
      if(z<12||z>210||Math.abs(x)<6)continue;
      const [u,v]=project(x,z);tag(nm,u,v,'#e0ecf8');break
     }
    }
    counts.labels=pos.length
   }finally{srCamera=null;ctx.restore()}
 }
 function arrows(road,now,nav,flags,age,info){
   if(!enabled||!nav||!road?.painted||!road.near||nav.distance<0||!(nav.distance<=250)||!Number.isFinite(nav.distance))return;
   const dir=({2:-1,3:1,9:0})[nav.icon];
   if(dir===undefined)return;
   const use=nav===auto&&now-received105<3000&&now-received105>=0&&age>=0&&age<3000&&/^[01?]+$/.test(flags)&&flags.length===info.total&&info.slot!=null&&info.slot>=0&&flags.length===road.bounds[0]+1+road.bounds[1]&&info.slot===road.bounds[0];
   const p=road.nodes.find(p=>p.d>=18&&p.src==='lane');
   if(!p)return;
   ctx.save();
   if(view.r&&view.r.path?.length>1&&!view.r.held&&view.r.distance<8&&nav.distance>0){
    const k=({2:'↰',3:'↱',9:'↑'})[nav.icon],s=k+'  '+distance(nav.distance);
    ctx.font='700 17px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    const w=ctx.measureText(s).width+24,x=W*.5,y=Math.max(88,H*.17);
    ctx.fillStyle='#0c3852ed';ctx.beginPath();ctx.roundRect(x-w/2,y-16,w,32,9);ctx.fill();
    ctx.fillStyle='#baf9ff';ctx.fillText(s,x,y);counts.turn=1
   }
   if(use)for(let j=0;j<flags.length;j++)if(flags[j]==='1'){
     const [x,y,k]=project(p.x+(j-info.slot)*p.nx*road.width,p.z+(j-info.slot)*p.nz*road.width);
     const a=limit(k*.64,6,20);ctx.lineJoin='round';ctx.lineCap='round';
     const path=dir?[[x,y+a],[x,y-a*.25],[x+dir*a,y-a*.25]]:[[x,y+a],[x,y-a]];
     const [u,v]=path.at(-1);
     const tip=dir?[[u-dir*a*.46,v-a*.42],[u,v],[u-dir*a*.46,v+a*.42]]:[[u-a*.46,v+a*.46],[u,v],[u+a*.46,v+a*.46]];
     for(const l of [path,tip]){line(l,'#12384e',6);line(l,'#a3fff5',3)}
     counts.arrows=(counts.arrows||0)+1
   }
   ctx.restore()
 }
 return {reset,start,project3,back,labels,arrows,sunny,active:()=>enabled,
 factor:small=>enabled&&small?1+.36*limit(1-speed/15,0,1):1,
 stats:()=>({enabled,day:sunny(),v:speed,yaw,...(enabled?counts:{})})}
})();
