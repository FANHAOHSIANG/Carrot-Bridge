### Carrot Bridge SR 109 · Android 12 以上測試版

配套 C4 分支 [test/c4-hud-upstream-candidate-20261221](https://github.com/FANHAOHSIANG/openpilot-carrot/tree/test/c4-hud-upstream-candidate-20261221)，須包含 [664327412](https://github.com/FANHAOHSIANG/openpilot-carrot/commit/6643274121075376bfe3f04881bc64fd7f2c0bca)。長期 test 與其他舊版 C4 缺少離線服務時，仍可用 App 本機搜尋及高德。無需 JetLink。

1. 安裝 Carrot-Bridge-wide109-SR-TW.apk。測試簽章與套件 sr90 獨立，可保留 108。先停止舊版，重新授予精確定位權限並開啟 CarrotSR109.0 → SR。
2. C4 與 Android 連到同一可信任的私人網路。點「連線診斷」填入 C4 IPv4，按「連線」。只能在可信任的區網使用，區網傳輸未加密，離線服務未設個人認證。
3. 停車時點「搜尋 → 下載到 C4」，再次確認。C4 首次須連網下載約 202 MB，預留至少 1.6 GB。圖資存在 C4 的 /data/media/0/carrot/sr108。顯示「離線導航已就緒」後可離線使用，請保持兩台裝置間的區網連線。
4. 搜尋台灣地址、地點、路口或輸入緯度與經度。核對同名地點、門牌與出入口。點「離線選路」，比較最快、少走國道、最短路線，重複路線會合併。確認起點與終點後按「開始離線導航」。沒有有效定位時請先等待。結束請按「搜尋 → 結束離線導航」。
5. 高德車機版可另選「高德選路」或「高德背景導航」。高德需在同一台 Android，導航請求會將目的地送到高德。收到有效高德引導時會退出離線引導。離線路線同步至 C4 的唯讀導航資料層，未送往車控或即時 NOO，不使用即時路況，無語音播報。
6. 停車定位圖可單指平移、雙指縮放旋轉，12 秒後自動回正，也可按「回到位置」。小視窗保留加減鍵。恢復行駛後跟隨車輛。

### 停車地圖與操作

C4 關機時，仍能由 Android 定位在台灣離線街道圖顯示位置及精度。停車不要求 GPS 方向。藍色標記是目前位置，橙色標記是上次定位，請核對時間。裝置跟著人離開車子時顯示的是裝置位置。上次定位不可拿來當導航起點。首頁 SR 標籤可拖曳到兩側並記住高度。搜尋在上方工具列，窄螢幕顯示放大鏡。

### 確認同步

完整路線留在 C4。供 Navi V2 讀取的版本最多 4,096 點，保留起終點及轉向錨點。資料包含路線和下一轉向，只有本機唯讀快照，不會自動變成 C4 或 Mac HUD 的實際顯示或 NOO 模型輸入。

「C4 已同步」表示 C4 已回覆有效進度。「同步暫停」表示目前不提供有效引導。偏航時會先撤下舊路線，重算完成後重新同步。定位過期、連線中斷或切回高德時會撤下離線引導。若持續顯示「僅本機」，確認 C4 版本、連線及定位，再重新選路。若顯示「C4 使用中」，請先結束另一台裝置的導航。

在 C4 的 /data/openpilot 下可執行 `bash openpilot/selfdrive/carrot/server/features/sr108/run_noo.sh --current` 檢查來源、點數與下一個轉向。此工具只讀取本機快照，正常結果包含 `publishes: false` 或對應 JSON 欄位。無法從這個狀態判斷模型是否參與車控。

### 範圍

桌面測試使用實際台灣 Valhalla 路網、模擬座標與 C4 離線服務，涵蓋選路、重新計算、模擬高德切換及手勢。尚未在實體 C4、車機或道路驗證，請停車測試，勿依此作駕駛判斷。背景服務中斷、離開 SR 或更換裝置可能需要重選路線。

改編自 [Tony 的台灣離線導航](https://github.com/TonyBinheWu/sunnypilot/tree/carrot-cockpit-tw-v0.8.8) 和 [Valhalla](https://github.com/valhalla/valhalla)，使用 [Taiwan navigation-data](https://github.com/TonyBinheWu/sunnypilot/releases/tag/navigation-data)。圖資的更新日以 C4 下載的資料為準。

- [AMap SR 固定版本](https://github.com/yuzucheng/amapnavi-sr/tree/343056c0ed68e900307baae60732d6053ccea6ec/app/src/main/assets) 的 lane.onnx、vision/lstr.onnx 與 vision/vehicle.onnx 由本版獨立接入。上游 README 和 NOTICE 對物件模型的描述有差異，請以固定版本的檔案為準。Android 使用 ONNX Runtime 1.22.0 CPU，隨附說明位於 assets/sr106。

### 圖資
© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Geofabrik Taiwan 2026-12-26](https://download.geofabrik.de/asia/taiwan.html) · Overture Maps Foundation · 臺北市政府 · [taipei-city-3d](https://github.com/hanku652/taipei-city-3d)

衍生圖資依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。解壓 APK 可取得 SQLite 搜尋索引 assets/tw104.db、道路 assets/tw_hcop（有資料時 r 每列的第 10 欄為順向、逆向車道數，0 表示未知）、建物 assets/sr103.dat 和 assets/sr103.idx，以及說明 assets/sr103.txt。

