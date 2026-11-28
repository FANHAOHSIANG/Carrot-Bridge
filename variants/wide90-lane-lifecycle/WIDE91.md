# wide.91 開發建置｜高德一般版號誌候選

- 基底為 SHA256 固定 wide.88，加回 wide.90 車道生命週期功能及 Link 號誌候選擴充。
- 版本名稱 wide.91，versionCode 26110803；保留原 wide.90 發行 tag 與 APK。
- 原始 status 2/4 推定綠/紅，其餘未知；只送 experimental_link_phase，不更動 lights 或控制欄位。現有 C4 仍顯示中性倒數。
- App 原生 PRE 擷取為獨立實驗建置；本版不含正式 PRE 線性控制或85門檻控車修改。
- CI 產物未簽章，不能安裝。待合法原簽章環境完成新 APK 簽署、驗證與獨立 prerelease。不可重用 wide.90 的簽章區塊。
- 先前 commit 5c3532c 的 Android CI 已成功，版本號更新後需再次核實建置。
