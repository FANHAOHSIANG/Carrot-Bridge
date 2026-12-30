# SR 台灣圖資獨立更新（格式 1）

使用 SR124 或更新且支援本格式的 App。首次需安裝相同 SR116 系列簽章的 App；之後只更新圖資 ZIP。原本 C4 圖資更新與 App 更新各自獨立。

## 使用方式

停車且無導航，在「搜尋 → 更新圖資與 App → 檢查 SR 圖資」確認版本與大小後下載。完成資料核對後選定圖資，重開 App 才生效。保留原廠內建資料及上一代下載圖資。需要復原時選「恢復內建圖資」並再次確認，重開 App 後使用 APK 內部資料。下載可在家中完成，C4 不必連線。

SR 圖資含道路幾何、OSM 有方向的車道數、地點搜尋索引、Tony 精確門牌索引。畫面上使用的新路網與 C4 用來算路的 Valhalla 可能是不同日期，分開顯示來源。3D 建物、樹木與測速資料維持內建版本；本功能不修改 C4、控車、PRE、ATC 或任何模型。

## 發行

獨立 Release tag `sr-tw-map-data`，檔名 `taiwan-sr-map-YYYYMMDDNN.zip`。一個完整套件含所有 SR 道路圖磚、POI 與門牌資料庫，以及格式版本、來源日期、SHA-256、大小的 manifest。APK 和地圖資料各自發布。App 使用 HTTPS 取得自己的 GitHub repo Release 資產中所列 SHA-256，再驗證實際下載和 SQLite 內容，拒絕未知檔名、舊版本、不完整圖磚與超量資料；僅從自己的 GitHub Release 下載。不存在的圖磚回空，不混用其他版本的道路。

以 `map_source124.json` 記錄固定版號、Geofabrik PBF SHA-256、Tony 發行清單與壓縮 places 的 SHA-256。上游新版需核對後更新所有 pin 並遞增圖資版號。Tony 的可變發行 tag 若已換檔，舊 pin 會拒絕建立。首次建立、後續更新皆無須 APK。使用獨立 CI 工作流程或本機執行：

```sh
python -m pip install osmium zstandard
python map_fetch124.py map_source124.json /tmp/sr-map-data
```

產出 ZIP 後先跑 `MapPackTest124`，再把 ZIP 加到該 Release。不要覆蓋同版號的附件。原始資料及編製衍生資料遵循 © OpenStreetMap contributors，ODbL 1.0。下載圖資檔名與 SHA-256 可從 Release 查看。

- [Geofabrik Taiwan](https://download.geofabrik.de/asia/taiwan.html)
- [Tony navigation-data](https://github.com/TonyBinheWu/sunnypilot/releases/tag/navigation-data)
- [OpenStreetMap 資料授權](https://www.openstreetmap.org/copyright)
