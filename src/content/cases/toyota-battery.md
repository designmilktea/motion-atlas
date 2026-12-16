---
site: "toyota-battery.com/saiyo"
url: "https://www.toyota-battery.com/saiyo/"
title: "JS 切 class，CSS 負責動"
date: 2026-12-15
builtWith: "Vite · 原生 JS · Swiper"
architecture: "命令式時間軸"
kitName: "Motion Kit"
tags: ["CSS transition", "@keyframes", "setTimeout 時間軸", "IntersectionObserver", "clip-path", "SplitText", "Swiper", "fluid rem"]
techniques: ["筆畫組字", "L 形路徑", "圓形遮罩展開", "車流循環", "階梯式換圖", "逐字波浪", "進度條輪播", "Ken Burns", "單一觸發多段編舞", "FLIP"]
stats:
  - { label: "easing", value: "5" }
  - { label: "keyframes", value: "≈30" }
  - { label: "開場長度", value: "6.0s" }
snippet: |
  const STEPS = [
    [2000, () => loading.classList.add('is-hide')],
    [420,  () => strokes.forEach(s => s.classList.add('is-show'))],
    [220,  () => strokes.forEach(s => s.classList.add('is-move'))],
    [1200, () => title.classList.add('is-move')],
  ];
  await timeline(STEPS, { signal });
---
> 分析日期：2026-12-15。資料來源：實際載入網站 + 下載其 `home.min.js`、`script.js`、`ScrollObserver.js`、`common.min.css`、`index.min.css` 逐行閱讀。
> 本資料夾的程式碼皆為重新撰寫的教學版，未複製原站圖片與 SVG。

## 0. 一句話結論

企業招募網站。開場用筆畫拼出漢字、圓形遮罩展開等角城市，車流全是純 CSS keyframes。手寫原生 JS 依時間點切換狀態 class。

**沒有用 GSAP、Three.js、Lottie、Canvas。**整站動畫 = **原生 JS 只負責「在對的時間點切 class」** + **CSS 負責「狀態長什麼樣、怎麼過去」**。
手感統一靠的是 **5 條 easing token** 和 **固定的幾種時長**。

| 項目 | 原站實際用的 |
|---|---|
| 建置 | Vite（檔名帶 hash，如 `ScrollObserver.FFVXELaa.js`，ES module） |
| 動畫引擎 | CSS `transition` + `@keyframes`（約 30 支） |
| 時序控制 | 巢狀 `setTimeout`（開場）、`IntersectionObserver`（捲動） |
| 輪播 | Swiper（loop、autoplay 4s、fade 模組） |
| 縮放 | `html{font-size: calc(var(--vw)/var(--base-vw))}` → **1rem = 設計稿 1px** |
| 無障礙 | SplitText 保留隱藏原文、選單有 focus trap / `inert` |
| 缺少的 | `prefers-reduced-motion`（0 處）、開場無法中止 |

## 1. 架構分層

```
┌──────────────────────────────────────────────────────────┐
│ Layer 3  頁面劇本  home.js                                │
│   開場 Timeline（setTimeout 鏈）· Swiper · ScrollObserver │
├──────────────────────────────────────────────────────────┤
│ Layer 2  共用元件  script.js / ScrollObserver.js          │
│   SplitText · Modal(選單/彈窗) · IO 包裝 · 裝置偵測       │
├──────────────────────────────────────────────────────────┤
│ Layer 1  基礎設施                                         │
│   --vw 寫入 · body.preload → html.is-loaded · 捲動鎖定     │
├──────────────────────────────────────────────────────────┤
│ Layer 0  CSS Token                                        │
│   --ease-* ×5 · 時長 .24/.4/.6/.8/1s · rem=設計px         │
└──────────────────────────────────────────────────────────┘
```

**核心契約：狀態 class**

| class | 意思 | 例子 |
|---|---|---|
| `is-show` | 出現（通常是 clip-path 擦出 / 透明度） | 筆畫、地圖 |
| `is-move` | 位移到最終位置 | 筆畫歸位、標題移到左側 |
| `is-start` | 啟動一支 keyframes | 「可」「動」的 L 形移動 |
| `is-hide` | 離場 | LOADING |
| `is-active` | 捲動進入視窗 | About、Recommend |
| `is-opening-end` | 開場結束後 UI 進場 | header、選單鈕、新聞 |

JS 不寫任何數值，CSS 不知道何時觸發 —— 這個分工讓設計師可以只改 CSS 調手感。

## 2. 開場動畫（最值得學的部分）

### 2.1 時間軸（從 `home.js` 的 setTimeout 還原）

| 時間 | 切換 | CSS 效果 |
|---|---|---|
| 0 ms | body `position:fixed` 鎖捲動 | `LOADING...` 逐字 scaleY 波浪（每字延遲 40ms、1.2s 循環） |
| 2400 | `#opening-loading.is-hide` | 內層 `translateY(105%)` 0.4s，外層 overflow:hidden 當遮罩 |
| 2820 | `.js-opening-ca / ugo` 加 `is-show` | 每個筆畫 `clip-path: polygon` 擦出，0.5s ease-out-4 |
| 3040 | 同上加 `is-move` | 筆畫從旋轉 40°~196° 的位置 **回彈** 歸位 → 拼出紅色「可」「動」 |
| 4200 | `#opening-lead.is-move` | 整個標題從中央移到左側（0.8s） |
| 4560 | `#ca #ugo.is-start` | `caMove / douMove`：**L 形路徑**（先垂直→再水平→落定） |
| 4820 | 黑字群 `is-show` | 「能性を未来へかす。」每字用 `--text-delay` 錯開 60ms 擦出 |
| 5120 | `#fv-map.is-show` | 城市地圖 `clip-path: circle(0%→70.7%)` 1s 展開，建築從下浮上 |
| 6040 | header / 新聞 / 捲動條 `is-opening-end`，車流 `is-show` | 解鎖捲動 |

另外：
- **回訪跳過**：cookie `cookie_top_visited=yes`（3 天），有 cookie 就把每個元素 `style.transition='none'` 再加上所有最終 class。
- **強制重播**：網址加 `?opening`。

### 2.2 筆畫組字技法

原站把「可」「動」畫成 SVG，每一筆是一個 `<path>`：

```css
/* 初始：筆畫被裁成 0 寬（橫筆）或 0 高（直筆），而且歪著 */
.ugo1 { clip-path: polygon(0 0,100% 0,100% 0%,0 0%);   /* 直筆：高度 0 */
        transform: rotate(140deg) translate(9%,-17%); --ugo-delay:.1s; }
.ugo2 { clip-path: polygon(0 0,0% 0,0% 100%,0 100%);   /* 橫筆：寬度 0 */
        transform: rotate(158deg) ...; }

/* 第 1 段：擦出 */
.is-show { clip-path: polygon(0 0,100% 0,100% 100%,0 100%); transition: clip-path .5s var(--ease-out-4) var(--ugo-delay); }
/* 第 2 段：回彈歸位 */
.is-move { transform: rotate(0) translate(0); transition: transform .4s var(--ease-bounce-sine) var(--ugo-delay), ...; }
```

**要學的點**
1. 一個動作拆成「出現」和「移動」兩個 class，中間只隔 220ms → 看起來像同時，但有層次。
2. 每個筆畫的延遲用 CSS 變數（`--ugo-delay`）寫在元素上，transition 規則只寫一次。
3. `transform-origin` 統一設在字的中心附近，所以所有筆畫像「繞著字心旋轉收攏」。
4. 回彈 easing 的 y2 > 1，歸位時會稍微衝過頭 → 有「啪」一下卡進去的感覺。

### 2.3 L 形路徑（keyframes + CSS 變數）

```css
.pOpening__lead_ca { --ca-x:-13.9%; --ca-y:4.4%; transform: translate(var(--ca-x), var(--ca-y)); }
@keyframes caMove {
  0%   { transform: translate(var(--ca-x), var(--ca-y)) }
  30%  { transform: translate(var(--ca-x), -10%) }   /* 先垂直 */
  60%  { transform: translateY(-10%) }               /* 再水平 */
  100% { transform: translate(0) }                   /* 落定 */
}
```
同一支 keyframes 透過變數給不同元素、不同斷點（SP/PC 只改變數）。

### 2.4 圓形遮罩的 70.7%

`clip-path: circle(r at 50% 50%)` 的百分比是相對於 √(w²+h²)/√2。`70.7% ≈ √2/2`，剛好讓圓蓋住矩形四角 —— 不多不少，動畫結束時間 = 完全覆蓋的時間。

## 3. 常駐背景：等角城市車流

全部是 **linear、infinite 的 @keyframes**，沒有 JS。

| 技法 | 做法 |
|---|---|
| 沿斜路行駛 | 路是 30° 等角 → 位移 `(x, y)` 比例固定約 1 : 0.577（tan 30°） |
| 跳回起點 | `50% 到終點 → 50.1% opacity:0 → 50.2% 瞬移回起點 → 100% 淡回` |
| 轉向換圖 | 同一台車疊「正面」「側面」兩張圖，用 `6% → 6.1%` 的階梯 keyframe 交換 opacity |
| 顛簸 | 某段 keyframe 加 `rotate(16deg)` 再回 0 |
| 同步 | 主車停車的 40%–58% 與充電 icon 閃爍的 40%–58% —— **相同 duration + 相同百分比 = 天然同步** |
| 怠速 | `blueCar`：1s 內 ±0.2rem 上下跳 |
| 響應式 | SP/PC 各寫一套 keyframes（`mainCar` / `mainCarPC`）← 重複度高 |

## 4. 捲動觸發

`ScrollObserver` 是 IntersectionObserver 的薄包裝：

- `rootMargin: '0px 0px -20% 0px'`：元素要進到畫面「下方 20% 以上」才觸發，避免剛露頭就開始動。
- `once: true`：觸發後 unobserve。
- `first`：捲動超過 N px 才開始觀察（首頁設 0）。
- 另支援 `downEntry / upLeave` 等方向回呼（首頁沒用到）。

觸發後的編舞全部交給 CSS delay，例如 About 區一個 `is-active` 排出 1.6 秒：

```
0.0s 英文字 slide-in → 0.14s 第二個字 → 0.4s 圖片從右上斜入 (.8s)
→ 1.0s 電池 pop（回彈）→ 1.2s 方塊 → 1.3s 引線 scaleY → 1.6s 說明文字
```

## 5. 微互動清單

| 元件 | 效果 | 關鍵 CSS |
|---|---|---|
| 選單文字 hover | 逐字 scaleY 彈跳 | SplitText + `animation-delay: n×40ms` |
| 連結底線 | 左進右出 | 初始 `origin:right`、hover `origin:left` |
| 按鈕 | 按壓感 | `scale(.97)` + `--ease-bounce`，hover 時 duration 縮成 .32s |
| 新聞數字徽章 | 閒置吸睛 | `newsBatch`：2.6s 中只有前 15% 在擠壓，其餘靜止 |
| 新聞展開 | 高度動畫 | JS 量 `firstElementChild.clientHeight` 寫 px |
| 新聞項目 | 逐條浮現 | `nth-child(1..10)` 寫死 `.15s~1.05s` 延遲 |
| 輪播底線 | 進度條 | active slide 的 `::after` 4s scaleX 0→1（= autoplay 4s） |
| Story 圖 | Ken Burns | active 圖 7s `scale(1.1) translateX(-8%)` |
| 選單開關 | 層次 | 底板 .24s → 內容延遲 .24s 進來，項目 `scale(.96)→1` |

## 6. 重構：我改了什麼、為什麼

| 原站寫法 | 問題 | 本 kit 的寫法（檔案） |
|---|---|---|
| 7 層巢狀 `setTimeout` | 難讀、不能中止、改一個時間要算全部 | `timeline([[delay, fn], …], {signal, instant})`（`js/core.js`） |
| 回訪時逐個 `el.style.transition='none'` | 每加一個動畫元素就要改 JS | `html.is-skip-intro *{transition:none}` + `timeline({instant:true})` |
| 標題位移寫死 `translate(-609rem, 4rem)` | 改版面就要重算 | **FLIP**：量最終位置 → 算到中心差值 → 拿掉 transform（`main.js flipTitleToCenter`） |
| SplitText 把 delay 寫成 inline style | 同一組字無法套不同節奏 | 只給 `--i`，delay 用 `calc(var(--i) * var(--stagger-char))` |
| `nth-child(1)~(10)` 寫死延遲 | 第 11 則沒動畫 | `[data-stagger] > *` 自動編 `--i` |
| SP/PC 各一套車流 keyframes | 重複 | 一支 `drive` keyframes，方向距離用 `--dx/--dy`（`css/ambient.css`） |
| 量 px 做手風琴 | 內容變動會錯 | `grid-template-rows: 0fr → 1fr` |
| 無 reduced-motion | 前庭障礙使用者不適 | tokens.css 全域處理 + 開場直接跳終態 |
| rem 無下限 | 768px 附近字太小 | `font-size: max(.72px, …)` |

## 7. 可借用的原理

> 這一節是給「原創模式」用的：借的是**意圖與結構**，換掉的是**形狀、方向、節奏、觸發、素材**。每張卡都用意圖命名，而不是效果名稱——這樣你在想自己的網站時，才會想到「我需要一場換頁儀式」，而不是「我需要四邊點亮」。

### 品牌字自己組起來
- **意圖**：把標語變成「被組裝出來的」，呼應「讓可能性動起來」的主題；開場就說出品牌在做的事。
- **原站做法**：每個筆畫是一個 SVG path，先 `clip-path` 擦出（0.5s），220ms 後從歪斜的角度回彈歸位（0.4s、y2>1 的回彈曲線）。
- **可以換的變數**：組裝的零件（logo 部件、產品零件、文字筆畫）、組裝方式（掉落、旋轉收攏、拼圖、縫合）、回彈的力道。
- **不適合**：品牌個性安靜內斂時（回彈會太俏皮）；總時長超過 3 秒又不能跳過時。
- **Atlas 技法**：筆畫組字

### 先出現、再移動
- **意圖**：一個動作拆成兩個 class，中間只隔 0.2 秒——看起來像同時，但有層次，不會一團糊。
- **原站做法**：`is-show`（擦出）→ 220ms → `is-move`（歸位）；每個元素的延遲寫在 CSS 變數上。
- **可以換的變數**：兩段各是什麼（淡入＋位移、展開＋旋轉…）、間隔長短。
- **不適合**：很小的元素（兩段看不出差別）。
- **Atlas 技法**：單一觸發多段編舞

### 從一點打開一個世界
- **意圖**：「打開」的感覺——從一個點展開到整個畫面，像揭開一個場景。
- **原站做法**：`clip-path: circle(0% → 70.7%)` 1s；70.7% 剛好蓋滿矩形四角。
- **可以換的變數**：起點位置（游標、logo、按鈕）、形狀（圓、品牌形狀的 `path()`）、展開後裡面的東西再各自進場。
- **不適合**：每頁都出現的地方（太重）。
- **Atlas 技法**：圓形遮罩展開

### 背景裡的小故事
- **意圖**：讓靜態頁面有生命，同時默默說明服務內容（車子去充電）。
- **原站做法**：全部是 linear infinite 的 keyframes；靠「相同 duration＋相同百分比」讓不同元素天然同步。
- **可以換的變數**：主角（你的產品、使用流程）、路線、節奏；用 `offset-path` 取代百分比路徑。
- **不適合**：會和內容搶注意力的位置；沒有暫停方式時（無障礙要能停）。
- **Atlas 技法**：車流循環、L 形路徑

### 讓等待看得見
- **意圖**：自動輪播時，讓使用者知道「下一張還要多久」，等待變成可預期的。
- **原站做法**：active slide 底線 `scaleX 0→1`，時長＝autoplay 4s。
- **可以換的變數**：進度的形狀（圓環、填色、數字）、位置。
- **不適合**：沒有自動播放的輪播。
- **Atlas 技法**：進度條輪播

### JS 決定何時、CSS 決定長相
- **意圖**：分工——JS 只切狀態 class，所有數值留在 CSS，設計師改手感不必碰 JS。
- **原站做法**：`is-show / is-move / is-start / is-active` 一組狀態 class 當契約。
- **可以換的變數**：觸發來源（setTimeout、IO、捲動、事件）。
- **不適合**：需要中途暫停、倒轉、跟著捲動 scrub 的動畫（改用 GSAP / WAAPI）。
- **Atlas 技法**：單一觸發多段編舞

### 開場只演一次
- **意圖**：尊重回訪者；第一次是表演，第二次是工具。
- **原站做法**：cookie 3 天內直接跳到終態。（veryman 用 sessionStorage，概念相同）
- **可以換的變數**：記憶範圍（分頁階段、天數）、回訪時的縮短版。
- **不適合**：——（幾乎都該做）
- **Atlas 技法**：開場 loader

## 8. 學習路線（建議照順序讀程式）

1. `css/tokens.css` —— 先把 5 條 easing 背起來，打開 demo 的 Easing Lab 比較。
2. `js/core.js` —— `splitText`、`scrollReveal`、`timeline` 三個函式各 20 行。
3. `css/effects.css` P1→P4 —— 對照 demo 開場，邊看邊在 DevTools 手動加 / 移除 class。
4. `js/main.js` `STEPS` 陣列 —— 改延遲數字，看 Timeline 視覺化怎麼變。
5. `css/ambient.css` —— 試著加一台新車：只需要一個 div + `--dx --dy --t`。
6. 練習題：
   - 把「LIFT」換成你自己的字（改 `STROKES` 陣列）。
   - 用 `offset-path: path(...)` 改寫主角車，取代百分比 keyframes。
   - 把 `timeline` 換成 GSAP `gsap.timeline()`，比較程式量。

## 9. 檔案結構

```
motion-kit/
├─ index.html          示範頁（開場 + 5 個章節）
├─ css/
│  ├─ tokens.css       easing / 時長 / fluid rem / reduced-motion
│  ├─ effects.css      P1–P10 可複用動畫模式
│  ├─ ambient.css      等角城市車流
│  └─ demo.css         示範頁版面（非核心）
├─ js/
│  ├─ core.js          fluidRoot · splitText · scrollReveal · timeline · lockScroll
│  └─ main.js          本頁劇本（STEPS 陣列、筆畫資料、輪播）
└─ 動畫拆解筆記.md      本文件
```

本機預覽：`python3 -m http.server 5178 --directory motion-kit`，開 `http://localhost:5178/?opening` 強制重播開場。
