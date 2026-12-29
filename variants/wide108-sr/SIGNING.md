# SR Taiwan 更新流程

SR115 是舊套件，請保留原始下載與簽章紀錄。SR116 起使用獨立的 `com.jixiexiaoge.drivingassist.srtw`，兩版可並存，權限與資料不共用。之後沿用 `release/sr-tw` 與這個套件名稱、權限、資料庫和簽章，只遞增 version.py 的 VERSION 並加入對應的 notesNNN.md。

SR116 系列憑證 SHA-256 為 `f98ebf831b2e746d4ca20d911abcca85228f5c11116c394145c7e87b7c97e7cb`。每次發布前從發行者的私人檔案庫取回加密的 PKCS#12 備份，以獨立復原碼解鎖，比對公開憑證 `signer.pem` 與前一版 SR116 系列的 SIGNER.sha256。禁止在儲存庫或自動化建置環境存放金鑰或復原碼。無法復原時停止，不能以新金鑰重新簽署同一套件。

## 簽章與驗證

1. 推送後由 wide108-sr.yml 完成整合測試與 unsigned APK 建置。Android apksig 對兩個 APK 產生 SR_SIGN_REQUEST，prior 為同一內容的較低版號，只供模擬器測試。
2. 發布者在 GitHub 之外確認原始碼、建置來源、套件名稱、兩個 APK 雜湊和憑證。只針對該次已核准的 Android v3 簽章資料，以原本的發行金鑰在外部完成標準 SHA256withRSA 簽章。拒絕陌生來源和任意輸入。不把私鑰、復原碼或本機路徑放入儲存庫、Actions、Secrets 或紀錄。
3. 在三日內只更新 approved.json 的 run、source、version、cert、prior 與 current。每項只有原 APK SHA256 及可公開的簽章。簽章只適用於當次產物，重新編譯須重新核可。若缺少原金鑰，停止發布並復原備份。
4. sr-tw-release.yml 取回相同產物，以官方 apksig 組裝、apksigner 驗證，在 Android 12 模擬器安裝經雜湊核對的 SR115，另裝新系列較低版號的測試包，再更新成發行版。確認兩個套件有獨立 UID 與啟動入口、兩份資料皆保留，並啟動新版。只有正式版號的 APK 可以發布。發布後比對 Release 的 SHA256SUMS.txt 和 SIGNER.sha256。
