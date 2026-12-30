#!/usr/bin/env bash
set -euo pipefail
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
image='system-images;android-31;google_apis;x86_64'
export ANDROID_USER_HOME="$HOME/.android" ANDROID_AVD_HOME="$HOME/.android/avd"
mkdir -p "$ANDROID_AVD_HOME"
sudo chown "$(id -u)" /dev/kvm
sdkmanager --install 'platform-tools' 'emulator' "$image" >/tmp/sdk-install.log || { tail /tmp/sdk-install.log; exit 1; }
printf 'no\n' | avdmanager create avd -n srtest -k "$image" --path "$ANDROID_AVD_HOME/srtest.avd" --force
cfg="$ANDROID_AVD_HOME/srtest.avd/config.ini"
test -s "$cfg"
# The default AVD can have a 320 px wide physical panel. WindowManager
# caps the logical override at twice the physical size on this image.
sed -i -E '/^(hw.lcd.(width|height|density)|skin.(name|path|dynamic))[[:space:]]*=/d' "$cfg"
printf '\nhw.lcd.width=900\nhw.lcd.height=1440\nhw.lcd.density=320\nskin.dynamic=yes\nskin.name=900x1440\n' >> "$cfg"
printf 'avd.ini.encoding=UTF-8\npath=%s/srtest.avd\ntarget=android-31\n' "$ANDROID_AVD_HOME" > "$ANDROID_AVD_HOME/srtest.ini"
emulator -list-avds | grep -Fx srtest
# Install the published SR115, independent of the synthetic upgrade fixture.
curl -fsSL --retry 4 'https://github.com/FANHAOHSIANG/Carrot-Bridge/releases/download/carrot-bridge-sr-tw-v115/Carrot-Bridge-wide115-SR-TW.apk' -o /tmp/sr115.apk
echo '0b1ffd5c645810ce262c297ff0f555bd9af369ce4b730a04746f107d7d18c6f2  /tmp/sr115.apk' | sha256sum -c -
adb start-server
emulator @srtest -no-window -no-audio -no-boot-anim -no-snapshot -no-metrics -gpu swiftshader_indirect -memory 3072 -partition-size 5000 >/tmp/sr-emulator.log 2>&1 &
pid=$!
trap 'tail -15 /tmp/sr-emulator.log; kill "$pid" || true' EXIT
for i in {1..60}; do
  kill -0 "$pid"
  if adb devices | grep -Eq '^emulator-'; then break; fi
  sleep 2
done
timeout 40 adb wait-for-device
timeout 300 bash -c 'until adb shell getprop sys.boot_completed 2>/dev/null | grep -q 1; do sleep 2; done'
adb root
adb wait-for-device
old=com.jixiexiaoge.drivingassist.sr96
pkg=com.jixiexiaoge.drivingassist.srtw
old_dir=/data/user/0/$old
dir=/data/user/0/$pkg
code=$(python3 -c 'from version import CODE;print(CODE)')
check_old() {
  adb shell pm list packages --show-versioncode "$old" | grep -F "package:$old versionCode:26122815"
  test "$old_uid" = "$(adb shell stat -c %u "$old_dir")"
  test "$sentinel" = "$(adb shell cat "$old_dir/sr115-marker")"
}
adb install /tmp/sr115.apk
old_uid=$(adb shell stat -c %u "$old_dir")
sentinel=$(openssl rand -hex 16)
adb shell "echo $sentinel > $old_dir/sr115-marker"
check_old
# Test only on the disposable Android 12 emulator started by this job.
test "${GITHUB_ACTIONS:-}" = true
[[ "$(adb get-serialno)" =~ ^emulator-[0-9]+$ ]]
test "$(adb shell getprop ro.build.version.sdk | tr -d '\r')" = 31
bt="$ANDROID_HOME/build-tools/35.0.0"
lib="$ANDROID_HOME/platforms/android-35/android.jar"
for version in 116 117 118 119 120 121 122 123; do
  curl -fsSL --retry 4 "https://github.com/FANHAOHSIANG/Carrot-Bridge/releases/download/carrot-bridge-sr-tw-v$version/Carrot-Bridge-wide$version-SR-TW.apk" -o "/tmp/sr$version.apk"
  "$bt/apksigner" verify --min-sdk-version 31 --print-certs "/tmp/sr$version.apk" > "/tmp/sr$version.cert"
  grep -F "Signer #1 certificate SHA-256 digest: $(python3 -c 'from version import CERT; print(CERT)')" "/tmp/sr$version.cert"
done
echo '4a0a0da90fd8a1d9205a1c0cd186130cab37f50fc8823870ffa208924811d272  /tmp/sr116.apk' | sha256sum -c -
echo '7855d4c7618646baf8a29a32406a685f4139d8e968c510f6c15e901acfb6b6f5  /tmp/sr117.apk' | sha256sum -c -
echo '4ea44f8b1c98a24ff36561e1598685de57cd7918d0bd47e98a579db38180ee08  /tmp/sr118.apk' | sha256sum -c -
echo '043a1835f473825cddc6567cc56efdc0efbf75ff5afbad996d4e2ded0d1bcdba  /tmp/sr119.apk' | sha256sum -c -
echo '0abf9fc662c4ac08e9ca8b6a22ad8ff21cd469bc8baede2618f54ce801c9fd53  /tmp/sr120.apk' | sha256sum -c -
echo 'ad255d546d7fa0f847aed26f6f45480e5c78789e67847b7a86b81d262bf0a849  /tmp/sr121.apk' | sha256sum -c -
echo '645376595d9d2b0a9447d7fe915849110844ad7bb182089ce42ef154837dfe2f  /tmp/sr122.apk' | sha256sum -c -
echo '7c973010533a3ad224e7676b7a1bd117523d80adb8d24e2bfb08f8506d2d71b5  /tmp/sr123.apk' | sha256sum -c -
mark_install() {
  adb install "/tmp/sr$1.apk"
  adb shell pm list packages --show-versioncode "$pkg" | grep -F "package:$pkg versionCode:$((26122700+$1))"
  uid_before=$(adb shell stat -c %u "$dir")
  test "$old_uid" != "$uid_before"
  marker=$(openssl rand -hex 16)
  adb shell "echo $marker > $dir/sr-upgrade-marker"
  check_old
}
check_upgrade() {
  adb shell pm list packages --show-versioncode "$pkg" | grep -F "package:$pkg versionCode:$code"
  test "$uid_before" = "$(adb shell stat -c %u "$dir")"
  test "$marker" = "$(adb shell cat "$dir/sr-upgrade-marker")"
  check_old
  echo "PASS SR$1 upgrade to $code, same UID and data marker, separate SR115 unchanged"
}
mark_install 116
adb install -r release/Carrot-Bridge-wide*-SR-TW.apk
check_upgrade 116
# Reset just the SR fixture in this disposable VM to test a second starting version.
adb uninstall "$pkg"
mark_install 117
adb install -r release/Carrot-Bridge-wide*-SR-TW.apk
check_upgrade 117
adb uninstall "$pkg"
mark_install 118
adb install -r release/Carrot-Bridge-wide*-SR-TW.apk
check_upgrade 118
adb uninstall "$pkg"
mark_install 119
adb install -r release/Carrot-Bridge-wide*-SR-TW.apk
check_upgrade 119
adb uninstall "$pkg"
mark_install 120
adb install -r release/Carrot-Bridge-wide*-SR-TW.apk
check_upgrade 120
adb uninstall "$pkg"
mark_install 121
adb install -r release/Carrot-Bridge-wide*-SR-TW.apk
check_upgrade 121
adb uninstall "$pkg"
mark_install 122
adb install -r release/Carrot-Bridge-wide*-SR-TW.apk
check_upgrade 122
adb uninstall "$pkg"
mark_install 123

# Compile an isolated dialog host from the production updater and test sources.
# No test package, test signing material or local URL enters the published APK.
work=$(mktemp -d)
mkdir -p "$work"/{classes,serve}
cat > "$work/AndroidManifest.xml" <<'MANIFEST'
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="org.carrotbridge.paneltest">
  <uses-sdk android:minSdkVersion="31" android:targetSdkVersion="31"/>
  <uses-permission android:name="android.permission.INTERNET"/>
  <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES"/>
  <uses-permission android:name="android.permission.FOREGROUND_SERVICE"/>
  <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION"/>
  <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION"/>
  <queries><intent><action android:name="android.intent.action.TTS_SERVICE"/></intent></queries>
  <application android:label="SR test" android:usesCleartextTraffic="true">
    <activity android:name="com.navipilot.obf.DualTest" android:exported="true"/>
    <activity android:name="com.navipilot.obf.Share122" android:exported="false"/>
    <activity android:name="com.navipilot.obf.PanelTest" android:exported="true"/>
    <activity android:name="com.navipilot.obf.NavTest" android:exported="true" android:launchMode="singleTask"/>
    <service android:name="com.navipilot.obf.Guidance120" android:exported="false" android:foregroundServiceType="location"/>
  </application>
</manifest>
MANIFEST
javac --release 8 -cp "$lib" -d "$work/classes" Update116.java UpdateJob116.java Dual122.java Share122.java test_installer/{DualTest,PanelTest,NavTest}.java {SrNav,Scenery125,MapUpdate124,MapPack124,Minute125,Guide120,GuideTest120,Guidance120,RouteLink120,Nearby111,Pair111,Noo116,GooglePanel116,Shield116,House116,Maps116,Position107,Journal111,Trips114}.java
"$bt/d8" --min-api 31 --lib "$lib" --output "$work" "$work"/classes/com/navipilot/obf/*.class
"$bt/aapt2" link --manifest "$work/AndroidManifest.xml" -I "$lib" -o "$work/app.apk"
(cd "$work" && zip -q app.apk classes.dex)
"$bt/zipalign" 4 "$work/app.apk" "$work/aligned.apk"
keytool -genkeypair -keystore "$work/fixture.p12" -alias fixture -keyalg RSA -keysize 2048 -validity 2 -storepass android -dname "CN=Emulator Test"
"$bt/apksigner" sign --ks "$work/fixture.p12" --ks-pass pass:android "$work/aligned.apk"
adb install "$work/aligned.apk"
adb shell appops set org.carrotbridge.paneltest REQUEST_INSTALL_PACKAGES allow
ln -s "$PWD"/release/Carrot-Bridge-wide*-SR-TW.apk "$work/serve/candidate.apk"
python3 -m http.server 8765 --bind 127.0.0.1 --directory "$work/serve" >"$work/http.log" 2>&1 &
server=$!
adb reverse tcp:8765 tcp:8765
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb logcat -c
# Isolated GPS test on the disposable emulator only. Use the shipping foreground
# service, Android Keystore and a separate fixture Activity with synthetic fixes.
panel=org.carrotbridge.paneltest
# Exercise the real Android window with a local projection fixture.
adb shell wm size 1440x810
adb shell wm density 160
sleep 3
adb shell wm size
adb shell wm density
adb shell dumpsys display | grep -m1 -E 'mBaseDisplayInfo|DisplayInfo\{' || true
adb shell am start -W -n "$panel/com.navipilot.obf.DualTest"
for i in {1..45}; do
  adb logcat -d -s SrDualTest AndroidRuntime > "$work/dual.log"
  if grep -Eq 'PASS projection fixture|FATAL EXCEPTION' "$work/dual.log"; then break; fi
  sleep 1
done
cat "$work/dual.log"
grep -F 'PASS projection fixture' "$work/dual.log"
adb shell am force-stop "$panel"
adb shell wm size reset
adb shell wm density reset
sleep 2
adb logcat -c
adb shell pm grant "$panel" android.permission.ACCESS_COARSE_LOCATION
adb shell pm grant "$panel" android.permission.ACCESS_FINE_LOCATION
adb shell appops set "$panel" android:mock_location allow
adb shell cmd location set-location-enabled true
adb shell svc power stayon true
adb shell am start -W -n "$panel/com.navipilot.obf.NavTest"
for i in {1..45}; do
  adb logcat -d -s SrNavTest AndroidRuntime > "$work/nav.log"
  if grep -Eq 'PASS foreground location|FATAL EXCEPTION' "$work/nav.log"; then break; fi
  sleep 1
done
cat "$work/nav.log"
grep -F 'PASS Android Keystore TDX restore' "$work/nav.log"
grep -F 'PASS foreground location service advanced' "$work/nav.log"
adb shell dumpsys activity services "$panel" > "$work/services.txt"
grep -E 'Guidance120|isForeground' "$work/services.txt"
adb shell am start -W -n "$panel/com.navipilot.obf.NavTest"
for i in {1..15}; do
  adb logcat -d -s SrNavTest AndroidRuntime > "$work/nav.log"
  if grep -Eq 'PASS same plan|FATAL EXCEPTION' "$work/nav.log"; then break; fi
  sleep 1
done
cat "$work/nav.log"
grep -F 'PASS same plan and session' "$work/nav.log"
adb shell appops set "$panel" android:mock_location deny
adb logcat -c
adb shell am start -W -n org.carrotbridge.paneltest/com.navipilot.obf.PanelTest \
  --ei version "$((code-26122700))" --el bytes "$(stat -Lc %s "$work/serve/candidate.apk")" --es sha "$(cut -d' ' -f1 release/SHA256SUMS.txt)"
for i in {1..90}; do
  adb logcat -d -s SrPanelTest AndroidRuntime > "$work/panel.log"
  if grep -Eq 'PASS verified APK|verification failed|FATAL EXCEPTION' "$work/panel.log"; then break; fi
  sleep 2
done
cat "$work/http.log" "$work/panel.log"
kill "$server" || true
adb reverse --remove tcp:8765
grep -F 'PASS covered SR blocked, retry preserved' "$work/panel.log"
grep -F 'PASS verified APK, focused SR over unfocused Activity' "$work/panel.log"
# Require the real Android system installer and its enabled Update action.
python3 - <<'PY'
import re, time, subprocess as sp, xml.etree.ElementTree as ET
def adb(*args): return sp.check_output(['adb',*args],timeout=20)
for attempt in range(22):
    time.sleep(1)
    try:
        adb('shell','uiautomator','dump','/sdcard/panel.xml')
        root=ET.fromstring(adb('exec-out','cat','/sdcard/panel.xml'))
    except (ET.ParseError,sp.SubprocessError):
        continue
    nodes=[n.attrib for n in root.iter('node')]
    print('Android UI:',[(n['package'],n['text']) for n in nodes if n['text']][:10],flush=True)
    buttons=[n for n in nodes if n['package'] in ('com.google.android.packageinstaller','com.android.packageinstaller')
             and n['text'].lower()=='update' and n['enabled']=='true' and n['clickable']=='true']
    if len(buttons)==1:
        x,y,r,b=map(int,re.findall(r'\d+',buttons[0]['bounds']))
        png=adb('exec-out','screencap','-p')
        assert png.startswith(b'\x89PNG')
        open('release/emulator-update.png','wb').write(png)
        import base64
        for i in range(0,len(png),1800):
            print('EMULATOR_PNG',base64.b64encode(png[i:i+1800]).decode())
        adb('shell','input','tap',str((x+r)//2),str((y+b)//2))
        print('PASS tapped Android Update from verified dialog handoff')
        break
else: raise RuntimeError('No Android package update confirmation')
PY
for i in {1..90}; do
  if adb shell pm list packages --show-versioncode "$pkg" | grep -F "package:$pkg versionCode:$code"; then break; fi
  sleep 1
done
check_upgrade 123
# pm can expose the new version while PackageInstaller is still finalizing
# the replacement. Dismiss its result before starting the cold-start check.
sleep 5
adb shell dumpsys window | grep -E 'mCurrentFocus|mFocusedApp' || true
adb shell input keyevent KEYCODE_BACK
adb shell am force-stop org.carrotbridge.paneltest
adb shell input keyevent KEYCODE_HOME
adb shell wm dismiss-keyguard
sleep 3
check_upgrade 123
adb shell cmd package resolve-activity --brief --user 0 -a android.intent.action.SEND -t text/plain -c android.intent.category.DEFAULT -p "$pkg" | grep -F 'com.navipilot.obf.Share122'
echo 'PASS text/plain Android share activity resolves'
# A launcher resolves MAIN/LAUNCHER and then starts the explicit component.
# An implicit am start additionally requires CATEGORY_DEFAULT.
for app in "$old" "$pkg"; do
  component=$(adb shell cmd package resolve-activity --brief --user 0 -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -p "$app" | tr -d '\r' | tail -1)
  [[ "$component" == "$app/"* ]]
  echo "Launcher $component"
done
adb logcat -c
adb shell am start -S -W --user 0 -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n "$component" | tee /tmp/launch.log
grep -F 'Status: ok' /tmp/launch.log
sleep 8
if ! adb shell pidof "$pkg" || adb logcat -b crash -d | grep -F "Process: $pkg,"; then
  adb shell dumpsys window | grep -E 'mCurrentFocus|mFocusedApp' || true
  adb shell dumpsys activity exit-info "$pkg" | head -60 || true
  adb logcat -d -v brief | grep -E 'com.jixiexiaoge|ActivityTaskManager|AndroidRuntime|FATAL EXCEPTION' | tail -90 || true
  # Preserve the exception and first application frames even on long UI stacks.
  adb logcat -b crash -d | sed -n '1,200p'
  exit 1
fi
check_old
echo 'PASS distinct launchers and SR startup on Android 12'
