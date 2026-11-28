# wide.91｜號誌候選與原生 PRE 診斷
- 同一 APK 包含 wide.90 車道生命週期、高德一般版實驗性號誌候選及車機版原生 SmartSpeed 診斷。
- 2/4 僅為推定綠/紅，不代表通行許可；C4/Mac 以中性 MAP? G/R 提示。
- PRE 八種狀態、目標、原始限速、路線世代、距離可在開啟紀錄後擷取；800 m 原生上限不變。>85 km/h 為離線道路速限分類，線性控速尚未啟用。
- C4 測試分支配套：a786a81199405c70e17174b8b6af66c2a7934927、d40d7190ef471ff3b77430c9bed778827f8d3fac、39d4d66c97c5e1979ff86e3874e65e4f317d1d35。Mac 可選補丁 ab260cbd25a8ca7f94ed8f5f5dadd496359ff481。C4/Mac 未完成完整編譯或實機測試。
- Android CI 46183061978 成功；原簽章憑證相符、v3 驗證、Manifest/DEX/ZIP CRC 核對。私鑰不在 repository。預發行不替換正式版，不解鎖控車。
- SHA256 4cb0facca189d26c45f9c993e96f4f4bf161640aae1e3e45c3b11cf7460d017c
