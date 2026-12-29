const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
let now=5000;
const ctx={clock:()=>now};
vm.runInNewContext(fs.readFileSync('sync.js','utf8'),ctx);
let sent=[];
const ws={readyState:1,bufferedAmount:0,send:s=>sent.push(JSON.parse(s)),close(){this.readyState=3}};
const s=ctx.srSession109(ws,7);
const send=(age=10)=>s.update('active',{ts:now-age},{i:5,t:0.6});
send();send();
assert.equal(sent.length,1);
assert.equal(sent[0].ageMs,10);
assert.equal(s.label(),'等待 C4');
ws.onmessage({data:JSON.stringify(sent[0])});
assert.equal(s.label(),'C4 已同步');
now+=1450;
assert.equal(s.label(),'等待 C4');
send(1400);
assert.equal(sent[1].state,'waiting');
assert(!('fraction' in sent[1]));
assert.equal(s.label(),'同步暫停');
send();
s.update('off_route');
assert.equal(sent[3].state,'off_route');
s.close('amap');s.close('end');send();
assert.equal(sent.length,5);
assert.equal(sent[4].state,'amap');
assert.equal(s.label(),'僅本機');
console.log('PASS SR109 status, stale fix, progress rate, withdrawal and takeover')

function make(){
 const pending=[];
 const socket={readyState:1,bufferedAmount:0,send:s=>pending.push(JSON.parse(s)),close(){this.readyState=3}};
 const link=ctx.srSession109(socket,41);
 return {link,send:(age=0)=>link.update('active',{ts:now-age},{i:1,t:.35}),
   reply:(i,extra={})=>socket.onmessage({data:JSON.stringify({...pending[i],...extra})})};
}
const slow=make();
slow.send(1200);now+=900;slow.reply(0);
assert.equal(slow.link.label(),'等待 C4');
const change=make();
change.send();change.link.update('off_route');change.send();
change.reply(0);assert.equal(change.link.label(),'等待 C4');
change.reply(2);assert.equal(change.link.label(),'C4 已同步');
change.reply(1);assert.equal(change.link.label(),'C4 已同步');
const other=make();
for(let i=0;i<13;i++){
 now+=500;other.send();other.reply(i,{error:'occupied'});
 assert.equal(other.link.label(),'C4 使用中')
}
now+=500;other.send();other.reply(13);assert.equal(other.link.label(),'C4 已同步');
console.log('PASS SR109 delayed acknowledgement, expired fix, out-of-order replies, second client and recovery')

// Mobile bridge contract. A native plan uses the trip ID, never a new JS socket.
{
 const src=fs.readFileSync('offline.js','utf8');
 const calls=[],releases=[];
 const bridge={prepare121(host,r){assert.equal(host,'192.168.1.8');assert.equal(JSON.parse(r).op,'route');return 'ticket'},
  take121(){return JSON.stringify({generation:8,sync:1})},discard121(k){releases.push(k)},
  pulse121(...args){calls.push(args)},receipt121(){return '{"state":"active","generation":8,"sequence":1}'}};
 const js={clock:()=>now,ip:'192.168.1.8',paused:false,document:{hidden:false},demo:false,Nav120:bridge,
  checkLabel110:()=> 'C4 已同步',trafficSession112:()=>({receive(){},reset(){}})};
 vm.runInNewContext(src.slice(src.indexOf(' function nativeSession121('),src.indexOf(' function rpc(')),js);
 js.nativePlan121(js.ip,{sync:1},1000).then(({session:link})=>{
  assert.equal(link.key121,'ticket');
  link.bind('trip');
  link.update('active',{ts:now-50},{i:3,t:.125});
  assert.deepEqual(calls,[['trip','active',3,.125,50]]);
  js.document.hidden=true;now+=1500;link.update('waiting');
  assert.equal(calls.length,1);assert.equal(link.label(),'同步暫停');
  js.document.hidden=false;link.update('active',{ts:now-1250},{i:4,t:.5});
  assert.equal(calls[1][1],'waiting');
  link.close();assert.equal(releases.length,0);
  js.nativeSession121('aborted').close();assert.deepEqual(releases,['aborted']);
  console.log('PASS native route start, handoff, expiry and pending cancellation')
 }).catch(e=>{console.error(e);process.exitCode=1})
}
