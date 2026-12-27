// SR 105. Screen space uses metres to the right (+y in modelV2).
// All temporal evidence advances on new camera frames only.
function makeLaneDisplay(){
 const blank=()=>({x:[],y:[]});
 const validN=n=>Number.isInteger(n)&&n>0&&n<=8?n:0;
 const ok=(q,i)=>Number.isFinite(q?.[i]);
 let mem;
 function clear(){mem={total:0,slot:null,width:0,last:-Infinity,bands:[],source:'',event:'',until:0,locks:{},lastCross:-Infinity}}
 clear();
 function sample(l,x){
   if(!l||!l.x.length)return NaN;
   for(let i=1;i<l.x.length;i++)if(l.x[i]>=x&&x>=l.x[i-1]){
     const d=l.x[i]-l.x[i-1];
     if(d>0)return l.y[i-1]+(x-l.x[i-1])*(l.y[i]-l.y[i-1])/d
   }
   return NaN
 }
 function clean(l){
   const o=blank();
   if(!l||!Array.isArray(l.x)||!Array.isArray(l.y)||l.x.length!==l.y.length||l.x.length>256)return o;
   for(let i=0;i<l.x.length;i++){
     let x=l.x[i],y=l.y[i];
     if(!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(y)>25||x<0||x>150)break;
     if(i&&x<=l.x[i-1])continue;
     if(o.x.length){
       const d=x-o.x[o.x.length-1];
       if(d<.015)continue;
       if(Math.abs(y-o.y[o.y.length-1])>d*1.2+.3)break
     }
     o.x.push(x);o.y.push(y)
   }
   return o.x.length>=2?o:blank()
 }
 function band(line,p,old,dt,t,edge){
   const raw=clean(line),y=sample(raw,6);
   const alive=old&&t-old.at<155;
   if(!Number.isFinite(y)||!Number.isFinite(p)||p<(alive?.32:.53)){
     return alive?{...old,weak:true}:null
   }
   const diff=alive?Math.abs(y-sample(old.line,6)):0;
   if(alive&&diff>(edge?1.65:1.08)&&!old.jump)return {...old,jump:true,weak:true};
   if(alive&&diff<(edge?1.65:1.08)){
     for(let i=0;i<raw.x.length;i++){
       const x=raw.x[i],last=sample(old.line,x),innovation=raw.y[i]-last;
       if(!Number.isFinite(innovation))continue;
       // Follow sustained cornering more quickly than stationary pixel noise.
       const tau=(edge?145:105)+Math.min(85,x*1.2);
       const gain=1-Math.exp(-dt*(1+Math.min(4,Math.abs(innovation)*3))/tau);
       raw.y[i]=last+gain*innovation
     }
   }
   return {line:raw,at:t,weak:false}
 }
 function confirm(key,value,ms,now){
   let l=mem.locks[key];
   if(value==null){delete mem.locks[key];return false}
   if(!l||l.v!==value||now-l.last>260)l=mem.locks[key]={v:value,since:now,n:0};
   l.last=now;l.n++;return l.n>=3&&now-l.since>=ms
 }
 function event(s,t){mem.event=s;mem.until=t+1150}
 function observe(m,t,ctx){
   const dt=Math.min(200,Math.max(10,t-mem.last));mem.last=t;mem.id=m.frameId;
   const lane=m.laneLines||[],prob=m.laneLineProbs||[],edges=m.roadEdges||[],std=m.roadEdgeStds||[];
   const y=Array.from({length:4},(_,i)=>prob[i]>=.52?sample(clean(lane[i]),6):NaN);
   const w=y[2]-y[1],usable=w>2.5&&w<4.8;
   if(usable)mem.width=mem.width?mem.width+(w-mem.width)*(1-Math.exp(-dt/980)):w;
   const width=mem.width||3.5,center=usable?(y[1]+y[2])/2:NaN;
   const drift=center-mem.center;
   // At a boundary the model reindexes all four lanes at once. Associate
   // physical lines first, so interpolation never sweeps across a whole lane.
   const shift=usable&&Math.abs(drift)>.61*width&&Math.abs(drift)<1.33*width&&
      Math.abs(mem.center)>.24*width&&Math.abs(center)>.18*width&&center*mem.center<0?Math.sign(drift):0;
   if(usable){
     if(shift&&!mem.pending&&t-mem.lastCross>950&&ctx.speed>1.5&&!ctx.junction){
       mem.pending={dir:shift,at:t}
     }
     const crossing=mem.pending;
     if(crossing){
       if(ctx.junction||!(ctx.speed>1.5)||t-crossing.at>290||center*crossing.dir<-.1)mem.pending=null;
       else if(t-crossing.at>=80){
         if(mem.slot!=null){
           const next=mem.slot+crossing.dir;
           mem.slot=next>=0&&next<mem.total?next:null;
           mem.slotAt=t
         }
         event(crossing.dir>0?'向右跨線':'向左跨線',t);mem.lastCross=t;mem.locks.slot=null;
         mem.pending=null
       }
     }
     mem.center=center;mem.centerAt=t
   }else if(t-mem.centerAt>180){mem.center=NaN;mem.pending=null}
   const slots=Array.from({length:4},(_,i)=>band(lane[i],prob[i],i+shift>=0&&i+shift<4?mem.bands[i+shift]:null,dt,t,false));
   for(let i=0;i<2;i++){
     const q=ok(std,i)&&std[i]>=0?1-std[i]:0;
     slots.push(band(edges[i],q,mem.bands[4+i],dt,t,true))
   }
   for(let i=1;i<4;i++)if(slots[i-1]&&slots[i]&&sample(slots[i-1].line,6)+.6>sample(slots[i].line,6)){
     slots[slots[i-1].weak||prob[i-1]<prob[i]?i-1:i]=null
   }
   mem.bands=slots;
   const e=[0,1].map(i=>ok(std,i)&&std[i]>=0&&std[i]<.43&&slots[i+4]&&!slots[i+4].weak?sample(slots[i+4].line,6):NaN);
   const side=[y[1]-e[0],e[1]-y[2]].map(gap=>{
     if(!usable||!Number.isFinite(gap)||gap<-.5)return null;
     const k=Math.round(gap/width);
     // Reject shoulders with an inconsistent remainder.
     return k>=0&&k<8&&Math.abs(gap-k*width)<width*.26?k:null
   });
   const outer=[y[1]-y[0],y[3]-y[2]].map(v=>v>.7*width&&v<1.32*width);
   const neighbor=[false,false];
   for(const v of ctx.neighbors||[]){
     if(!v?.status||!(v.dRel>3&&v.dRel<38)||!(v.vLead>2)||!Number.isFinite(v.yRel))continue;
     const mid=(sample(slots[1]?.line,v.dRel)+sample(slots[2]?.line,v.dRel))/2;
     const d=-v.yRel-mid;
     if(Math.abs(d)>.67*width&&Math.abs(d)<1.4*width)neighbor[d>0?1:0]=true
   }
   for(let j=0;j<2;j++){
     if(side[j]===0&&(outer[j]||neighbor[j]))side[j]=null;
     if(side[j]>0&&!outer[j]&&!neighbor[j])side[j]=null
   }
   let n=0,source='';
   const vision=side.every(n=>n!=null)?validN(1+side[0]+side[1]):0;
   if(!ctx.junction){
     if(validN(ctx.nav)){n=ctx.nav;source='高德'}
     else if(validN(ctx.c4)){n=ctx.c4;source='C4 導航'}
     else if(validN(ctx.osm)){n=ctx.osm;source='OSM'}
     else if(vision){n=vision;source='視覺'}
   }
   if(n&&n===mem.total){mem.support=t;mem.source=source}
   if(confirm('count',n||null,mem.total?850:320,t)&&n!==mem.total){
     const old=mem.total;
     // If the right side is unchanged, added lanes are on the left.
     if(old&&mem.slot!=null){
       if(side[1]!=null&&side[1]===old-1-mem.slot)mem.slot+=n-old;
       else if(side[0]!==mem.slot)mem.slot=null;
       if(mem.slot!=null&&(mem.slot<0||mem.slot>=n))mem.slot=null
     }
     mem.total=n;mem.source=source;mem.support=t;mem.locks.slot=null;
     if(old)event('路幅變化',t)
   }
   if(t-mem.support>1350){mem.total=0;mem.slot=null;mem.source=''}
   const total=mem.total;
   let index=null;
   if(total&&n===total&&usable&&!ctx.junction&&Math.abs(center)<.36*width){
     let l=side[0],r=side[1]==null?null:total-1-side[1];
     if(l==null||r==null||l===r)index=l??r;
     if(total===1&&!outer.some(Boolean)&&!neighbor.some(Boolean))index=0;
     if(index!=null&&(index<0||index>=total||((outer[0]||neighbor[0])&&index===0)||((outer[1]||neighbor[1])&&index===total-1)))index=null
   }
   if(index===mem.slot&&index!=null)mem.slotAt=t;
   if(confirm('slot',index,mem.slot==null?400:1450,t)&&index!==mem.slot&&t-mem.lastCross>1050){
     if(mem.slot!=null)event('位置校正',t);
     mem.slot=index;mem.slotAt=t
   }
   if(t-mem.slotAt>1850)mem.slot=null;
   mem.quality=slots.slice(0,4).filter(b=>b&&!b.weak).length
 }
 function render(m,t,now,ctx){
   if(!m||!Number.isFinite(t)||now-t>450||m.frameAge>6||m.frameAge<0||ctx.reverse){
     clear();return null
   }
   if(t-mem.last>420||t<mem.last||mem.gen!==ctx.gen){clear();mem.gen=ctx.gen}
   if(mem.id!==m.frameId||mem.last===-Infinity)observe(m,t,ctx);
   const active=i=>{let b=mem.bands[i];return b&&(!b.weak||now-b.at<155)?b:null};
   const line=i=>active(i)?.line||blank();
   return {...m,laneLines:[0,1,2,3].map(line),laneLineProbs:[0,1,2,3].map(i=>active(i)?1:0),
     roadEdges:[line(4),line(5)],roadEdgeStds:[4,5].map(i=>active(i)?0:1)}
 }
 function info(now){
   return {total:mem.total,slot:mem.slot,width:mem.width,source:mem.source,
    event:now<mem.until?mem.event:'',quality:mem.quality||0,active:Number.isFinite(mem.last)}
 }
 return {render,clear,info}
}
