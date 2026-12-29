### Carrot Bridge SR116 · 台灣並存測試版

Android 12 以上。下載 **Carrot-Bridge-wide116-SR-TW.apk**，停妥後安裝。保留 SR115，不必解除安裝。兩版日誌與設定各自獨立。

- 第一次請先結束 SR115 投屏，開啟 **CarrotSR116.0**，重新授權並配對 C4。一次只開一版投屏。
- SR116 開始使用固定套件 `com.jixiexiaoge.drivingassist.srtw` 和獨立簽章。進入 SR → 搜尋 → 更新圖資與 App，即可開啟通知。停妥並結束導航後可按「立即更新」。Android 仍會確認安裝。
- 自動檢查預設開啟，包含測試發行版。按更新才會下載，可關閉通知並改用手動檢查。台灣路網與地址檔可在同一面板單獨檢查。
- 改善導航線顯示與地址搜尋，提供行駛分割畫面、車頭朝上小地圖和 P 檔地圖。導航比較與辨識提示僅供參考。
- 搭配 [C4 HUD 1221 測試分支](https://github.com/FANHAOHSIANG/openpilot-carrot/tree/test/c4-hud-upstream-candidate-20261221) 的相容服務。車機相容性與已知限制見 [SR116 說明](https://github.com/FANHAOHSIANG/Carrot-Bridge/blob/test/sr-navigation-display/variants/wide108-sr/SR116.md)。
- 盲點訊號會在相應一側顯示漸層提醒。神盾投屏提醒與 App 內的測速提示需分別確認設定。
- 搭配 [HUD 1221 的 PRE 更新](https://github.com/FANHAOHSIANG/openpilot-carrot/commit/99921e97fc421334d62fb5706d71c332c8cdd768) 才有高速匝道試算與出口鎖定提示。試算結果不會直接控制車速。看「C4 選用」確認當下實際使用的來源。
