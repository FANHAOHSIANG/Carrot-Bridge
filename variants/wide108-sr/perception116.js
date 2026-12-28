// The entire camera path is observation-only. Deadlines start at the request,
// not receipt. Never hold a green lamp, clone a radar car or fill unseen ground.
const perception116=(()=>{
 const labels={person:'行人',bicycle:'單車',motorcycle:'機車',truck:'貨車',bus:'巴士',car:'汽車',van:'廂型車'};
 const colors={red:'紅',yellow:'黃',green:'綠',unknown:'?'};
 let packet=null,stamp=-Infinity,blink='',phase=0;
 const forward=()=>{
   const car=fresh('carState',650);
   return !!car&&!demo&&!paused&&!document.hidden&&!position107&&
     !['park','reverse','neutral'].includes(car.gearShifter)&&fresh('deviceState',3000)?.started!==false
 };
 function request(){
   const scene=forward()&&srPrefs.vision116!==false;
   return {instruments:true,scene,space:scene&&srPrefs.depth116!==false}
 }
 function clear(){packet=null;stamp=-Infinity;blink=''}
 function accept(p,t){
   if(!p||typeof p!=='object'||!Number.isFinite(t)){clear();return}
   if(t<stamp)return;
   stamp=t;packet=p
 }
 function read(now){
   if(!forward()){packet=null;stamp=now;return {}}
   if(!packet||now<stamp||now-stamp>=800)return {};
   const p=packet,age=now-stamp;
   const meters=age<500?p.meters:null;
   if(srPrefs.vision116===false||p.status!=='ok')return {meters,status:p.status};
   const fresh=(key,limit)=>Number.isFinite(p[key])&&age<Math.min(limit,p[key]);
   const list=(k,n)=>Array.isArray(p[k])?p[k].slice(0,n).filter(Array.isArray):[];
   const valid=(z,x)=>Number.isFinite(z)&&Number.isFinite(x)&&z>=1&&z<=65&&Math.abs(x)<=18;
   const depth=srPrefs.depth116!==false&&fresh('spaceMs',900);
   const objects=fresh('ttl',650)?list('objects',24).filter(([k,z,x])=>Object.hasOwn(labels,k)&&valid(z,x)):[];
   const mixed=fresh('mixedMs',350);
   const lamps=!mixed&&fresh('lampMs',550)?list('lamps',12).filter(a=>a.length>=6&&Object.hasOwn(colors,a[4])):[];
   const points=k=>depth?list(k,96).filter(([z,x])=>valid(z,x)&&z<=46):[];
   return {meters,status:p.status,objects,lamps,mixed,cells:points('cells'),ground:points('ground'),depth,
     lenses:fresh('ttl',650)&&Array.isArray(p.lenses)?p.lenses.filter(x=>x==='wide'||x==='road'):[]}
 }
 function paintSpace(p,radar){
   if(!p.depth||overhead&&srPrefs.lanes113!==true)return;
   const barriers=[...p.cells,...p.objects.map(a=>[a[1],a[2]])];
   if(radar?.leadOne?.status)barriers.push([radar.leadOne.dRel,-radar.leadOne.yRel]);
   ctx.save();
   const dot=(z,x,r,fill)=>{
     const [u,v,k]=project(x,z);
     ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(u,v,Math.max(1,r*k),Math.max(1,r*.47*k),0,0,2*Math.PI);ctx.fill()
   };
   for(const [z,x] of p.ground){
     if(Math.abs(x)>8||barriers.some(([d,y])=>d<=z+1.7&&Math.abs(y-x*d/z)<1.05))continue;
     dot(z,x,.17,light?'#007a78bd':'#62efdcbe')
   }
   for(const [z,x] of p.cells){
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
     if(!['car','truck','bus','van'].includes(kind))continue;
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
       if(close||aligned||sameRay)pairs.push({row,track,score:Math.abs(dz)/depth+lateral+sideways})
     }
   }
   for(const a of pairs.sort((a,b)=>a.score-b.score)){
     if(matches.has(a.row)||used.has(a.track))continue;
     matches.set(a.row,a.track);used.add(a.track)
   }
   return matches
 }
 function actors(p,drawn){
   if(!showCars||!p.objects?.length)return;
   ctx.save();
   const matches=associate(p.objects,drawn);
   for(const row of [...p.objects].sort((a,b)=>b[1]-a[1])){
     const [kind,z,x]=row;
     const label=labels[kind],small=['person','bicycle','motorcycle'].includes(kind);
     const match=matches.get(row);
     if(match){label106(match,label);continue}
     if(!small)car(x,z,false);
     else{
       const [u,v,k]=project(x,z),scale=Math.max(6,k);
       ctx.save();ctx.translate(u,v);ctx.scale(scale,scale);
       ctx.fillStyle='#081a30a0';ctx.beginPath();ctx.ellipse(0,.06,.42,.11,0,0,2*Math.PI);ctx.fill();
       ctx.lineWidth=.14;ctx.lineCap='round';ctx.strokeStyle='#ffce82';ctx.fillStyle='#ffce82';
       if(kind==='person'){
         ctx.beginPath();ctx.arc(0,-1.52,.176,0,2*Math.PI);ctx.fill();
         ctx.beginPath();ctx.moveTo(-.3,-.78);ctx.lineTo(0,-1.22);ctx.lineTo(.29,-.8);
         ctx.moveTo(0,-1.18);ctx.lineTo(0,-.66);ctx.lineTo(.21,0);ctx.moveTo(0,-.66);ctx.lineTo(-.21,0);ctx.stroke()
       }else{
         ctx.strokeStyle='#091622';ctx.lineWidth=.25;ctx.beginPath();ctx.moveTo(0,-.43);ctx.lineTo(0,-.06);ctx.stroke();
         ctx.fillStyle=kind==='bicycle'?'#75ffdc':'#ffc674';
         ctx.beginPath();ctx.arc(0,-1.28,.22,0,2*Math.PI);ctx.fill();
         ctx.fillRect(-.23,-.99,.46,.62);ctx.fillStyle='#19314b';ctx.fillRect(-.15,-.91,.3,.39);
         ctx.fillStyle='#ff644c';ctx.fillRect(-.19,-.38,.38,.14)
       }
       ctx.restore()
     }
     label106({dRel:z,yRel:-x},label)
   }
   ctx.restore()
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
   if(!on&&!brake)return;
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
       if(!amber&&!brake)continue;
       ctx.fillStyle=ctx.shadowColor=amber?'#ffb213':'#ff2639';ctx.shadowBlur=amber?7:4;
       ctx.fillRect((.23+i*.058)*side-.023,-.23,.046,.09)
     }
   }
   ctx.restore()
 }
 function status(data){
   const lamps=el('signals116'),seen=(data.lamps||[]).map(x=>x[4]);
   const signature=data.mixed?'mixed':seen.join('/');
   lamps.hidden=!data.mixed&&!seen.length;
   if(lamps.dataset.state!==signature){
     lamps.dataset.state=signature;
     lamps.replaceChildren();
     if(data.mixed)lamps.textContent='紅綠並亮 · 車道未判定';
     else if(seen.length){
       const caption=document.createElement('small');caption.textContent='號誌';lamps.append(caption);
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
   const sensor=srPrefs.vision116===false?'辨識已關':pause?pause+' · 前方辨識暫停':
     !car?'等待車訊':fresh('deviceState',3000)?.started===false?'辨識暫停':data.status==='disabled'?'C4 視覺未開':data.status==='unavailable'?'辨識暫停':
     lenses.includes('road')&&lenses.includes('wide')?'雙鏡頭':lenses.includes('road')?'前鏡頭':lenses.includes('wide')?'廣角鏡頭':'等待辨識';
   const text=sensor+(lenses.length?' · '+data.objects.length+' 個物件':'')+
      ((data.ground?.length||data.cells?.length)?' · 路面取樣':'');
   const badge=el('vision116');
   if(badge.textContent!==text)badge.textContent=text;
   badge.dataset.live=lenses.length?'1':'0'
 }
 return {request,accept,read,clear,paintSpace,actors,lights,status}
})();
