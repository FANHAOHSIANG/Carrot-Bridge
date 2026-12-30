"""Verify the standalone map contents without installing an APK."""
import gzip
import json
import sqlite3
import sys
import tempfile
from pathlib import Path
from zipfile import ZipFile
from map_pack124 import TILE_RE, sha
version,json_path=Path(sys.argv[1]),Path(sys.argv[2])
source=json.loads(json_path.read_text())
with ZipFile(version) as z:
    assert z.testzip() is None
    m=json.loads(z.read('manifest.json'))
    assert m['schema']==2 and m['country']=='taiwan'
    assert m['version']==source['version'] and m['osmSha256']==source['geofabrik_sha256']
    tiles={n for n in z.namelist() if TILE_RE.fullmatch(n)}
    assert m['tiles']==len(tiles) and 5000<=len(tiles)<=15000
    assert len(z.namelist())==len(tiles)+4
    import hashlib
    raw=z.read("tunnels.json");ts=m["tunnels"]
    assert hashlib.sha256(raw).hexdigest()==ts["sha256"] and len(raw)==ts["bytes"]
    assert ts["built"]==m["roadsBuilt"] and ts["source"]==m["osmSha256"]
    assert len(json.loads(raw)["roads"])==ts["segments"]>0
    ids=set();lanes=set()
    for name in tiles:
        tile=json.loads(gzip.decompress(z.read(name)))
        assert set(tile)=={'r','f','c'} and not tile['f'] and not tile['c'] and tile['r']
        for r in tile['r']:
            assert len(r) in (9,10) and r[2] in (-1,0,1) and len(r[6])>=2
            assert isinstance(r[7],int) and isinstance(r[8],int)
            ids.add(r[0])
            if len(r)==10:
                assert len(r[9])==2 and all(type(c) is int and 0<=c<=8 for c in r[9])
                lanes.add(r[0])
    assert len(ids)>900000 and len(lanes)>30000
    for x,y in [(121.549,25.040),(120.970,24.802),(121.014,24.823),(120.683,24.138),(120.210,22.993),(120.306,22.632),(121.610,23.976)]:
        assert f'tw_hcop/{int(x/.02)}_{int(y/.02)}.json.gz' in tiles
    with tempfile.TemporaryDirectory() as d:
        for n,t,min_rows in [('tw104.db','poi',500000),('houses116.db','house',150000)]:
            p=Path(z.extract(n,d)); expected=m['databases'][n]
            assert p.stat().st_size==expected['bytes'] and sha(p)==expected['sha256']
            with sqlite3.connect(p.resolve().as_uri()+'?mode=ro',uri=True) as c:
                assert c.execute('PRAGMA quick_check').fetchone()==('ok',)
                assert c.execute('select count(*) from '+t).fetchone()[0]>=min_rows
    print(f'PASS actual pack: {len(tiles)} tiles, {len(ids)} road segments, {len(lanes)} direction-tagged segments, 7 city tiles, both indexes')
