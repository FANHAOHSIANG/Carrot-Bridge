# SR139 公開正式版｜台灣離線地圖與車輛診斷

**SR 離線導航與車況同步需要搭配 C4。** 建議使用 [1221 HUD](https://github.com/FANHAOHSIANG/openpilot-carrot/tree/test/c4-hud-upstream-candidate-20261221) 搭配分支。已在使用 [長期 test](https://github.com/FANHAOHSIANG/openpilot-carrot/tree/test/carrot-wip-upstream-20261104) 的使用者可繼續使用原分支。

**在 comma 4 安裝 1221 HUD**　停妥後，首次安裝可在「自訂軟體」網址欄輸入 `FANHAOHSIANG/1221`。若裝置需要完整網址，請輸入 `https://installer.comma.ai/FANHAOHSIANG/1221`。

安裝期間請保持供電與 Wi-Fi 連線。[安裝入口](https://github.com/FANHAOHSIANG/openpilot/tree/1221) 會下載 1221 HUD，完成後請核對分支名稱為 `test/c4-hud-upstream-candidate-20261221`。已在此分支的 C4 可直接更新。SR139 是 Android 正式版，1221 HUD 仍是 C4 測試分支。

SR 可在手機或車機上顯示台灣離線地圖、搜尋地點。若要從 Google 地圖選點，可用「另開」切換到手機上的地圖 App，複製地點連結或座標後，回到 SR 點「貼上地點」並核對終點。

## 深色導航

![左側 3D 車道與右側離線導航](https://github.com/FANHAOHSIANG/Carrot-Bridge/blob/carrot-bridge-sr-tw-v139/docs/sr139/navigation.jpg?raw=true)

- 左側顯示 3D 車道和車模，導航時可直接按「結束導航」。右側以藍線和終點標記顯示路線。
- 工具列常駐 **C4 ●　OBD ●**。綠色表示已連線，紅色表示已斷線或尚未設定，橘色表示連線中或狀態未明。點 C4 查看連線詳情，點 OBD 查看電池、車燈和其他診斷資料。

## 淺色全覽

![淺色離線地圖與路線全覽](https://github.com/FANHAOHSIANG/Carrot-Bridge/blob/carrot-bridge-sr-tw-v139/docs/sr139/overview.jpg?raw=true)

地圖可選淺色、深色、跟隨 HUD 或跟隨大燈。車燈顯示及自動配色需有相容的車輛資料。兩張預覽圖均使用模擬路線與車況。

## 安裝與配對

- 已安裝公開 SR127 的使用者，可在停妥並結束導航後按「檢查更新」，依 Android 提示覆蓋安裝。首次安裝請下載下方的 Carrot-Bridge-wide139-SR-TW.apk。
- 首次使用離線導航前，請讓手機或車機與 C4 連上同一個區域網路，在 SR 點「授權導航」，再到 C4 確認配對。依提示將台灣離線圖資下載到 C4，才能規劃路線。
- OBD 讀值需要支援新版診斷的 C4。請在 Carrot Web 的藍牙頁面把相容的 ELM327 設為 OBD2，通電連線後即可讀取。未連線時保留可用的 CAN 資料。安裝此 APK 只會更新 SR。

地圖 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL 1.0），資料來自 [Geofabrik Taiwan](https://download.geofabrik.de/asia/taiwan.html)。模型來自 [Ultralytics YOLO](https://github.com/ultralytics/ultralytics)（AGPL-3.0）。本版程式與建置方式位於本標籤的 variants/wide108-sr。
