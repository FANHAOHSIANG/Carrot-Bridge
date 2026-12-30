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
 ctx.updateStatus116('',126);app.onclick();assert.equal(calls.at(-1)[1],126);
 ctx.updateStatus116('請回到 SR 畫面',126);
 assert.equal(app.textContent,'更新至 SR126');assert.equal(app.disabled,false);
 app.onclick();assert.deepEqual(calls.at(-1),['app',126]);
 const noInstall=()=>{ctx.installReady116();assert(!calls.includes('install'))};
 ctx.document.hidden=true;noInstall();ctx.document.hidden=false;
 panel.open=false;noInstall();panel.open=true;
 el('panel104').hidden=true;noInstall();el('panel104').hidden=false;
 ctx.view.nav={};noInstall();ctx.view.nav=null;
 car.gearShifter='drive';noInstall();
 car.gearShifter='park';ctx.installReady116();assert.equal(calls.at(-1),'install');
 ctx.sr108.active={};assert(!ctx.stationary116());
 ctx.sr108.active=null;ctx.frames.carState={};car=null;assert(!ctx.stationary116());
 assert(ctx.reviewLabel116({shadow:{pre:40,curve:null}}).includes('彎道 —'));
 assert.equal(ctx.reviewLabel116(null,'pre'),'C4 選用 PRE');
 const label=s=>ctx.reviewLabel116({shadow:s},s.selected);
 assert(label({pre:40,preApproach:85.3,selected:'road'}).includes('C4 選用 road　唯讀 km/h　PRE 試算 85 → 40'));
 const rampPreview={entryM:130,limit:50,cap:70.6,provider:'offline',decision:'lower',preKph:70.6};
 assert.match(label({rampPreview,selected:'vturn'}),/C4 選用 vturn　離線 PRE 試算 70.6/);
 assert.match(label({rampPreview:{...rampPreview,wideGap:true,decision:'gap_over_20pct'}}),/速差保護/);
 assert.doesNotMatch(label({rampPreview:{...rampPreview,decision:'session_latched'}}),/70.6/);
 for(const [decision,title] of [['checking_exit','新出口核對中'],['exit_latched','本出口已鎖定']]){
   const line=label({rampPreview:{...rampPreview,decision,wideGap:true},selected:'road'});
   assert(line.includes(title)&&!line.includes('70.6')&&line.includes('C4 選用 road'));
 }
 assert(label({selected:'pre'}).includes('C4 選用 PRE'));
 assert(label({pre:40}).includes('C4 選用 —'));
 console.log('PASS park-only update, confirmed map, app target, loss of car signal, review settings')
})().catch(e=>{console.error(e);process.exitCode=1});
