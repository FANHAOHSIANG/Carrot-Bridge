"""Fetch only the pinned OSM and Tony input data; refuse source changes."""
import json
import re
import subprocess
import sys
from pathlib import Path
from map_pack124 import sha, make
import zstandard

def fetch(url,path,expected):
    if not re.fullmatch('[a-f0-9]{64}',expected):raise ValueError('digest')
    subprocess.run(['curl','-4','--fail','--location','--silent','--show-error','--retry','7','--retry-all-errors','--connect-timeout','20','--max-time','600',url,'-o',str(path)],check=True)
    if sha(path)!=expected:raise ValueError('source changed: '+path.name)

def main(source,root):
    cfg=json.loads(source.read_text())
    root.mkdir(parents=True,exist_ok=True)
    name=cfg['geofabrik_file'];version=cfg['version']
    if not re.fullmatch(r'taiwan-[0-9]{6}[.]osm[.]pbf',name) or not re.fullmatch(r'20[0-9]{8}',version):raise ValueError('source')
    pbf=root/name;manifest=root/'navigation-taiwan.json';packed=root/'taiwan-places.zst'
    fetch('https://download.geofabrik.de/asia/taiwan/'+name,pbf,cfg['geofabrik_sha256'])
    base='https://github.com/TonyBinheWu/sunnypilot/releases/download/navigation-data/'
    fetch(base+'navigation-taiwan.json',manifest,cfg['tony_manifest_sha256'])
    meta=json.loads(manifest.read_text())
    row=meta['files']['places']
    if meta['country']!='taiwan' or meta['version']!=1 or row['name']!='taiwan-places.zst' or not 0<row['size']<240000000:raise ValueError('places format')
    fetch(base+row['name'],packed,cfg['tony_places_download_sha256'])
    if packed.stat().st_size!=row['bytes']:raise ValueError('compressed size')
    out=root/'taiwan.places'
    with packed.open('rb') as src,out.open('wb') as dst,zstandard.ZstdDecompressor().stream_reader(src) as stream:
        count=0
        while block:=stream.read(131072):
            count+=len(block)
            if count>row['size']:raise ValueError('places exceeds manifest')
            dst.write(block)
    if count!=row['size'] or sha(out)!=row['sha256']:raise ValueError('places checksum')
    make(pbf,cfg['geofabrik_sha256'],root,root/f'taiwan-sr-map-v2-{version}.zip',version)

if __name__=='__main__':
    main(Path(sys.argv[1]),Path(sys.argv[2]))
