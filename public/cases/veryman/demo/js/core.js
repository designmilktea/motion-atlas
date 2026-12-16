/* =========================================================
   core.js — 共用工具（沒有依賴 Alpine）
   全部掛在 window.FK，讓 components / router / transition 共用
   ========================================================= */
(() => {
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mqMD = matchMedia('(min-width: 768px)');

  /* ---------- 時間表：轉場與開場的「唯一資料來源」 ----------
     transition.js 用它排時間軸，lab 頁用它畫時間軸圖，兩邊永遠一致 */
  const T = {
    seg: { dur: 0.2, each: 0.05, count: 10 },       // 每條邊 10 格，每格 0.2s，間隔 0.05s
    out: { content: 0.4, spinIn: 0.3 },
    in:  { delay: 0.1, spinOut: 0.3, edges: 0.6 },
    name: { delay: 0.1, dur: 0.12, each: 0.1, hold: 0.3, move: 1.2, contentDelay: 0.8, contentDur: 0.4 },
    loader: { hold: 1.8, fade: 1.6, copyAfter: 0.8 },
  };

  /* ---------- 文字切字：每個字包 span.ch 並寫入 --i ----------
     冪等（已切過就跳過）；整句放在 aria-label，避免螢幕閱讀器一個字一個字念 */
  function splitChars(el) {
    if (!el || el.dataset.splitDone) return el ? [...el.querySelectorAll(':scope > .ch')] : [];
    const text = el.textContent.replace(/\s+/g, ' ').trim();
    el.setAttribute('aria-label', text);
    el.textContent = '';
    [...text].forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--i', i);
      s.textContent = c === ' ' ? ' ' : c;
      el.append(s);
    });
    el.dataset.splitDone = '1';
    return [...el.children];
  }

  /* ---------- 共用 IntersectionObserver ----------
     原站每個元件、甚至每個元素各 new 一個 observer（而且查的是整份 document）
     這裡同一組 threshold 共用一個，回傳 stop() 給 destroy 用 */
  const pool = new Map();
  function inView(el, cb, { threshold = 0.15, rootMargin = '0px', once = true } = {}) {
    const key = `${threshold}|${rootMargin}`;
    let p = pool.get(key);
    if (!p) {
      const cbs = new Map();
      const io = new IntersectionObserver((entries) => entries.forEach((e) => cbs.get(e.target)?.(e)), { threshold, rootMargin });
      p = { io, cbs };
      pool.set(key, p);
    }
    const stop = () => { p.io.unobserve(el); p.cbs.delete(el); };
    p.cbs.set(el, (e) => { if (e.isIntersecting) { cb(e); if (once) stop(); } else if (!once) cb(e); });
    p.io.observe(el);
    return stop;
  }

  /* 重播：拿掉 .is-in → 強制 reflow → 加回（lab 頁用） */
  /* 重播：transition 和 animation 的重播方式不同
     · animation：拿掉 class 再加回就會從頭播
     · transition：拿掉 .is-in 會開始「反向播」（rise 是 2.4 秒往回走），
       下一幀又加回 → 只倒退一點點又前進，看起來像沒反應
     → 重設期間加 .fx-reset 關掉 transition，讓元素「瞬間」回到起點，再打開、再播 */
  function replay(root) {
    const els = [root, ...root.querySelectorAll('[data-fx], [data-split~="reveal"]')].filter((e) => e.matches('[data-fx], [data-split~="reveal"]'));
    els.forEach((e) => { e.classList.add('fx-reset'); e.classList.remove('is-in'); });
    void root.offsetWidth;                         // 1. 以「無 transition」狀態算出起點
    els.forEach((e) => e.classList.remove('fx-reset'));
    void root.offsetWidth;                         // 2. 把 transition 打開（數值沒變，不會觸發動畫）
    els.forEach((e) => e.classList.add('is-in'));  // 3. 從起點正向播放
  }

  /* sessionStorage 在某些嵌入環境會丟例外 */
  const session = {
    get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch {} },
    del(k) { try { sessionStorage.removeItem(k); } catch {} },
  };

  /* 開場完成的訊號：loader 可能比 hero 先發出，所以用「旗標 + 事件」而不是只靠事件 */
  const intro = {
    done: false,
    reset() { this.done = false; },
    finish() { this.done = true; window.dispatchEvent(new CustomEvent('fk:intro-done')); },
    wait() { return this.done ? Promise.resolve() : new Promise((r) => addEventListener('fk:intro-done', r, { once: true })); },
  };

  /* 平滑捲動的實例放在這裡，不放進 Alpine 的 reactive store（class 實例被 Proxy 包住容易出事） */
  const runtime = { lenis: null };

  window.FK = {
    T, splitChars, inView, replay, session, intro, runtime,
    get reduced() { return mqReduce.matches; },
    get isMD() { return mqMD.matches; },
  };
})();
