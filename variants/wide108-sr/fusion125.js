// SR and the navigation pane have independent Android MapView lifetimes. Projection anchors are sent by MapView, never map tiles.
// Local axes in metres: right (+x), ahead (+z). No camera, track or C4 path leaves the renderer.
const fusion125=(()=>{
 let epoch=0,pending=false,lastSent=-Infinity,poseAt=-Infinity,projection=null;
 let failureUntil=0,size='',drawing=false,reason='';
 const button=el('fusion125'),classic=el('classic125'),status=el('state125');
 const enhanced=()=>!demo&&(srPrefs.enhance125===true||
    (srPrefs.enhance125==null&&srPrefs.fusion125==null&&typeof window.Places?.scenery125==='function'));
 function selected(){
   if(enhanced()||srPrefs.fusion125!==true||demo)return false;
   try{return typeof window.GooglePanel116?.update==='function'&&!!GooglePanel116.available()}catch(_){return false}
 }
 const top=.045,height=.445;
 const usesSR=()=>enhanced()||(!demo&&srPrefs.fusion125===true);
 const ramp=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 let since=null,alpha=0,openedAt=0;
 const near=80,far=150;
 // The SDK camera does not receive the C4 road, navigation or object positions.
 
 function label(why){
   if(reason!==why){status.textContent=why;reason=why}
   button.setAttribute('aria-pressed',String(!enhanced()&&srPrefs.fusion125===true));
   classic.setAttribute('aria-pressed',String(!enhanced()&&srPrefs.fusion125!==true));el('enhance125').setAttribute('aria-pressed',String(enhanced()))
 }
 function release(){
   if(pending){
     pending=false;epoch++;
     const g=window.GooglePanel116;
     try{if(g?.hideFusion125)g.hideFusion125();else g?.hide?.()}catch(_){}
   }
   document.body.classList.remove('fusionLive125');
   since=null;alpha=0;projection=null;poseAt=lastSent=-Infinity;drawing=false
 }
 function choose(on,plus=false){
   enhance125.reset();srPrefs.enhance125=plus;
   release();failureUntil=0;srPrefs.fusion125=on;
   if(on||plus){srPrefs.lanes113=true;srPrefs.road106=true;overhead=false}
   refresh113();write113();atMap=0;
   label(plus?'SR 3D 增強':!on?'原版 3D':selected()?'等待定位與底圖':'請先設定 Google 地圖金鑰')
 }
 el('enhance125').onclick=()=>{choose(false,true);el('done116').click()};
 button.onclick=()=>{choose(true);el('done116').click()};
 classic.onclick=()=>{choose(false);el('done116').click()};
 window.fault125=(id=epoch)=>{if(pending&&id===epoch){failureUntil=clock()+30000;release();label('底圖未載入，暫用 3D')}};
 window.lost125=id=>{if(id===epoch&&pending)release()};
 function fromAnchors(p){
   if(!Array.isArray(p)||p.length!==8||!p.every(v=>Number.isFinite(v)&&Math.abs(v)<3))return null;
   const [a,b,c,d,e,f,g,h]=p;
   if(!(c>a+.008&&g>e+.005&&g-e<1.05*(c-a)&&Math.abs(b-d)<.035&&Math.abs(f-h)<.035&&
       b>f+.018&&b>.15&&b<1.7&&f>.04&&f<.75&&a+c>.82&&a+c<1.18))return null;
   const ratio=Math.max(1,(c-a)/(g-e));
   return (x,z)=>{
     const u=(z-near)/(far-near),t=u*ratio/(1-u+u*ratio);
     const mix=(v,w)=>v+(w-v)*t;
     const k=W*mix(c-a,g-e)/64;
     return [W*mix(a+c,e+g)/2+x*k,H*(top+height*mix(b+d,f+h)/2),k]
   }
 }
 window.pose125=(id,points)=>{
   if(!pending||id!==epoch||size!==viewport())return;
   const next=fromAnchors(points);
   if(!next){window.fault125();return}
   projection=next;poseAt=clock()
 };
 const viewport=()=>[W,H,innerWidth,!!srPrefs.mirror116].join('/');
 function gate(now,model){
   if(enhanced())return active124?.mix>.01?'隧道模式':'SR 3D 增強 · 台灣離線圖資';
   if(!selected())return srPrefs.fusion125!==true?'原版 3D':'尚未設定 Google 金鑰，使用 SR 增強';
   if(now<failureUntil)return '底圖未載入，暫用 3D';
   if(paused||document.hidden||!el('settings').hidden||!el('front116').hidden||!el('panel104').hidden||
      !el('appNotice116').hidden||!el('picker116').hidden||!el('drivePanel116').hidden)return '選單開啟，暫停融合';
   if(position107||overhead||!unified106()||srPrefs.lanes113!==true||fresh('carState',650)?.gearShifter!=='drive')
      return 'D 檔透視車道模式可使用融合';
   if(active124?.mix>.01)return '隧道模式';
   if(!enhance125.active()||!model||fresh('deviceState',3000)?.started===false)return '等待 C4 即時感知';
   const q=view.fix;
   if(!goodFix(q)||!Number.isFinite(q.speed)||q.accuracy>8||!(now-q.ts>=0&&now-q.ts<1600)||q.speed<1.3)return '定位或航向不穩，暫用 3D';
   if(W<410||H<350)return '畫面過小，暫用 3D';
   return ''
 }
 function begin(now,model){
   const why=gate(now,model);
   if(why){release();label(why);return false}
   if(size!==viewport()){release();size=viewport()}
   if(!pending){pending=true;epoch++;openedAt=now}
   if(now<openedAt||(!projection&&now-openedAt>13000)){window.fault125(epoch);return false}
   if(now-lastSent>=160){
     const f=view.fix;
     lastSent=now;
     try{GooglePanel116.update(JSON.stringify({fusion125:true,epoch125:epoch,x:srPrefs.mirror116===true?(innerWidth-W)/innerWidth:0,y:top,w:W/innerWidth,h:height,
          lat:f.lat,lon:f.lon,bearing:f.heading,dark:!enhance125.sunny(),path:[]}))}
     catch(_){window.fault125();return false}
   }
   const active=projection&&now>=poseAt&&now-poseAt<550;
   if(!active&&projection&&now-poseAt>1400){window.fault125();return false}
   document.body.classList.toggle('fusionLive125',!!active);
   label(active?'Google 融合增強 · C4 即時感知':'等候底圖，暫用 3D');
   drawing=!!active;
   if(!drawing){since=null;alpha=0}
   else{
     if(since===null||now<since)since=now;
     alpha=ramp((now-since)/820)
   }
   return drawing
 }
 // The original SR camera owns every point through 80 m. Image contact
 // estimates stay in vehicle coordinates and are never snapped to the basemap.
 function project(x,z,local){
   if(!drawing||!projection||z<=near||alpha===0)return local;
   const q=projection(x,z),w=alpha*ramp((z-near)/(far-near));
   if(!q.every(Number.isFinite)||q[2]<=0)return local;
   // A tilted SDK camera can place the far anchor below the SR handover.
   // Bound the join to keep the road in front of the ego vehicle.
   q[1]=Math.min(q[1],enhance125.project3(0,near)[1]-.055*H);
   return local.map((v,i)=>v+(q[i]-v)*w)
 }
 function reveal(){
   const y80=enhance125.project3(0,near)[1];
   const y150=Math.max(.225*H,Math.min(y80-.055*H,projection(0,far)[1]));
   // Clear the upper band for native map attribution. Fade the SR ground
   // using distances in the current camera rather than a fixed split line.
   ctx.save();
   const mask=ctx.createLinearGradient(0,y150,0,y80);
   for(let i=0;i<=12;i++){
     const t=i/12;
     mask.addColorStop(t,'rgba(0,0,0,'+(1-ramp(t))+')')
   }
   ctx.globalCompositeOperation='destination-out';
   ctx.globalAlpha=alpha;
   const yTop=.218*H;
   
   ctx.fillStyle=mask;ctx.fillRect(0,yTop,W,Math.min(y80,(top+height)*H)-yTop);
   ctx.restore();
   // The native logo is above the SR transition, even during the fade.
   ctx.clearRect(0,top*H,W,(.218-top)*H);
   // Keep the attribution band free of any subsequently drawn SR objects.
   ctx.save();ctx.beginPath();ctx.rect(0,.22*H,W,.78*H);ctx.clip()
 }
 function finish(){ctx.restore();drawing=false}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)release()});
 return {enhanced,usesSR,full:()=>usesSR()||selected(),selected,begin,project,reveal,finish,release,choose,fromAnchors,active:()=>drawing,amount:()=>alpha}
})();
