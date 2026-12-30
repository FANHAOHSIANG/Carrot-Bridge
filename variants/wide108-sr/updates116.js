// Only an actual byte count makes the indicator determinate. A filled bar is
// the download state alone. Signature verification and installation are separate.
window.srTransfer125=(id,label,bytes,total,detail='')=>{
 const box=el(id+'125');if(!box)return;
 box.hidden=!label;if(!label)return;
 const bar=el(id+'Bar125');
 const known=Number.isSafeInteger(total)&&total>0&&Number.isSafeInteger(bytes)&&bytes>=0&&bytes<=total;
 const pct=known?Math.floor(100*bytes/total):null;
 el(id+'Label125').textContent=label;
 el(id+'Percent125').textContent=known?pct+'%':'';
 if(known)bar.value=100*bytes/total;else bar.removeAttribute?.('value');
 const amount=n=>(n/1000000).toFixed(1);
 el(id+'Size125').textContent=detail||(known?amount(bytes)+' / '+amount(total)+' MB':'');
};
function reviewLabel116(check,selected){
 const picked=selected==='pre'?'PRE':selected==='other'?'其他':
   ['road','route','vturn','gas','atc','atc2','turn','cam','bump'].includes(selected)?selected:'—';
 const actual='C4 選用 '+picked;
 if(!check?.shadow)return actual;
 const val=v=>Number.isFinite(v)?Math.round(v):'—';
 const s=check.shadow;
 const r=s.rampPreview;
 if(r&&Number.isFinite(r.cap)&&Number.isFinite(r.entryM)){
   if(r.decision){
     const lead=r.provider==='native'?'高德':r.provider==='amap'?'高德＋圖資':'離線';
     const test=r.decision==='checking_exit'?'新出口核對中':r.decision==='exit_latched'?'本出口已鎖定':
       r.decision==='session_latched'?'已鎖定':r.wideGap?'速差保護':
       r.decision==='lower'&&Number.isFinite(r.preKph)?r.preKph.toFixed(1):'未介入';
     return actual+'　'+lead+' PRE 試算 '+test+'　入口 '+r.entryM+' m　匝道 '+val(r.limit)+'　彎心 '+val(r.curveKph)+' km/h'
   }
   const test=r.wideGap?'速差過大':r.cap.toFixed(1);
   return actual+'　唯讀 km/h　入口 '+r.entryM+' m　PRE 試算 '+test+'　匝道 '+val(r.limit)+'　彎心 '+val(r.curveKph)
 }
 const pre=Number.isFinite(s.preApproach)&&Number.isFinite(s.pre)?'試算 '+val(s.preApproach)+' → '+val(s.pre):'匝道 '+val(s.pre);
 return actual+'　唯讀 km/h　PRE '+pre+'　ATC '+val(s.atc)+'　彎道 '+val(s.curve)+'　N16 代碼 '+val(check.n16_command)
}
let updateVehicleSeen116=false;
function stationary116(){
 const c=fresh('carState',1100);
 if(frames.carState||fresh('deviceState',2000)?.started)updateVehicleSeen116=true;
 if(demo||sr108.active||sr108.pending||view.nav||typeof paused!=='undefined'&&paused)return false;
 if(c)return c.gearShifter==='park'&&Number.isFinite(c.vEgo)&&Math.abs(c.vEgo)<.2;
 // Standalone update at home. Do not assume a lost drive feed means parked.
 return !updateVehicleSeen116&&!frames.carState&&!fresh('deviceState',2000)?.started&&!(view.fix?.speed>.5)
}
(()=>{
 const panel=el('updates116'), note=el('updateNote116'), map=el('mapUpdate116'), app=el('app116');
 const toggle=el('review116');
 toggle.checked=!!srPrefs.review116;
 toggle.onchange=()=>{srPrefs.review116=toggle.checked;window.Places?.save?.(JSON.stringify(srPrefs))};
 const review=document.createElement('div');
 review.id='readout116';review.hidden=true;
 review.style.cssText='flex:1;text-align:center;color:#94f0e2;background:#091d2d;border-radius:4px;padding:2px 6px;min-width:0;font-size:clamp(10px,1vw,15px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none';
 el('sync').after(review);
 let offer=null,target=null;
 const ready=()=>{if(!stationary116()){note.textContent='請先結束導航，停妥後再操作';return false}return true};
 const resetMap=()=>{offer=null;map.textContent='檢查 C4 圖資'};
 const resetApp=()=>{target=null;app.textContent='檢查 App 更新'};
 panel.ontoggle=()=>{if(!panel.open){resetMap();if(!next)resetApp()}else status()};
 map.onclick=async()=>{
   if(!ready()||app.disabled)return;
   map.disabled=true;window.srTransfer125('roadMap',offer?'正在請求 C4 更新':'正在檢查 C4 圖資');
   try{
     if(offer&&offer.host===ip){
       await sr108.rpc('mapUpdate116',{offer:offer.token,confirm:true});
       note.textContent='已交由 C4 下載，完成驗證後才會替換舊圖資。';
       resetMap();await sr108.refresh()
     }else{
       note.textContent='正在比對台灣路網與門牌檔…';
       const r=await sr108.rpc('mapCheck116',{},14000);
       if(!panel.open||el('panel104').hidden||!ready()){window.srTransfer125('roadMap');return}
       if(!r.built)throw Error('請先更新 C4 導航服務');
       resetMap();window.srTransfer125('roadMap');
       if(r.offer){
         offer={host:ip,token:r.offer};map.textContent='更新圖資 · '+Math.ceil(r.bytes/1e6)+' MB';
         note.textContent=r.built+'　'+r.changed.map(k=>k==='roads'?'台灣路網':'地址與地點').join('、')+' 可更新'
       }else note.textContent='已是最新圖資 · '+r.built
     }
   }catch(e){window.srTransfer125('roadMap');note.textContent=e.message;resetMap()}finally{map.disabled=false;if(offer)window.srTransfer125('roadMap')}
 };
 const card=el('appNotice116'),title=el('appTitle116'),detail=el('appDetail116'),
       apply=el('applyApp116'),later=el('laterApp116'),auto=el('autoApp116'),
       allow=el('allowApp116'),summary=el('appSummary116'),search=el('panel104');
 const native=window.Places;
 let next=0,description='',direct=false,requested=0;
 const valid=v=>Number.isSafeInteger(v)&&v>115&&v<=999;
 const canShow=()=>!document.hidden&&search.hidden&&el('front116').hidden&&el('drivePanel116').hidden&&el('settings').hidden
    &&stationary116()&&fresh('carState',1100)?.gearShifter==='park';
 const delay=()=>srPrefs.delayVersion116===next&&srPrefs.delayUntil116>Date.now();
 function display(){
   const show=!!(auto.checked&&next&&!delay()&&canShow());
   card.hidden=!show;
   if(!show)return;
   title.textContent=app.disabled?'SR'+next+' 更新中':'可更新至 SR'+next;
   detail.textContent=app.disabled?'將保留設定與收藏':direct?note.textContent:description+' · 保留設定與收藏';
   apply.disabled=later.disabled=app.disabled;
   apply.textContent=app.disabled?'請稍候…':'立即更新'
 }
 function status(){
   const enabled=!!native?.autoUpdates116?.();
   auto.checked=enabled;
   allow.hidden=!enabled||!!native?.updateAlerts116?.();
   el('autoNote116').textContent=!enabled?'已關閉自動檢查，仍可手動更新。':
     (allow.hidden?'系統和 App 內通知已開啟。':'目前僅在 App 內提示。')+'包含 SR 台灣測試版，按下更新才會下載。'
 }
 function showVersion(v,text){
   next=valid(v)?v:0;description=text;
   summary.textContent=next?'更新圖資與 App　·　SR'+next+' 可更新':'更新圖資與 App';
   if(next){target=next;app.textContent='更新至 SR'+next}
   else resetApp()
 }
 window.srOffer116=(v,label)=>{
   if(!auto.checked||app.disabled)return;
   const previous=next;
   direct=false;showVersion(v,label);
   if(previous&&!next&&!offer&&!map.disabled)note.textContent='目前沒有可用的新版。';
   if(next&&!offer&&!map.disabled)note.textContent='可更新至 SR'+next+' · '+description+'。停妥後按更新，保留原有設定。';
   display()
 };
 function refresh(){
   if(document.hidden)return;
   status();display();
   if(auto.checked&&!app.disabled)native?.refreshUpdates116?.()
 }
 auto.onchange=()=>{
   if(!stationary116()||!native?.setAutoUpdates116){
     status();note.textContent='請在停車後使用支援更新的 SR 版本';return
   }
   native.setAutoUpdates116(auto.checked);
   if(!auto.checked){showVersion(0,'');note.textContent='已關閉新版通知'}
   else{delete srPrefs.delayUntil116;native.save?.(JSON.stringify(srPrefs))}
   refresh()
 };
 allow.onclick=()=>{if(ready())native?.allowUpdateAlerts116?.()};
 later.onclick=()=>{
   if(!canShow()||!next||app.disabled)return;
   const tomorrow=new Date();tomorrow.setHours(24,0,0,0);
   srPrefs.delayVersion116=next;srPrefs.delayUntil116=tomorrow.getTime();
   native?.save?.(JSON.stringify(srPrefs));display()
 };
 const appProgress=(label,bytes,total,detail)=>{
   for(const id of ['alertApp','manualApp'])window.srTransfer125(id,label,bytes,total,detail)
 };
 window.srAppProgress125=(v,phase,done,total)=>{
   if(!app.disabled||!valid(requested)||v!==requested)return;
   const labels={queued:'等待下載',download:'正在下載',paused:'下載暫停',verify:'正在驗證更新檔',install:'等待系統安裝'};
   if(!Object.hasOwn(labels,phase))return;
   const label=labels[phase];
   const info=phase==='verify'?'核對檔案與原始簽章':phase==='install'?'驗證通過，請在系統視窗確認安裝':'';
   appProgress(label,done,total,info);
   note.textContent='SR'+v+' · '+(info||label);
   app.textContent=phase==='download'?'下載中…':label;
   display()
 };
 window.updateStatus116=(message,version)=>{
   appProgress();
   app.disabled=false;auto.disabled=false;note.textContent=message;
   if(valid(version)){
     showVersion(version,requested===version?description:message)
   }else{
     // Keep any failure or handoff message visible after a direct attempt.
     if(direct&&next&&canShow()){
       el('dest104').click();panel.open=true;panel.scrollIntoView({block:'center'})
     }
     showVersion(0,'');direct=false
   }
   display()
 };
 window.installReady116=()=>{
   if(!document.hidden&&(direct?canShow():!search.hidden&&panel.open)&&ready())native?.install116?.();
   else window.updateStatus116('已下載，請停妥後重新檢查更新')
 };
 function begin(fromCard){
   if(app.disabled||map.disabled||!ready())return;
   if(!native?.update116){note.textContent='請使用支援更新的 SR 車機版本';return}
   direct=fromCard;requested=(direct?next:target)||0;
   app.disabled=true;auto.disabled=true;
   note.textContent=requested?'正在下載並核對原簽章…':'正在檢查 Carrot Bridge 發行版本…';
   appProgress(requested?'正在確認新版':'正在檢查更新');
   app.textContent=requested?'更新中…':'檢查中…';
   display();
   try{native.update116(requested)}catch(_){window.updateStatus116('無法開始更新，請稍後重試。',0)}
 }
 app.onclick=()=>begin(false);
 apply.onclick=()=>{if(next&&canShow()&&!delay()&&auto.checked)begin(true)};
 if(native?.refreshUpdates116){
   refresh();
   window.addEventListener('focus',refresh);
   document.addEventListener('visibilitychange',refresh);
   setInterval(refresh,15*60*1000);
   setInterval(()=>{if(next||!card.hidden)display()},450)
 }else status()
})();
