const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
let tick=0,wire=null,addr='192.168.1.8',state='verified',poll=null,cleared=0;
const c={locations107:{removeC4(){cleared++}},gpsStamp113:{time:1},clock:()=>tick,document:{hidden:false,addEventListener(){}},ip:addr,paused:false,demo:false,
  validIP:s=>s===addr,socket:{readyState:1},setInterval:f=>poll=f,
  Bridge111:{status:()=>state,address:()=>addr},Places:{paired110:()=>true},atMap:1,
  pairedSocket110:()=>wire={readyState:1,send(s){this.req=JSON.parse(s)},close(){this.closed=true}},
  route:(v,f)=>({path:[[v.x-f.x,0],[v.x-f.x,40]],distance:Math.abs(v.x-f.x)})};
c.window=c;
vm.runInNewContext(fs.readFileSync('navigation116.js','utf8')+';globalThis.gps=receiver116',c);
poll();wire.onopen();
const valid={latitude:25,longitude:121,hasFix:true,receiver:'gpsLocation',ageMs:120,speed:12,bearingDeg:8,
 bearingAccuracyDeg:4,horizontalAccuracy:6,unixTimestampMillis:12345};
function sample(fix){
 assert.equal(wire.req.op,'gps116');
 wire.onmessage({data:JSON.stringify({id:wire.req.id,fix})})
}
tick=20;sample(valid);
assert.equal(c.gps.fix(tick,null).ts,-120);
tick=400;poll();sample(valid);
assert.equal(c.gps.fix(tick,null).ts,-120);
tick=2400;assert.equal(c.gps.fix(tick,null),null);
poll();sample({...valid,ageMs:3000});assert.equal(c.gps.fix(tick,null),null);
tick=2900;poll();sample({...valid,unixTimestampMillis:22222});assert.equal(c.gps.fix(tick,null).ts,2780);
state='preview';poll();assert(wire.closed);assert.equal(cleared,1);assert.equal(c.gpsStamp113,null);assert.equal(c.gps.fix(tick,null),null);
const mem=c.routeMemory116(),msg={sessionId:'s',generation:1,connected:true,
 navigationStatus:{guidanceActive:true,routePresent:true},route:{present:true,polyline:[1,2]},x:3};
const test=(packet,at,gen=1)=>mem.read(packet,{x:at*.001,ts:at,accuracy:5},{road:'A',gen},at,0);
assert(test(msg,0));assert.equal(test(null,1700).path[0][0],1.3);
assert(test(null,2900).held);assert.equal(test(null,3000),null);
assert(test(msg,0));assert.equal(test(null,1700,2),null);
assert(test(msg,0));assert.equal(test({...msg,connected:false},100),null);
assert.equal(test(null,300),null);
console.log('PASS paired receiver timestamp, expiry, unpair, route reprojection, time and generation bounds');
