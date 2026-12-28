// Stationary locations never enter the heading-dependent route matcher.
function makeLocation107(){
 const candidates=new Map();
 let previous=null;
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
 function mode(now,car,model,moving){
   let q=choose(now);
   const driving=car&&Number.isFinite(car.vEgo)&&Math.abs(car.vEgo)>=1.3;
   const parked=car?.gearShifter==='park';
   const still=!!(car&&Number.isFinite(car.vEgo)&&Math.abs(car.vEgo)<.7);
   const resting=q&&!q.last&&q.speed>=0&&q.speed<1.3;
   // A stopped fix from another source must not pin a moving map.
   // Fresh gear and vehicle speed still take priority over GNSS drift.
   // A red-light stop in a forward gear is still the driving screen.
   if(['drive','sport','low','brake','eco','manumatic'].includes(car?.gearShifter)){
     previous=null;return null
   }
   const use=parked||still||(!driving&&!moving&&(!model||resting));
   if(!use){previous=null;return null}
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
 function removeDevice(){candidates.delete('Android GPS');candidates.delete('Android 網路');previous=null}
 function removeC4(){
   candidates.delete('C4 GPS');
   if(previous?.source==='C4 GPS')previous=null
 }
 return {add,choose,mode,removeDevice,removeC4}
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
