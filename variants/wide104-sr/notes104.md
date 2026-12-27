### Android 12 以上 · 台灣 SR 104 獨立測試版

下載 **Carrot-Bridge-wide104-SR-TW.apk**，安裝後開啟 **CarrotSR104.0 → SR 3D**。本版使用獨立套件 `com.jixiexiaoge.drivingassist.sr40` 和暫時測試簽章。可以保留 103 與 wide100，請先停止其他版本，重新設定來源、精確定位權限和 C4 IP。

- 預設輕量模式會顯示台灣離線 OSM 道路、路名和有效的 C4 資料。點「搜尋」可在輕量與建物 3D 之間切換。城市預覽仍顯示建物與模擬資料。
- 兩筆定位之間依速度及航向補動，最多外推 1.05 秒。僅在符合方向、精度、道路名稱和歧義檢查時做道路橫向對齊。此處理限於畫面，保留 C4 感知的車道及目標相對位置。連線診斷可查看 FPS、定位來源和校正量。
- 點「搜尋」輸入地名、路名或 WGS84 緯度,經度。住家、公司和最近十筆請求只儲存在本機。本版索引含 589,752 個地點或道路參考點，未涵蓋全部門牌，請核對入口。
- 如要使用高德，請在同機開啟高德車機版，Bridge 導航來源選「高德車機版」。可請求高德選路、背景開始或結束導航。指令支援視車機版而定，請到高德確認。背景導航會把選定地點送至高德。未內建 OSM 路線規劃引擎。
- 黃色虛線為推估道路，藍線須有通過核對的 C4 路線。兩者都不代表真實車道中心。C4 需要相容的 compact_state 服務，請使用可信任區網。

已檢查簽章、壓縮檔、資料庫、模擬座標與瀏覽器介面。高德呼叫以模擬介面測試，未在實車、Android 車機或真實 C4 連線驗證。建議停車操作或由乘客記錄，請勿依據測試畫面駕駛。

### 圖資
© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Geofabrik Taiwan 2026-12-26](https://download.geofabrik.de/asia/taiwan.html) · Overture Maps Foundation · 臺北市政府 · [taipei-city-3d](https://github.com/hanku652/taipei-city-3d)

衍生圖資依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。解壓 APK 可取得 SQLite 搜尋索引 assets/tw104.db、道路 assets/tw_hcop、建物 assets/sr103.dat 和 assets/sr103.idx，以及說明 assets/sr103.txt。
