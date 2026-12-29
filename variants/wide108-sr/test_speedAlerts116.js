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
