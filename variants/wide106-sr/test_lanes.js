const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const make=vm.runInNewContext(fs.readFileSync('lanes.js','utf8')+'\nmakeLaneDisplay');
const line=y=>({x:[0,3,6,12,20,30],y:[y,y,y,y,y+.15,y+.35]});
let id=0,now=0;
function model(c=0,left=1,right=1){
 return {frameId:++id,frameAge:0,laneLines:[-5.25,-1.75,1.75,5.25].map(x=>line(x+c)),
 laneLineProbs:[left?.9:.04,.95,.95,right?.9:.04],
 roadEdges:[line(c-1.75-left*3.5),line(c+1.75+right*3.5)],roadEdgeStds:[.13,.16]}
}
let f=make();
function step(m,ctx={},dt=50){now+=dt;return f.render(m,now,now,{speed:13,gen:2,...ctx})}
function repeat(n,ctx={},c=0,l=1,r=1){let a;while(n--)a=step(model(c,l,r),ctx);return a}
const info=()=>f.info(now);
let jitter=[],raw=[];
for(let i=0;i<45;i++){
 const input=model((i%2?1:-1)*.18);
 const saved=JSON.stringify(input);
 const d=step(input);
 assert.equal(JSON.stringify(input),saved);
 if(i>8){raw.push(input.laneLines[1].y[2]);jitter.push(d.laneLines[1].y[2])}
}
const span=v=>Math.max(...v)-Math.min(...v);
console.log('Synthetic lateral range before and after (m)',span(raw),span(jitter));
assert(span(jitter)<span(raw)*.65);
assert.equal(info().total,3);assert.equal(info().slot,1);
assert.equal(info().source,'視覺');
repeat(8,{nav:5});assert.equal(info().total,3);
repeat(21,{osm:3,c4:5,nav:4},0,2,1);
assert.equal(info().total,4);assert.equal(info().slot,2);
assert.equal(info().event,'路幅變化');
repeat(25,{osm:3,c4:5},0,2,2);assert.equal(info().source,'C4 導航');
repeat(30,{osm:3});assert.equal(info().source,'OSM');
repeat(31,{junction:true,nav:5});assert.equal(info().total,0);
f.clear();
let fixed=model();
for(let i=0;i<40;i++)step(fixed,{nav:4});
assert.equal(info().total,0,'no evidence from duplicate frameId');
f.clear();repeat(24);
const weak=model();weak.laneLineProbs[1]=.01;
let d=step(weak);assert.equal(d.laneLineProbs[1],1);
assert.equal(f.render(weak,now,now+145,{gen:2}).laneLineProbs[1],0);
assert.equal(f.render(weak,now,now+451,{gen:2}),null);
assert.equal(info().active,false);
for(const dir of [1,-1]){
 f.clear();repeat(30,{osm:3});
 for(const v of [.3,.7,1,1.38,1.61])step(model(-dir*v),{osm:3});
 step(model(dir*1.62,1+dir,1-dir),{osm:3});
 assert.equal(info().slot,1);
 repeat(2,{osm:3},dir*1.3,1+dir,1-dir);
 assert.equal(info().slot,1+dir);
 assert.equal(info().event,dir>0?'向右跨線':'向左跨線');
 repeat(8,{osm:3},0,1+dir,1-dir);
 assert.equal(info().slot,1+dir)
}
f.clear();repeat(27,{osm:3},0,1,1);
repeat(8,{osm:3},0,2,0);
assert.equal(info().slot,1);
repeat(34,{osm:3},0,2,0);assert.equal(info().slot,2);
assert.equal(info().event,'位置校正');
assert.equal(step(model(),{reverse:true}),null);
assert.equal(info().slot,null);
const target={status:true,dRel:15,vLead:15,yRel:-3.5};
function neighborCheck(vLead){
 f.clear();
 for(let i=0;i<24;i++){
   const m=model(0,0,0);m.roadEdgeStds[0]=1;
   step(m,{osm:2,neighbors:[{...target,vLead}]})
 }
 return info().slot
}
assert.equal(neighborCheck(0),1);assert.equal(neighborCheck(15),null);
f.clear();repeat(25,{nav:3});
step(model(),{gen:3});assert.equal(info().total,0);
let malformed=model();malformed.laneLines[1].y[1]=NaN;
f.clear();assert.equal(step(malformed).laneLines[1].x.length,0);
console.log('Lane and width stability, timeouts, source switching, duplication, crossing both ways, correction, shoulder/neighbor rejection, reverse & NaN OK');

f.clear();repeat(22,{nav:3});
for(const c of [-1.5,1.5,-1.4,-1.3,-1.2])step(model(c),{nav:3});
assert.equal(info().slot,1);
assert.equal(info().event,'');
console.log('One-frame apparent crossing rejected');
