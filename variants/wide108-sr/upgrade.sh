#!/usr/bin/env bash
set -euo pipefail
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
image='system-images;android-31;google_apis;x86_64'
sudo chmod 666 /dev/kvm
sdkmanager --install 'platform-tools' 'emulator' "$image" >/tmp/sdk-install.log || { tail /tmp/sdk-install.log; exit 1; }
printf 'no\n' | avdmanager create avd -n srtest -k "$image" --force
emulator @srtest -no-window -no-audio -no-boot-anim -no-snapshot -no-metrics -gpu swiftshader_indirect -memory 3072 -partition-size 5000 >/tmp/sr-emulator.log 2>&1 &
pid=$!
trap 'tail -15 /tmp/sr-emulator.log; kill "$pid" || true' EXIT
timeout 150 adb wait-for-device
timeout 300 bash -c 'until adb shell getprop sys.boot_completed 2>/dev/null | grep -q 1; do sleep 2; done'
adb root
adb wait-for-device
pkg=com.jixiexiaoge.drivingassist.sr96
dir=/data/user/0/$pkg
code=$(python3 -c 'from version import CODE;print(CODE)')
adb install upgrade-test.apk
adb shell pm list packages --show-versioncode "$pkg" | grep -F "versionCode:$((code-1))"
uid_before=$(adb shell stat -c %u "$dir")
marker=$(openssl rand -hex 16)
adb shell "echo $marker > $dir/sr-upgrade-marker"
adb install -r release/Carrot-Bridge-wide*-SR-TW.apk
adb shell pm list packages --show-versioncode "$pkg" | grep -F "versionCode:$code"
test "$uid_before" = "$(adb shell stat -c %u "$dir")"
test "$marker" = "$(adb shell cat "$dir/sr-upgrade-marker")"
echo "PASS Android 12 APK upgrade with same UID and private app data retained"
