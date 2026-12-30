// Visual models only. The radar contact stays at the rear of the vehicle.
// Bake the visible faces in a small set of views; never cache detections.
const models123=(()=>{
 const cache=new Map(),ink='#0e1a29',rim='#aec5d3',tail='#ff4353',white='#f5fcff';
 const sizes={ego:2.06,car:1.93,van:2.05,truck:2.46,bus:2.52,person:1,bicycle:1,motorcycle:1};
 function build(kind,lead,angle,tilt){
   const small=sizes[kind]===1,heavy=kind==='truck'||kind==='bus',ego=kind==='ego';
   const sin=Math.sin(angle),cos=Math.cos(angle),up=Math.sqrt(1-tilt*tilt);
   const side=angle>0?-1:1;
   // Coordinates are (right, height, forward) in local model units.
   const point=([x,h,z=0])=>[x*cos-z*sin,-h*up-(z*cos+x*sin)*tilt];
   const L=kind==='bus'?3.66:kind==='truck'?2.95:small?1.62:2.23;
   const pad=small?.78:.69,left=pad+Math.max(0,L*sin),top=small?2.48:heavy?1.56+L*tilt:1.16+L*tilt;
   const tex=document.createElement('canvas'),r=small?100:heavy?86:ego?170:127;
   tex.width=Math.ceil((pad*2+L*Math.abs(sin))*r);tex.height=Math.ceil((top+.42)*r);
   const c=tex.getContext('2d');c.setTransform(r,0,0,r,r*left,r*top);
   c.lineCap=c.lineJoin='round';
   const grad=(a,b,d)=>{
     const g=c.createLinearGradient(-.5,0,.5,0);
     g.addColorStop(0,a);g.addColorStop(.34,b);g.addColorStop(1,d);return g
   };
   const metal=lead?grad('#c1490b','#ffc258','#f76c0b'):ego?grad('#8da4ba',white,'#bfd4e4'):grad('#516b83','#cef1ff','#7497ad');
   const edge=lead?'#ffe3a1':white,shade=lead?'#a94011':'#506b82';
   const glass=grad('#152539','#49718b','#0f2234');
   function face(color,...ps){
     c.beginPath();for(const p of ps)c.lineTo(...point(p));c.closePath();
     c.fillStyle=color;c.fill();c.strokeStyle=color;c.lineWidth=.005;c.stroke()
   }
   function line(col,w,...ps){
     c.beginPath();for(const p of ps)c.lineTo(...point(p));
     c.strokeStyle=col;c.lineWidth=w;c.stroke()
   }
   function panel(col,x,h,w,t,z=0){
     face(col,[x,h,z],[x+w,h,z],[x+w,h+t,z],[x,h+t,z])
   }
   function box(col,x,h,w,t,z,l,roof=edge,wall=shade){
     const a=side<0?x:x+w,b=h+t;
     face(wall,[a,h,z],[a,h,z+l],[a,b,z+l],[a,b,z]);
     face(roof,[x,b,z],[x,b,z+l],[x+w,b,z+l],[x+w,b,z]);
     panel(col,x,h,w,t,z)
   }
   function ball(col,x,h,z,a,b=a){
     const [u,v]=point([x,h,z]);
     const g=c.createRadialGradient(u-a*.32,v-b*.44,.01,u,v,Math.max(a,b));
     g.addColorStop(0,white);g.addColorStop(.38,col);g.addColorStop(1,ink);
     c.fillStyle=g;c.beginPath();c.ellipse(u,v,a,b,0,0,Math.PI*2);c.fill()
   }
   function wheel(x,z,a,w){
     const p=Array.from({length:20},(_,j)=>{
       const t=j*Math.PI/10;return [x,a+a*Math.sin(t),z+a*Math.cos(t)]
     });
     if(!small)face(ink,...p);
     line(ink,w,...p,p[0]);
     if(!small||Math.abs(sin)>.16)ball(rim,x,a,z,Math.max(.025,a*Math.abs(sin)*.7),a*.58)
   }
   // Ground shadow under the actual footprint, with a clear contact point.
   c.fillStyle='#02122466';c.beginPath();
   c.ellipse(...point([0,0,L*.33]),small?.36:.59,.095+L*tilt*.43,-angle,0,Math.PI*2);c.fill();
   if(kind==='person'){
     for(const s of [-1,1]){
       const z=.19+s*.16;
       line(ink,.15,[s*.1,.87,.19],[s*.15,.48,z+.06],[s*.17,.1,z]);
       line('#829ab3',.052,[s*.1,.8,.18],[s*.15,.47,z+.06],[s*.16,.14,z]);
       line('#e1f5ff',.11,[s*.17,.055,z],[s*.17,.055,z+.14]);
       line('#da711e',.148,[s*.19,1.32,.16],[s*.29,1.08,.2],[s*.32,.9,.35-z]);
       ball('#f2c399',s*.32,.845,.35-z,.07,.09)
     }
     face('#ffac37',[-.19,.8,.1],[.19,.8,.1],[.24,1.29,.1],[.13,1.42,.11],[-.13,1.42,.11],[-.24,1.29,.1]);
     face('#ffdb86',[-.2,1.32,.1],[.1,1.39,.1],[-.1,.82,.1],[-.19,.82,.1]);
     line('#a34819',.04,[-.15,1.33,.1],[0,1.22,.1],[.15,1.33,.1]);
     ball('#efb481',0,1.55,.16,.144,.178);
     ball('#563731',0,1.61,.12,.153,.138)
   }else if(small){
     const bike=kind==='bicycle',coat=bike?'#32dbbc':'#ff952d',w=bike?.045:.15;
     wheel(0,1.29,.29,w);wheel(0,.29,.29,w);
     if(bike){
       line(coat,.056,[0,.3,.29],[0,.8,.48],[0,.33,.74],[0,.3,.29]);
       line(ink,.07,[-.18,.78,.48],[.18,.78,.48])
     }else{
       box(metal,-.25,.43,.5,.3,.2,.87,ink);
       box(rim,.18,.18,.15,.14,.14,.49);
       panel(ink,.21,.21,.09,.08,.13)
     }
     line(ink,.057,[-.4,.99,1.05],[0,.94,1.01],[.4,.99,1.05]);
     for(const s of [-1,1]){
       const pedal=bike?.19*s:0;
       line('#263d54',.16,[s*.1,.81,.52],[s*.23,.57,.86],[s*.2,.3+pedal,.6]);
       line(rim,.09,[s*.2,.26+pedal,.57],[s*.2,.26+pedal,.74]);
       if(!bike)line(rim,.046,[s*.34,.99,1],[s*.45,1.19,1]);
       line(coat,.127,[s*.16,1.16,.64],[s*.29,.97,.67],[s*.35,.99,1]);
       if(!bike)ball(ink,s*.45,1.2,1,.092,.06)
     }
     box(coat,-.195,.78,.39,.45,.47,.27,white,bike?'#14756c':'#9b4517');
     panel('#273d50',-.137,.84,.274,.31,.46);
     panel(coat,-.13,1.04,.26,.04,.45);
     ball(coat,0,1.39,.71,bike?.16:.206,bike?.142:.212);
     line(ink,.054,[-.14,1.36,.57],[.14,1.36,.57]);
     panel(tail,bike?-.062:-.184,.59,bike?.124:.368,.077,.14);
     if(!bike)panel(white,-.107,.406,.214,.123,.13)
   }else{
     for(const s of [-1,1]){
       wheel(s*.428,L-.39,.16,.14);wheel(s*.428,.36,.16,.14)
     }
     if(heavy||kind==='van'){
       const truck=kind==='truck',bus=kind==='bus',h=heavy?1.38:1.06,l=truck?L-.73:L;
       if(truck){
         box(metal,-.47,.16,.94,.91,l,.73);
         box(glass,-.48,.62,.96,.31,l,.63,shade,glass)
       }
       box(metal,-.5,.15,1,h-.15,0,l,lead?'#ffae37':'#bed1de');
       if(truck){
         for(let z=.12;z<l-.1;z+=.19)line('#92adbd',.028,[side*.5,.34,z],[side*.5,h-.09,z]);
       }else if(!bus){
         face(glass,[side*.5,.56,.09],[side*.5,.56,l-.08],[side*.5,.96,l-.19],[side*.5,.96,.09]);
         line(rim,.045,[side*.5,.54,l*.54],[side*.5,.98,l*.54])
       }
       line(rim,.027,[side*.5,.28,0],[side*.5,.28,l]);
       if(bus){
         box(glass,-.506,.54,1.012,.693,0,L-.04,ink,glass);
         for(let z=.2;z<L-.1;z+=.44)line('#101b2b',.04,[side*.51,.56,z],[side*.51,1.24,z]);
         panel(ink,-.3,1.02,.6,.148);
         panel('#ffcf65',-.165,1.063,.33,.042);
         for(let i=0;i<3;i++)panel(ink,-.23,.355+i*.055,.46,.02);
         line('#44cbcc',.093,[side*.505,.43,0],[side*.505,.43,L]);
         box(rim,-.33,h,.66,.064,.45,1.13,white);
         for(let i=0;i<5;i++)line(rim,.043,[-.24,h+.066,.68+i*.15],[.24,h+.066,.68+i*.15])
       }else{
         panel('#162738',-.445,.277,.89,h-.345);
         for(const s of [-1,1]){
           const x=s*.216;
           panel(metal,x-.203,.3,.406,h-.39);
           if(truck){
             panel(shade,x-.024,.31,.048,h-.417);panel(edge,x-.012,.32,.018,h-.46);
             for(const y of [.425,1.14])panel(ink,s*.39-.047,y,.094,.05)
           }else panel(glass,x-.19,.556,.38,.39)
         }
       }
       panel(ink,-.49,.09,.98,.132);
       for(const s of [-1,1])panel(tail,s*.416-.05,.15,.1,bus?.31:.08);
       panel(white,-.104,.177,.208,.08);
       for(const s of [-1,1]){
         panel(tail,s*.405-.046,h-.062,.092,.036);
         if(angle&&s===side)for(const z of [.36,L-.39])ball(rim,s*.46,.137,z,Math.abs(sin)*.106,.086)
       }
     }else{
       box(ink,-.46,.115,.92,.24,.07,L-.1);
       box(metal,-.5,.21,1,.25,0,L,metal,shade);
       line(lead?'#ff9837':'#9fbace',.04,[side*.5,.42,0],[side*.5,.42,L-.12]);
       line(shade,.019,[-.42,.46,1.92],[.42,.46,1.92]);
       const ring=(w,h,z,far)=>[[-w,h,z],[w,h,z],[w,h,far],[-w,h,far]];
       const skirt=ring(.49,.46,.07,1.89),roof=ring(.367,.81,.48,1.38);
       for(let i=1;i<4;i++){
         const j=(i+1)%4;
         face(glass,skirt[i],skirt[j],roof[j],roof[i]);
         line(metal,.046,skirt[i],roof[i])
       }
       face(metal,...roof);face(glass,...ring(.31,.816,.57,1.31));
       line(edge,.027,roof[0],roof[3]);
       face(glass,skirt[0],skirt[1],roof[1],roof[0]);
       if(angle){
         line(rim,.019,[side*.475,.49,1],[side*.376,.79,1]);
         for(const z of [.36,L-.39])ball(rim,side*.456,.132,z,Math.abs(sin)*.106,.084)
       }
       for(const s of [-1,1]){
         line(metal,.052,skirt[s<0?0:1],roof[s<0?0:1]);
         if(!angle||s===side)line(metal,.065,[s*.43,.534,1.42],[s*.565,.55,1.43])
       }
       box(metal,-.397,.782,.794,.045,.409,.09);
       line('#a5c3d9',.019,[-.339,.731,.387],[.339,.731,.387]);
       panel(ink,-.48,.313,.96,.139);
       panel(ego?'#4c2433':'#93232f',-.46,.367,.92,.033);
       for(const s of [-1,1])for(let i=0;i<4;i++)panel(ego?'#922a37':tail,(.23+i*.058)*s-.023,.349,.046,.09);
       panel(edge,-.06,.37,.12,.023);
       panel(shade,-.156,.195,.312,.104);panel('#eafaff',-.118,.218,.236,.057);
       line(rim,.028,[-.427,.144],[.427,.144]);
       for(const s of [-1,1])panel('#ca3a4c',s*.374-.051,.174,.102,.025)
     }
   }
   return {tex,left,top,up,r}
 }
 function draw(kind,x,z,lead=false){
   if(!(z>=0&&z<150&&Math.abs(x)<24)||!Object.hasOwn(sizes,kind))return;
   const ego=kind==='ego',small=sizes[kind]===1;
   const [cx,cy,k]=project(x,z);
   const scale=Math.max(small?8:10,k*sizes[kind])*enhance125.factor(small);
   const tilt=overhead?(small?.65:.96):ego?.34:.12+Math.round(4/(1+z*.14))*.05;
   const yaw=overhead?0:Math.round(Math.max(-.42,Math.min(.42,x/(z+10)))*12)/12;
   const key=[kind,lead,yaw,tilt].join('/');
   let sprite=cache.get(key);
   if(!sprite){
     sprite=build(kind,lead,yaw,tilt);
     if(cache.size>=48)cache.delete(cache.keys().next().value);
     cache.set(key,sprite)
   }
   const {tex,left,top,up,r}=sprite;
   const y=ego?cy+Math.max(0,Math.min(scale*1.06,(fusion125.active()?H*.84-16:H-38)-cy)):cy;
   if(lead&&active124&&isRed124(x,z,clock()))reflect124(ctx,cx,y,scale,active124.phase,true);
   ctx.drawImage(tex,cx-left*scale,y-top*scale,tex.width*scale/r,tex.height*scale/r);
   if(ego){
     if(active124&&active124.pos>0&&active124.pos<active124.len)reflect124(ctx,cx,y,scale,active124.phase,false);
     // Match the live rear pixel clusters to the projected rear face.
     ctx.save();ctx.translate(cx,y-scale*up*.209);ctx.scale(scale,scale*up);
     perception116.lights(fresh('carState',420));ctx.restore()
   }
   return y-scale*(top-.28)
 }
 return {draw}
})();
