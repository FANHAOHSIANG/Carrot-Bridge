# SR 導航顯示與前鏡頭測試

這份變更以 SR115 為基礎。套件名稱、版本、憑證設定與發行流程沿用原專案。開發分支只存放原始碼。

## 使用方式

- 1221 搭配 [dc7b88f7](https://github.com/FANHAOHSIANG/openpilot-carrot/commit/dc7b88f7b020d55375a88fe28e930d5f4e26ea27) 可在原本的配對連線上取得 C4 實測 GPS。舊版仍可使用原本的外接 GPS 資料。接收器品質、時間與行進方向通過檢查時優先用 C4，手機可備援。搜尋面板會顯示目前來源和回報精度。數字代表接收器估計值，不能視為車道級實測誤差。
- 「搜尋」中開啟車道線，選「路面 · SR」，可用彩虹按鈕切換車道示意。藍線取自導航幾何。彩虹取自車道或預測資料，兩者在出口可以分開。高德引導仍有效但暫缺路線封包時，最多從最後一筆收到的時間起保留 3 秒，每次依目前位置重新投影。結束導航、路線變更、明確偏航或定位不可信時撤下。模型逾時後不再畫彩虹。
- 點「前鏡頭」或從「搜尋」開啟預覽。配對及鏡頭授權均須有效。「自動」會依可用畫面切換 C4 前方、廣角及相容的舊服務。也能指定前方或廣角。這是低更新率的預覽，前景才抓圖，不儲存影像。C4 明確拒絕時會顯示提示。影像辨識另有開關，開啟時與預覽共用取像。預覽不產生 GPS、導航路線或控制指令。
- 參考 [Tony 的座艙](https://github.com/TonyBinheWu/sunnypilot/tree/9c344e8ab8f969397462b483adec123fd40d46a8) 的短暫缺包處理、航向融合、前方與廣角預覽。測試介面未改動巡航、轉向、JetLink 或 Mac HUD 控制項。

## 桌面驗證

使用原有工作流程校驗過的 SR103 介面原始檔放置於 `/tmp/ui.html`，將 wide106-sr 的共用 JS 模組複製到同一個臨時測試目錄。執行 `python patch.py` 即可供瀏覽器測試，不需要執行封裝流程。

- `node test_scene114.js`、`node test_navigation116.js`、`node test_fusion113.js` 檢查轉彎、側偏、過期、切換來源及解除配對。
- `python test_drive116.py` 使用 Playwright 和 Chromium 跑 300 幀合成輸入，並檢查偏航、換路線、停止導航、定位品質及模型逾時。
- `javac -d /tmp/tests Camera116.java CameraTest116.java` 後執行 `java -ea -cp /tmp/tests com.navipilot.obf.CameraTest116`，確認來源選擇和錯誤處理。
- 原有的 `smoke.py`、`test_park.py`、`test_offline.py` 另需既有專案的圖資、相鄰目錄及配對伺服器測試環境。

手機、C4 實機連線、道路定位精度與行駛時延遲仍待驗證。
