// Only an explicit pin or destination is a destination. Camera centres (@),
// map origins (saddr) and Place IDs alone cannot identify a door.
function maps116(value){
 const q=value.normalize('NFKC').trim();
 const pair=/^\s*(\d{1,3}(?:\.\d+)?)\s*[,， ]\s*(\d{1,3}(?:\.\d+)?)(?:\s*\([^()]*\))?\s*$/;
 const pin=(a,b,name='座標')=>{
   let lat=Number(a),lon=Number(b);
   if(lat>=118&&lat<=123&&lon>=21&&lon<=27)[lat,lon]=[lon,lat];
   return lat>=21&&lat<=27&&lon>=118&&lon<=123?{point:{lat,lon,name:name+' · '+lat.toFixed(6)+', '+lon.toFixed(6),kind:'WGS84'}}:
     {error:'請確認目的地在台灣圖資範圍內'}
 };
 const plain=q.match(pair);if(plain)return pin(plain[1],plain[2]);
 const found=q.match(/(?:https?:\/\/|geo:)[^\s<>「」]+/i);
 if(!found)return null;
 const fail={error:'找不到明確的目的地座標。請在 Google 地圖長按目的地，複製座標後貼回搜尋欄。'};
 try{
   const url=new URL(found[0].replace(/[。,.!、;；」』】>]+$/u,'')),geo=url.protocol==='geo:',host=url.hostname;
   if(!geo){
     if(url.protocol!=='https:'||url.username||url.password||url.port)return fail;
     if((host==='maps.app.goo.gl'||host==='goo.gl'&&url.pathname.startsWith('/maps/'))&&/^\/(?:maps\/)?[A-Za-z0-9_-]{4,128}\/?$/.test(url.pathname))return {short:url.href};
     if(!/^(?:(?:maps|www)\.)?google\.(?:com|com\.tw)$/.test(host)||!(host.startsWith('maps.')||/^\/maps(?:\/|$)/.test(url.pathname)))return fail
   }
   const name=geo?'地圖座標':'Google 地圖';
   const lookup=value=>{
     const text=value?.trim();
     if(!text||text.length>80||!/[a-z\u3400-\u9fff]/i.test(text))return null;
     if(/^(?:[@!]|[a-z_]+:|data=|0x|ChIJ|cid=|[+-]?\d+\.\d+\s*,)|[\/<>\\\u0000-\u001f]/i.test(text))return null;
     return {query:text}
   };
   for(const key of ['destination','daddr']){
     if(!url.searchParams.has(key))continue;
     if(url.searchParams.getAll(key).length!==1||url.searchParams.has('destination')&&url.searchParams.has('daddr'))return fail;
     const value=url.searchParams.get(key);
     const p=value.match(pair);
     if(p)return pin(p[1],p[2],name);
     if(url.searchParams.has('q')||url.searchParams.has('query'))return fail;
     return lookup(value)||fail
   }
   const path=decodeURIComponent(url.pathname);
   if(!geo&&/\/dir(?:\/|$)/.test(path)){
     // Keep an empty origin or destination. Dropping it could send someone
     // back to their starting point when a directions link is incomplete.
     const fields=path.split('/dir/')[1]?.split(/\/(?:@|data=)/)[0].split('/')||[];
     while(fields.length>2&&!fields.at(-1))fields.pop();
     const goal=fields.length>=2&&fields.at(-1).match(pair);
     if(goal)return pin(goal[1],goal[2],name);
     const last=fields.at(-1)?.replace(/\+/g,' ');
     return fields.length>=2&&last?.length>=2&&lookup(last)||fail
   }
   if(url.searchParams.has('q')&&url.searchParams.has('query'))return fail;
   for(const key of ['query','q']){
     if(url.searchParams.getAll(key).length>1)return fail;
     const p=url.searchParams.get(key)?.replace(/^loc:\s*/i,'').match(pair);
     if(p)return pin(p[1],p[2],name)
   }
   if(geo){
     if(url.searchParams.has('q'))return fail;
     const p=decodeURIComponent(url.pathname).split(';')[0].match(pair);
     return p?pin(p[1],p[2],name):fail
   }
   const pins=(path+' '+decodeURIComponent(url.search)).matchAll(/!3d(\d+(?:\.\d+)?)!4d(\d+(?:\.\d+)?)(?=!|[ /&#?]|$)/g);
   const points=[...new Map(Array.from(pins,p=>[p[0],p])).values()];
   if(points.length===1)return pin(points[0][1],points[0][2],name);
   if(points.length>1)return fail;
   const title=path.match(/\/(?:place|search)\/([^/]+)/)?.[1].replace(/\+/g,' ');
   const p=title?.match(pair);
   if(p)return pin(p[1],p[2],name);
   // A readable name is a search term, never authority to choose a pin.
   for(const value of [title,url.searchParams.get('query'),url.searchParams.get('q')]){
     const term=lookup(value);if(term)return term
   }
   if(['ftid','cid','query_place_id','place_id'].some(k=>url.searchParams.has(k)))
     return {error:'連結只有地點編號，請開啟原地點，長按入口再複製座標。'}
 }catch(_){}
 return fail
}
function address116(value){
 return value.normalize('NFKC').trim().replace(/^(?:台灣|臺灣|Taiwan)[ ,，]*/i,'')
   .replace(/^\d{3}(?:-?\d{2,3})?\s*(?=(?:台灣|臺灣)?[^\d]{2}[縣市])/,'')
   .replace(/^[台臺]灣(?=.{2}[縣市])/,'').replace(/[‐‑–—－]/g,'-')
   .replace(/^(?=[^\d]{2}[縣市])([^\d]{2}[縣市][^\d路街]{1,4}[區鄉鎮市])[^\d路街]{1,4}[里村](?:\d+鄰)?(?=.+[街路])/,'$1')
   .replace(/(\d)号/g,'$1號').replace(/(號(?:之\d+)?)\s*[,，]?\s*[0-9一二三四五六七八九十地下]+(?:樓|F).*$/i,'$1')
   .replace(/([路街道段巷弄])([〇零一二三四五六七八九十百]+)(?=[巷弄號])/g,(_,prefix,word)=>{
     let acc=0,v=0;
     for(const ch of word.replaceAll('零','〇')){
       if(ch==='十'||ch==='百'){acc+=(v||1)*(ch==='十'?10:100);v=0}
       else v=10*v+'〇一二三四五六七八九'.indexOf(ch)
     }
     return prefix+(acc+v)
   })
}

// The Android index stores the final house number without 號, while C4 takes
// the full address. Keep them separate so 6 cannot silently match 60 or 61.
function index116(query){
 return query.replace(/([路街道])(\d{1,2})段/g,(_,way,digits)=>{
   const nums='〇一二三四五六七八九',n=+digits;
   if(!n)return way+digits+'段';
   return way+(n>9?((n>=20?nums[Math.floor(n/10)]:'')+'十'):'')+(n%10?nums[n%10]:'')+'段'
 }).replace(/(\d+)號$/,'$1')
}
function candidates116(query,places){
 const home=query.match(/[路街道段巷弄](\d+(?:之\d+)?)號?$/);
 if(!home)return places;
 const normal=s=>index116(String(s||'').normalize('NFKC')).replace(/臺/g,'台').replace(/[\s，,]/g,'').replace(/號$/,'').replace(/-/g,'之');
 const target=normal(index116(query));
 return places.filter(p=>normal(p.addr).endsWith(target)).map(p=>({...p,kind:p.kind==='台灣離線門牌'?'離線門牌相符 · 請核對入口':'門牌相符 · 請核對入口'}))
}
