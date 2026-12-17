---
site: "fumino.b-rave.tokyo"
url: "https://fumino.b-rave.tokyo/"
title: "沒有中間值的動態，就是手作感"
date: 2026-12-17
builtWith: "WordPress · GSAP · Draggable · Swiper · Locomotive Scroll"
architecture: "逐格節拍（兩種時鐘）"
kitName: "Flip Kit"
tags: ["GSAP", "Draggable", "InertiaPlugin", "Swiper", "CSS steps()", "mask-size", "IntersectionObserver", "CSS 變數"]
techniques: ["開場 loader", "換頁轉場", "兩種時鐘", "逐格跳動", "單一節拍器", "正拍反拍", "翻頁書", "延遲階梯", "裝飾晚半拍", "遮罩彈開", "延後常駐循環", "拼貼亂數閃現", "同步輪播", "可甩貼紙"]
stats:
  - { label: "easing", value: "4" }
  - { label: "keyframes", value: "4" }
  - { label: "逐格時間軸", value: "≈20" }
snippet: |
  // 原站：每個裝飾一條「零秒補間」時間軸，全頁 20 多條，其實都同步
  gsap.timeline({ repeat: -1 })
    .to(star, { rotateZ: -45, duration: 0 }).to({}, { delay: .25 })
    .to(star, { rotateZ: 0,   duration: 0 }).to({}, { delay: .25 });

  // Kit：一個節拍器切 <html data-beat>，姿勢交給 CSS
  :root[data-beat="1"] .flip-rot { rotate: var(--to, 45deg); }
---
> 分析日期：2026-12-17。方法：下載首頁 HTML（70 KB）、`style.min.css`（187 KB）、`module.min.css`（18 KB）、`module.min.js`（335 KB，函式庫）、`script.min.js`（18 KB，站方自己的程式，格式化後 680 行），在 1440×900 與 375×812 實際捲完整頁並截圖。
> 原站是一位藝人的官方網站（WordPress 自製佈景）。示範網站「Tapé Tapé 膠帶屋」是虛構的紙膠帶店，插畫全部是原創 SVG，沒有使用原站的任何圖片、文案、字體、logo 或配色。

## 0. 一句話結論

進場用平滑的時鐘（.5s easeOutCubic，全站 78 次），常駐裝飾用逐格的時鐘：二十多個貼紙、星星每 .25s 直接跳到另一個姿勢，沒有補間，看起來像手翻的定格動畫。Kit 把二十多條同步的時間軸收成一個節拍器，在 `<html>` 上切 `data-beat`，每個裝飾的兩個姿勢寫在 CSS 裡。

**這是一個「逐格節拍」的網站：進場用平滑的時鐘，常駐裝飾用逐格的時鐘。** 進場一律 `.5s easeOutCubic`（全站 78 次），裝飾晚 .5s、勻速滑進來；進場演完之後，二十多個貼紙、星星、相片每 .25s **直接跳**到另一個姿勢再跳回來——沒有中間值，看起來像手翻的定格動畫。最搶眼的是頁尾：照片用 2 → 3 → 7 → 全部的節奏亂數閃現，logo 可以抓起來甩出畫面，甩出去會自己飛回來。

和 Atlas 前四篇的對照：

| | toyota-battery | kusumusubi | veryman | 婚禮邀請 | **這一篇** |
|---|---|---|---|---|---|
| 組織方式 | 命令式時間軸 | 宣告式進場 | 元件化生命週期 | 單一 ticker 場景驅動 | **逐格節拍（兩種時鐘）** |
| 動畫引擎 | CSS | CSS transition | GSAP + CSS | GSAP 補數字 + CSS 變數 | **CSS transition（進場）+ GSAP 零秒補間（常駐）** |
| 捲動 | 原生 | 原生 | Lenis | Lenis + 自算 progress | **Locomotive Scroll v4** |
| 最值得學 | 單一觸發多段編舞 | 進場與 hover 時間分離 | 換頁只換容器 | 捲動是播放頭 | **沒有中間值的動態＝手作感** |

## 1. 技術堆疊

| 層 | 用什麼 | 在這個站負責 |
|---|---|---|
| CMS | WordPress（自製佈景） | 輸出 HTML，`body` 上的 class 決定頁型 |
| 進場 | 2 個 IntersectionObserver + CSS transition | 加 `.is-intersection`，CSS 負責長相 |
| 常駐循環 | GSAP 3 `timeline({repeat:-1})` ×20 多條 | `duration: 0` 的補間 + `.25s` 空白延遲 |
| 拖曳 | GSAP Draggable + InertiaPlugin | 頁尾 logo 可甩、出界飛回 |
| 輪播 | Swiper（4 組） | 唱片三組手動同步；消息一組淡入 |
| 捲動 | Locomotive Scroll v4 | 平滑捲動；內層捲動框要手動 stop/start |
| 字體 | 4 套日文手寫／圓體 webfont | 手作感的另一半 |

`scan_motion.py` 統計：

| 項目 | 數量 |
|---|---|
| `@keyframes` | 4（`logoSwitch`、`metronome`、`photoSwitch`、Swiper 的 loading） |
| cubic-bezier | 4 種：`(.215,.61,.355,1)` ×78、`(.645,.045,.355,1)` ×7、`(.175,.885,.32,1.275)` ×2、`(.2,.6,.35,1)` ×1 |
| 時長 | `.5s` ×161（幾乎全部） |
| `prefers-reduced-motion` | CSS 0 次；JS 只在載入時讀 1 次 |
| `gsap.timeline` | 10 處呼叫，展開後約 20 條常駐 |

## 2. 架構

```
            ┌─────────── 平滑的時鐘（進場，一次） ───────────┐
 load ──► .5s 後 ──► IntersectionObserver(-12.5% 底) ──► .is-intersection
                                                             │
                                  CSS：translate / opacity .5s easeOutCubic
                                       裝飾：linear，delay .5s（手機 0s）
                                       窗口：mask-size 0→100% back-out

            ┌─────────── 逐格的時鐘（常駐，無限） ───────────┐
 load ──► 20 多條 gsap.timeline({repeat:-1})
             to(el,{rotate:-45, duration:0}) → 等 .25s → to(el,{rotate:0, duration:0}) → 等 .25s
          CSS steps(1,end)：開場印章擺動、照片 4 格翻頁、logo 2 張輪替
          頁尾：亂數顯示 2 → 3 → 7 → 全部（每步 .125s，全部停 .5s）
```

**關鍵觀念**：手作感不是靠「彈性曲線」或「抖動」，而是**拿掉中間值**。`duration: 0` 的補間其實就是「在某個時間點直接設值」；兩個姿勢之間什麼都沒有，眼睛就會讀成「被人手翻了一頁」。而進場依然平滑——如果連進場都逐格，畫面會變得難以閱讀，所以兩種時鐘分工：**資訊用平滑的時鐘出場，個性用逐格的時鐘常駐。**

## 3. 開場與換頁

| 時間 | 事件 | 數值 |
|---|---|---|
| 0s | 淡紫色的 loader 蓋住全頁，中間的印章左右擺 | `metronome 1s steps(1,end)`，-5° ↔ 5° |
| load | loader 淡出 | `.5s linear` |
| +.5s | 開始觀察進場 | `rootMargin: 0% 0% -12.5% 0%` |
| 點 `data-transition` 連結 | loader 淡入蓋住 → 500ms 後換頁 | `.5s linear`，`setTimeout(500)` |
| 按「上一頁」回來 | `pageshow.persisted` → 整頁重新整理 | 避免 loader 停在蓋住的狀態 |

印章的擺動用 `steps(1, end)`：兩個 keyframe 之間不補間，所以是「喀、喀」地左右切，像節拍器。這是整站「逐格」語彙的第一拍。

```css
/* 教學版 */
.loader__stamp { animation: metronome 1s steps(1, end) infinite; }
@keyframes metronome { 0% { rotate: -5deg } 50% { rotate: 5deg } }
```

> Kit：`FK.loader()` 回傳 `out()`（Promise）與 `leave(href)`；換頁的等待時間從 `T.leave.fade` 讀（CSS 的 `--loader-fade` 也是它寫出來的），兩邊不會不同步；`pageshow.persisted` 時只把 loader 收起來，不重新整理整頁。實驗室 08、11。

## 4. 主視覺進場：兩種速度

| 元素 | 起點位移 | 延遲 | 曲線 |
|---|---|---|---|
| 大標（logo） | — | 0s | .5s easeOutCubic |
| 影片窗口 | `mask-size: 0%` | 0s | .5s **back-out**（會超過 100% 再回來） |
| 新品卡（release） | `25vw 25vw` | .125s | .5s easeOutCubic |
| 捲動提示 | `-25vw 25vw` | .5s | .5s easeOutCubic |
| 裝飾星 | `50vw 0` | .5s（手機 0s） | .5s **linear** |
| 常駐跳格 | — | 進場演完才開始 | 逐格 |

兩個細節：

1. **內容用 easeOutCubic，裝飾用 linear 並晚半拍**。內容先「落定」，裝飾再像被拉進來的道具一樣機械地滑進場——裝飾的勻速反而更像紙片被手推進來。
2. **窗口用 back-out 的 `mask-size`**：遮罩是一個不規則圓形，從 0 長到 100%，因為曲線會超過 1，窗口會「啵」地多撐開一點再縮回。全站只有這裡和一個小彈窗用 back 曲線，所以它特別搶眼。

```css
/* 教學版：遮罩從中心長出來 */
.window { mask: var(--blob) center / 0% 0% no-repeat; }
.is-in .window { mask-size: 100% 100%; transition: mask-size .5s cubic-bezier(.175,.885,.32,1.275); }
```

> Kit：`FK.T.hero` 一張表列出每個元素的 `at / dur / ease`，`FK.applyRows()` 依 `data-row` 寫成 `--d`；實驗室最上方的時間軸圖直接讀這張表畫出來。實驗室 06、07。

## 5. 常駐的逐格動畫

### 5-1 原站：每個裝飾一條零秒時間軸

```js
// 原站的模式（重寫過）
function rotate(el, deg) {
  gsap.timeline({ repeat: -1 })
    .to(el, { rotateZ: deg, duration: 0 })
    .to({}, { delay: .25 })
    .to(el, { rotateZ: 0, duration: 0 })
    .to({}, { delay: .25 });
}
rotate(star1, -45); rotate(star2, 30); scale(badge, 1.1); opacity(dust, .2); // … 20 多次
```

每一條都是「設值 → 等 .25s → 設回來 → 等 .25s」，所以 20 多條其實**完全同步**——它們本來就是同一個節拍。

### 5-2 Kit：一個節拍器 + CSS 的兩個姿勢

```js
// beat.js：全站只有一條
gsap.timeline({ repeat: -1 })
  .call(set, [1]).to({}, { duration: T.beat.hold })
  .call(set, [0]).to({}, { duration: T.beat.hold });
// set(n) → <html data-beat="n">
```

```css
/* flip.css：每個裝飾只宣告「第二個姿勢」 */
:root[data-beat="1"] .flip-rot   { rotate: var(--to, 45deg); }
:root[data-beat="1"] .flip-scale { scale: var(--to, 1.1); }
:root[data-beat="1"] .flip-blink { opacity: var(--to, .2); }
/* 反拍：在 0 拍時才擺姿勢 */
:root.is-beating[data-beat="0"] .off-beat.flip-rot { rotate: var(--to); }
:root.is-beating[data-beat="1"] .off-beat.flip-rot { rotate: 0deg; }
```

```html
<span class="flip-rot" style="--to:-45deg">★</span>
<span class="flip-rot off-beat" style="--to:30deg">★</span>
```

好處：加一個會跳的裝飾 = 加一個 class；改全站節奏 = 改 `T.beat.hold` 一個數字；減少動態 = 停一條時間軸。正拍／反拍讓同一個節拍裡有「兩個人輪流跳」的對話感，原站沒有，是 kit 加的變化。實驗室 01–03。

### 5-3 翻頁書：CSS `steps(1, end)`

原站的照片用 `photoSwitch 4s` 四格輪替、logo 用 `logoSwitch 2s` 兩張輪替。kit 把它一般化：

```css
.flipbook > * { grid-area: 1 / 1; animation: fb4 calc(var(--fb-step) * 4) steps(1, end) infinite;
                animation-delay: calc(var(--i) * var(--fb-step)); }
@keyframes fb4 { 0% { opacity: 1 } 25% { opacity: 0 } 100% { opacity: 0 } }
```

每一格只在自己的 25% 時段可見，`steps(1,end)` 讓切換沒有淡入淡出。另有 `fb3`、`fb2`。實驗室 04。

### 5-4 拼貼亂數閃現

頁尾的照片拼貼：每輪隨機挑 2 張 → 3 張 → 7 張 → 全部，每步 .125s，全部顯示時停 .5s，然後重來。它比節拍快一倍，是全站最「吵」的一段，放在最後當結尾的高潮。

> Kit：`FK.shuffle(box, { counts, step, hold })` 回傳 `{ tl, destroy }`；離開畫面就暫停、減少動態時全部顯示不閃。實驗室 05（有 ×4 慢動作）。

## 6. 輪播：三組 Swiper 手動同步

唱片區是三個 Swiper：卡片（`effect: cards`）、文字（`effect: fade`）、縮圖（`slidesPerView: auto`）。原站在卡片的 `slideChange` 裡對另外兩個呼叫 `slideTo`，並手動在最後一張把「下一張」按鈕停用。

> Kit：`FK.syncedCarousel(root)`。卡片是主，文字和縮圖跟著它；前後按鈕自己接（Swiper 內建的 navigation 會在縮圖放得下時加 `swiper-button-lock` 把按鈕藏起來）；點縮圖跳到該張。示範頁「本月膠帶」。

## 7. 小互動

| 互動 | 原站 | Kit |
|---|---|---|
| 頁尾 logo 甩出去 | Draggable + Inertia，`throwResistance: 1e4`；出界時 `.25s power2.out` 回原位 | `FK.throwable()`，同數值（實驗室 09） |
| 手機點 logo | 縮成 0（`back.in(1.7)` .25s），捲動後 `back.out` 彈回 | `FK.tapAway()` |
| 游標小手 | 常駐 rAF 迴圈追滑鼠 | `gsap.quickSetter` 只在 `pointermove` 時寫 |
| 選單 hover | 換圖檔 `xxx_o.png` | 同一個 SVG 的兩個姿勢，`visibility` 切換（實驗室 10） |
| 選單目前位置 | IntersectionObserver -50% 換 `_f` 圖 | `FK.nav()` 加 `.is-current` + `aria-current` |
| 內層捲動框 | 滑鼠進入時 `locomotive.stop()` | 原生 `overscroll-behavior: contain` |

## 8. Easing 與時間 token

| token | 值 | 用在 |
|---|---|---|
| `--ease-out` | `cubic-bezier(.215,.61,.355,1)` easeOutCubic | 幾乎所有進場、hover |
| `--ease-pop` | `cubic-bezier(.175,.885,.32,1.275)` back-out | 窗口彈開、小彈窗 |
| `--ease-io` | `cubic-bezier(.645,.045,.355,1)` easeInOutCubic | 選單滑入 |
| `T.enter.dur` | .5s | 全站進場 |
| `T.enter.decoDelay` | .5s（手機 0） | 裝飾晚半拍 |
| `T.beat.hold` | .25s | 常駐節拍（一個來回 .5s） |
| `T.shuffle.step` | .125s | 拼貼（節拍的一半） |
| `T.flipbook.step` | 1s | 翻頁書每格 |

注意節奏的倍數關係：.125 → .25 → .5 → 1。全站的時間都在同一個節拍格線上，所以就算各自獨立，看起來也像同一首歌。

## 9. 原站的問題 → Kit 的修法

| 原站 | 問題 | Kit |
|---|---|---|
| 20 多條同步的時間軸 | 改節奏要改 20 處；20 條在背景空跑 | 一個節拍器 + CSS 姿勢 |
| reduced-motion 只在載入時讀 | 使用者改設定要重新整理；CSS 動畫完全不理 | `FK.onReduced()` 即時生效；CSS 也有 reduce 規則 |
| 用 User-Agent 判斷裝置、跨 1024px 就重新整理 | 平板、桌機窄視窗判斷錯；旋轉螢幕會整頁重載 | `(hover:hover) and (pointer:fine)`，變化時只重新掛互動 |
| 游標用常駐 rAF | 滑鼠不動也每幀在跑 | 只在 `pointermove` 時寫 |
| hover 換圖檔 | 第一次 hover 要下載，會閃白 | 同一個 SVG 兩個姿勢 |
| 常駐循環不會暫停 | 捲到別處還在跑 | 拼貼離開畫面暫停；節拍只改一個屬性 |
| 換頁用 `setTimeout(500)` | 時間和 CSS 各寫一份 | 從 `T.leave.fade` 讀 |
| Locomotive 內層捲動要 stop/start | 多一層狀態 | 原生捲動 + `overscroll-behavior` |
| 選擇器很深（`.top .header .release .photo li:nth-child(3)`） | 版面一動就壞 | `data-*` 屬性掛行為 |

**做得好、值得照抄的地方**

- 整站只用一條主曲線、一個時長：統一到不需要想。
- 進場和常駐用兩種完全不同的時鐘，而且常駐**等進場演完才開始**。
- 節奏有倍數關係（.125 / .25 / .5 / 1）。
- 全站只有兩處用 back 曲線，所以那兩處被記住。
- 可以甩出畫面的 logo 一定會回家——玩壞不了。

## 10. 可借用的原理

### 手作感來自沒有中間值
- **意圖**：讓數位畫面有「被人手翻、手擺」的溫度，而不是機器補出來的滑順。
- **原站做法**：常駐裝飾全部用 `duration: 0` 的補間或 `steps(1,end)`，每 .25s 直接跳到另一個姿勢。
- **可以換的變數**：姿勢數（2 → 3、4 格）、節拍（.25s 輕快 → .6s 慵懶）、屬性（旋轉 → 換圖、換色、換字）、素材（貼紙 → 手寫字、像素圖）。
- **不適合**：需要閱讀的文字本身、表單、資料圖表——跳動會干擾閱讀。
- **Atlas 技法**：逐格跳動、翻頁書

### 一個節拍器帶全場
- **意圖**：讓滿版的小動態像同一首歌，而不是各自在吵；也讓「節奏」變成一個可以調的設計參數。
- **原站做法**：20 多條各自的時間軸，但數值都是 .25s 同步；kit 收斂成一條，在 `<html>` 上切 `data-beat`。
- **可以換的變數**：拍子長度、正拍／反拍分組、跟音樂 BPM 對齊、捲動速度快時加快節拍。
- **不適合**：只有一兩個動態元素時——直接寫 CSS animation 就好。
- **Atlas 技法**：單一節拍器、正拍反拍

### 資訊用平滑的時鐘，個性用逐格的時鐘
- **意圖**：讓內容好讀、讓裝飾有個性，兩者不互相干擾。
- **原站做法**：進場 `.5s easeOutCubic` 平滑；進場演完後常駐裝飾才開始逐格跳。
- **可以換的變數**：哪些算「資訊」（標題、價格、按鈕）、哪些算「個性」（星星、貼紙、底紋）；第二種時鐘也可以是慢速漂浮而不是逐格。
- **不適合**：整站都是裝飾、沒有要讀的內容時（例如純視覺的活動頁），可以全部逐格。
- **Atlas 技法**：兩種時鐘、延後常駐循環

### 裝飾晚半拍、機械地進場
- **意圖**：讓主角先落定，道具再被「推」進來，層次清楚。
- **原站做法**：內容 easeOutCubic、0s；裝飾 linear、延遲 .5s，從 50vw 外滑進來；手機延遲歸零（畫面小，不需要層次）。
- **可以換的變數**：延遲長度、方向（從畫面外 → 從主角後面）、曲線（linear → steps 逐格滑進來）。
- **不適合**：裝飾本身就是主角時。
- **Atlas 技法**：延遲階梯、裝飾晚半拍

### 窗口啵地彈開
- **意圖**：讓「打開一個看得到內容的洞」有份量和驚喜，而且全站只發生一次。
- **原站做法**：不規則圓形遮罩 `mask-size` 0 → 100%，.5s back-out（超出約 10% 再回來）；全站只有兩處用 back 曲線。
- **可以換的變數**：遮罩形狀（膠帶捲、對話框、手繪圈）、超出量、從哪一點長出來。
- **不適合**：會反覆開關的元件（彈太多次就變吵）。
- **Atlas 技法**：遮罩彈開、圓形遮罩展開

### 拼貼像翻雜誌
- **意圖**：結尾用一段比全站快一倍的「亂中有序」做高潮，像快速翻過一本剪貼簿。
- **原站做法**：隨機顯示 2 → 3 → 7 → 全部，每步 .125s，全部停 .5s 再重來。
- **可以換的變數**：每輪的張數序列、是否可重現（種子亂數）、觸發（常駐 → 捲到才開始 → hover 才翻）。
- **不適合**：照片需要被仔細看的作品集。
- **Atlas 技法**：拼貼亂數閃現

### 丟得出去的貼紙，一定會回家
- **意圖**：給使用者一個沒有目的、純粹好玩的東西，但不能讓他把頁面玩壞。
- **原站做法**：Draggable + Inertia，`throwResistance: 1e4`；整個飛出畫面才以 .25s `power2.out` 回原位；手機改成點一下縮掉、捲動彈回。
- **可以換的變數**：回家的條件（出界 → 放開就回 → 過幾秒才回）、回家的方式（滑回 → 從另一邊飛進來）、物件（logo → 吉祥物 → 印章）。
- **不適合**：要拖曳排序的真實 UI——玩具和工具的手感要分開。
- **Atlas 技法**：可甩貼紙

## 11. Flip Kit 用法

### 檔案

```
flip-kit/
├─ index.html          示範頁（Tapé Tapé 膠帶屋）
├─ lab.html            實驗室：12 格可重播、可調參數
├─ css/
│  ├─ tokens.css       顏色、曲線、字體、減少動態
│  ├─ flip.css         引擎：節拍姿勢、翻頁書、進場、遮罩、loader
│  ├─ demo.css         示範頁版面（可以丟掉）
│  └─ lab.css          實驗室版面
└─ js/
   ├─ core.js          FK.T 時間表、CSS 變數、reduced / fine / inView 等工具
   ├─ beat.js          FK.beat 節拍器
   ├─ art.js           原創 SVG 插畫（膠帶、星星、印章、紙片…）
   ├─ motion.js        進場、拼貼、loader、換頁、選單
   ├─ toys.js          可甩貼紙、點一下縮掉、游標
   ├─ carousel.js      三組同步輪播
   ├─ boot.js          示範頁的啟動順序
   └─ lab.js           實驗室
```

### API

| 呼叫 | 做什麼 |
|---|---|
| `FK.beat.start() / stop() / setHold(s)` | 開始、停止、改節拍；觸發 `fk:beat` 事件 |
| `FK.enter()` | 觀察 `[data-in]`，進畫面加 `.is-in`（一次） |
| `FK.applyRows()` | 依 `data-row` 從 `FK.T.hero` 寫 `--d` |
| `FK.shuffle(box, opt)` | 拼貼閃現，回傳 `{ tl, destroy }` |
| `FK.loader()` | `out()`、`leave(href)`，攔截 `a[data-transition]` |
| `FK.throwable(el)` / `FK.tapAway(el)` | 可甩／點一下縮掉 |
| `FK.syncedCarousel(root)` | 卡片＋文字＋縮圖同步 |
| `FK.setForceReduce(bool)` | 模擬減少動態（示範用） |

### HTML 屬性與 class

| 寫法 | 效果 |
|---|---|
| `class="flip-rot" style="--to:-45deg"` | 每拍在 0° 與 -45° 之間跳 |
| `class="flip-scale" style="--to:1.2"` / `flip-blink` | 縮放／閃爍 |
| 加 `off-beat` | 改在反拍動 |
| `<div class="flipbook">` + 子元素 `style="--i:n"` | 翻頁書（2–4 格） |
| `data-in` | 區塊進畫面時加 `.is-in` |
| `data-enter` + `--fx --fy --fr` | 從位移處 .5s easeOutCubic 進場 |
| `data-enter="deco"` | 裝飾：linear、晚半拍 |
| `data-row="logo"` | 從 `FK.T.hero` 讀延遲 |
| `class="window"` | back-out 遮罩彈開 |
| `data-scrap`（放在 `data-collage` 裡） | 拼貼閃現的一張 |
| `a[data-transition]` | 先蓋住再換頁 |

### 接到真實專案

1. 只拿 `tokens.css`、`flip.css`、`core.js`、`beat.js`；其他按需要加。
2. 先決定節拍（`T.beat.hold`），再決定哪些元素用平滑的時鐘、哪些用逐格的時鐘。
3. 插畫換成你自己的 SVG：同一張圖畫 2–4 個姿勢，放進 `.flipbook` 或用 `--to` 擺第二姿勢。
4. 用 `FK.beat.start()` 的時機控制「進場演完才開始常駐」。

### 常見坑

- **`translate` 50vw 起點會撐出水平捲軸**：在區塊上 `overflow-x: clip`，不要放在 `body`（會破壞 sticky）。
- **Swiper 放在 grid 的 `1fr` 欄裡會把欄撐到無限寬**：用 `minmax(0, 1fr)`。
- **Swiper 內建 navigation 會在放得下時藏起按鈕**（`swiper-button-lock`）：同步輪播的按鈕自己接。
- **背景分頁的 rAF 很慢**：.125s 的步驟會被跳過，看起來像「一直全部顯示」——用 `tl.seek()` 驗證，不要只看畫面。
- **`steps(1, end)` 和 `steps(1, start)` 差一格**：end 是「先停在第一格」，翻頁書要用 end。

## 12. 學習路線

1. 玩實驗室 01：同一顆星，左邊平滑、右邊逐格，感受「沒有中間值」。
2. 實驗室 02：把節拍從 .25s 拉到 .6s，再拉到 .1s，找出你的品牌該有的速度。
3. 在示範頁隨便挑三個元素加上 `flip-rot` / `off-beat`，看畫面怎麼變熱鬧、何時變太吵。
4. 畫一張自己的 3 格翻頁書 SVG，放進 `.flipbook`。
5. 改 `FK.T.hero`：讓裝飾晚 1s 進場，或改成 `steps` 逐格滑進來。
6. 原創練習：用同樣的「兩種時鐘」做一個完全不同主題的頁面（例如甜點店、獨立遊戲官網），只保留節拍和分工，形狀全部換掉。

## 13. 檔案

| 檔案 | 說明 |
|---|---|
| `index.html` | 示範頁 |
| `lab.html` | 實驗室 |
| `動畫拆解筆記.md` | 這份筆記 |
