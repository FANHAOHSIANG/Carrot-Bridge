const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
let tick=0,wire=null,addr='192.168.1.8',state='verified',poll=null,cleared=0;
const c={locations107:{removeC4(){cleared++}},gpsStamp113:{time:1},clock:()=>tick,document:{hidden:false,addEventListener(){}},ip:addr,paused:false,demo:false,
  validIP:s=>s===addr,socket:{readyState:1},setInterval:f=>poll=f,
  Bridge111:{status:()=>state,address:()=>addr},Places:{paired110:()=>true},atMap:1,
  pairedSocket110:()=>wire={readyState:1,send(s){this.req=JSON.parse(s)},close(){this.closed=true}},
  local:f=>p=>[(p[0]-121)*metre-f.x,(p[1]-25)*110900],norm:x=>x,named:(row,name)=>row[1].includes(name)};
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
const metre=111320*Math.cos(25*Math.PI/180),geo=(x,z)=>[121+x/metre,25+z/110900];
const mem=c.routeMemory116(),msg={sessionId:'s',generation:1,connected:true,vehicle:{present:true,roadName:'A'},
 navigationStatus:{guidanceActive:true,routePresent:true},guidanceCurrent:{present:true,distanceM:70,roadName:'B'},
 route:{present:true,remainingDistanceM:200,totalDistanceM:400,polyline:[geo(3,-20),geo(3,110)]}};
const nav={road:'A',next:'B',remaining:200,total:400,gen:1};
const fix=(at,x=0)=>({x,ts:at,speed:8,heading:0,accuracy:5});
const test=(packet,at,gen=1)=>mem.read(packet,fix(at,at*.001),{...nav,gen},at,0);
assert(test(msg,0));assert(Math.abs(test(null,1700).path[0][0]-1.3)<1e-6);
assert(test(null,2900).held);assert.equal(test(null,3000),null);
assert(test(msg,0));assert.equal(test(null,1700,2),null);
assert(test(msg,0));assert.equal(test({...msg,connected:false},100),null);
assert.equal(test(null,300),null);
const line=(x,extra={})=>({...msg,...extra,route:{...msg.route,polyline:[geo(x,-20),geo(x,130)]}});
const run=(packet,t,stamp=t)=>mem.read(packet,fix(t),nav,t,stamp);
assert(run(msg,0));
assert(run({...msg,generation:124,route:{present:false}},300).held);
assert(!run(line(3,{generation:125}),450).held);
assert(run(line(7),700).held);
assert(run(line(7),950,700).held);
assert(!run(line(7),1050).held);
assert(!run(line(7),1170).held);
assert.equal(run(line(13),1200),null);
assert.equal(run(null,1350),null);
for(const status of [{guidanceActive:false},{offRoute:true},{routePresent:false}]){
 assert(run(msg,2000));assert.equal(run({...msg,navigationStatus:{...msg.navigationStatus,...status}},2050),null);
 assert.equal(run(null,2100),null)
}
assert(run(msg,3000));assert.equal(run({...msg,sessionId:'other',route:{}},3100),null);
assert.equal(run({...msg,route:{...msg.route,remainingDistanceM:0}},3120),null);
assert.equal(run({...msg,vehicle:{present:true,roadName:'C'}},3200),null);
assert.equal(run(msg,6300,3200),null);
const reverse={...msg,route:{...msg.route,polyline:[geo(0,200),geo(0,-20)]}};
assert.equal(run(reverse,7100),null);
assert.equal(run({...msg,route:{...msg.route,polyline:[geo(0,-25),geo(0,80),geo(1,-30),geo(1,120)]}},7300),null);
assert.equal(run({...msg,route:{...msg.route,polyline:[null,geo(0,80)]}},7420),null);
const gcj=pt=>{
 const p=c.wgs116(pt);return [2*pt[0]-p[0],2*pt[1]-p[1]]
};
const gc={...msg,vehicle:{present:false},route:{...msg.route,polyline:[gcj(geo(1,-25)),gcj(geo(1,230))]}};
const raw=JSON.stringify(gc);
mem.clear();
assert.equal(run(gc,8000),null);
assert.equal(run(gc,8230,8000),null);
assert.equal(mem.read(gc,fix(8000),nav,8270,8270),null);
const confirmed=run(gc,8380);
assert(confirmed.gcj&&confirmed.distance<2&&JSON.stringify(gc)===raw);
assert(run(null,8490).held);
assert.equal(mem.read(gc,fix(8490),{...nav,gen:3},8560,8560),null);
mem.clear();assert(!run(msg,9000).gcj);
assert(c.c4Cue116(gc)?.fromC4);assert.equal(c.c4Cue116({...gc,connected:false}),null);
vm.runInNewContext('autoSeen116=true',c);
assert.equal(c.c4Cue116(gc),null);
// Replace a simplified turn only when the junction, outgoing road and
// downstream vertices agree. Never force a match at a parallel fork.
const corner={turn116:20,distance:1,road:'A',reason:'路段終點',path:[[0,0],[0,20],[40,60],[120,140],[200,220]]};
const simplified={path:[[0,0],[0,20],[120,140],[200,220]],distance:3};
const join=(m,line=simplified,distance=20)=>c.roadPrefix116(line,m,fix(0),{next:'B',distance},null,0);
const joined=join(corner);
assert(joined.matched116);
assert.equal(joined.follow.road,'B');
assert.deepEqual(Array.from(joined.path[2]),[40,60]);
assert.equal(join({...corner,reason:'分岔待確認'}),null);
assert.equal(join({...corner,reason:'高架／平面不明'}),null);
assert.equal(join(corner,simplified,55),null);
assert.equal(join(corner,{path:[[0,0],[0,20],[-120,140],[-200,220]]}),null);
assert.equal(join(corner,{path:[[0,0],[0,20],[36,56]]}),null);
const mark=vm.runInNewContext(fs.readFileSync('offline.js','utf8').split('const sr108=')[0]+';offlineMark116');
const a={};
const pos=(at,ts,speed)=>mark(a,{i:1,point:geo(1,at),at},{ts,speed},ts);
assert.equal(pos(30,0,4).at,30);assert.equal(pos(27,250,0).at,30);
assert.equal(pos(100,500,4),null);assert.equal(pos(100,500,4),null);
assert.equal(pos(33,690,4).at,33);
assert.equal(pos(70,800,4),null);assert.equal(pos(71,1050,4).at,71);
console.log('PASS receiver expiry, session reset, projection, gaps, parallel jumps, crossings, GCJ-02, offline position');
{
 const project=vm.runInNewContext(fs.readFileSync('offline.js','utf8').split('const sr108=')[0]+';matchOffline116');
 const coord=(x,y)=>[121+x/(111320*Math.cos(25*Math.PI/180)),25+y/110900];
 const route={path:[coord(0,0),coord(30,0),coord(30,5),coord(0,5)],m:[0,30,35,65],progress:0};
 const gps=(x,y,ts,speed=10,heading=90,accuracy=3)=>({lon:coord(x,y)[0],lat:coord(x,y)[1],ts,speed,heading,accuracy});
 const match=(...args)=>project(route,gps(...args),args[2]);
 assert(!match(8,0,0,10,270,50));
 assert(!project(route,gps(8,0,0),1500));
 const first=match(8,0,1000);
 assert.equal(first.i,0);route.progress=first.at;
 assert(!match(19,0,900));
 assert(!match(19,5,2100,10,270));
 const along=match(19,3.8,2100);assert.equal(along.i,0);route.progress=along.at;
 const stopped=match(21,0,2600,0);route.progress=stopped.at;
 assert.equal(match(22,0,3100,0).at,stopped.at);
 assert(!match(22,60,3450,0));
}
{
 const recent=vm.runInNewContext(fs.readFileSync('offline.js','utf8').split('const sr108=')[0]+';recentMark116');
 const a={drawn116:{i:1,at:11,ts:1000,point:[121,25]}},p={ts:1300,speed:6,lat:25,lon:121.000025,accuracy:3};
 assert(recent(a,p,1500).held);
 assert(!a.drawn116.held);
 for(const change of [{accuracy:30},{last:true},{ts:950},{lon:121.00021}])assert.equal(recent(a,{...p,...change},1500),null);
 assert.equal(recent(a,p,1700),null);
}
{
 const hold=c.routeMemory116();
 const at=(packet,t,extra={})=>hold.read(packet,{...fix(t),speed:0},{...nav,...extra},t,t);
 assert(at(msg,100));
 const shifted=line(7);
 assert(at(shifted,280).held);
 assert(at(shifted,2800).held);
 assert.equal(at(shifted,3100),null,'stationary redraw cannot refresh a held route');
 assert.equal(at(shifted,3400),null);
 assert(hold.read(msg,fix(3800),nav,3800,3800));
 assert.equal(at(shifted,4100,{next:'C'}),null);
 assert(at(msg,4600));
 assert.equal(at({...msg,navigationStatus:{...msg.navigationStatus,offRoute:true}},4800),null);
}
// Check the paired wire contract and an old frame arriving during a mode switch.
{
 state='verified';tick=5000;
 c.srPrefs={};c.fresh=key=>key==='carState'?{gearShifter:'drive'}:{started:true};c.position107=null;
 vm.runInNewContext(fs.readFileSync('perception116.js','utf8')+';globalThis.scene=perception116',c);
 poll();wire.onopen();
 const packet={status:'ok',meters:{set:60},lenses:['road'],ttl:500,objects:[['truck',12,1]]};
 const response=()=>wire.onmessage({data:JSON.stringify({id:wire.req.id,fix:null,display:packet})});
 assert.equal(wire.req.visionMode,'auto');
 c.srPrefs.visionMode='c4';response();
 assert(!c.scene.read(tick).objects);
 for(const mode of ['c4','mac','android','off','dual','auto']){
   c.srPrefs.visionMode=mode;tick+=250;poll();
   const scene=mode!=='android'&&mode!=='off';
   assert.deepEqual(wire.req,{id:wire.req.id,op:'gps116',visionMode:mode,instruments:true,scene,space:scene});
   response();
   const fresh=c.scene.read(tick);
   assert.equal(fresh.meters.set,60);
   assert.equal(!!fresh.objects,scene)
 }
 console.log('PASS gps116 mode negotiation, late packet rejection and legacy display')
}
