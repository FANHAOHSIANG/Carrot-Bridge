const el=id=>document.getElementById(id),cv=el('screen'),ctx=cv.getContext('2d'),clock=()=>performance.now();
let socket=null,timer,paused=false,ip='',conn='尚未連線',bad=0,frames={},lease=0,auto=null,autoAt=0,phone,cell,rows=[],atMap=0,request=-5000,atHeading=-10000,heading;
let view={},overhead=false,frameAt=-1000,statsAt=-1000;
function disconnect(){
  clearTimeout(timer);frames={};conn='已斷開';
  if(socket){const old=socket;socket=null;old.close()}
}
function connect(){
  disconnect();
  if(!ip||paused)return;
  if(!validIP(ip)){conn='請輸入私人網路 IPv4';return}
  conn='連線中';
  let ws;
  try{ws=new WebSocket('ws://'+ip+':7000/ws/compact_state?services=modelV2,radarState,carrotNavi,gpsLocationExternal')}
  catch(e){conn='WebView 無法建立連線';return}
  ws.binaryType='arraybuffer';socket=ws;lease=clock();
  ws.onopen=()=>{if(ws===socket)conn='等待封包'};
  ws.onmessage=e=>{
    if(ws!==socket||typeof e.data==='string')return;
    try{
      const list=unpack(e.data);
      for(const f of list){
        if(frames[f.name]&&frames[f.name].seq===f.seq)continue;
        frames[f.name]={...f,ts:clock()};lease=clock();conn='已連線';
      }
    }catch(err){bad++;conn='封包格式不符'}
  };
  ws.onclose=()=>{if(socket===ws){
    socket=null;frames={};conn='連線中斷，重試中';timer=setTimeout(connect,2500)
  }};
}
function boot(saved){if(validIP(saved)){ip=saved;el('ip').value=ip;connect()}else el('settings').hidden=false}
function suspendSR(){paused=true;disconnect();phone=null;atHeading=-10000}
function resumeSR(){paused=false;connect()}
el('apply').onclick=()=>{
  let a=el('ip').value.trim();if(!validIP(a)){el('ip').value='';el('ip').placeholder='請填區網 IPv4';return}
  ip=a;Local.save(ip);connect()
};
el('leave').onclick=()=>{disconnect();Local.exit()};
el('setup').onclick=()=>el('settings').hidden=false;
el('close').onclick=()=>el('settings').hidden=true;
el('gps').onclick=()=>Local.allowGps();
el('disconnect').onclick=()=>{ip='';el('ip').value='';Local.save('');disconnect()};
el('top').onclick=()=>{overhead=!overhead;el('top').textContent=overhead?'透視':'俯視'};
function phoneFix(f){phone={...f,ts:clock()-f.age}}
function mapRows(lon,lat,r){rows=r;cell={lon,lat};atMap=0}
function mapError(){rows=[];cell=null}
function autoNav(text,age){
  const n=text?JSON.parse(text):null;
  if(!n||!auto||n.gen!==auto.gen||clock()-autoAt>4500)delete frames.carrotNavi;
  auto=n;autoAt=clock()-age;atMap=0
}
function fresh(n,t){return frames[n]&&clock()-frames[n].ts<t?frames[n].x:null}
function age(n){return frames[n]?Math.round(clock()-frames[n].ts)+' ms':'—'}
function update(now){
  if(socket&&now-lease>6500)connect();
  const nav=now-autoAt<4500?auto:null,c=fresh('carrotNavi',1600),g=fresh('gpsLocationExternal',2300);
  const fromC4=c4fix(g,Date.now());
  let f=phone&&now-phone.ts<3200?{...phone}:null,source='Android GPS';
  if(!goodFix(f)&&goodFix(fromC4)){f=fromC4;source='C4 GPS'}
  if(goodFix(f)){heading=f.heading;atHeading=now}
  else if(f&&f.speed<1.3&&now-atHeading<15000)f.heading=heading;
  const fix=goodFix(f)?f:null;
  let m={edges:[],path:[],reason:'等待定位及方向'},r=null;
  if(fix){
    const delta=cell?hypot((fix.lon-cell.lon)*101000,(fix.lat-cell.lat)*111000):1e6;
    if(delta>110&&now-request>1800){request=now;Local.roads(fix.lon,fix.lat)}
    if(delta<220)m=match(rows,fix,nav);else m.reason='讀取台灣圖資';
    r=route(c,fix,nav);
  }
  view={fix,m,r,nav};
  const model=fresh('modelV2',650),radar=fresh('radarState',700);
  el('road').textContent=(nav&&nav.road)||m.road||'Carrot Bridge · SR';
  el('next').textContent=nav?[(nav.distance>=0?nav.distance+' m':''),nav.next,nav.exit].filter(Boolean).join('  ·  ')||'高德引導中':'等待高德車機版導航';
  const mode=r?'C4 導航線 · 位置已匹配':m.path.length?'OSM 道路推估':m.reason;
  el('source').textContent=mode;el('source').style.color=r?'#59caff':m.path.length?'#ffd278':'#b5d5e2';
  el('sync').textContent=(model?'C4 車道連線':'等待 C4 車道')+'  /  '+(radar?'雷達連線':'等待雷達')+'  /  '+(fix?source:'等待方向');
  el('status').textContent=!fix&&!model?'等待 C4 或有效定位與行進方向\n停車無方向時暫停道路推估':'';
  if(!el('settings').hidden){
    el('diag').textContent=[
      'C4　'+conn+'　解碼失敗 '+bad,
      '車道 '+age('modelV2')+'　雷達 '+age('radarState'),
      '高德 10001　'+(nav?Math.round(now-autoAt)+' ms · 路段 '+nav.seg:'無有效廣播'),
      '定位　'+(fix?source+' ±'+fix.accuracy.toFixed(0)+' m · '+Math.round(fix.heading)+'°':f?'定位有效，缺少方向或精度不足':'等待 GPS'),
      '附近路段 '+rows.length+'　偏差 '+(m.distance!=null?m.distance.toFixed(1)+' m':'—'),
      'C4 路線點 '+(c?c.route.polyline.length:0)+'　'+(r?'核對通過':'未採用'),
      mode+'　'+(r?'':m.reason)
    ].join('\n')
  }
}
let W,H;
function project(x,z){
  if(overhead){let k=H/165;return [W*.5+x*k,H*.83-z*k,k]}
  const k=Math.min(W*.86,H*1.04)/(z+10);
  return [W*.5+x*k,H*.213+H*6.3/(z+10),k];
}
function stroke(pts,color,width,dashed=false,offset=0){
  if(!pts||pts.length<2)return;
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.setLineDash(dashed?[8,7]:[]);
  ctx.beginPath();let pen=false;
  for(let i=1;i<pts.length;i++){
    let [a,b]=pts[i-1],[x,z]=pts[i];
    if(![a,b,x,z].every(Number.isFinite)||Math.max(b,z)<-2||Math.min(b,z)>300){pen=false;continue}
    const u=b===z?0:Math.max(0,Math.min(1,((b<z?-2:300)-b)/(z-b)));
    const v=b===z?1:Math.max(0,Math.min(1,((b<z?300:-2)-b)/(z-b)));
    let first=project(a+(x-a)*u+offset,b+(z-b)*u),last=project(a+(x-a)*v+offset,b+(z-b)*v);
    if(!pen||u>0)ctx.moveTo(first[0],first[1]);ctx.lineTo(last[0],last[1]);pen=v===1
  }
  ctx.stroke();ctx.setLineDash([])
}
function car(x,z,ego){
  if(!(z>=0&&z<150&&Math.abs(x)<24))return;
  let [cx,cy,k]=project(x,z),w=Math.max(6,k*1.84),h=w*(overhead?2.1:.77);
  function shape(points,color){
    ctx.fillStyle=color;ctx.beginPath();for(let [a,b] of points)ctx.lineTo(cx+a*w,cy+b*h);ctx.closePath();ctx.fill();
  }
  shape([[-.51,.04],[-.56,-.44],[-.32,-1],[.32,-1],[.56,-.44],[.51,.04]],ego?'#e6f3ff':'#5cdccf');
  shape([[-.42,-.51],[-.27,-.87],[.27,-.87],[.42,-.51]],'#234456');
  shape([[-.46,-.22],[.46,-.22],[.39,0],[-.39,0]],ego?'#7694b1':'#217881');
  if(ego){ctx.fillStyle='#ff5a67';ctx.fillRect(cx-w*.45,cy-h*.32,w*.9,Math.max(1,h*.06))}
}
function render(now){
  requestAnimationFrame(render);
  if(paused||document.hidden||now-frameAt<32)return;frameAt=now;
  if(W!==innerWidth||H!==innerHeight){
    W=innerWidth;H=innerHeight;let d=Math.min(2,devicePixelRatio);cv.width=W*d;cv.height=H*d;ctx.setTransform(d,0,0,d,0,0)
  }
  if(now-statsAt>200||!atMap){update(now);atMap=statsAt=now}
  const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#112638');grad.addColorStop(.21,'#243e4b');grad.addColorStop(.48,'#132833');grad.addColorStop(1,'#081420');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
  const {m,r}=view,model=fresh('modelV2',650),radar=fresh('radarState',700);
  for(const line of m.edges)stroke(line,'#405e69',overhead?3:2);
  let path=r?r.path:m.path;
  if(path.length){
    stroke(path,r?'#165794':'#51473c',overhead?15:10);
    stroke(path,r?'#41c4ff':'#ffc86b',4,!r)
  }
  function coords(l){return l.x.map((z,i)=>[l.y[i],z]).filter(([x,z])=>Math.abs(x)<25&&z>=0&&z<150)}
  if(model){
    model.roadEdges.forEach((e,i)=>{if(model.roadEdgeStds[i]<.65)stroke(coords(e),'#739699',2)});
    model.laneLines.forEach((l,i)=>{const p=model.laneLineProbs[i];if(p>.38)stroke(coords(l),'rgba(240,253,255,'+Math.min(1,p)+')',i===1||i===2?3:1.5)});
  }
  if(radar){
    const leads=[radar.leadOne,radar.leadTwo,radar.leadLeft,radar.leadRight,...radar.leadsLeft,...radar.leadsCenter,...radar.leadsRight].filter(a=>a&&a.status&&a.dRel>1&&a.dRel<150).sort((a,b)=>b.dRel-a.dRel);
    const drawn=[];for(const a of leads){
      if(drawn.some(q=>Math.abs(q.dRel-a.dRel)<2.5&&Math.abs(q.yRel-a.yRel)<1.3))continue;
      drawn.push(a);car(-a.yRel,a.dRel,false)
    }
  }
  car(0,0,true);
}
requestAnimationFrame(render);
