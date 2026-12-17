# Motion Atlas

網站動畫拆解圖書館。Astro 靜態網站，部署在 GitHub Pages。
視覺採用 Ollama DESIGN.md，只用於本站；各篇 demo 保有自己的設計。

## 資料放哪裡（唯一來源）

| 要改的東西 | 檔案 |
|---|---|
| 某篇的文章、標題、標籤、技法、數字、核心寫法 | `src/content/cases/<slug>.md` |
| 某篇的摘要 | 同一個檔案裡「## 0. 一句話結論」的第一段（自動擷取，不另外寫） |
| 某篇的 demo | `public/cases/<slug>/demo/` |
| 視覺樣式 | `src/styles/atlas.css` |
| 版面 | `src/layouts/`、`src/pages/` |
| 某篇心得文章 | `src/content/essays/<slug>.md` |
| 某篇視覺拆解的頁面與截圖 | `public/visuals/<slug>/`（`index.html` + `img/`） |
| 視覺拆解的卡片資料（標題、摘要、標籤、封面） | `src/lib/visuals.data.ts` |

首頁卡片、技法索引、架構比較、RSS、sitemap 都由文章自動產生，不需要另外維護。

## 新增一篇

1. 複製 `templates/case.md` 到 `src/content/cases/<slug>.md`，填 front matter、寫筆記
2. demo 放進 `public/cases/<slug>/demo/`（入口是 `index.html`）
3. `npm run build` 檢查（欄位漏填或缺摘要會直接報錯）
4. commit 並 push 到 main，GitHub Actions 自動部署

### 新增一篇視覺拆解

拆解閱讀體驗、閱讀流程、體驗架構與視覺排版。目前每篇是一個獨立的 HTML 頁面，累積三、四篇、看出共同格式後再整理成統一版型。

1. 把頁面放進 `public/visuals/<slug>/`：入口是 `index.html`，截圖放 `img/`，用相對路徑引用
2. 頁面頂端放一個回首頁的連結 `../../#visuals`；`<head>` 補 description、canonical、og 標籤（可參考 `kindai-graffiti`）
3. 在 `src/lib/visuals.data.ts` 加一筆資料，首頁卡片、RSS、sitemap 會自動帶入
4. 截圖要註明出處與擷取日期

### 新增一篇心得

複製 `templates/essay.md` 到 `src/content/essays/<slug>.md`，填好欄位後 commit、push。

暫時不想上線：front matter 加 `draft: true`。

## 指令

```bash
npm install      # 第一次
npm run dev      # 本機預覽 http://localhost:4321/motion-atlas/
npm run build    # 建置到 dist/
```

## 換成自己的網域

在 `astro.config.mjs` 把 `SITE` 改成網域、`BASE` 改成 `'/'`，並在 `public/` 加一個 `CNAME` 檔。
