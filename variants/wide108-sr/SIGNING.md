# SR Taiwan 更新流程

從 SR115 開始沿用 release/sr-tw、version.py 的固定套件名稱及憑證指紋。變更 VERSION 並加入該版 notesNNN.md。維持原本的偏好、資料庫、權限名稱與 Android Keystore 別名，避免清除使用者資料。每次遞增版號。

## 簽章與驗證

1. 推送後由 wide108-sr.yml 完成整合測試與 unsigned APK 建置。Android apksig 對兩個 APK 產生 SR_SIGN_REQUEST，prior 為同一內容的較低版號，只供模擬器測試。
2. 發布者在 GitHub 之外確認原始碼、建置來源、套件名稱、兩個 APK 雜湊和憑證。只針對該次已核准的 Android v3 簽章資料，以原本的發行金鑰在外部完成標準 SHA256withRSA 簽章。拒絕陌生來源和任意輸入。不把私鑰、復原碼或本機路徑放入儲存庫、Actions、Secrets 或紀錄。
3. 在三日內只更新 approved.json 的 run、source、version、cert、prior 與 current。每項只有原 APK SHA256 及可公開的簽章。簽章只適用於當次產物，重新編譯須重新核可。若缺少原金鑰，停止發布並復原備份。
4. sr-tw-release.yml 取回相同產物，以官方 apksig 組裝、apksigner 驗證，進行 Android 12 原地更新測試，確認應用程式 UID 和資料保留。只有正式版號的 APK 可以發布。發布後比對 Release 的 SHA256SUMS.txt 和 SIGNER.sha256。
