// Per-connection challenges and direction-bound counters. Never retry in plaintext.
function journal111(event,c={}){
 if(typeof window==='undefined'||!window.Bridge111)return;
 const m=x=>Number.isFinite(x)?Math.round(x):-1;
 Bridge111.log(event,m(c.gap_m),m(c.lateral_m),m(c.accuracy_m))
}
function pairedSocket110(host){
 const socket=new WebSocket('ws://'+host+':7000/ws/sr110','carrot-sr110');
 const client=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 let prefix='',tx=0,rx=0,ended=false,out=Promise.resolve(),incoming=Promise.resolve();
 const fail=()=>{socket.close();proxy.onerror?.()};
 const proxy={
  get readyState(){return ended?3:socket.readyState},
  get bufferedAmount(){return socket.bufferedAmount},
  send(payload){
   if(!prefix||ended)throw Error('C4');
   const aad=prefix+'c/'+(++tx);
   out=out.then(async()=>{
    const frame=await Places.frame110(aad,payload);
    if(!frame)throw Error('key');
    socket.send(frame)
   }).catch(fail)
  },
  close(){ended=true;out.then(()=>socket.close())}
 };
 socket.onclose=()=>proxy.onclose?.();
 socket.onerror=fail;
 socket.onmessage=e=>{
  incoming=incoming.then(async()=>{
   if(ended)return;
   if(!prefix){
    if(typeof e.data!=='string'||!/^[0-9a-f]{32}$/.test(e.data))throw Error('challenge');
    prefix='sr110/'+e.data+'/'+client+'/';
    socket.send(client);proxy.onopen?.();return
   }
   if(typeof e.data!=='string'||e.data.length>9500000||++rx>tx)throw Error('response');
   const data=await Places.frame110(prefix+'s/'+rx,e.data);
   if(!data)throw Error('authentication');
   if(!ended)proxy.onmessage?.({data})
  }).catch(fail)
 };
 return proxy
}

function checkLabel110(check){
 if(!check)return 'C4 已同步';
 const reason={checking:'正在核對',waiting_carrot:'等候車端資料',waiting_gps:'等候 C4 GPS',gps_quality:'定位精度不足',
  off_route:'偏離路線',lateral_mismatch:'橫向偏差',progress_mismatch:'進度有落差',position_jump:'定位跳動',
  heading_mismatch:'方向不符',turn_mismatch:'轉向不符',external_navigation:'其他導航使用中',unsupported_turn:'轉向未支援',
  command_only:'缺少路網影像',unavailable:'檢查暫停',changed:'重新核對'};
 if(check.status==='paired'&&Number.isFinite(check.gap_m)&&Number.isFinite(check.lateral_m))
  return 'C4 僅核對 · 沿線差 '+check.gap_m+' m · 側偏 '+check.lateral_m+' m';
 return 'C4 僅核對 · '+(reason[check.status]||'等待資料')
}

// A plan and its progress share one private WebSocket. Never publish vehicle control messages.
function srSession109(ws,generation){
 const traffic=typeof trafficSession112==='function'?trafficSession112():null;
 let detail='',lastEvent='',lastLog=-Infinity,check=null;
 let boundary=0,expires=-Infinity;
 const leases=new Map();
 let seq=0,acked=0,seen=-Infinity,sent=-Infinity,state='',reply='',closed=false;
 function close(reason){
  if(closed)return;
  traffic?.reset();closed=true;journal111(reason||'link_lost');
  if(ws.readyState===1&&reason){
   try{ws.send(JSON.stringify({op:'progress',id:++seq,sequence:seq,generation,state:reason}))}catch(_){}
  }
  ws.close()
 }
 ws.onerror=()=>close();
 ws.onclose=()=>{traffic?.reset();if(!closed)journal111('link_lost');closed=true};
 ws.onmessage=e=>{
  if(closed)return;
  try{
   const r=JSON.parse(e.data);
   if(!Number.isSafeInteger(r.id)||r.id<=acked||r.id>seq)return;
   const until=leases.get(r.id);
   for(const id of leases.keys())if(id<=r.id)leases.delete(id);
   if(r.error==='occupied'){acked=r.id;if(acked>=boundary)reply='busy';return}
   if(r.error||r.generation!==generation||r.id!==r.sequence||!Number.isInteger(r.sequence)||r.sequence>seq)return close();
   if(r.sequence<=acked)return;
   acked=r.sequence;
   if(acked<boundary)return;
   seen=clock();expires=until??-Infinity;reply=r.state;detail=checkLabel110(r.check);check=r.check?.status==='paired'?r.check:null;traffic?.receive(r,seen);
   const event=r.check?.status||r.state;
   if(event!==lastEvent||seen-lastLog>=5000){journal111(event,r.check);lastEvent=event;lastLog=seen}
  }catch(_){close()}
 };
 function update(mode,fix,match){
  const now=clock(),age=fix?now-fix.ts:Infinity;
  if(mode==='active'&&(!(age>=0&&age<1300)||!match))mode='waiting';
  if(closed||ws.readyState!==1||mode===state&&now-sent<400)return;
  if(ws.bufferedAmount>4096||seq-acked>8)return close();
  const msg={op:'progress',id:++seq,sequence:seq,generation,state:mode};
  if(mode==='active')Object.assign(msg,{segment:match.i,fraction:match.t,ageMs:Math.ceil(age)});
  if(mode!==state){traffic?.reset();reply='';check=null;boundary=seq}
  leases.set(seq,mode==='active'?now+2000-Math.ceil(age):-Infinity);
  state=mode;sent=now;
  try{ws.send(JSON.stringify(msg))}catch(_){close()}
 }
 function label(){
  if(closed)return '僅本機';
  if(reply==='busy')return 'C4 使用中';
  if(state!=='active')return '同步暫停';
  return reply==='active'&&clock()-seen<1400&&clock()<expires?detail:'等待 C4'
 }
 function review(){
   return !closed&&state==='active'&&reply==='active'&&clock()-seen<1200&&clock()<expires?check:null
 }
 return {update,close,label,generation,traffic,review}
}
