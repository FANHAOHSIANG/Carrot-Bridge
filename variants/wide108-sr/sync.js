// A plan and its progress share one private WebSocket. Never publish vehicle control messages.
function srSession109(ws,generation){
 let boundary=0,expires=-Infinity;
 const leases=new Map();
 let seq=0,acked=0,seen=-Infinity,sent=-Infinity,state='',reply='',closed=false;
 function close(reason){
  if(closed)return;
  closed=true;
  if(ws.readyState===1&&reason){
   try{ws.send(JSON.stringify({op:'progress',id:++seq,sequence:seq,generation,state:reason}))}catch(_){}
  }
  ws.close()
 }
 ws.onerror=()=>close();
 ws.onclose=()=>{closed=true};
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
   seen=clock();expires=until??-Infinity;reply=r.state
  }catch(_){close()}
 };
 function update(mode,fix,match){
  const now=clock(),age=fix?now-fix.ts:Infinity;
  if(mode==='active'&&(!(age>=0&&age<1300)||!match))mode='waiting';
  if(closed||ws.readyState!==1||mode===state&&now-sent<400)return;
  if(ws.bufferedAmount>4096||seq-acked>8)return close();
  const msg={op:'progress',id:++seq,sequence:seq,generation,state:mode};
  if(mode==='active')Object.assign(msg,{segment:match.i,fraction:match.t,ageMs:Math.ceil(age)});
  if(mode!==state){reply='';boundary=seq}
  leases.set(seq,mode==='active'?now+2000-Math.ceil(age):-Infinity);
  state=mode;sent=now;
  try{ws.send(JSON.stringify(msg))}catch(_){close()}
 }
 function label(){
  if(closed)return '僅本機';
  if(reply==='busy')return 'C4 使用中';
  if(state!=='active')return '同步暫停';
  return reply==='active'&&clock()-seen<1400&&clock()<expires?'C4 已同步':'等待 C4'
 }
 return {update,close,label,generation}
}
