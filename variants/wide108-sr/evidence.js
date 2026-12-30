// Recover the local order of painted boundaries. Image coordinates never
// displace the C4 lane curve, even with incorrect camera calibration.
function read106(frame){
 const signed=(x,side)=>side*(x-52);
 function order(points,wide){
   let sorted=[[],[]];
   for(const {x,s,type} of points){
     if(!Number.isFinite(x+s)||Math.abs(s)<.12||Math.abs(s)>3.6||(x-52)*s<=0||Math.abs(x-52)<3)continue;
     sorted[+(x>52)].push({x,s,type})
   }
   sorted.forEach(line=>line.sort((a,b)=>Math.abs(a.x-52)-Math.abs(b.x-52)));
   const l=sorted[0][0],r=sorted[1][0];if(!l||!r)return null;
   let w=r.x-l.x,h=74-w/(r.s-l.s);
   if(w<(wide?16:24)||w>(wide?48:70)||h<28||h>57||Math.abs(l.x+r.x-104)>w*.6)return null;
   const sides=sorted.map((list,i)=>{
     let n=0,last=list[0];
     for(const item of list.slice(1)){
       if(last.type==='solid')break;
       let diff=signed(item.x-last.x+52,i?1:-1);
       if(diff<.72*w)continue;
       if(diff>1.28*w||Math.abs(item.x-last.x-(74-h)*(item.s-last.s))>.33*w)break;
       last=item;n++
     }
     return n
   });
   return {sides,types:[l.type,r.type],count:sides[0]+sides[1]+1}
 }
 const lines=[];
 for(const [cls,p,...xs] of frame.lines){
   if(p<46||![0,1,2,5].includes(cls))continue;
   const pts=[];
   xs.forEach((x,i)=>{if(x>=0&&i<=21)pts.push([50+2*i-74,x])});
   if(pts.length<3)continue;
   let sum=0,xx=0,y=0,xy=0,n=pts.length;
   for(const [v,u] of pts){sum+=v;xx+=v*v;y+=u;xy+=u*v}
   const s=(xy*n-y*sum)/(xx*n-sum*sum),x=(y-s*sum)/n;
   if(pts.every(([v,u])=>Math.abs(x+v*s-u)<2.7))lines.push({x,s,type:cls===1?'dash':'solid'})
 }
 const curves=[];
 for(const [a,b,c,d,e,f,g,h] of frame.curves){
   if(a>.57||b<.62||b-a<.105)continue;
   const u=Math.min(b,.72),v=Math.max(a,.56);
   function sample(t){return Math.abs(t-d)<.025?NaN:104*(c/((t-d)**2)+e/(t-d)+f+g*t-h)}
   let s=(sample(u)-sample(v))/(104*(u-v));
   curves.push({x:sample(u)+(74-u*104)*s,s,type:null})
 }
 const seg=order(lines,frame.rgb),lstr=order(curves,true);
 let pair=seg||lstr;
 if(seg&&lstr&&seg.count>1&&lstr.count>1&&String(seg.sides)!==String(lstr.sides))pair=null;
 const boxes=[],labels=['行人','單車','汽車','機車',null,'巴士',null,'貨車'];
 for(const [l,t,r,b,p,id] of frame.boxes.slice().sort((a,b)=>b[4]-a[4])){
   if(!labels[id]||p<.48||r-l<8||b-t<12||b<155||l<0||r>416||b>416)continue;
   let area=(r-l)*(b-t);
   if(boxes.some(o=>Math.max(0,Math.min(o.r,r)-Math.max(o.l,l))*Math.max(0,Math.min(o.b,b)-Math.max(o.t,t))>.53*Math.min(o.area,area)))continue;
   boxes.push({l,t,r,b,area,id,label:labels[id],x:(l+r)/2,w:r-l})
 }
 return {pair,boxes,rgb:frame.rgb,src:frame.src}
}
function stable106(a,b){
 if(!a||!b||a.src!==b.src)return null;
 const pair=a.pair&&b.pair&&String(a.pair.sides)===String(b.pair.sides)?{
   ...b.pair,types:b.pair.types.map((t,i)=>a.pair.types[i]===t?t:null)
 }:null;
 const boxes=b.boxes.filter(o=>a.boxes.some(p=>p.id===o.id&&Math.abs(o.x-p.x)<Math.max(25,o.w)&&Math.abs(o.b-p.b)<45));
 return {pair,boxes,rgb:b.rgb}
}
// Only label an existing fresh radar point if the image match is unambiguous.
function classify106(targets,seen){
 const found=new Map();
 if(!seen)return found;
 const focal=seen.rgb?204:465;
 const pairs=[];
 for(const a of targets){
   const d=a.dRel+1.5;
   if(d<4||d>48)continue;
   for(const o of seen.boxes){
     if(!o.id)continue;
     const width=([0,.65,1.85,.8,0,2.5,0,2.4][o.id])*focal/d;
     const dx=Math.abs(208-a.yRel*focal/d-o.x)/Math.max(12,width*.55);
     const dy=Math.abs((seen.rgb?186:177)+(seen.rgb?1.6:1)*1.4*focal/d-o.b)/40;
     if(dx<1&&dy<1&&Math.abs(Math.log(o.w/width))<.55)pairs.push({a,o})
   }
 }
 for(const p of pairs)if(!pairs.some(q=>q!==p&&(q.a===p.a||q.o===p.o)))found.set(p.a,p.o.label);
 return found
}
