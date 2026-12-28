// Display-only navigation. Ask the paired local C4 for geometry; optionally mirror progress for C4 read-only diagnostics.
// Display-only station on the measured route. Small backwards fixes at a
// stop cannot switch to a previous segment. Large jumps need two fixes.
function offlineMark116(a,h,p,now){
 const old=a.drawn116;
 const dt=old?(p.ts-old.ts)/1000:Infinity;
 const current={i:h.i,point:h.point,at:h.at,ts:p.ts};
 if(old&&dt>=0&&dt<2.3){
   const delta=h.at-old.at;
   const limit=8+Math.max(3,p.speed||0)*dt;
   if((delta<0&&delta>=-4)||(p.speed<.3&&Math.abs(delta)<3)){
     a.check116=null;
     return old
   }
   if(delta< -4||delta>limit){
     const check=a.check116;
     if(!check||now-check.seen>1600||Math.abs(h.at-check.at)>limit){
       a.check116={...current,seen:now};return null
     }
     if(p.ts-check.ts<180)return null
   }
 }
 a.check116=null;
 return a.drawn116=current
}

// A pending mark can span two fixes near a sharp bend. Keep the preceding
// geometry dimmed only while a new fix still lies near that same route.
// Nothing returned here advances guidance, speed estimates or N16 inputs.
function recentMark116(a,p,now){
 const old=a.drawn116;
 if(!old||!p||p.last||p.cached||p.accuracy>12||!(p.accuracy>0)||
    p.ts<old.ts||!(now>=p.ts&&now-old.ts<=650)||!Number.isFinite(p.speed))return null;
 const d=Math.hypot((p.lon-old.point[0])*111320*Math.cos(p.lat*Math.PI/180),(p.lat-old.point[1])*110900);
 if(!(d<=Math.min(12,5+Math.max(0,p.speed)*(p.ts-old.ts)/1000)))return null;
 return {...old,held:true}
}

// Score the measured fix against the selected route. Return a segment and
// fraction only after motion, direction and competing legs have been checked.
function matchOffline116(a,p,now){
 const rad=Math.PI/180, xScale=111320*Math.cos(p.lat*rad);
 const age=now-p.ts;
 if(!Number.isFinite(age)||age<0||age>=1500||!(p.accuracy>0&&p.accuracy<=25))return null;
 const prev=a.match116, speed=Number.isFinite(p.speed)?Math.max(0,p.speed):0;
 if(prev&&p.ts<prev.ts)return null;
 if(prev&&p.ts===prev.ts)return prev.hit;
 const dt=prev?(p.ts-prev.ts)*.001:0;
 const horizon=prev?Math.min(1200,100+Math.max(speed,prev.speed)*dt*1.5):160;
 const course=speed>=2&&Number.isFinite(p.heading)?p.heading*rad:null;
 const maxDist=Math.min(22,Math.max(12,p.accuracy*1.55));
 const candidates=[];
 const from=Math.max(0,(prev?.hit.i||0)-36);
 for(let i=from;i<a.path.length-1&&a.m[i]<a.progress+horizon;i++){
   const A=a.path[i],B=a.path[i+1],x=(A[0]-p.lon)*xScale,y=(A[1]-p.lat)*110900;
   const dx=(B[0]-A[0])*xScale,dy=(B[1]-A[1])*110900,l=Math.hypot(dx,dy);
   if(l<.1)continue;
   const t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(l*l))),d=Math.hypot(x+t*dx,y+t*dy);
   const dot=course==null?1:(dx*Math.sin(course)+dy*Math.cos(course))/l;
   const at=a.m[i]+t*(a.m[i+1]-a.m[i]);
   if(d>maxDist||dot<.2)continue;
   const travel=prev?dt*(prev.speed+speed)*.5:0,delta=at-a.progress;
   const error=Math.abs(delta-travel);
   if(prev&&(delta< -Math.max(5,p.accuracy)||delta>travel*1.45+Math.min(19,14+p.accuracy+2*dt)))continue;
   if(!prev&&at>60)continue;
   const score=d+Math.min(22,error*(prev ? .44 : .19))+14*(1-dot);
   candidates.push({i,t,at,d,dot,score,point:[A[0]+dx*t/xScale,A[1]+dy*t/110900]})
 }
 candidates.sort((a,b)=>a.score-b.score);
 const h=candidates[0];
 if(!h||candidates.some(k=>Math.abs(k.at-h.at)>32&&k.score-h.score<Math.max(2.5,.5*p.accuracy)))return null;
 // Retain a stationary mark, but do not mistake a new sample for a new leg.
 const last=prev?.hit;
 const shift=last?Math.hypot((p.lon-last.point[0])*xScale,(p.lat-last.point[1])*110900):Infinity;
 const frozen=last&&speed<.45&&prev.speed<.45&&shift<=maxDist;
 const hit=frozen?{...last,d:shift}:h;
 a.match116={hit,ts:p.ts,speed};
 return hit
}

const sr108=(()=>{
 const ui=k=>el(k+'108'), note=s=>ui('osm').textContent=s;
 let seq=0, poll=0, confirmed=0, serial=0, selected=null, active=null, option=null, routeKey=0, current=null, finish='';
 const xy=p=>[p.lon,p.lat], valid=p=>Array.isArray(p)&&p.length===2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]>=118&&p[0]<=123&&p[1]>=21&&p[1]<=27;
 const lengths=(a,b)=>Math.hypot((a[0]-b[0])*111320*Math.cos(b[1]*rad),(a[1]-b[1])*110900);
 const styles={fast:'最快',free:'少走國道',short:'最短'};
 const freshPoint=p=>p&&!p.last&&!p.cached&&p.accuracy>0&&p.accuracy<=45&&valid(xy(p))&&clock()-p.ts<4500;
 const currentPoint=()=>{
  const p=view.rest116?.point||view.fix;
  return freshPoint(p)?p:null
 };
 const heading=p=>p.speed>=1.3&&Number.isFinite(p.heading)?p.heading%360:null;
 const params=(p,d)=>({start:xy(p),end:xy(d),heading:heading(p)});
 const reasons={busy:'C4 忙碌或下載中，請稍後再試',missing:'請先下載台灣離線圖資',no_route:'找不到通行路線，請確認出入口',failed:'無法計算，請核對圖資與道路位置',timeout:'C4 暫時沒有回應，請重試'};
 function rpc(op,args={},limit=16000){
  return new Promise((ok,fail)=>{
   const host=ip,id=++seq;journal111(op);
   if(!validIP(host)||demo)return fail(Error('請先退出模擬並在連線診斷設定 C4'));
   if(!window.Places?.paired110?.()||window.Bridge111&&Bridge111.status()!=='verified')return fail(Error('地圖可直接使用 · Valhalla 與路況設定請先點「授權導航」'));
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
   ws.onopen=()=>{if(!done)ws.send(JSON.stringify({id,op,traffic:op==='route'||op==='choices',...args}))};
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
 const roadStatus=s=>{
  if(!s)return 'C4 需更新 SR112 · 離線估算';
  const source=(s.sources||[]).includes('Public')?'高公局公開資料':s.mode==='tdx'?'TDX':'國道';
  return s.mode==='off'?'已選純離線':source+' · '+({idle:'等待連線',live:'已取得路況，依路段套用',loading:'更新中',stale:'已過期 · 離線估算',unavailable:'暫無路況 · 離線估算'})[s.state]+(s.tdx==='failed'?' · TDX 失敗，請檢查帳號與額度':s.tdx==='partial'?' · TDX 部分可用':'')
 };
 const mode112=el('mode112');let savedTDX='',supports113=false;
 mode112.onchange=()=>{el('credentials112').hidden=mode112.value!=='tdx'};
 el('setting112').ontoggle=()=>{if(!el('setting112').open){el('secret112').value='';el('id112').value=''}};
 el('save112').onclick=async()=>{
  const mode=mode112.value, client_id=el('id112').value.trim(),client_secret=el('secret112').value.trim();
  const reuse=mode==='tdx'&&!client_id&&!client_secret&&savedTDX===ip&&supports113;
  if(mode==='tdx'&&!reuse&&(!client_id||!client_secret)){note('請輸入 TDX Client ID 與 Client Secret');return}
  if(active){note('請先結束導航再更改設定');return}
  if(!confirm(reuse?'沿用 C4 已儲存的金鑰並更新頻率？':'儲存新設定並取代 C4 原有的路況金鑰？'))return;
  el('secret112').value='';el('id112').value='';
  try{
   const s=await rpc('traffic_settings',mode==='tdx'?{mode,client_id,client_secret,reuse,interval:Number(el('cadence113').value)}:{mode});
   if(!s.roadState)throw Error('請更新 C4');
   el('setting112').open=false;await refresh()
  }catch(e){note(e.message)}
 };
 async function refresh(){
  clearTimeout(poll);
  ui('install').hidden=true;
  if(window.Bridge111&&Bridge111.status()!=='verified'){
   note(Bridge111.status()==='preview'?'地圖唯讀 · Valhalla 與設定需首次授權':'地圖可用 · 正在連線或等待授權');
   el('trafficStatus112').textContent='連線授權後自動讀取 C4 路況設定';return
  }
  if(demo||!validIP(ip)){note('本機搜尋可用 · 使用離線選路請先連線 C4');return}
  const host=ip;
  try{
   const s=await rpc('status',{},3600);
   if(host!==ip)return;
   el('trafficStatus112').textContent=roadStatus(s.roadState);
   if(s.roadState){
    supports113=!!s.roadState.interval;
    savedTDX=s.roadState.mode==='tdx'?host:'';
    el('stored113').textContent=!supports113?'請更新 C4 以支援省額模式':savedTDX?'C4 已儲存金鑰 · 留空即沿用':'首次設定請輸入金鑰';
    el('cadence113').disabled=!supports113;
    if(!el('setting112').open){
     mode112.value=s.roadState.mode;mode112.onchange();
     el('cadence113').value=String(savedTDX?s.roadState.interval||60:120)
    }
   }
   if(s.roadState?.state==='loading'&&!el('panel104').hidden)poll=setTimeout(refresh,3500);
   if(['downloading','verifying'].includes(s.stage)){
    note(s.stage==='verifying'?'C4 正在驗證圖資':'C4 下載中 · '+Math.floor(s.received/1e6)+' / '+(Math.ceil(s.total/1e6)||'…')+' MB');
    if(!el('panel104').hidden)poll=setTimeout(refresh,2000);
   }else if(s.ready&&['failed','space','unavailable'].includes(s.stage)){
    const message=(s.stage==='space'?'空間不足':'下載或驗證失敗')+'，繼續使用原圖資 '+(s.built||'');
    note(message);el('updateNote116').textContent=message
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
    kind:p.match_confidence==='spelling'?'近似路名，請核對街道與門牌':p.feature_type==='street'?'道路中段，請核對門牌':p.accuracy==='approximate'?'近似位置，請核對':({poi:'地點',address:'門牌',crossing:'路口'})[p.feature_type]||'地點'
   }))
  }catch(_){return null}
 }
 function select(p){
  serial++;selected=p;option=null;ui('preview').hidden=true;ui('choices').replaceChildren();
  ui('plan').disabled=false;ui('begin').disabled=false
 }
 function drawList(rows,n){
  const cv=ui('overview'),c=cv.getContext('2d'),pts=rows.flatMap(o=>o.coordinates);
  const course=bearing116(currentPoint());
  const metres=local({lon:pts[0][0],lat:pts[0][1],heading:course??0});
  const projected=pts.map(metres);
  const xs=projected.map(p=>p[0]),ys=projected.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys);
  const dx=Math.max(...xs)-x,dy=Math.max(...ys)-y,k=Math.min(653/Math.max(dx,1e-6),204/Math.max(dy,1e-6));
  const pos=p=>{const [u,v]=metres(p);return [360+(u-x-dx/2)*k,130-(v-y-dy/2)*k]};
  c.clearRect(0,0,720,260);c.lineJoin=c.lineCap='round';
  function paint(i,color,w){
   c.beginPath();for(const p of rows[i].coordinates)c.lineTo(...pos(p));
   c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  rows.forEach((o,i)=>paint(i,'#536d87',6));paint(n,'#46caff',8);
  option=rows[n];const line=option.coordinates;
  const t=fresh112(option.traffic), m=[0];
  for(let i=1;i<line.length;i++)m.push(m.at(-1)+lengths(line[i-1],line[i]));
  paint112(c,line,pos,m,t);
  el('trafficHint112').textContent=(course==null?'等待車頭方向':'車頭朝上')+(t?' · 綠順暢／黃慢／紅堵／深紅嚴重 · 藍無資料':' · 此路線為離線估算');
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
   const live=compare112(choices);
   choices.forEach((o,i)=>{
    const b=document.createElement('button');
    b.textContent=[live&&i===0?'預估較快':'',o.style==='fast'?'一般':styles[o.style],Math.max(1,Math.ceil(o.seconds112/60))+' 分',time112(o.seconds112)+' 到',o.tag112,distance(o.distance),o.toll?'含收費路段':'',o.roads?.[0]?.name].filter(Boolean).join(' · ');
    b.onclick=()=>drawList(choices,i);ui('choices').appendChild(b)
   });
   drawList(choices,0);ui('preview').hidden=false;srNotice(live?'已按預估時間排序 · 路況只涵蓋部分道路':'沒有符合的即時路況，採離線估算');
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
 function tick(f,q,now,external,display=f){
  current=null;
  if(!active)return null;
  if(external){end('amap');return null}
  const a=active,p=f||q;
  const wait=(status,mode='waiting')=>{
   a.check116=a.drawn116=null;
   a.session?.update(mode);
   return current={status,line:null,nav:null}
  };
  if(!freshPoint(p)||now-p.ts>=1500)return wait('離線導航 · 等待精確定位');
  const h=matchOffline116(a,p,now);
  if(!h){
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
  const base=prev.after+prev.seconds*Math.min(1,d/Math.max(1,a.m[s.at]-a.m[prev.at]));
  const t=a.session?.traffic?.get(now);
  if(a.road112!==t||Math.abs((a.offset112??-100)-h.at)>5){
   a.road112=t;a.offset112=h.at;a.cost112=delay112(t,h.at);parkCache107=null
  }
  const extra=a.cost112.delay+(t?a.session.traffic.near(now,h.at):0);
  const seconds=base+extra;
  const info=t&&a.cost112.covered>0?source112(t)+' '+Math.min(100,Math.round(100*a.cost112.covered/Math.max(1,remaining)))+'% · +'+Math.ceil(extra/60)+'分':'離線估算';
  const nav={remaining,seconds,road:prev.road,distance:d,icon,action:s.action,next:s.road||a.dest.name,then:0};
  let line=null;
  // A stopped rendering may use the held map bearing. The route session
  // above still receives only the measured point, never the display pose.
  if((f||display?.still116)&&h.d<=12&&h.dot>=.2){
   const mark=offlineMark116(a,h,p,now)||recentMark116(a,p,now);
   const turn=[prev,s].find(v=>v.type==='turn'&&['left','right'].includes(v.modifier)&&Math.abs(a.m[v.at]-h.at)<=36);
   const old=a.drawn116;
   // The perpendicular foot can switch legs during one GPS sample.
   // Only the instrumented turn renderer may consume this pending mark.
   const crossing=!mark&&old&&turn&&old.i===turn.at-1&&h.i===turn.at&&
      h.d<4.5&&a.m[turn.at]-old.at<12&&h.at-a.m[turn.at]<18&&
      p.ts>=old.ts&&now-old.ts<650&&now>=p.ts;
   if(mark||crossing){
    const shown=mark||h,path=[shown.point,...a.path.slice(shown.i+1,shown.i+220)].map(local(display));
    line={path,distance:h.d,index:shown.i,held:!!shown.held,cornerOnly:!!crossing,paired116:a.session?.review?.()?.status==='paired'};
    if(turn&&!shown.held&&turn.at>0&&turn.at+1<a.path.length){
      line.corner116={points:a.path.slice(turn.at-1,turn.at+2).map(local(display)),
         sign:turn.modifier==='left'?-1:1,left:a.m[turn.at]-h.at}
    }
   }
  }
  return current={nav,line,status:(line?.held?'核對路線中 · ':'')+time112(seconds)+' 到 · '+distance(remaining)+' · '+Math.ceil(seconds/60)+' 分 · '+info}
 }
 function caption(){
  const status=el('readout116');
  if(status){
    const stats=current?.nav&&srPrefs.review116?active?.session?.review?.():null;
    const source=srPrefs.review116&&perception116.selected(clock());
    const ramp=srPrefs.review116&&!active&&perception116.ramp(clock());
    status.hidden=!stats?.shadow&&!source&&!ramp;
    el('sync').classList.toggle('reviewing116',!status.hidden);
    status.textContent=status.hidden?'':reviewLabel116(ramp?{shadow:{rampPreview:ramp}}:stats,source)
  }
  if(current){
   el('source').textContent=current.status+' · '+(active?.session?.label()||'僅本機');
   if(!current.nav){el('next').textContent=current.status;el('maneuver').textContent='離線導航'}
  }else if(finish>clock()){el('source').textContent='已抵達目的地'}
 }
 function parked(c,coords){
  if(!active||!current?.nav)return;
  c.save();c.beginPath();c.lineWidth=6;c.lineJoin='round';c.strokeStyle='#1581ef';
  for(let i=active.index;i<Math.min(active.path.length,active.index+650);i++)c.lineTo(...coords(active.path[i]));
  c.stroke();c.restore();
  paint112(c,active.path,coords,active.m,active.session?.traffic?.get(clock()),active.index,active.index+650)
 }
 window.addEventListener('pagehide',()=>end('closed'));
 return {rpc,refresh,search,select,end,tick,caption,parked,get active(){return active},get key(){return current?.nav?active?.key:0}}
})();

let watching111=false;
function watch111(){
 if(watching111||!window.Bridge111)return;
 watching111=true;
 journal111('sr_open');
 window.addEventListener('error',()=>journal111('js_error'));
 window.addEventListener('unhandledrejection',()=>journal111('js_error'));
 let last='',status='',attempt=-1e5;
 const check=()=>{
  if(demo||paused)return;
  const addr=Bridge111.address(),state=Bridge111.status();
  if(validIP(addr)&&(addr!==ip||last!==addr)){
   if(ip!==addr){
    if(ip){if(state!=='verified')sr108.end();disconnect()}
    ip=addr;el('ip').value=addr;Local.save(ip);connect()
   }
   journal111('connect');last=addr;
   if(!el('panel104').hidden)sr108.refresh()
  }
  if(!addr)last='';
  else if(validIP(addr)&&!socket&&clock()-attempt>5500){attempt=clock();connect()}
  if(state==='verified'&&validIP(addr))syncDisplay113(addr);
  if(state!==status){
   status=state;
   el('pair108').textContent=state==='verified'?'重新連線':'授權導航';
   if(state==='verified'&&!el('panel104').hidden)sr108.refresh();
   const msg={preview:'地圖唯讀已連線 · 使用 Valhalla 請先授權',multiple:'找到多台 C4，請選擇裝置',offline:'找不到 C4，請確認 Wi-Fi，或在連線診斷輸入位址',pairing:'請核對數字，在 C4 按 Allow',bad_key:'未通過認證，可按「授權導航」重新配對',
    discover:'正在搜尋 C4…',busy:'C4 忙碌，請稍後重試',denied:'配對已拒絕',failed:'連線失敗，請重新搜尋',expired:'配對逾時，請重新搜尋'};
   if(msg[state])el('osm108').textContent=msg[state]
  }
 };
 check();setInterval(check,1000)
}
