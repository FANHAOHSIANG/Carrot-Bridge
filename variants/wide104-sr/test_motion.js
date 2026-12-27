const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const js=fs.readFileSync(process.argv[2]||'/tmp/new.html','utf8');
const start=js.indexOf('function local(fix)'),end=js.indexOf('function validIP(');
assert(start>=0&&end>start);
const {srMotion:m,match}=vm.runInNewContext('const rad=Math.PI/180,hypot=Math.hypot;'+js.slice(start,end)+'\n'+fs.readFileSync('motion.js','utf8')+'\n;({srMotion,match})');
const fix={ts:0,heading:0,lat:25,lon:121,accuracy:6,speed:12};
const row=(id,x,layer='0')=>[id,['中山路'],1,layer,0,0,[[121+x/101000,24.998],[121+x/101000,25.003]],id,id+1];
const solo=match([row(1,-5)],fix,null);
assert(Math.abs(solo.align.x+5)<.1);
assert(!match([row(1,-5),row(2,6)],fix,null).align);
assert(!match([row(1,-5),row(2,5,'1')],fix,null).align);
assert(!match([row(1,-5)],fix,{road:'其他路'}).align);
assert(!match([row(1,-5)],{...fix,accuracy:24},null).align);
m.bind(fix,'GPS',solo,null,0);
let prev=0,max=0;
for(let i=0;i<25;i++){
 let d=m.step(i*40);
 assert(Math.abs(d.x+5)<.1);
 if(i>0)assert(d.z>prev);
 max=Math.max(max,d.z-prev);prev=d.z
}
assert(max<.52&&prev>8);
const next={...fix,ts:1000,lat:25+12/110900};
m.bind(next,'GPS',solo,null,1000);
assert(Math.abs(m.step(1000).z+12-prev)<.6);
for(let i=1;i<=90;i++)m.step(1000+i*40);
assert(m.step(4650).z<=12.601);
console.log('1 Hz at 12 m/s max 40ms increment',max,'m; crossing, uncertainty, parallel, overpass OK');
m.reset();
m.bind({...fix,heading:359},'GPS',{},null,0);
m.step(0);
m.bind({...fix,heading:1,ts:100},'GPS',{},null,100);
assert(m.step(100).c>.999);
m.bind({...fix,speed:0,heading:1,ts:160},'GPS',{},null,160);
let stopped=m.step(160);
assert.deepEqual(m.step(1000),stopped);
m.bind(null,'GPS',{},null,3200);assert.equal(m.step(3200),null);
console.log('north wrap, stop & expiry OK')
