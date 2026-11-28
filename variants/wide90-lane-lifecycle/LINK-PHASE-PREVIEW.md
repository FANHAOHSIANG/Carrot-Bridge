# 高德一般版號誌實驗性顯示資料

2→green_candidate（推定綠燈），4→red_candidate（推定紅燈），3/5/8及其他→unknown。
原始代碼保留；color_verified=false、control_input=false。這不是正式號誌燈態或通行許可。
只在已選一般版、有效 Link 工作階段及路線進度、原始 Type 12 eventType 26035、與現行中性倒數秒數唯一匹配且雙時鐘新鮮時，加入 traffic_signal.experimental_link_phase。多候選同秒、超時、切換、重設、未知均不生成已確認燈色。原有 lights、ui_counter、source、距離保持不變。
現有 C4 尚未讀取此擴充；不影響任何控制或 HUD 既有正式燈色。後續只能以明確標示推定的診斷顯示接入，待畫面或官方定義確認。
本地獨立 Java helper 15項測試通過；歷史 CSV 150筆配對中 85筆代碼2、54筆代碼4、11筆其他。尚未執行完整 Android 組裝、接收端或實機測試。此分支開發建置不得以原 wide.90 release 重新發布；原始發行 tag 未變。
