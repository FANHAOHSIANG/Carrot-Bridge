"""Append directional counts to matched SR road segments. Do not infer half of a two-way total."""
import json,gzip,zipfile,osmium,sys
from collections import Counter
from array import array
ways={}
def count(tag):
    return int(tag) if tag and tag in '12345678' and len(tag)==1 else 0
class Counts(osmium.SimpleHandler):
    def way(self,w):
        t=w.tags
        if not 'highway' in t or len(w.nodes)<2:return
        one=t.get('oneway','')
        f,b=count(t.get('lanes:forward')),count(t.get('lanes:backward'))
        if one in ('yes','1','true'):f,b=f or count(t.get('lanes')),0
        elif one=='-1':f,b=0,b or count(t.get('lanes'))
        if not (f or b):return
        ways[w.id]=(f,b,array('Q',(n.ref for n in w.nodes)))
def enhance(r):
    if len(r)!=9:return None
    info=ways.get(int(str(r[0]).split(':')[0]))
    if not info or r[7]==r[8]:return None
    f,b,nodes=info
    try:a,c=nodes.index(r[7]),nodes.index(r[8])
    except ValueError:return None
    if nodes.count(r[7])>1 or nodes.count(r[8])>1:return None
    if a>c:f,b=b,f
    if r[2]>0:b=0
    if r[2]<0:f=0
    if f or b:
        r.append([f,b])
        return 1
if __name__=='__main__':
    Counts().apply_file(sys.argv[1])
    print('Tagged OSM ways',len(ways),flush=True)
    seen=set()
    with zipfile.ZipFile('Carrot-Bridge-wide103-SR-TW.apk') as z,zipfile.ZipFile('/tmp/counts.zip','w') as out:
        for p in z.namelist():
            if not p.startswith('assets/tw_hcop/') or not p.endswith('.json.gz'):continue
            tile=json.loads(gzip.decompress(z.read(p)))
            rows=[r[0] for r in tile['r'] if enhance(r)]
            if rows:
                seen.update(rows)
                out.writestr(p,gzip.compress(json.dumps(tile,ensure_ascii=False,separators=(',',':')).encode(),compresslevel=3,mtime=0))
    print('Unique directional segments',len(seen))
    assert len(seen)>10000

