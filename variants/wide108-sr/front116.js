// Local snapshots only. The camera and model share one native acquisition loop.
const front116=(()=>{
 const pane=el('front116'),img=el('frontImg116'),label=el('camCaption116'),notice=el('camWait116');
 const button=el('frontButton116'),size=el('camSize116');
 const modes=Array.from(pane.querySelectorAll('[data-lens]'));
 let selected=0,seq=-1,timer=null,deadline=null;
 function hide(msg){
   clearTimeout(deadline);
   seq=-1;img.hidden=label.hidden=true;
   img.removeAttribute('src');notice.hidden=false;notice.textContent=msg
 }
 function close(){
   if(pane.hidden)return;
   pane.hidden=true;document.body.classList.remove('front116-on');clearInterval(timer);button.setAttribute('aria-pressed','false');
   hide('');pane.classList.remove('big');size.textContent='放大';
   window.Vision?.preview116?.('',-1,-1)
 }
 function poll(){
   if(pane.hidden)return;
   if(paused||demo||document.hidden){close();return}
   const addr=pairedHost116();
   if(!addr||!window.Vision?.preview116){
     window.Vision?.preview116?.('',-1,-1);
     hide(!addr?'請先授權並連上 C4':'等待 Android 前鏡頭服務');return
   }
   try{
     const p=JSON.parse(Vision.preview116(addr,selected,seq));
     if(!Number.isInteger(p.seq)||!(p.age>=0&&p.age<1200)){
       hide(p.status||'等待新影像');return
     }
     if(seq===p.seq)return;
     if(!p.jpeg||p.jpeg.length>700000){hide('等待新影像');return}
     seq=p.seq;
     img.src='data:image/jpeg;base64,'+p.jpeg;
     label.textContent=p.status+' · 預覽';
     img.hidden=label.hidden=false;notice.hidden=true;
     clearTimeout(deadline);deadline=setTimeout(()=>hide('等待新影像'),1200-p.age)
   }catch{hide('前鏡頭連線中斷')}
 }
 function choose(n){
   selected=n;hide('連接前鏡頭');
   modes.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.lens===n)));
   poll()
 }
 function open(){
   if(demo){setDemo(false)}
   if(!pane.hidden)return;
   pane.hidden=false;document.body.classList.add('front116-on');button.setAttribute('aria-pressed','true');
   if(innerHeight<310||innerWidth<560){pane.classList.add('big');size.textContent='縮小'}
   choose(0);timer=setInterval(poll,180)
 }
 img.onerror=()=>hide('影像無法讀取');
 modes.forEach(b=>b.onclick=()=>choose(+b.dataset.lens));
 button.onclick=()=>pane.hidden?open():close();
 el('frontOpen116').onclick=()=>{el('close104').click();open()};
 size.onclick=()=>size.textContent=pane.classList.toggle('big')?'縮小':'放大';
 el('camClose116').onclick=close;
 el('dest104').addEventListener('click',close);
 el('setup').addEventListener('click',close);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)close()});
 return {close}
})();
