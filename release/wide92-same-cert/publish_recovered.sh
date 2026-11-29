#!/usr/bin/env bash
# Recover the already-signed exact wide.92 release without reconstructing signature bytes.
# Run only from an authorized GitHub CLI session; no signing key or secrets are uploaded.
set -euo pipefail
repo=FANHAOHSIANG/Carrot-Bridge
expected=82f3c9e17a5a547a2726600024195465f93a3fe2f1de232330c27280e395dc34
cert=eb0f6a44174aecf09cedc237be2ca0305ea491d47b381407d31e903acbd34b46
apk=$(realpath "${1:?Usage: publish_recovered.sh /path/to/original-signed-wide92.apk /path/to/build-tools/35.0.0}")
bt=$(realpath "${2:?Specify Android SDK build-tools directory}")
here=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cp "$apk" "$work/Carrot-Bridge-wide.92.apk"
cd "$work"
printf '%s  %s\n' "$expected" Carrot-Bridge-wide.92.apk > SHA256SUMS.txt
sha256sum -c SHA256SUMS.txt
"$bt/apksigner" verify --min-sdk-version 31 --verbose --print-certs Carrot-Bridge-wide.92.apk > cert.txt
grep -Fx 'Verified using v3 scheme (APK Signature Scheme v3): true' cert.txt
grep -Fx "Signer #1 certificate SHA-256 digest: $cert" cert.txt
"$bt/zipalign" -P 16 -c 4 Carrot-Bridge-wide.92.apk
if gh release view wide.92 -R "$repo" >/dev/null 2>&1; then
  echo 'wide.92 already exists; refusing to overwrite.' >&2; exit 1
fi
gh release create wide.92 Carrot-Bridge-wide.92.apk SHA256SUMS.txt -R "$repo" --target 0578d1cdf8e1996863020f972cb514a401ee2ca4 --title 'Carrot Bridge wide.92｜原生 PRE 即時資料' --notes-file "$here/NOTES.md" --prerelease --latest=false
gh release view wide.92 -R "$repo" --json url,assets,isPrerelease
