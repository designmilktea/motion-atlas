/* =========================================================
   core.js — Scene Kit 的共用工具（window.SK）
   原站把這些拆成很多小模組（motion / easing / math / blink / viewport…），
   這裡集中成一個檔案，方便對照閱讀。
   ========================================================= */
(() => {
  const SK = (window.SK = window.SK || {});

  /* ---------- 時間表：所有數字集中在這裡，實驗室的時間軸圖直接讀它 ---------- */
  SK.T = {
    pre: {
      steps: [0.28, 0.54, 0.78, 1], // 進度只停在這四格（誠實但不碎）
      step: 0.32,                   // 每格 0.32s power3.out
      gap: 0.44,                    // 兩格之間至少隔 0.44s
      minWait: 3,                   // 真實進度跟不上時，3 秒後照樣往前走
      cap: 9,                       // 9 秒強制結束（絕不讓人卡住）
      stable: { frame: 22, count: 3, max: 500 }, // 連續 3 幀 ≤22ms 才開幕（最多等 500ms）
      // 出場時間軸：preloader.js 直接讀這張表（k = 程式用的鍵）
      exit: [
        { k: 'run', label: '跑者消失 --_run', at: 0, dur: 0.14, ease: 'none' },
        { k: 'set', label: '外圈收進月亮 --_set', at: 0.26, dur: 0.36, ease: 'back.out(1.9)' },
        { k: 'burst', label: '星火迸開 --_burst', at: 0.56, dur: 0.3, ease: 'back.out(3)', each: 0.05, n: 8 },
        { k: 'squash', label: '蓄力壓扁 --_squash', at: 0.98, dur: 0.2, ease: 'power2.inOut' },
        { k: 'open1', label: '光圈開到月亮 --_open', at: 1.18, dur: 0.26, ease: 'power2.in' },
        { k: 'open2', label: '光圈開滿畫面 --_open', at: 1.44, dur: 0.72, ease: 'power2.out' },
      ],
    },
    // 主視覺時間軸（0 = 光圈開始打開）：hero.js 直接讀這張表，改這裡就改動畫
    hero: [
      { k: 'title', label: '標題逐字浮上', at: 0, dur: 0.8, ease: 'back.out(1.4)', each: 0.06, n: 8 },
      { k: 'pillA', label: '膠囊 A 彈出', at: 0.85, dur: 0.35, ease: 'back.out(1.7)' },
      { k: 'names', label: '副標左右滑入', at: 0.9, dur: 0.9, ease: 'power3.out' },
      { k: 'mid', label: '中線展開', at: 0.95, dur: 0.3, ease: 'power2.out' },
      { k: 'card', label: '借書卡逐行', at: 1.0, dur: 0.35, ease: 'power2.out', each: 0.06, n: 4 },
      { k: 'pillB', label: '膠囊 B 彈出', at: 1.15, dur: 0.35, ease: 'back.out(1.7)' },
      { k: 'invite', label: '邀請函擦出', at: 1.15, dur: 0.5, ease: 'power2.out' },
      { k: 'tail', label: '尾線展開', at: 1.25, dur: 0.3, ease: 'power2.out' },
      { k: 'bars', label: '條碼長出', at: 1.25, dur: 0.3, ease: 'power2.out', each: 0.04, n: 12 },
      { k: 'stamp', label: '月亮章（只加 class）', at: 1.3, dur: 0.8, ease: 'CSS transition' },
      { k: 'cue', label: '捲動提示', at: 1.35, dur: 0.4, ease: 'power2.out' },
      { k: 'grid', label: '格子點亮', at: 1.45, dur: 0.2, ease: 'none', each: 0.012, n: 48 },
      { k: 'frame', label: '插畫框擦開', at: 1.55, dur: 0.6, ease: 'power3.out' },
      { k: 'photo', label: '插畫對焦', at: 1.6, dur: 1.1, ease: 'power2.out' },
      { k: 'call', label: '索書號打字', at: 1.79, dur: 0.01, ease: 'none', each: 0.03, n: 14 },
      { k: 'decor', label: '裝飾圓畫線', at: 2.0, dur: 0.8, ease: 'power2.inOut', each: 0.1, n: 2 },
      { k: 'nav', label: '導覽字距收合', at: 2.1, dur: 0.45, ease: 'power2.out', each: 0.05, n: 5 },
      { k: 'rail', label: '側欄刻度', at: 2.3, dur: 0.3, ease: 'back.out(2)', each: 0.06, n: 3 },
      { k: 'labels', label: '側欄文字擦出', at: 2.5, dur: 0.4, ease: 'power2.out', each: 0.06, n: 3 },
      { k: 'stars', label: '星星彈出', at: 2.51, dur: 0.5, ease: 'back.out(2)', each: 0.08, n: 3 },
      { k: 'orbit', label: '軌道畫出', at: 2.6, dur: 0.75, ease: 'power2.inOut' },
      { k: 'theme', label: '主題鈕淡入', at: 2.6, dur: 0.4, ease: 'power2.out' },
      { k: 'loops', label: '常駐循環開始', at: 3.3, dur: 0, ease: '—' },
    ],
  };
  /** 取出時間表的一列：SK.row(SK.T.hero, 'title') */
  SK.row = (rows, k) => rows.find((r) => r.k === k);
  /** 一列的總長度（含 stagger） */
  SK.span = (r) => r.dur + (r.each || 0) * ((r.n || 1) - 1);
  /** 讓旋轉停在 180° 的整數倍：四角星停下來時一定是正的（原站 ruleStar 的公式） */
  SK.rollSpin = (lengthPx, per = 240) => Math.max(1, Math.round((lengthPx / per) * 2)) * 180;

  /* ---------- reduced motion：讀一次 + 監聽改變（原站 motion.js） ---------- */
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  SK.reduced = () => mq.matches;
  SK.onReduced = (fn) => {
    const h = (e) => fn(e.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  };
  const syncReducedClass = () => document.documentElement.classList.toggle('is-reduced', mq.matches);
  syncReducedClass();
  mq.addEventListener('change', syncReducedClass);

  /* ---------- 數學 ---------- */
  SK.clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  /** 進度窗口：把 p 在 [a, b] 這段重新對應到 0–1（原站到處用的 k()） */
  SK.win = (p, a, b) => (b <= a ? (p >= b ? 1 : 0) : SK.clamp((p - a) / (b - a)));
  SK.lerp = (a, b, t) => a + (b - a) * t;
  /** 可重現的亂數：同樣的 (i, salt) 永遠得到同一個值 → 每次重播閃爍都一樣 */
  SK.seeded = (i, salt) => ((((i + 1) * (salt + 7) * 9301 + 49297) % 233280) / 233280);

  /* ---------- 寫 CSS 變數：只在值改變時才寫（每幀呼叫也不浪費） ---------- */
  const cache = new WeakMap();
  SK.setVar = (el, name, value, digits = 4) => {
    if (!el) return;
    const v = typeof value === 'number' ? value.toFixed(digits) : String(value);
    let m = cache.get(el);
    if (!m) cache.set(el, (m = {}));
    if (m[name] === v) return;
    m[name] = v;
    el.style.setProperty(name, v);
  };

  /* ---------- 切字：整句給 aria-label，每個字 aria-hidden + --i ---------- */
  SK.splitChars = (el) => {
    if (!el || el.dataset.split === 'done') return el ? [...el.querySelectorAll('.ch')] : [];
    const text = el.textContent;
    el.setAttribute('aria-label', text.trim());
    el.textContent = '';
    [...text].forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--i', i);
      s.textContent = c === ' ' ? ' ' : c;
      el.append(s);
    });
    el.dataset.split = 'done';
    return [...el.querySelectorAll('.ch')];
  };

  /* ---------- 開場的兩個訊號（原站用 Promise 讓各模組互等） ---------- */
  let revealResolve, doneResolve;
  SK.intro = {
    reveal: new Promise((r) => (revealResolve = r)), // 光圈開始打開 → 主視覺可以開始進場
    done: new Promise((r) => (doneResolve = r)),     // preloader 完全移除
    _reveal: () => revealResolve(),
    _done: () => doneResolve(),
  };

  /* ---------- 重設 transition 後重播（Frame Kit 學到的坑） ---------- */
  SK.replayClass = (els, cls = 'is-in') => {
    els.forEach((e) => { e.classList.add('fx-reset'); e.classList.remove(cls); });
    void document.body.offsetWidth;
    els.forEach((e) => e.classList.remove('fx-reset'));
    void document.body.offsetWidth;
    els.forEach((e) => e.classList.add(cls));
  };
})();
