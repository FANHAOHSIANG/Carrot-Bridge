// SR112. Apply delay to the remaining portion of the matched road, never to control messages.
const palette112=['#22d39a','#ffd042','#fa5345','#ab153d'];
function fresh112(data,now=Date.now()/1000){
 if(!data||!Number.isFinite(data.until)||data.until<=now||data.until>now+185||
  !Array.isArray(data.bands)||!data.bands.length||data.bands.length>1600||!(data.metres>0))return null;
 let cursor=0;
 for(const row of data.bands){
  if(!Array.isArray(row)||(row.length!==4&&row.length!==5)||!row.every(Number.isFinite))return null;
  const [a,b,l,t]=row;
  if(a<cursor||a>=b||b>data.metres+1||!Number.isInteger(l)||l<0||l>3||t<0)return null;
  cursor=b
 }
 return data
}
function delay112(data,at){
 let delay=0,covered=0;
 if(data)for(const [a,b,,t] of data.bands){
  const left=Math.max(0,b-Math.max(at,a));
  delay+=left*t/(b-a);covered+=left
 }
 return {delay,covered}
}
function time112(seconds,now=Date.now()){
 const date=new Date(now+seconds*1000);
 return String(date.getHours()).padStart(2,'0')+':'+String(date.getMinutes()).padStart(2,'0')
}
function source112(data){
 const feeds=data.sources||[];
 return feeds.includes('Public')?(feeds.includes('Highway')?'高公局＋TDX':'高公局'):'TDX'
}
function compare112(choices){
 const any=choices.some(o=>fresh112(o.traffic));
 for(const o of choices){
  const t=fresh112(o.traffic);
  o.seconds112=(o.baseline??o.duration)+(t?.extra||0);
  o.tag112=t?source112(t)+' '+t.coverage+'% · +'+Math.ceil(t.extra/60)+' 分':'離線估算'
 }
 if(any)choices.sort((a,b)=>a.seconds112-b.seconds112);
 return any
}
function paint112(c,points,project,m,data,start=0,limit=points.length){
 if(!data)return;
 const scale=data.metres/Math.max(1,m[m.length-1]);
 let j=0;
 c.save();c.lineWidth=5;c.lineCap='round';
 for(let i=start+1;i<Math.min(points.length,limit);i++){
  const left=m[i-1]*scale,right=m[i]*scale;
  if(right<=left)continue;
  while(j<data.bands.length&&data.bands[j][1]<=left)j++;
  for(let k=j;k<data.bands.length&&data.bands[k][0]<right;k++){
   const [a,b,level]=data.bands[k],p=project(points[i-1]),q=project(points[i]);
   const interp=x=>p.map((v,n)=>v+(q[n]-v)*(x-left)/(right-left));
   c.beginPath();c.moveTo(...interp(Math.max(left,a)));c.lineTo(...interp(Math.min(right,b)));
   c.strokeStyle=palette112[level];c.stroke()
  }
 }
 c.restore()
}
function trafficSession112(){
 let current=null,last=-Infinity,history=[],old='';
 function reset(){current=null;history=[];last=-Infinity}
 function receive(r,now){
  if(r.state!=='active'){reset();return}
  if(now-last>1800)reset();
  last=now;
  if(Object.hasOwn(r,'traffic')){
   current=fresh112(r.traffic);
   const event=current?'traffic_live':'traffic_offline';
   if(event!==old){journal111(event);old=event}
  }
  const speed=r.check?.speed_kph;
  if(r.check?.status==='paired'&&Number.isFinite(speed)&&speed>=4&&speed<=145){
   if(!history.length||now-history.at(-1)[0]>=1000)history.push([now,speed]);
   history=history.filter(([t])=>now-t<45000)
  }else history=[]
 }
 function get(now){
  if(now-last>1500||!current||current.until*1000<=Date.now())return null;
  return current
 }
 function near(now,at){
  const data=get(now);
  if(!data||history.length<15||now-history[0][0]<18000)return 0;
  const band=data.bands.find(([a,b])=>a<=at&&b>at);
  if(!band||band[2]===0)return 0;
  const sorted=history.map(h=>h[1]).sort((a,b)=>a-b),median=sorted[Math.floor(sorted.length/2)];
  const [,end,,,flow]=band;
  return flow>0?Math.min(90,Math.max(0,3.6/median-3.6/flow)*Math.min(250,end-at)):0
 }
 return {receive,reset,get,near}
}