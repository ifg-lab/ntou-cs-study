# 更新日誌

每次更新網站時，檢查是否有值得在首頁更新日誌記錄的變更。把新功能、教材上架、明顯的操作改善和影響使用者的重要修正寫入 `assets/updates.json`。小幅文案、排版微調或內部維護可略過。

每筆用一句繁體中文說明使用者能看到或做到什麼。相關變更可合併一筆，依時間由新到舊排列。用可查證的時間和對應的來源，確認部署成功的時間才標為「上線」。

## 離線教材

修改網站前端或教材後，發布前執行 `node scripts/build-offline-manifest.cjs`，並把更新後的 `assets/offline-manifest.json` 一起提交。可用 `node scripts/build-offline-manifest.cjs --check` 檢查下載清單和網站檔案是否一致。
