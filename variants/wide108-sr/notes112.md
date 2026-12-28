### Carrot Bridge SR112 · 台灣路況測試版

[HUD 1221 分支](https://github.com/FANHAOHSIANG/openpilot-carrot/tree/test/c4-hud-upstream-candidate-20261221) 需包含 [f3eebe8d](https://github.com/FANHAOHSIANG/openpilot-carrot/commit/f3eebe8d49ee9a0f9cedd297aeb42c8b61def0ac)。Android 12 以上，sr93 獨立測試套件。請停止舊版並在停車熄火時重新核對兩邊的數字，於 C4 按 Allow。舊版配對將失效。台灣離線圖資可沿用。

- SR → 搜尋 → 路況設定。預設向高速公路局取得公開國道路況，不用金鑰。可以改為純離線或輸入自己的 TDX Client ID、Client Secret 查詢國道和省道。請勿分享金鑰。TDX 可能按方案計量。C4 私有檔案保存憑證，更換設定會清除舊憑證。Carrot Web /navigation 可看狀態，只有 C4 本機回環頁面可直接設定，其他裝置請使用已配對 App。
- 搜尋目的地 → Valhalla 選路，比較一般、少走國道及最短候選。依可取得的壅塞延誤重排，保留原始道路和轉彎成本，不會自動換路或改動控車。涵蓋率以路線長度估計，未涵蓋及逾時路段使用離線時間。全覽和停車圖的綠、黃、紅、深紅表示相對離線估算的車速差，藍色是未套用資料的路段。
- 連線期間約每分鐘更新，需 C4 可連網且時鐘正確。超過三分鐘的資料不採用。高公局服務或 TDX 無法使用時會回退。高架與平行道路仍可能誤配。C4 速度只在核對通過並持續慢行時修正近期路段的顯示，沒有精確定位或目的地傳給路況服務。
- C4 本機彙整公開分時路況，尚未做歷史預測。App 的搜尋面板可下載日誌，不包含密鑰與精確路線。此版使用新竹路網及模擬壅塞測試，尚未完成實體 C4、TDX 帳號或實車驗證。Valhalla 仍為唯讀。

路況資料來源為交通部高速公路局及公路局，經 [TDX](https://tdx.transportdata.tw/) 和政府資料開放平臺的 [路況](https://data.gov.tw/dataset/37658)、[路段線型](https://data.gov.tw/dataset/166264) 取得。政府資料依 [政府資料開放授權條款第 1 版](https://data.gov.tw/license) 使用。延誤與配色為本程式自行估算。

改編自 [Tony 的台灣離線導航](https://github.com/TonyBinheWu/sunnypilot/tree/carrot-cockpit-tw-v0.8.8) 和 [Valhalla](https://github.com/valhalla/valhalla)，使用 [Taiwan navigation-data](https://github.com/TonyBinheWu/sunnypilot/releases/tag/navigation-data)。圖資的更新日以 C4 下載的資料為準。

- [AMap SR 固定版本](https://github.com/yuzucheng/amapnavi-sr/tree/343056c0ed68e900307baae60732d6053ccea6ec/app/src/main/assets) 的 lane.onnx、vision/lstr.onnx 與 vision/vehicle.onnx 由本版獨立接入。上游 README 和 NOTICE 對物件模型的描述有差異，請以固定版本的檔案為準。Android 使用 ONNX Runtime 1.22.0 CPU，隨附說明位於 assets/sr106。

### 圖資
© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Geofabrik Taiwan 2026-12-26](https://download.geofabrik.de/asia/taiwan.html) · Overture Maps Foundation · 臺北市政府 · [taipei-city-3d](https://github.com/hanku652/taipei-city-3d)

衍生圖資依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。解壓 APK 可取得 SQLite 搜尋索引 assets/tw104.db、道路 assets/tw_hcop（有資料時 r 每列的第 10 欄為順向、逆向車道數，0 表示未知）、建物 assets/sr103.dat 和 assets/sr103.idx，以及說明 assets/sr103.txt。
