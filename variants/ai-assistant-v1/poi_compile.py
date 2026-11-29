"""Compile Taiwan Tourism Administration open data into a minimal offline destination index."""
import argparse,json,math,zipfile,hashlib,sys
from pathlib import Path
SOURCES={'Attraction':7777,'Restaurant':7779,'Hotel':7780}
def clean(v):
    return ' '.join(str(v).replace('\t',' ').replace('\r',' ').replace('\n',' ').split())[:240] if isinstance(v,(str,int,float)) else ''
def address(v):
    if isinstance(v,str):return clean(v)
    if isinstance(v,dict):
        vals=[clean(v.get(k)) for k in ('City','Town','Village','StreetAddress','Address','AddressText')]
        return clean(''.join(x for x in vals if x))
    return ''
def walk(o,kind):
    if isinstance(o,list):
        for item in o:yield from walk(item,kind)
    elif isinstance(o,dict):
        name=clean(o.get(kind+'Name'))
        if name and 'PositionLat' in o and 'PositionLon' in o:
            try:
                lat,lon=float(o['PositionLat']),float(o['PositionLon'])
                if math.isfinite(lat) and math.isfinite(lon) and 21.8<=lat<=26.6 and 118<=lon<=123:
                    addr=address(o.get('PostalAddress')) or clean(o.get('Address'))
                    city=clean(o.get('City')) or clean(o.get('LocatedCities'))
                    yield (name,addr or city,format(lat,'.7f'),format(lon,'.7f'),kind)
            except (ValueError,TypeError):pass
        for value in o.values():
            if isinstance(value,(list,dict)):yield from walk(value,kind)
def read_zip(path,kind):
    rows=set()
    with zipfile.ZipFile(path) as z:
        for i in z.infolist():
            if not i.filename.lower().endswith('.json'):continue
            if i.file_size>200*1024*1024:raise ValueError('oversize source')
            data=json.loads(z.read(i).decode('utf-8-sig'))
            rows.update(walk(data,kind))
    if not rows:raise ValueError('No valid coordinate records: '+kind)
    return rows
def main():
    p=argparse.ArgumentParser();p.add_argument('source_dir',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
    rows=set()
    for kind in SOURCES:
        f=a.source_dir/(kind+'.zip')
        found=read_zip(f,kind);rows.update(found)
        print(kind,len(found),'sha256',hashlib.sha256(f.read_bytes()).hexdigest())
    a.output.write_text('\n'.join('\t'.join(row) for row in sorted(rows))+'\n',encoding='utf-8')
    print('Total government POI records',len(rows))
if __name__=='__main__':main()
