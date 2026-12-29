const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const c={window:{}};
vm.runInNewContext(fs.readFileSync('scene114.js','utf8'),c);
const tracker=c.sideTracker114(),q={dRel:12,yRel:3.4,dPath:3.4,radarTrackId:17,vLead:8,vRel:-2,radar:true};
const select=(ms,row=q,cls=null)=>tracker.select([row],null,new Map([[row,cls]]),ms,10).length;
for(let i=0;i<25;i++)assert.equal(select(0),0);
assert.equal(select(250),0);
assert.equal(select(500),1);
assert.equal(select(501,q,'機車'),0);
assert.equal(select(520,{...q,radarTrackId:19}),0);
assert.equal(select(1110),0);
const parked={...q,vLead:0,vRel:-10};
for(let i=0;i<20;i++)assert.equal(select(1300+i*100,parked),0);
for(let i=0;i<4;i++)assert.equal(select(3300+i*100,parked,'汽車'),+(i===3));
const road={end:56,nodes:Array.from({length:30},(_,i)=>({d:i*2,x:0,z:i*2}))};
const cam={x:0,z:0,c:1,s:0};
const turn=c.underlay114([[0,0],[0,25],[50,25]],cam,road);
assert(turn.limit<29&&turn.limit>20);
assert(turn.pts[0].z<0&&turn.pts.at(-1).x===50&&turn.pts.at(-1).z===25);
assert(turn.pts.every(p=>p.z===25||p.x===0));
assert.equal(c.underlay114([[1,0],[1,80]],cam,road).limit,56);
assert.equal(c.underlay114([[10,0],[10,90]],cam,road),null);
console.log('Side evidence, stationary clutter, identity changes, near ribbon and 90 degree route OK');
for(const offset of [-8.7,-6.2,-3.6,0,3.4,4.5,8.7]){
 for(const z of [0,5.5,19,39,60]){
  const cam={x:0,z,c:1,s:0};
  const line=c.underlay114([[offset,0],[offset,18],[offset,50],[offset,240]],cam,road);
  assert.equal(line.limit,56);
  assert(line.pts.every(p=>Math.abs(p.x)<.0001),'A fixed lateral error must not create a bend');
  const fork=c.underlay114([[offset,0],[offset,z+28],[offset+28,z+56]],cam,road);
  assert(fork.limit>22&&fork.limit<34);
  assert(Math.abs(fork.pts.at(-1).x-28)<.001);
 }
}
assert.equal(c.underlay114([[0,-2],[0,-10]],cam,road),null);
console.log('PASS fixed bias, multi-vertex motion, true fork and behind-camera rejection');
{
 const r={paired116:true,path:[[-4.9,.05],[-4.8,30]],distance:4.9};
 const m={align:{angle:2,x:-4.95}},fix={accuracy:2.4,speed:25},pred=[[0,0],[0,30]];
 assert(c.sharedOffset116(r,m,fix,pred));
 const deny=(q=r,road=m,p=fix,mdl=pred)=>assert(!c.sharedOffset116(q,road,p,mdl));
 deny({...r,held:true});deny({...r,paired116:false});deny({...r,distance:6});
 deny(r,{...m,reason:'高架／平面不明'});
 deny(r,{align:{angle:2,x:-1.5}});
 deny(r,m,{...fix,accuracy:8});
 deny(r,m,fix,[[0,0],[0,9],[4,18]]);
 deny(r,m,fix,[]);
 deny({...r,path:[[-4.9,0],[-4.8,7],[-8,19]]});
}
{
 const turn={distance:3,corner116:{points:[[0,0],[0,12],[40,12]],sign:1,left:12}};
 const fix={accuracy:3,speed:7,ts:950};
 const arc={near:true,end:18,nodes:[[0,0],[0,3],[0,6],[1,9],[3,11],[6,12],[9,12]].map(([x,z],i)=>({x,z,d:i*3,src:'lane'}))};
 const draw=(r={},f={},m={},a=arc)=>c.turnOverlay116({...turn,...r},m,{...fix,...f},1000,cam,a);
 const line=draw();
 assert(line.turn&&line.pts.at(-1).x>30&&Math.abs(line.pts.at(-1).z-12)<.35);
 assert.equal(draw({held:true}),null);
 assert.equal(draw({}, {accuracy:8}),null);
 assert.equal(draw({}, {ts:-800}),null);
 assert.equal(draw({}, {}, {reason:'高架／平面不明'}),null);
 assert.equal(draw({corner116:{...turn.corner116,sign:-1}}),null);
 assert.equal(draw({}, {}, {}, {...arc,nodes:arc.nodes.map(p=>({...p,src:'map'}))}),null);
}
{
 const point=a=>c.underlay114([[6,0],[6+50*Math.tan(a),50]],cam,road).pts.at(-1);
 for(let i=200;i<500;i++)assert(Math.abs(point(i/1000).x-point((i+1)/1000).x)<.15);
}
