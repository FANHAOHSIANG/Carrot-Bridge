# SR139 公開版｜台灣離線地圖與車輛診斷

開啟 SR 就能用台灣離線地圖搜尋地點、規劃路線。**沒有內嵌 Google 地圖，也沒有 API 金鑰輸入欄位。** 若要從 Google 地圖選點，可用「另開」切換到手機上的地圖 App，複製地點連結或座標後，回到 SR 點「貼上地點」並核對終點。

## 深色導航

![左側 3D 車道與右側離線導航](https://github.com/FANHAOHSIANG/Carrot-Bridge/blob/carrot-bridge-sr-tw-v139/docs/sr139/navigation.jpg?raw=true)

- 左側顯示 3D 車道和車模，導航時可直接按「結束導航」。右側以藍線和終點標記顯示路線。
- 工具列常駐 **C4 ●　OBD ●**。綠色表示已連線，紅色表示已斷線或尚未設定，橘色表示連線中或狀態未明。點 C4 查看連線詳情，點 OBD 查看電池、車燈和其他診斷資料。

## 淺色全覽

![淺色離線地圖與路線全覽](https://github.com/FANHAOHSIANG/Carrot-Bridge/blob/carrot-bridge-sr-tw-v139/docs/sr139/overview.jpg?raw=true)

地圖可選淺色、深色、跟隨 HUD 或跟隨大燈。車燈顯示及自動配色需有相容的車輛資料。兩張預覽圖均使用模擬路線與車況。

## 安裝與配對

- 已安裝公開 SR127 的使用者，可在停妥並結束導航後按「檢查更新」，依 Android 提示覆蓋安裝。首次安裝請下載下方的 Carrot-Bridge-wide139-SR-TW.apk。
- OBD 讀值需要支援新版診斷的 C4。請在 Carrot Web 的藍牙頁面把相容的 ELM327 設為 OBD2，通電連線後即可讀取。未連線時保留可用的 CAN 資料。安裝此 APK 只會更新 SR。

地圖 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL 1.0），資料來自 [Geofabrik Taiwan](https://download.geofabrik.de/asia/taiwan.html)。模型來自 [Ultralytics YOLO](https://github.com/ultralytics/ultralytics)（AGPL-3.0）。本版程式與建置方式位於本標籤的 variants/wide108-sr。
