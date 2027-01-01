// Legacy opt-outs take precedence over defaults. The old default included
// local inference, so do not start Android without an explicit new choice.
function visionMode127(){
 const mode=srPrefs.visionMode;
 if(srPrefs.vision116===false||mode==='off')return 'off';
 if(mode==='android'||mode==='dual')return srPrefs.local124===false?'c4':mode;
 if(mode==='auto'||mode==='mac'||mode==='c4')return mode;
 return srPrefs.local124===false?'c4':'auto'
}
// The entire camera path is observation-only. Deadlines start at the request,
// not receipt. Never hold a green lamp, clone a radar car or fill unseen ground.
const perception116=(()=>{
 const labels={person:'行人',bicycle:'單車',motorcycle:'機車',truck:'貨車',bus:'巴士',car:'汽車',van:'廂型車'};
 const kinds=new Map(Object.entries(labels).map(([k,v])=>[v,k]));
 const colors={red:'紅',yellow:'黃',green:'綠',unknown:'?'};
 let packet=null,stamp=-Infinity,blink='',phase=0;
 const forward=()=>{
   const car=fresh('carState',650);
   return !!car&&!demo&&!paused&&!document.hidden&&!position107&&
     !['park','reverse','neutral'].includes(car.gearShifter)&&fresh('deviceState',3000)?.started!==false
 };
 function request(){
   // Warm the paired detector on SR open, including Park. Keep driving
   // overlays gated by forward() and never start the camera preview here.
   const visionMode=visionMode127();
   const scene=visionMode!=='off'&&visionMode!=='android'&&!demo&&!paused&&!document.hidden&&
     fresh('deviceState',3000)?.started!==false&&fresh('carState',650)?.gearShifter!=='reverse';
   return {instruments:true,visionMode,scene,space:scene&&srPrefs.depth116!==false}
 }
 function clear(){packet=null;stamp=-Infinity;blink=''}
 function accept(p,t){
   if(!p||typeof p!=='object'||!Number.isFinite(t)){clear();return}
   if(t<stamp)return;
   stamp=t;packet=p
 }
 // N16 and the other driving models already supply modelV2 in car coordinates.
 // A low return alone may be a pavement. Never extend a boundary past its samples.
 function insideRoad(model,z,x){
   function edge(i){
     const line=model?.roadEdges?.[i],sigma=model?.roadEdgeStds?.[i];
     if(!line?.x||!line?.y||!Number.isFinite(sigma)||sigma<0||sigma>=1.5)return NaN;
     for(let j=1;j<Math.min(line.x.length,line.y.length,64);j++){
       const a=line.x[j-1],b=line.x[j],u=line.y[j-1],v=line.y[j];
       if(![a,b,u,v].every(Number.isFinite)||b<=a||b-a>8||Math.max(Math.abs(u),Math.abs(v))>24)return NaN;
       if(z>=a&&z<=b)return u+(v-u)*(z-a)/(b-a)+(i===0?1:-1)*(.25+sigma*.5)
     }
     return NaN
   }
   return x>edge(0)&&x<edge(1)
 }
 function sideSamples(pts){
   if(!pts.length)return [];
   const model=fresh('modelV2',260);
   return pts.filter(([z,x])=>z<=22&&Math.abs(x)<=8&&insideRoad(model,z,x))
 }
 function read(now){
   if(!forward()){packet=null;stamp=now;return {}}
   if(!packet||now<stamp||now-stamp>=800)return {};
   const p=packet,age=now-stamp;
   let meters=age<500?p.meters:null;
   const ttl=(ms,cap)=>ms==null?cap:Number.isFinite(ms)?Math.max(0,Math.min(ms,cap)):0;
   if(meters&&age>=ttl(meters.steerMs,200))meters={...meters,steer:null};
   if(meters&&age>=ttl(meters.selectedMs,350))meters={...meters,selected:null,preHud:null};
   const mode=visionMode127(),source=p.visionSource??'c4';
   if(mode==='off'||mode==='android')return {meters};
   const macMs=source==='mac'&&Number.isInteger(p.macResultMs)&&p.macResultMs>=0&&p.macResultMs<=350?p.macResultMs:null;
   const base={meters,status:p.status,reason:p.reason,macState:p.macState,macMs};
   if(p.status!=='ok')return base;
   // Drop late or mismatched scene data but preserve independent instruments.
   if(source!=='c4'&&(source!=='mac'||(mode!=='mac'&&mode!=='auto')||
      (p.macState!=null&&p.macState!=='active')))return {...base,status:'unavailable'};
   const fresh=(key,limit)=>Number.isFinite(p[key])&&age<Math.min(limit,p[key]);
   const list=(k,n)=>Array.isArray(p[k])?p[k].slice(0,n).filter(Array.isArray):[];
   const valid=(z,x)=>Number.isFinite(z)&&Number.isFinite(x)&&z>=1&&z<=65&&Math.abs(x)<=18;
   const front=srPrefs.depth116!==false&&fresh('spaceMs',900);
   const wide=srPrefs.depth116!==false&&fresh('wideMs',600);
   const rows=fresh('ttl',650)&&Array.isArray(p.objects)?p.objects.slice(0,24):[];
   const objects=rows.filter(r=>Array.isArray(r)&&Object.hasOwn(labels,r[0])&&valid(r[1],r[2]));
   const bikes=new Map();
   if(fresh('bikeMs',450))for(const [i,velocity,trail] of list('bikes',8)){
     const row=rows[i];
     if(!Number.isInteger(i)||!objects.includes(row)||row[0]!=='motorcycle'||!Number.isFinite(velocity)||
        Math.abs(velocity)<.5||Math.abs(velocity)>12||!Array.isArray(trail)||trail.length<4||trail.length>5||
        !trail.every(pt=>Array.isArray(pt)&&valid(pt[0],pt[1])))continue;
     const [z,x]=trail.at(-1);
     if(Math.abs(z-row[1])>.08||Math.abs(x-row[2])>.08||(x-trail[0][1])*velocity<=0)continue;
     bikes.set(row,{velocity,trail})
   }
   const mixed=fresh('mixedMs',350);
   const track=fresh('trackMs',350)&&['paired','handoff','conflict'].includes(p.lampTrack)?p.lampTrack:'';
   const lamps=!mixed&&track!=='conflict'&&fresh('lampMs',550)?list('lamps',12).filter(a=>a.length>=6&&Object.hasOwn(colors,a[4])):[];
   const hints={red:'紅光',green:'綠光',leftUp:'左轉＋直行綠箭頭',mixed:'紅綠並亮'};
   const night=!mixed&&!track&&!lamps.length&&fresh('nightMs',350)&&fresh('ttl',650)&&
     Array.isArray(p.lenses)&&p.lenses.includes('road')&&typeof p.night116==='string'&&Object.hasOwn(hints,p.night116)?hints[p.night116]:'';
   const points=(k,on)=>on?list(k,96).filter(([z,x])=>valid(z,x)&&z<=46):[];
   const side=sideSamples(points('wideGround',wide));
   const sideCells=points('wideCells',wide);
   return {...base,visionSource:fresh('ttl',650)?source:null,objects,lamps,mixed,track,night,bikes,side,sideCells,depth:front||wide,
     cells:points('cells',front),ground:points('ground',front),
     lenses:fresh('ttl',650)&&Array.isArray(p.lenses)?p.lenses.filter(x=>x==='wide'||x==='road'):[]}
 }
 function paintSpace(p,radar){
   if(!p.depth||overhead&&srPrefs.lanes113!==true)return;
   const cells=[...p.cells,...p.sideCells];
   const barriers=[...cells,...p.objects.map(a=>[a[1],a[2]])];
   if(radar?.leadOne?.status)barriers.push([radar.leadOne.dRel,-radar.leadOne.yRel]);
   if(radar?.leadTwo?.status)barriers.push([radar.leadTwo.dRel,-radar.leadTwo.yRel]);
   ctx.save();
   const dot=(z,x,r,fill)=>{
     const [u,v,k]=project(x,z);
     ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(u,v,Math.max(1,r*k),Math.max(1,r*.47*k),0,0,2*Math.PI);ctx.fill()
   };
   const occupied=new Set();
   for(const [samples,side] of [[p.ground,false],[p.side,true]])for(const [z,x] of samples){
     const key=Math.floor(z)+','+Math.floor(x);
     if(occupied.has(key)||Math.abs(x)>8||barriers.some(([d,y])=>d<=z+1.7&&Math.abs(y-x*d/z)<1.05))continue;
     occupied.add(key);
     dot(z,x,.17,side?(light?'#5e43adcf':'#b9a3ffdf'):(light?'#007a78bd':'#62efdcbe'))
   }
   for(const [z,x] of cells){
     const [u,v,k]=project(x,z);
     ctx.fillStyle='#ffad4536';ctx.strokeStyle='#fcb762';ctx.lineWidth=1.2;
     ctx.fillRect(u-.43*k,v-.89*k,.86*k,.89*k);ctx.strokeRect(u-.43*k,v-.89*k,.86*k,.89*k)
   }
   ctx.restore()
 }
 // A single camera sees the tyre contact point, while the radar reports the
 // nearest surface. Match by bearing as well as range, one label per target.
 // Only presentation changes. Keep every radar track and its original range.
 function associate(objects,drawn){
   const matches=new Map(),used=new Set(),pairs=[];
   for(const row of objects){
     const [kind,z,x]=row;
     if(!['car','truck','bus','van','motorcycle','bicycle'].includes(kind))continue;
     const large=kind==='truck'||kind==='bus';
     for(const track of drawn){
       const d=track.dRel,y=-track.yRel;
       if(!(d>1&&Number.isFinite(y)))continue;
       const dz=z-d,lateral=Math.abs(x-y);
       const sideways=Math.abs(x*d-y*z)/Math.max(d,z);
       const depth=1.6+.075*z;
       const close=Math.abs(dz)<depth&&lateral<.82+.021*z;
       const tolerance=Math.min(large?8:6,1.5+(large ? .46 : .30)*d);
       const aligned=dz>=0&&dz<tolerance&&lateral<(large?1.65:1.3)&&sideways<Math.min(1.15,.5+.04*d);
       // At oblique angles a range error shifts the lateral estimate too.
       // Permit a wider depth gate only for an almost identical bearing
       // with a radar return, while preserving a one-to-one assignment.
       const sameRay=track.radar===true&&d>=5&&dz>=0&&dz<Math.min(large?9:8,.40*z)&&
         sideways<.45&&lateral<2;
       // A stopped lead can have a short bumper range and a more distant
       // projected contact. Do not add a second car on the same sightline.
       const bumper=track.radar===true&&d<5&&Math.abs(track.vRel)<1.5&&
         Math.abs(y)<.65&&lateral<.38&&sideways<.25&&dz>=0&&dz<3&&z<2*d;
       const bike=kind==='motorcycle'||kind==='bicycle';
       const bikeMatch=lateral<.52+.012*z&&Math.abs(dz)<1+.18*z;
       if(bike?bikeMatch:close||aligned||sameRay||bumper)pairs.push({row,track,score:Math.abs(dz)/depth+lateral+sideways})
     }
   }
   for(const a of pairs.sort((a,b)=>a.score-b.score)){
     if(matches.has(a.row)||used.has(a.track))continue;
     matches.set(a.row,a.track);used.add(a.track)
   }
   return matches
 }
 let lastRender127=-Infinity;
 function actors(p,drawn,lead,hints){
   const now=clock();
   const sample=now-lastRender127>=5000&&showCars&&srPrefs.vision116!==false&&forward()&&
     fresh('carState',650)?.gearShifter==='drive'&&typeof window.Bridge111?.rendered127==='function';
   let people=0,bikes=0,trucks=0;
   if(sample)lastRender127=now;
   if(sample&&!p.objects?.length&&!drawn.length)window.Bridge111.rendered127(0,0,0);
   if(!showCars||(!p.objects?.length&&!drawn.length))return;
   // Keep radar coordinates and lead identity. The camera may only refine
   // the visual type. Draw each matched vehicle exactly once, back to front.
   const rows=p.objects||[],matches=associate(rows,drawn),types=new Map();
   for(const [row,a] of matches)types.set(a,row[0]);
   const queue=drawn.map(a=>[types.get(a)||kinds.get(hints?.get(a))||'car',a.dRel,-a.yRel,a]);
   for(const row of rows)if(!matches.has(row))queue.push(row);
   ctx.save();
   for(const row of queue.sort((a,b)=>b[1]-a[1])){
     const [kind,z,x,track]=row;
     // Beyond the visible corridor the projection would place a car in the sky.
     if(z>65&&unified106()&&road106?.end&&z>road106.end)continue;
     const motion=p.bikes?.get(row);
     const label=motion?(motion.velocity>0?'機車 右移':'機車 左移'):labels[kind];
     if(motion){
       // Observed contacts in the current car frame. Never extend the line ahead.
       ctx.save();ctx.strokeStyle=light?'#b14e00':'#ffbf5c';ctx.lineWidth=2.4;ctx.lineCap='round';
       for(let j=1;j<motion.trail.length;j++){
         const [a,b]=motion.trail[j-1],[c,d]=motion.trail[j];
         const [u,v]=project(b,a),[s,t]=project(d,c);
         ctx.globalAlpha=j/motion.trail.length;ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(s,t);ctx.stroke()
       }
       ctx.restore()
     }
     const roof=models123.draw(kind,x,z,!!lead&&track===lead);
     if(sample&&Number.isFinite(roof)){
       const [cx,cy]=project(x,z);
       if(cx>=0&&cx<W&&cy>=0&&roof<H){
         if(kind==='person')people++;
         if(kind==='motorcycle')bikes++;
         if(kind==='truck')trucks++
       }
     }
     label106({dRel:z,yRel:-x},label,roof)
   }
   ctx.restore();
   if(sample)window.Bridge111.rendered127(people,bikes,trucks)
 }
 function lights(car){
   const active=car&&!demo;
   const key=active?Number(!!car.leftBlinker)+2*Number(!!car.rightBlinker):0;
   if(blink!==key){blink=key;phase=clock()}
   const brake=active&&car.brakeLights===true;
   const on=key&&(clock()-phase)%720<395;
   const box=el('speedBox');
   box.classList.toggle('braking116',!!brake);
   box.classList.toggle('left116',!!(on&&key&1));box.classList.toggle('right116',!!(on&&key&2));
   const lamps=active&&window.srLamps139?.read?.();
   if(!on&&!brake&&!lamps?.tailLights)return;
   ctx.save();
   if(brake){
     ctx.fillStyle=ctx.shadowColor='#ff2639';ctx.shadowBlur=9;
     ctx.fillRect(-.23,-.355,.46,.048)
   }
   // Only the rear pixel clusters blink. Retain the high mount and
   // innermost brake pixel when braking and signalling at the same time.
   for(const side of [-1,1]){
     const turn=on&&(side<0?key&1:key&2);
     for(let i=0;i<4;i++){
       const amber=turn&&(!brake||i>0);
       if(!amber&&!brake&&!lamps?.tailLights)continue;
       ctx.fillStyle=ctx.shadowColor=amber?'#ffb415':brake?'#ff2639':'#b32335';ctx.shadowBlur=amber?12:brake?6:2;
       ctx.fillRect((.23+i*.058)*side-.024,amber?-.245:-.23,amber?.057:.048,amber?.116:.09)
     }
   }
   ctx.restore()
 }
 // Only the idle badge needs pairing status. Keep sensor data, lamps
 // and vehicle state live even between badge refreshes.
 let linkRef,linkValue,linkTime=-Infinity;
 function waitingBadge(){
   const bridge=globalThis.Bridge111,now=clock();
   if(bridge!==linkRef||now<linkTime||now-linkTime>=300){
     linkRef=bridge;linkTime=now;linkValue=bridge?.status?.()
   }
   return linkValue==='preview'?'尚未配對 C4':linkValue==='bad_key'?'請重新配對 C4':
     linkValue&&linkValue!=='verified'?'等待 C4 配對連線':'等待鏡頭資料'
 }
 const macReasons={idle:'Mac 待命',waiting:'等候 Mac',busy:'Mac 忙碌',stale:'Mac 逾時',off:'Mac 未開',
    unavailable:'雙鏡頭未就緒',warming:'Mac 測試連線中'};
 function status(data){
   const lamps=el('signals116'),seen=(data.lamps||[]).map(x=>x[4]);
   const conflict=data.track==='conflict';
   const signature=data.mixed?'mixed':(data.track||'')+'|'+seen.join('/')+'|'+(data.night||'');
   if(lamps.dataset.state!==signature){
     lamps.hidden=!data.mixed&&!conflict&&!seen.length&&!data.night;
     lamps.dataset.state=signature;
     lamps.replaceChildren();
     if(data.mixed)lamps.textContent='紅綠並亮 · 車道未判定';
     else if(conflict)lamps.textContent='雙鏡燈色不一致';
     else if(data.night&&!seen.length)lamps.textContent='疑似'+data.night+' · 車道未判定';
     else if(seen.length){
       const caption=document.createElement('small');
       caption.textContent=data.track==='paired'?'雙鏡追蹤':data.track==='handoff'?'號誌接續':'號誌';lamps.append(caption);
       for(const color of seen.slice(0,2)){
         const lamp=document.createElement('b');lamp.className=color;
         for(const bulb of ['red','yellow','green']){
           const lens=document.createElement('i');
           if(color===bulb)lens.className='lit';
           lamp.append(lens)
         }
         const label=document.createElement('span');label.textContent=colors[color];
         lamp.append(label);lamps.append(lamp)
       }
       if(seen.length>2)lamps.append('+'+(seen.length-2))
     }
   }
   const lenses=data.lenses||[];
   const car=fresh('carState',650);
   const pause=({park:'P 檔',reverse:'R 檔',neutral:'N 檔'})[car?.gearShifter];
   const mode=visionMode127(),local=mode==='android'||mode==='dual';
   const frame=local&&vision124.get(false);
   const age=frame?clock()-frame.at:Infinity,localReady=age>=0&&age<950;
   const started=fresh('deviceState',3000)?.started!==false;
   const sensor=mode==='off'?'辨識已關':pause?pause+' · 前方辨識暫停':
     !car?'等待車訊':!started?'辨識暫停':
     mode==='android'?(localReady?'前鏡頭':'等待 Android 辨識'):data.status==='disabled'?(data.reason==='offroad'?'C4 尚未行駛':'C4 視覺未開'):data.status==='unavailable'?'鏡頭資料暫不可用':
     lenses.includes('road')&&lenses.includes('wide')?'雙鏡頭':lenses.includes('road')?'前鏡頭':lenses.includes('wide')?'廣角鏡頭':waitingBadge();
   const rows=data.objects||[];
   const summary=[];
   if(rows.length&&showCars&&!pause&&car&&srPrefs.vision116!==false){
     for(const kind of ['person','motorcycle','truck','bus','bicycle']){
       let count=0;
       for(const row of rows)if(row[0]===kind)count++;
       if(count)summary.push(labels[kind]+' '+count)
     }
   }
   const active=mode!=='off'&&car&&!pause&&started;
   const remote=active&&mode!=='android'&&(data.visionSource||lenses.length);
   const source=remote?(data.visionSource==='mac'?'Mac':localReady?'C4 + Android':'C4'):
     active&&localReady?'Android':'';
   const reason=(mode==='auto'||mode==='mac')&&Object.hasOwn(macReasons,data.macState)?macReasons[data.macState]:'';
   const delay=source==='Mac'&&Number.isInteger(data.macMs)?' · '+data.macMs+' ms':'';
   const info=(active&&reason&&source!=='Mac'?reason+' · ':'')+(source?'目前使用 '+source+delay:sensor);
   const state=el('source127');
   if(state.textContent!==info)state.textContent=info;
   const detail=summary.length?summary.slice(0,3).join(' · '):
     (source==='Android'?'前鏡頭':sensor)+(lenses.length||source==='Android'?' · '+rows.length+' 個物件':'');
   const text=(source?source+' · ':'')+detail+(summary.length>=2?'':
     ((data.side?.length||data.sideCells?.length)?' · 廣角取樣':(data.ground?.length||data.cells?.length)?' · 路面取樣':''));
   const badge=el('vision116');
   if(badge.textContent!==text)badge.textContent=text;
   const live=source?'1':'0';
   if(badge.dataset.live!==live)badge.dataset.live=live
 }
 function ramp(now){
   return forward()&&now>=stamp&&now-stamp<350?packet?.meters?.rampPreview:null
 }
 function selected(now){
   const ttl=packet?.meters?.selectedMs;
   const cap=ttl==null?350:Number.isFinite(ttl)?Math.min(ttl,350):0;
   return forward()&&now>=stamp&&now-stamp<cap?packet?.meters?.selected:null
 }
 return {request,accept,read,clear,paintSpace,actors,lights,status,selected,ramp}
})();
