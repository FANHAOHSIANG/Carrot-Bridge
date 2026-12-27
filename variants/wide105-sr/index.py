"""Build an offline name index from Geofabrik Taiwan (OSM, ODbL)."""
import osmium,sqlite3,unicodedata,re,sys
db=sqlite3.connect('/tmp/tw.db')
db.executescript('PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF; CREATE TABLE poi(name TEXT, addr TEXT, lat REAL, lon REAL, q TEXT, kind TEXT);')
def normal(v):
    return re.sub(r'[\s,，.．\-·]','',unicodedata.normalize('NFKC',v).lower().replace('臺','台'))
seen=set()
class Places(osmium.SimpleHandler):
    def add(self,n,way):
        t=n.tags
        name=t.get('name:zh-Hant') or t.get('name:zh') or t.get('name')
        if not name or len(name)>120:return
        if not any(k in t for k in ('amenity','place','shop','tourism','leisure','railway','public_transport','station','office','hospital','building','highway','aeroway','historic','natural','man_made','industrial','craft','landuse')):return
        if way:
            if len(n.nodes)<2:return
            loc=n.nodes[len(n.nodes)//2].location
        else:loc=n.location
        if not loc.valid():return
        lat,lon=loc.lat,loc.lon
        if not (21<lat<27 and 118<lon<123):return
        key=(name,round(lat,3),round(lon,3))
        if key in seen:return
        seen.add(key)
        addr=''.join(dict.fromkeys(t.get('addr:'+k,'') for k in ['city','district','suburb','street','housenumber']))[:140]
        q=normal(name+' '+addr+' '+name+' '+t.get('alt_name','')+' '+t.get('name:en',''))[:340]
        kind='道路參考點' if way and 'highway' in t else '地點'
        db.execute('INSERT INTO poi VALUES(?,?,?,?,?,?)',(name,addr,lat,lon,q,kind))
    def node(self,n):self.add(n,False)
    def way(self,n):self.add(n,True)
Places().apply_file(sys.argv[1],locations=True,idx='flex_mem')
db.commit()
print('Taiwan entries:',len(seen))
assert len(seen)>50000 and db.execute("select count(*) from poi where q like '%台北車站%'").fetchone()[0]
db.close()
