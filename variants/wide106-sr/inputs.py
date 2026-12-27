from zipfile import ZipFile
from pathlib import Path
from hashlib import sha1,sha256
import subprocess
def fetch(url,name):
    subprocess.run(['curl','-4','-fsSL','--retry','6','--retry-all-errors',url,'-o',name],check=True)
    return Path(name).read_bytes()
data=fetch('https://github.com/FANHAOHSIANG/Carrot-Bridge/releases/download/carrot-bridge-sr-tw-v105/Carrot-Bridge-wide105-SR-TW.apk','/tmp/map.apk')
assert sha256(data).hexdigest()=='20f38c149567e9ae4853b2e1356d7011617068f75d6a5e4e5c8dcf5df9f4ae6b'
with ZipFile('/tmp/map.apk') as z, ZipFile('/tmp/counts.zip','w') as dst:
    Path('/tmp/tw.db').write_bytes(z.read('assets/tw104.db'))
    for n in z.namelist():
        if n.startswith('assets/tw_hcop/') and n.endswith('.json.gz'):dst.writestr(n,z.read(n))
pins={
  "lane.onnx": "09192b6f5fb62031b4d1f563e22c9219415bced1",
  "vision/LICENSE": "d645695673349e3947e8e5ae42332d0ac3164cd7",
  "vision/LSTR-LICENSE.txt": "247ff3cb7e364dd1fbfec2a7e14f87809503b3cb",
  "vision/NOTICE.txt": "d8f31d04057a3135670d7430f8289d8644ccaef6",
  "vision/lstr.onnx": "fb8aeb17a678fdb9c335bab5af4a98d8ece303c0",
  "vision/vehicle.onnx": "647b209cd477889e698d0bd20bf5279b54c49700"
}
for path,blob in pins.items():
    name='/tmp/'+Path(path).name
    b=fetch('https://raw.githubusercontent.com/yuzucheng/amapnavi-sr/343056c0ed68e900307baae60732d6053ccea6ec/app/src/main/assets/'+path,name)
    print(name,len(b),sha256(b).hexdigest(),flush=True)
    assert sha1(('blob %d\0'%len(b)).encode()+b).hexdigest()==blob
b=fetch('https://repo.maven.apache.org/maven2/com/microsoft/onnxruntime/onnxruntime-android/1.22.0/onnxruntime-android-1.22.0.aar','/tmp/ort.aar')
print('AAR SHA256',sha256(b).hexdigest())
with ZipFile('/tmp/ort.aar') as z:
    print([n for n in z.namelist() if n.endswith('.so')])
    z.extract('classes.jar','/tmp')

assert sha256(b).hexdigest()=='04a4617a9c797cf49225595e45b5546081cb34c86ac817581141577d3b7dbfe2'
fetch('https://raw.githubusercontent.com/microsoft/onnxruntime/v1.22.0/LICENSE','/tmp/ORT-LICENSE.txt')
