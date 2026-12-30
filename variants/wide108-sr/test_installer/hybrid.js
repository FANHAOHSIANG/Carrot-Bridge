// Inject deterministic poses only. The release HTML runs its own WebView renderer.
(()=>{
 let left=null,right=null,tiltCount=0,stopRight=0;
 const bearings=[new Set(),new Set()];
 let step=0,checks=0,requests=0,stale=false,hasKey=true,activeTunnel=false;
 const check=(ok,why)=>{if(!ok)throw Error(why+' at '+step)};
 const live=()=>document.body.classList.contains('fusionLive125');
 const report=message=>console.log('HYBRID '+message);
 const fail=err=>report('FAIL '+String(err)+' '+String(err.stack||'').slice(0,160));
 window.Places.scenery125=id=>window.receive125(id,[]);
 srPrefs.map116=false;srPrefs.lite=false;
 window.GooglePanel116={
   available:()=>hasKey,hide(){},hideFusion125(){},hideBird126(){},
   update(json){
     const request=JSON.parse(json);
     if(!request.fusion125){
       if(request.tilted126===true){right=request;tiltCount++;bearings[1].add(request.bearing)}
       return
     }
     left=request;
     if(step>=196)bearings[0].add(request.bearing);
     check(!request.path?.length&&Number.isFinite(request.bearing),'map request');
     requests++;
     if(!stale)window.pose125(request.epoch125,[.345,.785,.655,.785,.39,.445,.61,.445]);
   }
 };
 // Inject a known portal state. Tunnel matching itself is tested separately.
 const portal=portal124.step;
 portal124.step=function(...args){
    return activeTunnel?{mix:1,shift:0,signs:[],hide:false,dim:1,estimate:false,phase:step*.2,pos:45,len:160}:portal.apply(this,args)
 };
 // Sample the production projector before it restores the local canvas.
 const finish=fusion125.finish;
 fusion125.finish=function(){
   if(fusion125.amount()>.99){
     for(const z of [0,12,47,79,80])for(const x of [-3.5,0,3.5]){
       const a=enhance125.project3(x,z),b=project(x,z);
       check(b.every((v,i)=>Number.isFinite(v)&&Math.abs(v-a[i])<1e-6),'near drift');
     }
     const far=project(4,150);
     check(far.every(Number.isFinite)&&Math.hypot(...far.slice(0,2).map((v,i)=>v-enhance125.project3(4,150)[i]))>1,'far not projected');
     checks++;
   }
   finish()
 };
 const captions={classic:'原版 3D',enhanced:'SR 3D 增強',fusion:'近遠景融合',gps:'定位中斷 · SR 回退',tunnel:'隧道優先',recovery:'融合恢復',split:'近遠景融合 · 右側離線斜俯視'};
 function snapshot(shot){
   // Render a synthetic horizon below the actual canvas. No map tiles or API key.
   const preview=document.createElement('canvas');document.body.appendChild(preview);
   preview.width=innerWidth;preview.height=H;
   preview.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:99999';
   const g=preview.getContext('2d');
   g.fillStyle='#203745';g.fillRect(0,0,W,H);
   for(let i=-12;i<=12;i++){
     g.strokeStyle=i===0?'#edd179':'#456273';g.lineWidth=i===0?11:3;
     g.beginPath();g.moveTo(W*(.5+i*.065),0);g.lineTo(W*(.52+i*.11),H*.38);g.stroke();
     g.beginPath();g.moveTo(0,H*(.16+i*.058));g.lineTo(W,H*(.095+i*.058));g.stroke();
   }
   g.drawImage(cv,0,0,W,H);
   if(innerWidth>W)g.drawImage(el('map116'),W,0,innerWidth-W,H);
   g.font='bold '+Math.round(H*.037)+'px sans-serif';g.fillStyle='#071b2b';
   g.fillRect(0,0,innerWidth,H*.08);g.fillStyle='#deeffa';
   g.fillText(captions[shot],W*.025,H*.055);
   g.textAlign='right';g.fillStyle='#80ecd4';g.fillText('模擬投影 · 合成場景',innerWidth*.975,H*.055);
   window.resumeHybrid=()=>{preview.remove();window.resumeHybrid=null;setTimeout(drive,12)};
   setTimeout(()=>report('SNAP '+shot),250)
 }
 function drive(){
  try{
   if(step===0)el('classic125').click();
   if(step===10)el('enhance125').click();
   if(step===20)el('fusion125').click();
   if(step===196){
     srPrefs.map116=true;srPrefs.googleMap116=true;srPrefs.perspective126=true;
     srPrefs.mirror116=false;srPrefs.split116=35;
     left=right=null
   }
   if(step===220){stopRight=tiltCount;srPrefs.googleMap116=false}
   const noGPS=step>=40&&step<78;
   activeTunnel=step>=100&&step<115;
   stale=step>=135&&step<146;
   hasKey=step<165||step>=175;
   light124={at:10000+step*100,value:110};
   advance116(100*step,{bias:0,force:true,accuracy:3,noGPS});
   const plus=enhance125.active();
   if(step===8)check(!plus&&!live()&&!fusion125.selected(),'classic');
   if(step===18)check(plus&&!live()&&!fusion125.selected(),'enhanced');
   if([38,98,134,164,194].includes(step)){
     check(plus&&live()&&fusion125.amount()>.99&&checks>0,'fusion recovery');
     check(cv.width>400&&cv.height>250&&road106?.painted,'SR canvas');
     const pixel=ratio=>ctx.getImageData(Math.floor(cv.width*.42),Math.floor(cv.height*ratio),1,1).data[3];
     check(pixel(.16)<55&&pixel(.7)>205,'alpha mask');
     report('projection passed '+step+' frames checked '+checks);
     checks=0
   }
   if(step===76)check(!live()&&plus,'GPS fallback');
   if(step===114)check(!live()&&!plus&&active124?.mix>.1,'tunnel priority');
   if(step===144)check(!live()&&plus,'stale projection');
   if(step===174)check(!live()&&plus,'missing key');
   if(step===218){
     check(live()&&plus&&left&&right&&right.tilted126&&tiltCount>1,'split requests');
     check(Math.abs(left.x)<.001&&left.w>.47&&left.x+left.w<=right.x+.001&&Math.abs(right.x+right.w-1)<.001,'overlapping panes');
     check(bearings.every(list=>list.size>=2&&[...list].every(Number.isFinite)),'split headings');
     report('split fusion and tilted right requests non-overlapping, rotating headings')
   }
   if(step===230){
     check(live()&&plus&&stopRight===tiltCount,'fusion lost with offline right map');
     check(document.body.matches('.split116.perspective126:not(.native116)'),'offline perspective');
     const bird=el('map116');
     check(bird.width>150&&bird.getContext('2d').getImageData(10,50,1,1).data[3]>200,'offline canvas');
     report('independent offline right perspective')
   }
   if(step===232){
      check(requests>5,'missing map calls');
      report('PASS three modes, near and far projection, GPS outage, tunnel, stale poses, missing key, recovery and dual map');
      return
   }
   const shot={8:'classic',18:'enhanced',38:'fusion',76:'gps',114:'tunnel',134:'recovery',230:'split'}[step];
   step+=2;
   if(shot){
     snapshot(shot);
     return
   }
   setTimeout(drive,12)
  }catch(e){fail(e)}
 }
 function ready(retries){
   if(!document.hidden&&innerWidth>=800&&innerHeight>=400){drive();return}
   if(retries<=0){fail(Error('unstable viewport '+innerWidth+'x'+innerHeight));return}
   setTimeout(()=>ready(retries-1),100)
 }
 setTimeout(()=>ready(80),350)
})();
