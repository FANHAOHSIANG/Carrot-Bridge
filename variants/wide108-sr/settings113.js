// Only share non-personal display options. Keep favourites, credentials and trips out.
let dirty113=!!srPrefs.displayDirty,loaded113='',sending113=false,retry113=0;
function display113(){
 return {light,overhead,show3d,showCars,showPrediction,zoom:srPrefs.driveZoom||1,
    lite:srPrefs.lite!==false,stable:srPrefs.stable!==false,road106:srPrefs.road106!==false,lanes113:srPrefs.lanes113===true}
}
function write113(){
 srPrefs.display113=display113();srPrefs.displayDirty=dirty113;
 if(window.Places)Places.save(JSON.stringify(srPrefs))
}
function refresh113(){
 const on=srPrefs.lanes113===true;
 el('lanes113').textContent=on?'車道線 開':'車道線 關';
 el('lanes113').setAttribute('aria-pressed',String(on));
 el('lite104').textContent=srPrefs.lite?'輕量 ✓':'建物 3D';
 el('top').textContent=overhead?'透視':'俯視';
 el('theme').textContent=light?'深色 HUD':'淺色地圖';
 document.body.classList.toggle('night',!light);
 el('forecast').setAttribute('aria-pressed',String(showPrediction));
 layerButtons();controls106();laneToggle105();cachedMap=null;atMap=0;W=0
}
function apply113(p){
 if(!p)return;
 for(const k of ['lite','stable','road106','lanes113'])if(typeof p[k]==='boolean')srPrefs[k]=p[k];
 if(typeof p.light==='boolean')light=p.light;
 if(typeof p.overhead==='boolean')overhead=p.overhead;
 if(typeof p.showCars==='boolean')showCars=p.showCars;
 if(typeof p.show3d==='boolean')show3d=p.show3d;
 if(typeof p.showPrediction==='boolean')showPrediction=p.showPrediction;
 if(Number.isFinite(p.zoom)&&p.zoom>=.65&&p.zoom<=2.4)zoom=srPrefs.driveZoom=p.zoom;
 refresh113()
}
async function syncDisplay113(addr){
 if(sending113||clock()<retry113||(!dirty113&&loaded113===addr))return;
 sending113=true;
 const before=JSON.stringify(display113()),save=dirty113||!!srPrefs.display113;
 try{
  const r=await sr108.rpc('display113',save?{prefs:display113()}:{},3500);
  if(ip!==addr||!r.prefs||before!==JSON.stringify(display113()))return;
  if(!save)apply113(r.prefs);
  loaded113=addr;dirty113=false;write113()
 }catch(_){retry113=clock()+25000}finally{sending113=false}
}
el('lanes113').onclick=()=>{
 srPrefs.lanes113=srPrefs.lanes113!==true;
 lane105.clear();road106=null;refresh113()
};
for(const id of ['top','traffic','theme','plus','minus','forecast','lite104','toggle105','road106','lanes113']){
 el(id).addEventListener('click',()=>{
  if(demo)return;
  if(id==='plus'||id==='minus'){
   if(showPark107())return;
   srPrefs.driveZoom=zoom
  }
  dirty113=true;write113()
 })
}
apply113(srPrefs.display113);
refresh113()
