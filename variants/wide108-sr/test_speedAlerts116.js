const vm=require('vm'),fs=require('fs'),assert=require('assert/strict');
const ctx={};
vm.runInNewContext(fs.readFileSync('speedAlerts116.js','utf8').split('const speedAlerts116=')[0],ctx);
const events=[],track=ctx.speedTrack116();
function navi(m,opts={}){
 return {connected:true,sessionId:'trip',speed:{sdiPresent:true,sdiType:100,sdiSpeedLimitKph:110,sdiDistanceM:m},...opts}
}
function run(t,n,s='',ts=t){
 return track.update(t,n,ts,s.split(','),(d,v)=>{events.push([d,v]);return true})
}
assert.equal(run(0,navi(920)),null);
assert.equal(run(500,navi(920)),null);
assert.equal(run(1000,navi(890)).label,'C4 測速');
assert.equal(run(2100,navi(860),'fixed,857,110,99,ready').label,'神盾 固定式');
assert.equal(run(2200,navi(860),'fixed,857,110,2600,ready').label,'C4 測速');
assert.equal(run(2400,navi(860),'mobile,858,110,120,ready').label,'神盾 移動式');
assert.equal(run(2800,navi(880)),null);
assert.equal(run(3800,navi(870,{sessionId:'new'})),null);
assert.equal(run(4600,navi(810,{navigationStatus:{offRoute:true}})),null);
assert.equal(run(5000,navi(802), '',3000),null);
assert.equal(run(5100,navi(801), '',5200),null);
assert.equal(run(5500,navi(530)),null);
assert.equal(run(6700,navi(500)).m,500);
assert.equal(run(7100,navi(500),'fixed,490,110,190,ready').m,490);
assert.equal(run(9400,navi(500)),null);
assert.deepEqual(events,[[890,110],[500,110]]);
track.reset();
for(const bad of ['fixed,350,37,90','mobile,100,50,-1','waiting,300,80,0','mobile,100,50,2601','fixed,0,120,50'])
 assert.equal(run(11000,null,bad),null);
assert.equal(run(16000,null,'mobile,250,50,90').m,250);
assert.equal(run(21500,null,'mobile,171,50,50').m,171);
assert.deepEqual(events,[[890,110],[500,110],[250,50]]);
console.log('PASS alert source priority, freshness, new sessions, rejection and shared speech thresholds');

const r={entryM:170,limit:50,cap:74.7};
assert.equal(ctx.rampLabel116(r,'road',true),'入口 170 m　試算 74.7 km/h');
assert.equal(ctx.rampLabel116(r,'road',false),'入口 170 m　PRE 未選用');
assert.equal(ctx.rampLabel116({...r,wideGap:true},'road',true),'入口 170 m　試算速差過大');
assert.equal(ctx.rampLabel116({...r,entryM:-1},'road',true),'');
assert.equal(ctx.rampLabel116({...r,cap:NaN},'atc',true),'');

const lower={...r,provider:'amap',decision:'lower',preKph:70.6};
assert.match(ctx.rampLabel116(lower,'road',true),/高德＋圖資 PRE 試算 70.6/);
assert.match(ctx.rampLabel116({...lower,decision:'session_latched'},'road',true),/已鎖定/);
assert.doesNotMatch(ctx.rampLabel116({...lower,decision:'session_latched'},'road',true),/70.6/);
assert.match(ctx.rampLabel116({...lower,provider:'native'},'road',true),/高德 PRE 試算/);
assert.match(ctx.rampLabel116({...lower,provider:'offline',decision:'inactive'},'road',true),/離線 PRE 試算 未介入/);

for(const [decision,title] of [['checking_exit','新出口核對中'],['exit_latched','本出口已鎖定']]){
 const v={...lower,wideGap:true,decision};
 assert(ctx.rampLabel116(v,'road',true).includes(title));
 assert(!ctx.rampLabel116(v,'road',true).includes('70.6'));
 assert(!ctx.rampLabel116(v,'road',false).includes(title));
}

// C4 owns this bar, including the percentage. Reject malformed, preview-only and losing inputs.
const live121={source:'sr',distanceM:352,capKph:102,targetKph:60,progressPct:25};
const badge121=(p,selected='pre')=>ctx.preFrame121({preHud:p,selected});
assert.equal(Array.from(badge121(live121)).join('|'),'PRE   SR|352 m|25%|102|60');
assert.equal(badge121({...live121,source:'amap'})[0],'PRE   AMap');
assert.equal(badge121(live121,'cam'),null);
assert.equal(ctx.preFrame121({selected:'pre',rampPreview:live121}),null);
for(const bad of [{source:'offline'},{distanceM:0},{distanceM:801},{progressPct:101},{capKph:NaN},{targetKph:0}])
 assert.equal(badge121({...live121,...bad}),null);
const nodes121={};
ctx.el=id=>nodes121[id]??={style:{},classList:{toggle(k,b){this[k]=b}}};
const strip121=ctx.preStrip121();
strip121.show(badge121(live121),true);
assert.equal(nodes121.preBar121.style.width,'25%');
assert(nodes121.preHud121.classList.belowCam&&!nodes121.preHud121.hidden);
strip121.show(null,false);
assert(nodes121.preHud121.hidden);
console.log('PASS SR PRE source, cap, goal, distance, progress, loss and camera coexistence');

// Exercise the actual receiver/read/tick path with the camera option off.
const drive121={el:ctx.el,demo:false,paused:false,position107:null,window:{addEventListener(){}},document:{addEventListener(){},hidden:false},
 srPrefs:{vision116:false,camAlert116:false},clock:()=>1000,frames:{carState:{ts:1000}},
 fresh:k=>k==='carState'?{gearShifter:'drive',canValid:true}:null};
vm.runInNewContext(fs.readFileSync('perception116.js','utf8')+'\n'+fs.readFileSync('speedAlerts116.js','utf8')+
 '\nthis.accept=perception116.accept;this.tick=t=>speedAlerts116.tick(t,perception116.read(t));',drive121);
drive121.accept({meters:{selected:'pre',preHud:live121}},1000);
drive121.tick(1100);
assert(!nodes121.preHud121.hidden);
assert.equal(nodes121.preGoal121.textContent,'60');
drive121.tick(1350);
assert(nodes121.preHud121.hidden);
drive121.accept({meters:{selected:'pre',preHud:{...live121,source:'amap'}}},1400);
drive121.tick(1600);
assert.equal(nodes121.preSource121.textContent,'PRE   AMap');
drive121.paused=true;
drive121.tick(1601);
assert(nodes121.preHud121.hidden);
console.log('PASS paired PRE in instruments-only mode, 350 ms expiry and pause');
