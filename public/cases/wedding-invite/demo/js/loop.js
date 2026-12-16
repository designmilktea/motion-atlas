/* =========================================================
   loop.js — 全站只有一個 rAF：gsap.ticker
   ┌ gsap.ticker ─┬─ Lenis.raf()            平滑捲動
   │              ├─ jobs（依 order 排序）   每個捲動場景、視差、背景
   │              └─ 品質監測               掉幀就自動降級
   原站 frameLoop.js 的結構，加上「場景離開畫面就不跑」的改良。
   ========================================================= */
(() => {
  const SK = window.SK;
  const root = document.documentElement;
  const jobs = [];

  SK.loop = {
    /** 註冊一個每幀要跑的工作；order 小的先跑。回傳取消函式。 */
    add(fn, order = 0) {
      const job = { fn, order };
      jobs.push(job);
      jobs.sort((a, b) => a.order - b.order);
      return () => {
        const i = jobs.indexOf(job);
        if (i >= 0) jobs.splice(i, 1);
      };
    },
    get size() { return jobs.length; },
  };

  /* ---------- Lenis：捲動倍率跟著視窗高度（高螢幕捲快一點，讀感一致） ---------- */
  const wheelGain = () => 0.65 * SK.clamp(innerHeight / 900, 1, 2.5);
  let lenis = null;
  function startLenis() {
    if (lenis || !window.Lenis) return;
    lenis = new Lenis({ autoRaf: false, wheelMultiplier: wheelGain() });
    SK.lenis = lenis;
  }
  function stopLenis() {
    lenis?.destroy();
    lenis = SK.lenis = null;
  }
  /** 鎖住捲動（preloader、對話框）：Lenis 停、html 加 class 讓原生捲動也停 */
  SK.lockScroll = (on) => {
    root.classList.toggle('is-scroll-locked', on);
    on ? lenis?.stop() : lenis?.start();
  };
  /** 跳到某個位置（Lenis 在 stop 狀態也要能跳 → force） */
  SK.jump = (y) => (lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y));

  gsap.ticker.lagSmoothing(0);
  gsap.ticker.add((t) => lenis?.raf(t * 1000));
  gsap.ticker.add(() => {
    for (const j of jobs) {
      try { j.fn(); } catch (e) { console.error('[loop]', e); }
    }
  });

  // reduced motion：不用平滑捲動（原生捲動就是最可預期的）
  SK.reduced() ? null : startLenis();
  SK.onReduced((r) => (r ? stopLenis() : startLenis()));
  let lastGain = wheelGain();
  addEventListener('resize', () => {
    const g = wheelGain();
    if (lenis && Math.abs(g - lastGain) > 0.001) { lastGain = g; stopLenis(); startLenis(); }
  });

  // 錨點連結交給 Lenis，並把焦點移過去（鍵盤使用者才知道自己到了哪）
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const el = document.getElementById(a.hash.slice(1));
    if (!el) return;
    e.preventDefault();
    const y = el.getBoundingClientRect().top + scrollY;
    lenis ? lenis.scrollTo(y) : scrollTo({ top: y });
    history.replaceState(null, '', a.hash);
    el.hasAttribute('tabindex') || el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  });

  /* ---------- 捲動中：html.is-scrolling（停 150ms 後拿掉）→ CSS 可以在捲動時暫停裝飾 ---------- */
  let lastY = scrollY, until = 0, scrolling = false;
  SK.loop.add(() => {
    const now = performance.now();
    if (scrollY !== lastY) { lastY = scrollY; until = now + 150; }
    const s = now < until;
    if (s !== scrolling) root.classList.toggle('is-scrolling', (scrolling = s));
  }, -10);

  /* ---------- 品質監測：捲動時的幀時間中位數太長就降級 ----------
     等級 0：正常。1：中位數 > 33ms（< 30fps）→ 背景 DPR 降到 1、裝飾停止。
     2：中位數 > 50ms（< 20fps）→ 背景每 2 幀畫一次。
     只升不降（來回切換會更卡），開頁 3 秒內不判斷（載入期間本來就慢）。 */
  const Q = { samples: 90, every: 15, warmup: 3000, gapMax: 250, limit: [1000 / 30, 1000 / 20] };
  SK.quality = 0;
  SK.setQuality = (level) => {
    if (level <= SK.quality && level !== 0) return;
    SK.quality = level;
    root.dataset.quality = String(level);
    dispatchEvent(new CustomEvent('sk:quality', { detail: level }));
  };
  root.dataset.quality = '0';
  const t0 = performance.now();
  let buf = [], prev = 0, prevY = scrollY, tick = 0;
  SK.frameStats = { median: 0 };
  SK.loop.add(() => {
    const now = performance.now(), dt = prev ? now - prev : 0, moved = scrollY !== prevY;
    prev = now; prevY = scrollY;
    if (SK.quality >= 2 || document.hidden || now - t0 < Q.warmup || !moved || dt <= 0 || dt > Q.gapMax) return;
    buf.push(dt);
    if (buf.length > Q.samples) buf.shift();
    if (buf.length < Q.samples || ++tick < Q.every) return;
    tick = 0;
    const med = [...buf].sort((a, b) => a - b)[buf.length >> 1];
    SK.frameStats.median = med;
    if (med > Q.limit[SK.quality]) { SK.setQuality(SK.quality + 1); buf = []; }
  }, 100);

  /* ---------- 捲動場景 ----------
     SK.scene(el, render, { order })
     el 是一個很高的 section，裡面有 position: sticky 的 .scene__pin。
     p = 已捲過的距離 ÷ (section 高 − 視窗高)，0 → 1。
     只有 section 靠近畫面時才掛上 loop（IntersectionObserver），p 沒變就不呼叫 render。
     every: true → 每幀都呼叫（需要「停下來後慢慢回正」的效果，例如速度傾斜）。 */
  SK.scene = (el, render, { order = 0, margin = '50%', every = false } = {}) => {
    let top = 0, span = 1, last = NaN, off = null;
    const measure = () => {
      top = el.getBoundingClientRect().top + scrollY;
      span = Math.max(1, el.offsetHeight - innerHeight);
      last = NaN;
    };
    const run = () => {
      const p = SK.clamp((scrollY - top) / span);
      if (p === last && !every) return;
      last = p;
      render(p);
    };
    measure();
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !off) { measure(); off = SK.loop.add(run, order); run(); }
      else if (!e.isIntersecting && off) { run(); off(); off = null; } // 離開前補一幀，確保停在端點
    }, { rootMargin: `${margin} 0px` });
    io.observe(el);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    document.fonts?.ready.then(measure);
    return {
      measure,
      progress: () => SK.clamp((scrollY - top) / span),
      destroy() { io.disconnect(); ro.disconnect(); off?.(); },
    };
  };
})();
