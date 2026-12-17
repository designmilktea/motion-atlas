/* Flip Kit — 進場、拼貼、換頁、導覽
 * 進場：section 進畫面加 .is-in（rootMargin 底部 -12.5%），長相全在 CSS。
 * 拼貼：一張張紙片隨機出現 2 → 3 → 7 → 全部，像翻雜誌。 */
(() => {
  const { T } = FK;

  // ── 進場 ───────────────────────────────────────────
  // 主視覺：每個元素的延遲來自 T.hero（data-row="release" → --d: .125s）
  FK.applyRows = (scope = document) => {
    scope.querySelectorAll('[data-row]').forEach((el) => {
      const r = FK.rowOf(T.hero, el.dataset.row);
      if (r) el.style.setProperty('--d', r.at + 's');
    });
  };

  FK.enter = (scope = document) => {
    const offs = [];
    scope.querySelectorAll('[data-in]').forEach((sec) => {
      offs.push(FK.inView(sec, (on) => on && sec.classList.add('is-in'), { rootMargin: T.enter.rootMargin, once: true }));
    });
    return () => offs.forEach((f) => f());
  };

  // ── 拼貼亂數閃現 ───────────────────────────────────
  FK.shuffle = (box, opt = {}) => {
    const { counts, step, hold } = { ...T.shuffle, ...opt };
    const items = [...box.querySelectorAll('[data-scrap]')];
    const show = (n) => {
      const pick = gsap.utils.shuffle(items.slice()).slice(0, n);
      items.forEach((el) => el.classList.toggle('is-shown', pick.includes(el)));
    };
    const tl = gsap.timeline({ repeat: -1, paused: true });
    tl.call(() => show(0)).to({}, { duration: step });
    counts.forEach((n) => tl.call(show, [n]).to({}, { duration: step }));
    tl.call(() => show(items.length)).to({}, { duration: hold });

    // 離開畫面或減少動態就停（原站一直跑）
    let visible = false;
    const sync = () => {
      if (FK.reduced()) { tl.pause(); show(items.length); return; }
      visible ? tl.play() : tl.pause();
    };
    const offIO = FK.inView(box, (on) => { visible = on; sync(); });
    const offR = FK.onReduced(sync);
    return { tl, destroy() { tl.kill(); offIO(); offR(); } };
  };

  // ── 開場與換頁 ─────────────────────────────────────
  // 開場：load 後 loader 淡出 .5s linear；換頁：先淡入 .5s 再跳轉
  FK.loader = (el = document.querySelector('[data-loader]')) => {
    if (!el) return { out: () => Promise.resolve() };
    const out = () => new Promise((res) => {
      el.classList.add('is-out');
      setTimeout(res, FK.reduced() ? 0 : T.loader.fade * 1000);
    });
    const leave = (href) => {
      if (FK.reduced()) return (location.href = href);
      el.classList.remove('is-out');
      el.classList.add('is-leaving');
      setTimeout(() => (location.href = href), T.leave.fade * 1000);
    };
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[data-transition]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
      e.preventDefault();
      leave(a.href);
    });
    // 從「上一頁」回來（bfcache）時 loader 還蓋著：直接拿掉（原站是整頁重新整理）
    addEventListener('pageshow', (e) => { if (e.persisted) { el.classList.remove('is-leaving'); el.classList.add('is-out'); } });
    return { out, leave };
  };

  // ── 導覽：目前章節（畫面正中間那條線）＋捲過頂端才出現 ──
  FK.nav = (nav = document.querySelector('[data-nav]')) => {
    if (!nav) return;
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    document.querySelectorAll('[data-section]').forEach((sec) => {
      FK.inView(sec, (on) => {
        if (!on) return;
        links.forEach((a) => {
          const cur = a.getAttribute('href') === '#' + sec.id;
          a.classList.toggle('is-current', cur);
          cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
        });
      }, { rootMargin: '-50% 0% -50% 0%' });
    });
    const top = () => nav.classList.toggle('is-active', scrollY > 0);
    addEventListener('scroll', top, { passive: true });
    top();
    // 錨點：原生捲動（reduced 時直接跳）
    links.forEach((a) => a.addEventListener('click', (e) => {
      const t = document.querySelector(a.getAttribute('href'));
      if (!t) return;
      e.preventDefault();
      t.scrollIntoView({ behavior: FK.reduced() ? 'auto' : 'smooth', block: 'start' });
      t.setAttribute('tabindex', '-1');
      t.focus({ preventScroll: true });
    }));
  };
})();
