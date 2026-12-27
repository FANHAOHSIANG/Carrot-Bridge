### 台灣 SR 106 · Android 12 以上獨立測試版

安裝 **Carrot-Bridge-wide106-SR-TW.apk**，開啟 **CarrotSR106.0 → SR 3D**。套件 com.jixiexiaoge.drivingassist.sr60 使用獨立測試簽章，可保留 105。請先停止舊版、重新授予精確定位權限，並填入同一可信任區網的 C4 IPv4 位址。

### 建議先測路面，再開影像

1. 預設「路面 · SR」與輕量模式。近處以 C4 車道為主，路面、標線、彩帶使用同一條曲線。虛線移動依車速估計。地圖通過方向、精度及道路歧義檢查後，可接續顯示遠方道路。只有地圖時顯示示意路幅。可從「搜尋」切回「路面 · 經典」比較。
2. 點 **搜尋 → 載入並開啟影像辨識**。首次連網從 GitHub 原始專案下載三個 ONNX 模型，合計約 27 MB，逐一確認 SHA-256 後存於 App 私有目錄。模型沒有包進 APK。退出 SR 視窗後，下次可再次開啟並重用快取。影像辨識預設關閉。
3. 狀態顯示「彩色 · 三模型」才代表彩色影像完成一輪推論。顯示「灰階」時只跑分割與物件。若看到「未取得 C4 前鏡頭」，請確認 C4 的 Xiaoge 影像服務已提供 JPEG。僅收到 compact_state 仍可顯示車道與雷達。App 不會自動打開或變更 C4 的服務設定。
4. 台灣 OSM 路網、離線搜尋及 SR 顯示免高德 Key。需要逐向導航時可在同一部 Android 使用高德車機版，Bridge 導航來源選「高德車機版」。導航請求會將目的地送往高德，支援程度依版本而異。路網延伸為估計，不提供完整的離線 OSM 選路，也無法保證重現高德選定的全程路線。

### 顯示範圍與限制

- 彩帶顯示車道走廊。車道不完整時可能改用有效的 C4 預測軌跡。藍色延伸代表有符合檢查條件的 C4 導航路線。線型、車道寬度、路口、估計車道數和相對位置都可能有誤。
- 影像只在本機處理，使用單一低優先序 CPU 工作執行緒。優先嘗試 C4 的 /xiaoge/api/snapshot?stream=wide 以及相容的 8888 彩色快照，再嘗試灰階。重複、過期或不可靠資料會捨棄。高溫及省電時暫停推論。
- 連續兩張影像的車道證據一致才輔助顯示。物件辨識只替能對上雷達的目標補充車種，行人以影像估計數量顯示。沒有利用單張影像推算行人的公尺位置。
- [AMap SR 固定版本](https://github.com/yuzucheng/amapnavi-sr/tree/343056c0ed68e900307baae60732d6053ccea6ec/app/src/main/assets) 的 lane.onnx、vision/lstr.onnx 與 vision/vehicle.onnx 由本版獨立接入。上游 README 和 NOTICE 對物件模型的描述有差異，請以固定版本的檔案為準。Android 使用 ONNX Runtime 1.22.0 CPU，隨附說明位於 assets/sr106。
- 已用桌面 Java 測試原始模型、模擬 GPS、C4 封包樣本及瀏覽器介面。尚未在實車、Android 車機或真實 C4 串流驗證延遲、辨識準確度及熱穩定性。限停車測試或由乘客觀察。請勿依賴測試畫面作駕駛判斷。這次變更只涉及顯示，不修改車控。

### 圖資
© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Geofabrik Taiwan 2026-12-26](https://download.geofabrik.de/asia/taiwan.html) · Overture Maps Foundation · 臺北市政府 · [taipei-city-3d](https://github.com/hanku652/taipei-city-3d)

衍生圖資依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。解壓 APK 可取得 SQLite 搜尋索引 assets/tw104.db、道路 assets/tw_hcop（有資料時 r 每列的第 10 欄為順向、逆向車道數，0 表示未知）、建物 assets/sr103.dat 和 assets/sr103.idx，以及說明 assets/sr103.txt。

