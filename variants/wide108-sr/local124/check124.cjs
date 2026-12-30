const fs=require('fs'),assert=require('assert'),vm=require('vm');
const c={};vm.runInNewContext(fs.readFileSync('tunnel124.js','utf8'),c);
const road={roads:[[1,[[121,24],[121,24+300/111200]]]],exits:[[121.000055,24.001]]};
const portal=c.createTunnel124(road),car={gearShifter:'drive',vEgo:20};
const sample=(t,x,heading=0,acc=3)=>({lat:24+x/111200,lon:121,heading,accuracy:acc,ts:t});
assert(!portal.step(100,sample(100,-43,180),car,32));
assert(!portal.step(300,sample(300,-43,0,35),car,32));
let r=portal.step(500,sample(500,-43),car,32);
assert(r&&r.pos<0&&r.signs.length===1);
for(let i=1;i<=35;i++)r=portal.step(500+200*i,null,car,32);
assert(r.estimate&&r.hide&&r.pos>0);
for(let i=36;i<=51;i++)r=portal.step(500+200*i,null,car,32);
assert(!r);
assert(!portal.step(11000,sample(11000,20),{gearShifter:'park',vEgo:0},25));
assert(!portal.step(11200,null,car,1));
const tw=c.createTunnel124(JSON.parse(fs.readFileSync("local124/tw124.json")));
assert(tw.count>0);console.log('PASS',tw.count,'roads, direction, poor fix, signs, GPS timeout, Park, darkness alone');

const confirmed=c.createTunnel124(road);
for(let i=0;i<6;i++)confirmed.step(200*i,sample(200*i,10+i*4),car,36);
for(let i=6;i<=60;i++)r=confirmed.step(i*200,null,car,36);
assert(r&&r.estimate&&r.hide&&r.pos>220);
for(let i=61;i<=85;i++)r=confirmed.step(i*200,null,car,36);
assert(!r);
console.log('PASS confirmed tunnel, hidden distance, odometry exit');

for(const heading of [0,55]){
 const approach=c.createTunnel124(road);
 for(let i=0;i<=8;i++)approach.step(i*200,sample(i*200,-70+i*4),car,36);
 for(let i=9;i<=20;i++){
  const t=i*200,offset={...sample(t,-70+i*4,heading),lon:121.00011};
  r=approach.step(t,offset,car,36);
 }
 assert(!!r===(heading===0));
}
console.log('PASS short portal gap and heading rejection');
