const fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm');
const c={demo:false,document:{hidden:false},showCars:true,paused:false,position107:false,srPrefs:{},using106:true};
let gear='drive';c.fresh=n=>n==='carState'?{gearShifter:gear}:null;
vm.runInNewContext(fs.readFileSync('roadObjects124.js','utf8')+';this.T=roadObjects124;',c);
const t=c.T,b=(x,z,cls,id,p=.8,hits=3)=>{
 const d=z+1.5,fx=1141.5*416/1344,fy=1141.5*416/760;
 const large=cls===7||cls===5;
 const u=209.37+fx*x/d,v=206+fy*1.24/d,w=fx*(large?2.35:.7)/d,h=fy*(large?3.2:1.6)/d;
 return [u-w/2,v-h,u+w/2,v,p,cls,id,hits]
};
const feed=(at,boxes,src=0)=>t.push({src,width124:1344,height124:760,boxes},at);
const sample=[b(-2,11,3,1),b(3,19,7,2),b(4,12,0,3)];
feed(0,sample,1);assert.equal(t.read(1).length,0);
feed(2,sample);let rows=t.read(2);
assert.equal(rows.length,3);assert.equal(rows[0][0],'motorcycle');assert.equal(rows[1][0],'truck');assert.equal(rows[2][0],'person');
assert(Math.abs(rows[0][2]+2)<1e-5&&Math.abs(rows[2][1]-12)<1e-5);
assert.equal(t.read(3,[['car',19,3],['person',12,4]]).length,1);
feed(252,[b(-1.6,12,3,1)]);feed(250,sample);
const bike=at=>t.read(at).find(r=>r[0]==='motorcycle');
assert(bike(252)[2]>-2&&bike(352)[2]>bike(252)[2]);
assert.equal(bike(462)[2],bike(500)[2]);
feed(502,[b(-1.2,13,3,9)]);assert.equal(t.read(503).filter(r=>r[0]==='motorcycle').length,1);
assert.equal(t.read(1452).length,0);
feed(1600,[b(1,10,0,7,.3),b(2,12,3,10,.85,1),[0,5,10,190,.8,2,5,3],[1,2,3,NaN,.6,0,2,2]]);assert.equal(t.read(1600).length,0);
feed(1900,[[185,170,211,260,.75,0,1,4],[182,228,217,302,.84,3,2,5]]);
assert.equal(t.read(1900).length,1);assert.equal(t.read(1900)[0][0],'motorcycle');
const lines={laneLines:[null,{x:[0,20],y:[-2,0]},{x:[0,20],y:[2,4]}],laneLineProbs:[0,1,1]};
assert.equal(t.lane(lines,10,2.8),0);assert.equal(t.lane(lines,10,3.2),1);assert.equal(t.lane(lines,10,-2),-1);assert.equal(t.lane(lines,21,2),null);
for(const g of ['reverse','neutral','park']){
 gear=g; t.clear();feed(2200,sample);assert(!c.scene124({},2200).objects);gear='drive';assert(!c.scene124({},2201).objects);
}
for(const flag of ['paused','demo','position107']){
 t.clear();feed(2500,sample);c[flag]=true;assert(!c.scene124({},2500).objects);c[flag]=false;
}
t.clear();feed(3000,sample);let data={objects:[['truck',19,3]]};assert.equal(c.scene124(data,3000).objects.length,3);assert.equal(data.objects.length,1);
// A generic C4 car can inherit the class only. Never replace the original
// packet, its coordinates, row metadata, or identities used by bike trails.
const lanes={laneLines:[null,{x:[0,55],y:[-1.8,-1.8]},{x:[0,55],y:[1.8,1.8]}],laneLineProbs:[0,1,1]};
const car=Object.freeze(['car',20.2,.15,91]),motor=Object.freeze(['motorcycle',12,-3]);
const packet=Object.freeze({objects:Object.freeze([car,motor]),bikes:new Map([[motor,{velocity:1}]])});
const truck=b(.05,20,7,21,.91,3),bus=b(.05,20,5,22,.9,4);
function display(boxes,p=packet,model=lanes){
 c.fresh=n=>n==='carState'?{gearShifter:gear}:n==='modelV2'?model:null;
 t.clear();feed(4000,boxes);return c.scene124(p,4010)
}
for(const [box,kind] of [[truck,'truck'],[bus,'bus']]){
 const rendered=display([box]);
 assert.equal(rendered.objects.length,2);
 assert.equal(rendered.objects[0][0],kind);assert.deepEqual(rendered.objects[0].slice(1),car.slice(1));
 assert.equal(car[0],'car');assert.equal(rendered.objects[1],motor);assert.equal(rendered.bikes.get(motor).velocity,1);
 assert.equal(t.read(4010,packet.objects,lanes).length,0);
 assert.equal(c.scene124(packet,4950),packet)
}
assert.equal(display([truck],packet,null),packet);
assert.equal(display([truck],packet,{...lanes,laneLineProbs:[0,.2,1]}),packet);
for(const box of [b(.05,20,7,1,.7),b(.05,20,7,1,.9,2),b(.05,24,7,1,.9),b(1.1,20,7,1,.9)]){
 assert.equal(display([box]),packet)
}
const edge={objects:[['car',20,1.65]]};
assert.equal(display([b(1.95,20,7,1,.9)],edge),edge);
for(const kind of ['van','truck','bus']){
 const specific={objects:[[kind,20,0]]};
 assert.equal(display([kind==='bus'?truck:bus],specific),specific)
}
// Multiple plausible C4 matches and multiple image contacts both veto an
// upgrade, regardless of iteration order. Existing duplicate filtering stays.
for(const other of [['car',21,-.2],['van',21,.2]]){
 for(const objects of [[car,other],[other,car]]){
   const group={objects};assert.equal(display([truck],group),group)
 }
}
for(const other of [bus,b(.25,20,2,23,.85),b(.25,20,7,23,.6)]){
 for(const boxes of [[truck,other],[other,truck]])assert.equal(display(boxes),packet)
}
display([truck]);feed(4150,[]);assert.equal(c.scene124(packet,4160),packet);
display([truck]);feed(4150,[b(.05,20,2,21,.62,4)]);assert.equal(c.scene124(packet,4160),packet);
console.log('PASS truck/bus display refinement, immutable C4 rows, lane, confidence, expiry, conflicts and unique association');
assert(!/classIcons124|models123\.icon\(|classOpt124/.test(fs.readFileSync('bridge124.js','utf8')+fs.readFileSync('patch.py','utf8')+fs.readFileSync('nav.html','utf8')));
console.log('PASS road projection, timestamps, three classes, rider, reidentification, C4 duplicates, lane interpolation, D gate, expiry, no corner icons')
