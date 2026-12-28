// Keep the driving layout across stops and disconnects. A fresh, stationary
// Park reading may temporarily cover it, without changing any saved layout.
function makeLocation107(){
 const candidates=new Map();
 let previous=null,enteredSR=false,anchor=null;
 const valid=p=>p&&p.lat>=21&&p.lat<=27&&p.lon>=118&&p.lon<=123&&
   Number.isFinite(p.lat+p.lon+p.ts+p.accuracy)&&p.accuracy>0&&p.accuracy<=250;
 function add(p,source){
   if(!valid(p))return;
   const old=candidates.get(source);
   if(!old||p.ts>old.ts+2||(!p.cached&&old.cached&&p.ts>=old.ts-5))candidates.set(source,{...p,source})
 }
 function choose(now){
   let pick=null,rank=Infinity;
   for(const p of candidates.values()){
     let age=now-p.ts;
     if(age< -100||age>86400000)continue;
     const last=age>(p.source==='C4 GPS'&&p.speed>=1.3?2300:5000)||!!p.cached;
     const primary=p.source==='C4 GPS'&&age<=1600&&p.accuracy<=12;
     const score=last?1000+age/1000+p.accuracy*.05:p.accuracy+age*.003-(primary?20:0);
     if(score<rank){rank=score;pick={...p,age:Math.max(0,age),last}}
   }
   return pick
 }
 function leave(){
   enteredSR=false;previous=anchor=null
 }
 function mode(now,car,model,moving){
   const driving=car&&Number.isFinite(car.vEgo)&&Math.abs(car.vEgo)>=1.3;
   const still=!!(car&&Number.isFinite(car.vEgo)&&Math.abs(car.vEgo)<.7);
   const parked=car?.gearShifter==='park'&&still;
   if(enteredSR&&!parked){previous=null;return null}
   if(parked)anchor=null;
   const q=choose(now);
   const resting=q&&!q.last&&q.speed>=0&&q.speed<1.3;
   const forward=['drive','sport','low','brake','eco','manumatic'].includes(car?.gearShifter);
   const startup=parked||still||(!driving&&!moving&&(!model||resting));
   if(forward||!startup){enteredSR=true;previous=null;return null}
   if(q&&!q.last&&!driving&&(parked||resting||still)){
     // Jitter guard for parked GNSS. Preserve the reported accuracy circle.
     if(previous&&q.source===previous.source&&q.ts-previous.ts<12000){
       const d=Math.hypot((q.lon-previous.lon)*101000,(q.lat-previous.lat)*110900);
       if(d<Math.min(4,q.accuracy*.48)&&previous.accuracy<q.accuracy*1.5){
         q.lon=previous.lon;q.lat=previous.lat
       }
     }
     previous=q
   }else previous=null;
   return {q,parked,still}
 }
 // Return the real sample separately. Only the renderer may pin nearby
 // GNSS jitter while the vehicle reports a stop, never the navigation feed.
 function rest(now,car,moving){
   const q=choose(now),v=Math.abs(car?.vEgo);
   // Wheel and GPS speeds cross the low-speed cutoff at different times.
   // Bridge only this walking-speed band with fresh fixes and no live course.
   const slow=!moving&&v<2&&q?.speed>=0&&q.speed<2;
   // Another provider reporting zero must not mask a live course in motion.
   if(!enteredSR||(moving&&!(v<.2))||!q||q.last||q.age>2300||q.accuracy>25||car?.gearShifter==='reverse'||
      (!slow&&(v>=1.3||!(q.speed>=0&&q.speed<1.3)))){
     anchor=null;return null
   }
   if(v<.2){
     if(!anchor||anchor.source!==q.source||q.ts<anchor.ts||
        Math.hypot((q.lon-anchor.lon)*101000,(q.lat-anchor.lat)*110900)>Math.min(5,Math.max(1.5,q.accuracy))||
        q.accuracy<anchor.accuracy*.6)anchor=q
   }else anchor=null;
   const course=bearing116(q);
   const plot=course==null?null:{...q,lon:anchor?.lon??q.lon,lat:anchor?.lat??q.lat,heading:course,still116:true};
   return {point:q,plot}
 }
 function removeDevice(){candidates.delete('Android GPS');candidates.delete('Android 網路');previous=anchor=null}
 function removeC4(){
   candidates.delete('C4 GPS');
   if(previous?.source==='C4 GPS')previous=null;
   if(anchor?.source==='C4 GPS')anchor=null
 }
 return {add,choose,mode,rest,leave,removeDevice,removeC4}
}
const locations107=makeLocation107();
let grant107=null,fine107=false,enabled107=true,position107=null;
function permit107(ok,fine,on){
 grant107=ok;fine107=fine;enabled107=on;
 if(!ok||!on){locations107.removeDevice();phone=null}
 atMap=0
}
function loc107(p){
 if(grant107===false||!enabled107||!p||!Number.isFinite(p.age)||p.age<0||p.age>86400000)return;
 const f={...p,ts:clock()-p.age};
 locations107.add(f,p.network?'Android 網路':'Android GPS');
 if(!p.network&&!p.cached&&p.age<3000&&p.accuracy<=28)phoneFix(p)
}
function heartbeat107(){
 if(!window.Position107)return;
 if(paused||document.hidden||demo)Position107.pause();else Position107.refresh()
}
setInterval(heartbeat107,3000);
document.addEventListener('visibilitychange',heartbeat107);
function locate107(now,g,fromC4){
 if(phone)locations107.add(phone,'Android GPS');
 if(!g?.hasFix)return;
 const age=now-g.ts;
 if(!Number.isFinite(age)||age< -1000||age>4000)return;
 locations107.add({lat:g.latitude,lon:g.longitude,speed:g.speed,accuracy:g.horizontalAccuracy,
   ts:g.ts,heading:fromC4?.heading},'C4 GPS')
}
