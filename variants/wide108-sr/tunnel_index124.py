"""Generate tunnel geometry from the very same pinned OSM input as SR roads."""
import hashlib,json
from zipfile import ZIP_DEFLATED

def attach(z,m,data):
    geo=json.loads(data)
    if not 1<=len(geo['roads'])<=15000 or len(data)>4000000:raise ValueError('tunnel coverage')
    m['schema']=2
    m['tunnels']={'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data),'segments':len(geo['roads']),'built':m['roadsBuilt'],'source':m['osmSha256']}
    z.writestr('tunnels.json',data,compress_type=ZIP_DEFLATED)

def generate(pbf):
    import osmium as o,json,math
    # Keep directional road geometry and only signed exits mapped on a wall.
    f=o.FileProcessor(str(pbf),o.osm.WAY).with_filter(o.filter.TagFilter(('tunnel','yes'),('tunnel','building_passage'))).with_filter(o.filter.KeyFilter('highway'))
    ways=[];nodes=set()
    for w in f:
     h=w.tags.get("highway","")
     if h.split('_')[0] not in ('motorway','trunk','primary','secondary','tertiary','unclassified','residential') or w.tags.get('access') in ('private','no'):continue
     pts=[v.ref for v in w.nodes];nodes.update(pts)
     ways.append([pts,w.tags.get("oneway",'yes' if h=='motorway' else 'no'),w.tags.get("ref",'')])
    loc={};egress=[]
    for v in o.FileProcessor(str(pbf),o.osm.NODE).with_filter(o.filter.IdFilter(list(nodes))):
     if v.id in nodes:loc[v.id]=[round(v.location.lon,6),round(v.location.lat,6)]
    for v in o.FileProcessor(str(pbf),o.osm.NODE).with_filter(o.filter.TagFilter(('highway','emergency_exit'),('emergency','emergency_exit'))):
     if v.tags.get('highway')=='emergency_exit' or v.tags.get('emergency')=='emergency_exit':egress.append([round(v.location.lon,6),round(v.location.lat,6)])
    paths=[]
    for ids,one,ref in ways:
     if len(ids)<2 or not all(i in loc for i in ids):continue
     if one=='-1':ids.reverse()
     paths.append((ids,one in ('yes','1','true','-1')))
    # Join only unique connections. Do not bridge gaps, branches or opposing carriageways.
    from collections import defaultdict
    orig=defaultdict(list);dest=defaultdict(list)
    for k,(ids,one) in enumerate(paths):
     orig[ids[0]].append(k);dest[ids[-1]].append(k)
    out=[];done=set()
    for k,(ids,one) in enumerate(paths):
     if k in done:continue
     done.add(k);ids=ids[:]
     for back in [False,True]:
      while True:
       a=ids[0] if back else ids[-1]
       if len(orig[a])!=1 or len(dest[a])!=1:break
       p=(dest if back else orig)[a][0]
       if p in done or paths[p][1]!=one:break
       done.add(p)
       ids=paths[p][0][:-1]+ids if back else ids+paths[p][0][1:]
     pts=[loc[i] for i in ids]
     length=sum(math.hypot((a[0]-b[0])*101000,(a[1]-b[1])*111200) for a,b in zip(pts,pts[1:]))
     if length>=65:out.append([int(one),pts])
    return json.dumps(dict(roads=out,exits=egress),separators=(",",":")).encode()
