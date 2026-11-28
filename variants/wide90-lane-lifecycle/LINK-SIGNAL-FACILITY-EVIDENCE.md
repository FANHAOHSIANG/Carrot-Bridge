# 高德一般版 Link 號誌與測速回放證據

來源：使用者 2026-11-28 wide.89 診斷 ZIP。只保留統計與欄位，不公開路線、座標或原始行車紀錄。

- 3986 筆 amap_link_packet；Type 12 eventType 26035 非空 317 筆，Type 13 同事件 868 筆全部 commonInfos 空。
- Type 12 commonInfos[].statusInfos[]：status=2 共154、3 共9、4 共297、5 共9、8 共9。mainAction 全8，showType 0或2。
- 觀察到 2→3→4→5→8→2 循環；2 維持4–55秒、4 維持4–103秒；3/5/8 為1–3秒。
- 150 筆 amap_link 中性倒數出站與 raw remainTime 同秒及近時候選配對，對應 Type 4 最近導航車速中位數：2=34.356、4=0.342 km/h。推測2綠、4紅，未有實際燈色真值或官方 Link enum；其他狀態未知。
- remainDis 原始 30539–49391 m，不直接視作自車至號誌距離。以 Type 4 matchPos 和號誌 pos 的近似直線距離配對，133/150 筆距離與出站值相差不超過10m；不代表路線距離或同車道已驗證。
- 測速：Type 1 summary.pathArray[].roadFacilityCount/roadFacilityArray 出現10組，全部空。Type 2 路線共5組均截斷；Type 8 49筆語音文字被既有紀錄規則遮蔽。Type 200 excessiveEvent.speedRestriction 是結束時行程報告，不是前方測速預警。
- 原生測速事件、相機速度與前方距離尚無已確認樣本；不能把台灣獨立測速來源當成一般版原生測速。
- 下一步以已授權 Link 原始事件及同步畫面確認 2/4 和轉換狀態，保留中性顯示。收集 roadFacilityArray 非空或新事件時，核對相機類型、速度、距離與同路線關係。未知不映射，不用於控車。
- 本提交僅紀錄離線回放證據，不修改 APK、C4、HUD 或控制權限。
