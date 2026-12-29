// Run after patch.py, so the assertions cover the shipped detector and corridor.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('/tmp/new.html','utf8');
const c={};
for(const name of ['read106','stable106','prediction','corridor106']){
 const start=html.indexOf('function '+name+'(');
 assert(start>=0);
 vm.runInNewContext(html.slice(start,html.indexOf('\n}',start)+2),c);
}
const frame=(...boxes)=>c.read106({lines:[],curves:[],boxes,src:0});
const car=[130,171,220,240,.90,2],rider=[160,175,185,224,.85,0],bike=[156,204,194,243,.82,3];
const current=frame(car,rider,bike,car,[141,171,220,240,.85,7],[100,164,160,220,NaN,3]);
assert.equal(current.boxes.length,3);
assert.equal(c.stable106(current,current).boxes.length,3);
const person=x=>[x,181,x+22,226,.8,0];
assert.equal(c.stable106(frame(person(100)),frame(person(92),person(108))).boxes.length,1);
assert.equal(c.stable106(frame(person(100)),frame(person(120))).boxes.length,0);
const path={position:{x:[0,1,2,3,4.2],y:[0,0,.02,.1,.21]}},carState={gearShifter:'drive',vEgo:1};
const pred=c.prediction(path,carState);
assert.equal(pred.length,5);
const road=c.corridor106(null,{},[],null,pred);
assert(road.near&&!road.painted&&road.end>=4&&road.end<4.2);
for(const gear of ['park','reverse'])assert.equal(c.prediction(path,{...carState,gearShifter:gear}).length,0);
assert.equal(c.prediction({...path,frameAge:12},carState).length,0);
assert.equal(c.prediction(path,{...carState,vEgo:13}).length,0);
const dom={};
Object.assign(c,{srPrefs:{},document:{hidden:false},demo:false,paused:false,position107:null,
 fresh:key=>key==='carState'?carState:{started:true},el:id=>dom[id]??={dataset:{},replaceChildren(){this.textContent=''}}});
vm.runInNewContext(fs.readFileSync('perception116.js','utf8')+';this.api=perception116',c);
let time=0;
const read=(extra={},dt=0)=>{
 time+=500;
 c.api.accept({status:'ok',ttl:500,lenses:['road'],nightMs:330,night116:'leftUp',...extra},time);
 return c.api.read(time+dt)
};
const hint=read();
assert.equal(hint.night,'左轉＋直行綠箭頭');
assert.equal(hint.lamps.length,0);
c.api.status(hint);
assert(dom.signals116.textContent.includes('車道未判定'));
for(const p of [{lenses:['wide']},{mixedMs:100},{night116:'unknown'},{ttl:0},{lampTrack:'conflict',trackMs:220},
 {lampMs:300,lamps:[[10,0,2,true,'red',.7]]}])assert(!read(p).night);
const gone=read({},331);
assert(!gone.night);c.api.status(gone);assert(dom.signals116.hidden);
carState.gearShifter='reverse';assert(!read().night);
console.log('PASS optical hint separation and expiry, short measured ribbon, object associations');
// A tiny negative filtered speed at rest is harmless in D. Three independent
// frames, matching geometry and a current vehicle state are still required.
const display=fs.readFileSync('display.js','utf8');
vm.runInNewContext(display.slice(display.indexOf('let wait116='),display.indexOf('function scene106(')),c);
const line=y=>({x:[0,2,4,6,8,10,12,14],y:Array(8).fill(y)});
const m={frameAge:0,laneLines:[null,line(-1.5),line(1.6)],laneLineProbs:[0,.42,.29]};
const stopped={gearShifter:'drive',vEgo:-.00001,canValid:true,leftBlinker:true};
const guide=(i,p={},q={},age=25)=>c.stopGuide116({...m,frameId:i,...p},{...stopped,...q},age,200*i);
assert.equal(guide(1).length+guide(1).length+guide(2).length,0);
assert.equal(guide(3).at(-1)[1],12);
assert.equal(guide(4,{laneLineProbs:[0,.27,.21]}).length,7);
assert.equal(guide(5,{laneLineProbs:[0,.85,.19]}).length,0);
for(const [p,q,age] of [[{}, {gearShifter:'park'}],[{},{vEgo:4}],[{},{vEgo:-.5}],[{},{canTimeout:true}],
 [{laneLines:[null,line(-2.6),line(2.8)]},{}],[{}, {},450],[{frameAge:10},{}]]){
 guide(6);guide(7);assert(guide(8).length);assert(!guide(9,p,q,age).length)
}
const vision=fs.readFileSync('perception116.js','utf8');
vm.runInNewContext(vision.slice(vision.indexOf(' function associate('),vision.indexOf(' function actors(')),c);
const main={dRel:3.3,yRel:0,radar:true,vRel:0},rows=[['car',5.82,.03],['car',5.7,2],['motorcycle',5.5,.1],['person',5,.1]];
const matches=c.associate(rows,[main]);
assert.equal(matches.size,1);assert.equal(matches.get(rows[0]),main);
assert.equal(c.associate(rows,[{...main,radar:false}]).size,0);
