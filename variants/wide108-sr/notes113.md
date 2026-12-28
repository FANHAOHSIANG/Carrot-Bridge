### Carrot Bridge SR113 · 地圖自動連線測試版

Android 12 以上。sr94 獨立測試套件，請先停止 SR112。請更新 [C4 HUD 1221](https://github.com/FANHAOHSIANG/openpilot-carrot/tree/test/c4-hud-upstream-candidate-20261221) 到 [d948f428](https://github.com/FANHAOHSIANG/openpilot-carrot/commit/d948f428cb8c4afd40f9817e28f80e11cf687069) 或後續相容版本。台灣圖資與 C4 已儲存的 TDX 金鑰可以沿用。

- 地圖預設關閉車道線和彩色預測帶。藍線是已核對的導航路線，虛線是 OSM 推估。位置或路段不明時可能只顯示底圖。搜尋面板可重新開啟車道線。C4 周車保留在車身相對座標，不代表 GPS 車道級定位。
- 同一個可信任的 Wi-Fi 內，只有一台 C4 回應時自動連接唯讀地圖和周車。未授權來源無法驗證身份。多台時請指定裝置。Valhalla、C4 設定與影像需到 SR → 搜尋 → 授權導航，在停車熄火後核對兩邊數字並於 C4 按 Allow，之後自動重連。授權此新套件會取代舊配對。
- 主題、周車、車道、行駛視角、縮放與圖層會在本機保存，授權後同步這些顯示選項到 C4。首次無法匯入 SR112 的手機設定。住家、公司與最近搜尋只在本機。影像辨識仍需手動開啟。
- 路況設定可沿用金鑰。TDX 可選每 2 分鐘或 1 分鐘，搜尋面板查詢狀態不再自動下載路況。路段線型最多快取 24 小時。超過三分鐘不用於估時。點數仍依 TDX 帳戶為準。切換至公開資料或純離線會移除原金鑰。
- 參考 Tony scene_pose 的航向融合。C4 livePose 可用時以轉動角速度輔助顯示，經緯度與原始導航進度分開處理。沒有實車或真實帳戶驗證，Valhalla 只用於導航顯示，不控車。

路況資料來源為交通部高速公路局及公路局，經 [TDX](https://tdx.transportdata.tw/) 和政府資料開放平臺的 [路況](https://data.gov.tw/dataset/37658)、[路段線型](https://data.gov.tw/dataset/166264) 取得。政府資料依 [政府資料開放授權條款第 1 版](https://data.gov.tw/license) 使用。延誤與配色為本程式自行估算。

改編自 [Tony 的台灣離線導航](https://github.com/TonyBinheWu/sunnypilot/tree/carrot-cockpit-tw-v0.8.8) 和 [Valhalla](https://github.com/valhalla/valhalla)，使用 [Taiwan navigation-data](https://github.com/TonyBinheWu/sunnypilot/releases/tag/navigation-data)。圖資的更新日以 C4 下載的資料為準。

- [AMap SR 固定版本](https://github.com/yuzucheng/amapnavi-sr/tree/343056c0ed68e900307baae60732d6053ccea6ec/app/src/main/assets) 的 lane.onnx、vision/lstr.onnx 與 vision/vehicle.onnx 由本版獨立接入。上游 README 和 NOTICE 對物件模型的描述有差異，請以固定版本的檔案為準。Android 使用 ONNX Runtime 1.22.0 CPU，隨附說明位於 assets/sr106。

### 圖資
© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Geofabrik Taiwan 2026-12-26](https://download.geofabrik.de/asia/taiwan.html) · Overture Maps Foundation · 臺北市政府 · [taipei-city-3d](https://github.com/hanku652/taipei-city-3d)

衍生圖資依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。解壓 APK 可取得 SQLite 搜尋索引 assets/tw104.db、道路 assets/tw_hcop（有資料時 r 每列的第 10 欄為順向、逆向車道數，0 表示未知）、建物 assets/sr103.dat 和 assets/sr103.idx，以及說明 assets/sr103.txt。
