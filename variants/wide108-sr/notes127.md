## SR127 台灣離線地圖版

- 「更多 → 版面 → 物件辨識」可選自動、Mac 優先、僅 C4、僅 Android、雙端辨識或關閉。記住選擇。前鏡頭預覽獨立操作，只有選擇僅 Android 或雙端才啟動車機的辨識模型。
- 日常建議選自動。新 C4 測試版和 Mac 工具完成獨立配對後，連續取得 6 組有效結果才切換到 Mac。Mac 優先需 2 組。可查看目前的辨識來源及 Mac 回傳延遲。未連上、過載或結果過期時，回到 C4 的辨識流程。使用舊版 C4 也可繼續使用原有功能。
- 在 Mac 先退出 JetLink 和舊 HUD helper，再執行 CarrotMacHUD 的 03-Update.command。首次使用請在停妥、點火關閉時開啟 [Mac 雙鏡頭工具並完成配對](https://github.com/FANHAOHSIANG/carrotMAC-HUD/blob/main/MacVision/SR-ACCEL.md)。限信任的區域網路。配對後，選用 Mac 模式時會將前鏡頭和廣角影像加密傳至該 Mac。辨識結果和估計位置只用於 SR 顯示，可能有誤判或遺漏。
- 收合較少使用的視角工具，調整行程資訊位置，顯示 C4 回報的調速及路線預測來源。改善藍線顯示、物件模型及更新進度。右側保留台灣離線地圖，可另開 Google Maps。
- SR116 到 SR126 沿用固定套件與簽章，包含 SR125。請停妥並結束導航後從 App 檢查更新，依 Android 提示覆蓋安裝。無須先移除舊版。

地圖 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL 1.0），資料來自 [Geofabrik Taiwan](https://download.geofabrik.de/asia/taiwan.html)。模型來自 [Ultralytics YOLO](https://github.com/ultralytics/ultralytics)（AGPL-3.0）。本版程式與建置方式位於本標籤的 variants/wide108-sr。
