// Paired display data only. Three independent clocks: cached OBD, individual
// lamp signals and opt-in corner CAN samples. No OBD overlay writes CAN state.
window.srLamps139=(()=>{
 const dlg=el('diag139'),n=k=>el('diag'+k+'139');
 const set=(k,value)=>{const x=n(k),v=String(value??'—');if(x.textContent!==v)x.textContent=v};
 const range=(v,l,h)=>Number.isFinite(v)&&v>=l&&v<=h;
 const int=(v,l,h)=>Number.isSafeInteger(v)&&range(v,l,h);
 const bool=v=>typeof v==='boolean';
 const unit=(v,d=0,s='')=>Number.isFinite(v)?v.toFixed(d)+s:'—';
 const pair=(x,y,d,s)=>Number.isFinite(x)&&Number.isFinite(y)?x.toFixed(d)+' / '+y.toFixed(d)+s:'—';
 const carAt=()=>{
   const c=fresh('carState',650);
   return !demo&&!paused&&c&&c.canValid!==false&&!c.canTimeout?c:null
 };
 const packet=(x,sent,now,max)=>x?.v===1&&typeof x.session==='string'&&/^[a-f0-9]{16}$/.test(x.session)&&
   int(x.tMs,0,Number.MAX_SAFE_INTEGER)&&int(x.ageMs,0,max-1)&&range(now-sent,0,600)&&now-sent+x.ageMs<max;
 let lamps=null,obd=null,corners=null,energy=null;
 function stamp(x,prior,sent) {
   const at=sent-x.ageMs;
   if(prior?.x.session===x.session){
     if(x.tMs<prior.x.tMs)return null;
     if(x.tMs===prior.x.tMs)return {...prior,at:Math.min(at,prior.at)}
   }
   return {x,at}
 }
 function live(row,now,ttl){
   return row&&now>=row.at&&now-row.at<ttl?row.x:null
 }
 function fields(row,now,ttl,keys){
   const x=live(row,now,ttl),v={};
   if(x)for(const [k,limit] of Object.entries(keys)){
     const age=x.ages?.[k];
     if(int(age,x.ageMs,limit-1)&&now-row.at+age-x.ageMs<limit)v[k]=x[k]
   }
   return v
 }
 const lampTTL={dark:850,lightLevel:850,highForward:850,highBackward:850,knob:850,hba:650,lowBeam:650,highBeam:650};
 function rawLights(now){
   const src=fields(lamps,now,850,lampTTL),v={};
   for(const k of ['lowBeam','highBeam','highForward','highBackward','dark'])if(bool(src[k]))v[k]=src[k];
   for(const [k,max] of [['knob',3],['lightLevel',1023],['hba',2]])if(int(src[k],0,max))v[k]=src[k];
   return v
 }
 // Never assign a meaning to a stalk code without an explicit two-position
 // calibration. No mapping is shared with C4. AUTO is not a lamp sensor.
 function calibrated(code){
   const m=srPrefs.knob139;
   if(int(code,0,3)&&int(m?.on,0,3)&&int(m?.off,0,3)&&m.on!==m.off){
     if(code===m.on)return true;
     if(code===m.off)return false
   }
   return null
 }
 function read(now=clock()){
   const a=rawLights(now),high=a.highBeam===true;
   // Even an explicit high-beam OFF does not indicate low-beam OFF.
   const manual=!high&&!bool(a.lowBeam)?calibrated(a.knob):null;
   const sensor=!high&&!bool(a.lowBeam)&&manual==null&&srPrefs.sensorLamp139===true&&bool(a.dark);
   const source=manual!=null?'旋鈕校正推估':sensor?'環境感光推估':'';
   const low=manual??(sensor?a.dark:a.lowBeam===true);
   return {lightingStateValid:bool(a.lowBeam)||high||!!source,lowBeamOn:low,highBeamOn:high,
     tailLights:high||low,estimated:!!source,source}
 }
 let mapDayValue=null,candidate=null,candidateSince=0,knownAt=-Infinity,mapEstimate=false;
 function themeHint(){
   return mapDayValue==null?'大燈狀態未確認，暫跟隨 HUD':
     (mapEstimate||'依車燈回報')+' · '+(mapDayValue?'淺色地圖':'深色地圖')
 }
 function publish(day,estimated){
   if(mapDayValue===day&&mapEstimate===estimated)return;
   mapDayValue=day;mapEstimate=estimated;window.dispatchEvent(new Event('srLampTheme139'))
 }
 function theme(now){
   const v=read(now);
   if(!v.lightingStateValid||!carAt()){
     candidate=null;
     if(now-knownAt>=1800)publish(null,false);
     return
   }
   const day=!v.tailLights;
   if(day!==candidate||now-knownAt>700){candidate=day;candidateSince=now}
   knownAt=now;
   if(now-candidateSince>=(v.estimated?1400:500))publish(day,v.source)
 }
 const fast=['socBms','packVoltage','packCurrent','packPower','battTempMin','battTempMax','cellVoltageMin',
   'cellVoltageMax','auxBatteryVoltage','motorRpmRear','motorRpmFront','cumEnergyCharged','cumEnergyDischarged','moduleTemps'];
 const slow=['socDisplay','soh','remainingEnergy','availChargePower','availDischargePower','battHeaterTemp',
   'indoorTemp','outdoorTemp','moduleTempsHigh','tires'];
 const limits=Object.fromEntries([...fast.map(k=>[k,13000]),...slow.map(k=>[k,40000]),
   ['moduleDeterioration',190000],['moduleDeteriorationHigh',190000]]);
 function values(now){
   if(!live(obd,now,3500)?.connected)return {};
   const src=fields(obd,now,3500,limits),v={};
   for(const k of [...fast,...slow])if(Number.isFinite(src[k]))v[k]=src[k];
   for(const [k,count] of [['moduleTemps',5],['moduleTempsHigh',11],['moduleDeterioration',16],['moduleDeteriorationHigh',16]]){
     if(Array.isArray(src[k])&&src[k].length===count&&src[k].every(Number.isFinite))v[k]=src[k]
   }
   if(Array.isArray(src.tires)&&src.tires.length===4&&src.tires.every(p=>Array.isArray(p)&&p.length===2&&
         range(p[0],0,80)&&range(p[1],-50,130)))v.tires=src.tires;
   return v
 }
 function samples(now){
   const x=live(corners,now,1250);
   if(!Array.isArray(x?.frames)||x.frames.length>2)return [];
   return x.frames.filter(f=>Array.isArray(f)&&f.length===4&&f[0]===0&&int(f[2],x.ageMs,349)&&
     typeof f[3]==='string'&&((f[1]===442&&/^[\da-f]{48}$/.test(f[3]))||(f[1]===485&&/^[\da-f]{32}$/.test(f[3]))))
     .map(([bus,id,age,hex])=>[bus,id,Math.round(age+now-corners.at-x.ageMs),hex]).filter(f=>f[2]<1250)
 }
 function radar(){
   const r=fresh('radarState',520),out={};
   if(!r||!carAt())return out;
   const choose=(k,items)=>{
     let best;
     for(const x of items)if(x?.status===true&&x.radar===true&&range(x.dRel,.1,300)&&range(x.vRel,-130,130)
         &&(!best||x.dRel<best.dRel))best=x;
     if(best)out[k]=[+best.dRel.toFixed(2),+best.vRel.toFixed(2)]
   };
   choose('lead',[r.leadOne]);
   choose('left',[r.leadLeft,...(Array.isArray(r.leadsLeft)?r.leadsLeft:[])]);
   choose('right',[r.leadRight,...(Array.isArray(r.leadsRight)?r.leadsRight:[])]);
   return out
 }
 // Pairing is distinct from a live telemetry stream. A lost C4 connection
 // says nothing about power at the BLE adapter.
 const labels={up:'已連線',down:'未連線',unknown:'狀態未明'};
 const auth={verified:'已驗證',preview:'唯讀預覽',discover:'搜尋中',offline:'找不到裝置',failed:'連線失敗',
   disconnect:'已手動斷線',pairing:'等待授權',denied:'未授權',expired:'授權逾時',bad_key:'請重新配對',
   multiple:'找到多台裝置',busy:'裝置忙碌'};
 function badge(id,name,key){
   const a=el(id);
   if(a.dataset.link===key)return;
   a.dataset.link=key;
   a.setAttribute('aria-label',name+' '+labels[key]+'，查看'+(id==='setup'?'連線詳情':'診斷中心'))
 }
 let nextLinks=0;
 function links(force=false){
   const now=clock();
   if(!force&&now<nextLinks&&now>=nextLinks-175)return;
   nextLinks=now+175;
   const state=window.Bridge111?.status?.();
   const waiting=demo||paused||document.hidden;
   const current=socket?.readyState;
   const reading=!!(fresh('carState',800)||fresh('modelV2',650)||fresh('radarState',700)||fresh('deviceState',2200));
   const lost=['offline','failed','disconnect','bad_key','expired','denied'].includes(state)||
     ['已斷開','連線中斷，重試中','WebView 無法建立連線','請輸入私人網路 IPv4'].includes(conn);
   const key=waiting?'unknown':current===1&&reading?'up':current===0||current===1?'unknown':
     current===3||lost?'down':'unknown';
   const value=waiting||key==='down'?null:live(obd,now,3500)?.connected;
   badge('setup','C4',key);badge('obdStatus139','OBD',bool(value)?value?'up':'down':'unknown');
   if(!el('settings').hidden){
     const box=el('diagLink139');
     const detail=waiting?'等待即時資料':key==='up'?'車況串流正常':
       current===1?'連線已建立，等待最新車況':conn;
     box.dataset.link=key;
     const summary='C4 · '+labels[key]+'　'+detail+'\n配對 · '+(auth[state]||'尚未確認')+
       '　診斷通道 · '+(live(obd,now,3500)||live(lamps,now,850)?'收到回報':'等待回報');
     if(box.textContent!==summary)box.textContent=summary
   }
 }
 function accept(m,sent,now){
   if(demo||paused||document.hidden)return clear();
   const l=m?.lights,b=m?.obd,f=m?.corners,e=m?.ev;
   const valid=e?.v===1&&typeof e.session==='string'&&/^[\w-]{1,64}$/.test(e.session)&&
     int(e.tMs,0,Number.MAX_SAFE_INTEGER)&&range(e.ageMs,0,350)&&range(now-sent,0,600)&&now-sent+e.ageMs<850&&
     range(e.soc,0,100)&&range(e.volts,350,950)&&range(e.amps,-1100,1100)&&range(e.kw,-1050,1050)&&
     Math.abs(e.kw-e.volts*e.amps/1000)<.02;
   energy=valid?stamp(e,energy,sent):null;
   lamps=packet(l,sent,now,350)?stamp(l,lamps,sent):null;
   obd=packet(b,sent,now,3500)&&(bool(b.connected)||b.connected===null)&&bool(b.configured)&&(!b.connected||b.configured)?
     stamp(b,obd,sent):null;
   // Corner packets are rate-limited on C4, so intervening polls omit them.
   if(f!==undefined)corners=packet(f,sent,now,350)?stamp(f,corners,sent):null;
   links();theme(now);
 }
 function clear(){
   lamps=obd=corners=energy=null;links(true);
   knownAt=-Infinity;candidate=null;publish(null,false);
   stopDtc();if(dlg.open)refresh()
 }
 // A single read uses its own paired channel to avoid stalling GPS or guidance.
 // The server independently requires a fresh stationary P state and a live BLE link.
 let query=null,dtcUntil=0;
 function parked(){
   const c=carAt();
   return c?.gearShifter==='park'&&Number.isFinite(c.vEgo)&&Math.abs(c.vEgo)<.1
 }
 function allowed(now){return dlg.open&&parked()&&live(obd,now,3500)?.connected===true&&!!pairedHost116()}
 function stopDtc(message=''){
   const q=query;query=null;
   if(q){clearTimeout(q.timer);q.ws.close()}
   n('Ecu').disabled=false;
   set('DtcResult',message);
   dtcUntil=message?clock()+60000:0
 }
 function decode(d,module){
   const bad='未取得有效回應，請確認 C4 服務與 OBD 連線。';
   if(!d||d.module!==module)return bad;
   if(d.state==='park')return '請確認已停妥並排入 P 檔。';
   if(d.state==='busy')return '診斷忙碌，請稍後再試。';
   if(d.state!=='ok'||!Array.isArray(d.codes)||d.codes.length>128||!d.codes.every(a=>
     Array.isArray(a)&&a.length===3&&/^[PCBU][0-3][\dA-F]{3}$/.test(a[0])&&
     a.slice(1).every(x=>typeof x==='string'&&/^[\dA-F]{2}$/.test(x))))return bad;
   return module+' · '+(d.codes.length?d.codes.map(([c,f,s])=>c+'-'+f+'　狀態 '+s).join('\n'):'此次未回報故障碼')
 }
 n('Ecu').onchange=()=>stopDtc();
 n('Dtc').onclick=()=>{
   if(query||!allowed(clock()))return;
   const module=n('Ecu').value,host=pairedHost116();
   try{
     const ws=pairedSocket110(host),q=query={ws,host,session:obd.x.session};
     const valid=()=>query===q&&allowed(clock())&&pairedHost116()===host&&obd.x.session===q.session;
     const finish=msg=>{if(query===q)stopDtc(valid()?msg:'')};
     n('Dtc').disabled=n('Ecu').disabled=true;set('DtcResult','正在讀取 '+module+'…');
     ws.onopen=()=>{
       if(!valid())return finish('');
       try{ws.send(JSON.stringify({op:'dtc139',id:1,module}))}catch{finish('連線失敗')}
     };
     ws.onmessage=e=>{
       try{const r=JSON.parse(e.data);finish(decode(r.id===1?r.dtc:null,module))}
       catch{finish('回應格式錯誤')}
     };
     ws.onclose=ws.onerror=()=>finish('讀取中斷，請稍後重試。');
     q.timer=setTimeout(()=>finish('讀取逾時，請稍後重試。'),23500)
   }catch{stopDtc('無法建立已配對連線。')}
 };
 function array(key,low,high,first,total,s){
   const box=n(key),seq=Array.from({length:total},(_,i)=>i<first?low?.[i]:high?.[i-first]);
   const stamp=JSON.stringify(seq);if(box.dataset.stamp===stamp)return;
   box.dataset.stamp=stamp;
   box.replaceChildren(...seq.map((x,i)=>{
     const b=document.createElement('span'),tag=document.createElement('small');
     tag.textContent='M'+String(i+1).padStart(2,'0')+' ';
     b.append(tag,unit(x,s==='%'?1:0,s));return b
   }))
 }
 function refresh(){
   if(!dlg.open)return;
   const now=clock(),c=carAt(),e=live(energy,now,850),b=live(obd,now,3500),v=values(now),
     l=rawLights(now),light=read(now),snap=samples(now),r=radar(),on=b?.connected===true;
   const has=Object.keys(v).length>0;
   const caption=on?(has?'ELM327 已連線 · 讀取中':'ELM327 已連線 · 等待讀值'):
     b?.configured===false?'尚未設定 OBD2':b?.connected===false?'ELM327 未連線，等待重試':
     b?'等待 OBD 狀態回報':!c?'等待 C4 車況與診斷服務':'等待已配對的 C4 回報 OBD 狀態';
   set('Status',caption+(c&&!on?' · CAN 仍可用':''));
   n('Status').dataset.live=String(+on);
   set('CAN',c?'接收中':'等待車況');set('OBD',on?'已連線':b?.connected===false?'未連線':'狀態未明');
   const soc=e?.soc??v.socDisplay??v.socBms,kw=e?.kw??v.packPower,volts=e?.volts??v.packVoltage,amps=e?.amps??v.packCurrent;
   set('Soc',range(soc,0,100)?unit(soc,1,'%'):'—');set('Kw',range(kw,-1050,1050)?unit(kw,1,' kW'):'—');
   set('VA',range(volts,0,1100)&&range(amps,-1100,1100)?unit(volts,1,' V')+' / '+unit(amps,1,' A'):'—');
   set('Lead',unit(r.lead?.[0],1,' m'));set('Rel',unit(r.lead?.[1]*3.6,1,' km/h'));
   const target=a=>a?unit(a[0],1,' m')+' / '+unit(a[1]*3.6,1,' km/h'):'—';
   set('NearLeft',target(r.left));set('NearRight',target(r.right));
   set('Soh',unit(v.soh,1,'%'));set('Energy',unit(v.remainingEnergy,1,' kWh'));
   set('Temp',pair(v.battTempMin,v.battTempMax,0,' °C'));
   const spread=v.cellVoltageMax-v.cellVoltageMin;
   set('Cells',spread>=0?pair(v.cellVoltageMin,v.cellVoltageMax,2,' V'):'—');
   set('Spread',spread>=0?unit(spread*1000,0,' mV'):'—');
   const state=x=>bool(x)?x?'開啟':'關閉':'未確認';
   set('Low',state(l.lowBeam));set('High',state(l.highBeam));set('Knob',l.knob);
   set('Stalk',l.highForward?'前推':l.highBackward?'回拉':bool(l.highBackward)&&bool(l.highForward)?'中立':'—');
   set('Dark',bool(l.dark)?(l.dark?'暗':'亮')+(l.lightLevel!=null?' · '+l.lightLevel:''):'—');
   set('From',light.source||(light.lightingStateValid?'車燈回報':'等待訊號'));
   set('Map',srPrefs.mapTheme139==='lamps'?themeHint():'可在「地圖」選擇跟隨大燈。');
   set('Front',unit(v.motorRpmFront,0,' rpm'));set('Rear',unit(v.motorRpmRear,0,' rpm'));
   set('Aux',unit(v.auxBatteryVoltage,1,' V'));set('Power',pair(v.availChargePower,v.availDischargePower,1,' kW'));
   set('Charge',unit(v.cumEnergyCharged,1,' kWh'));set('Discharge',unit(v.cumEnergyDischarged,1,' kWh'));
   ['fl','fr','rl','rr'].forEach((k,i)=>{
     const tire=v.tires?.[i],psi=tire?.[0]>0?tire[0]:c?.tpms?.[k];
     set(k.toUpperCase(),range(psi,.1,99)?unit(psi,1,' psi')+(tire?.[0]>0?' / '+unit(tire[1],0,' °C'):''):'—')
   });
   set('TireNote',v.tires?'OBD 胎壓與胎溫 · 缺值時使用 CAN 胎壓':'使用 CAN 胎壓，胎溫需連接 OBD。');
   const blind=x=>bool(x)?x?'有警示':'無警示':'—';
   set('Left',blind(c?.leftBlindspot));set('Right',blind(c?.rightBlindspot));
   for(const [key,id] of [['BackFrame',442],['FrontFrame',485]])set(key,
     '0x'+id.toString(16).toUpperCase()+(snap.some(x=>x[1]===id)?' · 收到':' · 等待'));
   if(n('Modules').open){
     array('Temps',v.moduleTemps,v.moduleTempsHigh,5,16,'°C');
     array('Health',v.moduleDeterioration,v.moduleDeteriorationHigh,16,32,'%')
   }
   teach();
   const canRead=allowed(now);
   if(query&&(!canRead||query.host!==pairedHost116()||query.session!==b?.session)||
       !query&&dtcUntil&&(!canRead||now>=dtcUntil))stopDtc();
   n('Dtc').disabled=!!query||!canRead
 }
 let teachOff=null,heldCode=null,heldSince=0,teachSession='';
 function stableCode(){
   const now=clock(),code=rawLights(now).knob;
   if(!parked()||code==null||!lamps||teachSession!==lamps.x.session){
     heldCode=teachOff=null;teachSession=lamps?.x.session||''
   }
   if(!parked()||code==null)return null;
   if(heldCode!==code){heldCode=code;heldSince=now}
   return now-heldSince>=750?code:null
 }
 function teach(){
   const code=stableCode(),m=srPrefs.knob139;
   n('Off').disabled=code==null;
   n('On').disabled=code==null||teachOff==null||teachOff===code;
   n('Forget').disabled=teachOff==null&&!m;
   set('Teach',teachOff!=null?'已記錄關燈 '+teachOff+' · 請轉至手動近燈':
     m&&calibrated(m.on)===true?'手動校正已啟用 · 關燈 '+m.off+' / 近燈 '+m.on:
       !parked()?'請先停妥並排入 P 檔':code==null?'等待穩定的旋鈕代碼':'目前代碼 '+code+' · 請先記錄關燈')
 }
 n('Off').onclick=()=>{teachOff=stableCode();teach()};
 n('On').onclick=()=>{
   const on=stableCode();
   if(on==null||teachOff==null||on===teachOff)return;
   srPrefs.knob139={off:teachOff,on};teachOff=null;write113();candidate=null;refresh()
 };
 n('Forget').onclick=()=>{
   delete srPrefs.knob139;teachOff=null;write113();candidate=null;publish(null,false);refresh()
 };
 n('Guess').checked=srPrefs.sensorLamp139===true;
 n('Guess').onchange=()=>{
   srPrefs.sensorLamp139=n('Guess').checked;write113();
   candidate=null;publish(null,false);theme(clock());refresh()
 };
 function open(){
   if(dlg.open)return;
   dlg.showModal();dlg.scrollTop=0;refresh()
 }
 el('setup').setAttribute('aria-controls','settings');el('setup').addEventListener('click',()=>links(true));
 el('obdStatus139').onclick=open;
 n('Close').onclick=()=>dlg.close();dlg.addEventListener('close',()=>{heldCode=teachOff=null;stopDtc()});
 n('Modules').ontoggle=refresh;
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();if(dlg.open)dlg.close()}});
 setInterval(()=>{const now=clock();theme(now);links();refresh()},200);
 links(true);
 return {read,accept,clear,open,refresh,links,themeHint,mapDay:()=>mapDayValue}
})();
