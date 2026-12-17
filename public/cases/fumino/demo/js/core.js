/* Flip Kit — core
 * 時間表 FK.T 是唯一的數字來源：CSS 變數、動畫、實驗室的時間軸圖都讀它。 */
(() => {
  const root = document.documentElement;

  const T = {
    // 常駐循環：0 秒切換、停一拍（原站每個 rotate / scale / opacity 迴圈都是這樣：duration 0 + delay .25）
    beat: { hold: 0.25 },
    // 捲動進場：內容用 easeOutCubic；裝飾用 linear、晚 .5s 才進來
    enter: { dur: 0.5, decoDelay: 0.5, rootMargin: '0% 0% -12.5% 0%', startAfter: 0.5 },
    // 主視覺進場表（at＝延遲秒數；ease 名稱對應 tokens.css）
    hero: [
      { k: 'logo',    label: '大標',     at: 0,     dur: 0.5, ease: 'out'    },
      { k: 'window',  label: '窗口彈開', at: 0,     dur: 0.5, ease: 'pop'    },
      { k: 'release', label: '新品卡',   at: 0.125, dur: 0.5, ease: 'out'    },
      { k: 'scroll',  label: '捲動提示', at: 0.5,   dur: 0.5, ease: 'out'    },
      { k: 'deco',    label: '裝飾星',   at: 0.5,   dur: 0.5, ease: 'linear' },
      { k: 'loops',   label: '常駐跳格', at: 1.0,   dur: 0,   ease: 'step'   },
    ],
    loader: { fade: 0.5, tilt: 1 },                     // 開場淡出 .5s linear；印章每 .5s 左右擺一次
    leave:  { fade: 0.5 },                              // 換頁：先淡入 .5s 再跳轉
    shuffle: { counts: [2, 3, 7], step: 0.125, hold: 0.5 }, // 拼貼：2 張 → 3 張 → 7 張 → 全部
    flipbook: { step: 1 },                              // 翻頁書：每格 1s（原站 4 格 / 4s）
    throwBack: { dur: 0.25, ease: 'power2.out' },       // 貼紙丟出畫面 → 回原位
    tap: { dur: 0.25, out: 'back.in(1.7)', in: 'back.out(1.7)' },
    jump: { dur: 0.5, ease: 'power2.out' },             // 錨點捲動
  };

  // 把時間表寫進 CSS 變數（CSS 只讀變數，不寫死秒數）
  const css = {
    '--beat': T.beat.hold + 's',
    '--dur-enter': T.enter.dur + 's',
    '--deco-delay': T.enter.decoDelay + 's',
    '--loader-fade': T.loader.fade + 's',
    '--loader-tilt': T.loader.tilt + 's',
    '--fb-step': T.flipbook.step + 's',
  };
  for (const [k, v] of Object.entries(css)) root.style.setProperty(k, v);

  // reduced motion：讀一次，之後即時跟著系統設定變（原站只在載入時決定一次）
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const subs = new Set();
  const isReduced = () => mq.matches || root.classList.contains('force-reduce');
  const emit = () => subs.forEach((fn) => fn(isReduced()));
  mq.addEventListener('change', emit);

  // 指標能力：取代原站的 UA 判斷＋「斷點改變就整頁重新整理」
  const fine = matchMedia('(hover: hover) and (pointer: fine)');

  const FK = {
    T,
    reduced: isReduced,
    onReduced(fn) { subs.add(fn); return () => subs.delete(fn); },
    setForceReduce(on) { root.classList.toggle('force-reduce', on); emit(); },
    fine: () => fine.matches,
    onFine(fn) { const h = () => fn(fine.matches); fine.addEventListener('change', h); return () => fine.removeEventListener('change', h); },

    // 同一組設定共用一個 IntersectionObserver
    _io: new Map(),
    inView(el, cb, { rootMargin = '0px', threshold = 0, once = false } = {}) {
      const key = rootMargin + '|' + threshold;
      let entry = FK._io.get(key);
      if (!entry) {
        const map = new WeakMap();
        const io = new IntersectionObserver((list) => list.forEach((e) => {
          const fn = map.get(e.target);
          if (!fn) return;
          fn(e.isIntersecting, e);
          if (e.isIntersecting && fn.once) { io.unobserve(e.target); map.delete(e.target); }
        }), { rootMargin, threshold });
        entry = { io, map };
        FK._io.set(key, entry);
      }
      cb.once = once;
      entry.map.set(el, cb);
      entry.io.observe(el);
      return () => { entry.io.unobserve(el); entry.map.delete(el); };
    },

    // transition 的重播：先關掉 transition 回到起點，下一幀再打開（見 pitfalls：移除 class 會倒著播）
    replayClass(els, cls = 'is-in') {
      els = [].concat(els);
      els.forEach((el) => { el.classList.add('fx-reset'); el.classList.remove(cls); });
      void document.body.offsetHeight;
      requestAnimationFrame(() => els.forEach((el) => { el.classList.remove('fx-reset'); el.classList.add(cls); }));
    },
    // CSS animation 的重播
    replayAnim(el) {
      el.getAnimations({ subtree: true }).forEach((a) => { a.cancel(); a.play(); });
    },
    rowOf(list, k) { return list.find((r) => r.k === k); },
  };

  window.FK = FK;
})();
