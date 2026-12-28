// The entire camera path is observation-only. Deadlines start at the request,
// not receipt. Never hold a green lamp, clone a radar car or fill unseen ground.
const perception116=(()=>{
 const labels={person:'行人',bicycle:'單車',motorcycle:'機車',truck:'貨車',bus:'巴士',car:'汽車',van:'廂型車'};
 const colors={red:'紅',yellow:'黃',green:'綠',unknown:'?'};
 let packet=null,stamp=-Infinity,blink='',phase=0;
 const forward=()=>!demo&&!paused&&!document.hidden&&!position107&&
   !['park','reverse','neutral'].includes(fresh('carState',650)?.gearShifter)&&
   (fresh('deviceState',3000)?.started??!!fresh('carState',650));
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
   if(!packet||now<stamp||now-stamp>=800||!forward())return {};
   const p=packet,age=now-stamp;
   const meters=age<500?p.meters:null;
   if(srPrefs.vision116===false||p.status!=='ok')return {meters,status:p.status};
   const fresh=(key,limit)=>Number.isFinite(p[key])&&age<Math.min(limit,p[key]);
   const list=(k,n)=>Array.isArray(p[k])?p[k].slice(0,n).filter(Array.isArray):[];
   const valid=(z,x)=>Number.isFinite(z)&&Number.isFinite(x)&&z>=1&&z<=65&&Math.abs(x)<=18;
   const depth=srPrefs.depth116!==false&&fresh('spaceMs',900);
   const objects=fresh('ttl',650)?list('objects',24).filter(([k,z,x])=>Object.hasOwn(labels,k)&&valid(z,x)):[];
   const lamps=fresh('lampMs',550)?list('lamps',12).filter(a=>a.length>=6&&Object.hasOwn(colors,a[4])):[];
   const points=k=>depth?list(k,96).filter(([z,x])=>valid(z,x)&&z<=46):[];
   return {meters,status:p.status,objects,lamps,cells:points('cells'),ground:points('ground'),depth,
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
 function actors(p,drawn){
   if(!showCars||!p.objects?.length)return;
   ctx.save();
   for(const [kind,z,x] of [...p.objects].sort((a,b)=>b[1]-a[1])){
     const label=labels[kind],small=['person','bicycle','motorcycle'].includes(kind);
     const match=!small&&drawn.find(a=>Math.abs(z-a.dRel)<1.6+.075*z&&Math.abs(x+a.yRel)<.82+.021*z);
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
     ctx.fillStyle=ctx.shadowColor='#ff313c';ctx.shadowBlur=10;
     ctx.fillRect(-.23,-.355,.46,.048);
     for(const s of [-1,1])ctx.fillRect(.34*s-.14,-.24,.28,.12)
   }
   for(const side of [-1,1]){
     if(!on||!(side<0?key&1:key&2))continue;
     ctx.save();ctx.scale(side,1);ctx.fillStyle=ctx.shadowColor='#ffb318';ctx.shadowBlur=10;
     ctx.fillRect(.34,-.25,.17,.12);ctx.fillRect(.48,-.362,.12,.065);
     polygon([[.58,-.24],[.81,-.24],[.81,-.33],[.99,-.19],[.81,-.05],[.81,-.14],[.58,-.14]],'#ffbd35');ctx.restore()
   }
   ctx.restore()
 }
 function status(data){
   const lamps=el('signals116'),seen=(data.lamps||[]).map(x=>x[4]);
   const signature=seen.join('/');
   lamps.hidden=!seen.length;
   if(lamps.dataset.state!==signature){
     lamps.dataset.state=signature;
     lamps.replaceChildren();
     if(seen.length){
       const caption=document.createElement('small');caption.textContent='號誌';lamps.append(caption);
       for(const color of seen.slice(0,4)){
         const lamp=document.createElement('b');lamp.className=color;lamp.textContent=colors[color];lamps.append(lamp)
       }
       if(seen.length>4)lamps.append('+'+(seen.length-4))
     }
   }
   const lenses=data.lenses||[];
   const sensor=srPrefs.vision116===false?'辨識已關':data.status==='disabled'?'C4 視覺未開':data.status==='unavailable'?'辨識暫停':
     lenses.includes('road')&&lenses.includes('wide')?'雙鏡頭':lenses.includes('road')?'前鏡頭':lenses.includes('wide')?'廣角鏡頭':'等待辨識';
   const text=sensor+(lenses.length?' · '+data.objects.length+' 個物件':'')+
      ((data.ground?.length||data.cells?.length)?' · 路面取樣':'');
   const badge=el('vision116');
   if(badge.textContent!==text)badge.textContent=text;
   badge.dataset.live=lenses.length?'1':'0'
 }
 return {request,accept,read,clear,paintSpace,actors,lights,status}
})();
