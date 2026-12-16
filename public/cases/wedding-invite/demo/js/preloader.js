/* =========================================================
   preloader.js — 分段進度 → 等幀率穩定 → 光圈開幕
   三個重點：
   1. 進度只停在 28 / 54 / 78 / 100 四格：真實進度到了才往前，但最慢 3 秒也要往前、9 秒一定結束
   2. 開幕前先等「連續 3 幀 ≤ 22ms」：剛載完時主執行緒很忙，這時開幕會卡
   3. 出場時間軸只補間 CSS 變數，圓餅、光圈、星火的外觀全在 motion.css
   SK.Preloader(el, options) 是一個可以重複使用的函式：首頁和實驗室跑的是同一份程式。
   ========================================================= */
(() => {
  const SK = window.SK;
  const T = SK.T.pre;

  /* 用 gsap.ticker 等條件成立（全站只有一個 rAF） */
  const until = (cond) => new Promise((resolve) => {
    if (cond()) return resolve();
    const off = SK.loop.add(() => { if (cond()) { off(); resolve(); } }, -100);
  });

  /* 連續 count 幀都 ≤ frame ms 才算穩定；最多等 max ms */
  function stableFrames() {
    const { frame, count, max } = T.stable;
    let ok = 0, prev = performance.now();
    const start = prev;
    return until(() => {
      const now = performance.now(), dt = now - prev;
      prev = now;
      ok = dt <= frame ? ok + 1 : 0;
      return ok >= count || now - start >= max;
    });
  }

  /**
   * @param {HTMLElement} pre
   * @param {object} o
   *   tasks    真實進度的來源（Promise 陣列），全部完成 = 100%
   *   cover()  光圈最後要開到多大（px），預設 = 視窗對角線一半 × 1.08
   *   onReveal 光圈開始打開時呼叫（主視覺從這裡開始進場）
   *   onStep   每跳一格呼叫（實驗室用來記錄時間）
   */
  SK.Preloader = (pre, o = {}) => {
    const tasks = o.tasks || [];
    const cover = o.cover || (() => (Math.hypot(innerWidth, innerHeight) / 2) * 1.08);
    const dial = pre.querySelector('.pre__dial');
    const nums = pre.querySelectorAll('[data-pre-num]');
    const numBoxes = pre.querySelectorAll('.pre__num');
    const sparks = [...pre.querySelectorAll('.pre__sparks i')];
    const state = { p: 0 };
    const show = () => {
      pre.style.setProperty('--_p', state.p.toFixed(4));
      const n = String(Math.round(state.p * 100));
      nums.forEach((x) => (x.textContent = n));
    };

    let real = tasks.length ? 0 : 1;
    tasks.forEach((t) => t.then(() => (real += 1 / tasks.length)));
    const t0 = performance.now();
    const sec = () => (performance.now() - t0) / 1000;

    function exit(resolve) {
      const r = (dial.offsetWidth / 2) * 0.76;                 // 月亮（實心圓）的半徑
      const at = (k) => SK.row(T.exit, k);
      const tw = (k, extra) => ({ duration: at(k).dur, ease: at(k).ease, ...extra });
      const tl = gsap.timeline({ onComplete: resolve });
      tl.to(pre, tw('run', { '--_run': 0 }), at('run').at)
        .to(numBoxes, { opacity: 0, duration: 0.2 }, at('run').at)
        .to(pre, tw('set', { '--_set': 1 }), at('set').at)
        .to(sparks, tw('burst', { '--_burst': 1, stagger: { each: at('burst').each, from: 'center' } }), at('burst').at)
        .to(pre, tw('squash', { '--_squash': 0.955 }), at('squash').at)
        .to(pre, tw('open1', { '--_open': 1, '--_squash': 1 }), at('open1').at)
        .call(() => o.onReveal?.(), null, at('open1').at)         // 光圈一動，主視覺就開始進場
        .to(sparks, { opacity: 0, duration: 0.3 }, at('open1').at)
        .set(dial, { opacity: 0 }, at('open2').at)                // 洞剛好等於月亮 → 月亮「變成」窗口
        .to(pre, tw('open2', { '--_open': cover() / r }), at('open2').at);
      return tl;
    }

    const run = async () => {
      let lastAt = -Infinity;
      for (const step of T.steps) {
        await until(() => sec() >= T.cap || ((real >= step - 1e-6 || sec() >= T.minWait) && sec() - lastAt >= T.gap));
        if (sec() >= T.cap) { gsap.killTweensOf(state); state.p = 1; show(); o.onStep?.(1, sec(), 'cap'); break; }
        lastAt = sec();
        o.onStep?.(step, sec(), real >= step - 1e-6 ? 'real' : 'wait');
        await new Promise((r) => gsap.to(state, { p: step, duration: T.step, ease: 'power3.out', onUpdate: show, onComplete: r }));
      }
      const s0 = performance.now();
      await stableFrames();
      o.onStable?.(performance.now() - s0);
      if (SK.reduced()) {
        o.onReveal?.();
        await new Promise((r) => gsap.to(pre, { opacity: 0, duration: 0.3, delay: 0.4, onComplete: r }));
      } else {
        await new Promise((r) => exit(r));
      }
    };
    return run();
  };

  /* ---------- 首頁 ---------- */
  const root = document.documentElement;
  const pre = document.getElementById('pre');
  if (!pre) return;                                   // 實驗室頁沒有 #pre，只用 SK.Preloader
  const finish = () => { pre.classList.add('is-gone'); SK.lockScroll(false); SK.intro._done(); };
  if (root.classList.contains('skip-pre')) { SK.intro._reveal(); finish(); return; }

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  SK.lockScroll(true);
  SK.Preloader(pre, {
    // 真實進度：字型 + 整頁 load（這頁沒有點陣圖；有的話把主視覺圖片的 decode() 也放進來）
    tasks: [
      document.fonts ? document.fonts.ready : Promise.resolve(),
      new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }))),
    ],
    onReveal: SK.intro._reveal,
  }).then(finish);
})();
