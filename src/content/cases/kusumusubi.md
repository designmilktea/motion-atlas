---
site: "kusumusubi.jp"
url: "https://kusumusubi.jp/"
title: "每個元素自己寫 delay"
date: 2026-12-15
builtWith: "STUDIO（無程式碼）"
architecture: "宣告式進場"
kitName: "Appear Kit"
tags: ["CSS transition", "IntersectionObserver", "Web Animations API", "dialog", "Custom Elements", "individual transforms", "@property"]
techniques: ["揭幕色塊", "Ken Burns", "模糊對焦", "延遲階梯", "進場與 hover 時間分離", "無限跑馬燈", "dialog 選單過渡", "淡入輪播"]
stats:
  - { label: "easing", value: "4" }
  - { label: "keyframes", value: "0" }
  - { label: "appear 規則", value: "89" }
snippet: |
  <h2 data-appear="fade">標題</h2>
  <p data-appear="up" style="--a-delay:.8s">段落</p>
  <figure>
    <img src="photo.jpg" alt="">
    <div class="curtain" data-appear="curtain"></div>
  </figure>
---
> 分析日期：2026-12-15。方法：實際載入網站（1440×900 與手機寬），下載 HTML，拆出內嵌的 runtime（約 52 KB）與 15 段 `<style>`（約 76 KB），逐條對照。
> 本資料夾的程式與 SVG 插畫全部重寫，品牌「MUSUBI LAB」為虛構示範。

## 0. 一句話結論

STUDIO 製作的飯糰店網站。沒有任何 @keyframes：全站進場靠 .appear class 加 transition-delay 排節奏，用與背景同色的色塊做揭幕。

這站是用 **STUDIO**（日本的無程式碼網站建置工具，`<meta name="generator" content="Studio.Design.HRC">`）做的。
**沒有 GSAP、沒有 Canvas，也沒有任何一支 `@keyframes`**。整站動畫由 STUDIO runtime 的 4 個元件組成：

| 元件 | 負責 | 技術 |
|---|---|---|
| **appear** | 所有進場動畫（89 條規則） | `.appear` class ＋ IntersectionObserver ＋ CSS transition |
| **sd-carousel** | 首屏與 Concept 區輪播 | Custom Element，複製 7 張 slide 的視窗，換圖時重跑 appear |
| **sd-loop-box** | 頂部「KUSUMUSUBI」跑馬燈 | Custom Element ＋ Web Animations API |
| **modal** | 手機選單 | 原生 `<dialog>` ＋ inline style 過渡 |

設計上的個性來自三件事：**慢**（0.8–1s、easeInOutSine）、**延遲階梯**（0 / .4 / .8 / 1.2 / 1.4s）、**與背景同色的揭幕色塊**。

## 1. 核心：appear 系統怎麼運作

### 1.1 CSS：「起始狀態」和「進場用的 transition」寫在同一條規則

STUDIO 在編輯器裡設定的進場效果，輸出成這樣的 CSS：

```css
/* 起始狀態 + 這次進場的時間軸 */
._c39.appear {
  opacity: 0; translate: 0px 20px;
  transition-delay: 400ms; transition-duration: 800ms;
  transition-timing-function: cubic-bezier(.445,.05,.55,.95);
}
/* 正常狀態（最終狀態）寫在元素本身或 utility class */
._c39 { width: 75%; height: 450px; }
```

HTML 一開始就帶著 `class="... appear"`，所以首次繪製時元素就處於起始狀態，不會閃一下。

### 1.2 JS：拿掉 `.appear` 前，先把它的 transition「借」到 inline style

runtime 的關鍵函式（還原後）：

```js
const io = new IntersectionObserver((entries, obs) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    const t = pickTransition(getComputedStyle(e.target)); // 讀出 .appear 狀態下的 transition-*
    play(e.target, t);
    obs.unobserve(e.target);                              // 只播一次
  }
});

function play(el, transition) {
  const saved = el.getAttribute('style');
  Object.assign(el.style, transition);           // 1. 把進場的 duration/delay/easing 寫成 inline
  el.classList.replace('appear', 'appear-active'); // 2. 拿掉起始狀態 → 開始過渡
  getComputedStyle(el).transitionDuration;       // 3. 強制計算樣式，讓過渡「定案」
  saved === null ? el.removeAttribute('style') : el.setAttribute('style', saved); // 4. 立刻還原
  requestAnimationFrame(() => el.classList.remove('appear-active'));
}
```

**為什麼要這麼繞？** transition 是看「變化後」的樣式決定用哪組時間。如果直接把 `.appear` 拿掉，元素會用自己平常的 transition（例如 hover 用的 0.3s），進場就不是設計師設定的 0.8s。
借到 inline → 開始過渡 → 立刻還原：已經開始的過渡不會被改掉，之後的 hover 又能用回元素自己的時間。

> 本 kit 的重構版：改成在進場期間掛一個 `.is-entering` class，時間到再拿掉。效果相同，不需要讀寫 inline style（`js/appear.js`，約 60 行）。

### 1.3 用獨立 transform 屬性

全站用 `translate:` / `scale:`，而不是 `transform:`。好處是進場的 `translate` 和 hover 的 `scale` 可以同時存在、互不覆蓋。

## 2. 原站實際用到的進場配方

從 89 條 `.appear` 規則歸納：

| 配方 | 起始狀態 | 時長 / 延遲 / 曲線 | 用在 |
|---|---|---|---|
| 淡入 | `opacity:0` | .8s / .4s / easeInOutSine | 標題、段落（最多） |
| 淡入上移 | `opacity:0; translate:0 20px` | .8s / .4s | 圖片外框 |
| 下落 | `opacity:0; translate:0 -10px` | .6s / **1.4s** | 首屏直書標語 |
| **揭幕色塊** | `scale:1 1`（最終 `scale:1 0; origin:top`） | .8s / .4s | 每張大圖都有 |
| **Ken Burns** | `scale:1.07` | **4s / linear** | 輪播圖 |
| **模糊對焦** | `opacity:0; filter:blur(20px); mix-blend-mode:overlay` | 1s / .8s / ease-in-out | 開幕日期疊字 |
| 輪播換圖淡入 | `opacity:0` | 1s / 0 | 輪播 slide 外層 |
| 選單白幕 | `scale:1 1` → `1 0` | .4s / .8s | 左側面板 |

**揭幕色塊**是這站最有辨識度的手法：在圖片上放一塊**與頁面底色相同**（`#faf9f5`）的 div，起始 `scale:1 1` 蓋滿，最終 `scale:1 0`、`transform-origin: top center` → 色塊往上收，圖片由下而上露出。圖片外框同時淡入＋上移 20px，兩者用同樣的 .4s 延遲、.8s 時長，看起來是一個動作。

### Easing 只有 4 種

| 名稱 | 值 | 用途 |
|---|---|---|
| easeInOutSine | `cubic-bezier(.445,.05,.55,.95)` | 幾乎所有進場 |
| linear | — | Ken Burns（要等速才不會在換圖時頓一下） |
| ease-in-out | — | 模糊對焦、hover 放大 |
| STUDIO 預設 | `cubic-bezier(.4,.4,0,1)` | modal、選單、背景色 |

## 3. 首屏編排（PC，1440×900）

完全沒有時間軸程式：每個元素寫自己的 `transition-delay`，載入時一起進入視窗、各自出發。

```
0.0s ┃ 輪播第一張 opacity 0→1 (1s) ＋ 圖片 scale 1.07→1 (4s linear)
0.4s ┃ 首屏外框淡入 (.8s)
0.8s ┃ 頂部 KUSUMUSUBI 跑馬燈淡入 (.8s)
     ┃ 左側白幕 scaleY 1→0 (.4s)          ← 露出左側面板
1.2s ┃ 左側面板內容淡入 (1s，mix-blend-mode: multiply)
     ┃ 「KUSU 玖珠」說明文字淡入 (.8s)
1.4s ┃ 直書標語「米屋がむすぶ…」淡入＋從 -10px 落下 (.6s)
```

版面：左 720px 固定面板（logo、直排選單）＋右 720px 捲動欄；跑馬燈 `position: fixed` 橫跨兩欄。手機版左面板收進 `<dialog>` 選單。

## 4. 元件拆解

### 4.1 sd-carousel：「動畫」其實是 appear 做的

```html
<sd-carousel data-animate-duration="1" data-interval-duration="4000" data-autoplay data-max-length="7">
```

- `animate-duration="1"`：滑動只有 **1ms**，等於瞬間換。
- 每次換圖，runtime 把新 slide 裡的元素重新掛上 `.appear`（函式 `K()`），交給 appear 系統重跑：
  外層 `opacity 0→1`（1s）＋內層圖片 `scale 1.07→1`（4s linear）。
- **4s 縮放 = 4s 換圖間隔** → 畫面永遠在微微動，沒有靜止的瞬間。
- 無限循環：DOM 裡只保留以目前張為中心的 7 張複製品，前進時刪掉頭、補上尾。
- 無障礙：非目前的複製品加 `aria-hidden` 與 `tabindex=-1`；自動播放時 `aria-live="off"`，暫停時改成 `"polite"`。

### 4.2 sd-loop-box：Web Animations API 跑馬燈

```js
// 每次只移動「第一個項目的寬度」
const a = track.animate(
  [{ transform: 'translateX(0)' }, { transform: `translateX(-${firstItemWidth}px)` }],
  { duration: firstItemWidth / speed * 1000, easing: 'linear', fill: 'forwards' });
a.onfinish = () => { moveFirstItemToEnd(); track.style.transform = 'translateX(0)'; a.cancel(); next(); };
```

- 項目寬度不同也能無縫循環（每段重新量）。
- 自動複製項目，直到填滿容器。
- hover 暫停、`prefers-reduced-motion` 暫停、`gap` 變化時重算。

### 4.3 modal：`<dialog>` ＋ 起始值存在 data 屬性

```html
<dialog data-modal-transition-base='{"opacity":0,"transform":"translateY(-100px)"}'>
```

- 開：container 設成起始值 → `showModal()` → 下一個 frame 改成 `opacity:1; transform:none`（CSS transition .4s）→ 對 dialog 內部重跑 appear（選單內容依自己的 delay 進場）。
- 關：反向設回起始值 → 等 `transitionend` → `dialog.close()` → 把內部 appear 重設，下次再播。
- Esc（`cancel` 事件）、點背景、點內部連結都會走同一個關閉動畫。

### 4.4 Hover

| 元素 | 效果 |
|---|---|
| 新聞卡 | 圖片 `scale:1.1`，.3s ease-in-out（外層 overflow hidden） |
| 按鈕 | 背景與文字黑白反轉，`border` 同步變色 |
| 次要連結 | `opacity:.6` |
| 回到頂部 | `translate:0 5px` |

另外 STUDIO 用 `@property` 註冊 `--g-angle`、`--g-color-0…` 等變數，讓**漸層背景也能 transition**（一般 `background-image` 無法過渡）。

## 5. 原站做得好的地方，與可以改進的地方

**值得學**
1. 起始狀態直接寫在 HTML 的 class 上 → 首次繪製就正確，不會閃。
2. 進場時間和 hover 時間分離（§1.2 的技巧）。
3. 輪播不寫轉場動畫，而是重用 appear → 一套機制、到處通用。
4. Ken Burns 時長 = 換圖間隔。
5. 跑馬燈與 modal 有處理 reduced-motion、focus 與 aria。

**可以改進（本 kit 的作法）**

| 原站 | 問題 | 本 kit |
|---|---|---|
| inline style 借用 transition | 會短暫覆寫使用者自己的 inline style | `.is-entering` class（`js/appear.js`） |
| appear 進場不理 `prefers-reduced-motion` | 只關了 `scroll-behavior` | 直接顯示最終狀態（`css/appear.css` 末段） |
| 輪播新圖從背景色淡入 | 換圖瞬間會看到底色 | 新圖疊在舊圖上淡入（真正的 crossfade） |
| 分頁切走時輪播仍計時 | 切回來可能連跳 | `visibilitychange` 時暫停 |
| 跑馬燈 hover 硬停 | 突兀 | `playbackRate` 平滑降到 0.15 |
| IntersectionObserver 預設 rootMargin | 元素露出 1px 就播，底部的動畫常常沒被看到就播完 | 觸發線往上提 10% |
| 每個元素一條 `._cN.appear` 規則 | 89 條，難維護 | 5 個 preset ＋ `--a-delay / --a-dur / --a-ease` |

## 6. 可借用的原理

> 這一節是給「原創模式」用的：借的是**意圖與結構**，換掉的是**形狀、方向、節奏、觸發、素材**。每張卡都用意圖命名，而不是效果名稱——這樣你在想自己的網站時，才會想到「我需要一場換頁儀式」，而不是「我需要四邊點亮」。

### 與底色同色的幕
- **意圖**：像拉開窗簾、掀開一張紙——圖片不是「出現」，而是「被揭開」。
- **原站做法**：圖片上蓋一塊和頁面底色相同的 div，`scale: 1 1 → 1 0`、`transform-origin: top`，0.8s、延遲 0.4s；外框同時淡入上移 20px。
- **可以換的變數**：收起方向、幕的顏色（底色＝隱形，品牌色＝存在感強）、形狀（斜切、圓角、多片）。
- **不適合**：圖片很小或很多時（一整排同時揭幕會很吵，改用階梯延遲或只用在主圖）。
- **Atlas 技法**：揭幕色塊

### 慢與階梯做出呼吸
- **意圖**：安靜、從容、有時間感；整頁像慢慢醒過來。
- **原站做法**：幾乎所有進場 0.8–1s、easeInOutSine；延遲固定在 0 / .4 / .8 / 1.2 / 1.4s 幾個階梯。
- **可以換的變數**：階梯間隔、曲線（Sine 柔和、Expo 俐落）、元素出場順序（由大到小、由左到右、依閱讀順序）。
- **不適合**：工具型、資訊密集的網站（使用者等不及）。
- **Atlas 技法**：延遲階梯

### 畫面永遠不靜止
- **意圖**：輪播圖在等待時也有微微的生命感，換圖時沒有「停一下」。
- **原站做法**：圖片 `scale 1.07 → 1`，4s linear，剛好等於換圖間隔。
- **可以換的變數**：動的方式（縮放、平移、對焦）、幅度；關鍵是**時長＝間隔、曲線 linear**。
- **不適合**：產品細節需要看清楚的圖。
- **Atlas 技法**：Ken Burns

### 進場可以慢、互動必須快
- **意圖**：進場是表演（0.8s），hover 是回應（0.3s）——兩者不能共用一組 transition。
- **原站做法**：進場時暫時借用進場用的 transition，開始後立刻還原；kit 改用 `.is-entering` class。
- **可以換的變數**：——（這是一條原則，幾乎都要做）
- **不適合**：——
- **Atlas 技法**：進場與 hover 時間分離

### 同一套進場到處重用
- **意圖**：一致感來自「只有一套機制」——輪播換圖、選單打開，都重跑同一個 appear。
- **原站做法**：輪播的滑動只有 1ms，視覺上的轉場全交給 appear；dialog 打開時重跑內部的 appear。
- **可以換的變數**：機制本身（CSS class、WAAPI、GSAP）。
- **不適合**：——
- **Atlas 技法**：淡入輪播、dialog 選單過渡

### 減速而不是急停
- **意圖**：跑馬燈 hover 時讓人看清楚，但不要突兀。
- **原站做法**：原站硬停；kit 用 `playbackRate` 平滑降到 0.15。
- **可以換的變數**：減速的目標速度與時間。
- **不適合**：——
- **Atlas 技法**：無限跑馬燈

## 7. 怎麼用這個 kit

```html
<link rel="stylesheet" href="css/appear.css">

<h2 data-appear="fade">標題</h2>
<p data-appear="up" style="--a-delay:var(--d2)">晚一點出現的段落</p>

<figure style="position:relative;overflow:hidden">
  <img src="photo.jpg" alt="">
  <div class="curtain" data-appear="curtain"></div>          <!-- 往上收 -->
</figure>

<ul data-stagger>
  <li data-appear="up" style="--i:0">…</li>
  <li data-appear="up" style="--i:1">…</li>
</ul>

<script type="module">
  import { observe } from './js/appear.js';
  observe();
</script>
```

| 想要 | 寫法 |
|---|---|
| 換延遲 | `style="--a-delay:1.2s"` 或 `var(--d0…d4)` |
| 換時長 / 曲線 | `--a-dur` / `--a-ease` |
| 組合 | `data-appear="up blur"` |
| 揭幕方向 | `.curtain[data-dir="down|left|right"]` |
| 自己控制何時播 | 祖先加 `data-appear-manual`，再呼叫 `play()` / `replay()` |

## 8. 學習路線

1. 開示範頁，按「重播首屏」，對照首屏編排時間軸。
2. 讀 `css/appear.css`（約 80 行）：起始狀態、`.is-entering`、curtain。
3. 讀 `js/appear.js`（約 60 行），再回頭看 §1.2 原站的 inline 借用法，比較兩者。
4. 讀 `js/components.js`：輪播、跑馬燈、modal 都只是「在對的時候呼叫 reset / play」。
5. 練習：
   - 在 DevTools 的新聞卡上，比較進場中和進場後的 `transition`，驗證兩組時間軸會切換。
   - 加一個 `data-appear="clip"` preset：`clip-path: inset(0 0 100% 0)` → `inset(0)`。
   - 用 CSS `@starting-style` ＋ `transition-behavior: allow-discrete` 改寫 modal，拿掉 JS 的 rAF。

## 9. 檔案

```
kusu-kit/
├─ index.html        示範頁（左固定＋右捲動版面、6 個章節、dialog 選單）
├─ css/appear.css    引擎：easing / 延遲階梯 / presets / curtain / reduced-motion
├─ css/demo.css      示範頁版面
├─ js/appear.js      play / reset / replay / observe
├─ js/components.js  carousel / marquee / modal
├─ js/main.js        SVG 場景、首屏時間軸（從 DOM 讀出）、預設示範
└─ 動畫拆解筆記.md
```

本機預覽：`python3 -m http.server 5179 --directory kusu-kit`
