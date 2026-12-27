'use strict';
const rad=Math.PI/180, hypot=Math.hypot;
function unpack(buf){
  if(buf.byteLength>1048576)throw Error('size');
  const data=new DataView(buf); let p=0,end=data.byteLength;
  function take(n){if(p+n>end)throw Error('short');p+=n;return p-n}
  const u8=()=>data.getUint8(take(1)), u16=()=>data.getUint16(take(2),true),
    i16=()=>data.getInt16(take(2),true),u32=()=>data.getUint32(take(4),true),
    float=()=>data.getFloat32(take(4),true),real=()=>data.getFloat64(take(8),true);
  function array(n,f){if(n>1024)throw Error('count');return Array.from({length:n},()=>f())}
  function record(fields){let x={};for(let [k,t] of fields)x[k]=read(t);return x}
  function read(t){
    if(Array.isArray(t))return t[0]==='struct'?record(t[1]):array(u8(),()=>record(t[1]));
    switch(t){
      case 'u8':return u8();
      case 'bool':return !!u8();
      case 'u16':return u16();
      case 'i16':return i16();
      case 'u32':return u32();
      case 'i32':return data.getInt32(take(4),true);
      case 'u64':return u32()+u32()*4294967296;
      case 'f32':return float();
      case 'f64':return real();
      case 'text':{let n=u16();return new TextDecoder().decode(new Uint8Array(buf,take(n),n))}
      case 'coord_list':{let n=u8();if(!n)return [];
        let y=real(),x=real();return [[x,y],...array(n-1,()=>{let dy=float();return [x+float(),y+dy]})]}
      case 'i16_list':return array(u16(),i16);
      case 'i16_mm_list':return array(u16(),()=>i16()/1000);
      case 'i16_cm_list':return array(u16(),()=>i16()/100);
      case 'u16_cm_list':return array(u16(),()=>u16()/100);
      case 'f32_first_list':case 'f32_list':return array(u16(),float);
      default:throw Error('type')
    }
  }
  function frame(){
    if(u32()!==0x31535643)throw Error('magic');
    const tag=schema[u8()];u8();let seq=u16();
    if(!tag)throw Error('service');
    const [name,fields]=tag, x={};
    for(const [k,t] of fields){
      if(p===end&&((name==='modelV2'&&x.leadsV3)||(name==='radarState'&&x.leadsRight)))break;
      x[k]=read(t);
    }
    p=end;return {name,seq,x}
  }
  if(data.getUint32(0,true)!==0x31425643)return [frame()];
  p=4;let n=u16(),frames=[];
  if(n>256)throw Error('batch');
  while(n--){const len=u32();end=p+len;if(len<8||end>buf.byteLength)throw Error('length');frames.push(frame());end=buf.byteLength}
  if(p!==end)throw Error('tail');
  return frames;
}
function local(fix){
  const a=fix.heading*rad,s=Math.sin(a),c=Math.cos(a),mx=111320*Math.cos(fix.lat*rad);
  return pt=>{let e=(pt[0]-fix.lon)*mx,n=(pt[1]-fix.lat)*110900;return [e*c-n*s,e*s+n*c]};
}
function near(points,reverse){
  let best=null;
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z, l=hypot(dx,dz);
    if(l<.25||!Number.isFinite(l))continue;
    const dot=dz/l*(reverse?-1:1);
    if(dot<.55)continue;
    const t=Math.min(1,Math.max(0,-(x*dx+z*dz)/(l*l))), foot=[x+t*dx,z+t*dz];
    const distance=hypot(...foot),cost=distance+16*(1-dot);
    if(!best||cost<best.cost)best={i,foot,distance,cost};
  }
  return best;
}
function forward(hit){
  let pts=hit.reverse?hit.pts.slice(0,hit.i).reverse():hit.pts.slice(hit.i);
  return [hit.foot,...pts];
}
function lengthOf(path){let d=0;for(let i=1;i<path.length;i++)d+=hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);return d}
function norm(t){return String(t||'').replace(/台/g,'臺').replace(/[\s\-]/g,'')}
function named(row,name){return !!name&&row[1].some(n=>norm(n)===norm(name))}
function match(rows,fix,nav){
  const convert=local(fix), edges=[],candidates=[],adj=new Map();
  rows.forEach(row=>{
    let pts=row[6].map(convert);if(pts.length<2)return;edges.push(pts);
    for(const reverse of [false,true]){
      if(reverse?row[2]>0:row[2]<0)continue;
      const start=row[reverse?8:7], finish=row[reverse?7:8],edge={row,pts,reverse,finish};
      if(start){if(!adj.has(start))adj.set(start,[]);adj.get(start).push(edge)}
      let h=near(pts,reverse);
      if(h&&h.distance<=Math.min(25,Math.max(12,fix.accuracy+6))){
        h.cost+=nav&&nav.road&&!named(row,nav.road)?8:0;
        candidates.push({...h,...edge});
      }
    }
  });
  candidates.sort((a,b)=>a.cost-b.cost);
  const hit=candidates[0], empty={edges,path:[],reason:'未匹配'};
  if(!hit)return empty;
  if(candidates.some(x=>x!==hit&&x.cost-hit.cost<3&&x.row[3]!==hit.row[3]))return {...empty,reason:'高架／平面不明'};
  const path=forward(hit), visited=new Set([hit.row[0]]);
  let last=hit,reason='路段終點';
  for(let n=0;n<40&&lengthOf(path)<260;n++){
    let before=path.length-2,tail=path[before+1];
    while(before>=0&&hypot(tail[0]-path[before][0],tail[1]-path[before][1])<.3)before--;
    if(before<0)break;
    const angle=Math.atan2(tail[0]-path[before][0],tail[1]-path[before][1]),options=[];
    for(let e of adj.get(last.finish)||[]){
      if(visited.has(e.row[0]))continue;
      let pts=e.reverse?e.pts.slice().reverse():e.pts;
      const start=pts[0],second=pts.find(p=>hypot(p[0]-start[0],p[1]-start[1])>.2);
      if(!second||hypot(start[0]-tail[0],start[1]-tail[1])>3)continue;
      const turn=Math.acos(Math.cos(Math.atan2(second[0]-start[0],second[1]-start[1])-angle))/rad;
      const atTurn=nav&&nav.distance>=0&&Math.abs(nav.distance-lengthOf(path))<25;
      const guided=atTurn&&named(e.row,nav.next);
      if(turn>(guided?118:53))continue;
      let score=turn+(last.row[1].some(v=>named(e.row,v))?0:22)-(guided?150:0);
      options.push({score,pts,e,guided});
    }
    options.sort((a,b)=>a.score-b.score);
    if(!options.length)break;
    if(options.length>1&&options[1].score-options[0].score<16){reason='分岔待確認';break}
    const choice=options[0];
    if(nav&&nav.distance>=0&&Math.abs(nav.distance-lengthOf(path))<20&&nav.next&&norm(nav.next)!==norm(nav.road)&&!choice.guided){reason='路口待確認';break}
    last=choice.e;visited.add(last.row[0]);path.push(...choice.pts.slice(1));
  }
  return {edges,path,distance:hit.distance,road:hit.row[1][0]||'未命名道路',reason};
}
function route(c,fix,nav){
  if(!nav||!c||!c.connected||!c.navigationStatus.guidanceActive||c.navigationStatus.offRoute||
     !c.route.present||!c.navigationStatus.routePresent||c.route.polyline.length<2)return null;
  if(!c.vehicle.present||!nav.road||!named([0,[c.vehicle.roadName]],nav.road))return null;
  if(nav.remaining<0||c.route.remainingDistanceM<=0||Math.abs(nav.remaining-c.route.remainingDistanceM)>100)return null;
  const pts=c.route.polyline.map(local(fix)),h=near(pts,false);
  if(!h||h.distance>22||!pts.every(p=>p.every(Number.isFinite)))return null;
  let path=forward({...h,pts});
  return lengthOf(path)>=30?{path,distance:h.distance}:null;
}
function validIP(s){
  let t=s.split('.');
  return t.length===4&&t.every(x=>/^(0|[1-9][0-9]{0,2})$/.test(x)&&+x<256)&&
    (t[0]==='10'||t[0]==='192'&&t[1]==='168'||t[0]==='172'&&+t[1]>=16&&+t[1]<=31);
}
function goodFix(f){
  return f&&f.lat>=21&&f.lat<=27&&f.lon>=118&&f.lon<=123&&Number.isFinite(f.heading)&&
    f.heading>=0&&f.heading<=360&&f.accuracy>0&&f.accuracy<=28;
}
function c4fix(g,wall){
  if(!g||!g.hasFix||!(Math.abs(wall-g.unixTimestampMillis)<4000)||!(g.speed>1.3)||!(g.bearingAccuracyDeg<40))return null;
  return {lat:g.latitude,lon:g.longitude,heading:g.bearingDeg,accuracy:g.horizontalAccuracy,speed:g.speed};
}
