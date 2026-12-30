"""Generate the optional display-only scenery layer from the pinned Taiwan OSM extract."""
import sys,sqlite3,json,osmium,math,collections
from pathlib import Path
def extract(pbf,db):
 db.execute('CREATE TABLE scene125(g INTEGER,kind TEXT,x REAL,y REAL,label TEXT,h INTEGER,shape TEXT)')
 items=[];counts=collections.Counter()
 def flush():
  db.executemany('INSERT INTO scene125 VALUES(?,?,?,?,?,?,?)',items);items.clear()
 def add(k,x,y,label='',h=0,pts=None):
  if not (118<x<123 and 21<y<27):return
  g=int(x*400)*20000+int(y*400)
  line=json.dumps([[round(a*1e6)-round(x*1e6),round(b*1e6)-round(y*1e6)] for a,b in pts],separators=(',',':')) if pts else ''
  items.append((g,k,round(x,6),round(y,6),label[:32],h,line));counts[k]+=1
  if len(items)>=3000:flush()
 f=osmium.FileProcessor(str(pbf),osmium.osm.NODE|osmium.osm.WAY).with_locations('flex_mem').with_filter(osmium.filter.KeyFilter('building','natural','leisure','landuse','waterway','amenity','tourism','highway','bridge','railway','aeroway','shop'))
 for a in f:
  t=a.tags
  way=a.is_way()
  amen=t.get('amenity');hw=t.get('highway','');nm=t.get('name:zh-Hant') or t.get('name:zh') or t.get('name','')
  poi='fuel' if amen=='fuel' else 'charge' if amen=='charging_station' else 'exit' if hw=='motorway_junction' else 'landmark' if nm and (amen in ('hospital','university','school','townhall') or t.get('tourism') in ('attraction','museum','viewpoint') or t.get('railway')=='station' or t.get('shop')=='mall') else ''
  kind=''
  if way and len(a.nodes)>1:
   if t.get('building') and t.get('building')!='no' and a.is_closed():kind='block'
   elif t.get('natural')=='water' or t.get('waterway')=='riverbank':kind='water'
   elif t.get('waterway') in ('river','stream','canal'):kind='river'
   elif t.get('leisure') in ('park','garden') or t.get('landuse') in ('grass','forest','meadow','recreation_ground') or t.get('natural') in ('wood','grassland'):kind='green'
   elif hw.endswith('_link'):kind='link'
   elif hw and t.get('bridge','no')!='no':kind='bridge'
  if not kind and not poi:continue
  if way:
   if not len(a.nodes) or not all(i.location.valid() for i in a.nodes):continue
   pts=[(i.lon,i.lat) for i in a.nodes];x,y=pts[len(pts)//2]
   if a.is_closed():
    x=sum(p[0] for p in pts[:-1])/max(1,len(pts)-1);y=sum(p[1] for p in pts[:-1])/max(1,len(pts)-1)
  elif a.location.valid():x,y=a.location.lon,a.location.lat
  else:continue
  if poi:add(poi,x,y,nm or t.get('brand','') or t.get('ref',''))
  if not kind:continue
  if kind in ('river','bridge','link'):
   start=0
   for j in range(1,len(pts)):
    u,v=pts[start]
    if j==len(pts)-1 or j-start>=24 or math.hypot(pts[j][0]-u,pts[j][1]-v)>.0016:
     add(kind,*pts[(j+start)//2],nm,0,pts[start:j+1]);start=j
   continue
  if len(pts)<4 or not a.is_closed():continue
  h=0
  if kind=='block':
   try:h=float(t.get('height') or float(t.get('building:levels','3'))*3.25)
   except ValueError:h=9
   h=round(max(3,min(90,h)))
  pts=pts[:-1: max(1,math.ceil((len(pts)-1)/(24 if kind=='block' else 80)))]
  add(kind,x,y,'',h,pts)
 flush()
 db.execute('CREATE INDEX scenery125 ON scene125(g)');db.commit()
 print(counts,flush=True)
if __name__=='__main__':
 with sqlite3.connect(sys.argv[2]) as db:
  db.executescript("PRAGMA journal_mode=OFF;PRAGMA synchronous=OFF;")
  extract(sys.argv[1],db)
