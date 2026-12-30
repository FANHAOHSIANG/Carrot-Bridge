// SR display only. Distances from a matched route, never from image boxes.
function createTunnel124(db){
 const {sin,cos,PI,min,max,abs,hypot,round}=Math;
 const clamp=x=>max(0,min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 const metric=(a,b)=>[(b[0]-a[0])*101400,(b[1]-a[1])*111200];
 const sectors=new Map();
 for(const [one,points] of db.roads){
   const road={len:0,signs:[]};
   for(let i=1;i<points.length;i++){
     let a=points[i-1],b=points[i],[x,y]=metric(a,b),d=hypot(x,y);
     if(d<.5)continue;
     const s={a,x:x/d,y:y/d,d,road,one,at:road.len};road.len+=d;
     for(let j=0;j<=Math.ceil(d/100);j++){
       const k=min(d,j*100),key=[Math.floor((a[0]+k*s.x/101400)*250),Math.floor((a[1]+k*s.y/111200)*250)].join();
       if(!sectors.has(key))sectors.set(key,new Set());sectors.get(key).add(s)
     }
   }
 }
 function nearby(p,fn){
   const i=Math.floor(p[0]*250),j=Math.floor(p[1]*250),all=new Set();
   for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(const s of sectors.get(a+','+b)||[])all.add(s);
   for(const s of all){
     const [x,y]=metric(s.a,p),along=x*s.x+y*s.y,side=x*s.y-y*s.x;
     fn(s,s.at+along,side,along)
   }
 }
 for(const e of db.exits){
   let best=12,hit;
   nearby(e,(s,at,side,z)=>{if(z>=0&&z<=s.d&&abs(side)<best&&abs(side)>1.5){hit={s,at,side};best=abs(side)}});
   if(hit)hit.s.road.signs.push([hit.at,Math.sign(hit.side)])
 }
 let lock=null,fixAt=-Infinity,tm=null,blend=0,shift=0,phase=0,lastGood=-Infinity,lastKey='',lastDecision=-Infinity;
 function reset(){lock=null;fixAt=lastGood=lastDecision=-Infinity;tm=null;blend=shift=phase=0;lastKey=''}
 function step(now,fix,car,lum,route){
   if(!car||!Number.isFinite(car.vEgo)||['park','reverse','neutral'].includes(car.gearShifter)||now<tm||tm!==null&&now-tm>1600){reset();return null}
   const dt=tm==null?0:min(.4,(now-tm)/1000);tm=now;
   const speed=max(0,min(65,car.vEgo));phase+=dt*speed;
   if(lock)lock.pos+=dt*speed;
   const key=fix&&[fix.ts,fix.lon,fix.lat].join();
   if(fix&&key!==lastKey&&now-lastDecision>=120&&fix.accuracy>0&&fix.accuracy<=14&&now-fix.ts<1500&&now>=fix.ts&&speed>1.2&&Number.isFinite(fix.lat+fix.lon+fix.heading)){
     lastKey=key;lastDecision=now;
     const a=fix.heading*PI/180;
     const results=new Map();
     nearby([fix.lon,fix.lat],(s,at,side,z)=>{
       let dot=s.x*sin(a)+s.y*cos(a),dir=dot<0?-1:1;
       if(abs(dot)<.92||(dir<0&&s.one))return;
       const pos=dir===1?at:s.road.len-at,front=dir===1?s.at===0:s.at+s.d>=s.road.len-.1;
       if(pos< -116||pos>s.road.len+2||abs(side)>min(8,3+fix.accuracy*.6))return;
       if((z< -2||z>s.d+2)&&!(front&&pos<0))return;
       if(route?.length>=2&&pos<0){
         const q=route.find(p=>p[1]>=min(-pos,55));
         if(q&&abs(q[0]+side*dir-q[1]*dir*(s.x*cos(a)-s.y*sin(a)))>8)return
       }
       const score=abs(side)+28*(1-abs(dot))+.005*abs(min(0,pos));
       if(!results.has(s.road)||results.get(s.road).score>score)results.set(s.road,{road:s.road,dir,pos,score})
     });
     const [best,alt]=[...results.values()].sort((a,b)=>a.score-b.score);
     if(best&&(!alt||alt.score-best.score>1.8)&&(!lock||lock.road===best.road&&lock.dir===best.dir&&abs(lock.pos-best.pos)<34)){
       if(lock)lock.pos+=(best.pos-lock.pos)*.42;
       else lock=best;
       // A display-only hold through GNSS loss requires several independent
       // in-tunnel observations. A single approach estimate still times out.
       if(best.pos>=0&&best.pos<best.road.len&&fix.ts>fixAt&&fix.accuracy<=6)
         lock.inside=(lock.inside||0)+1;
       if(fix.ts>fixAt&&fix.accuracy<=6){
         lock.matches=(lock.matches||0)+1; lock.bearing=fix.heading
       }
       lastGood=fixAt=fix.ts
     }else if(lock&&now-lastGood>1900){
       // Allow a short map offset at the portal only after repeated matches
       // on this approach, without a competing link or a change of heading.
       const portalGap=!best&&lock.matches>=5&&lock.pos>=-46&&lock.pos<=34&&
         abs(((fix.heading-lock.bearing+540)%360)-180)<18&&speed>2&&now-lastGood<=4800;
       if(!portalGap)lock=null
     }
   }
   const ttl=lock?.inside>=2&&lock.matches>=5?18000:10000;
   if(lock&&(now-fixAt>ttl||lock.pos>lock.road.len+23))lock=null;
   if(!lock)return null;
   const pos=lock.pos,end=lock.road.len-pos;
   const blink=Number(!!car.rightBlinker)-Number(!!car.leftBlinker);
   const lateral=Number.isFinite(car.steeringAngleDeg)?Math.max(-1,Math.min(1,car.steeringAngleDeg/8)):0;
   shift+=((blink&&speed>3?blink*.32:0)-.09*lateral-shift)*(1-Math.exp(-dt*3.4));
   blend=ease((pos+103)/88)*ease((end+23)/25);
   return {pos,len:lock.road.len,phase,shift,mix:blend,dim:lum!=null&&lum<54?.84:1,
    estimate:now-fixAt>1550,hide:now-fixAt>6500,signs:lock.road.signs.map(([p,d])=>[lock.dir>0?p:lock.road.len-p,d*lock.dir])}
 }
 return {step,reset,count:db.roads.length}
}
// One perspective transform for the tunnel, the road, the car and all sensors.
function optics124(w,h,state,center=()=>0){
 const F=Math.min(w*.84,h*1.22),D=12.4,vy=h*.365;
 return (x,y,z)=>{
   const k=F/Math.max(.45,z+D);
   return [w/2+(x+center(z)-state.shift)*k,vy+((h*.803-vy)*D/F-y)*k,k]
 }
}
function shell124(c,w,h,st,P,span=6.7){
 const {min,max,abs,cos,sin,PI,round}=Math,near=max(-11.8,-st.pos),end=st.len-st.pos,far=min(end,170);
 if(far<=near)return;
 c.save();c.globalAlpha=st.mix;
 function face(color,pts,stroke=0){c.fillStyle=color;c.beginPath();for(const p of pts)c.lineTo(p[0],p[1]);c.closePath();c.fill();if(stroke){c.lineWidth=stroke;c.strokeStyle=color;c.stroke()}}
 function band(color,x,y,u,v,a,b,s=0){face(color,[P(x,y,a),P(u,v,a),P(u,v,b),P(x,y,b)],s)}
 const arch=(z,add=0)=>{
   const pts=[P(-span-add,0,z)];
   for(let j=0;j<=14;j++){const a=PI*j/14;pts.push(P(-(span+add)*cos(a),4.55+(4.2+add)*sin(a),z))}
   pts.push(P(span+add,0,z));return pts
 };
 const segments=[near,far];
 for(let z=far-((far+st.phase)%6);z>near;z-=6)if(z<far-.01)segments.push(z);
 segments.sort((a,b)=>a-b);
 const palette=['#2b527a','#254569','#203958','#1b3454','#172f51','#142947','#11233e','#0f213c'];
 for(let i=segments.length-1;i>0;i--){
   const a=segments[i-1],b=segments[i],r=arch(a),q=arch(b);
   for(let j=0;j<16;j++)face(palette[min(j,15-j)],[r[j],q[j],q[j+1],r[j+1]],1.3);
   for(let s of [-1,1]){
     const x=s*span;
     band('#142e4e',x,0,x,.63,a,b,1);band('#4781ad',x,.96,x,1.45,a,b,1);
     band('#99eaff',x,1.1,x,1.26,a,b,1);band('#1e3c5d',x,2.7,x,2.76,a,b);
     band('#4a739e',x,3.7,x,3.76,a,b);band('#193757',x,.15,x,4.5,a,min(b,a+.05));
     let u=s*span*.455,v=s*span*.56;
     band('#37597e',u,8.22,v,7.95,a,b,1);
     const step=Math.floor(((a+b)/2+st.phase)/6);
     if(step%2===0){
       const f=max(a,step*6-st.phase+1),g=min(b,step*6-st.phase+5);
       if(g>f){
         c.save();c.globalAlpha*=st.dim;
         if(f<40){c.shadowColor='#91d7ff';c.shadowBlur=min(24,320/(f+13))}
         band('#e5f9ff',u,8.21,v,7.96,f,g);c.restore();
         band('#ffc066',x,.25,x,.41,f,min(g,f+.26))
       }
     }
   }
 }
 for(const [at,d] of st.signs){
   let z=at-st.pos;if(z<near+.5||z>far)continue;
   const [x,y,k]=P(d*(span-.18),2.5,z),u=min(w*.048,k*1.24);
   if(u<8)continue;
   c.fillStyle='#03825c';c.fillRect(x-u*.65,y-u*.42,u*1.3,u*.84);
   c.strokeStyle='white';c.lineWidth=u*.09;c.beginPath();c.moveTo(x-d*u*.36,y);c.lineTo(x+d*u*.32,y);c.lineTo(x+d*u*.08,y-u*.21);c.moveTo(x+d*u*.32,y);c.lineTo(x+d*u*.08,y+u*.21);c.stroke()
 }
 if(st.pos<11.8){
   face('#748ea4',[P(-19,0,near),P(-9,10.6,near),P(9,10.6,near),P(19,0,near),...arch(near,1).reverse()]);
   face('#d7ebfa',[...arch(near,1),...arch(near).reverse()])
 }
 if(end<135&&end> -9){
   let [x,y,k]=P(0,4,end),rad=k*10;
   let g=c.createRadialGradient(x,y,0,x,y,rad);
   g.addColorStop(0,'#e9f7ffbb');g.addColorStop(1,'#b2dbff00');
   c.fillStyle=g;c.fillRect(0,0,w,h)
 }
 c.restore()
}
function badge124(c,w,h,st){
 const d=st.len-st.pos;
 const value=st.pos<0?'隧道入口':d>0?'距離出口':'已出隧道';
 const label=value+(st.hide||d<=0?'':(st.estimate?'  約 ':'  ')+Math.ceil((st.pos<0?-st.pos:d)-.00001)+' m');
 const unit=Math.min(w/700,h/450,1.6);
 c.save();c.translate(w/2,h*.072);c.scale(unit,unit);
 c.fillStyle='#0b2139ef';c.beginPath();c.roundRect(-105,-21,210,43,16);c.fill();
 c.font='bold 18px "Noto Sans CJK TC",sans-serif';c.fillStyle='#e0f7ff';c.textAlign='center';c.fillText(label,0,6);
 if(st.pos>0&&!st.hide){c.fillStyle='#69e4ff';c.fillRect(-83,14,166*Math.min(1,st.pos/st.len),3)}
 c.restore()
}
function reflect124(c,x,y,scale,phase,red){
 c.save();c.translate(x,y);c.scale(scale,scale);
 if(red){
  for(let s of [-1,1]){
   let g=c.createLinearGradient(0,0,0,.85);g.addColorStop(0,'#ff344bb0');g.addColorStop(1,'#ff304100');
   c.fillStyle=g;c.beginPath();c.moveTo(s*.2,-.04);c.lineTo(s*.47,-.04);c.lineTo(s*.58,.85);c.lineTo(s*.18,.85);c.fill()
  }
 }else{
   let y0=-.83+((phase%12+12)%12)/12*.67;
   let g=c.createLinearGradient(0,y0-.14,0,y0+.14);g.addColorStop(0,'#bfeaff00');g.addColorStop(.5,'#daffff98');g.addColorStop(1,'#bfeaff00');
   c.fillStyle=g;c.beginPath();c.moveTo(-.32,-.86);c.lineTo(.32,-.86);c.lineTo(.43,-.25);c.lineTo(-.43,-.25);c.fill()
 }
 c.restore()
}
