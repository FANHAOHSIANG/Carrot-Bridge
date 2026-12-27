### Carrot Bridge SR111 · 自動尋找 C4、首次允許、下載日誌

適用 Android 12 以上，獨立測試套件 sr92。請先停止舊版。C4 使用 [HUD 1221](https://github.com/FANHAOHSIANG/openpilot-carrot/tree/test/c4-hud-upstream-candidate-20261221)，須包含 [e6a7d8e](https://github.com/FANHAOHSIANG/openpilot-carrot/commit/e6a7d8ea2dc2593b54e5d71cd5d5bb824c1dc5a5)。Valhalla 維持唯讀核對，不控制方向盤、油門或煞車。

1. 兩台裝置連上同一可信任的 Wi-Fi。首次配對請停妥、關閉點火並讓 C4 保持供電，回到 C4 主畫面。
2. 開啟 App，首次搜尋到多台時請選擇正確 C4。核對兩邊的 8 位數字，完全相同才在 C4 按 Allow。無須輸入配對碼或執行指令。允許會取代舊的 SR 金鑰，SR110 會失去配對。來源不明或數字不同請按 Deny。
3. 之後開啟 App 會先驗證已儲存的 C4 位址，位址變更時重新搜尋。SR 導航通道沿用 AES-GCM 與 Android Keystore。其他原有 HUD 通道未涵蓋。若 Wi-Fi 隔離用戶端或不轉送廣播，請在 SR 連線診斷輸入 C4 位址。逾時、重裝或更換裝置可按 SR → 搜尋 → 尋找 C4 重試。
4. SR → 搜尋 → 下載日誌 → 下載。前景操作自動記錄，最多約 2 MB。Android 下載資料夾內的 Carrot-Bridge-SR111-日期-時間.txt 每行一筆 JSON。包含時間、配對與導航事件、概略誤差。未記錄配對碼、IP、精確位置、目的地、影像或完整例外內容，無自動上傳。匯出的副本需自行保管。
5. 已下載的 C4 台灣圖資可沿用。選擇離線路線後顯示核對狀態。C4 可能在停車時暫停 GPS。測試涵蓋 Java 與 Python 互通、模擬允許、新竹路網及模擬 GPS。實體車機、C4 觸控與 Android 儲存尚待驗證。

改編自 [Tony 的台灣離線導航](https://github.com/TonyBinheWu/sunnypilot/tree/carrot-cockpit-tw-v0.8.8) 和 [Valhalla](https://github.com/valhalla/valhalla)，使用 [Taiwan navigation-data](https://github.com/TonyBinheWu/sunnypilot/releases/tag/navigation-data)。圖資的更新日以 C4 下載的資料為準。

- [AMap SR 固定版本](https://github.com/yuzucheng/amapnavi-sr/tree/343056c0ed68e900307baae60732d6053ccea6ec/app/src/main/assets) 的 lane.onnx、vision/lstr.onnx 與 vision/vehicle.onnx 由本版獨立接入。上游 README 和 NOTICE 對物件模型的描述有差異，請以固定版本的檔案為準。Android 使用 ONNX Runtime 1.22.0 CPU，隨附說明位於 assets/sr106。

### 圖資
© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Geofabrik Taiwan 2026-12-26](https://download.geofabrik.de/asia/taiwan.html) · Overture Maps Foundation · 臺北市政府 · [taipei-city-3d](https://github.com/hanku652/taipei-city-3d)

衍生圖資依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。解壓 APK 可取得 SQLite 搜尋索引 assets/tw104.db、道路 assets/tw_hcop（有資料時 r 每列的第 10 欄為順向、逆向車道數，0 表示未知）、建物 assets/sr103.dat 和 assets/sr103.idx，以及說明 assets/sr103.txt。
