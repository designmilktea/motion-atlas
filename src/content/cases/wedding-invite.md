---
site: "私人婚禮邀請網站"
url: ""
title: "捲動是播放頭，效能會自己退一步"
date: 2026-12-16
builtWith: "Astro · GSAP · Lenis · WebGL2"
architecture: "單一 ticker 場景驅動"
kitName: "Scene Kit"
tags: ["GSAP", "Lenis", "WebGL2", "CSS 變數", "color-mix", "clip-path", "SVG stroke-dash", "IntersectionObserver", "@property"]
techniques: ["開場 loader", "分段進度 loader", "光圈開幕", "互補遮罩數字", "絕對時間戳時間軸", "延後常駐循環", "模糊對焦", "延遲階梯", "捲動 scrub 時間軸", "種子閃爍", "收束弧線", "滾動的星", "圓環進度弧", "章節交疊", "速度傾斜", "場景變暗", "光球顆粒背景", "品質自動降級", "reveal 重置", "游標拖尾", "點擊星火"]
stats:
  - { label: "easing", value: "14" }
  - { label: "keyframes", value: "47" }
  - { label: "JS 模組", value: "37" }
snippet: |
  // 全站唯一的 rAF：gsap.ticker 依序帶動 Lenis 與每個場景
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  SK.scene(letter, (p) => {
    head.time(SK.win(p, .30, .50));   // 捲動 = 播放頭
    body.time(SK.win(p, .50, .94));
  });
  // 旋轉停在 180° 的倍數 → 四角星停下來一定是正的
  const spin = Math.max(1, Math.round(len / 240 * 2)) * 180;
---
> 分析日期：2026-12-16。方法：下載首頁 HTML、內嵌 CSS（約 24.5 萬字元）與 37 個 JS 模組（共 323 KB），在 1440×900 與 375×812 實際捲完整頁並截圖。
> 原站是一對新人的私人婚禮邀請網站。**這份筆記和示範站都不包含任何個人資料**（姓名、日期、場地、照片、回覆表單內容），網域也不列出。
> 示範網站「星野夜讀館」是虛構品牌，插畫全部是原創 SVG，沒有使用原站的任何素材、文案、字體或配色。

## 0. 一句話結論

Astro＋GSAP＋Lenis＋WebGL2 的婚禮邀請頁（網域與個人資料不列出）。全站只有一個 gsap.ticker，帶動平滑捲動與一張排序過的場景工作表；每個場景把捲動進度切成窗口去 scrub 暫停的時間軸。分段跳的圓餅進度、月亮變成窗口的光圈開幕、整頁一起暗下來的場景，以及捲動掉幀時自動降級的光球背景。

**這是一個「單一 ticker 驅動捲動場景」的網站**：全站只有一個 `requestAnimationFrame`（`gsap.ticker`），它依序帶動 Lenis 平滑捲動、一張依 order 排序的「每幀工作表」（每個捲動場景、視差、WebGL 背景都登記在裡面），再加上一個會自己降級的品質監測器。每個場景都是同一個套路：**算出「這一段捲了幾成」→ 切成小窗口 → 拿去 scrub 一條暫停的 GSAP 時間軸，或寫進 CSS 變數**。最搶眼的是開場：分段跳的圓餅進度、等幀率穩定後「月亮變成窗口」的光圈開幕，接著 22 個元素照一張絕對時間表進場。

和 Atlas 前三篇的對照：

| | toyota-battery | kusumusubi | veryman | **這一篇** |
|---|---|---|---|---|
| 組織方式 | 命令式時間軸 | 宣告式進場 | 元件化生命週期 | **單一 ticker + 場景工作表** |
| 動畫引擎 | CSS | CSS transition | GSAP + CSS | **GSAP（只補數字）+ CSS 變數 + WebGL2** |
| 捲動 | 原生 | 原生 | Lenis → ScrollTrigger | **Lenis → 自己算的 progress（ScrollTrigger 全站只用 1 次）** |
| 最值得學 | 單一觸發多段編舞 | 進場與 hover 時間分離 | 換頁只換容器 | **捲動是播放頭、效能自動降級** |

## 1. 技術堆疊

| 層 | 用什麼 | 在這個站負責 |
|---|---|---|
| 框架 | Astro（靜態輸出，37 個 JS chunk） | 每個區塊一支 `<script>` 模組 |
| 時間 | GSAP 3 + `gsap.ticker` | 時間軸（8 條）、全站唯一的 rAF |
| 捲動 | Lenis 1.3（打包在 frameLoop 裡，`autoRaf: false`） | 平滑捲動；reduced motion 時直接 destroy |
| 場景 | 自寫的 frameLoop 工作表 `A(fn, order)` | 每個場景每幀讀 scrollY 自己算 progress |
| 背景 | WebGL2 fragment shader（OrbBackground） | 光球 metaball、顆粒、墨點、潑墨粒子、暗角 |
| 照片 | WebGL2（FilmPhoto） | 底片色調、老化、刮痕、閃爍、章節交疊 |
| 小互動 | DOM + CSS keyframes | 游標拖尾、點擊星火、彈出、閃爍格子 |

`scan_motion.py` 統計：`@keyframes` 47 支、`cubic-bezier` 14 種、`prefers-reduced-motion` CSS 17 次 / JS 1 次（但 JS 有一支 `motion.js` 集中監聽、給所有模組訂閱）、`clip-path` 57 次、`@property` 5 個、IntersectionObserver 11 個。

## 2. 架構

```
            ┌──────────── gsap.ticker（全站唯一的 rAF，lagSmoothing(0)）
            │
            ├─ Lenis.raf(t)                 平滑捲動（wheel 倍率 = 0.65 × clamp(視窗高/900, 1, 2.5)）
            ├─ 工作表（依 order 排序）
            │    ├─ is-scrolling 偵測        停 150ms 才拿掉 class
            │    ├─ 視差 [data-parallax]     幾何快取，寫 style.translate
            │    ├─ Message 場景 ─┐
            │    ├─ About 場景    ├─ p = (scrollY − top) / (高 − 視窗高) → 窗口 → tl.time() / CSS 變數 / class
            │    ├─ Story 場景    │
            │    ├─ DateVenue 場景┘
            │    └─ 品質監測                  捲動中 90 幀的中位數 > 33ms → 等級 1；> 50ms → 等級 2
            └─ Orb 背景 tick                  讀場景寫好的值（變暗程度、相機位置）再畫
```

**關鍵觀念**：場景不是「捲到某處觸發一段動畫」（那是 ScrollTrigger 的 toggleActions 思維），而是「捲動位置就是播放頭」——每一幀把 progress 換算成時間，直接 `tl.time(x)`。往回捲就倒著播，停下來就停在那一格，沒有「播到一半被打斷」的問題。

開機順序（Layout 模組，每一項都回傳 cleanup 函式）：斷點改變時重新整理的保護 → 恢復閱讀位置（存「區塊 id | 區塊內比例」，不是存 px，所以版面高度變了也回得去）→ iOS 當機後的靜默恢復遮罩 → 品質監測 → `is-scrolling` → 輸入框避開虛擬鍵盤 → 視差 → `[data-flower-pop]` / `[data-reveal]` / `[data-reveal-reset]` / `[data-offscreen-pause]` 的 IntersectionObserver → 點擊星火 → 游標拖尾 → preloader 結束後閒置時預載圖片（Save-Data 時跳過）→ theme-color 跟著主題。

> Kit：`loop.js` 重現 ticker + 工作表 + 品質監測，並把「場景」包成 `SK.scene(el, render)`——**只有 section 靠近畫面時才掛進工作表**（IntersectionObserver），progress 沒變就不呼叫 render。

## 3. 開場 Preloader

### 進度：誠實，但不碎

| 規則 | 數值 |
|---|---|
| 進度只停在這幾格 | 28% → 54% → 78% → 100% |
| 每格的補間 | 0.32s `power3.out` |
| 兩格之間至少隔 | 0.44s |
| 真實進度來源 | 字型 `document.fonts` + 主視覺圖片 + `window.load` |
| 真實進度跟不上時 | 3 秒後照樣往前走 |
| 硬上限 | 9 秒一定結束 |
| 開幕前 | 等「連續 3 幀 ≤ 22ms」，最多等 500ms |

為什麼不直接顯示真實百分比？真實進度會 0 → 3 → 3 → 3 → 97 這樣亂跳；切成四格，每格都有一個好看的補間，又不會說謊（沒到就不跳）。為什麼要等穩定幀？剛載完時主執行緒正在解析、編譯、上傳貼圖，這時開幕，第一個畫面一定卡。

### 出場時間軸（GSAP 只補 CSS 變數）

| 時間 | 變數 | 長度 | ease | 畫面 |
|---|---|---|---|---|
| 0 | `--_run` → 0 | 0.14s | none | 沿圓周跑的小記號消失 |
| 0 | 數字 opacity → 0 | — | — | |
| 0.26 | `--_set` → 1 | 0.36s | `back.out(1.9)` | 外圈「卡」進圓餅 |
| 0.56 | 星火 `--_burst` → 1 | 0.3s、stagger 0.05 從中間 | `back.out(3)` | 8 顆星火迸開 |
| 0.98 | `--_squash` → 0.955 | 0.2s | `power2.inOut` | 蓄力壓扁 |
| 1.18 | `--_open` → 1、`--_squash` → 1 | 0.26s | `power2.in` | 洞開到剛好等於圓餅 |
| 1.44 | `--_open` → 對角線 × 1.08 | 0.72s | `power2.out` | 洞開滿整個畫面 |

CSS 端全部從變數推出來：圓餅 = `stroke-dasharray` 跟著 `--_p`；光圈 = `radial-gradient` 的透明半徑跟著 `--_open`；數字畫兩份（淺色 / 墨色），各自用互補的遮罩切開，所以圓餅蓋到哪裡，數字就在哪裡變色。手機版開幕後，那個圓還會飛進右上角的選單按鈕（`--_fx` `--_fy` `--_shrink`，0.72s `power2.inOut`）。減少動態時：直接 0.3s 淡出（延遲 0.4s）。

> Kit：`SK.Preloader(el, options)` 是一個可重複使用的函式，首頁和實驗室第 01 格跑的是同一份程式；時間全部讀 `SK.T.pre`。數字遮罩用 `conic-gradient`（原站用圓餅形狀本身當遮罩，效果相同）。手機飛進選單那段沒有重現。

## 4. 主視覺：一張絕對時間表

0 = 光圈開始打開（不是頁面載入）。字型最多等 1.5 秒（和 timeout 賽跑），沒到也開始。

| 時間 | 元素 | 動畫 |
|---|---|---|
| 0 | 大標逐字 | yPercent 120→0、skewX 8→0、blur 6→0；0.8s `back.out(1.4)`、stagger 0.06 |
| 0.85 | 膠囊標籤 1 | scale 0.8→1；0.35s `back.out(1.7)` |
| 0.9 | 左右兩個名字 | x ±64 → 0、blur 5；0.9s `power3.out` |
| 0.95 | 中線 | scaleX |
| 1.0 | 日期地點等小字 | blur 4 → 0、stagger 0.06 |
| 1.15 | 膠囊 2、邀請函 | 彈出；clip-path 擦出 0.5s |
| 1.25 | 尾線、條碼 | scaleX；scaleY stagger 0.04 |
| 1.3 | 花 | scale 0.4、rotate −12 → 0；0.7s `back.out(1.6)` |
| 1.45 | 背景格子 | stagger 0.012（幾十格） |
| 1.55–1.6 | 照片框 / 照片 | clip 擦開；scale 1.08、blur 12 → 0，1.1s `power2.out` |
| 1.79 | 條碼文字 | 逐字打出，stagger 0.03 |
| 1.95 | 花 | 加 `.is-pop`（交給 CSS transition） |
| 2.0–2.6 | 裝飾圓、導覽字距、側欄、星星、軌道 | 畫線 / letter-spacing 0.08em→0 / 彈出 / 擦出 |
| 3.3 | — | 加 `.is-loops-live`：**所有常駐 CSS 循環這時才開始** |

三個細節：
1. **絕對時間**，不用 `'<'`、`'+=0.2'`：22 個元素互相牽動，用相對位置改一個會全部位移。
2. **`will-change` 只在進場期間開**，結束後 0.2s `clearProps`（一直開著會佔記憶體、也會讓文字變糊）。
3. **常駐循環延後**：星星閃、格子閃、軌道旋轉都綁在 `.hero.is-loops-live` 底下。進場時畫面只有一個焦點，也不跟進場搶效能。減少動態時 `tl.progress(1)`——直接給結果。

> Kit：`hero.js` 讀 `SK.T.hero` 這張表排時間軸，實驗室的時間軸圖也讀同一張表——**改表就同時改動畫和圖**。「花的彈出」在 kit 是「月亮章」，時間軸在 1.3s 只做一件事：加 class。

## 5. 捲動場景

每個場景都是：很高的 section + `position: sticky` 的釘住層 + 每幀算 `p`。原站用 `k(p, a, b)` 這個小函式切窗口（kit 叫 `SK.win`）：

```js
const win = (p, a, b) => clamp((p - a) / (b - a));   // p 在 [a, b] 這段 → 0–1
```

### 5-1 Message（kit：館長的話）

| 窗口 | 發生什麼 | 做法 |
|---|---|---|
| 前段 | 四角的小星火飛向中心 | 起點→終點的直線，加上「垂直方向 × sin(πe) × 彎度」→ 每顆走一條弧線 |
| 接著 | 卡片從一個點綻開 | `clip-path` 每幀重算（原站是一條由圓弧組成的 `path()`） |
| 標題段 | 色帶擦入→擦出、字母閃爍出現 | 暫停的時間軸 `U`，`U.time(win(p, .14, .308))` |
| 內文段 | 星沿著一條直線滾下，段落跟著出現 | 暫停的時間軸 `W`，`W.time(win(p, .308, .826))` |

兩個值得抄的寫法：
- **內文出現的時間 = 段落在線上的位置**：`start = (段落頂 − 線頂) / 線長 − 0.04`。星滾到哪，字就出現到哪；改版面不用改時間。每行 `y 10、blur 5 → 0`，0.1、stagger 0.022。簽名章在 0.84 彈出（scale 1.35、rotate −6，`back.out(1.7)`）。
- **字母閃爍用種子亂數**：每個字閃 2–4 次、每次長短不同，但同一個字每次都一樣（`u(n, salt)` 這種固定輸入的雜湊）。可重現 = 可以調。

### 5-2 滾動的星（ruleStar）

```js
spin = Math.max(1, Math.round((線長 / 240) * 2)) * 180;   // 總旋轉量取 180° 的整數倍
rotate = progress * spin;
```

四角星每 90° 對稱一次。總旋轉量取 180° 的倍數，**停下來時一定是正的**；看起來大約每 120px 轉半圈，像在滾。progress 用 `scrollY + 視窗高 × 0.55` 算（以畫面偏下的位置為準）。

### 5-3 About（kit：館藏）

原站：釘住後鏡頭平移（`--_pan-x`）、放大（`--_zoom`）、旋轉（`--_spin` = −180° × (1 − u)）、依位置傾斜（`--_tilt`），最後交棒給下一段（`is-handoff`）。

> Kit：改成「釘住 + 橫向平移 + 依捲動**速度**傾斜」，停下來每幀往 0 靠 12% 自然回正。這需要每幀都跑，所以 `SK.scene(..., { every: true })`。

### 5-4 Story（kit：年表）

- 圓形照片框外有一圈**進度弧**：SVG `A` 指令依角度畫（超過 180° 要切大弧旗標，360° 要拆成兩段）。
- 弧的尖端有一顆星，滾動角度一樣用「180° 整數倍」公式。
- 章節之間是**交疊**而不是硬切：每章最後一段，下一張（upper）淡入、這一張（lower）「變舊」退場。原站用 WebGL 的 FilmPhoto 做底片色調、褪色、暈光、刮痕、閃爍，並用 `--_age` 控制老化程度。
- 年份、說明、縮圖用事件 `storyphotochange` / `storyphotoblend` 同步。

> Kit：FilmPhoto 換成 CSS `filter: sepia() contrast() blur()` 跟著 `--_age`；交疊比例 `--_mix`。

### 5-5 DateVenue（kit：開館時間）

捲進來時把 `--scene-darken` 從 0 寫到 1，**寫在 `<html>` 上**：背景、文字、導覽、WebGL 背景（讀同一個值）、`theme-color` 一起變暗——整個房間的燈暗下來，而不是某個區塊換色。另有引導線（`--_line-x` / `--_lead`）、每個元素自己的 `--_p --_q --_r`、星星依序彈出。

> Kit：`--bg-live: color-mix(in oklab, var(--bg), var(--night) calc(var(--scene-darken) * 100%))`，日夜主題和場景變暗用 color-mix 疊在一起，不用寫兩套色。彈出用遲滯（0.42 以上彈出、0.30 以下才收回），在邊界附近捲動不會一直閃。

### 5-6 一般 reveal 與重置

- `[data-reveal]` 進畫面加 `.is-in`（依 `data-reveal-margin` 分組共用 observer）。
- `[data-reveal-reset]`：元素**從下方離開**（使用者往回捲）時重置，重置時先加 `.is-resetting` 關掉 transition——和 Frame Kit 修 lab 重播按鈕的 `.fx-reset` 是同一招。
- `[data-offscreen-pause]`：畫面外（rootMargin 25%）加 `.is-offscreen`，CSS 暫停循環。

## 6. WebGL2 背景（OrbBackground）

一支 fragment shader 疊了五層：

| 層 | 做法 |
|---|---|
| 光球 | metaball：每顆貢獻 r²/d²，加總後 smoothstep 切出柔邊 → 球靠近時像水銀融合 |
| 顆粒 | 每像素雜湊，**中間調最強**（`1 − |2·亮度 − 1|`），像底片 |
| 墨點 | 格子點陣，越暗的地方點越多 |
| 潑墨粒子 | 一秒只跳幾次位置（`uBlueJumpFps`；減少動態時 = 0） |
| 暗角 | 中心到邊緣的平方衰減 |

原站註解裡寫著實測：墨點改成只掃「最近的 2×2 格」（原本 3×3），再加「這格有沒有點」的提早跳出（98% 的格子是空的），**43 → 88 fps**。

> Kit：`SK.Orb(canvas, options)` 重寫了光球、顆粒、墨點、暗角四層（沒做潑墨粒子），同樣是 2×2 + early exit；顆粒每秒只換 12 次；品質 1 時 DPR 降到 1、品質 2 時每 2 幀畫 1 次；WebGL2 不支援就退回 CSS 漸層（`html.no-webgl`）；處理 context lost / restored。

## 7. 品質自動降級

| 條件 | 動作 |
|---|---|
| 開頁 3 秒內 | 不判斷（載入期間本來就慢） |
| 只取「捲動中」的幀、略過 > 250ms 的空檔 | 收集 90 幀，算中位數 |
| 中位數 > 33ms（< 30fps） | 等級 1：背景 DPR → 1、裝飾停住 |
| 中位數 > 50ms（< 20fps） | 等級 2：背景每 2 幀畫 1 次 |
| 一旦降級 | 只降不升（來回切換反而更卡） |

為什麼用中位數不用平均？偶爾一幀 200ms（GC、載圖）會把平均拉爆，中位數只看「平常」的狀態。

> Kit：`loop.js` 的品質監測，事件 `sk:quality`；網址加 `?quality=1` 或 `?quality=2` 可以直接測。

## 8. 小互動

| 效果 | 原站數值 | 重點 |
|---|---|---|
| 游標拖尾 | 白天：星 / 圓的 12 格序列；晚上：點 / 光暈 / 環；每 20px 蓋一個（按住 10px）、抖動 16px、傾斜 ±24°；一次移動最多補 8 個；節點池重複用 | 只在 `(any-hover: hover)`；印章動畫 0.42s `step-end`（一格一格跳，不是平滑淡出） |
| 點擊星火 | pointerdown 8 顆：拋出（translate）＋落下＋旋轉縮小三層動畫 | 只在有 hover 的裝置、減少動態時關閉 |
| 彈出 `[data-flower-pop]` | IO（rootMargin −12%）加 `.is-pop`，translate＋rotate 用 back 曲線 transition | 起點、角度都是 CSS 變數，每朵花可以不同 |
| 格子閃爍 | `step-end` 的 keyframes、每格自己的 `--_dur` `--_delay` | 綁在 `.is-loops-live` 底下 |

## 9. 漸進增強與保險

- `<head>` 內嵌腳本先加 `html.js`；**沒有 JS 時頁面直接是完成狀態**（所有初始狀態都由 JS 設定，或寫在 `.js` 底下）。
- `is-entering` 有 2.5 秒保險：preloader 還在、頁面還沒 load、或主視覺還沒開始時再等一輪，否則強制解除——JS 出錯也不會整頁空白。
- 日夜主題：localStorage，沒有就看 `prefers-color-scheme`；`theme-color` meta 跟著變。
- `?no-preloader` 或 sessionStorage 可以跳過開場。
- 減少動態：Lenis 直接 destroy、時間軸 `progress(1)`、shader 停止跳動——是「給結果」，不是「什麼都不給」。

## 10. Easing 與時間 token

| 用途 | 原站 |
|---|---|
| 進場主力 | `power3.out`、`power2.out` |
| 彈出 | `back.out(1.4–3)`（越小的元素越彈） |
| 雙向（擦出、畫線、壓扁） | `power2.inOut` |
| 星火拋出 | `cubic-bezier(.16, 1, .3, 1)`（全站最常用，8 次） |
| 對稱循環 | `cubic-bezier(.65, 0, .35, 1)`、`cubic-bezier(.37, 0, .63, 1)`（sine in-out） |
| 時長 | 微互動 0.14–0.36s、進場 0.5–0.9s、照片對焦 1.1s、循環 2.4–11s |

## 11. 原站的取捨 → Kit 的處理

| 原站 | 取捨 / 問題 | Kit |
|---|---|---|
| 整頁 38,223px（1440×900），Story 一段就 16,425px（約 18 個畫面） | 為了慢慢說故事，但捲動很長、容易累 | 四個場景 300–520svh |
| 時間數字散在各模組，打包後是單字母常數 | 學習與調整都很難 | 全部集中到 `SK.T`，程式和圖表讀同一張表 |
| FilmPhoto 用第二個 WebGL context | 效果細緻，但兩個 context 都要處理 lost / restore | 改用 CSS filter；只保留背景一個 WebGL |
| 內文要等星滾到才出現 | 快速捲動的人會短暫看不到字 | 保留（是這個場景的核心），但減少動態時全部直接顯示 |
| 手機開幕後圓飛進選單、斷點重整保護、閱讀位置恢復、iOS 當機遮罩、輸入框避開鍵盤、Android 字級修正 | 真實上線需要，教學示範太重 | **沒有重現**，列在這裡給你上線前檢查 |

**做得好、值得照抄**：單一 ticker；場景只算數字、外觀交給 CSS；絕對時間表；常駐循環延後；等穩定幀再開幕；品質用中位數判斷且只降不升；旋轉停在對稱角度的倍數；種子亂數；閱讀位置存「區塊 + 比例」；每個模組回傳 cleanup。

## 12. 可借用的原理

> 給「原創模式」用：借**意圖與結構**，換掉**形狀、方向、節奏、觸發、素材**。

### 等它準備好，再開幕
- **意圖**：載入畫面要誠實（不假裝很快），但不能碎；開幕那一刻一定要順。
- **原站做法**：進度只停 28 / 54 / 78 / 100，每格 0.32s `power3.out`、至少隔 0.44s；3 秒後強制往前、9 秒上限；開幕前等連續 3 幀 ≤ 22ms（最多 500ms）。
- **可以換的變數**：格數（3–5 格）、進度的形狀（圓餅 → 書頁翻到第幾頁、蠟燭燒到哪）、真實進度的來源（字型、關鍵圖片、API）。
- **不適合**：常回訪的工具型網站——第二次以後就該跳過（sessionStorage）。
- **Atlas 技法**：分段進度 loader

### 載入畫面變成第一個窗口
- **意圖**：從 loader 到頁面不是「切換」，而是同一個東西的延續——loader 的主角直接變成看進頁面的洞。
- **原站做法**：圓餅填滿 → 外圈收進來 → 星火迸開 → 壓扁蓄力 → 洞先開到剛好等於圓（0.26s `power2.in`），再開滿畫面（0.72s `power2.out`）。
- **可以換的變數**：洞的形狀（圓 → logo、鑰匙孔、書本）、開法（radial-gradient → clip-path → mask-image）、蓄力的方式。
- **不適合**：品牌主角不是封閉形狀時（硬做會很怪）。
- **Atlas 技法**：光圈開幕、互補遮罩數字

### 一張時間表指揮二十個演員
- **意圖**：多元素進場要有「一個焦點接一個焦點」的秩序，並且讓設計者能用表格討論與調整。
- **原站做法**：22 個元素全部用絕對時間（0、0.85、0.9…3.3s）；常駐循環等 3.3s 加 `.is-loops-live` 才開始；`will-change` 進場後清掉。
- **可以換的變數**：順序（大標先 → 照片先）、節奏（緊湊 2s → 舒緩 4s）、最後一拍要交給誰（循環、捲動提示、聲音）。
- **不適合**：會重複觀看的區塊（每次都等 3 秒）——只用在第一次進場。
- **Atlas 技法**：絕對時間戳時間軸、延後常駐循環、模糊對焦、延遲階梯

### 捲動是播放頭，不是開關
- **意圖**：讓讀者用自己的速度「翻」動畫：往回捲就倒帶、停下來就停在那一格；內容出現的位置跟著視覺引導走。
- **原站做法**：把 section 的 progress 切窗口，`tl.time(win(p, a, b))` scrub 暫停的時間軸；段落的開始時間 = 它在引導線上的位置。
- **可以換的變數**：引導物（滾動的星 → 墨水線、書籤、月亮）、窗口怎麼切、時間軸裡放什麼。
- **不適合**：需要快速瀏覽的內容（文件、商品列表）——字被動畫「鎖住」很煩。
- **Atlas 技法**：捲動 scrub 時間軸、收束弧線、滾動的星、圓環進度弧、章節交疊

### 停下來的時候要是正的
- **意圖**：會旋轉的圖形，最後一格一定要停在好看的角度；不然整段動畫的結尾看起來像出錯。
- **原站做法**：總旋轉量 = `max(1, round(長度 / 240 × 2)) × 180°`，四角星每 90° 對稱。
- **可以換的變數**：對稱角（五角星 72°、六角 60°）、每轉一圈的距離、是否和路徑長度綁在一起。
- **不適合**：沒有對稱性的圖形（例如箭頭）——改成「轉整圈」。
- **Atlas 技法**：滾動的星

### 燈慢慢暗下來
- **意圖**：故事進入「晚上 / 重要時刻」，不是某個區塊換色，而是整個房間（背景、導覽、WebGL、瀏覽器 UI）一起暗下來。
- **原站做法**：捲動時把 `--scene-darken` 0→1 寫到 `<html>`，所有顏色、shader、`theme-color` 都讀這一個值。
- **可以換的變數**：方向（暗 → 亮、冷 → 暖、黑白 → 彩色）、範圍（整頁或只有背景）、時機。
- **不適合**：每一段都在變（失去意義）；對比度在中間值會不夠的配色——一定要檢查 0.5 的狀態。
- **Atlas 技法**：場景變暗

### 效能是設計的一部分
- **意圖**：豐富的效果不能犧牲慢裝置；與其擋掉，不如讓它自己優雅地退一步。
- **原站做法**：捲動中 90 幀中位數 > 33ms → DPR 1、裝飾停；> 50ms → 每 2 幀畫 1 次；畫面外暫停；捲動中暫停循環；shader 2×2 + early exit（43 → 88fps）。
- **可以換的變數**：降級的門檻、每一級拿掉什麼（顆粒、粒子、模糊、陰影）、要不要告訴使用者。
- **不適合**：沒有重效果的網站（多餘）。
- **Atlas 技法**：品質自動降級、光球顆粒背景

### 可重現的隨機
- **意圖**：要「自然、不整齊」的感覺，但每次載入都一樣，才能調、才能截圖驗收。
- **原站做法**：閃爍字、格子節奏、拖尾抖動都用固定輸入的雜湊 `u(n, salt)`。
- **可以換的變數**：雜湊函式、salt（同一組元素換一種節奏）、哪些地方真的需要每次不同（點擊星火可以用 Math.random）。
- **不適合**：需要「每次都驚喜」的效果。
- **Atlas 技法**：種子閃爍、游標拖尾、點擊星火

## 13. Scene Kit 用法

### 檔案

```
scene-kit/
├── index.html          示範站（虛構品牌「星野夜讀館」）
├── lab.html            實驗室：12 格可操作 + 兩張時間軸圖
├── css/
│   ├── tokens.css      顏色、字體、曲線；--scene-darken 與 color-mix
│   ├── base.css        版面（沒有 JS 時看到的就是這份）
│   ├── motion.css      動畫的外觀：preloader、循環、彈出、reveal、拖尾、減少動態
│   └── lab.css
└── js/
    ├── core.js         SK.T 時間表、win / lerp / seeded / setVar / splitChars / rollSpin
    ├── loop.js         gsap.ticker + Lenis + 工作表 + 品質監測 + SK.scene
    ├── orb.js          SK.Orb：WebGL2 背景
    ├── preloader.js    SK.Preloader：分段進度 + 穩定幀 + 光圈
    ├── hero.js         主視覺時間軸（讀 SK.T.hero）
    ├── scenes.js       四個捲動場景 + reveal / 畫面外暫停 / 導覽標示
    ├── pointer.js      SK.trail、SK.burst、SK.clickBursts
    ├── boot.js         把上面接起來（每項回傳 cleanup）
    └── lab.js
```

### API

| 呼叫 | 用途 |
|---|---|
| `SK.loop.add(fn, order)` | 掛一個每幀工作，回傳取消函式（order 小的先跑） |
| `SK.scene(section, render, { every })` | 捲動場景；`render(p)` 收到 0–1；只在靠近畫面時執行 |
| `SK.win(p, a, b)` | 切窗口 |
| `SK.setVar(el, '--x', v)` | 寫 CSS 變數，值沒變就不寫 |
| `SK.rollSpin(長度)` | 讓旋轉停在 180° 的倍數 |
| `SK.arcPath(角度)` | 圓環進度弧的 SVG path |
| `SK.Preloader(el, { tasks, cover, onReveal })` | 開場 |
| `SK.Orb(canvas, { dots, grain, getDark })` | WebGL2 背景 |
| `SK.replayClass(els)` | 先 `.fx-reset` 再重播 transition |
| `SK.jump(y)` | 跳到某位置（Lenis 停住時也能跳） |

### HTML 屬性

| 屬性 / 參數 | 效果 |
|---|---|
| `data-section` | 導覽列依「畫面正中間那條線」標示目前章節 |
| `data-reveal` / `data-reveal-reset` | 進畫面加 `.is-in` / 往回捲離開時重置 |
| `data-pop` + 子元素 `.pop` | 加 `.is-pop` 時從 `--pop-x/y/rot` 彈回原位 |
| `data-offscreen-pause` | 畫面外暫停 CSS 循環 |
| `data-theme-toggle` | 日 / 夜切換（存 localStorage） |
| `?no-preloader` | 跳過開場 |
| `?quality=1` / `?quality=2` | 直接指定品質等級 |

### 常見坑

| 坑 | 原因 | 解法 |
|---|---|---|
| 局部設定 `--scene-darken` 沒效果 | 自訂屬性在「宣告的那個元素」計算，`--bg-live` 已在 `:root` 算好才繼承下來 | 在局部元素上重新宣告 `--bg-live`（實驗室第 11 格） |
| 用 `scrollTo` 跳位置被 Lenis 拉回 | Lenis 自己維護捲動位置 | 用 `SK.jump(y)`（`{ immediate: true, force: true }`） |
| 重播 transition 沒反應 | 移除 class 會倒著播，下一幀加回去等於沒動 | `.fx-reset`（實驗室第 08 格） |
| 進場前閃一下完成狀態 | `fromTo` 的初始值在建時間軸時才套用 | 在 preloader 蓋住畫面時就建好時間軸，等訊號才 `play()` |
| SVG `r` 寫在 CSS 裡 Safari 舊版不認 | `r` 作為 CSS 屬性的支援較晚 | 半徑寫在屬性上 |
| WebGL 畫布第一幀閃黑 | 畫布在第一次 draw 前是黑的 | 畫完第一幀才加 `.is-ready` 淡入 |

## 14. 學習路線

1. **玩實驗室**：01 格按「快網路 / 慢網路」，看紀錄裡哪一格是「真實進度到了」、哪一格是「等滿 3 秒」。
2. **改時間表**：在 `core.js` 把 `SK.T.hero` 的 `title.each` 從 0.06 改成 0.12，重新整理首頁，再看實驗室的圖跟著變。
3. **讀一個場景**：`scenes.js` 的 Letter，對照實驗室 04（scrub）、05（滾動的星）、06（收束弧線），把四個窗口的數字各改一次。
4. **做自己的場景**：複製 Hours 的寫法，做一段「捲動讓背景從冷色變暖色」——只要改 `tokens.css` 的 color-mix 和一個 `SK.win`。
5. **壓力測試**：網址加 `?quality=2`，或在開發者工具把 CPU 降速 6×，看品質監測何時降級；再開系統的「減少動態」，確認每一段都直接顯示結果。

## 15. 檔案

- 示範站：`index.html`（`?no-preloader` 可跳過開場）
- 實驗室：`lab.html`
- 原站下載的檔案只在分析用的暫存資料夾裡讀取，沒有複製進 kit。
