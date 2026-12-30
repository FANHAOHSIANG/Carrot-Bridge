// One active map provider. Projection anchors are sent by MapView, never map tiles.
// Local axes in metres: right (+x), ahead (+z). No camera, track or C4 path leaves the renderer.
const fusion125=(()=>{
 let epoch=0,pending=false,lastSent=-Infinity,poseAt=-Infinity,projection=null;
 let failureUntil=0,size='',drawing=false,reason='';
 const button=el('fusion125'),classic=el('classic125'),status=el('state125');
 const enhanced=()=>!demo&&!window.dualVisible122&&(srPrefs.enhance125===true||
    (srPrefs.enhance125==null&&srPrefs.fusion125==null&&typeof window.Places?.scenery125==='function'));
 const selected=()=>!enhanced()&&srPrefs.fusion125!==false&&!demo&&!window.dualVisible122&&
     typeof window.GooglePanel116?.available==='function'&&GooglePanel116.available();
 const top=.10,height=.74;
 function label(why){
   if(reason!==why){status.textContent=why;reason=why}
   button.setAttribute('aria-pressed',String(!enhanced()&&srPrefs.fusion125!==false));
   classic.setAttribute('aria-pressed',String(!enhanced()&&srPrefs.fusion125===false));el('enhance125').setAttribute('aria-pressed',String(enhanced()))
 }
 function release(){
   if(pending){pending=false;epoch++;window.GooglePanel116?.hide?.()}
   document.body.classList.remove('fusionLive125');
   projection=null;poseAt=lastSent=-Infinity;drawing=false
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
   if(!(c>a+.025&&g>e+.008&&g-e<1.03*(c-a)&&Math.abs(b-d)<.035&&Math.abs(f-h)<.035&&
       b>f+.035&&b>.25&&b<.95&&a+c>.82&&a+c<1.18))return null;
   const ratio=(c-a)/(g-e);
   return (x,z)=>{
     const u=z/32,t=u*ratio/(1-u+u*ratio);
     const mix=(v,w)=>v+(w-v)*t;
     const k=W*mix(c-a,g-e)/16;
     return [W*mix(a+c,e+g)/2+x*k,H*(top+height*mix(b+d,f+h)/2),k]
   }
 }
 window.pose125=(id,points)=>{
   if(!pending||id!==epoch||size!==W+'x'+H)return;
   const next=fromAnchors(points);
   if(!next){window.fault125();return}
   projection=next;poseAt=clock()
 };
 function gate(now,model){
   if(enhanced())return active124?.mix>.01?'隧道模式':'SR 3D 增強 · 台灣離線圖資';
   if(!selected())return srPrefs.fusion125===false?'原版 3D':window.dualVisible122?'雙導航使用原版 3D':'尚未設定 Google 金鑰，使用 3D';
   if(now<failureUntil)return '底圖未載入，暫用 3D';
   if(paused||document.hidden||!el('settings').hidden||!el('front116').hidden||!el('panel104').hidden||
      !el('appNotice116').hidden||!el('picker116').hidden||!el('drivePanel116').hidden)return '選單開啟，暫停融合';
   if(position107||overhead||!unified106()||srPrefs.lanes113!==true||fresh('carState',650)?.gearShifter!=='drive')
      return 'D 檔透視車道模式可使用融合';
   if(active124?.mix>.02)return '隧道模式';
   if(!model||fresh('deviceState',3000)?.started===false)return '等待 C4 即時感知';
   const q=view.fix;
   if(!goodFix(q)||q.accuracy>8||!(now-q.ts>=0&&now-q.ts<750)||q.speed<1.3)return '定位或航向不穩，暫用 3D';
   if(W<420||H<300)return '畫面過小，暫用 3D';
   return ''
 }
 function begin(now,model){
   const why=gate(now,model);
   if(why){release();label(why);return false}
   if(size!==W+'x'+H){release();size=W+'x'+H}
   if(!pending){pending=true;epoch++}
   if(now-lastSent>=160){
     const f=view.fix;
     lastSent=now;
     try{GooglePanel116.update(JSON.stringify({fusion125:true,epoch125:epoch,x:0,y:top,w:1,h:height,
          lat:f.lat,lon:f.lon,bearing:f.heading,dark:!light,path:[]}))}
     catch(_){window.fault125();return false}
   }
   const active=projection&&now>=poseAt&&now-poseAt<550;
   if(!active&&projection&&now-poseAt>1400){window.fault125();return false}
   document.body.classList.toggle('fusionLive125',!!active);
   label(active?'Google 底圖 · C4 即時感知':'等候底圖，暫用 3D');
   drawing=!!active;
   return drawing
 }
 function draw(model,pred){
   road106=null;ctx.clearRect(0,0,W,H);
   ctx.fillStyle=light?'#e4edf1':'#0b192a';
   ctx.fillRect(0,0,W,top*H);ctx.fillRect(0,H*(top+height),W,H*(1-top-height));
   ctx.save();ctx.beginPath();
   const base=(top+height)*H,margin=Math.min(W*.35,166);
   ctx.rect(0,top*H,W,height*H-52);
   ctx.rect(margin,base-52,W-margin*2,52);ctx.clip();
   // C4 lane lines only. No offline road, POI, route or Google data extraction.
   for(let i=0;i<4;i++){
     const a=model.laneLines?.[i],pr=model.laneLineProbs?.[i];
     if(!(pr>=.38&&a?.x&&a?.y))continue;
     const line=[];
     for(let j=0;j<Math.min(a.x.length,a.y.length,64);j++){
       const z=a.x[j],x=a.y[j];
       if(!Number.isFinite(z+x)||Math.abs(x)>16||z>55||z<0||j&&z<=a.x[j-1])break;
       line.push([x,z])
     }
     if(line.length<3)continue;
     const edge=i===0||i===3;
     ctx.globalAlpha=Math.min(1,.42+pr*.6);
     stroke(line,'#102438b5',edge?3.4:5,edge);
     stroke(line,'#f1fcff',edge?1.4:2.6,edge)
   }
   ctx.globalAlpha=1;
   if(showPrediction&&pred.length>1){
     const span=pred.filter(([x,z])=>Number.isFinite(x+z)&&Math.abs(x)<14&&z>=0&&z<=48);
     if(span.length>1){
       const left=[],right=[];
       for(const [x,z] of span){left.push(projection(x-.87,z));right.unshift(projection(x+.87,z))}
       const grad=ctx.createLinearGradient(0,projection(0,0)[1],0,projection(0,45)[1]);
       grad.addColorStop(0,'#27ddf471');grad.addColorStop(.65,'#149bffb3');grad.addColorStop(1,'#327dff11');
       polygon(left.concat(right),grad);stroke(span,'#6bf8ff',2.5)
     }
   }
 }
 function finish(){
   ctx.restore();drawing=false;
   ctx.save();ctx.fillStyle=light?'#094b60':'#79e2ef';ctx.textAlign='center';
   ctx.font='600 13px sans-serif';ctx.fillText('C4  即時感知   ·   影像估位',W*.5,H*.925);ctx.restore()
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)release()});
 return {enhanced,full:()=>enhanced()||selected(),selected,begin,draw,finish,release,choose,fromAnchors,active:()=>drawing,point:(x,z)=>drawing?projection(x,z):null}
})();
