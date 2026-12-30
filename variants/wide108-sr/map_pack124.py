"""Create a standalone SR map ZIP; no APK or C4 code is built or modified.

Sources: a pinned Geofabrik Taiwan PBF (OSM/ODbL), and Tony's verified places v2.
The graph is for the SR display only. It is not a legal routing or vehicle-control graph.
"""
import argparse
import collections
import datetime
import gzip
import hashlib
import json
import math
import re
import sqlite3
import tempfile
import unicodedata
from pathlib import Path
from zipfile import ZipFile, ZIP_STORED, ZIP_DEFLATED
from houses116 import build_houses

ROAD_TYPES = set('motorway trunk primary secondary tertiary unclassified residential living_street service road motorway_link trunk_link primary_link secondary_link tertiary_link'.split())
POI_TYPES = set('amenity place shop tourism leisure railway public_transport station office hospital building highway aeroway historic natural man_made industrial craft landuse'.split())
TILE_RE = re.compile(r'tw_hcop/(59[0-9]{2}|60[0-9]{2}|61[0-4][0-9])_(10[5-9][0-9]|1[12][0-9]{2}|13[0-4][0-9]|1350)[.]json[.]gz')
def sha(path):
    with Path(path).open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()

def road(tags):
    return tags.get('highway') in ROAD_TYPES and all(tags.get(k) not in ('no','private') for k in ('access','motor_vehicle','motorcar'))

def speed(v):
    if v and re.fullmatch(r'[0-9]{1,3}',v) and 5 <= int(v) <= 130:
        return int(v)
    return 0

def lane(v):
    return int(v) if v and len(v)==1 and v in '12345678' else 0

def direction(t):
    one=t.get('oneway','')
    return -1 if one=='-1' else 1 if one in ('yes','1','true') or (one not in ('no','0','false') and (t.get('highway')=='motorway' or t.get('junction')=='roundabout')) else 0

def labels(t):
    names = [t.get(k,'') for k in ('name:zh-Hant','name:zh','name','ref','alt_name')]
    return list(dict.fromkeys(x.strip()[:120] for n in names for x in n.split(';') if x.strip()))[:12]

def cuts(ids, junctions):
    yield 0
    for i in range(1,len(ids)-1):
        if i%128==0 or ids[i] in junctions:
            yield i
    yield len(ids)-1

def rows(wid, ids, pts, tags, junctions):
    d=direction(tags);one=tags.get('oneway','')
    f,b=lane(tags.get('lanes:forward')),lane(tags.get('lanes:backward'))
    if one in ('yes','1','true'):f,b=f or lane(tags.get('lanes')),0
    elif one=='-1':f,b=0,b or lane(tags.get('lanes'))
    if d>0:b=0
    if d<0:f=0
    cs=list(cuts(ids,junctions))
    for a,z in zip(cs,cs[1:]):
        p=pts[a:z+1]
        # Ignore zero-length rows; preserve endpoints of genuine OSM segments.
        if len(set(p))<2:continue
        row=[f'{wid}:{a}:{z}',labels(tags),d,'|'.join(tags.get(k,default)[:30] for k,default in [('layer','0'),('bridge','no'),('tunnel','no')]),
             speed(tags.get('maxspeed:forward') or tags.get('maxspeed')),speed(tags.get('maxspeed:backward') or tags.get('maxspeed')),
             p,ids[a],ids[z]]
        if f or b:row.append([f,b])
        yield row

def cell_keys(points):
    # Replicate a segment into its traversed cells. A small bbox per pair
    # covers a crossing even when neither node is inside the crossed tile.
    keys=set()
    for a,b in zip(points,points[1:]):
        x1,x2=sorted((int(a[0]/.02),int(b[0]/.02)))
        y1,y2=sorted((int(a[1]/.02),int(b[1]/.02)))
        for x in range(x1,x2+1):
            for y in range(y1,y2+1):
                key=f'tw_hcop/{x}_{y}.json.gz'
                if TILE_RE.fullmatch(key):keys.add(key)
    return keys

class Spool:
    def __init__(self, root):
        self.root=root;self.open=collections.OrderedDict();self.keys=set()
    def add(self,key,line):
        self.keys.add(key)
        f=self.open.pop(key,None)
        if f is None:
            if len(self.open)>=80:self.open.popitem(last=False)[1].close()
            f=(self.root/Path(key).name).open('ab')
        self.open[key]=f
        f.write(line+b'\n')
    def close(self):
        for f in self.open.values():f.close()
        self.open.clear()

def normal(v):
    return re.sub(r'[\s,，.．\-·]','',unicodedata.normalize('NFKC',v).lower().replace('臺','台'))

def build_osm(pbf,root,archive):
    import osmium as o
    hdr=o.FileProcessor(pbf).header.get('osmosis_replication_timestamp')
    if not hdr:raise ValueError('PBF data timestamp required')
    date=datetime.date.fromisoformat(hdr[:10]).isoformat()
    seen=set();shared=set()
    for w in o.FileProcessor(pbf,o.osm.WAY).with_filter(o.filter.KeyFilter('highway')):
        if not road(w.tags) or len(w.nodes)<2:continue
        for n in w.nodes:
            if n.ref in seen:shared.add(n.ref)
            else:seen.add(n.ref)
    del seen
    print(f'{date}: {len(shared)} shared road nodes',flush=True)
    db=sqlite3.connect(root/'tw104.db')
    db.executescript('PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF; CREATE TABLE poi(name TEXT, addr TEXT, lat REAL, lon REAL, q TEXT, kind TEXT);')
    index=set();spool=Spool(root);edges=0
    try:
        f=o.FileProcessor(pbf,o.osm.NODE|o.osm.WAY).with_locations('flex_mem').with_filter(o.filter.KeyFilter('highway','name','name:zh-Hant','name:zh'))
        for n in f:
            t=n.tags;is_way=n.is_way()
            if is_way and road(t) and len(n.nodes)>=2:
                if all(x.location.valid() for x in n.nodes):
                    pts=[(round(x.lon,7),round(x.lat,7)) for x in n.nodes]
                    if all(118<=x<123 and 21<=y<27 for x,y in pts):
                        for row in rows(n.id,[x.ref for x in n.nodes],pts,t,shared):
                            keys=cell_keys(row[6])
                            if not keys:continue
                            # format and row size are bounded on the receiving SR.
                            line=json.dumps(row,separators=(',',':'),ensure_ascii=False).encode()
                            if len(line)>64000:raise ValueError('large road segment')
                            for k in keys:spool.add(k,line)
                            edges+=1
            name=t.get('name:zh-Hant') or t.get('name:zh') or t.get('name')
            if not name or len(name)>120 or not any(k in t for k in POI_TYPES):continue
            if is_way:
                if len(n.nodes)<2:continue
                loc=n.nodes[len(n.nodes)//2].location
            else:loc=n.location
            if not loc.valid():continue
            lat,lon=loc.lat,loc.lon
            if not (21<lat<27 and 118<lon<123):continue
            key=(name,round(lat,3),round(lon,3))
            if key in index:continue
            index.add(key)
            addr=''.join(dict.fromkeys(t.get('addr:'+k,'') for k in ('city','district','suburb','street','housenumber')))[:140]
            q=normal(name+' '+addr+' '+name+' '+t.get('alt_name','')+' '+t.get('name:en',''))[:340]
            db.execute('INSERT INTO poi VALUES(?,?,?,?,?,?)',(name,addr,lat,lon,q,'道路參考點' if is_way and 'highway' in t else '地點'))
        db.commit()
        if len(index)<500000 or edges<900000 or not 5000<=len(spool.keys)<=15000:raise ValueError('incomplete Taiwan coverage')
        if not db.execute("SELECT count(*) FROM poi WHERE q LIKE '%台北車站%'").fetchone()[0]:raise ValueError('POI schema')
    finally:
        spool.close();db.close()
    for k in sorted(spool.keys):
        path=root/Path(k).name
        raw=b'{"r":['+b','.join(path.read_bytes().splitlines())+b'],"f":[],"c":[]}'
        if len(raw)>12*1024*1024:raise ValueError('tile exceeds SR reader capacity: '+k)
        zipped=gzip.compress(raw,compresslevel=5,mtime=0)
        if len(zipped)>3200000:raise ValueError('tile exceeds pack limit')
        archive.writestr(k,zipped,compress_type=ZIP_STORED);path.unlink()
    return date,edges,len(spool.keys),len(index)

def make(pbf,expected,navdata,dest,version):
    if not re.fullmatch(r'20[0-9]{8}',version) or dest.name!=f'taiwan-sr-map-v2-{version}.zip':raise ValueError('release name')
    if sha(pbf)!=expected:raise ValueError('Geofabrik SHA-256')
    meta=json.loads((navdata/'navigation-taiwan.json').read_text())
    if meta['version']!=1 or meta['country']!='taiwan':raise ValueError('Tony manifest')
    places=datetime.date.fromisoformat(meta['built']).isoformat()
    if places<'2026-12-25':raise ValueError('older addresses')
    if dest.exists():raise FileExistsError(dest)
    part=dest.with_suffix('.part')
    try:
        with tempfile.TemporaryDirectory() as temp,ZipFile(part,'w') as z:
            root=Path(temp)
            build_houses(navdata,root/'houses116.db')
            built,edges,tiles,poi=build_osm(pbf,root,z)
            if built<'2026-12-26':raise ValueError('older OSM')
            databases={}
            for name in ('tw104.db','houses116.db'):
                db=root/name
                with sqlite3.connect(f'file:{db}?mode=ro',uri=True) as c:
                    if c.execute('PRAGMA quick_check').fetchone()!=('ok',):raise ValueError('SQLite')
                databases[name]={'bytes':db.stat().st_size,'sha256':sha(db)}
                z.write(db,name,compress_type=ZIP_DEFLATED,compresslevel=5)
            m={'schema':1,'country':'taiwan','version':version,'roadsBuilt':built,'placesBuilt':places,'tiles':tiles,
               'databases':databases,'osmSha256':expected,'placesSha256':meta['files']['places']['sha256'],'attribution':'© OpenStreetMap contributors, ODbL'}
            from tunnel_index124 import generate,attach
            attach(z,m,generate(pbf))
            z.writestr('manifest.json',json.dumps(m,separators=(',',':'),ensure_ascii=False))
            print(json.dumps(dict(m,edges=edges,poi=poi),ensure_ascii=False),flush=True)
        if part.stat().st_size>650000000:raise ValueError('package too large')
        part.replace(dest)
        print(dest.stat().st_size,sha(dest),flush=True)
    finally:part.unlink(missing_ok=True)

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--pbf',required=True,type=Path);p.add_argument('--pbf-sha256',required=True)
    p.add_argument('--navdata',required=True,type=Path);p.add_argument('--version',required=True)
    p.add_argument('--out',required=True,type=Path);a=p.parse_args()
    make(a.pbf,a.pbf_sha256,a.navdata,a.out,a.version)
