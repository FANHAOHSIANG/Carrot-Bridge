# Carrot AI Assistant v1 — wide.93 candidate
基底：已發布 wide.91（固定 SHA256）；不含尚未發行的 wide.92。只新增 App 內 GPT 助理入口與系統語音指令。不改車控、導航資料、C4 連線或投屏邏輯。
停車測試：右下角 GPT 助理 → 開啟 ChatGPT 官方 App → 登入原帳號 → 手動開啟語音、設定背景對話 → 返回 Carrot Bridge。或選系統語音辨識後說「嘿 Carrot」「開啟 GPT」「助理版本」「使用說明」。
不需 Mac 或 OpenAI API 金鑰。ChatGPT 需網路、官方 App 及帳號語音額度。系統辨識要求 zh-TW、偏好離線，但辨識服務可使用網路。沒有常駐麥克風、真正免按喚醒詞、直接語音 deep link、CarrotAssist 自動選取或即時 C4 查詢；不會擷取 ChatGPT 登入或對話資料。不能控制車輛。
CI 只產出未簽章 APK；原簽章需授權環境簽署後才能覆蓋安裝。實機仍待驗證：按鈕位置、App 啟動、語音服務、背景對話與投屏恢復。內部其他 wide.91 診斷標籤刻意不變，避免混淆基底。
