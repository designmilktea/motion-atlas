---
site: "www.mejiro.ac.jp/univ/mejinavi2026"
url: "https://www.mejiro.ac.jp/univ/mejinavi2026/"
title: "動畫寫成劇本：JS 管何時，CSS 管怎麼動"
date: 2026-12-17
builtWith: "GSAP · ScrollTrigger · Swup · Swiper"
architecture: "動作劇本資料化（cue sheet）"
kitName: "Cue Kit"
tags: ["GSAP", "ScrollTrigger", "Swup", "Swiper", "CSS 變數", "CSS transition", "sessionStorage"]
techniques: ["動作劇本", "相對時間標籤", "逐字彈出", "數字衝過頭歸位", "延遲階梯", "延後常駐循環", "class 脈搏", "旅程進度條", "依列進場", "換頁轉場", "往兩側散開", "跳過開場", "捲動位置還原", "輪流說話", "視差"]
stats:
  - { label: "easing", value: "9" }
  - { label: "keyframes", value: "21" }
  - { label: "reduced-motion", value: "0" }
snippet: |
  // 劇本：開演前站位 + 一幕幕的 cue（label 相對於上一幕）
  CK.script({
    init: [ set(chars, { scale: 0 }), ...flyStart(digits) ],
    main: [
      { label: ['sky', 1],          cues: [ cls('.cloud-1', 'is-on'), cls('.island', 'is-on', .37) ] },
      { label: ['sea', 'sky', .47], cues: [ cls('.wave-1', 'is-on', .17), home('.boat', { duration: .33 }) ] },
      { label: ['title', 'sea', .8], cues: [ popLetters(chars), ...flyDigits(digits, 1.43) ] },
    ],
  });
  // CSS 只寫姿勢：.cloud.is-on { --o: 1; --y: 0px }
---
> 分析日期：2026-12-17。方法：下載首頁 HTML（2.48 MB）、`style.css`（790 KB，格式化後 33,890 行）、`bundle.js`（454 KB，格式化後 26,472 行；站方自己的程式約在 18,880–19,800 與 24,477–26,472 行），在 1440×900 與 375×812 實際捲完整頁、點進一個 LOOKBOOK 內頁再回來。
> 原站是一所大學的招生特設網站（登山插畫主題）。示範網站「鯨灣島觀光導覽 2027」是虛構的海島觀光導覽，插畫全部是原創 SVG，沒有使用原站的任何照片、人名、文案、字體、logo 或配色；原站的學生照片與姓名一概不重現，示範頁的「居民」是虛構的動物角色。

## 0. 一句話結論

每個元件不直接寫 `gsap.to()`，而是交出一份劇本資料：開演前誰站在哪（init）、一幕幕什麼時候誰做什麼（main），同一個建構器把它組成 GSAP 時間軸。劇本裡大部分的 cue 只是「在某秒加一個 class」，長相交給 CSS 變數與 transition。開場三幕、底部的旅程進度條、換頁時往兩側散開，都是同一套語法。

**這是一個「動畫寫成劇本」的網站。** 每個元件不直接呼叫 `gsap.to()`，而是交出一份資料：開演前誰站在哪（`init`）、一幕一幕什麼時候誰做什麼（`main`），再交給同一個建構器組成 GSAP 時間軸。而且劇本裡大部分的 cue 只是「在某個時間**加一個 class**」——長相、距離、秒數都寫在 CSS 變數裡。開場三幕（天空 → 山丘 → 標題）、底部一隻鳥走完全站的進度條、換頁時所有東西往自己那一側散開，都是同一套語法寫出來的。

和 Atlas 前五篇的對照：

| | toyota-battery | kusumusubi | veryman | 婚禮邀請 | fumino | **這一篇** |
|---|---|---|---|---|---|---|
| 組織方式 | 命令式時間軸 | 宣告式進場 | 元件化生命週期 | 單一 ticker 場景驅動 | 逐格節拍 | **動作劇本資料化（cue sheet）** |
| 動畫引擎 | CSS | CSS transition | GSAP + CSS | GSAP 補數字 + CSS 變數 | CSS + GSAP 零秒補間 | **GSAP 排時間 + CSS 變數長相** |
| 捲動 | 原生 | 原生 | Lenis | Lenis + 自算 progress | Locomotive | **原生 + ScrollTrigger** |
| 換頁 | — | — | Swup 類 | — | loader 蓋住 | **Swup，依路線決定離場** |
| 最值得學 | 單一觸發多段編舞 | 進場與 hover 時間分離 | 換頁只換容器 | 捲動是播放頭 | 沒有中間值的動態 | **JS 管何時、CSS 管怎麼動** |

## 1. 技術堆疊

| 層 | 用什麼 | 在這個站負責 |
|---|---|---|
| 時間軸 | GSAP 3（+ ScrollTrigger、ScrollToPlugin、CustomEase、DrawSVGPlugin） | 開場三幕、進場、氣球、頁尾視差 |
| 長相 | CSS 自訂屬性 `--x --y --opacity --dur --ease` + `transition` | 雲、樹、招牌、動物的每個姿勢 |
| 常駐 | `setInterval` 定時加／拿掉 class | 樹搖、招牌擺、雲飄、動物動 |
| 換頁 | Swup（`containers: ["[data-layout]"]`） | 依「從哪頁到哪頁」演不同的離場 |
| 輪播 | Swiper | PICKUP、LOOKBOOK |
| 進場登錄 | `data-anime="headLine,panelLeftIn,…"` → class 對照表 | 宣告式掛進場 |

`scan_motion.py` 統計：

| 項目 | 數量 |
|---|---|
| `@keyframes` | 21（`fusaSwing`、`signboardSwing`、`float`、`floatInOut`、`scaleEnter1/2`、`snow-fall`、LOOKBOOK 流動…） |
| cubic-bezier | 9 種：`(0,.55,.45,1)` easeOutCirc ×37、`(.25,.46,.45,.94)` ×13、`(.42,0,.58,1)` ×10、`(.215,.61,.355,1)` ×10、`(.175,.885,.32,1.55)` ×2… |
| GSAP ease | `circ.out` ×25、`power1.out` ×13、`power1.inOut` ×11 |
| CSS 時長 | `.3s` ×44、`.5s` ×16、`.33s / .67s` ×12 |
| `gsap.timeline` | 8；`ScrollTrigger.create` 3；rAF 43；`setTimeout` 35 |
| IntersectionObserver | 0（全部交給 ScrollTrigger） |
| `prefers-reduced-motion` | **CSS 0、JS 0** |

## 2. 架構：劇本 → 時間軸 → class → CSS

```
  元件 ──► 劇本資料 { init, main }
             init:  [ set(雲, {y:80, opacity:0}), set(字, {scale:0}), … ]   ← 開演前站位，立刻套用
             main:  [ { label: 'group1' @1s,         cues: [ addClass(雲1,'is-action'), … ] },
                      { label: 'group2' = group1+.47, cues: [ anime(小丘1, home, .17), … ] },
                      { label: 'group3' = group2+.8,  cues: [ 字逐個彈出, 數字四方飛入, … ] } ]
                 │
                 ▼
  jt.build()  ──► gsap.timeline()：每個 cue 放到 "label+=offset"；空的選擇器直接略過
                 │
                 ▼
  addClass('is-action')  ──► CSS： .cloud.is-action { --opacity:1; --y:0 }
                                   .cloud { transition: transform var(--dur) var(--ease) }
```

原站的 cue 種類（重新命名後）：

| 原站 | 意思 | Kit |
|---|---|---|
| `Et` | 回到「家」（預設終點 `{x:0,y:0,scale:1,rotation:0,opacity:1,visibility:'visible'}`） | `home()` |
| `Jc` / `Ip` | fromTo | `from()` |
| `Ia` | 一般 to | `to()` |
| `At` | set | `set()` |
| `Wi` | 加 class | `cls()` |
| `ea` | 呼叫函式 | `call()` |
| `ke(label, n)` | `"label+=n"` | `CK.at()` |
| `Zc` | 相對於另一個 label 的 label | `label: ['sea', 'sky', .47]` |

**關鍵觀念**：動畫的「時間」和「長相」分開放。JS 只決定**什麼時候**（第幾秒、加哪個 class），CSS 決定**怎麼動**（位移多少、多久、什麼曲線）。設計師改姿勢不用碰時間軸，改節奏不用碰 CSS；而「回家」這個預設終點讓絕大多數 cue 只需要寫一個字。

## 3. 開場三幕

| 幕 | 開始 | 內容 | 數值 |
|---|---|---|---|
| 一：天空 | 1s | 雲 1、7 → 2、3（+.13）→ 4、5（+.17）→ 6（+.33）→ 山（+.37） | 加 `is-action`，CSS 走 `.67s (.25,.46,.45,.94)` |
| 二：山丘 | 一 + .47s | 主角登場；小丘 1、2（+.17）、3（+.23）、4（+.3）、5（+.37）由後往前湧上來 | 小丘起點 `--y` 470 / 460 / 370 / 380 / 390px |
| 三：標題 | 二 + .8s | logo 逐字 `scale 0 → 1.2（.37 power1.inOut）→ 1（.3）`，間隔 .11 | |
| | +1.43 | 四個數字從四方飛入：先停在外側 → 衝過頭並放大 1.05（.33 circ.out）→ 歸位（.27 circ.out） | 外側 `{130,-20,14°}` `{50,-10,4°}` `{-50,-10,-4°}` `{-130,-20,-14°}` |
| | +1.97 / 2.14 | 精選按鈕、標語 | |
| | +2.34 / 2.6 | 鳥、狗 | |
| | +2.5 | 選單從上方回家 | `.47 circ.out` |
| | +3 | 標題開始每 2.6s 呼吸一次（1.15 → .97 → 1），數字同週期微晃 | `repeatDelay: 2.6 − 1.07` |
| | 3.6s 後 | 樹、招牌、雲、動物的 class 脈搏開始 | 見下節 |

兩個細節：

1. **幕與幕之間用相對 label**。改第一幕的開始時間，後面兩幕自動跟著移；想讓山丘早一點，只改 `.47` 一個數字。
2. **數字「衝過頭」再回來**：phase2 的位置正好是 phase1 的反方向一小段，加上 scale 1.05——像被丟進來、撞到定位再彈一下。kit 實驗室 04 左右對照「衝過頭」與「直接歸位」。

> Kit：`CK.heroScript(root)` 回傳整份劇本，`CK.script()` 組成時間軸，並在 `tl.cueLog` 留下每個 cue 的實際秒數，實驗室 01 的時間軸圖就是直接讀它畫的。實驗室 01、03、04。

## 4. class 脈搏：JS 管何時、CSS 管怎麼動

```js
// 原站的模式（重寫過）
setInterval(() => {
  el.classList.add('is-swing');
  setTimeout(() => el.classList.remove('is-swing'), duration);
}, interval);
```

```css
.signboard { transition: transform var(--dur) var(--ease); transform: rotate(var(--r, 0)); }
.signboard.is-swing { --r: 4deg; }
```

| 物件 | 留多久 | 每多久 | 拿掉時 |
|---|---|---|---|
| 樹 | 1.5s | 2.6s | — |
| 招牌 | .7s | 3.5s | — |
| 雲 | 2s | 4s | 再加 2s 的 out class |
| 動物 | 2.2s | 4.4s | 再加 out class |

加上 class → transition 走過去；拿掉 → 自己走回來。所以一個「搖一下」只要兩個 CSS 規則，不需要 keyframes。它和 keyframes 的差別是：**中途可以被打斷而不跳格**（transition 會從目前位置走回去），而且「多久一次」可以由 JS 動態改。

原站的問題：每個元素一個 `setInterval`，**從來沒有清掉**。Swup 換頁後舊元素已經不在畫面上，計時器還在對它們加 class；每回首頁一次又多一組。

> Kit：`CK.pulse(el, { cls, on, every, delay, out, scope })` 改用一條 `repeat:-1` 的 GSAP 時間軸（受 `gsap.ticker` 管、分頁在背景時自動變慢），離開畫面自動暫停、減少動態時停止，回傳 `kill()`。實驗室 02 可以即時調「留多久／每多久」。

## 5. 底部進度條：一趟旅程

| 部分 | 原站 | 數值 |
|---|---|---|
| 位置 | 底部一條小路，一隻鳥沿路走 | 每個段落中心對應一個站點 |
| 走路 | 段落內是三角波：段落中間跳最高 | y 5px、旋轉 3°；奇偶段方向相反 |
| 往回捲 | 加 `is-turning`，鳥轉身 | |
| 到頁尾 | 加 `is-goal` | |
| 段落名稱 | 換段落時從 `(-5, 5)` 淡入 | `.37 power1.out` |
| 出現 | ScrollTrigger 在主要區域加 `is-enter` | |

```js
// 教學版：段落內的三角波
const t = (scroll - segStart) / (segEnd - segStart);    // 0 → 1
const tri = t <= .5 ? t / .5 : (1 - t) / .5;            // 0 → 1 → 0
boat.style.setProperty('--bob-y', dir * 5 * tri + 'px');
```

這比一條普通的捲動進度條多了三件事：**有角色**（鳥／船）、**有站名**（你在哪一段）、**有方向**（往回捲會轉身）。進度條從「還剩多少」變成「我正在走一段路」。

原站的問題：scroll 和 resize 的監聽從沒移除，每次 Swup 回首頁又多掛一組。

> Kit：`CK.trail({ bar, region, sections, goal })`，回傳 `destroy()`；位置寫成 CSS 變數 `--fill-x --bob-y --bob-r`，transition 交給 CSS。實驗室 05 用滑桿模擬捲動。

## 6. 進場登錄表

```html
<h2 data-anime="headLine">…</h2>
<div data-anime="panelLeftIn" data-delay=".2">…</div>
```

```js
const registry = { headLine: HeadLine, panelLeftIn: PanelLeftIn, panelRightIn: PanelRightIn, … };
el.dataset.anime.split(',').forEach((k) => new registry[k](el));
```

| 名稱 | 動作 | 觸發 |
|---|---|---|
| headLine | 標題逐字彈出；副標 +.8s | `"50% 95%"`，一次 |
| panelLeftIn / RightIn | 從 `x ∓300, y 150, rot ±20` 回家，.67 power3.out | `"top 90%"`，可加 `data-delay` |
| 資料卡 | 依列進場：4 欄（手機 2 欄），相鄰卡片起點錯開，間隔 .07，.5 circ.out；+.37 點亮圓點 | |

**isPastStart**：載入時如果元素已經在觸發線之上（例如重新整理在頁面中間），直接放到終點，不演。

原站的問題：四個 panel 類別只差數字（`panelLeftIn`、`panelRightIn`、`panelLeftCharIn`…）；資料卡用 `top/left` 做位移（會觸發版面重排）。

> Kit：`CK.enter(scope)` + `MOTIONS` 對照表；`fromLeft / fromRight` 共用一個 `_side()`，差別只是方向；資料卡改成 `x / y`。實驗室 06、07。

## 7. 換頁：依路線決定怎麼離場

| 路線 | 離場 | 等多久 |
|---|---|---|
| 首頁 → LOOKBOOK 內頁 | 雲往**自己所在的那一側**飄走（±70 / 130px）；卡片往自己那側甩出（±500px、±24°）；被點的那張留下；段落上下淡出（∓80px，.33s easeOutCirc）；記下捲動位置 | 700ms |
| 內頁 → 首頁 | 放下一道幕（830ms）；回到首頁時跳過開場的選單動畫 | 320ms |
| 換頁完成 | 殺掉所有 ScrollTrigger、清空 `globalTimeline`、整個 app 重建 | |

「往自己那側散開」的判斷只有一行：元素中心在畫面左半就往左，右半就往右。它讓離場看起來像**舞台被往兩邊拉開**，而被點的那張卡片留在中間，視線自然被帶到下一頁的主角。

原站的問題：類別名稱拼錯（`is-loadiong`）；兩個類別裡 `this.mouseAction - this.mouseAction.bind(this)`（減號，應該是 `=`），hover 處理器沒有綁到 `this`；等待時間用固定 `setTimeout`；換頁後「全部殺掉重建」很粗暴，所有計時器卻沒被殺。

> Kit：`CK.scatter(link)` / `CK.curtain()` / `CK.routes()`；示範頁用一般的換頁（不依賴 Swup），回來時 **整段開場跳過**（不只選單）並回到原本的捲動位置。實驗室 08。

## 8. 小互動

| 互動 | 原站 | Kit |
|---|---|---|
| 訊息卡 hover | 舊姿勢縮到 .5 淡出（.33s），新姿勢 .5 → 1.1 → 1（CustomEase）；`isAnimating / doubleAction` 旗標排隊 | `CK.swap()`：每次 kill 舊時間軸重來，不需要旗標；也接 focus（實驗室 10） |
| 對話氣球 | 每 4 個一組、組內用固定的打亂表輪流；淡入 .25（間隔 .1），上下晃 ±2.5% ×6 次，淡出，休息 1s | `CK.chatter()`；減少動態時每組固定顯示一個（實驗室 09） |
| 按鈕圖示 | `elastic.out(1.1, .3)`、scale 1.2、1.2s | `CK.boing()`（實驗室 10） |
| 頁尾 | 四層山 `y` 70 / 100 / 120 / 160 → 0，`scrub: 1.2` | `CK.depth()`（實驗室 11） |
| 斷點 | User-Agent 判斷手機；跨 768px 就 `location.reload()` | `matchMedia` 只重算需要的部分 |

## 9. Easing 與時間 token

| token | 值 | 用在 |
|---|---|---|
| `--ease-circ` | `cubic-bezier(0,.55,.45,1)` easeOutCirc | 最多：離場、數字、選單 |
| `--ease-quad` | `cubic-bezier(.25,.46,.45,.94)` | 雲、小丘湧上 |
| `--ease-sine` | `cubic-bezier(.42,0,.58,1)` | 招牌、浮標來回 |
| `--ease-pop` | `cubic-bezier(.175,.885,.32,1.55)` | 按鈕、標語彈出 |
| `T.hero` | `sky 1, seaGap .47, titleGap .8` | 三幕 |
| `T.pop` | `up .37, settle .3, scale 1.2, each .11` | 逐字 |
| `T.fly` | `over .33, settle .27, at 1.43` | 數字 |
| `T.loop.every` | 2.6s | 標題呼吸 |
| `T.leave` | `dur .33, wait .7, curtain .83` | 換頁 |

注意幾個數字的關係：`.33 / .67`（三分之一、三分之二秒）在 CSS 和 JS 兩邊都出現——原站很可能以 1s 為一小節、三等分來排。

## 10. 原站的問題 → Kit 的修法

| 原站 | 問題 | Kit |
|---|---|---|
| 完全沒有 `prefers-reduced-motion` | 開場、常駐、氣球、離場全部照演 | `CK.onReduced()`：開場跳到結尾（class 補上）、脈搏暫停、氣球固定、離場不等 |
| 每個元素一個 `setInterval`，從不清除 | 換頁後對已移除的元素加 class，每回首頁多一組 | `CK.pulse()` 回傳 `kill()`；離開畫面暫停 |
| scroll／resize 監聽從不移除 | 每次換頁多一組 | `CK.trail()` 回傳 `destroy()` |
| `this.mouseAction - this.mouseAction.bind(this)` | 打錯一個字，hover 的 `this` 錯 | 箭頭函式 |
| `is-loadiong` | 拼錯，CSS 與 JS 要一起錯 | `is-curtain` |
| 四個幾乎相同的 panel 類別 | 改一處要改四處 | 一個 `_side()` + 方向參數 |
| 資料卡動 `top/left` | 觸發版面重排 | `x / y` |
| `isMobile` 看 User-Agent；跨 768px 重新整理 | 平板與窄視窗判斷錯；轉螢幕整頁重載 | `matchMedia` + `onNarrow()` |
| 換頁後 `ScrollTrigger.getAll().kill()` + `globalTimeline.clear()` | 一起殺掉不該殺的；計時器反而漏掉 | 每個模組自己回傳清除函式 |
| 固定 `setTimeout(700)` | 時間和 CSS 各寫一份 | 從 `T.leave` 讀，CSS 的 `--leave` 也是它寫的 |
| 跳到結尾用 `progress(1)` 的坑（kit 自己踩到的） | `tl.call()` 加的 class 在 `progress(1, true)` 會被略過 | `tl.jumpToEnd()`：跳到結尾後把每個 class cue 補上 |

**做得好、值得照抄的地方**

- 劇本資料化：開場一眼看得出三幕、每幕誰在什麼時候出場。
- 「回家」當預設終點，cue 寫起來很短。
- 時間和長相分家：大部分 cue 只加 class。
- 進度條有角色、有站名、有方向。
- 離場往自己那側散開，被點的留下。
- 回首頁不再演一次開場。

## 11. 可借用的原理

### 動畫寫成劇本，不寫成程式
- **意圖**：讓一段多元素的編舞一眼看得懂、改得動：誰、第幾秒、做什麼。
- **原站做法**：每個元件交出 `{ init, main }` 資料，`init` 是開演前站位，`main` 是帶相對 label 的幕；同一個建構器把它組成 GSAP 時間軸，選不到的元素直接略過。
- **可以換的變數**：幕的數量與間隔、label 的相對關係、cue 種類（加 class、回家、呼叫函式）、是否記錄每個 cue 的實際秒數供除錯畫圖。
- **不適合**：只有一兩個元素的小動畫——直接寫 `gsap.to()` 或 CSS 就好。
- **Atlas 技法**：動作劇本、相對時間標籤

### 常駐的晃動用 class 脈搏，不用 keyframes
- **意圖**：讓背景裡的小動作（樹搖、招牌擺、雲飄）可以隨時暫停、改頻率、被打斷而不跳格。（toyota 篇「JS 決定何時、CSS 決定長相」的常駐版。）
- **原站做法**：定時加上 class、留一段時間再拿掉；CSS 只寫 `transition` 與那個狀態的 `--x --y --r`。樹 1.5s／每 2.6s、招牌 .7s／每 3.5s、雲 2s／每 4s。
- **可以換的變數**：留多久、每多久、錯開的 delay、拿掉時要不要再加一個「回程」class、離開畫面是否暫停。
- **不適合**：連續不停的循環（例如輪子一直轉、波浪一直流）——那種用 keyframes 比較順。
- **Atlas 技法**：class 脈搏、延後常駐循環

### 進度條是一趟旅程
- **意圖**：讓長頁捲動有「我走到哪裡了」的感覺，而不只是剩多少。
- **原站做法**：底部一條路，一隻角色沿路走；段落中心是站點；段落內三角波上下跳；往回捲轉身；換段落時站名淡入；到頁尾升旗。
- **可以換的變數**：角色（鳥、船、車、游標）、站點（段落、章節、步驟）、走路的方式（跳、滑、搖晃）、終點的獎勵。
- **不適合**：很短的頁面，或已經有明確章節導覽的文件。
- **Atlas 技法**：旅程進度條

### 離場往自己那一側散開
- **意圖**：換頁時讓舞台像被拉開，並把視線留給使用者點的那一個。
- **原站做法**：判斷每個元素中心在畫面左半還是右半，往那一側移出（卡片加旋轉）；被點的卡片留下；上下段落各自往上、往下淡出；等 .7s 再換頁。
- **可以換的變數**：散開的方向規則（左右、上下、離中心放射）、距離與旋轉、留下的是誰、時長。
- **不適合**：使用者會頻繁來回切換的頁面——每次等 .7s 會煩。
- **Atlas 技法**：換頁轉場、往兩側散開

### 回來時不要再演一次開場
- **意圖**：開場是給第一次來的人看的；從內頁回來的人想直接回到剛剛的位置。
- **原站做法**：從內頁回首頁時加旗標，跳過選單的進場動畫；捲動位置記在 `sessionStorage`。
- **可以換的變數**：跳過多少（只跳選單 → 整段開場）、記住什麼（捲動位置、輪播第幾張、展開的手風琴）、旗標放哪（sessionStorage、history.state）。
- **不適合**：開場本身就是內容（例如每次都不同的主視覺）。
- **Atlas 技法**：跳過開場、捲動位置還原

### 一列一列地抵達
- **意圖**：卡片網格進場時有節奏，但不會因為每張都各自觸發而亂成一團。
- **原站做法**：以「列」為單位觸發；同一列內每張間隔 .07s，起點位移左右交錯，偶數列與奇數列相反；到位後 +.37s 點亮卡片上的小圓點。
- **可以換的變數**：欄數（手機 2、桌機 4）、間隔、起點位移、到位後的第二個小動作（點燈、打勾、數字跳）。
- **不適合**：無限捲動的列表——每載入一批都演一次會很吵。
- **Atlas 技法**：延遲階梯、依列進場

### 輪流說話
- **意圖**：讓一群角色看起來在聊天，而不是同時在吵。
- **原站做法**：每 4 個一組，組內用打亂好的順序；每輪每組只挑一個說話：淡入、上下晃 6 次、淡出、休息 1s。
- **可以換的變數**：每組人數、說話時長、打亂方式（固定表、亂數、依捲動位置）、說話的形式（氣球、表情、閃光）。
- **不適合**：對話氣球裡是需要讀完的重要資訊。
- **Atlas 技法**：輪流說話、分組輪播

## 12. Cue Kit 用法

### 檔案

```
cue-kit/
├─ index.html          示範頁（鯨灣島觀光導覽 2027）
├─ detail.html         內頁（換頁散開、放幕回首頁）
├─ lab.html            實驗室：12 格可重播、可調參數
├─ css/
│  ├─ tokens.css       顏色、曲線、字體、減少動態
│  ├─ cue.css          引擎：.cue 變數元件、各狀態、進度條、離場、放幕
│  ├─ demo.css         示範頁版面（可以丟掉）
│  └─ lab.css          實驗室版面
└─ js/
   ├─ core.js          CK.T 時間表、reduced / narrow / inView / split 等工具
   ├─ script.js        CK.cue + CK.script：劇本 → 時間軸（含 cueLog、jumpToEnd）
   ├─ pulse.js         CK.pulse：class 脈搏
   ├─ art.js           原創 SVG 插畫（雲、島、浪、船、浮標、居民…）
   ├─ hero.js          開場三幕的劇本、常駐呼吸、脈搏
   ├─ enter.js         data-anime 進場登錄表
   ├─ trail.js         旅程進度條
   ├─ toys.js          輪流說話、換姿勢、彈性按鈕、頁尾視差
   ├─ leave.js         散開、放幕、捲動還原
   ├─ boot.js          示範頁的啟動順序
   └─ lab.js           實驗室
```

### API

| 呼叫 | 做什麼 |
|---|---|
| `CK.script({ init, main }, opt)` | 劇本 → GSAP 時間軸；回傳的 `tl` 多了 `cueLog` 與 `jumpToEnd()` |
| `CK.cue.set / to / home / from / cls / call` | 六種 cue，皆可 `.as('名稱', 秒數)` 給時間軸圖用 |
| `CK.pulse(el, { cls, on, every, delay, out, scope })` | class 脈搏，回傳 `{ start, stop, kill }` |
| `CK.hero(root)` | 開場；從內頁回來或減少動態時直接跳到結尾 |
| `CK.enter(scope)` | 讀 `data-anime` 掛進場 |
| `CK.trail({ bar, region, sections, goal })` | 旅程進度條，回傳 `{ update, measure, destroy }` |
| `CK.chatter(balloons, scope)` / `CK.swap(card)` / `CK.boing(btn)` / `CK.depth(footer)` | 小互動 |
| `CK.scatter(link)` / `CK.curtain()` / `CK.routes()` | 換頁 |
| `CK.setForceReduce(bool)` | 模擬減少動態（示範用） |

### HTML 屬性與 class

| 寫法 | 效果 |
|---|---|
| `class="cue"` + CSS 裡的 `--x --y --r --s --o --dur --ease` | 用 CSS 變數描述姿勢，加 class 就走過去 |
| `data-anime="title"`（配 `data-split`、`data-sub`） | 標題逐字彈出 |
| `data-anime="fromLeft"` / `fromRight`（可加 `data-delay`、`data-far`） | 側甩進場 |
| `data-anime="grid"` + 子元素 `data-card` + `.lamp` | 依列進場並點亮 |
| `data-trail` / `data-trail-name` / `data-trail-goal` | 進度條、站名、終點 |
| `data-away="up / down / side / card"` | 離場時往哪裡走 |
| `a[data-scatter]` / `a[data-curtain]` | 散開換頁／放幕換頁 |
| `data-balloon` / `data-pose="off|on"` / `data-boing` / `data-depth="1–4"` | 小互動 |

### 接到真實專案

1. 只拿 `tokens.css`、`cue.css`、`core.js`、`script.js`、`pulse.js`；其他按需要加。
2. 先在紙上寫劇本：幾幕、每幕的開始（相對上一幕）、每個 cue 的 offset。再翻成 `{ init, main }`。
3. 每個會動的東西先在 CSS 寫好「家」與「狀態」兩個姿勢，劇本裡盡量只用 `cls()` 和 `home()`。
4. 每個常駐的東西都要能被停掉：脈搏用 `CK.pulse()`，進度條留著 `destroy()`。
5. 換頁框架（Swup、Barba、View Transitions）換頁後，呼叫每個模組的清除函式，而不是殺掉全部。

### 常見坑

- **`tl.progress(1, true)` 不會觸發 `tl.call()`**：用 call 加的 class 跳到結尾時會全部漏掉，畫面一片空白。用 `tl.jumpToEnd()`。
- **新版 Chrome 的 `place-items: center` 在 `display: block` 也有效**：子元素會縮成內容寬；裡面全是絕對定位的元素時寬度變 0。block 容器要 `place-items: normal`。
- **`nth-of-type` 數的是同標籤**：浮標之間夾了一隻鯨魚（同是 `span`），順序就錯了。用 `data-buoy="1"` 編號。
- **CSS 裡的起始姿勢會把元素藏起來**：JS 沒跑就一片空白。起始姿勢一律寫成 `.js .hero__island { --o: 0 }`，`<head>` 第一行加上 `html.js`；減少動態時馬上 `jumpToEnd()`。
- **背景分頁的 rAF 很慢**：驗證時用 `tl.seek()` / `tl.progress()`，不要只看畫面。

## 13. 學習路線

1. 實驗室 01：把速度調成 ×0.25，看三幕怎麼一層層疊上去；對照下方時間軸圖。
2. 打開 `js/hero.js`，把 `T.hero.seaGap` 從 .47 改成 0，看「幕」的相對時間怎麼一起移動。
3. 實驗室 02：調「留多久／每多久」，感受 class 脈搏和 keyframes 的差別（中途被打斷不跳格）。
4. 在示範頁挑一個元素，只寫 CSS 的 `.is-on` 姿勢，再在劇本裡加一行 `cls()` 讓它出場。
5. 實驗室 08：改 `data-dist` 與 `--away-r`，找出你的「散開」語氣。
6. 原創練習：用同樣的「劇本 + class」做一個完全不同主題的開場（例如書店開門、太空站上線），只保留三幕和相對 label，形狀全部換掉。

## 14. 檔案

| 檔案 | 說明 |
|---|---|
| `index.html` | 示範頁 |
| `detail.html` | 內頁 |
| `lab.html` | 實驗室 |
| `動畫拆解筆記.md` | 這份筆記 |
