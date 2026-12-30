// The SR view has two local renderers. Neither controls the split-map preference.
const sceneMode125=(()=>{
 const classic=el('classic125'),plus=el('enhance125'),status=el('state125');
 const enhanced=()=>!demo&&(srPrefs.enhance125===true||
     (srPrefs.enhance125==null&&typeof window.Places?.scenery125==='function'));
 let last='';
 function refresh(){
   const on=enhanced(),label=on?(active124?.mix>.01?'隧道模式':'SR 3D 增強 · 台灣離線圖資'):'原版 3D';
   if(last===label)return;
   last=label;
   status.textContent=label;
   classic.setAttribute('aria-pressed',String(!on));
   plus.setAttribute('aria-pressed',String(on))
 }
 function choose(on){
   enhance125.reset();srPrefs.enhance125=on;
   if(on){srPrefs.lanes113=true;srPrefs.road106=true;overhead=false}
   refresh113();write113();atMap=0;refresh()
 }
 plus.onclick=()=>{choose(true);el('done116').click()};
 classic.onclick=()=>{choose(false);el('done116').click()};
 return {enhanced,choose,refresh}
})();
