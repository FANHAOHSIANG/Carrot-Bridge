const assert=require('assert/strict'),fs=require('fs'),vm=require('vm');
const calls=[],nodes={},el=id=>nodes[id]??=( {id,hidden:false,after(){}} );
let car={gearShifter:'drive',vEgo:0};
const ctx={el,srPrefs:{},ip:'127.0.0.1',fresh:n=>n==='carState'?car:null,view:{},frames:{},demo:false,
 document:{hidden:false,createElement:()=>({style:{}}),body:{appendChild(){}}},
 Places:{save:s=>calls.push(JSON.parse(s).review116),update116:v=>calls.push(['app',v]),install116:()=>calls.push('install')},
 sr108:{active:null,refresh:async()=>{},rpc:async(op,args)=>{
   calls.push([op,args]);return {built:'2026-12-25',offer:'only-this-offer',changed:['roads'],bytes:100}
 }}};
ctx.window=ctx;
vm.runInNewContext(fs.readFileSync('updates116.js','utf8'),ctx);
(async()=>{
 const map=el('mapUpdate116'),app=el('app116'),panel=el('updates116');
 panel.open=true;
 await map.onclick();app.onclick();
 assert.equal(calls.length,0);
 car.gearShifter='park';
 await map.onclick();assert.equal(calls[0][0],'mapCheck116');
 await map.onclick();assert.equal(calls[1][0],'mapUpdate116');
 assert(calls[1][1].confirm&&calls[1][1].offer==='only-this-offer');
 el('review116').checked=true;el('review116').onchange();assert.equal(calls.at(-1),true);
 app.onclick();assert.equal(calls.at(-1)[1],0);
 ctx.updateStatus116('',117);app.onclick();assert.equal(calls.at(-1)[1],117);
 car.gearShifter='drive';ctx.installReady116();assert(!calls.includes('install'));
 car.gearShifter='park';ctx.installReady116();assert.equal(calls.at(-1),'install');
 ctx.sr108.active={};assert(!ctx.stationary116());
 ctx.sr108.active=null;ctx.frames.carState={};car=null;assert(!ctx.stationary116());
 assert(ctx.reviewLabel116({shadow:{pre:40,curve:null}}).includes('彎道 —'));
 console.log('PASS park-only update, confirmed map, app target, loss of car signal, review settings')
})().catch(e=>{console.error(e);process.exitCode=1});
