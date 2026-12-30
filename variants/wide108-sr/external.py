import base64, hashlib, json, os, pathlib, subprocess, sys
from pathlib import Path
from version import CERT, VERSION,CODE,PACKAGE
def digest(f):
    with open(f,'rb') as stream:return hashlib.file_digest(stream,'sha256').hexdigest()
def run(*args):subprocess.run(args,check=True)
def output(*args):return subprocess.check_output(args,text=True)
bt=Path(os.environ['ANDROID_HOME'])/'build-tools/35.0.0'
jar=bt/'lib/apksigner.jar'
run('javac','-cp',jar,'ExternalSigner.java')
cert=subprocess.check_output(['openssl','x509','-in','signer.pem','-outform','der'])
assert hashlib.sha256(cert).hexdigest()==CERT
sign=sys.argv[1]=='complete'
if sign:
    auth=json.loads(Path('approved.json').read_text())
    assert auth['version']==VERSION and auth['cert']==CERT
Path('release').mkdir(exist_ok=True)
for kind,file,vc in [('prior','prior.apk',CODE-(2 if VERSION == 127 else 1)),('current','unsigned.apk',CODE)]:
    apk=Path('out')/file
    sha=digest(apk)
    badge=output(bt/'aapt','dump','badging',apk).splitlines()[0]
    print(badge)
    assert f"name='{PACKAGE}' versionCode='{vc}'" in badge
    dest=Path('release')/f'Carrot-Bridge-wide{VERSION}-SR-TW.apk' if kind=='current' else Path('upgrade-test.apk')
    args=['java','-cp',str(jar)+':.','ExternalSigner',apk,dest]
    if sign:
        assert auth[kind]['sha']==sha
        run(*args,auth[kind]['signature'])
        report=output(bt/'apksigner','verify','--min-sdk-version','31','--verbose','--print-certs',dest)
        assert 'Verified using v3 scheme (APK Signature Scheme v3): true' in report
        assert 'Signer #1 certificate SHA-256 digest: '+CERT in report
        run(bt/'zipalign','-P','16','-c','4',dest)
        print('Verified',kind,vc,CERT)
    else:
        req=Path('request.bin')
        req.unlink(missing_ok=True)
        run(*args)
        print('SR_SIGN_REQUEST',kind,sha,base64.b64encode(req.read_bytes()).decode(),flush=True)
if sign:
    Path('release/SHA256SUMS.txt').write_text(digest(dest)+'  '+dest.name+'\n')
    Path('release/SIGNER.sha256').write_text(CERT+'\n')
