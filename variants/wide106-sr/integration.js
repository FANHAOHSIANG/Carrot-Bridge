const lane105=makeLaneDisplay();
let received105=-Infinity;
function laneStatus105(){
 const x=lane105.info(clock());
 if(srPrefs.stable===false)return '原始 C4 車道';
 if(!x.active)return '車道穩定 · 等待 C4';
 return '車道穩定 · '+x.quality+' 條線 · '+(x.width?x.width.toFixed(2)+' m':'寬度未定')+
   (x.total?' · '+x.source+' 推估 '+(x.slot==null?'?':x.slot+1)+' / '+x.total:' · 車道數未定')+
   (x.event?' · '+x.event:'')
}
function filtered105(model,radar,now){
 const badge=el('badge105');
 if(demo||srPrefs.stable===false||!model){
   lane105.clear();badge.hidden=true;return model
 }
 const car=fresh('carState',700),c=fresh('carrotNavi',1300),nav=now-autoAt<4200?auto:null;
 const matchNav=c?.connected&&c.navigationStatus?.guidanceActive&&!c.navigationStatus.offRoute&&
   (!nav?.road||norm(c.vehicle?.roadName)===norm(nav.road));
 const nearTurn=nav&&nav.distance>=0&&nav.distance<38;
 const frame=frames.modelV2;
 const context={
   gen:nav?.gen??-1,
   nav:nav&&now-received105<2300&&lanes&&!lanes.includes('?')?lanes.length:0,
   c4:matchNav&&c.laneCurrent?.present&&c.laneCurrent.visible?c.laneCurrent.count:0,
   junction:nearTurn||!!(matchNav&&c.crossroad?.visible&&c.crossroad.distanceM>=0&&c.crossroad.distanceM<45),
   osm:view.m?.align?.count||0,
   speed:car?.vEgo??view.fix?.speed??0,
   reverse:['reverse','park'].includes(car?.gearShifter),
   neighbors:radar?[radar.leadLeft,radar.leadRight,...(radar.leadsLeft||[]),...(radar.leadsRight||[])]:[]
 };
 const result=lane105.render(model,frame?.changed??frame?.ts,now,context);
 const info=lane105.info(now);
 const show=!!info.total&&!context.junction&&!!info.quality;
 if(show){
   const text='估 '+(info.slot==null?'?':info.slot+1)+' / '+info.total+' 線';
   if(badge.textContent!==text)badge.textContent=text
 }
 if(badge.hidden===show)badge.hidden=!show;
 return result
}
function laneToggle105(){
 el('toggle105').textContent=srPrefs.stable===false?'車道穩定 關':'車道穩定 開';
 el('info105').textContent=laneStatus105()
}
el('toggle105').onclick=()=>{
 srPrefs.stable=srPrefs.stable===false;lane105.clear();laneToggle105();
 if(window.Places)Places.save(JSON.stringify(srPrefs))
};
el('dest104').addEventListener('click',laneToggle105);
laneToggle105();
