// Display and local speech only. Never publish a limit or a control message.
function speedTrack116(){
 let prev=null,last=null,level=0,spoken=-Infinity;
 function reset(){prev=last=null;level=0}
 function valid(m,v){return Number.isInteger(m)&&m>0&&m<=5000&&Number.isInteger(v)&&v>=20&&v<=130&&v%10===0}
 function backup(now,n,ts){
   const s=n?.speed,m=s?.sdiDistanceM,v=s?.sdiSpeedLimitKph;
   if(n?.connected!==true||!n.sessionId||n.navigationStatus?.offRoute||!(ts<=now&&now-ts<1250)||
     !s?.sdiPresent||![0,1,7,8,75,76,100,101].includes(s.sdiType)||!valid(m,v)){
     prev=null;return null
   }
   const key=n.sessionId+'/'+v+'/'+s.sdiType;
   // Repeated compact-state packets cannot qualify or prolong a frozen distance.
   if(!prev||prev.key!==key||ts<prev.ts||now-prev.ts>=2600||m>prev.m||prev.m-m>120)
     prev={key,m,ts,ok:false};
   else if(ts>prev.ts&&m<prev.m)prev={key,m,ts,ok:true};
   return prev.ok?{m:prev.m,v,label:'C4 測速'}:null
 }
 function update(now,n,ts,raw,speak){
   const [kind,distance,limit,age]=raw,m=+distance,v=+limit;
   const fallback=backup(now,n,ts);
   const a=['fixed','mobile'].includes(kind)&&valid(m,v)&&+age>=0&&+age<2600?
     {m,v,label:kind==='fixed'?'神盾 固定式':'神盾 移動式'}:fallback;
   if(!a||a.m>1000)return null;
   if(!last||now<last.time||now-last.time>10000||a.m>last.m+180)level=0;
   last={m:a.m,time:now};
   const band=a.m<=500?2:1;
   if(band>level&&now-spoken>=4500&&speak?.(a.m,a.v)){level=band;spoken=now}
   return a
 }
 return {update,reset}
}
function rampLabel116(r,selected,details){
 const status=selected==='pre'?'PRE 已選用':selected?'PRE 未選用':'PRE 待確認';
 if(!Number.isInteger(r?.entryM)||r.entryM<=0||r.entryM>800||!Number.isFinite(r.cap)||
    !(r.cap>=5&&r.cap<=130&&Number.isInteger(r.limit)&&r.limit>=10&&r.limit<=130))return '';
 if(details&&r.decision){
   const origin=r.provider==='native'?'高德':r.provider==='amap'?'高德＋圖資':'離線';
   const state=r.decision==='checking_exit'?'新出口核對中':r.decision==='exit_latched'?'本出口已鎖定':
     r.decision==='session_latched'?'已鎖定':r.wideGap?'速差保護':
     r.decision==='lower'&&Number.isFinite(r.preKph)?r.preKph.toFixed(1)+' km/h':'未介入';
   return '入口 '+r.entryM+' m　'+origin+' PRE 試算 '+state
 }
 const message=details?(r.wideGap?'試算速差過大':'試算 '+r.cap.toFixed(1)+' km/h'):status;
 return '入口 '+r.entryM+' m　'+message
}
// The live strip trusts only C4's winning PRE sample. A preview can never fill a missing field.
function preFrame121(m){
 const p=m?.preHud;
 if(m?.selected!=='pre'||!p||!['amap','sr'].includes(p.source))return null;
 const {distanceM:d,capKph:v,targetKph:k,progressPct:q}=p;
 if(![d,v,k,q].every(Number.isInteger)||d<1||d>800||v<1||v>160||k<10||k>160||q<0||q>100)return null;
 return [p.source==='sr'?'PRE   SR':'PRE   AMap',d+' m',q+'%',String(v),String(k)]
}
function preStrip121(){
 const card=el('preHud121'),labels=['preSource121','preDist121','prePct121','preCap121','preGoal121'].map(id=>el(id));
 const bar=el('preBar121');
 function clear(){card.hidden=true}
 function show(fields,cam){
   if(!fields){clear();return}
   fields.forEach((value,i)=>{if(labels[i].textContent!==value)labels[i].textContent=value});
   bar.style.width=fields[2];
   card.classList.toggle('belowCam',cam);
   card.hidden=false
 }
 return {show,clear}
}
const speedAlerts116=(()=>{
 const strip=preStrip121();
 const track=speedTrack116(),box=el('speedAlert116'),glow=el('speedGlow116'),info=el('cameraState116');
 let next=0,last=null;
 function stop(){
   strip.clear();track.reset();box.hidden=glow.hidden=true;next=0;last=null;
   try{window.SpeedAlert116?.listen(false)}catch{}
 }
 document.addEventListener('visibilitychange',stop);
 window.addEventListener('pagehide',stop);
 function tick(now,p){
   const car=fresh('carState',600),drive=!demo&&!paused&&!document.hidden&&!position107&&
      fresh('deviceState',3000)?.started!==false&&frames.carState?.ts<=clock()&&car?.gearShifter==='drive'&&car.canValid!==false&&!car.canTimeout;
   const enabled=srPrefs.camAlert116!==false,voice=drive&&enabled&&srPrefs.voice116===true;
   if(!drive&&last)stop();
   const live=drive?preFrame121(p?.meters):null;
   if(!live)strip.clear();
   if(now<next&&next-now<=200)return;
   next=now+180;last=drive;
   const api=window.SpeedAlert116;let raw=[];
   try{api?.listen(!!voice);raw=api?.sample()?.split(',')||[]}catch{}
   const state={waiting:'等待神盾畫面',small:'神盾投屏太小',listening:'神盾取樣中',fixed:'神盾固定式',
     mobile:'神盾移動式',ocr:'神盾辨識未就緒',capture:'無法擷取神盾'}[raw[0]]||'未接神盾投屏';
   const sound={unavailable:'缺少本機中文語音',ready:'語音就緒',starting:'準備語音',muted:'主開關已靜音'}[raw[4]];
   const a=drive&&enabled?track.update(clock(),fresh('carrotNavi',1250),frames.carrotNavi?.ts,raw,
       (m,v)=>{try{return voice&&raw[4]==='ready'&&api.announce(m,v)}catch{return false}}):null;
   if(!enabled||!drive)track.reset();
   info.textContent=state+(a?.label==='C4 測速'?'　·　C4 備援中':'')+(voice?'　·　'+(sound||'語音未就緒'):'')+
      '。若神盾已自行播報，請關閉補播以免重複。';
   const x=p?.meters?.exitM,selected=p?.meters?.selected;
   const review=srPrefs.review116===true;
   strip.show(live,!!a);
   const pre=!live&&drive&&Number.isInteger(x)&&x>0&&x<=800?
     rampLabel116(p.meters.rampPreview,selected,review)||
     '引導點 '+x+' m　'+(selected==='pre'?'PRE 已選用':selected?'PRE 未選用':'PRE 待確認'):'';
   box.hidden=!a&&!pre;glow.hidden=!a||a.m>500;
   box.classList.toggle('cam',!!a);
   box.textContent=a?a.label+'　'+a.m+' m　限 '+a.v:pre
 }
 return {tick,stop}
})();
