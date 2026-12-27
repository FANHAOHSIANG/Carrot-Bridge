const assert=require("node:assert/strict"),fs=require('fs'),vm=require('vm');
const {corridor106,read106,stable106,classify106}=vm.runInNewContext(['evidence','corridor'].map(p=>fs.readFileSync(p+'.js','utf8')).join('\n')+'\n;({corridor106,read106,stable106,classify106})');
const points=(side,cls)=>[cls,94,...Array.from({length:26},(_,i)=>52+(.55*side)*(50+2*i-48))];
const frame={src:0,lines:[points(-1,0),points(1,1),points(3,0)],curves:[],rgb:true,boxes:[[191,172,225,227,.91,7],[190,170,223,225,.8,7],[30,155,50,270,.72,0]]};
const f=read106(frame);
assert.equal(f.pair.count,2);
assert.equal(f.boxes.length,2);
assert.equal(stable106(null,f),null);
assert.equal(stable106({...f,src:2},f),null);
const obs=stable106(f,f);
assert.equal(obs.pair.types.join(','),'solid,dash');
const target={dRel:12.5,yRel:0};
assert.equal(classify106([target],obs).get(target),'貨車');
assert.equal(classify106([target,{...target}],obs).size,0);
let lstr=read106({...frame,lines:[],curves:[-1,1].map(s=>[.45,.92,0,0,0,.5-.55*s*48/104,.55*s,0])});
assert.equal(lstr.pair.count,1);
const x=[0,2,6,12,18,26,38,52,68,88];
function model(delta){
 return {laneLineProbs:[.01,.96,.95,.8],laneLines:[-5.25,-1.75,1.75,5.25].map(offset=>({x,y:x.map(z=>delta+offset+.001*z*z)}))}
}
const cam={x:0,z:0,c:1,s:0};
function curve(offset,delta=0){
 return corridor106(model(delta),{width:3.5},[[offset,0],[offset,64],[offset+15,95],[offset+60,139]],cam,[],obs)
}
let a=curve(-6),b=curve(6);
assert.equal(a.bounds.join(','),'0,1');
assert(a.painted&&a.end>50&&a.nodes.at(-1).x>32);
let max=0;
for(let i=0;i<a.nodes.length;i++){
 const p=a.nodes[i],q=b.nodes[i];
 max=Math.max(max,Math.hypot(p.x-q.x,p.z-q.z));
 assert(Math.abs(Math.hypot(p.nx,p.nz)-1)<1e-6);
 if(i>0)assert(p.d>a.nodes[i-1].d);
}
assert(max<.001);
assert(Math.abs(curve(0,.65).nodes[8].x-.65)<.001);
assert.equal(corridor106(null,{},[],null,[],null),null);
const only=corridor106(null,{},[[0,0],[0,55],[12,74]],cam,[],null);
assert(!only.painted&&!only.near&&only.nodes.at(-1).x>2);
console.log('GPS -6 m to +6 m, constant lane geometry: maximum common-road displacement',max,'m. Curve, offset, map-only, image classes, ambiguity and expiry guards OK');
