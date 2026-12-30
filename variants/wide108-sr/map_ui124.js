(()=>{
 const button=el('srMap124'),restore=el('srMapRestore124'),note=el('srMapNote124'),panel=el('updates116'),native=window.Places;
 let offered=false,busy=false,restoreReady=false;
 const allowed=()=>!document.hidden&&panel.open&&!el('panel104').hidden&&stationary116();
 const label=()=>{button.disabled=busy;restore.disabled=busy;
   button.textContent=busy?'更新中…':offered?'下載 SR 圖資':'檢查 SR 圖資';
   restore.textContent=restoreReady?'確認恢復內建圖資':'恢復內建圖資'};
 if(!native?.mapRequest124){button.disabled=restore.disabled=true;note.textContent='此版本不支援獨立 SR 圖資更新';return}
 note.textContent=native.mapVersion124();
 const previous=panel.ontoggle;
 panel.ontoggle=()=>{previous?.();if(!panel.open){offered=false;restoreReady=false;label()}else if(!busy)note.textContent=native.mapVersion124()};
 button.onclick=()=>{
   if(busy||!allowed()){note.textContent='請先結束導航，停妥後再操作';return}
   busy=true;restoreReady=false;label();note.textContent=offered?'再次核對版本並下載…':'檢查 SR 道路、車道、隧道、地點與門牌…';
   window.srTransfer125?.('localMap',offered?'正在確認 SR 圖資':'正在檢查 SR 圖資');
   native.mapRequest124(offered)
 };
 restore.onclick=()=>{
   if(busy||!allowed()){note.textContent='請先結束導航，停妥後再操作';return}
   if(!restoreReady){restoreReady=true;offered=false;note.textContent='確認恢復內建圖資，重新啟動 App 後生效';label();return}
   restoreReady=false;busy=true;label();native.mapRestore124();
 };
 window.srMapStatus124=(phase,msg,done,total)=>{
   window.srTransfer125?.('localMap',phase==='progress'?(total?'正在下載 SR 圖資':msg):phase==='ready'?'正在套用 SR 圖資':null,done,total);
   note.textContent=msg;
   if(phase==='ready'){native.mapConfirm124(allowed());return}
   busy=phase==='progress';offered=phase==='offer'&&allowed();label();
 };
 label();
})();
