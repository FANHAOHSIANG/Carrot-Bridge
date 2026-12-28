// Display input only. Ask for an unextrapolated fix over the existing paired
// connection protocol. Older servers keep using the compact external receiver.
function pairedHost116(){
 return !paused&&!demo&&!document.hidden&&socket?.readyState===1&&validIP(ip)&&
   window.Bridge111?.status()==='verified'&&Bridge111.address()===ip?ip:''
}
const receiver116=(()=>{
 let stream=null,host='',next=0,waiting=0,sent=0,serial=0,latest=null;
 function close(ms=0){
   const old=stream;
   if(typeof perception116!=='undefined')perception116.clear();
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
     sent=now;waiting=++serial;
     next=now+(options.scene?135:380);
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
         if(typeof perception116!=='undefined')perception116.accept(r.display,sent);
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
 setInterval(poll,150);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)close();else poll()});
 return {fix,close}
})();

// As in Tony's steady_link, a missing packet differs from a navigation stop.
// Keep world coordinates, reproject at the current pose, never cache screen pixels.
function routeMemory116(){
 let saved=null;
 function clear(){saved=null}
 function read(c,fix,nav,now,received){
   if(!nav||!fix||fix.accuracy>15||!Number.isFinite(fix.ts)||now-fix.ts>2300){
     clear();return null
   }
   const key=JSON.stringify([nav.gen,nav.road,nav.next,nav.total]);
   if(saved&&(key!==saved.key||now<saved.at||now-saved.at>=3000))clear();
   if(c){
     if(!c.connected||!c.navigationStatus?.guidanceActive||c.navigationStatus.offRoute){clear();return null}
     if(saved&&(c.sessionId!==saved.c.sessionId||c.generation!==saved.c.generation))clear();
     if(c.route?.present&&c.navigationStatus.routePresent&&c.route.polyline?.length>=2){
       const line=route(c,fix,nav);
       if(line&&line.distance<10&&Number.isFinite(received))saved={key,c,at:received};
       else clear();
       return line
     }
   }
   if(!saved)return null;
   const line=route(saved.c,fix,nav);
   if(!line||line.distance>=10){clear();return null}
   return {...line,held:true}
 }
 return {read,clear}
}
const route116=routeMemory116();
