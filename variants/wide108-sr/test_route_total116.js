// Exercise only the WebView display reader. No Android, sockets or navigation output.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('path');
const file=process.argv[2]||path.join(__dirname,'navigation116.js');
const code=fs.readFileSync(file,'utf8');
const metre=111320*Math.cos(25*Math.PI/180);
const geo=(x,z)=>[121+x/metre,25+z/110900];
const ctx={local:fix=>p=>[(p[0]-121)*metre,(p[1]-25)*110900],named:(row,name)=>row[1].includes(name)};
vm.runInNewContext(code.slice(code.indexOf('let autoSeen116=')),ctx);
const points=()=>[geo(0,-20),geo(0,20),geo(0,80),geo(0,240),geo(0,500)];
function freeze(x){if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x)}return x}
function packet(t,opt={}){
 const c={connected:true,sessionId:'s',generation:t,guidanceCurrent:{present:true,roadName:'B',distanceM:150},
   navigationStatus:{guidanceActive:true,routePresent:true},vehicle:{present:true,roadName:'A'},
   route:{present:true,remainingDistanceM:500-t/100,totalDistanceM:opt.total??900,polyline:opt.pts??points()}};
 opt.edit?.(c);
 return c
}
function harness(){
 const mem=ctx.routeMemory116();
 return (t,opt={})=>{
   const c=packet(t,opt);
   const nav=opt.nav||ctx.c4Cue116(c);
   const fix={ts:opt.ts??t,speed:10,heading:0,accuracy:3};
   const input=[c,fix,nav];
   const before=JSON.stringify(input);
   freeze(input);
   const line=mem.read(opt.gap?null:c,fix,nav,t,opt.received??t);
   assert.equal(JSON.stringify(input),before,'display must not modify received data');
   return line
 }
}
function ready(){
 const sample=harness();
 assert.equal(sample(0),null);
 assert(sample(250));
 return sample
}
{
 const sample=harness();
 assert.equal(sample(0),null);
 assert.equal(sample(120,{total:901}),null,'one fix cannot confirm a path');
 assert.equal(sample(240,{total:902,received:0}),null,'repeated packet cannot confirm a path');
 assert.equal(sample(260,{total:899,ts:0}),null,'repeated GPS cannot confirm a path');
 for(let i=1;i<=24;i++){
   const line=sample(i*300,{total:900+[0,1,-2,5,-5,2][i%6]});
   assert(line&&!line.held,'distance jitter with matching session and vertices at '+i);
   assert.deepEqual(Array.from(line.path.at(-1)).map(Math.round),[0,500])
 }
}
{
 const sample=ready();
 for(let i=1;i<=5;i++)assert(sample(250+i*250,{total:900+i}));
 assert.equal(sample(1750,{total:906}),null,'cumulative drift must reset');
 assert(sample(2000,{total:906}));
}
for(const [reason,edit] of [
 ['session',c=>c.sessionId='other'],
 ['destination vertex',c=>c.route.polyline[4]=geo(1,500)],
 ['distant fork',c=>c.route.polyline[3]=geo(35,240)],
 ['new lane',c=>c.route.polyline=c.route.polyline.map(([x,z])=>[x+3/metre,z])],
 ['different road',c=>c.vehicle.roadName='other'],
 ['different manoeuvre',c=>c.guidanceCurrent.roadName='other'],
 ['remaining distance',c=>c.route.remainingDistanceM-=180],
 ['fragment missing',c=>c.route.polyline=[]],
 ['invalid point',c=>c.route.polyline[1]=null],
 ['cancelled',c=>c.navigationStatus.guidanceActive=false],
 ['off route',c=>c.navigationStatus.offRoute=true],
 ['no route',c=>c.navigationStatus.routePresent=false],
 ['disconnected',c=>c.connected=false]
]){
 const sample=ready();
 assert.equal(sample(500,{total:901,edit}),null,reason);
 assert.equal(sample(550,{total:901,gap:true}),null,reason+' must not restore a discarded line')
}
{
 const sample=ready();
 assert.equal(sample(500,{total:901,pts:[geo(0,-20),geo(0,100)]}),null);
 assert.equal(sample(750,{total:900}),null,'returning to the first total requires matching vertices');
 assert(sample(1000,{total:901}));
}
{
 const sample=ready();
 assert(sample(500,{total:901}));
 const gap=sample(1000,{total:901,gap:true});
 assert(gap&&gap.held);
 assert.equal(sample(3500,{total:901,gap:true}),null,'hard lifetime remains three seconds');
 assert.equal(sample(3600,{total:902}),null,'reacquire after expiry');
 assert(sample(3900,{total:902}));
 const nav={road:'A',next:'B',remaining:450,total:901,gen:'s'};
 assert.equal(sample(3950,{nav,gap:true}),null,'C4 confirmation cannot authorize Android Auto');
}
{
 const sample=harness();
 const nav={road:'A',next:'B',remaining:500,total:900,gen:'s'};
 assert(sample(0,{nav}));
 assert.equal(sample(200,{nav:{...nav,total:901},gap:true}),null,'Auto total remains strict');
 assert(sample(400,{nav}));
 assert.equal(sample(600,{nav:{...nav,gen:'new'},gap:true}),null,'Auto generation remains strict')
}
console.log('PASS C4 total jitter, initial confirmation, anchored drift bound, geometry, terminal, session, cancellation, expiry, Auto isolation, frozen inputs');
