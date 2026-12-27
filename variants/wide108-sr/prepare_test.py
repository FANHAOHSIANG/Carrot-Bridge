"""Retrieve road/POI data for the paired desktop test and verify uncompressed hashes."""
import hashlib
import json
from pathlib import Path
import subprocess
import zstandard
import valhalla

root=Path('navdata')
base='https://github.com/TonyBinheWu/sunnypilot/releases/download/navigation-data/'
def download(name):
  target=root/name
  subprocess.run(['curl','-fsSL','--retry','4',base+name,'-o',str(target)],check=True)
  return target
manifest=json.loads(download('navigation-taiwan.json').read_text())
assert manifest['version']==1 and manifest['country']=='taiwan'
for kind,name in [('places','taiwan-places.zst'),('roads','taiwan-roads.tar.zst')]:
  row=manifest['files'][kind]
  assert row['name']==name and 0<row['size']<2**31
  target=root/('taiwan.tar' if kind=='roads' else 'taiwan.places')
  with download(name).open('rb') as src,target.open('wb') as dst:
    zstandard.ZstdDecompressor().copy_stream(src,dst)
  with target.open('rb') as f:
    assert target.stat().st_size==row['size'] and hashlib.file_digest(f,'sha256').hexdigest()==row['sha256']
(root/'lib').symlink_to(Path(valhalla.__file__).resolve().parent.parent,target_is_directory=True)
