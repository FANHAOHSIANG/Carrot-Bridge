function reviewLabel116(check){
 const val=v=>Number.isFinite(v)?Math.round(v):'—';
 const s=check.shadow;
 return '唯讀 km/h　PRE 匝道 '+val(s.pre)+'　ATC '+val(s.atc)+'　彎道 '+val(s.curve)+'　N16 代碼 '+val(check.n16_command)
}
function stationary116(){
 const c=fresh('carState',1100);
 if(demo||sr108.active||view.nav)return false;
 if(c)return c.gearShifter==='park'&&Number.isFinite(c.vEgo)&&Math.abs(c.vEgo)<.2;
 // Standalone update at home. Do not assume a lost drive feed means parked.
 return !frames.carState&&!fresh('deviceState',2000)?.started&&!(view.fix?.speed>.5)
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
 panel.ontoggle=()=>{if(!panel.open){resetMap();resetApp()}};
 map.onclick=async()=>{
   if(!ready())return;
   map.disabled=true;
   try{
     if(offer&&offer.host===ip){
       await sr108.rpc('mapUpdate116',{offer:offer.token,confirm:true});
       note.textContent='已交由 C4 下載，完成驗證後才會替換舊圖資。';
       resetMap();await sr108.refresh()
     }else{
       note.textContent='正在比對台灣路網與門牌檔…';
       const r=await sr108.rpc('mapCheck116',{},14000);
       if(!panel.open||el('panel104').hidden||!ready())return;
       if(!r.built)throw Error('請先更新 C4 導航服務');
       resetMap();
       if(r.offer){
         offer={host:ip,token:r.offer};map.textContent='更新圖資 · '+Math.ceil(r.bytes/1e6)+' MB';
         note.textContent=r.built+'　'+r.changed.map(k=>k==='roads'?'台灣路網':'地址與地點').join('、')+' 可更新'
       }else note.textContent='已是最新圖資 · '+r.built
     }
   }catch(e){note.textContent=e.message;resetMap()}finally{map.disabled=false}
 };
 window.updateStatus116=(message,version)=>{
   app.disabled=false;resetApp();note.textContent=message;
   if(panel.open&&!el('panel104').hidden&&Number.isSafeInteger(version)&&version>115){
     target=version;app.textContent='更新至 SR'+version
   }
 };
 window.installReady116=()=>{
   if(!document.hidden&&!el('panel104').hidden&&panel.open&&ready())window.Places?.install116?.();
   else window.updateStatus116('請在停車時重新開啟更新面板')
 };
 app.onclick=()=>{
   if(!ready())return;
   if(!window.Places?.update116){note.textContent='請使用支援更新的 SR 車機版本';return}
   app.disabled=true;note.textContent=target?'正在下載並核對原簽章…':'正在檢查 Carrot Bridge 發行版本…';
   Places.update116(target||0)
 }
})();
