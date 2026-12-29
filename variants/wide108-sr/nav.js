let srPrefs={recent:[],lite:true};
try{Object.assign(srPrefs,JSON.parse(Places.load()))}catch(_){}
if(window.Bridge111&&srPrefs.lanes113==null)srPrefs.lanes113=true;
const srLight=()=>!demo&&srPrefs.lite;
(()=>{
const node=k=>document.getElementById(k+'104'),show=msg=>node('msg').textContent=msg;
window.srNotice=show;
let token=0,picked=null,googleName=-1,fallback116=null,original='';
function mapLink(value=''){
 original=value;el('original116').hidden=!original||!window.Places?.openMapLink116
}
el('original116').onclick=()=>{if(original)Places.openMapLink116(original)};
function commit(){
 try{
   const json=JSON.stringify(srPrefs);
   if(!window.Places?.save||json.length>=32768)return false;
   Places.save(json);return true
 }catch(_){return false}
}
const validPlace=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180;
if(!Array.isArray(srPrefs.quick119)){
 srPrefs.quick119=[];
 for(const [k,label] of [['home','住家'],['work','公司']]){
   if(validPlace(srPrefs[k]))srPrefs.quick119.push({label,place:srPrefs[k]});
   delete srPrefs[k]
 }
}
const quick=srPrefs.quick119=srPrefs.quick119.filter(v=>v&&typeof v.label==='string'&&validPlace(v.place)).slice(0,5);
const editor=el('edit119'),slots=el('slot119'),input=el('label119'),error=el('error119');
let target119=null,editing119=false;
function hideEditor(){editor.hidden=true;target119=null;input.value='';error.textContent=''}
function editPlace(place,index=-1){
 hideEditor();target119=place;editing119=index>=0;
 el('editTitle119').textContent=editing119?'編輯快捷地點':quick.length>=5?'已滿 5 個，請選擇要取代的地點':'新增快捷地點';
 el('chosen119').textContent=place.name+' · '+place.lat.toFixed(5)+', '+place.lon.toFixed(5);
 slots.replaceChildren();
 if(!editing119)slots.add(new Option(quick.length<5?'新增地點':'選擇要取代的地點','-1'));
 quick.forEach((q,i)=>slots.add(new Option('取代「'+q.label+'」',String(i))));
 slots.value=String(index);slots.hidden=editing119||!quick.length;
 el('remove119').hidden=!editing119;
 el('remove119').textContent='移除';
 input.value=editing119?quick[index].label:String(place.name||'').slice(0,16);
 editor.hidden=false;
 slots.onchange();
 editor.scrollIntoView({block:'nearest'})
}
slots.onchange=()=>{
 error.textContent='';
 el('save119').disabled=slots.value==='-1'&&quick.length>=5;
 el('save119').textContent=editing119?'儲存名稱':slots.value==='-1'?'儲存':'確認取代';
 if(!editing119)input.value=quick[+slots.value]?.label||String(target119.name||'').slice(0,16)
};
el('suggest119').onclick=e=>{if(e.target.tagName==='BUTTON')input.value=e.target.textContent};
el('bookmark119').onclick=()=>{if(validPlace(picked))editPlace(picked)};
el('cancel119').onclick=hideEditor;
el('save119').onclick=()=>{
 const label=input.value.trim(),i=Number(slots.value);
 if(!target119||editor.hidden)return;
 if(!label||label.length>16)return error.textContent='請輸入 1 至 16 字';
 if(quick.some((v,j)=>i!==j&&v.label===label))return error.textContent='名稱已使用，請換個名稱或選擇取代';
 if(i<0&&quick.length>=5)return error.textContent='最多 5 個，請先選擇要取代的地點';
 if(!Number.isInteger(i)||i< -1||i>=quick.length)return;
 const previous=quick.slice();
 quick[i<0?quick.length:i]={label,place:target119};
 if(!commit()){quick.splice(0,quick.length,...previous);error.textContent='無法儲存，請稍後再試';return}
 const edited=editing119||node('list').querySelector('.quick119');
 hideEditor();
 if(edited)saved();else el('count119').textContent=quick.length+' / 5';
 show('已儲存「'+label+'」')
};
el('remove119').onclick=()=>{
 if(editor.hidden||!editing119)return;
 const b=el('remove119');
 if(b.textContent==='移除'){b.textContent='確認移除';return}
 const i=+slots.value,removed=quick.splice(i,1);
 if(!commit()){quick.splice(i,0,...removed);error.textContent='無法儲存變更';return}
 saved()
};

function describe(p){
 let f=!demo&&(view.rest116?.point||view.fix);
 const distance=f?Math.hypot((f.lat-p.lat)*110.9,(f.lon-p.lon)*101):null;
 return [p.kind,p.addr===p.name?'':p.addr,distance==null?'':distance.toFixed(1)+' km',p.lat.toFixed(5)+', '+p.lon.toFixed(5)].filter(Boolean).join(' · ')
}
// This never starts Google Maps as a side effect of selecting an SR result.
const dualAvailable122=typeof window.Dual122?.open==='function';
el('shareMode122').hidden=!dualAvailable122;
const mode122=el('auto122');
mode122.value=['sr','preview'].includes(srPrefs.auto122)?srPrefs.auto122:'both';
mode122.onchange=()=>{srPrefs.auto122=mode122.value;commit();offer122=null;sr108.cancel122()};
window.openDual122=(p,navigate=false,inPlace=false)=>{
 if(demo||!dualAvailable122)return show('請先退出模擬，並確認 Google 地圖已安裝');
 if(p&&(!validPlace(p)||p.lat<21||p.lat>27||p.lon<118||p.lon>123))return show('請先核對目的地');
 el('picker116').hidden=true;
 if(!node('panel').hidden)node('close').click();
 try{
   if(navigate&&p&&Dual122.navigate)Dual122.navigate(p.lat,p.lon,inPlace);
   else Dual122.open(!!p,p?.lat||0,p?.lon||0)
 }
 catch(_){node('dest').click();show('無法開啟 Google 地圖，仍可使用 SR 導航')}
};
for(const id of ['splitMaps122','dual122','send122','both122'])el(id).hidden=!dualAvailable122;
el('splitMaps122').onclick=el('dual122').onclick=()=>openDual122(null);
el('send122').onclick=()=>{const p=picked||sr108.active?.dest;if(p)openDual122(p)};
function routeOptions121(){
 const button=el('routeMaps121'),active=sr108.active?.dest;
 const block=el('routeOptions121');
 if(picked)el('plan108').parentNode.after(block);
 else node('picked').before(block);
 block.hidden=demo||!(picked||active)||!window.Places?.openMapLink116;
 button.textContent=picked?'另開 Google 地圖規劃此地 ↗':'另開 Google 地圖規劃目前終點 ↗'
}
el('routeMaps121').onclick=()=>{
 const p=picked||sr108.active?.dest;
 if(demo||!p||!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||p.lat<21||p.lat>27||p.lon<118||p.lon>123)return;
 const ll=p.lat.toFixed(6)+'%2C'+p.lon.toFixed(6);
 Places.openMapLink116('https://www.google.com/maps/dir/?api=1&destination='+ll+'&travelmode=driving')
};
function choose(p){
 hideEditor();el('count119').textContent=quick.length+' / 5';
 sr108.select(p);picked=p;routeOptions121();node('picked').hidden=false;node('name').textContent=p.name;
 node('addr').textContent=describe(p);node('panel').scrollTop=0;show('');
}
function item(p,prefix='',index=-1){
 let b=document.createElement('button'),s=document.createElement('small');
 b.className='item';b.textContent=index>=0&&p.name?.startsWith('座標 · ')?quick[index].label:prefix+p.name;
 s.textContent=describe(p);b.appendChild(s);
 b.onclick=()=>{
   choose(p);
   if(!demo&&(draft122===token||node('panel').classList.contains('side121'))){
     draft122=-1;el('plan108').click()
   }
 };
 if(index<0){node('list').appendChild(b);return}
 const row=document.createElement('div'),edit=document.createElement('button');
 row.className='quick119';edit.textContent='編輯';edit.setAttribute('aria-label','編輯'+quick[index].label);
 edit.onclick=()=>{node('picked').hidden=true;picked=null;sr108.select(null);el('routeOptions121').hidden=true;editPlace(p,index)};
 row.append(b,edit);node('list').appendChild(row)
}
function top117(){
 hideEditor();
 node('panel').scrollTop=0;node('list').scrollTop=0
}
function saved(){
 top117();picked=null;routeOptions121();
 mapLink();sr108.select(null);token++;node('list').textContent='';node('picked').hidden=true;show('');
 quick.forEach((v,i)=>item(v.place,v.label+' · ',i));
 for(let p of srPrefs.recent)item(p,'最近 · ');
 if(!node('list').children.length)show('選擇地點後，最多可以設定 5 個自訂快捷地點');
 if(srPrefs.recent.length){
   let b=document.createElement('button');b.textContent='清除最近紀錄';
   b.onclick=()=>{if(b.dataset.ok){srPrefs.recent=[];commit();saved()}else{b.dataset.ok='1';b.textContent='再次點選確認清除'}};
   node('list').appendChild(b)
 }
}
node('saved').onclick=()=>{node('query').value='';saved()};
node('dest').onclick=()=>{
  node('panel').classList.remove('side121');
  el('link122').hidden=!sr108.active?.local122;node('panel').hidden=false;saved();sr108.refresh();
  node('fix').textContent=demo?'模擬預覽中，請退出模擬再導航':srMotion.status();
};
node('close').onclick=()=>{hideEditor();sr108.select(null);node('panel').hidden=true;node('query').blur();token++};
function label(){node('lite').textContent=srPrefs.lite?'輕量 ✓':'建物 3D'}
label();
node('lite').onclick=()=>{srPrefs.lite=!srPrefs.lite;label();commit();atMap=0;W=0;
 show(demo?'設定將套用於實際行駛':srPrefs.lite?'已關閉建物圖層':'已開啟建物圖層')};
window.srFound=(id,list)=>{
 if(token!==id)return;
 if(fallback116?.id===id){
   const {q,other}=fallback116;fallback116=null;
   if(list)list=candidates116(q,list);
   if(other?.length&&!list?.some(p=>p.kind?.includes('門牌相符')))list=[...(list||[]),...other]
 }
 show(!list?'無法開啟離線索引，請檢查可用空間':list.length?(id===googleName?'依地名搜尋，請核對地址 · ':'找到 ')+list.length+' 筆候選地點':id===googleName?'已取得地址，但圖資查無相符地點。請開啟原地點，長按入口再貼上座標。':'找不到地點，請縮短關鍵字或輸入座標');
 if(list)for(let p of list)item(p)
};
// Only the next explicit Android share in a user-opened dual view can
// request automatic guidance. A map tap, a paste or a name lookup cannot.
let draft122=-1,offer122=null;
function point122(p){
 choose(p);
 if(draft122===token&&!demo&&!paused&&!document.hidden){
   const offer=offer122;draft122=-1;offer122=null;
   sr108.plan122(offer)
 }
}
if(dualAvailable122)setInterval(()=>{
 if(document.hidden||paused||demo||!el('appNotice116').hidden||!el('settings').hidden||
    !el('front116').hidden||!editor.hidden||el('begin108').disabled)return;
 // Leave any in-progress edit alone. Closing the panel consumes the next share.
 if(!node('panel').hidden&&(document.activeElement===node('query')||!el('preview108').hidden))return;
 const text=window.Dual122?.pending?.();
 if(typeof text!=='string'||text.length>4096||!text||!maps116(text))return;
 el('picker116').hidden=true;node('dest').click();
 const armed=window.Dual122?.automatic?.()===true;
 const offer=armed&&window.dualVisible122&&!sr108.active&&!sr108.pending&&mode122.value!=='preview'&&/^https:\/\//i.test(text)?
   {at:performance.now(),both:mode122.value==='both',host:ip}:null;
 node('query').value=text;search(true,offer)
},650);
async function search(shared=false,offer=null){
 offer122=shared===true?offer:null;
 picked=null;sr108.select(null);el('routeOptions121').hidden=true;
 let q=node('query').value.trim(),f=!demo&&(view.rest116?.point||view.fix);token++;draft122=shared===true?token:-1;
 node('query').blur();top117();node('picked').hidden=true;node('list').textContent='';
 if(!q)return saved();
 const map=maps116(q);
 mapLink(map&&/https:\/\//i.test(q)?q:'');
 if(map?.query){
   q=map.query;node('query').value=q;googleName=token
 }else if(map){
   if(map.point)return point122(map.point);
   if(map.error)return show(map.error);
   if(!window.Places?.resolve116)return show('這台裝置暫時無法展開短網址，請直接貼上座標');
   show('正在向 Google 查詢這個短連結…');Places.resolve116(token,map.short);return
 }
 q=address116(q);
 if(!q||q.length>80)return show('請輸入 80 字以內的地點或地址');
 const id=token;
 fallback116=null;
 let other=null;
 if(!demo&&validIP(ip)&&q.length>=2){
   show('搜尋 C4 台灣地址與地點…');
   const list=await sr108.search(q);
   if(token!==id)return;
   if(list?.length){
     if(!list.every(p=>p.kind.includes('近似')||p.kind.includes('道路中段'))||!window.Places?.find){
       window.srFound(id,list);return
     }
     other=list
   }
 }
 if(!window.Places)return show('搜尋服務未啟動');
 fallback116={id,q,other};
 show('搜尋台灣離線圖資中…');Places.find(token,index116(q),f?f.lat:23.7,f?f.lon:120.9)
}
window.srResolved116=(id,link)=>{
 if(id!==token||node('panel').hidden)return;
 const m=maps116(link);
 if(m?.point)return point122(m.point);
 if(m?.query){const short=original;node('query').value=link;search(draft122===token);mapLink(short);return}
 show(m?.error||'短連結無法展開，請檢查網路，或開啟原地點後複製座標。')
};
node('query').addEventListener('input',()=>{
 hideEditor();mapLink();token++;picked=null;sr108.select(null);el('routeOptions121').hidden=true;node('picked').hidden=true;node('list').replaceChildren();show('')
});
el('paste116').onclick=()=>{
 top117();
 if(!window.Places?.paste116){node('query').focus();return show('請長按搜尋欄貼上連結或座標')}
 mapLink();picked=null;sr108.select(null);el('routeOptions121').hidden=true;node('picked').hidden=true;node('list').replaceChildren();
 Places.paste116(++token)
};
window.srPaste116=(id,value)=>{
 if(id!==token||node('panel').hidden)return;
 const m=typeof value==='string'&&value.length<=4096&&maps116(value);
 if(!m)return show('請先複製 Google 地圖地點分享連結或座標');
 node('query').value=value;
 search()
};
window.srPick116=(lat,lon)=>{
 if(!Number.isFinite(lat)||!Number.isFinite(lon))return;
 node('dest').click();
 node('query').value=lat.toFixed(6)+', '+lon.toFixed(6);search(true)
};
el('google116').onclick=()=>{
 const q=node('query').value.trim();
 if(maps116(q))return search();
 if(!window.Places?.google116||q.length>80)return show('請在 Google 地圖找到目的地後，貼上座標或分享網址');
 Places.google116(q)
};
node('go').onclick=search;node('query').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)search()};
window.remember108=p=>{srPrefs.recent=[p,...srPrefs.recent.filter(t=>p.lat!==t.lat||p.lon!==t.lon)].slice(0,10);commit()};
for(let action of ['start','route','stop'])node(action).onclick=()=>{
 if(demo)return show('請先退出模擬');
 if(!window.Places)return show('導航服務未啟動');
 if(action==='stop'){Places.send(action,'',23,121,0);return}
 if(!picked)return;
 srPrefs.recent=[picked,...srPrefs.recent.filter(p=>p.lat!==picked.lat||p.lon!==picked.lon)].slice(0,10);commit();
 if(sr108.active||sr108.pending)sr108.end('amap');Places.send(action,picked.name,picked.lat,picked.lon,0)
};
})();
