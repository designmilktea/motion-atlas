/* Cue Kit — core
 * CK.T 是唯一的數字來源：動畫、CSS 變數、實驗室的圖都讀它。 */
(() => {
  const root = document.documentElement;

  const T = {
    // 主視覺：三個群組的起點（原站 group1 @1s → group2 = group1 + .47 → group3 = group2 + .8）
    hero: { sky: 1, seaGap: 0.47, titleGap: 0.8, loopsAfter: 3, pulsesAfter: 3.6 },
    // 標題字彈出：0 → 1.2（.37s）→ 1（.3s），每字間隔 .11s
    pop: { up: 0.37, settle: 0.3, scale: 1.2, each: 0.11 },
    // 數字從四方飛入：先衝過頭（.33s，scale 1.05）再歸位（.27s）
    fly: { over: 0.33, settle: 0.27, at: 1.43 },
    // 常駐：標題每 2.6s 呼吸一次
    loop: { every: 2.6 },
    // class 脈搏（原站 setInterval 加 class、時間到拿掉）
    pulse: {
      buoy:  { on: 1.5, every: 2.6 },
      sign:  { on: 0.7, every: 3.5 },
      cloud: { on: 2,   every: 4,   out: 2 },
      gull:  { on: 2.2, every: 4.4, out: 2.2 },
    },
    // 捲動進場
    side:  { x: 300, y: 150, r: 20, dur: 0.67, ease: 'power3.out', start: 'top 90%' },
    grid:  { each: 0.07, dur: 0.5, ease: 'circ.out', dot: 0.37, start: 'top 80%' },
    title: { start: '50% 95%', subAt: 0.8, subDur: 0.5, subEach: 0.1 },
    // 換頁：往自己那一側散開 .33s，等 .7s 才換；回首頁用幕 .83s
    leave: { dur: 0.33, wait: 0.7, curtain: 0.83 },
    // 航線進度條
    trail: { labelIn: 0.37, bobY: 5, bobDeg: 3 },
    // 輪流說話的對話框
    chatter: { fade: 0.25, bob: 0.35, bobs: 6, rest: 1 },
    // hover 的彈性
    boing: { scale: 1.2, dur: 1.2, ease: 'elastic.out(1.1, 0.3)' },
    // 頁尾多層視差（每一層起始下移幾 px）
    depth: [70, 100, 120, 160], scrub: 1.2,
  };

  const css = {
    '--leave': T.leave.dur + 's',
    '--curtain': T.leave.curtain + 's',
  };
  for (const [k, v] of Object.entries(css)) root.style.setProperty(k, v);

  // reduced motion：跟著系統即時改變（原站完全沒有處理）
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const subs = new Set();
  const isReduced = () => mq.matches || root.classList.contains('force-reduce');
  const emit = () => subs.forEach((fn) => fn(isReduced()));
  mq.addEventListener('change', emit);

  // 指標能力（原站：UA 判斷 isMobile ＋ 跨 768px 整頁重新整理）
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const narrow = matchMedia('(max-width: 767px)');

  const CK = {
    T,
    reduced: isReduced,
    onReduced(fn) { subs.add(fn); return () => subs.delete(fn); },
    setForceReduce(on) { root.classList.toggle('force-reduce', on); emit(); },
    fine: () => fine.matches,
    narrow: () => narrow.matches,
    onNarrow(fn) { const h = () => fn(narrow.matches); narrow.addEventListener('change', h); return () => narrow.removeEventListener('change', h); },
    $: (s, r = document) => r.querySelector(s),
    $$: (s, r = document) => [...r.querySelectorAll(s)],
    wait: (s) => new Promise((r) => setTimeout(r, s * 1000)),

    // 元素在載入時是不是已經捲過頭了？是的話就不演（原站 isPastStart）
    isPast(el, start = 'top 100%') {
      const [a, b] = start.split(' ');
      const pos = (v, size) => v.endsWith('%') ? parseFloat(v) / 100 * size : v === 'top' ? 0 : v === 'center' ? size / 2 : v === 'bottom' ? size : parseFloat(v) || 0;
      const r = el.getBoundingClientRect();
      return r.top + pos(a, r.height) < pos(b, innerHeight);
    },

    // 把字拆成一個個 span（標題彈字用）
    split(el) {
      if (el.dataset.splitDone) return CK.$$('.ch', el);
      const text = el.textContent;
      el.setAttribute('aria-label', text);
      el.innerHTML = [...text].map((c) => c === ' ' ? ' ' : `<span class="ch" aria-hidden="true">${c}</span>`).join('');
      el.dataset.splitDone = 1;
      return CK.$$('.ch', el);
    },

    // 同一組設定共用一個 IntersectionObserver
    _io: new Map(),
    inView(el, cb, { rootMargin = '0px', threshold = 0 } = {}) {
      const key = rootMargin + '|' + threshold;
      let entry = CK._io.get(key);
      if (!entry) {
        const map = new Map();
        const io = new IntersectionObserver((list) => list.forEach((e) => map.get(e.target)?.forEach((fn) => fn(e.isIntersecting))), { rootMargin, threshold });
        entry = { io, map };
        CK._io.set(key, entry);
      }
      if (!entry.map.has(el)) { entry.map.set(el, new Set()); entry.io.observe(el); }
      entry.map.get(el).add(cb);
      return () => { const s = entry.map.get(el); s?.delete(cb); if (s && !s.size) { entry.io.unobserve(el); entry.map.delete(el); } };
    },
  };

  window.CK = CK;
})();
