let seen106=null,previous106=null,seq106=-1,lastSeen106=0,using106=srPrefs.vision116!==false&&srPrefs.local124!==false,live106=false;
const pairs124=new Map();
let phase106=0,last106=0,road106=null;
const unified106=()=>srPrefs.road106!==false&&(!demo||previewCity<0);
function controls106(){
 el('road106').textContent=srPrefs.road106===false?'路面 · 經典':'路面 · SR';
 el('start106').textContent=using106?'關閉本機辨識':'Android 輔助辨識'
}
function reset106(){
 seen106=previous106=null;seq106=-1;vision124.clear();roadObjects124.clear();pairs124.clear();light124=null;
 el('watch106').hidden=true
}
function stop106(){
 if(live106&&window.Vision)Vision.stop();
 live106=false;reset106()
}
function poll106(){
 if(srPrefs.vision116===false||!using106||paused||document.hidden||demo||!window.Vision){
   if(live106)stop106();
   if(using106)el('info106').textContent=demo?'預覽不讀取影像':'已暫停';
   return
 }
 if(!live106){Vision.start();live106=true}
 const target=socket?.readyState===1&&validIP(ip)?ip:'';
 let p=JSON.parse(Vision.poll(target));
 el('info106').textContent=!target&&window.Bridge111?(Bridge111.status()==='verified'?'等待 C4 資料連線':'請先授權導航，才能讀取前鏡頭'):p.status||'等待啟動';
 if(!p.data||p.age>=1200||!target){reset106();return}
 const d=p.data;
 if(d.seq!==seq106){
   const item=read106(d);
   const at=clock()-p.age;onDetector124(d,at);
   const prior=pairs124.get(d.src);
   if(d.src!==1&&d.src!==2){
     seen106=prior&&d.seq>prior.seq&&at>prior.at&&at-prior.at<1100?stable106(prior.item,item):null;
     lastSeen106=at
   }else if(clock()-lastSeen106>=1100)seen106=null;
   pairs124.set(d.src,{item,at,seq:d.seq});
   previous106=item;seq106=d.seq
 }
 const b=seen106?.boxes||[],pair=seen106?.pair;
 const types=pair?.types.map(x=>x==='solid'?'實':x==='dash'?'虛':'?').join(' / ');
 el('info106').textContent+=' · 分割 '+d.lines.length+' · LSTR '+d.curves.length+' · 物件 '+b.length+(types?' · '+types:'');

}
el('road106').onclick=()=>{
 srPrefs.road106=srPrefs.road106===false;controls106();cachedMap=null;
 if(window.Places)Places.save(JSON.stringify(srPrefs))
};
el('start106').onclick=()=>{
 if(!window.Vision){el('info106').textContent='需要 Android SR 106';return}
 using106=!using106;srPrefs.local124=using106;window.Places?.save(JSON.stringify(srPrefs));
 if(!using106){stop106();el('info106').textContent='辨識已關閉'}
 controls106();poll106()
};
controls106();
setInterval(poll106,200);
document.addEventListener('visibilitychange',poll106);
// At a red light position.x may collapse to centimetres. A short, dim
// guide requires both current lane estimates and three consistent frames.
// Use the observed samples only, never extrapolate a movement command.
let wait116=null;
function stopGuide116(model,car,age,now){
 const clear=()=>{wait116=null;return []};
 if(!model||!Number.isInteger(model.frameId)||!(model.frameAge>=0&&model.frameAge<=6)||
    !(age>=0&&age<350)||car?.gearShifter!=='drive'||car.canValid!==true||car.canTimeout||
    !(car.vEgo>=-.03&&car.vEgo<3)||(car.vEgo>.3&&(car.leftBlinker||car.rightBlinker)))return clear();
 const a=model.laneLines?.[1],b=model.laneLines?.[2],q=model.laneLineProbs;
 if(!(q?.[1]>=.20&&q[2]>=.20&&a?.x&&a.y&&b?.x&&b.y))return clear();
 const pts=[];
 for(let i=0;i<32;i++){
   const z=a.x[i],l=a.y[i],r=b.y[i],x=(l+r)/2;
   if(![x,z,l,r,b.x[i]].every(Number.isFinite)||z!==b.x[i]||z<0||z>12||
      !(r-l>2.65&&r-l<4.1&&Math.abs(x)<.72))break;
   const prev=pts.at(-1);
   if(prev?(z<=prev[1]||z-prev[1]>3||Math.abs(x-prev[0])>.1+.15*(z-prev[1])):z>1)break;
   pts.push([x,z])
 }
 if(pts.length<4||pts.at(-1)[1]<8)return clear();
 const id=model.frameId,prev=wait116,ts=now-age;
 if(prev&&prev.id===id)return now-prev.ts<350&&prev.n>=3?prev.pts:[];
 const same=prev&&id>prev.id&&ts>prev.ts&&ts-prev.ts<350&&
    prev.pts.every(([x,z],i)=>z>8||pts[i]?.[1]===z&&Math.abs(x-pts[i][0])<.25);
 if(Math.max(q[1],q[2])<(same&&prev.n>=3?.25:.30))return clear();
 wait116={pts,id,ts,n:same?prev.n+1:1};
 return wait116.n>=3?pts:[]
}
function windowLight125(){return light}
function scene106(m,r,camera,filtered,pred,now){
 const seen=!demo&&now-lastSeen106<1200?seen106:null;
 if(demo)camera={x:0,z:0,c:1,s:0};
 // Never drag an adjacent parallel road onto the car when the map rules
 // it out, or when two elevations are plausible and the offset exceeds a lane.
 const conflict=r&&r.distance>3.5&&(m.reason==='高架／平面不明'||
   m.align&&Math.abs(m.align.x-r.path[0]?.[0])>3.5||!r.matched116&&r.distance>view.fix?.accuracy+2&&!sharedOffset116(r,m,view.fix,pred));
 const usable=r&&!r.cornerOnly&&(demo||(!conflict&&r.distance<10&&view.fix?.accuracy<=15&&now-view.fix.ts<2500));
 const map=usable?r.path:m.align?m.corridor||m.path:[];
 let road=road106=corridor106(filtered,lane105.info(now),map,camera,pred,seen);
 const car=fresh('carState',650);
 const guide=stopGuide116(!demo&&filtered&&showPrediction?currentModel():null,
   car,now-(frames.modelV2?.changed??frames.modelV2?.ts),now);
 if(!road?.near&&!pred.length&&guide.length){
   const short=corridor106(null,{},map,camera,guide);
   if(short?.near){road=road106=short;road.wait=true}
 }
 const speed=demo?12:(car?.vEgo??view.fix?.speed??0);
 if(last106&&speed>0&&speed<70)phase106=(phase106+Math.min(.15,Math.max(0,(now-last106)*.001))*speed)%9;
 last106=now;
 srCamera=camera;
 try{
   if(enhance125.active()){enhance125.back(camera&&road&&m.align?{...m,edges:m.edges.filter(e=>!m.matched?.has(e))}:m)}else if(camera){
     const omit=road&&m.align?m.matched:null;
     const bg=omit?{...m,edges:m.edges.filter(e=>!omit.has(e))}:m;
     paintMap(bg)
   }else paintMap(m)
 }finally{srCamera=null}
 if(!road){
   if(map.length&&(!r&&!filtered||usable)){
     srCamera=camera;
     try{stroke(map,r?'#37bafa':'#eaa946',3,!r)}finally{srCamera=null}
   }
   return
 }
 const {nodes,width,bounds,painted,end,near,types}=road;
 const unresolved=painted&&!demo&&lane105.info(now).total>bounds[0]+bounds[1]+1;
 const left=-(bounds[0]+.5)*width,right=(bounds[1]+.5)*width;
 function point(p,t){return project(p.x+t*p.nx,p.z+t*p.nz)}
 function band(a,b,fill,pts=nodes){
   if(pts.length<2)return;
   let poly=pts.map(p=>point(p,a));
   for(let i=pts.length-1;i>=0;i--)poly.push(point(pts[i],b));
   polygon(poly,fill)
 }
 function slice(d){
   let i=1;
   while(i+1<nodes.length&&nodes[i].d<d)i++;
   let a=nodes[i-1],b=nodes[i],t=Math.max(0,Math.min(1,(d-a.d)/(b.d-a.d)));
   return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,nx:a.nx+(b.nx-a.nx)*t,nz:a.nz+(b.nz-a.nz)*t,d}
 }
 const far=nodes[nodes.length-1].d;
 const light=enhance125.active()?enhance125.sunny():windowLight125();
 const asphalt=ctx.createLinearGradient(0,H*.1,0,H);
 asphalt.addColorStop(0,light?'#a2adb9':'#384b64');
 asphalt.addColorStop(.5,light?'#81909e':'#2d3c52');
 asphalt.addColorStop(1,light?'#718290':'#202d40');
 ctx.save();
 // Leave an unmarked ground plane behind objects beyond the painted lane.
 // Its tint is separate from asphalt and does not imply extra drivable lanes.
 if(showCars&&!demo&&!overhead){
   for(const [margin,alpha] of [[5.5,.10],[4,.12],[2.5,.13]]){
     ctx.globalAlpha=alpha;
     band(left-margin,right+margin,light?'#91a69d':'#41556a')
   }
   ctx.globalAlpha=1
 }
 if(unresolved)band(left-2.3,right+2.3,light?'#7a8995':'#28394d');
 else band(left-1.15,right+1.15,light?'#718677':'#193d3e');
 if(!unresolved)band(left-.72,right+.72,light?'#596974':'#142234');
 band(left-.47,right+.47,asphalt);
 const color=light?'#ffffffef':'#e6f3fff0';
 if(painted){
   band(-width*.5,width*.5,'#cfeeff17');
   for(let j=-bounds[0];j<=bounds[1]+1;j++){
     const pos=(j-.5)*width;
     const outer=j===-bounds[0]||j===bounds[1]+1;
     const dash=types[j]?types[j]==='dash':!outer||unresolved;
     if(!dash)band(pos-.075,pos+.075,color);
     else {
       for(let d=-9-phase106;d<far;d+=9){
         band(pos-.07,pos+.07,color,[slice(d),slice(d+1.6),slice(d+3.2)])
       }
     }
   }
 }else{
   band(left-.22,left-.10,'#c7d4df88');band(right+.10,right+.22,'#c7d4df88')
 }
 if(enhance125.active()){
    const fade=ctx.createLinearGradient(0,0,0,H*.40);
    fade.addColorStop(0,light?'#d9ebf6':'#254566');fade.addColorStop(.48,light?'#d9ebf6e0':'#254566d9');fade.addColorStop(1,'#6a93bb00');
    band(left-2,right+2,fade);
    for(const edge of [left-.58,right+.58])band(edge-.045,edge+.045,light?'#f1ffff':'#57b7cb98');
 }
 const arc=!road.wait&&(!conflict||!m.align&&m.reason==='路段終點')&&turnOverlay116(r,m,view.fix,now,camera,road);
 const blue=arc||(usable?underlay114(map,camera,road,r.matched116):null);
 road.blue=!!blue;road.ribbon=0;
 if(blue)drawBlue114(blue.pts);
 if(showPrediction&&near&&(painted||road.wait||pred.length>1)){
   // The ribbon shows C4's own corridor even when the route turns away.
   // Map confidence and map lateral offset do not govern its lifetime.
   const limit=Math.min(end,painted||road.wait?end:Math.max(0,pred[pred.length-1][1]),62);
   const pts=nodes.filter(p=>p.d>=0&&p.d<=limit);
   if(pts.length>=3){
     road.ribbon=pts.at(-1).d;
     const grad=ctx.createLinearGradient(0,point(pts[0],0)[1],0,point(pts[pts.length-1],0)[1]);
     const colors=srPrefs.ice124?['#157eff','#52ecff','#affaff','#42caff00']:['#73ffe5ed','#61ed90ef','#fae768ed','#ff8c51ee','#ff509ceb','#a679ffe0','#49ccff00'];
     colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
     ctx.globalAlpha=.17;band(-1.05,1.05,grad,pts);
     ctx.globalAlpha=road.wait?.46:.98;band(-.88,.88,grad,pts)
   }
 }
 ctx.restore();
 if(enhance125.active()){
    enhance125.labels(m,camera);
    enhance125.arrows(road,now,view.nav,lanes,now-autoAt,lane105.info(now))
 }
 const [cx,cy,k]=project(0,0);
 let glow=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(14,k*2.25));
 glow.addColorStop(0,'#d8fffec0');glow.addColorStop(.55,'#68ffe662');glow.addColorStop(1,'#46dec400');
 ctx.fillStyle=glow;ctx.fillRect(cx-3*k,cy-3*k,6*k,6*k)
}
function label106(a,label){
 if(!label||a.dRel>36||label==='汽車')return;
 const [x,y,k]=project(-a.yRel,a.dRel);
 ctx.save();ctx.font='600 12px sans-serif';ctx.textAlign='center';
 const width=Math.max(36,Math.ceil(ctx.measureText(label).width)+12);
 ctx.fillStyle='#0b2238dc';ctx.fillRect(x-width/2,y-3*k-16,width,19);
 ctx.fillStyle='#bdf9ff';ctx.fillText(label,x,y-3*k-2);ctx.restore()
}
