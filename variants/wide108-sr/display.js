let seen106=null,previous106=null,seq106=-1,lastSeen106=0,using106=usesAndroid127(visionMode127()),live106=false;
const pairs124=new Map();
let phase106=0,last106=0,road106=null;
const unified106=()=>srPrefs.road106!==false&&(!demo||previewCity<0);
// Both settings entrances share one persisted choice. Android inference always
// requires an explicit local mode, independently of the preview window.
const modes127={
 auto:['自動','Mac 連續回傳 6 組有效雙鏡頭結果才接手，否則用 C4。'],
 mac:['Mac 優先','Mac 連續回傳 2 組有效雙鏡頭結果就接手，否則用 C4。'],
 c4:['僅 C4','只向已配對的 C4 要求辨識。'],
 android:['僅 Android','由車機辨識 C4 影像，停用 C4 空間取樣。'],
 dual:['雙端辨識','C4 和 Android 同時辨識，車機負載較高。'],
 off:['關閉','停止 SR 物件辨識，保留儀表與獨立鏡頭預覽。']
};
function usesAndroid127(mode){
 return mode==='android'||mode==='dual'
}
function depthControl127(){
 const mode=visionMode127(),button=el('depth116');
 button.disabled=mode==='off'||mode==='android';
 const on=!button.disabled&&srPrefs.depth116!==false;
 button.setAttribute('aria-pressed',String(on));
 button.textContent='空間取樣　'+(on?'開':'關')
}
function controls106(){
 el('road106').textContent=srPrefs.road106===false?'路面 · 經典':'路面 · SR';
 const mode=visionMode127();
 el('start106').value=mode;
 for(const button of el('sense116').children)button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
 el('modeNote127').textContent=modes127[mode][1];
 depthControl127();
 if(!using106)el('info106').textContent=modes127[mode][1]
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
 if(!p.data||!Number.isFinite(p.age)||p.age<0||p.age>=950||!target){reset106();return}
 const d=p.data;
 const prior=pairs124.get(d.src),same=d.seq===seq106;
 // An optional late lane pass may enrich this exact frame once. Never count
 // the same objects twice or give the frame a second freshness window.
 if(!same||(d.lanePass127&&prior?.seq===d.seq&&!prior.lane)){
   const item=read106(d);
   const at=same?prior.at:clock()-p.age;
   if(!same){
     if(prior&&prior.engine!==d.engine124)reset106();
     onDetector124(d,at)
   }
   const prev=same?prior.prev:prior&&prior.engine===d.engine124?
     {item:prior.item,seq:prior.seq,at:prior.at}:null;
   if(d.src!==1&&d.src!==2){
     seen106=prev&&d.seq>prev.seq&&at>prev.at&&at-prev.at<1100?stable106(prev.item,item):null;
     lastSeen106=at
   }else if(clock()-lastSeen106>=950)seen106=null;
   pairs124.set(d.src,{item,at,seq:d.seq,prev,lane:!!d.lanePass127,engine:d.engine124});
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
function chooseVision127(mode){
 if(!Object.hasOwn(modes127,mode)||mode===visionMode127())return;
 srPrefs.visionMode=mode;srPrefs.vision116=mode!=='off';
 using106=srPrefs.local124=usesAndroid127(mode);
 if(!using106)stop106();
 perception116.clear();
 controls106();write113();poll106();perception116.status({})
}
for(const [mode,[name]] of Object.entries(modes127)){
 const button=document.createElement('button');
 button.type='button';button.textContent=name;button.dataset.mode=mode;
 button.onclick=()=>chooseVision127(mode);
 el('sense116').append(button);
 el('start106').add(new Option(name,mode))
}
el('start106').onchange=e=>chooseVision127(e.target.value);
controls106();
setInterval(poll106,125);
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
// The offline matcher may stop at a distant undecided junction. Keep the
// common approach only, cut at whichever polyline ends or diverges first.
// Advance along both polylines once, preserving every route vertex.
function approach126(m,r){
 if(!m.align||m.reason==='高架／平面不明'||r.held||r.cornerOnly||
    !(r.distance<=3.5)||!Array.isArray(m.path)||m.path.length<2)return null;
 const make=points=>({points,i:0,d:0,end:0});
 const a=make(r.path),b=make(m.path),path=[];
 function sample(track,d){
   const pts=track.points;
   while(track.end<=d){
     if(track.i+1>=pts.length)return d===track.end?pts[track.i]:null;
     track.d=track.end;
     const p=pts[track.i++],q=pts[track.i];
     track.end+=Math.hypot(q[0]-p[0],q[1]-p[1]);
     if(!Number.isFinite(track.end))return null
   }
   const p=pts[track.i-1],q=pts[track.i],t=(d-track.d)/(track.end-track.d);
   return [p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]
 }
 let d=0,last=0;
 for(let count=0;count<320;count++){
   const p=sample(a,d),q=sample(b,d);
   if(!p||!q||Math.hypot(p[0]-q[0],p[1]-q[1])>1.65)break;
   path.push(p);last=d;
   if(d===190||d===a.end||d===b.end)break;
   d=Math.min(d+5,a.end,b.end,190)
 }
 return last>=8?{...r,path,corner116:null,matched116:false}:null
}
function blueRoute126(m,r,fix,nav,pred,now){
 const age=now-fix?.ts;
 if(!r||!nav||!(nav.remaining>0)||!Array.isArray(r.path)||r.path.length<2||
    !(fix?.accuracy>0&&fix.accuracy<=15)||
    !(r.index!=null?age>=0&&age<1500:age>=-50&&age<2300)||
    !(r.distance>=0&&r.distance<=11))return null;
 if(ambiguousBlue126(m))return approach126(m,r);
 // Test the route against this fix, independently of camera easing. A
 // larger common GNSS offset needs corroboration at three forward points.
 if(r.distance>3.5){
   if(m.align&&Math.abs(m.align.x-r.path[0]?.[0])>3.5)return null;
   if((r.distance>=10||!r.matched116&&r.distance>fix.accuracy+2)&&!sharedOffset116(r,m,fix,pred)){
     // At a segment end only the measured, independently checked turn
     // may still be drawn. Never use its unconfirmed straight chord.
     if(r.corner116&&!m.align&&m.reason==='路段終點')return {...r,cornerOnly:true};
     return null
   }
 }
 return r
}
function scene106(m,r,camera,filtered,pred,now){
 const seen=!demo&&now>=lastSeen106&&now-lastSeen106<950?seen106:null;
 if(demo)camera={x:0,z:0,c:1,s:0};
 const route=demo?r:blueRoute126(m,r,view.fix,view.nav,pred,now);
 const usable=route&&!route.cornerOnly;
 const map=usable?route.path:m.align?m.corridor||m.path:[];
 const projectBlue=road=>usable&&underlay114(map,camera,road,route.matched116,!demo&&!route.held);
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
   const blue=projectBlue(null);
   if(blue)drawBlue114(blue.pts);
   else if(map.length&&!r&&!filtered){
     srCamera=camera;
     try{stroke(map,'#eaa946',3,true)}finally{srCamera=null}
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
 const arc=!road.wait&&route&&turnOverlay116(route,m,view.fix,now,camera,road);
 const blue=arc||projectBlue(road);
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
function label106(a,label,roof){
 if(!label||a.dRel>48||label==='汽車'||!Number.isFinite(roof))return;
 const [x]=project(-a.yRel,a.dRel);
 if(x<0||x>W||roof<24||roof>H)return;
 ctx.save();ctx.font='bold 14px sans-serif';ctx.textAlign='center';
 const width=Math.max(40,Math.ceil(ctx.measureText(label).width)+14);
 const left=Math.max(0,Math.min(W-width,x-width/2)),top=roof-25;
 ctx.fillStyle='#071c31ed';ctx.fillRect(left,top,width,22);
 ctx.fillStyle='#e2fcff';ctx.fillText(label,left+width/2,top+16);ctx.restore()
}
