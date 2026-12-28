const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const ctx={journal111(){}};
vm.runInNewContext(fs.readFileSync('traffic.js','utf8'),ctx);
const now=Date.now()/1000;
const road={metres:1000,until:now+90,bands:[[100,900,2,200,25]],extra:200,coverage:80,sources:['Highway']};
assert.equal(ctx.fresh112(road),road);
assert(!ctx.fresh112({...road,until:now-1}));
assert(!ctx.fresh112({...road,bands:[[100,900,6,300]]}));
assert.equal(ctx.delay112(road,500).delay,100);
assert.equal(ctx.delay112(road,901).delay,0);
const choices=[{style:'fast',baseline:300,duration:500,traffic:road},{style:'short',duration:410}];
assert(ctx.compare112(choices));
assert.equal(choices[0].style,'short');
const session=ctx.trafficSession112();
session.receive({state:'active',traffic:road},0);
for(let t=500;t<=23000;t+=500) session.receive({state:'active',check:{status:'paired',speed_kph:12}},t);
assert.equal(session.get(23010),road);
assert(session.near(23010,300)>0);
assert.equal(session.near(23010,950),0);
assert(!session.get(25010));
const strokes=[];
const c={save(){},restore(){},beginPath(){},moveTo(x){this.a=x},lineTo(x){this.b=x},stroke(){strokes.push([this.a,this.b,this.strokeStyle])}};
ctx.paint112(c,[[0,0],[1000,0]],p=>p,[0,1000],road);
assert.deepEqual(strokes,[[100,900,'#fa5345']]);
console.log('PASS traffic ranking, fallback, speed trend, partial delay, map band and expiration')