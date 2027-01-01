// Display input only. Ask for an unextrapolated fix over the existing paired
// connection protocol. Older servers keep using the compact external receiver.
function pairedHost116(){
 return !paused&&!demo&&!document.hidden&&socket?.readyState===1&&validIP(ip)&&
   window.Bridge111?.status()==='verified'&&Bridge111.address()===ip?ip:''
}
const receiver116=(()=>{
 let stream=null,host='',next=0,waiting=0,sent=0,sentMode,serial=0,latest=null;
 function close(ms=0){
   const old=stream;
   if(typeof perception116!=='undefined')perception116.clear();
   window.srLamps139?.clear?.();
   if(host){
     // A lost pairing must also release the independent parked-map cache.
     // A still-live external receiver can repopulate it on the next update.
     locations107.removeC4();gpsStamp113=null;atMap=0
   }
   host='';stream=null;waiting=0;latest=null;next=clock()+ms;
   old?.close()
 }
 function poll(){
   const addr=pairedHost116(),now=clock();
   if(host&&addr!==host)close();
   if(!addr||now<next)return;
   if(!window.Places?.paired110?.()){if(host)close();return}
   if(stream){
     if(waiting||stream.readyState!==1){
       if(now-sent>1600)close(2500);
       return
     }
     const options=typeof perception116==='undefined'?{}:perception116.request();
     if(options.instruments&&window.srLamps139){options.diagnostics139=true;options.corners139=true}
     sent=now;sentMode=options.visionMode;waiting=++serial;
     next=now+(options.scene?135:options.instruments?200:380);
     try{stream.send(JSON.stringify({id:waiting,op:'gps116',...options}))}catch{close(2500)}
     return
   }
   host=addr;sent=now;
   try{
     const ws=stream=pairedSocket110(host);
     ws.onerror=ws.onclose=()=>{if(ws===stream)close(4500)};
     ws.onopen=()=>{if(ws===stream)poll()};
     ws.onmessage=e=>{
       if(ws!==stream||host!==pairedHost116())return;
       try{
         const r=JSON.parse(e.data),at=clock();
         if(!waiting||r.id!==waiting||r.error||!('fix' in r))return close(60000);
         waiting=0;
         try{window.srLamps139?.accept?.(r.display?.meters,sent,at)}catch(_){window.srLamps139?.clear?.()}
         if(typeof perception116!=='undefined'&&sentMode===visionMode127())perception116.accept(r.display,sent);
         // Only newer paired C4 builds send the short-lived cluster source.
         // Do not extend the lifetime of a previous reading.
         if(Number.isFinite(r.display?.meters?.steerMs)&&r.display.meters.steerMs>0)
           next=Math.min(next,sent+65);
         const g=r.fix;
         if(!g||!Number.isFinite(g.ageMs)||g.ageMs<0||g.ageMs>=2000||at-sent>600){latest=null;return}
         if(latest&&g.receiver===latest.receiver&&g.unixTimestampMillis<=latest.unixTimestampMillis)return;
         // The stamp is the original measurement, never the most recent poll.
         latest={...g,ts:sent-g.ageMs};atMap=0
       }catch{close(4500)}
     }
   }catch{close(4500)}
 }
 function fix(now,compact,ts){
   const extra=latest&&host===pairedHost116()?latest:null;
   let pick=null,rank=Infinity;
   for(const g of [compact,extra]){
     if(!g?.hasFix||!Number.isFinite(g.unixTimestampMillis)||g.unixTimestampMillis<=0||
        !(g.horizontalAccuracy>0&&g.horizontalAccuracy<=28&&g.speed>=0&&g.speed<90&&
          g.latitude>=21&&g.latitude<=27&&g.longitude>=118&&g.longitude<=123))continue;
     const wall=Date.now()-g.unixTimestampMillis;
     if(g===compact&&(wall< -1000||wall>=2300))continue;
     const stamp=g===compact?Math.min(ts,now-Math.max(0,wall)):g.ts;
     const age=now-stamp;
     if(!Number.isFinite(age)||age< -50||age>2300)continue;
     const score=g.horizontalAccuracy+age*.006+(g.speed>1.3&&!(g.bearingAccuracyDeg>0&&g.bearingAccuracyDeg<=25)?18:0);
     if(score<rank){pick={...g,ts:stamp};rank=score}
   }
   return pick
 }
 setInterval(poll,75);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)close();else poll()});
 return {fix,close}
})();

// The Auto broadcast owns the session once it has actually supplied a route.
// A fresh C4 cue may be used on its own when Android has never started Auto.
// Never let it restart cancelled guidance or interrupt an offline route.
let autoSeen116=false;
function c4Cue116(c){
 const g=c?.guidanceCurrent,r=c?.route,s=c?.navigationStatus;
 if(autoSeen116||!c?.connected||!c.sessionId||!s?.guidanceActive||s.offRoute||!s.routePresent||
    !r?.present||!g?.present||!(r.remainingDistanceM>0&&r.totalDistanceM>0&&g.distanceM>=0))return null;
 const action=g.roadName&&g.mainText?.endsWith(g.roadName)?g.mainText.slice(0,-g.roadName.length).trim():'';
 return {action,fromC4:true,gen:c.sessionId,road:c.vehicle?.present?c.vehicle.roadName:'',
   next:g.roadName||g.mainText||'',distance:g.distanceM,remaining:r.remainingDistanceM,
   total:r.totalDistanceM,seconds:r.remainingTimeSec}
}

// First-order GCJ-02 inverse (formula also used in googollee/eviltransform).
// Only an alternate hypothesis for the external Auto polyline. Never adjust
// sensor fixes, search results, offline routes, or messages sent to C4.
function wgs116([lon,lat]){
 const x=lon-105,y=lat-35,pi=Math.PI,s=t=>Math.sin(pi*t);
 const shared=.1*x*y+40/3*(s(6*x)+s(2*x));
 const east=300+x+2*y+.1*x*x+.1*Math.sqrt(Math.abs(x))+shared+
    2/3*(20*s(x)+40*s(x/3)+150*s(x/12)+300*s(x/30));
 const north=-100+2*x+3*y+.2*y*y+.2*Math.sqrt(Math.abs(x))+shared+
    2/3*(20*s(y)+40*s(y/3)+160*s(y/12)+320*s(y/30));
 const e=.006693421622965943,v=lat*pi/180,k=1-e*Math.sin(v)**2;
 const m=180*Math.sqrt(k)/(6378137*pi);
 return [lon-east*m/Math.cos(v),lat-north*m*k/(1-e)]
}
function routePoint116(ps,d){
   for(let i=1;i<ps.length;i++){
     const [x,z]=ps[i-1],dx=ps[i][0]-x,dz=ps[i][1]-z,l=Math.hypot(dx,dz);
     if(l>.01&&d<=l)return [x+dx*d/l,z+dz*d/l];
     d-=l
   }
}
// A sparse turn chord can cut across an actual junction. Use a connected
// Taiwan map segment only after confirming the named turn, the location
// of its junction and agreement well down the outgoing leg. No guide
// evidence means no substituted path, including on parallel roads.
function roadPrefix116(line,m,fix,nav,follow,now){
 const path=m?.path;
 if(!path?.length||!(m.distance<Math.min(5.5,fix.accuracy+3))||fix.accuracy>6||
    m.reason==='高架／平面不明'||m.reason==='分岔待確認'||m.reason==='路口待確認')return null;
 const turn=nav.next&&nav.distance>=0&&nav.distance<=65&&m.turn116!=null&&
   Math.abs(m.turn116-nav.distance)<=22;
 const joined=follow&&now<follow.until&&norm(m.road)===follow.road&&!!m.align;
 if(!turn&&!joined)return null;
 const start=turn?m.turn116+8:8;
 // Compare the two directions and perpendicular separation, allowing
 // the lengths of the actual curve and the simplified chord to differ.
 let prev=null,progress=0;
 for(const d of [start,start+35,start+80,start+130]){
   const p=routePoint116(path,d);
   if(!p)return null;
   let best=null,at=0;
   for(let i=1;i<line.path.length&&at<d+35;i++){
     const [x,z]=line.path[i-1],dx=line.path[i][0]-x,dz=line.path[i][1]-z,l=Math.hypot(dx,dz);
     if(l<.01)continue;
     const f=Math.max(0,Math.min(1,((p[0]-x)*dx+(p[1]-z)*dz)/(l*l)));
     const gap=Math.hypot(x+f*dx-p[0],z+f*dz-p[1]);
     if((!best||gap<best.gap)&&Math.abs(at+f*l-d)<30)best={i,gap,along:at+f*l,x:dx/l,z:dz/l};
     at+=l
   }
   if(!best||best.gap>10||best.along<progress)return null;
   if(prev){
     const dx=p[0]-prev[0],dz=p[1]-prev[1];
     if(dx*best.x+dz*best.z<.95*Math.hypot(dx,dz))return null
   }
   progress=best.along;prev=p
 }
 // Join only at real vertices. Preserve the upcoming turns and destination.
 let distance=0;
 for(let i=1;i<path.length;i++){
   const [x,z]=path[i];
   distance+=Math.hypot(x-path[i-1][0],z-path[i-1][1]);
   if(distance<start+80)continue;
   let along=0;
   for(let j=1;j<line.path.length&&along<distance+35;j++){
     const [a,b]=line.path[j];
     along+=Math.hypot(a-line.path[j-1][0],b-line.path[j-1][1]);
     if(Math.abs(distance-along)<32&&Math.hypot(a-x,b-z)<10){
       return {...line,path:[...path.slice(0,i),...line.path.slice(j)],distance:m.distance,
         matched116:true,follow:turn?{road:norm(nav.next),until:now+16000}:follow}
     }
   }
 }
 return null
}
function projectRoute116(world,fix,strict=false,m,nav,follow,now){
 const pts=world.map(local(fix));
 let travelled=0,hit=null;
 const legs=[];
 for(let i=1;i<pts.length;i++){
   const [u,v]=pts[i-1],dx=pts[i][0]-u,dz=pts[i][1]-v,l=Math.hypot(dx,dz);
   if(!Number.isFinite(l))return null;
   if(l<.25)continue;
   const dot=dz/l;
   if(dot>=.55){
     const t=Math.max(0,Math.min(1,-(u*dx+v*dz)/(l*l)));
     const foot=[u+t*dx,v+t*dz],distance=Math.hypot(...foot);
     if(distance<15.5){
       const leg={i,foot,distance,dot,at:travelled+t*l,cost:distance+16*(1-dot)};
       legs.push(leg);
       if(!hit||leg.cost<hit.cost)hit=leg
     }
   }
   travelled+=l
 }
 if(!hit||hit.distance>=14||travelled-hit.at<12||strict&&(hit.dot<.72||fix.accuracy>10))return null;
 // Two nearly identical forward matches on separate passes are ambiguous.
 if(legs.some(l=>l.dot>.75&&l.distance<=hit.distance+1.5&&Math.abs(l.at-hit.at)>32))return null;
 const line={path:[hit.foot,...pts.slice(hit.i)],distance:hit.distance,at:hit.at};
 const refined=strict&&m&&roadPrefix116(line,m,fix,nav,follow,now);
 if(refined)return refined;
 if(hit.distance>=10||strict&&(hit.distance>Math.min(8,fix.accuracy+3)||hit.dot<.82))return null;
 return line
}
function routeSimilar116(a,b){
 for(const d of [0,12,30]){
   const p=routePoint116(a.path,d),q=routePoint116(b.path,d);
   if(p&&q&&Math.hypot(p[0]-q[0],p[1]-q[1])>(d===30?5:2.8))return false
 }
 return true
}
function routeMemory116(){
 let saved=null,pending=null,key=null,session=null,initialTotal=null,stationaryChange=false;
 function clear(){saved=pending=key=session=initialTotal=null;stationaryChange=false}
 // A C4-only cue uses the session as its generation. A few metres of
 // distance jitter may accompany a byte-for-byte identical route shape.
 // Compare to the first total so repeated small changes cannot accumulate.
 function sameC4Route(c,nav){
   const previous=saved||pending,pts=c?.route?.polyline;
   return previous?.fromC4&&nav.fromC4===true&&session&&c?.sessionId===session&&nav.gen===session&&
     Number.isSafeInteger(nav.total)&&nav.total>0&&Number.isSafeInteger(initialTotal)&&
     Math.abs(nav.total-initialTotal)<=5&&c.route?.present&&c.route.totalDistanceM===nav.total&&
     previous.road===nav.road&&previous.next===nav.next&&Math.abs(previous.remaining-nav.remaining)<=100&&
     Array.isArray(pts)&&pts.length===previous.input.length&&
     (pts===previous.input||pts.every((p,i)=>Array.isArray(p)&&p[0]===previous.input[i][0]&&p[1]===previous.input[i][1]))
 }
 function read(c,fix,nav,now,received,m){
   if(!nav||!fix||!(fix.accuracy>0&&fix.accuracy<=15)||!Number.isFinite(fix.ts)||
      now-fix.ts>2300||fix.ts>now+50||!(nav.remaining>0)){clear();return null}
   if(saved&&(now<saved.at||now-saved.at>=3000))saved=null;
   if(pending&&(now<pending.at||now-pending.at>=1600))pending=null;
   const id=JSON.stringify([nav.fromC4===true,nav.gen,nav.total]);
   if(id!==key||c&&session!==c.sessionId){
     if(!sameC4Route(c,nav))clear();
     key=id;session=c?.sessionId
   }
   if(!saved&&!pending)initialTotal=nav.total;
   const project=(world,strict)=>projectRoute116(world,fix,strict,m,nav,saved?.follow,now);
   const restore=()=>{
     if(!saved||saved.next!==nav.next||saved.road!==nav.road||
        Math.abs(saved.remaining-nav.remaining)>100)return null;
     const line=project(saved.world,saved.strict);
     return line?{...line,held:true,gcj:saved.gcj}:null
   };
   if(!c)return restore();
   const s=c.navigationStatus,r=c.route;
   // C4's generation advances on ordinary updates. Android's route gen,
   // sessionId, cancellation and off-route status are the reset signals.
   if(!c.connected||!s?.guidanceActive||s.offRoute||s.routePresent===false||
      !Number.isFinite(received)||received>now+50||now-received>=3000){
     clear();return null
   }
   if(!r?.present||!s.routePresent||!r.polyline?.length)return restore();
   const road=c.vehicle?.present&&c.vehicle.roadName;
   if(!(r.remainingDistanceM>0)||Math.abs(r.remainingDistanceM-nav.remaining)>100||
      (nav.total>0&&r.totalDistanceM>0&&Math.abs(nav.total-r.totalDistanceM)>120)||
      (road&&nav.road&&!named([0,[road]],nav.road))){
     clear();return null
   }
   const pts=r.polyline;
   if(!Array.isArray(pts)||pts.length<2||pts.length>8192||
      !pts.every(p=>Array.isArray(p)&&Number.isFinite(p[0])&&p[0]>=118&&p[0]<=123&&
                      Number.isFinite(p[1])&&p[1]>=21&&p[1]<=27)){clear();return null}
   const trusted=!!(road&&nav.road&&!nav.fromC4);
   const precise=!!(c.sessionId&&c.guidanceCurrent?.present&&r.totalDistanceM>0&&nav.total>0&&
     Math.abs(r.totalDistanceM-nav.total)<=65&&Math.abs(r.remainingDistanceM-nav.remaining)<=65);
   let gcj=saved?.gcj??false,world=pts;
   if(!gcj&&!saved&&precise){
     // A nearby WGS line (including an opposite leg) rules out auto-conversion.
     const raw=pts.map(local(fix));
     gcj=raw.slice(1).every(([x,z],i)=>{
       const [u,v]=raw[i],dx=x-u,dz=z-v;
       const t=Math.max(0,Math.min(1,-(u*dx+v*dz)/Math.max(.001,dx*dx+dz*dz)));
       return Math.hypot(u+t*dx,v+t*dz)>55
     })
   }
   const strict=gcj||!trusted;
   if(strict&&!precise){pending=null;return restore()}
   if(gcj)world=saved?.input===pts?saved.world:pts.map(wgs116);
   const line=project(world,strict);
   if(!line){clear();return null}
   const sample={world,input:pts,gcj,strict,follow:line.follow??saved?.follow,at:received,ts:fix.ts,road:nav.road,next:nav.next,remaining:nav.remaining,fromC4:nav.fromC4===true};
   const prior=saved&&(saved.world===world&&saved.strict===strict?line:project(saved.world,saved.strict));
   // No one-packet lane jump. Compare both routes in the *current* pose.
   // Repeated drawing of a single measurement must never confirm a change.
   const change=prior&&!routeSimilar116(line,prior);
   if(!(fix.speed>=1.3)&&stationaryChange&&!prior)return null;
   if(change||strict&&(!prior||!saved.strict)){
     if(!(fix.speed>=1.3)){
       stationaryChange=!!change;
       pending=null;
       return change&&saved.strict===strict?restore():null
     }
     const check=pending&&gcj===pending.gcj&&project(pending.world,pending.strict);
     if(!check||!routeSimilar116(line,check)){
       pending=sample;return change?restore():null
     }
     if(received<=pending.at||fix.ts-pending.ts<180)return change?restore():null
   }
   stationaryChange=false;pending=null;saved=sample;
   return {...line,gcj}
 }
 return {read,clear}
}
const route116=routeMemory116();
