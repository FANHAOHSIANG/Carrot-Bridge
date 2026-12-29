let parkFit119=false,parkRoute119=null,center119=0,copyTimer119;
// Keep the measured Park state, including its fix, for routing and sensor
// gates. Only the canvas changes while the second map is visible.
function showPark107(){return !!position107&&!window.dualVisible122}
function parkLine119(q){
 if(!q)return null;
 // Display the plan in Park even while waiting for a better fix. Never use a
 // cached or coarse point to advance it or to claim an active manoeuvre.
 if(sr108.active)return sr108.active.path;
 if(q.last)return null;
 const c=fresh('carrotNavi',2500),s=c?.navigationStatus,r=c?.route;
 if(!view.nav||!c?.connected||!s?.guidanceActive||s.offRoute||!s.routePresent||
    !r?.present||!(r.remainingDistanceM>0)||!(Math.abs(r.remainingDistanceM-view.nav.remaining)<=100))return null;
 const path=r.polyline;
 return Array.isArray(path)&&path.length>1&&path.length<=8192&&path.every(p=>Array.isArray(p)&&
   Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]>=118&&p[0]<=123&&p[1]>=21&&p[1]<=27)?path:null
}
function parkNotice119(msg){
 const n=el('copied119');n.textContent=msg;n.hidden=false;
 clearTimeout(copyTimer119);copyTimer119=setTimeout(()=>n.hidden=true,2400)
}
window.srCopied119=ok=>parkNotice119(ok?'座標已複製':'複製失敗，請回到地圖再試');
el('address107').onclick=async()=>{
 const b=el('address107');
 if(!position107?.q||b.disabled)return;
 const pair=b.textContent.match(/^(\-?\d+\.\d{5}), (\-?\d+\.\d{5})$/);
 if(!pair)return;
 try{
  if(window.Places?.copyCoords119)return Places.copyCoords119(+pair[1],+pair[2]);
  await navigator.clipboard.writeText(pair[0]);srCopied119(true)
 }catch(_){srCopied119(false)}
};
// Keep the last reliable orientation local to the map, never to route matching.
let lastBearing116=null;
function bearing116(p){
 if(!p||p.last||demo)return null;
 const car=fresh('carState',650);
 if(p.speed>=1.3&&Number.isFinite(p.heading)&&p.accuracy<=25&&
    (!car||car.vEgo>=1.3&&!['park','reverse'].includes(car.gearShifter))){
   lastBearing116={lon:p.lon,lat:p.lat,heading:p.heading}
 }
 const b=lastBearing116;
 if(!b||Math.hypot((b.lon-p.lon)*101000,(b.lat-p.lat)*110900)>150)return null;
 return b.heading
}
let pan107=[0,0],drag107=null,parkCache107=null,painted107=0;
function since107(ms){
 const sec=Math.floor(ms/1000);
 return sec<60?sec+' 秒前':sec<3600?Math.floor(sec/60)+' 分鐘前':Math.floor(sec/3600)+' 小時前'
}
function updatePark107(now){
 const park=position107;
 const course=bearing116(park?park.q:view.fix);
 const visible=showPark107();
 document.body.classList.toggle('park107',visible);
 if(!visible){
   parkFit119=false;parkRoute119=null;
   el('copied119').hidden=true;
   if(parkCache107||pointers108.size)recenter108()
 }
 if(!park)return;
 const q=park.q;
 if(!q||!q.last&&q.speed>1.3)pan107=[0,0];
 if(q){
   const delta=cell?hypot((q.lon-cell.lon)*101000,(q.lat-cell.lat)*111000):1e6;
   if(delta>110&&now-request>1800){request=now;Local.roads(q.lon,q.lat)}
   park.hasArea=delta<220;
   if(!q.last)view.fix=q
 }
 const mode=!q?'等待定位':q.last?'上次位置':q.accuracy>25?'概略位置':'目前位置';
 const detail=!q?(grant107===false?'請允許 Android 精確定位':!enabled107?'請開啟 Android 定位服務':'正在取得 Android 或 C4 座標'):
    q.source+' · ±'+Math.round(q.accuracy)+' m'+(q.last?' · '+since107(q.age):'');
 park.detail=detail;
 if(!el('panel104').hidden)el('fix104').textContent=detail;
 if(!visible)return;
 if(!view.nav){
   el('maneuver').textContent=mode;
   el('next').textContent=detail
 }
 el('source').textContent=q?mode+' · '+(q.last?since107(q.age):q.source):mode;
 el('sync').textContent=q?(course!=null?'車頭朝上 · ±':'等待車頭方向 · ±')+Math.round(q.accuracy)+' m':'';
 el('status').textContent='';
 el('locate107').hidden=!!q&&!q.last;
 el('locate107').textContent=grant107===false?'允許定位':!enabled107?'開啟定位':q?'更新位置':'定位設定';
 el('home107').hidden=!q;
 const b=el('address107');
 b.disabled=!q||!Number.isFinite(q.lat)||!Number.isFinite(q.lon);
 b.textContent=b.disabled?detail:q.lat.toFixed(5)+', '+q.lon.toFixed(5);
 b.setAttribute('aria-label',b.disabled?detail:'複製'+mode+'座標 '+b.textContent);
 parkRoute119=parkLine119(q);
 if(!parkRoute119)parkFit119=false;
 el('fit116').hidden=!parkRoute119;
 el('fit116').textContent=parkFit119?'回到位置':sr108.active?'路線全覽':'前方路線';
 if(!el('settings').hidden)el('diag').textContent+='\n地圖　'+mode+' · '+detail;
 if(parkCache107?.q&&q&&Math.hypot((q.lat-parkCache107.q.lat)*110900,(q.lon-parkCache107.q.lon)*101000)>60)pan107=[0,0];
}
el('dest104').addEventListener('click',()=>{
 if(position107)el('fix104').textContent=position107.detail
});
el('locate107').onclick=()=>{
 if(!enabled107&&window.Position107)Position107.settings();
 else if(grant107===false)Local.allowGps();
 else {heartbeat107();el('settings').hidden=false}
};
let return108=0;
const pointers108=new Map();
function recenter108(){
 parkFit119=false;center119++;atMap=0;
 clearTimeout(return108);pan107=[0,0];zoom=srPrefs.driveZoom||1;
 drag107=null;pointers108.clear();parkCache107=null
}
function later108(){
 clearTimeout(return108);
 if(!pointers108.size)return108=setTimeout(()=>{if(showPark107()&&!demo)recenter108()},12000)
}
el('home107').onclick=()=>{recenter108();heartbeat107()};
for(const k of ['plus','minus'])el(k).addEventListener('click',()=>{if(showPark107()){parkFit119=false;atMap=0;later108()}});
function gesture108(){
 const [a,b]=pointers108.values();
 if(!a)return null;
 if(!b)return {x:a.x,y:a.y};
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,len:Math.max(6,hypot(b.x-a.x,b.y-a.y))}
}
cv.addEventListener('pointerdown',e=>{
 if(!showPark107()||!position107.q||demo||pointers108.size>=2)return;
 parkFit119=false;atMap=0;clearTimeout(return108);cv.setPointerCapture(e.pointerId);
 pointers108.set(e.pointerId,{x:e.clientX,y:e.clientY});drag107=gesture108()
});
cv.addEventListener('pointermove',e=>{
 const d=drag107;
 if(!d||!pointers108.has(e.pointerId)||!showPark107()||!position107.q||demo)return;
 pointers108.set(e.pointerId,{x:e.clientX,y:e.clientY});
 const g=gesture108(),clip=(n,axis)=>Math.max(-axis*.38,Math.min(axis*.38,n));
 const x=d.x-W*.5-pan107[0],y=d.y-H*.535-pan107[1];
 const next=d.len?Math.min(2.4,Math.max(.65,zoom*g.len/d.len)):zoom;
 const ratio=next/zoom;
 pan107=[clip(g.x-W*.5-x*ratio,W),clip(g.y-H*.535-y*ratio,H)];
 zoom=next;drag107=g
});
for(const name of ['lostpointercapture','pointerup','pointercancel'])cv.addEventListener(name,e=>{
 if(pointers108.delete(e.pointerId)){drag107=gesture108();later108()}
});
function drawPark107(){
 const {q,hasArea}=position107;
 const rotation108=-(bearing116(q)??0)*rad;
 const key=[W,H,zoom,parkFit119,rotation108,sr108.key,light,q?.lat,q?.lon,q?.last,q?.accuracy,hasArea,...pan107].join('/');
 if(parkCache107?.route===parkRoute119&&parkCache107?.key===key&&parkCache107.rows===rows&&parkCache107.city===nearby3d&&parkCache107.canvasWidth===cv.width)return;
 parkCache107={route:parkRoute119,key,rows,city:nearby3d,q,canvasWidth:cv.width};
 const color=(sun,moon)=>light?sun:moon;
 ctx.save();
 ctx.fillStyle=color('#e7eee9','#152738');ctx.fillRect(0,0,W,H);
 let cx=W*.5+pan107[0],cy=H*.535+pan107[1],scale=Math.max(.85,Math.min(W/355,H/254))*zoom;
 const co=Math.cos(rotation108),si=Math.sin(rotation108);
 if(parkFit119&&parkRoute119){
   let l=0,r=0,t=0,b=0;
   const mx=111320*Math.cos(q.lat*rad);
   for(let i=sr108.active?.index||0;i<parkRoute119.length;i++){
     const pt=parkRoute119[i],dx=(pt[0]-q.lon)*mx,dy=(q.lat-pt[1])*110900;
     const x=dx*co-dy*si,y=dx*si+dy*co;
     l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
   }
   const top=document.querySelector('header').getBoundingClientRect().bottom+26;
   const bottom=Math.max(top+32,el('park107').getBoundingClientRect().top-24);
   scale=Math.min(scale,(W-150)/Math.max(r-l,1),(bottom-top)/Math.max(b-t,1));
   cx=W/2-(l+r)*scale/2;cy=(top+bottom)/2-(t+b)*scale/2
 }
 const coords=pt=>{
   const x=(pt[0]-q.lon)*111320*Math.cos(q.lat*rad)*scale,y=(q.lat-pt[1])*110900*scale;
   return [cx+x*co-y*si,cy+x*si+y*co]
 };
 const labels=[],paths=[new Path2D(),new Path2D(),new Path2D()];
 let count=0;
 if(q&&hasArea){
   ctx.fillStyle=color('#d6dedc','#233a4c');
   const blocks=new Path2D();
   for(const obj of nearby3d){
     if(obj.kind===4||obj.kind>5||obj.ring.length<3)continue;
     const [x,y]=coords(obj.center);
     if(x< -100||x>W+100||y< -100||y>H+100)continue;
     const ring=obj.ring;
     blocks.moveTo(...coords(ring[0]));
     for(let j=1;j<ring.length;j++)blocks.lineTo(...coords(ring[j]));
     blocks.closePath()
   }
   ctx.fill(blocks);
   for(const row of rows){
     const pts=row[6];if(!pts||pts.length<2)continue;
     const name=row[1]?.[0]||'',rank=Math.max(...(row[9]||[0]))>=2?2:name?1:0;
     let best=null,prev=coords(pts[0]);
     for(let j=1;j<pts.length;j++){
       const b=coords(pts[j]),[x,y]=prev,[u,v]=b;prev=b;
       if(Math.max(x,u)<-10||Math.max(y,v)<-10||Math.min(x,u)>W+10||Math.min(y,v)>H+10)continue;
       paths[rank].moveTo(x,y);paths[rank].lineTo(u,v);count++;
       if(!name||name.length>16)continue;
       const dx=u-x,dy=v-y,len=hypot(dx,dy);
       if(len<2)continue;
       const t=Math.max(.12,Math.min(.88,((W*.5-x)*dx+(H*.5-y)*dy)/(len*len)));
       const a=x+t*dx,c=y+t*dy;
       if(a<64||c<85||a>W-82||c>H-65||hypot(a-cx,c-cy)<46)continue;
       let theta=Math.atan2(dy,dx);
       if(theta>Math.PI/2)theta-=Math.PI;
       if(theta< -Math.PI/2)theta+=Math.PI;
       if(!best||best.len<len)best={a,c,name,theta,len,rank}
     }
     if(best)labels.push(best)
   }
   ctx.lineCap='round';ctx.lineJoin='round';
   for(const edge of [true,false])for(let i=0;i<3;i++){
     ctx.strokeStyle=edge?color('#c4cfcf','#0b1b29'):i===2?color('#ffe1a4','#83643b'):color('#fefefe','#395368');
     ctx.lineWidth=Math.min(23,Math.max(3,scale*[3.2,5.3,7.5][i]))+(edge?2.1:0);
     ctx.stroke(paths[i])
   }
   labels.sort((a,b)=>b.rank-a.rank||b.len-a.len);
   ctx.font='600 13px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
   const used=[];
   for(const p of labels){
     if(used.length>=18)break;
     if(used.some(t=>t.name===p.name||hypot(p.a-t.a,p.c-t.c)<85))continue;
     used.push(p);ctx.save();ctx.translate(p.a,p.c);ctx.rotate(p.theta);
     ctx.lineWidth=3;ctx.strokeStyle=color('#ffffffed','#193448');ctx.fillStyle=color('#455969','#d1e3f4');
     ctx.strokeText(p.name,0,0);ctx.fillText(p.name,0,0);ctx.restore()
   }
 }
 painted107=count;
 if(q){
   if(parkRoute119&&(parkFit119||!sr108.active||!sr108.key)){
     ctx.beginPath();ctx.strokeStyle='#1581ef';ctx.lineWidth=5;ctx.lineJoin='round';
     for(let i=sr108.active?.index||0;i<parkRoute119.length;i++)ctx.lineTo(...coords(parkRoute119[i]));
     ctx.stroke()
   }else if(!q.last)sr108.parked(ctx,coords);
   const accent=q.last?color('#ae6614','#e89d3f'):'#1676ef';
   function circle(r,fill,stroke,width){
     ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);
     ctx.fillStyle=fill;ctx.fill();
     if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
   }
   circle(Math.max(6,q.accuracy*scale),accent+'21',accent+'59',1.4);
   ctx.shadowBlur=10;ctx.shadowColor='#0e264455';ctx.shadowOffsetY=3;
   circle(19,accent,'white',3);
   ctx.shadowBlur=0;ctx.shadowOffsetY=0;
   // Front-view pictogram, no directional arrow without a measured course.
   ctx.save();ctx.translate(cx,cy);ctx.fillStyle='#fff';
   polygon([[-11,6],[-11,-2],[-8,-4],[-6,-9],[6,-9],[8,-4],[11,-2],[11,6]],'#ffffff');
   polygon([[-6,-3],[-4,-7],[4,-7],[6,-3]],accent);
   ctx.fillStyle=accent;ctx.fillRect(-9,0,5,2.5);ctx.fillRect(4,0,5,2.5);
   ctx.fillStyle='#ffffff';ctx.fillRect(-10,5,4,4);ctx.fillRect(6,5,4,4);ctx.restore();
   ctx.font='600 12px system-ui';ctx.textAlign='left';ctx.fillStyle=color('#325268','#d3e6f2');
   const metres=[20,50,100,200,500,1000,2000,5000,10000,20000,50000].find(m=>m*scale>=38)||50000;
   ctx.fillText(metres+' m',17,H-49);ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=2;
   ctx.beginPath();ctx.moveTo(17,H-42);ctx.lineTo(17+metres*scale,H-42);ctx.stroke();
   if(!count){
     ctx.textAlign='center';
     ctx.fillText(hasArea?'附近暫無道路資料':'讀取台灣道路中',cx,cy+43)
   }
 }
 ctx.restore()
}
