### Carrot Bridge SR 107 · Android 12 以上獨立測試版

安裝 **Carrot-Bridge-wide107-SR-TW.apk**，開啟 **CarrotSR107.0**。請先停止舊版 Bridge，重新授予定位權限。107 使用獨立套件 com.jixiexiaoge.drivingassist.sr70 與測試簽章，保留 106 的安裝與設定。測試版之間不會自動搬移設定。

### 先在停車時測試

1. 主畫面的 **SR** 小標籤預設靠右。點一下開啟，拖到另一側或上下挪動，放開後吸附並記住位置。
2. 停車或沒有有效方向時，取得定位後顯示北朝上街道圖。可拖動、縮放並按「回到位置」。藍色為目前位置，橘色為上次位置，請看來源、時間與定位精度。中斷 C4 連線會清除該來源的舊定位。
3. 點工具列的 **搜尋** 或放大鏡，輸入地名、道路或緯度與經度。結果來自 589,752 筆離線索引，可存住家、公司或最近地點。請確認同名地點及出入口。
4. 需要逐向導航時，請在同一部 Android 裝置安裝高德車機版並在 Bridge 選用該來源。點「高德選路」先核對目的地。搜尋可離線使用，送往高德的導航請求會包含目的地。此版未加入離線全程算路。
5. 連接 C4 時，點工具列連線狀態填入可信區網的 C4 位址。移動並取得有效方向後可恢復行駛視角。搜尋面板下方保留路面模式與選用的影像辨識。首次啟用會下載並核驗模型。

### 測試範圍

測試涵蓋模擬 GPS、路網、定位過期與恢復、搜尋面板、模擬導航請求、車道與封包回放。尚未驗證實體 Android 車機觸控、實車 C4、JetLink、高德回傳與模型效能。限停車測試或由乘客觀察，勿依賴預覽作駕駛判斷。未修改車控。

- [AMap SR 固定版本](https://github.com/yuzucheng/amapnavi-sr/tree/343056c0ed68e900307baae60732d6053ccea6ec/app/src/main/assets) 的 lane.onnx、vision/lstr.onnx 與 vision/vehicle.onnx 由本版獨立接入。上游 README 和 NOTICE 對物件模型的描述有差異，請以固定版本的檔案為準。Android 使用 ONNX Runtime 1.22.0 CPU，隨附說明位於 assets/sr106。

### 圖資
© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Geofabrik Taiwan 2026-12-26](https://download.geofabrik.de/asia/taiwan.html) · Overture Maps Foundation · 臺北市政府 · [taipei-city-3d](https://github.com/hanku652/taipei-city-3d)

衍生圖資依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。解壓 APK 可取得 SQLite 搜尋索引 assets/tw104.db、道路 assets/tw_hcop（有資料時 r 每列的第 10 欄為順向、逆向車道數，0 表示未知）、建物 assets/sr103.dat 和 assets/sr103.idx，以及說明 assets/sr103.txt。

