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
function commit(){if(window.Places)Places.save(JSON.stringify(srPrefs))}
function describe(p){
 let f=!demo&&(view.rest116?.point||view.fix);
 const distance=f?Math.hypot((f.lat-p.lat)*110.9,(f.lon-p.lon)*101):null;
 return [p.kind,p.addr===p.name?'':p.addr,distance==null?'':distance.toFixed(1)+' km',p.lat.toFixed(5)+', '+p.lon.toFixed(5)].filter(Boolean).join(' · ')
}
function choose(p){
 sr108.select(p);picked=p;node('picked').hidden=false;node('name').textContent=p.name;
 node('addr').textContent=describe(p);node('panel').scrollTop=0;show('');
}
function item(p,prefix=''){
 let b=document.createElement('button'),s=document.createElement('small');
 b.className='item';b.textContent=prefix+p.name;s.textContent=describe(p);b.appendChild(s);
 b.onclick=()=>choose(p);node('list').appendChild(b)
}
function top117(){
 node('panel').scrollTop=0;node('list').scrollTop=0
}
function saved(){
 top117();picked=null;
 mapLink();sr108.select(null);token++;node('list').textContent='';node('picked').hidden=true;show('');
 for(let [k,n] of [['home','住家'],['work','公司']])if(srPrefs[k])item(srPrefs[k],n+' · ');
 for(let p of srPrefs.recent)item(p,'最近 · ');
 if(!node('list').children.length)show('搜尋後可將地點設為住家或公司');
 else{
   let b=document.createElement('button');b.textContent='清除收藏和紀錄';
   b.onclick=()=>{if(b.dataset.ok){srPrefs.recent=[];delete srPrefs.home;delete srPrefs.work;commit();saved()}else{b.dataset.ok='1';b.textContent='再次點選確認清除'}};
   node('list').appendChild(b)
 }
}
node('saved').onclick=()=>{node('query').value='';saved()};
node('dest').onclick=()=>{
  node('panel').hidden=false;saved();sr108.refresh();
  node('fix').textContent=demo?'模擬預覽中，請退出模擬再導航':srMotion.status();
};
node('close').onclick=()=>{sr108.select(null);node('panel').hidden=true;node('query').blur();token++};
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
async function search(){
 picked=null;sr108.select(null);
 let q=node('query').value.trim(),f=!demo&&(view.rest116?.point||view.fix);token++;
 node('query').blur();top117();node('picked').hidden=true;node('list').textContent='';
 if(!q)return saved();
 const map=maps116(q);
 mapLink(map&&/https:\/\//i.test(q)?q:'');
 if(map?.query){
   q=map.query;node('query').value=q;googleName=token
 }else if(map){
   if(map.point)return choose(map.point);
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
 if(m?.point)return choose(m.point);
 if(m?.query){const short=original;node('query').value=link;search();mapLink(short);return}
 show(m?.error||'短連結無法展開，請檢查網路，或開啟原地點後複製座標。')
};
node('query').addEventListener('input',()=>{
 mapLink();token++;picked=null;sr108.select(null);node('picked').hidden=true;node('list').replaceChildren();show('')
});
el('paste116').onclick=()=>{
 top117();
 if(!window.Places?.paste116){node('query').focus();return show('請長按搜尋欄貼上連結或座標')}
 mapLink();picked=null;sr108.select(null);node('picked').hidden=true;node('list').replaceChildren();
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
 node('query').value=lat.toFixed(6)+', '+lon.toFixed(6);search()
};
el('google116').onclick=()=>{
 const q=node('query').value.trim();
 if(maps116(q))return search();
 if(!window.Places?.google116||q.length>80)return show('請在 Google 地圖找到目的地後，貼上座標或分享網址');
 Places.google116(q)
};
node('go').onclick=search;node('query').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)search()};
for(let k of ['home','work'])node(k).onclick=()=>{if(picked){srPrefs[k]=picked;commit();show(k==='home'?'已儲存住家':'已儲存公司')}};
window.remember108=p=>{srPrefs.recent=[p,...srPrefs.recent.filter(t=>p.lat!==t.lat||p.lon!==t.lon)].slice(0,10);commit()};
for(let action of ['start','route','stop'])node(action).onclick=()=>{
 if(demo)return show('請先退出模擬');
 if(!window.Places)return show('導航服務未啟動');
 if(action==='stop'){Places.send(action,'',23,121,0);return}
 if(!picked)return;
 srPrefs.recent=[picked,...srPrefs.recent.filter(p=>p.lat!==picked.lat||p.lon!==picked.lon)].slice(0,10);commit();
 if(sr108.active)sr108.end('amap');Places.send(action,picked.name,picked.lat,picked.lon,0)
};
})();
