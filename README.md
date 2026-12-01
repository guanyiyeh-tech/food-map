# 朋友美食地圖（網站版）

- 底圖：Leaflet + OpenStreetMap 圖磚（有街道和店名）
- 資料：Supabase（`places`、`marks` 兩張表，見 `schema.sql`）
- 設定：`config.js` 填入 Supabase 專案網址與 anon 金鑰；留空時為試用模式，資料只存在瀏覽器
- 新增店家：店名搜尋（OpenStreetMap Nominatim）、貼 Google 地圖長網址自動抓座標，或在地圖上點位置
