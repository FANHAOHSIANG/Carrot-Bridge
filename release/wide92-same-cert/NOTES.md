# wide.92｜原生 PRE 即時資料
沿用原簽章；原生 PRE 即時資料傳輸至 C4，C4 配套 667ad8cb91be0ec81d105dcdb8277d3789677873，127 項協議及回歸測試通過。此版不改實際控制行為，>85 分類及提前達標平滑曲線尚未啟用於車輛。Android 建置 46193582259 成功，原簽章 v3 本機驗證成功。此發行不是新控速正式版。私鑰不上傳。
SHA256: 82f3c9e17a5a547a2726600024195465f93a3fe2f1de232330c27280e395dc34


## 2026-11-29 recovery
The 92 unsigned build is valid and retained. A subsequent public-block reconstruction tried Android alignment policies but did not reproduce the pinned signed SHA-256. The release job correctly stopped before publishing. Recovery requires the complete original signed file; the adjacent publish_recovered.sh verifies the exact pinned SHA-256, v3 signature, original certificate and alignment before creating the distinct prerelease. Do not use a substitute certificate or overwrite an existing release. The script requires an authorized gh CLI session and Android SDK build-tools. No private key is uploaded.
