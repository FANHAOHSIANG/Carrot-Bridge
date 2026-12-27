// Display-only navigation. Ask the paired local C4 for geometry; optionally mirror progress for C4 read-only diagnostics.
const sr108=(()=>{
 const ui=k=>el(k+'108'), note=s=>ui('osm').textContent=s;
 let seq=0, poll=0, confirmed=0, serial=0, selected=null, active=null, option=null, routeKey=0, current=null, finish='';
 const xy=p=>[p.lon,p.lat], valid=p=>Array.isArray(p)&&p.length===2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]>=118&&p[0]<=123&&p[1]>=21&&p[1]<=27;
 const lengths=(a,b)=>Math.hypot((a[0]-b[0])*111320*Math.cos(b[1]*rad),(a[1]-b[1])*110900);
 const styles={fast:'最快',free:'少走國道',short:'最短'};
 const freshPoint=p=>p&&!p.last&&!p.cached&&p.accuracy>0&&p.accuracy<=45&&valid(xy(p))&&clock()-p.ts<4500;
 const currentPoint=()=>freshPoint(view.fix)?view.fix:null;
 const heading=p=>p.speed>=1.3&&Number.isFinite(p.heading)?p.heading%360:null;
 const params=(p,d)=>({start:xy(p),end:xy(d),heading:heading(p)});
 const reasons={busy:'C4 忙碌或下載中，請稍後再試',missing:'請先下載台灣離線圖資',no_route:'找不到通行路線，請確認出入口',failed:'無法計算，請核對圖資與道路位置',timeout:'C4 暫時沒有回應，請重試'};
 function rpc(op,args={},limit=16000){
  return new Promise((ok,fail)=>{
   const host=ip,id=++seq;journal111(op);
   if(!validIP(host)||demo)return fail(Error('請先退出模擬並在連線診斷設定 C4'));
   if(!window.Places?.paired110?.())return fail(Error('請先點「尋找 C4」，在 C4 核對數字後按 Allow'));
   const ws=pairedSocket110(host);
   let done=false;
   const finish=(data,error)=>{
    if(done)return;done=true;if(error)journal111('rpc_error');clearTimeout(timeout);
    if(!error&&ip===host&&!demo&&op==='route'&&data?.sync===1&&Number.isSafeInteger(data.generation)&&data.generation>0)
     data.session=srSession109(ws,data.generation);
    else ws.close();
    if(error||host!==ip||demo)fail(Error(error||'連線已變更'));else ok(data)
   };
   const timeout=setTimeout(()=>finish(null,reasons.timeout),limit);
   ws.onopen=()=>{if(!done)ws.send(JSON.stringify({id,op,...args}))};
   ws.onmessage=e=>{
    try{
     if(typeof e.data!=='string'||e.data.length>5000000)throw Error();
     const r=JSON.parse(e.data);
     if(r.id===id)finish(r,r.error?(reasons[r.error]||'請確認圖資及定位'):null)
    }catch(_){finish(null,'C4 資料異常')}
   };
   ws.onclose=ws.onerror=()=>finish(null,'連線或驗證失敗，請檢查 C4 位址、版本與配對碼')
  })
 }
 ui('pair').onclick=()=>{
  if(active){note('請先結束離線導航');return}
  if(demo){note('請先退出模擬');return}
  if(window.Bridge111){note('正在搜尋 C4…');Bridge111.retry('')}else note('需要 SR111 App')
 };
 el('export111').onclick=()=>window.Bridge111?.export();
 async function refresh(){
  clearTimeout(poll);
  ui('install').hidden=true;
  if(demo||!validIP(ip)){note('本機搜尋可用 · 使用離線選路請先連線 C4');return}
  const host=ip;
  try{
   const s=await rpc('status',{},3600);
   if(host!==ip)return;
   if(['downloading','verifying'].includes(s.stage)){
    note(s.stage==='verifying'?'C4 正在驗證圖資':'C4 下載中 · '+Math.floor(s.received/1e6)+' / '+(Math.ceil(s.total/1e6)||'…')+' MB');
    if(!el('panel104').hidden)poll=setTimeout(refresh,2000);
   }else if(s.ready)note('已配對 · 離線導航已就緒 · 台灣 '+(s.built||'')+' · Valhalla');
   else{
    ui('install').hidden=false;ui('install').textContent='下載到 C4 · 約 202 MB';
    note(({space:'C4 空間不足，請保留至少 1.6 GB',failed:'下載或驗證失敗，請重試',unavailable:'請確認 C4 網路後重試'})[s.stage]||'本機可搜尋 · 首次離線算路請先在停車時下載')
   }
  }catch(e){if(host===ip)note(e.message)}
 }
 ui('install').onclick=async()=>{
  if(clock()>confirmed){confirmed=clock()+8000;ui('install').textContent='確認使用 C4 網路下載';return}
  confirmed=0;ui('install').hidden=true;
  try{await rpc('install',{confirm:true});await refresh()}catch(e){note(e.message)}
 };
 async function search(query){
  try{
   const s=currentPoint(),r=await rpc('search',{query,start:s?xy(s):null},3500);
   return r.places.filter(p=>valid([p.longitude,p.latitude])).map(p=>({
    name:p.place_name,lat:p.latitude,lon:p.longitude,
    kind:p.accuracy==='approximate'?'近似位置，請核對':({poi:'地點',address:'門牌',crossing:'路口'})[p.feature_type]||'地點'
   }))
  }catch(_){return null}
 }
 function select(p){
  serial++;selected=p;option=null;ui('preview').hidden=true;ui('choices').replaceChildren();
  ui('plan').disabled=false;ui('begin').disabled=false
 }
 function drawList(rows,n){
  const cv=ui('overview'),c=cv.getContext('2d'),pts=rows.flatMap(o=>o.coordinates);
  const xs=pts.map(p=>p[0]*.91),ys=pts.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys);
  const dx=Math.max(...xs)-x,dy=Math.max(...ys)-y,k=Math.min(653/Math.max(dx,1e-6),204/Math.max(dy,1e-6));
  const pos=p=>[360+(p[0]*.91-x-dx/2)*k,130-(p[1]-y-dy/2)*k];
  c.clearRect(0,0,720,260);c.lineJoin=c.lineCap='round';
  function paint(i,color,w){
   c.beginPath();for(const p of rows[i].coordinates)c.lineTo(...pos(p));
   c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  rows.forEach((o,i)=>paint(i,'#536d87',6));paint(n,'#46caff',8);
  option=rows[n];const line=option.coordinates;
  [line[0],line[line.length-1]].forEach((p,i)=>{
   c.beginPath();c.arc(...pos(p),11,0,2*Math.PI);c.fillStyle=i?'#ff8067':'#47e4b3';c.fill();c.strokeStyle='white';c.lineWidth=3;c.stroke()
  });
  Array.from(ui('choices').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===n?'true':'false'))
 }
 function validate(){
  if(demo||!validIP(ip))throw Error('請先退出模擬，點連線診斷設定 C4');
  if(auto&&clock()-autoAt<4500)throw Error('請先結束高德導航，再啟用離線路線');
  if(!currentPoint())throw Error('請等待精確定位，無法從上次位置算路');
  return currentPoint()
 }
 ui('plan').onclick=async()=>{
  const dest=selected,token=++serial;
  ui('preview').hidden=true;ui('plan').disabled=true;srNotice('正在計算路線…');
  try{
   const start=validate();
   const {choices}=await rpc('choices',params(start,dest));
   if(serial!==token)return;
   if(!choices?.length||choices.length>3||choices.some(a=>!Object.hasOwn(styles,a.style)||!a.coordinates?.length||a.coordinates.length>1000||!a.coordinates.every(valid)))throw Error('沒有可用路線');
   ui('choices').replaceChildren();
   choices.forEach((o,i)=>{
    const b=document.createElement('button');
    b.textContent=[styles[o.style],Math.max(1,Math.ceil(o.duration/60))+' 分',distance(o.distance),o.toll?'含收費路段':'',o.roads?.[0]?.name].filter(Boolean).join(' · ');
    b.onclick=()=>drawList(choices,i);ui('choices').appendChild(b)
   });
   drawList(choices,0);ui('preview').hidden=false;srNotice('確認路線後開始引導');
   ui('preview').scrollIntoView({block:'nearest'})
  }catch(e){if(token===serial)srNotice(e.message)}
  finally{if(token===serial)ui('plan').disabled=false}
 };
 ui('cancel').onclick=()=>select(selected);
 function compile(r,dest){
  if(!Array.isArray(r.path)||r.path.length<2||r.path.length>65000||!r.path.every(valid)||!r.steps?.length)throw Error('路線格式不符');
  const m=[0];for(let i=1;i<r.path.length;i++)m.push(m[i-1]+lengths(r.path[i-1],r.path[i]));
  if(m.at(-1)<2||r.steps.some((s,i)=>!Number.isInteger(s.at)||!isFinite(m[s.at])||s.at<0||i&&s.at<r.steps[i-1].at||!Number.isFinite(s.seconds)))throw Error('路線資料不足');
  let seconds=0;for(let i=r.steps.length-1;i>=0;i--){let s=r.steps[i];s.after=seconds;seconds+=s.seconds}
  return {...r,dest,m,index:0,progress:0,bad:0,lastTry:-Infinity,recalculating:false,key:++routeKey}
 }
 ui('begin').onclick=async()=>{
  if(!option||!selected)return;
  const token=++serial,dest=selected,style=option.style;
  ui('begin').disabled=true;srNotice('正在取得完整引導…');
  try{
   const start=validate(),r=await rpc('route',{...params(start,dest),style,sync:1});
   try{
    if(token!==serial)return;
    if(lengths(xy(start),xy(validate()))>80)throw Error('位置已改變，請重新選路');
    const next=compile(r,dest);
    active?.session?.close('end');active=next;
   }finally{if(active?.session!==r.session)r.session?.close('closed')}
   finish='';ui('end').hidden=false;
   window.remember108(dest);el('close104').click();parkCache107=null;atMap=0
  }catch(e){if(token===serial)srNotice(e.message)}
  finally{ui('begin').disabled=false}
 };
 function end(reason='end'){
  active?.session?.close(reason);
  active=null;current=null;finish='';ui('end').hidden=true;parkCache107=null;atMap=0;select(null);
  el('picked104').hidden=true
 }
 ui('end').onclick=()=>{end();srNotice('已結束離線導航')};
 async function reroute(a,f,now){
  if(a.recalculating||now-a.lastTry<14000||!validIP(ip))return;
  a.lastTry=now;a.recalculating=true;
  try{
   journal111('replan');const data=await rpc('route',{...params(f,a.dest),style:a.style,sync:1});
   try{
    if(active===a&&a.bad&&currentPoint()&&lengths(xy(currentPoint()),xy(f))<120){
     const next=compile(data,a.dest);a.session?.close('end');active=next;active.lastTry=clock()
    }
   }finally{if(active?.session!==data.session)data.session?.close('closed')}
  }catch(_){/* Keep the destination but withdraw stale instructions. */}
  finally{a.recalculating=false;atMap=0;parkCache107=null}
 }
 function projectOn(a,f){
  const p=xy(f),cx=111320*Math.cos(p[1]*rad);
  let best=null;
  // Restrict the scan to this part of the route. Avoid jumping to distant return legs.
  for(let i=Math.max(0,a.index-40);i<a.path.length-1&&a.m[i]<a.progress+Math.max(1200,Math.min(12000,60*(clock()-(a.lastAt||clock()))/1000));i++){
   const A=a.path[i],B=a.path[i+1],x=(A[0]-p[0])*cx,y=(A[1]-p[1])*110900;
   const dx=(B[0]-A[0])*cx,dy=(B[1]-A[1])*110900,l=Math.hypot(dx,dy);
   if(l<.1)continue;
   const t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(l*l))),d=Math.hypot(x+t*dx,y+t*dy);
   const h=heading(f),dot=h==null?1:(dx*Math.sin(h*rad)+dy*Math.cos(h*rad))/l;
   const at=a.m[i]+t*l,score=d+Math.min(26,Math.abs(at-a.progress)*.025)+10*(1-dot);
   if(!best||score<best.score)best={i,t,at,d,score,dot,point:[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t]}
  }
  return best
 }
 function tick(f,q,now,external){
  current=null;
  if(!active)return null;
  if(external){end('amap');return null}
  const a=active,p=f||q;
  const wait=(status,mode='waiting')=>{
   a.session?.update(mode);
   return current={status,line:null,nav:null}
  };
  if(!freshPoint(p))return wait('離線導航 · 等待精確定位');
  const h=projectOn(a,p);
  if(!h||h.d>Math.max(27,Math.min(50,p.accuracy*1.5))||h.dot<-.55&&p.speed>4){
   if(!a.bad)a.bad=now;
   if(now-a.bad>=2500&&f)reroute(a,f,now);
   return wait(a.recalculating?'偏航 · 重新算路中':'離線導航 · 正在確認位置',a.recalculating?'replanning':'off_route')
  }
  a.bad=0;a.progress=h.at;a.index=h.i;a.lastAt=now;
  const remaining=Math.max(0,a.m.at(-1)-h.at);
  if(remaining<18&&(p.speed||0)<1.3&&lengths(xy(p),a.path.at(-1))<25){end('arrived');finish=clock()+8000;return null}
  a.session?.update('active',p,h);
  let j=1;while(j<a.steps.length-1&&a.m[a.steps[j].at]<h.at+1)j++;
  const s=a.steps[j]||a.steps.at(-1),prev=a.steps[j-1]||s,d=Math.max(0,a.m[s.at]-h.at);
  const icon=({'左轉':2,'右轉':3,'左後轉':6,'右後轉':7,'迴轉':8,'直行':9})[s.action]||0;
  const seconds=prev.after+prev.seconds*Math.min(1,d/Math.max(1,a.m[s.at]-a.m[prev.at]));
  const nav={remaining,seconds,road:prev.road,distance:d,icon,action:s.action,next:s.road||a.dest.name,then:0};
  let line=null;
  if(f&&h.d<=12&&h.dot>=.2){
   const path=[h.point,...a.path.slice(h.i+1,h.i+220)].map(local(f));
   line={path,distance:h.d}
  }
  return current={nav,line,status:'離線 · '+styles[a.style]+' · '+distance(remaining)+' · '+Math.ceil(seconds/60)+' 分'}
 }
 function caption(){
  if(current){
   el('source').textContent=current.status+' · '+(active?.session?.label()||'僅本機');
   if(!current.nav){el('next').textContent=current.status;el('maneuver').textContent='離線導航'}
  }else if(finish>clock()){el('source').textContent='已抵達目的地'}
 }
 function parked(c,coords){
  if(!active||!current?.nav)return;
  c.save();c.beginPath();c.lineWidth=6;c.lineJoin='round';c.strokeStyle='#1581ef';
  for(let i=active.index;i<Math.min(active.path.length,active.index+650);i++)c.lineTo(...coords(active.path[i]));
  c.stroke();c.restore()
 }
 window.addEventListener('pagehide',()=>end('closed'));
 return {refresh,search,select,end,tick,caption,parked,get active(){return active},get key(){return current?.nav?active?.key:0}}
})();

let watching111=false;
function watch111(){
 if(watching111||!window.Bridge111)return;
 watching111=true;
 journal111('sr_open');
 window.addEventListener('error',()=>journal111('js_error'));
 window.addEventListener('unhandledrejection',()=>journal111('js_error'));
 let last='',status='';
 const check=()=>{
  if(demo||paused)return;
  const addr=Bridge111.address(),state=Bridge111.status();
  if(validIP(addr)&&(addr!==ip||last!==addr)){
   if(ip!==addr){
    if(ip){sr108.end();disconnect()}
    ip=addr;el('ip').value=addr;Local.save(ip);connect()
   }
   journal111('connect');last=addr;
   if(!el('panel104').hidden)sr108.refresh()
  }
  if(!addr)last='';
  if(state!==status){
   status=state;
   const msg={offline:'找不到 C4，請確認 Wi-Fi，或在連線診斷輸入位址',pairing:'請核對數字，在 C4 按 Allow',bad_key:'未通過認證，可按「尋找 C4」重新配對',
    discover:'正在搜尋 C4…',busy:'C4 忙碌，請稍後重試',denied:'配對已拒絕',failed:'連線失敗，請重新搜尋',expired:'配對逾時，請重新搜尋'};
   if(msg[state])el('osm108').textContent=msg[state]
  }
 };
 check();setInterval(check,1000)
}
