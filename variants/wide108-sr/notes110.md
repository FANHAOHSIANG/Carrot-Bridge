### Carrot Bridge SR 110 · 台灣 Valhalla 配對測試版

僅供停車測試導航資料，沒有接入轉向、油門或煞車。配對只證明持有同一把金鑰，無法證明車道或道路正確。

1. C4 使用 [HUD 1221 測試分支](https://github.com/FANHAOHSIANG/openpilot-carrot/tree/test/c4-hud-upstream-candidate-20261221)，需包含 [3c1c694](https://github.com/FANHAOHSIANG/openpilot-carrot/commit/3c1c6944a5d9855bf142a9edc50c36e030d14351)。停妥車輛、關閉點火，保持 C4 供電。進入 C4 Settings → Device → Bridge SR new key，滑動確認。每次產生新碼會撤銷舊碼並停用舊版未配對 SR 連線。
2. 安裝 Android 12 以上的 Carrot-Bridge-wide110-SR-TW.apk，獨立測試套件 sr91。先停掉舊版，開啟 CarrotSR110.0，允許精確定位，在 SR 連線診斷設定 C4 位址。請使用可信任的私人區網。
3. 點搜尋 → 配對 C4，按順序輸入 C4 畫面的 32 位 0–9、A–F 字元。碼不會經網路傳送，請勿外傳。新 SR 通道使用 AES-GCM 加密與驗證，Android Keystore 保存金鑰。其他既有連線如 HUD 串流不在此保護範圍。
4. 若已有台灣圖資就能直接選路。首次可按下載到 C4，約 202 MB，預留 1.6 GB。搜尋目的地，選擇離線選路，再開始離線導航。之後同一台裝置無須重輸配對碼或執行終端指令。重設金鑰、重裝或更換裝置需重新配對。
5. 「C4 僅核對」顯示沿線進度差與 GPS 到路線的側偏，均以公尺表示，無法代表實際定位精度。停車時 C4 可能暫停 GPS，此時使用 Android 地圖，等待 C4 資料。結束、偏航、切回高德或過期時停止提供舊結果。若看到驗證錯誤，先確認分支、IP 與金鑰。

實體車機、C4 畫面、Android Keystore 與行車表現尚待驗證。桌面測試使用實際台灣圖資與模擬定位。請勿依診斷資訊作駕駛決策。

改編自 [Tony 的台灣離線導航](https://github.com/TonyBinheWu/sunnypilot/tree/carrot-cockpit-tw-v0.8.8) 和 [Valhalla](https://github.com/valhalla/valhalla)，使用 [Taiwan navigation-data](https://github.com/TonyBinheWu/sunnypilot/releases/tag/navigation-data)。圖資的更新日以 C4 下載的資料為準。

- [AMap SR 固定版本](https://github.com/yuzucheng/amapnavi-sr/tree/343056c0ed68e900307baae60732d6053ccea6ec/app/src/main/assets) 的 lane.onnx、vision/lstr.onnx 與 vision/vehicle.onnx 由本版獨立接入。上游 README 和 NOTICE 對物件模型的描述有差異，請以固定版本的檔案為準。Android 使用 ONNX Runtime 1.22.0 CPU，隨附說明位於 assets/sr106。

### 圖資
© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Geofabrik Taiwan 2026-12-26](https://download.geofabrik.de/asia/taiwan.html) · Overture Maps Foundation · 臺北市政府 · [taipei-city-3d](https://github.com/hanku652/taipei-city-3d)

衍生圖資依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。解壓 APK 可取得 SQLite 搜尋索引 assets/tw104.db、道路 assets/tw_hcop（有資料時 r 每列的第 10 欄為順向、逆向車道數，0 表示未知）、建物 assets/sr103.dat 和 assets/sr103.idx，以及說明 assets/sr103.txt。
