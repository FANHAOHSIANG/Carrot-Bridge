#!/usr/bin/env bash
# From variants/wide108-sr. Inputs are the generated HTML or an existing SR APK.
set -euo pipefail
source_ui=${1:-/tmp/new.html}
report=${2:-/tmp/sr-hybrid-report}
mkdir -p "$report"
work_hybrid=$(mktemp -d)
bt="$ANDROID_HOME/build-tools/35.0.0"
lib="$ANDROID_HOME/platforms/android-35/android.jar"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
cleanup_hybrid(){
  if [[ -n ${hybrid_pid:-} ]]; then
    timeout 8 adb emu kill >/dev/null 2>&1 || kill "$hybrid_pid" 2>/dev/null || true
  fi
  rm -rf "$work_hybrid"
}
trap cleanup_hybrid EXIT
mkdir -p "$work_hybrid"/{assets,classes,dex}
python3 - "$source_ui" "$work_hybrid/assets/index.html" <<'PY' | tee "$report/source.txt"
import ast,hashlib,sys,zipfile
from pathlib import Path
source=Path('test_drive116.py')
ui=Path(sys.argv[1])
if ui.suffix=='.apk':
    with zipfile.ZipFile(ui) as z: page=z.read('assets/sr103.html').decode()
else:
    page=ui.read_text()
assert all(k in page for k in ('id="classic125"','id="fusion125"','id="enhance125"','const fusion125=','function render(now)'))
print('Hybrid WebView HTML SHA-256',hashlib.sha256(page.encode()).hexdigest())
fixture={s.targets[0].id:ast.literal_eval(s.value) for s in ast.parse(source.read_text()).body
         if isinstance(s,ast.Assign) and isinstance(s.targets[0],ast.Name) and s.targets[0].id in ('INIT','DRIVE')}
init=fixture["INIT"]+';window.setInterval=()=>0;window.onerror=(m,s,l)=>console.log("HYBRID FAIL line "+l+" "+m);'
test='('+fixture['DRIVE']+')();\n'+Path('test_installer/hybrid.js').read_text()
assert page.count('</html>')==1 and '<script>' in page
page=page.replace('<script>','<script>'+init+'</script><script>',1)
page=page.replace('</html>','<script>'+test+'</script></html>')
Path(sys.argv[2]).write_text(page)
PY
cat > "$work_hybrid/AndroidManifest.xml" <<'XML'
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="org.carrotbridge.hybridtest">
 <uses-sdk android:minSdkVersion="31" android:targetSdkVersion="35"/>
 <application android:allowBackup="false" android:theme="@android:style/Theme.Material.NoActionBar.Fullscreen" android:hardwareAccelerated="true">
  <activity android:name=".HybridTest" android:exported="true" android:configChanges="keyboardHidden|orientation|screenSize|smallestScreenSize|density"/>
 </application>
</manifest>
XML
javac --release 8 -cp "$lib" -d "$work_hybrid/classes" test_installer/HybridTest.java
"$bt/d8" --min-api 31 --lib "$lib" --output "$work_hybrid/dex" "$work_hybrid"/classes/org/carrotbridge/hybridtest/*.class
"$bt/aapt2" link --manifest "$work_hybrid/AndroidManifest.xml" -I "$lib" -A "$work_hybrid/assets" -o "$work_hybrid/test.apk"
(cd "$work_hybrid/dex" && zip -q ../test.apk classes.dex)
"$bt/zipalign" -f 4 "$work_hybrid/test.apk" "$work_hybrid/aligned.apk"
keytool -genkeypair -keystore "$work_hybrid/fixture.p12" -alias fixture -keyalg RSA -keysize 2048 -validity 2 -storepass android -dname "CN=Emulator Test"
"$bt/apksigner" sign --ks "$work_hybrid/fixture.p12" --ks-pass pass:android "$work_hybrid/aligned.apk"
"$bt/apksigner" verify "$work_hybrid/aligned.apk"
"$bt/aapt" dump permissions "$work_hybrid/aligned.apk" > "$work_hybrid/permissions.txt"
if grep -q uses-permission "$work_hybrid/permissions.txt";then exit 1;fi

if [[ ${HYBRID_BOOT:-0} == 1 ]];then
  test -r /dev/kvm && test -w /dev/kvm
  export ANDROID_AVD_HOME="$work_hybrid/avds" ANDROID_SERIAL=emulator-5554
  mkdir -p "$ANDROID_AVD_HOME"
  image='system-images;android-31;google_apis;x86_64'
  avdmanager create avd -n hybrid -k "$image" --path "$ANDROID_AVD_HOME/hybrid.avd" --force <<<no
  cfg="$ANDROID_AVD_HOME/hybrid.avd/config.ini"
  sed -i -E '/^(hw.lcd.(width|height|density)|skin.(name|path|dynamic))[[:space:]]*=/d' "$cfg"
  printf '\nhw.lcd.width=900\nhw.lcd.height=1440\nhw.lcd.density=320\nskin.dynamic=yes\nskin.name=900x1440\n' >> "$cfg"
  printf 'avd.ini.encoding=UTF-8\npath=%s/hybrid.avd\ntarget=android-31\n' "$ANDROID_AVD_HOME" > "$ANDROID_AVD_HOME/hybrid.ini"
  emulator -list-avds | grep -Fx hybrid
  adb start-server
  emulator @hybrid -port 5554 -no-window -no-audio -no-boot-anim -no-snapshot -no-metrics -accel on -gpu swiftshader_indirect -memory 3072 >"$work_hybrid/emulator.log" 2>&1 &
  hybrid_pid=$!
  timeout 120 adb wait-for-device
  timeout 300 bash -c 'until adb shell getprop sys.boot_completed 2>/dev/null | grep -q 1; do sleep 2; done'
fi
[[ "$(adb get-serialno)" =~ ^emulator-[0-9]+$ ]]
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell svc power stayon true
adb shell wm size 1440x810
adb shell wm density 160
sleep 3
adb install "$work_hybrid/aligned.apk"
adb logcat -c
adb shell am start -W -n org.carrotbridge.hybridtest/.HybridTest
python3 - "$report" <<'PY'
from pathlib import Path
import subprocess as sp,sys,time
report=Path(sys.argv[1])
def adb(*args): return sp.check_output(['adb',*args],timeout=20)
expected=['classic','enhanced','fusion','gps','tunnel','recovery','split']
shots=[]
end=time.monotonic()+150
while time.monotonic()<end:
    time.sleep(.35)
    log=adb('logcat','-d','-s','SrHybridTest','AndroidRuntime').decode(errors='replace')
    (report/'webview.txt').write_text('\n'.join(l for l in log.splitlines() if 'SrHybridTest' in l))
    if 'HYBRID FAIL' in log or 'FATAL EXCEPTION' in log: raise RuntimeError(log[-2800:])
    if len(shots)<len(expected):
        name=expected[len(shots)]
        if 'HYBRID SNAP '+name in log:
            png=adb('exec-out','screencap','-p')
            assert png.startswith(b'\x89PNG') and len(png)>12000,name
            (report/(name+'.png')).write_bytes(png)
            shots.append(name)
            adb('shell','input','keyevent','KEYCODE_SPACE')
    if 'HYBRID PASS' in log:
        assert shots==expected
        assert len(set((report/(k+'.png')).read_bytes() for k in shots))==len(shots)
        print((report/'webview.txt').read_text())
        break
else: raise RuntimeError('WebView timed out: '+log[-2600:])
PY
adb shell am force-stop org.carrotbridge.hybridtest
adb shell wm size reset
adb shell wm density reset
if command -v ffmpeg >/dev/null;then
  ffmpeg -hide_banner -loglevel error -y -i "$report/classic.png" -i "$report/enhanced.png" -i "$report/fusion.png" \
    -filter_complex 'vstack=inputs=3,scale=1080:-2' -frames:v 1 "$report/three-modes.png"
fi

# Install the actual package too, with only the temporary emulator certificate.
# Use the launcher declared by the merged manifest and never upload an APK.
if [[ "$source_ui" == *.apk && ${HYBRID_BOOT:-0} == 1 ]]; then
  "$bt/apksigner" sign --ks "$work_hybrid/fixture.p12" --ks-pass pass:android --min-sdk-version 31 --out "$work_hybrid/smoke.apk" "$source_ui"
  adb install "$work_hybrid/smoke.apk"
  pkg=com.jixiexiaoge.drivingassist.srtw
  adb logcat -b crash -c
  activity=$(adb shell cmd package resolve-activity --brief "$pkg" | tail -1 | tr -d '\r')
  [[ "$activity" == "$pkg/"* ]]
  adb shell am start -W -n "$activity" | tee "$report/startup.txt"
  sleep 10
  adb logcat -b crash -d | tail -60
  adb shell pidof "$pkg" | tee -a "$report/startup.txt"
  adb shell am force-stop "$pkg"
fi
