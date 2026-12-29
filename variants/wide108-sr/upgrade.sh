#!/usr/bin/env bash
set -euo pipefail
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
image='system-images;android-31;google_apis;x86_64'
export ANDROID_USER_HOME="$HOME/.android" ANDROID_AVD_HOME="$HOME/.android/avd"
mkdir -p "$ANDROID_AVD_HOME"
sudo chown "$(id -u)" /dev/kvm
sdkmanager --install 'platform-tools' 'emulator' "$image" >/tmp/sdk-install.log || { tail /tmp/sdk-install.log; exit 1; }
printf 'no\n' | avdmanager create avd -n srtest -k "$image" --path "$ANDROID_AVD_HOME/srtest.avd" --force
test -s "$ANDROID_AVD_HOME/srtest.avd/config.ini"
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
if [[ $(python3 -c 'from version import VERSION; print(VERSION)') == 117 ]]; then
  # Prove migration from the exact SR116 that users already have.
  curl -fsSL --retry 4 'https://github.com/FANHAOHSIANG/Carrot-Bridge/releases/download/carrot-bridge-sr-tw-v116/Carrot-Bridge-wide116-SR-TW.apk' -o /tmp/sr116.apk
  echo '4a0a0da90fd8a1d9205a1c0cd186130cab37f50fc8823870ffa208924811d272  /tmp/sr116.apk' | sha256sum -c -
  "$ANDROID_HOME/build-tools/35.0.0/apksigner" verify --min-sdk-version 31 --print-certs /tmp/sr116.apk > /tmp/sr116.cert
  grep -F "Signer #1 certificate SHA-256 digest: $(python3 -c 'from version import CERT; print(CERT)')" /tmp/sr116.cert
  adb install /tmp/sr116.apk
  echo 'Installed published SR116 for the SR117 in-place upgrade check'
else
  adb install upgrade-test.apk
fi
adb shell pm list packages --show-versioncode "$pkg" | grep -F "package:$pkg versionCode:$((code-1))"
uid_before=$(adb shell stat -c %u "$dir")
test "$old_uid" != "$uid_before"
marker=$(openssl rand -hex 16)
adb shell "echo $marker > $dir/sr-upgrade-marker"
check_old
adb install -r release/Carrot-Bridge-wide*-SR-TW.apk
adb shell pm list packages --show-versioncode "$pkg" | grep -F "package:$pkg versionCode:$code"
test "$uid_before" = "$(adb shell stat -c %u "$dir")"
test "$marker" = "$(adb shell cat "$dir/sr-upgrade-marker")"
check_old
echo "PASS Android 12, released SR115 and new app coexist with distinct UIDs, upgrade retains both data markers"
# A launcher resolves MAIN/LAUNCHER and then starts the explicit component.
# An implicit am start additionally requires CATEGORY_DEFAULT.
for app in "$old" "$pkg"; do
  component=$(adb shell cmd package resolve-activity --brief --user 0 -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -p "$app" | tr -d '\r' | tail -1)
  [[ "$component" == "$app/"* ]]
  echo "Launcher $component"
done
adb logcat -c
adb shell am start -W --user 0 -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n "$component" | tee /tmp/launch.log
grep -F 'Status: ok' /tmp/launch.log
sleep 8
if ! adb shell pidof "$pkg" || adb logcat -b crash -d | grep -F "Process: $pkg,"; then
  adb logcat -b crash -d | tail -60
  exit 1
fi
check_old
echo 'PASS distinct launchers and SR startup on Android 12'
