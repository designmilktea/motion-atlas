---
site: "veryman.jp"
url: "https://veryman.jp/"
title: "換頁只換容器，元件自己收拾"
date: 2026-12-16
builtWith: "WordPress · Vite · Alpine · Swup · GSAP · Lenis · Splide"
architecture: "元件化生命週期"
kitName: "Frame Kit"
tags: ["GSAP", "ScrollTrigger", "Lenis", "Swup", "Alpine.js", "Splide", "CSS 變數主題", "SVG stroke-dash", "IntersectionObserver", "CSS transition"]
techniques: ["換頁轉場", "邊框點亮", "頁名歸位", "交叉淡化", "back 曲線夾住", "模糊對焦", "手寫圈", "文字滾動", "箭頭輸送帶", "里程表換字", "區塊換色", "模糊淡入", "延遲階梯", "視差", "開場 loader"]
stats:
  - { label: "easing", value: "25" }
  - { label: "keyframes", value: "16" }
  - { label: "Alpine 元件", value: "14" }
snippet: |
  // 只換 #swup；Alpine 會自動 destroy 舊元件、init 新元件
  Alpine.data('parallax', () => {
    let ctx;
    return {
      init() { ctx = gsap.context(() => { /* ScrollTrigger… */ }); },
      destroy() { ctx.revert(); },   // 換頁時清乾淨
    };
  });
  swup.hooks.on('visit:start', () => lenis.stop());
---
> 分析日期：2026-12-16。方法：下載首頁 HTML、`main.css`（約 100 KB）、`main.js`（Vite 打包，約 259 KB）並格式化閱讀；再用瀏覽器逐格截圖開場、主視覺換張、hover、捲動換色與換頁轉場。示範網站「KUMO 編集室」是虛構品牌，圖像全部重畫，沒有使用原站的任何素材。

## 0. 一句話結論

WordPress＋Swup＋Alpine 的創意公司網站。換頁時只替換 #swup，Alpine 自動 init／destroy 每個動畫元件；四邊 40 格順時針點亮的轉場、捲動時區塊與 header 一起換色。

**這是一個「元件生命週期」驅動的網站**：WordPress 輸出 HTML，**Swup** 負責換頁時只替換 `#swup` 容器，**Alpine.js** 自動在新內容上 `init()`、在舊內容上 `destroy()`；每個動畫都寫成一個 `x-data` 元件，**GSAP** 排時間軸，**ScrollTrigger + Lenis** 處理捲動。最搶眼的是換頁轉場：畫面四邊 40 格色塊**順時針點亮**，再一口氣退出畫面。

前兩篇的對照：

| | toyota-battery | kusumusubi | **veryman** |
|---|---|---|---|
| 組織方式 | 命令式時間軸（setTimeout 切 class） | 宣告式進場（class + delay） | **元件化（Alpine x-data + 生命週期）** |
| 換頁 | 一般整頁載入 | 一般整頁載入 | **Swup：只換容器 + 轉場動畫** |
| 動畫引擎 | CSS transition / keyframes | CSS transition | **GSAP 時間軸 + CSS** |
| 捲動 | 原生 | 原生 | **Lenis 平滑捲動 → ScrollTrigger** |

## 1. 技術堆疊

| 層 | 用什麼 | 在這個站負責 |
|---|---|---|
| 內容 | WordPress（佈景主題 `veryman`） | 輸出每一頁完整 HTML |
| 打包 | Vite（`type="module"` 單一 `main.js`） | 把下面所有函式庫和站內程式打成一包 |
| 元件 | **Alpine.js 3.14** | `Alpine.store()` 全站單例、`Alpine.data()` 動畫元件 |
| 換頁 | **Swup 4** + JS plugin + Head plugin | 攔截連結、抓新頁、換 `#swup`、跑 out / in 動畫 |
| 時間軸 | **GSAP 3** | 轉場、loader、頁名、視差 |
| 捲動 | **Lenis** + **ScrollTrigger** | 平滑捲動；區塊換色、scrub 視差 |
| 輪播 | **Splide** | 主視覺（fade）、期刊（loop + sync 多個實例） |
| 其他 | IntersectionObserver ×8、SVG stroke-dash | 進場、手寫圈 |

`main.css` 裡只有 16 個 `@keyframes`，`prefers-reduced-motion` 出現 **0 次**。

## 2. 架構：Store ＋ 元件 ＋ 換頁生命週期

```
window load ─→ Alpine.start()
                 │
   ┌─────────────┴──────────────┐
   │ Alpine.store（全站單例）     │   lenis / mql / page / scroll / swup
   │   lenis.init():              │   new Lenis()
   │     lenis.on('scroll', ST.update)
   │     gsap.ticker.add(t => lenis.raf(t*1000))   ← 只有一個 rAF 迴圈
   └─────────────┬──────────────┘
                 │
   HTML 上的 x-data="..."（每個動畫一個元件，共 14 個）
     loading / bg / border / fadeinY / zoom / parallax / parallaxIntro
     introTextWave / name / topMagazine / workList / magazineDetail ...
                 │
   點連結 ─→ Swup "visit:start" → lenis.stop()
             ├─ out 動畫（GSAP，邊框點亮）  ┐ 同時
             └─ fetch 新頁 HTML             ┘
             "content:replace" → 換掉 #swup
                 └─ Alpine MutationObserver：舊元件 destroy()、新元件 init()
             in 動畫（邊框退場）→ "page:view" → lenis.start()
```

**關鍵觀念**：Swup 本身不知道任何動畫元件。它只負責換 DOM；**Alpine 監聽 DOM 變化**，自動幫被移除的元件呼叫 `destroy()`，幫新插入的元件呼叫 `init()`。所以每個元件只要寫好自己的 `init / destroy`，換頁就不會殘留。這也是原站做得不夠好的地方（見第 9 節）。

## 3. 開場 loader（每個分頁階段只播一次）

`sessionStorage.loadingPlayed` 決定要不要播。播放時：

| 時間 | 事件 |
|---|---|
| 0s | `.c-loading__message` 加 `.is-show`：每個字 `transition-delay: calc(var(--index) * .1s)`，0.12s 由下浮上 |
| +1.8s | 整個 loader：GSAP `opacity 0 + blur(5px)`，1.6s，`power4.inOut` |
| 　↳ onStart | 加 `.is-loaded`（訊息文字 1.2s 模糊淡出）；800ms 後呼叫 `textWave()` |
| textWave | 主視覺第一段直書文案：每字 `translateX(20px) → 0`，0.2s，間隔 50ms（JS setTimeout 迴圈） |

已經看過的話：直接 `.is-hidden`，800ms 後一樣跑 `textWave()`，讓「文案逐字出現」每次都有。

> Frame Kit：`loader` 元件。文案逐字改成 CSS `--i` 延遲（和 loader 訊息同一套），並用 `FK.intro` 旗標＋事件，避免 hero 比 loader 晚初始化而錯過訊號。

## 4. 主視覺：三層時間的交叉淡化

Splide 設定：`type: 'fade'`、`interval: 6800`、`speed: 6000`、`easing: cubic-bezier(.68,-.6,.32,1.6)`。
一次換張其實疊了**三層**不同時間的 transition：

| 層 | 進場（變 is-active） | 退場 |
|---|---|---|
| slide 本身（Splide） | opacity 6s，back 曲線 | 同左 |
| 圖片框 `.slide-image` | opacity .6s，延遲 .6s | opacity 1.2s，延遲 .8s |
| 圖片 `img` | blur 5px → 0，.8s，**延遲 2.6s** | blur 0 → 5px，1s |

**為什麼透明度用會「超出範圍」的 back 曲線？** 透明度只能在 0–1 之間，曲線跑到負值或大於 1 的部分會被夾住。結果是：新圖前段「卡在 0」、舊圖前段「卡在 1」，中間才快速交換——比 linear 更像「換幕」，而不是兩張圖糊在一起。（實驗室第 11 格可以並排比較。）

換張時同時發生：
- 右下裝飾每次 `rotate += 45°`（0.5s ease-in-out）；8 瓣圖形轉 45° 剛好對齊，看起來在「喀一聲」轉格。
- 直書文案：`data-index` 換成新序號，CSS 讓對應那段淡入（.8s，延遲 .8s），**1.6s 後**再逐字重播。
- 左側導覽（Product / Magazine / Works）：目前那一項被手寫圈圈起來。

## 5. 換頁轉場（frame）

### DOM
`.l-overlay` 固定在最上層，裡面 4 條邊（上、右、下、左），每條 8px 粗、用 grid 切成 **10 格**，共 40 個空 `div`；右下角一顆轉圈的裝飾。

### out（舊頁離開）— 全部從同一時間點 `"<"` 開始

| 動作 | 數值 |
|---|---|
| 舊內容 | `opacity 0, y -16, blur(4px)`，0.4s `power1.out` |
| 裝飾 | 淡入 0.3s，並開始 `rotation 360` 無限轉（2s/圈） |
| 上邊 10 格 | `y -8 → 0`、淡入，0.2s，`stagger .05`（左→右） |
| 右邊 10 格 | `x 8 → 0`，stagger .05（上→下） |
| 下邊 10 格 | `y 8 → 0`，stagger `{ each: .05, from: 'end' }`（右→左） |
| 左邊 10 格 | `x -8 → 0`，stagger `from: 'end'`（下→上） |

四條邊同時開始，但下、左兩條用 `from: 'end'` 倒著跑 → 看起來是一圈**順時針**點亮。每條邊 0.2 + 0.05×9 = **0.65s**。

### in（新頁進來）— delay 0.1s

| 動作 | 數值 |
|---|---|
| 裝飾 | 淡出 0.3s，結束時 kill 轉圈 tween |
| 四條邊 | 上 `yPercent -100`、右 `xPercent 100`、下 `yPercent 100`、左 `xPercent -100`，0.6s `power3.inOut` |

### 頁名（`name` 元件）— 和 in 同時開始
1. 頁名大字在畫面中段、`scale: 1.25`，每字 `opacity 0, y 20 → 0`：0.12s、`stagger .1`、`power4.out`。
2. 全部出現後 **300ms** 加 `.is-end`：標題用 CSS transition 移到右上、`scale 1`（1.2s `--ease-base`）。
3. 緊鄰的下一個元素（`.c-page-name + *`）延遲 0.8s 才淡入（0.4s）。

> 實驗室頁的時間軸圖就是這一段，數字直接讀 `FK.T`。

## 6. 捲動類

| 元件 | 觸發 | 效果 |
|---|---|---|
| `bg` | ScrollTrigger `start: top 65%`、`end: bottom 40%` | 區塊和 header 同時 `data-theme="dark"`；CSS 變數 `--bg / --main / --line` 整組換掉 |
| `fadeinY` | IO threshold .1 | `translateY(40px) blur(2px) opacity 0` → 原位，**2.4s** `cubic-bezier(.25,1,.5,1)` |
| `zoom` | IO .1 | `@keyframes zoomZ`：scale 1 → 1.03，1.2s ease-in |
| `border` | IO threshold **1** | 線條 `width: 0 → 100%`，1.2s `--ease-base` |
| `parallax` | ScrollTrigger `scrub: 1` | `y: 0 → data-parallax`（預設 -50px，手機 ×1.2） |
| `parallaxIntro` | 同上＋ `once` 的 `toggleClass` | 視差＋圖片 `blur(10px) → 0` |
| `introTextWave` | IO .4 | 標題每字 `translateY(20px) → 0`，0.3s，間隔 100ms |
| `workList` | IO .1 | 作品標籤被手寫圈圈起來 |

**換色的關鍵**是「顏色全部走變數」：

```css
:root            { --bg: #fff;    --main: #20456b; }
[data-theme=dark]{ --bg: #20456b; --main: #fff; }
.p-top-magazine  { background-color: var(--bg); transition: .3s; }
```

JS 只改一個屬性，裡面所有文字、線、按鈕、箭頭圖示一起變。header 也加同一個屬性，所以導覽列會跟著那一區變深。

## 7. Hover 與小動畫

### 手寫圈（站名導覽、作品標籤、頁尾）
每個連結裡藏一個手繪橢圓 SVG：`stroke-dasharray="200" stroke-dashoffset="200"`，平常 `path { display: none }`；hover 時 `display: block` 並套 `@keyframes dash-animation`（offset 200 → 0，0.6s）。`display` 從 none 變 block 會讓動畫重新開始，所以**每次 hover 都重畫一次**。

> Frame Kit：path 加 `pathLength="1"`，dasharray / offset 寫 1 就好，不必量路徑長度；把 animation 只掛在 `:hover`，一樣每次重播。

### 文字波浪（`.c-wave-item`）
不複製 DOM，用 **text-shadow 當兩份拷貝**：

```css
.c-wave-item { color: transparent; overflow-y: hidden; line-height: 1.1;
  text-shadow: 0 -1.5em 0 var(--main), 0 0 0 var(--main);
  transition: text-shadow .15s ease calc(var(--index) * .05s); }
.c-wave-wrapper:hover .c-wave-item {
  text-shadow: 0 0 0 var(--main), 0 1.5em 0 var(--main); }
```

文字本體透明；上方藏一份、原位一份，hover 時兩份一起往下移 1.5em，每字延遲 50ms → 一排字依序「滾」過去。

### 箭頭輸送帶「( → )」
`::before` / `::after` 各一個箭頭圖示。hover：一個用 `hover-arrowRight` 往右飛出，另一個用 `hover-arrowLeft` 從左邊滑進來。

### 里程表換字（期刊輪播）
日期、期數、名稱的 `span` 套 `@keyframes slideForward`：

```css
@keyframes slideForward { 0% { translate: 0 } 50% { translate: -100% }
                          50.1% { translate: 100% } 100% { translate: 0 } }
```

前半段滑出、50.1% 瞬間移到另一側、後半段滑回來；JS 在中途換掉文字 → 像里程表翻字。往前、往後各一組（橫向、直向共四組）。Splide 用 `sync()` 把封面輪播和文字輪播綁在一起。

## 8. Easing 與時間 token

`:root` 裡定義了 25 條 Penner 曲線（`--ease-in-sine` … `--ease-in-out-back`），但真正大量使用的只有一條：

```css
--ease-base: cubic-bezier(.71, -.02, .27, 1.04);
```

很重的 in-out，頭尾各有一點點低於 0 / 高於 1 → 起步和停下時都有極小的「預備／回彈」。線條延伸、標題位移、手寫圈、loader 都用它。

常見時間：0.12s（逐字）、0.3s（hover、轉場小件）、0.6s（手寫圈、邊框退場）、0.8s／1.2s（淡入、線、標題移動）、2.4s（捲動淡入）、6s（主視覺）。

## 9. 原站的問題 → Frame Kit 的修法

| 原站 | 問題 | Frame Kit |
|---|---|---|
| `parallax`／`parallaxIntro` 的 `Y.create()` 回傳值沒存，`destroy()` 裡 `this.stInstance` 永遠是 null | 每次 Swup 換頁，舊的 ScrollTrigger 都沒被清掉，越換越多 | `gsap.context()` 包住，`destroy()` 一行 `ctx.revert()`；實測換 4 次頁，數量維持 2 / 1 / 2 / 0 |
| `parallax` 綁了 `window` 的 scroll / resize，從沒移除；每幀對每個元素 `getBoundingClientRect()` | 監聽器累積、強制排版 | 移除，交給 ScrollTrigger |
| `border`、`fadeinY`、`zoom`、`workList` 都 `document.querySelectorAll(...)` 全頁查 | 首頁有 10 個 `x-data="border"`，每條線被觀察 10 次；observer 在迴圈裡被覆寫，destroy 只關到最後一個 | 合併成一個 `reveal` 元件，只查 `this.$el` 底下；同 threshold 共用一個 IntersectionObserver |
| `@keyframes zoomZ` 寫成 `fillter: blur(...)` | 拼錯字，模糊從來沒生效 | 修正 |
| `mql` store 有讀 `prefers-reduced-motion`，但沒有任何地方使用；CSS 也沒有 | 對動暈使用者不友善 | CSS 全域降級；JS 跳過 loader、轉場、視差、自動輪播 |
| 主視覺自動輪播沒有暫停鈕 | 不符合 WCAG 2.2.2 | 加「暫停 / 播放」 |
| 文案逐字：`introTextWave`、`textWave`、主視覺換張都用 `setTimeout` 迴圈寫 inline style | 和 loader 的 CSS `--index` 寫法不一致；難以取消 | 統一用 `splitChars()` + CSS `--i` 延遲 |
| 期刊換字在 150ms 換文字，但動畫中點是 280ms | 字還在畫面上就被換掉 | 在 `dur / 2` 換 |
| 線條動 `width` / `height` | 會觸發排版 | 改用 `scale` + `transform-origin` |
| 轉場的 40 個 div 手寫在 HTML | 冗長 | JS 產生 |
| `#mousestorker` 有 DOM 沒有 JS；`contact` 元件留著 `console.log("発火")` | 死碼 | 不搬 |
| 切字後每個字是一個 span | 螢幕閱讀器可能逐字念 | 整句放 `aria-label`，字 span `aria-hidden` |

做得好、值得照抄的地方：
- **Lenis ↔ ScrollTrigger 橋接**：`lenis.on('scroll', ScrollTrigger.update)` + `gsap.ticker.add(t => lenis.raf(t * 1000))` + `lagSmoothing(0)`。全站只有 GSAP 一個 rAF。
- **換頁時 `lenis.stop()`，進新頁再 `start()`**，轉場期間使用者不能捲。
- **主題色全走變數**，JS 只改 `data-theme`。
- 用 `ft.raw()` 把 GSAP timeline 從 Alpine 的 reactive Proxy 裡拿出來（Frame Kit 更進一步：實例一律放 closure）。

## 10. 可借用的原理

> 這一節是給「原創模式」用的：借的是**意圖與結構**，換掉的是**形狀、方向、節奏、觸發、素材**。每張卡都用意圖命名，而不是效果名稱——這樣你在想自己的網站時，才會想到「我需要一場換頁儀式」，而不是「我需要四邊點亮」。

### 換頁是一場儀式
- **意圖**：把「等待下一頁載入」變成品牌時刻；同時遮住內容替換的瞬間。
- **原站做法**：四邊各 10 格、每格 0.2s、stagger 0.05s，下、左兩邊 `from: 'end'` → 順時針點亮；再 0.6s `power3.inOut` 一起退出畫面。總長約 1.4s。
- **可以換的變數**：包住畫面的形狀（四邊 → logo 輪廓、紙張、幕）、方向（順時針 → 依 logo 筆順）、節奏（階梯 → 連續）、遮罩上的小元素（旋轉裝飾 → 品牌符號）。
- **不適合**：常常切頁的網站（作品集瀏覽、電商）——每次 1.4s 會變成負擔，要縮到 0.6s 以內。
- **Atlas 技法**：換頁轉場、邊框點亮

### 標題先當主角，再退位
- **意圖**：先清楚告訴你「到了哪裡」，再把空間讓給內容。
- **原站做法**：頁名在畫面中段、放大 1.25 倍逐字出現（每字 0.1s），停 0.3s 後 1.2s 移到定位，下方內容延遲 0.8s 才淡入。
- **可以換的變數**：主角是什麼（頁名、一張圖、一個數字）、退到哪裡、退的方式。
- **不適合**：使用者是來找資訊的頁面（例：說明文件），延遲內容會惹人厭。
- **Atlas 技法**：頁名歸位

### 內容換情緒，環境跟著換
- **意圖**：區塊的氛圍改變時，連 header 都一起換色，讓整個畫面進入另一個「房間」。
- **原站做法**：ScrollTrigger `top 65%` 到 `bottom 40%` 時加 `data-theme="dark"` 到區塊與 header；所有顏色走 CSS 變數，0.3s 過渡。
- **可以換的變數**：換的是什麼（顏色、字重、背景紋理、聲音）、觸發線位置、過渡長短。
- **不適合**：每個區塊都換（失去意義）；對比不足的配色。
- **Atlas 技法**：區塊換色

### 用曲線夾出停頓
- **意圖**：交叉淡化時不要兩張圖糊在一起，而是「舊的停一下、快速交換、新的停一下」，像換幕。
- **原站做法**：opacity 用會超出 0–1 的 back 曲線（`cubic-bezier(.68,-.6,.32,1.6)`），超出的部分被夾住，自然產生前後的停頓；圖片模糊對焦再延遲 2.6s。
- **可以換的變數**：曲線的超出量（決定停頓長短）、疊加的第二層效果（對焦、縮放、位移）。
- **不適合**：需要快速切換的輪播。
- **Atlas 技法**：交叉淡化、back 曲線夾住

### 手繪的痕跡
- **意圖**：在幾何排版裡加一點人味；「被圈起來」＝「這是重點／你在這裡」。
- **原站做法**：手繪橢圓 SVG，`stroke-dashoffset` 從滿到 0，0.6s；hover 時每次重畫。
- **可以換的變數**：筆觸（圈、底線、勾、星號、箭頭）、畫的速度、出現時機（hover、捲到、目前頁）。
- **不適合**：嚴肅、精密感的品牌（改用直線底線）。
- **Atlas 技法**：手寫圈

### 翻字的方向感
- **意圖**：「下一期／上一期」不只換內容，還用方向告訴你往哪走。
- **原站做法**：keyframes 在 50% 滑出、50.1% 瞬移到另一側、100% 滑回；在中點換文字。往前、往後各一組。
- **可以換的變數**：方向軸（橫、直）、滑動距離、是否加模糊。
- **不適合**：文字很長時（滑動讀不到）。
- **Atlas 技法**：里程表換字

### 元件自己收拾
- **意圖**：換頁不重載的網站，每個動畫元件都要能「進場時建立、離場時清乾淨」，否則越用越慢。
- **原站做法**：Swup 只換 `#swup`，Alpine 自動 init / destroy；但原站的 destroy 沒清 ScrollTrigger。kit 用 `gsap.context()` + `ctx.revert()`。
- **可以換的變數**：框架（Alpine、Vue、React、Web Components）——原理一樣。
- **不適合**：——（換頁不重載就一定要做）
- **Atlas 技法**：換頁轉場

## 11. Frame Kit 用法

### 檔案

```
frame-kit/
├─ index.html / lab.html / about.html   示範三頁（換頁看轉場）
├─ css/tokens.css      曲線、時間、主題變數、reduced-motion
├─ css/motion.css      所有動畫樣式（data-fx、切字、手寫圈、箭頭、里程表、loader、frame、頁名）
├─ css/demo.css        示範版面
├─ js/core.js          FK：T（時間表）、splitChars、inView、replay、session、intro
├─ js/transition.js    FK.transition.out() / in() / preview()
├─ js/router.js        迷你 Swup（約 70 行，看懂 Swup 在做什麼用）
├─ js/components.js    Alpine store + 元件：header / reveal / theme / parallax / loader / hero / odometer / pageName
└─ js/lab.js           實驗室頁
```

載入順序：GSAP → ScrollTrigger → Lenis → core → transition → router → components → lab → **Alpine 最後**（全部 `defer`，元件在 `alpine:init` 裡註冊）。

### HTML 屬性一覽

```html
<!-- 每頁內容根節點：換頁只換它 -->
<main id="swup" x-data="reveal"> … </main>

<!-- 捲動進場（可組合，用空白分隔） -->
<div data-fx="rise">…</div>           <!-- 模糊上浮 2.4s -->
<div data-fx="zoom">…</div>           <!-- 放大淡入 -->
<div data-fx="focus">…</div>          <!-- 模糊對焦 -->
<li  data-fx="line" data-line="bottom">…</li>  <!-- top（預設）/ bottom / left -->
<div data-fx="rise" data-threshold=".4">…</div>

<!-- 切字 -->
<h2 data-split="reveal" data-auto>…</h2>        <!-- 捲到時逐字浮上 -->
<p  data-split="reveal right">…</p>             <!-- 由右滑入（交給元件觸發） -->
<span data-split="wave">Top</span>              <!-- hover 波浪 -->
<!-- 調整：style="--ch-stagger:50ms; --ch-dur:.2s; --ch-delay:.3s" -->

<!-- 手寫圈：hover 重畫；加 data-fx="draw" 捲到時自動畫；.is-current 常駐 -->
<span class="fx-draw"><span>Web</span>
  <svg class="fx-draw__svg" viewBox="0 0 100 40" preserveAspectRatio="none"><use href="#loop"/></svg></span>

<!-- 主題區塊（header 加 data-theme-follow 就會跟著變） -->
<section x-data="theme" data-theme="light">…</section>

<!-- 視差 -->
<figure x-data="parallax" data-parallax="-60">…</figure>

<!-- 頁名＋緊接著的內容 -->
<header class="page-name" x-data="pageName"><h1 class="page-name__title">關於</h1></header>
<div>這塊會等頁名歸位後才淡入</div>
```

### 接上真正的 Swup

```js
import Swup from 'swup';
import SwupJsPlugin from '@swup/js-plugin';

const swup = new Swup({
  containers: ['#swup'],
  plugins: [new SwupJsPlugin({ animations: [{
    from: '(.*)', to: '(.*)',
    out: async () => { await FK.transition.out(document.querySelector('#swup')); },
    in:  async () => { await FK.transition.in(); },
  }] })],
});
swup.hooks.on('visit:start', () => FK.runtime.lenis?.stop());
swup.hooks.on('page:view',   () => { FK.runtime.lenis?.start(); ScrollTrigger.refresh(); });
```

拿掉 `js/router.js` 就好，元件完全不用改——這就是「轉場」和「換頁工具」分開寫的好處。

### 常見坑
- **換頁後新頁的 `<script>` 不會執行**。頁面專屬邏輯也要寫成 Alpine 元件，且每頁都載入。
- **Lenis 在 `stop()` 狀態下 `scrollTo()` 會被忽略**，要加 `{ force: true }`。
- 不要把 GSAP / ScrollTrigger / Lenis / DOM 節點放進 Alpine 的 reactive 資料，放 closure 或用 `Alpine.raw()`。
- `writing-mode: vertical-rl` 時，flex 的 `row` 是**由上而下**；要讓兩行直書並排，用 `flex-direction: column`。
- SVG `<use>` 引用的 path 在 shadow tree 裡，CSS 選不到；把 `stroke-*` 寫在外層 `<svg>`，靠繼承傳進去。

## 12. 學習路線

1. **先玩實驗室頁**：12 格每格都是一個零件，對照 `motion.css` 找到對應那段。
2. **改 `FK.T`**：把 `seg.each` 改成 0.1、`in.edges` 改成 1.2，重新整理後看實驗室的時間軸圖和實際轉場一起變。
3. **自己做一條新的轉場**：只改 `transition.js` 的 `out / in`，例如四邊改成從中心向兩側點亮（`stagger: { from: 'center' }`）。
4. **寫一個新元件**：照 `parallax` 的模式（closure 裡放 `ctx`，destroy 裡 `revert()`），做一個捲動時旋轉的裝飾。
5. **換成真的 Swup**：照第 11 節替換 router，確認換頁 10 次後 `ScrollTrigger.getAll().length` 不會增加。

## 13. 檔案

- 示範與原始碼：`frame-kit/`
- 原站：https://veryman.jp/
