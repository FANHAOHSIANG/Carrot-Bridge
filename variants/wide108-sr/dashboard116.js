// Independent heading-up map. Render the current route only, never a guessed
// continuation or a global fit of a short C4 navigation fragment.
const dashboard116=(()=>{
 // vLead is the estimated absolute lead speed in m/s. Never show a closing rate as speed.
 function leadReadout121(lead,car){
   if(!lead?.status||!Number.isFinite(lead.dRel)||lead.dRel<=0||lead.dRel>=250)return ['—','—'];
   const validCar=car&&car.canValid!==false&&!car.canTimeout&&Number.isFinite(car.vEgo)&&car.vEgo>=0;
   const speed=Number.isFinite(lead.vLead)?lead.vLead:
     validCar&&Number.isFinite(lead.vRel)?car.vEgo+lead.vRel:NaN;
   return [speed>=-.5&&speed<=90?Math.round(Math.max(0,speed)*3.6)+' km/h':'—',
     (lead.dRel<1?lead.dRel.toFixed(1):Math.round(lead.dRel))+' m']
 }
 const body=document.body,bird=el('map116'),panel=el('drivePanel116'),divider=el('divider116');
 let whole=false,shape='',nextMap=0,nextStatus=0,oldRoute,oldHeld=false,expires=0,flash='',split=0;
 let turn='',lastDistance=null,lastSource,lastRamp;
 const ratio=()=>Math.max(25,Math.min(50,Number(srPrefs.split116)||35));
 const text=(name,s)=>{const v=el(name);if(v.textContent!==String(s))v.textContent=s};
 const prefs=()=>{write113();shape='';nextMap=nextStatus=atMap=0};
 const mirror=()=>srPrefs.mirror116===true;
 let dual=false;
 const showMap=()=>!dual&&srPrefs.map116!==false;
 const perspective=()=>srPrefs.perspective126!==false;
 function angle126(tilted){
   srPrefs.perspective126=tilted;
   srPrefs.map116=true;whole=false;
   if(tilted&&available())srPrefs.googleMap116=true;
   hideNative();prefs();controls()
 }
 el('satellite126').onclick=()=>angle126(true);
 el('flat126').onclick=()=>angle126(false);
 window.srDual122=(cast,multi)=>{
   dual=!!(cast||multi);window.dualVisible122=dual;
   if(!dual)sr108.cancel122();
   shape='';whole=false;nextMap=atMap=0;
   hideNative();el('dual122').textContent=dual?'右側地圖':'雙導航';
   el('splitMaps122').hidden=dual||!window.Dual122?.open;
   controls()
 };
 const enabled=k=>srPrefs[k]!==false;
 function controls(){
   for(const [id,k,label] of [['toggleMap116','map116','導航圖'],['notify116','notice116','通知'],
                    ['sense116','vision116','自動辨識'],['depth116','depth116','空間取樣'],['bsmOpt116','bsm116','盲點光']]){
     const on=k==='map116'?showMap():enabled(k);
     el(id).setAttribute('aria-pressed',String(on));
     text(id,label+'　'+(on?'開':'關'))
   }
   el('satellite126').setAttribute('aria-pressed',String(perspective()));
   el('flat126').setAttribute('aria-pressed',String(!perspective()));
   text('viewState126',dual?'外部 Google Maps 的視角由該 App 控制。':!perspective()?'平面俯視 · 車頭朝上':srPrefs.googleMap116&&available()?'Google 衛星與路名 · 車頭朝上':'離線斜俯視 · '+(available()?'點衛星斜俯視切換底圖':'在圖源設定 Google 金鑰即可使用衛星影像'));
   const audio=srPrefs.voice116===true;
   text('cameraOpt116','測速提醒　'+(enabled('camAlert116')?'開':'關'));
   text('voiceOpt116','語音補播　'+(audio?'開':'關'));
   el('cameraOpt116').setAttribute('aria-pressed',String(enabled('camAlert116')));
   el('voiceOpt116').setAttribute('aria-pressed',String(audio));
   el('voiceOpt116').disabled=!enabled('camAlert116');
   el('depth116').disabled=!enabled('vision116');
   el('ratio116').value=ratio();text('percent116',ratio()+'%');
   divider.setAttribute('aria-valuenow',ratio());
   el('ratio116').disabled=!showMap();
   text('detail116',dual?'拖曳中線調整寬度。P 檔保留 SR 畫面，收合右側即可查看停車地圖。':el('vision116').textContent.includes('視覺未開')?'請在 C4 開啟鏡頭辨識權限，不必打開預覽。':innerWidth<820||innerHeight<310?'雙畫面適用於寬度 820、高度 310 以上的橫向螢幕。':
      '拖曳分隔線調整比例。配對後開啟 SR 自動辨識，關閉後記住選擇。前鏡頭預覽獨立。')
 }
 function tray(open){
   panel.hidden=!open;el('tray116').setAttribute('aria-expanded',String(open));if(open)controls()
 }
 for(const [id,key] of [['toggleMap116','map116'],['notify116','notice116'],['sense116','vision116'],['depth116','depth116'],['bsmOpt116','bsm116']]){
   el(id).onclick=()=>{
     srPrefs[key]=!enabled(key);
     if(key==='vision116'||key==='depth116')perception116.clear();
     if(key==='map116')whole=false;
     if(!enabled('notice116')){el('toast116').hidden=true;el('watch106').hidden=true;expires=0}
     prefs();controls()
   }
 }
 el('cameraOpt116').onclick=()=>{srPrefs.camAlert116=!enabled('camAlert116');speedAlerts116.stop();prefs();controls()};
 el('voiceOpt116').onclick=()=>{srPrefs.voice116=srPrefs.voice116!==true;speedAlerts116.stop();prefs();controls()};
 el('mirror116').onclick=()=>{srPrefs.mirror116=!mirror();prefs()};
 el('tray116').onclick=()=>tray(panel.hidden);el('done116').onclick=()=>tray(false);
 document.addEventListener('pointerdown',e=>{if(!panel.contains(e.target)&&!el('tray116').contains(e.target))tray(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')tray(false)});
 const picker=el('picker116');
 let nativeOn=false,nativeNext=0;
 const available=()=>{try{return !!window.GooglePanel116?.available?.()}catch(_){return false}};
 function hideNative(){
   if(nativeOn)window.GooglePanel116?.hide();
   body.classList.remove('native116');nativeOn=false;nativeNext=0;body.classList.remove('nativeReady120');
   if(loadingMap){loadingMap=false;mapReport()}
 }
 function keyState(){
   return window.GooglePanel116?.keyState?.()||(available()?'stored':'unsupported')
 }
 let mapLoaded=0,mapFault=false,loadingMap=false;
 function mapReport(){
   const state=keyState(),stamp=mapLoaded?new Date(mapLoaded).toTimeString().slice(0,5):'';
   let msg=({empty:'尚未設定金鑰',restart:'換過金鑰，請完整關閉並重開 App',unsupported:'此版本不支援',error:'初始化失敗，請檢查金鑰'})[state];
   if(!msg)msg=mapFault?'地圖未載入，請檢查網路、金鑰與授權':loadingMap?'載入地圖中…':
     stamp?'地圖最近載入成功 '+stamp:'已儲存，請選「Google 內嵌地圖」確認載入';
   const tone=mapFault||state==='error'||state==='restart'?'warn':stamp&&!loadingMap&&available()?'ok':'idle';
   for(const id of ['googleState119','providerNote116']){
     text(id,'Google · '+msg);
     el(id).dataset.tone=tone
   }
 }
 window.srMapLoaded119=()=>{
   if(!nativeOn||!available())return;
   body.classList.add('nativeReady120');mapLoaded=Date.now();mapFault=loadingMap=false;mapReport()
 };
 function refreshSource(){
   const state=keyState(),ready=available(),google=ready&&srPrefs.googleMap116===true;
   el('embedded116').disabled=!ready;
   el('embedded116').setAttribute('aria-pressed',String(google));
   el('localMap116').setAttribute('aria-pressed',String(!google));
   const settings=typeof window.GooglePanel116?.editKey==='function'&&state!=='unsupported';
   el('keyInfo116').disabled=!settings;
   el('searchKey116').disabled=!settings;
   text('keyLabel116',({empty:'尚未設定',restart:'請重新啟動',error:'請檢查金鑰',unsupported:'此版本不支援'})[state]||'已儲存');
   mapReport()
 }
 function chooseSource(){
   hideNative();refreshSource();picker.hidden=false;sr108.refresh()
 }
 el('openSource119').onclick=()=>{el('close104').click();chooseSource()};
 el('refresh119').onclick=()=>{refreshSource();sr108.refresh()};
 window.srKeyChanged116=()=>{
   if(keyState()!=='active'){mapLoaded=0;mapFault=false}
   if(!available()&&srPrefs.googleMap116===true){
     srPrefs.googleMap116=false;hideNative();prefs()
   }
   refreshSource()
 };
 function editKey(){
   mapLoaded=0;mapFault=false;hideNative();
   window.GooglePanel116?.editKey?.()
 }
 el('keyInfo116').onclick=el('searchKey116').onclick=editKey;
 refreshSource();
 function provider(value){
   srPrefs.googleMap116=value;whole=false;parkFit119=false;picker.hidden=true;hideNative();prefs()
 }
 window.srMapFailed116=()=>{
   mapLoaded=0;loadingMap=false;mapFault=true;
   provider(false);refreshSource();
   if(position107)parkNotice119('Google 地圖未載入，已切回離線圖');
   notify(keyState()==='restart'?'金鑰已更換，請完整關閉 App 再開啟':'Google 地圖無法載入，已切回離線圖',clock())
 };
 el('birdFind121').onclick=()=>{
   hideNative();el('dest104').click();
   el('panel104').classList.toggle('side121',!mirror());
   el('query104').focus();el('query104').select()
 };
 el('source116').onclick=()=>chooseSource();
 el('embedded116').onclick=()=>{if(available()){srPrefs.map116=true;provider(true)}};
 el('localMap116').onclick=()=>{srPrefs.map116=true;provider(false)};
 el('closePicker116').onclick=()=>picker.hidden=true;
 picker.onclick=e=>{if(e.target===picker)picker.hidden=true};
 for(const [key,id] of [['openGoogle116','google116'],['import116','paste116']]){
   el(key).onclick=()=>{
     picker.hidden=true;el('dest104').click();
     if(id==='google116')el('query104').value='';
     el(id).click()
   }
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hideNative()});
 function sendNative119(data){
   if(!nativeOn){loadingMap=true;mapFault=false;mapReport()}
   body.classList.add('native116');nativeOn=true;nativeNext=clock()+300;
   // Normalized visible controls: route map gestures only outside these rectangles.
   const controls=[];
   for(const node of document.querySelectorAll('button,#title,#divider116,#after,footer,#copied119')){
     const b=node.getBoundingClientRect();
     if(!b.width||!b.height||b.right<0||b.left>=innerWidth||b.top>=innerHeight||b.bottom<0)continue;
     controls.push([b.left/innerWidth,b.top/innerHeight,b.right/innerWidth,b.bottom/innerHeight].map(v=>+v.toFixed(5)))
   }
   const dock=el(data.park?'park107':'navControls116').getBoundingClientRect();
   GooglePanel116.update(JSON.stringify({...data,controls,inset:Math.min(.31,1-(dock.top-6)/innerHeight),dark:!light}))
 }
 function parkMap119(){
   const q=position107?.q;
   if(dual||!srPrefs.googleMap116||parkFit119||!q||!el('settings').hidden||!el('front116').hidden||
      !el('appNotice116').hidden||!picker.hidden||!panel.hidden||!el('panel104').hidden||
      document.hidden||demo||paused||!available())return hideNative();
   if(nativeOn&&clock()<nativeNext&&clock()>=nativeNext-300)return;
   const path=[],start=sr108.active?.index||0;
   if(parkRoute119)for(let i=start;i<parkRoute119.length&&path.length<100;i++){
     const p=parkRoute119[i];path.push([p[1],p[0]])
   }
   sendNative119({park:true,uncertain:!!q.last||q.accuracy>25,lastFix:!!q.last,accuracy:q.accuracy,
      center:center119,zoom,x:0,y:0,w:1,h:1,lat:q.lat,lon:q.lon,bearing:bearing116(q)??0,path})
 }
 function nativeMap(pos,course,path,full,c,s){
   if(dual||srPrefs.googleMap116!==true||!el('front116').hidden||!el('appNotice116').hidden||!el('settings').hidden||full||!picker.hidden||!panel.hidden||!el('panel104').hidden||
     !available()||document.hidden||demo||paused||!pos||course==null)return hideNative();
   const now=clock();
   if(nativeOn&&now>=nativeNext-300&&now<nativeNext)return;
   const b=bird.getBoundingClientRect();
   if(b.width<176)return hideNative();
   const line=[],mx=111320*Math.cos(pos.lat*rad);
   const tilted=perspective(),speed=Number.isFinite(pos.speed)?Math.max(0,Math.min(50,pos.speed)):0;
   for(const [x,z] of path){
     if(line.length>=100||Math.hypot(x,z)>1800)break;
     line.push([pos.lat+(z*c-x*s)/110900,pos.lon+(x*c+z*s)/mx])
   }
   sendNative119({x:b.left/innerWidth,y:0,w:b.width/innerWidth,h:1,
     lat:pos.lat,lon:pos.lon,bearing:course,path:line,tilted126:tilted,speed126:speed,held126:!!view.r?.held})
 }
 el('hide116').onclick=()=>el('toggleMap116').click();
 el('fit116').onclick=()=>{
   if(showPark107()){
     if(parkFit119)recenter108();else if(parkRoute119){parkFit119=true;clearTimeout(return108);hideNative()}
     atMap=0;return
   }
   whole=!whole;nextMap=0
 };
 function resize(val){
   srPrefs.split116=Math.round(Math.max(25,Math.min(50,val)));
   shape='';nextMap=0;controls()
 }
 el('ratio116').oninput=e=>resize(+e.target.value);el('ratio116').onchange=prefs;
 divider.onpointerdown=e=>{divider.setPointerCapture(e.pointerId);e.preventDefault()};
 divider.onpointermove=e=>{
   if(!divider.hasPointerCapture(e.pointerId))return;
   resize(100*(mirror()?e.clientX:innerWidth-e.clientX)/innerWidth)
 };
 divider.onlostpointercapture=prefs;
 divider.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.key)){resize(ratio()+((e.key==='ArrowLeft')!==mirror()?1:-1));prefs()}
 };
 el('toast116').onclick=()=>{expires=0;el('toast116').hidden=true};
 function notify(msg,now){
   if(!enabled('notice116'))return;
   flash=msg;expires=now+3000
 }
 function blindEdges(){
   const age=clock()-frames.carState?.ts;
   const car=!demo&&!paused&&!document.hidden&&!position107&&enabled('bsm116')&&
     age>=0&&age<350&&frames.carState.x;
   const active=car&&car.canValid!==false&&!car.canTimeout&&['drive','sport','low','manumatic','eco'].includes(car.gearShifter);
   el('bsmL116').classList.toggle('on',!!active&&car.leftBlindspot===true);
   el('bsmR116').classList.toggle('on',!!active&&car.rightBlindspot===true)
 }
 document.addEventListener('visibilitychange',blindEdges);
 function layout(){
   blindEdges();
   const selected=srPrefs.review116&&perception116.selected(clock());
   const ramp=srPrefs.review116&&(sr108.active?sr108.active.session?.review?.()?.shadow?.rampPreview:
     perception116.ramp(clock()));
   if(selected!==lastSource||lastRamp!==ramp){
     lastSource=selected;lastRamp=ramp;
     sr108.caption()
   }
   const park=showPark107(),drive=!demo&&!park;
   split=drive&&showMap()&&innerWidth>=820&&innerHeight>=310?Math.round(innerWidth*ratio()/100):0;
   body.classList.toggle('perspective126',!!split&&perspective()&&!whole);
   const width=innerWidth-split;
   const k=[width,innerHeight,split,drive,mirror(),light].join('/');
   if(k!==shape){
     shape=k;nextMap=nextStatus=0;
     hideNative();
     if(!park&&!split&&innerWidth<820)picker.hidden=true;
     const dock=el('navControls116'),parent=park?el('park107'):body;
     if(dock.parentElement!==parent)parent.appendChild(dock);
     body.classList.toggle('drive116',drive);
     body.classList.toggle('split116',!!split);
     body.classList.toggle('narrow116',width<790);
     body.classList.toggle('mini116',width<530);
     body.classList.toggle('mirror116',mirror());
     body.style.setProperty('--birdW',split+'px');
     body.style.setProperty('--driveW',width+'px');
     body.style.setProperty('--dx',(mirror()?split:0)+'px');
     if(!drive){
       if(demo||innerWidth<820)tray(false);
       perception116.clear();perception116.status({});expires=0;oldHeld=false
     }
     if(split){
       const d=srLight()?1:Math.min(2,devicePixelRatio);
       bird.width=Math.round(split*d);bird.height=Math.round(innerHeight*d);
       bird.getContext('2d').setTransform(d,0,0,d,0,0)
     }
   }
   if(split){
     const top=Math.round(el('title').getBoundingClientRect().bottom)+8;
     if(el('birdFind121').style.top!==top+'px')el('birdFind121').style.top=top+'px'
   }
   if(park){fusion125.release();parkMap119()}
   return width
 }
 function gauges116(p,radar,now){
   const car=fresh('carState',500),n=fresh('carrotNavi',1450);
   const s=n?.connected&&n.speed;
   const sign=p.meters?p.meters.limit:s?.roadLimitValid?s.roadLimitKph:null;
   const limit=Number.isFinite(sign)&&sign>=10&&sign<=200?Math.round(sign):null;
   el('limit').hidden=!limit;text('limit',limit||'');
   const source=car&&car.canValid!==false&&!car.canTimeout&&p.meters?.steer;
   const mode=({model:'MODEL',lane:'LANE',parallax:'PARALLAX',centering:'置中',off:'待命'})[source];
   const known=typeof mode==='string';
   el('mode116').hidden=!known;
   el('mode116').dataset.idle=source==='off'?'1':'0';
   text('mode116',known?mode:'');
   const setting=p.meters?p.meters.set:car?.vCruiseCluster;
   const good=car&&setting>0&&setting<255;
   text('set116',good?Math.round(setting):'—');
   el('cruise116').classList.toggle('active',!!good&&p.meters?.active===true);
   const values=leadReadout121(radar?.leadOne,car);
   ['leadSpeed121','lead116'].forEach((id,i)=>{
     text(id,values[i]);el(id).toggleAttribute('data-empty',values[i]==='—')
   });
   text('gap116',car&&[1,2,3,4].includes(p.meters?.gap)?p.meters.gap:'—');
   const nav=view.nav;
   if(!nav)return;
   const c4=view.r&&!sr108.active?n?.route:null;
   const sec=nav.seconds>0?nav.seconds:c4?.remainingTimeSec;
   const min=sec>0&&sec<=172800?Math.ceil(sec/60):0;
   const eta=min?new Date(Date.now()+sec*1000):null;
   text('eta',eta?[eta.getHours(),eta.getMinutes()].map(x=>String(x).padStart(2,'0')).join(':'):'—');
   text('time116',min?(min>=60?Math.floor(min/60)+' 時 '+min%60:min)+' 分':'—');
   text('remainTime','剩餘里程');
   text('distance',Number.isFinite(nav.remaining)&&nav.remaining>=0?(nav.remaining/1000).toFixed(nav.remaining<1000?2:1)+' km':'—')
 }
 function frame(now,p,radar){
   speedAlerts116.tick(now,p);
   if(!body.classList.contains('drive116'))return;
   if(now>=nextStatus||now===atMap){
     nextStatus=now+90;gauges116(p,radar,now);
     const key=view.nav&&(sr108.key||view.nav.gen||'route');
     const nav=view.nav,step=nav?[key,nav.icon,nav.action,nav.next,nav.seg].join('/'):'';
     const meters=nav?.distance,action=nav?.action||direction(nav?.icon);
     if(step===turn&&Number.isFinite(lastDistance)&&meters>=0&&view.r&&!view.r.held&&
        action&&action!=='直行'&&[50,200].some(d=>lastDistance>d&&meters<=d))
       notify('前方 '+distance(meters)+' '+action,now);
     turn=step;lastDistance=meters;
     if(key&&oldRoute!==key)notify(sr108.active?.resumed119?'已接續原目的地導航':'開始導航',now);
     if(view.r?.held&&!oldHeld)notify('等待路線更新',now);
     if(oldHeld&&view.r&&!view.r.held)notify('路線已更新',now);
     if(oldRoute&&!key){whole=false;notify(sr108.pending?'接續導航中…':'導航已暫停或結束',now)}
     oldRoute=key;oldHeld=!!view.r?.held;
     if(expireNotice(now))el('toast116').hidden=true;
     else{text('toast116',flash+'  ×');el('toast116').hidden=false}
   }
   perception116.status(p);
   if(split&&(now>=nextMap||view.r!==latestRoute)){
     nextMap=now+180;latestRoute=view.r;drawMap()
   }
 }
 function expireNotice(now){return !enabled('notice116')||now>=expires}
 let latestRoute=null;
 function drawMap(){
   const m=bird.getContext('2d'),w=split,h=innerHeight;
   const color=(a,b)=>light?a:b;
   m.fillStyle=color('#e3e9eb','#152c42');m.fillRect(0,0,w,h);
   m.font='600 13px system-ui';m.textAlign='center';m.textBaseline='middle';
   const f=view.fix;
   const pos=f||view.rest116?.point;
   const routed=!!(view.nav&&view.r);
   el('fit116').hidden=!routed;
   const course=bearing116(pos);
   if(!pos||course==null){
     hideNative();
     m.fillStyle=color('#446078','#cee3f8');m.fillText('等待行進方向與定位',w/2,h/2);return
   }
   const a=course*rad,c=Math.cos(a),s=Math.sin(a);
   const metres=local({...pos,heading:course});
   const active=sr108.active;
   const path=[];
   if(routed){
     if(active&&sr108.key){
       // Begin both maps at the same projected foot, not a vertex behind the vehicle.
       const start=view.r?.index??active.index;
       const end=active.path.length-1,step=Math.max(1,Math.ceil((end-start)/3000));
       if(view.r?.path.length)path.push(view.r.path[0]);
       for(let i=start+(view.r?1:0);i<end;i+=step)path.push(metres(active.path[i]));
       path.push(metres(active.path[end]))
     }else for(const [x,z] of view.r.path)path.push([x,z]) // already in vehicle coordinates
   }
   const full=whole&&path.length>1;
   nativeMap(pos,course,path,full,c,s);
   text('fit116',full?'回到位置':active?'路線全覽':'前方路線');
   let u=w/2,v=h*.61,k=Math.min(w/240,h/310);
   if(full){
     const xs=path.map(p=>p[0]),ys=path.map(p=>p[1]);
     const l=Math.min(0,...xs),r=Math.max(0,...xs),b=Math.min(0,...ys),t=Math.max(0,...ys);
     const top=h>410?127:91,base=h-95;
     k=Math.min((w-90)/Math.max(60,r-l),(base-top)/Math.max(60,t-b));
     u=w/2-(l+r)*k/2;v=(top+base)/2+(b+t)*k/2
   }
   const tilted=perspective()&&!full;
   if(tilted){
     v=Math.min(h*.77,h-95);
     k=Math.min(w/185,h/246)/(1+Math.min(45,Math.max(0,pos.speed||0))*.019)
   }
   const screen=([x,y])=>{
     if(!tilted)return [u+x*k,v-y*k];
     const d=Math.max(.18,1+y*k/(.99*h));
     return [u+x*k/d,v-y*k*.81/d]
   },coords=p=>screen(metres(p));
   const line=(q,col,width)=>{m.strokeStyle=col;m.lineWidth=width;m.stroke(q)};
   const circle=(x,y,size,col)=>{m.beginPath();m.arc(x,y,size,0,Math.PI*2);m.fillStyle=col;m.fill()};
   m.lineJoin='round';m.lineCap='round';
   const buckets=[new Path2D(),new Path2D(),new Path2D()],names=[];
   if(k>.07){
     if(k>.6){
       m.fillStyle=color('#d3dddf','#213d54');
       for(const obj of nearby3d){
         if(obj.kind===4||obj.kind>5||obj.ring.length<3)continue;
         const [x,y]=coords(obj.center);
         if(x< -60||x>w+60||y< -60||y>h+60)continue;
         m.beginPath();for(const p of obj.ring)m.lineTo(...coords(p));m.closePath();m.fill()
       }
     }
     for(const row of rows){
       const pts=row[6];if(!pts||pts.length<2)continue;
       const name=row[1]?.[0]||'',rank=Math.max(...(row[9]||[0]))>=2?2:name?1:0;
       if(!rank&&k<.35)continue;
       let prev=coords(pts[0]),best=null;
       for(let i=1;i<pts.length;i++){
         const [x,y]=prev;prev=coords(pts[i]);const [x1,y1]=prev;
         if(Math.max(x,x1)<-10||Math.min(x,x1)>w+10||Math.max(y,y1)<-10||Math.min(y,y1)>h+10)continue;
         buckets[rank].moveTo(x,y);buckets[rank].lineTo(x1,y1);
         if(!name||name.length>16)continue;
         const dx=x1-x,dy=y1-y,len=Math.hypot(dx,dy);
         if(len<5)continue;
         const pos=Math.max(.12,Math.min(.88,((.5*w-x)*dx+(.47*h-y)*dy)/(len*len)));
         const a=x+pos*dx,b=y+pos*dy;
         if(a<48||a>w-48||b<98||b>h-93||Math.hypot(a-u,b-v)<36)continue;
         if(!best||best.len<len)best={a,b,len,name,rank,ang:Math.atan2(dy,dx)+(dx<0?Math.PI:0)}
       }
       if(best)names.push(best)
     }
     for(const outline of [true,false])for(let i=0;i<3;i++){
       const width=Math.max(2,Math.min(16,[3,5,7][i]*k));
       line(buckets[i],outline?color('#bdccd0','#0c2033'):i===2?color('#ffdc93','#ac8050'):color('#fff','#405d78'),outline?width+2:width)
     }
   }
   if(path.length>1){
     const q=new Path2D();
     for(const p of path)q.lineTo(...screen(p));
     line(q,tilted?'#211453':'#085ab8',full?7:tilted?12:10);
     if(tilted)line(q,'#bab8ff',9);
     line(q,view.r?.held?'#82adcb':tilted?'#5934ec':'#3ccaff',full?4:6);
     if(active){
       const [x,y]=screen(path.at(-1));circle(x,y,9,'white');circle(x,y,6,'#ed4760')
     }
   }
   // At regional zoom the local road cache only covers the car. Annotate
   // the actual route with spaced manoeuvres instead of extrapolating roads.
   if(full&&active&&k<.35){
     const stops=[],labels=new Set();
     for(const step of active.steps){
       const name=step.road;
       if(!name||name.length>14||labels.has(name)||step.at<=active.index)continue;
       const [x,y]=coords(active.path[step.at]),size=m.measureText(name).width+14;
       if(size>w-24||Math.hypot(x-u,y-v)<40)continue;
       const tx=Math.max(size/2+10,Math.min(w-size/2-10,x));
       const ty=[y-25,y+25].find(t=>t>=Math.min(h*.32,126)&&t<h-92&&
         !stops.some(p=>Math.abs(p.x-tx)<(p.size+size)*.5+9&&Math.abs(p.y-t)<31));
       if(ty==null)continue;
       circle(x,y,4,'#fafdff');circle(x,y,2,'#087beb');
       stops.push({x:tx,y:ty,size});labels.add(name);
       m.fillStyle=color('#ffffffec','#0b2136eb');m.fillRect(tx-size/2,ty-12,size,24);
       m.fillStyle=color('#174264','#d2edff');m.fillText(name,tx,ty);
       if(stops.length===4)break
     }
   }
   const used=[];
   for(const p of names.sort((a,b)=>b.rank-a.rank||b.len-a.len)){
     if(full&&active&&k<.35)break;
     if(used.length>=9)break;
     if(used.some(t=>t.name===p.name||Math.hypot(p.a-t.a,p.b-t.b)<85))continue;
     used.push(p);m.save();m.translate(p.a,p.b);m.rotate(p.ang);
     m.lineWidth=3;m.strokeStyle=color('#ffffffef','#132b42');m.fillStyle=color('#405467','#e0edf9');
     m.strokeText(p.name,0,0);m.fillText(p.name,0,0);m.restore()
   }
   circle(u,v,Math.max(23,Math.min(55,pos.accuracy*k)),'#4dbeff33');
   if(tilted){
     m.save();m.translate(u,v);m.shadowColor='#08162ccc';m.shadowBlur=5;m.shadowOffsetY=3;
     m.beginPath();m.roundRect(-11,-21,22,41,6);m.fillStyle='#f5fcff';m.fill();
     m.shadowBlur=0;m.shadowOffsetY=0;m.lineWidth=1.5;m.strokeStyle='#5a6c7c';m.stroke();
     m.fillStyle='#153a55';m.beginPath();m.roundRect(-9,-13,18,24,3);m.fill();
     m.fillStyle='white';m.fillRect(-7,-5,14,11);
     m.fillStyle='#de3043';m.fillRect(-10,14,6,3);m.fillRect(4,14,6,3);m.restore()
   }else{
   circle(u,v,16,'#fff');circle(u,v,13.5,'#087bea');
   {m.save();m.translate(u,v);m.beginPath();m.moveTo(0,-10);m.lineTo(8,8);m.lineTo(0,4);m.lineTo(-8,8);m.closePath();m.fillStyle='white';m.fill();m.restore()}
   }
   const scale=[5,10,20,50,100,200,500,1000,2000,5000,10000,20000,50000].find(x=>x*k>=42);
   m.fillStyle=color('#3c5060','#deefff');
   if(!tilted&&scale&&scale*k<w*.42){
     const start=mirror()?w-17-scale*k:17;
     m.fillRect(start,h-52,scale*k,2);m.textAlign=mirror()?'right':'left';
     m.fillText(scale>=1000?scale/1000+' km':scale+' m',mirror()?w-17:start,h-65)
   }
   const north=mirror()?w-29:29;
   circle(north,32,17,'#112339df');m.textAlign='center';m.fillStyle='#f0fbff';m.fillText('N',north,34);
   circle(north-14*s,32-14*c,3,'#fa6774')
 }
 controls();
 return {leadReadout121,layout,frame,notify}
})();
