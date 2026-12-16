/* =========================================================
   router.js — 迷你版 Swup（約 70 行），用來看懂 Swup 在做什麼
   1. 攔截站內連結 → 2. 同時「抓新頁 HTML」與「播 out 動畫」
   3. 只換掉 #swup 容器 → Alpine 的 MutationObserver 自動 destroy 舊元件、init 新元件
   4. 播 in 動畫
   正式專案請直接用 Swup + @swup/js-plugin，hook 名稱對照寫在筆記裡
   ========================================================= */
(() => {
  const SEL = '#swup';
  let busy = false;

  function sameSite(url) {
    return url.origin === location.origin;
  }

  function onClick(e) {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target || a.hasAttribute('download') || a.hasAttribute('data-no-swap')) return;
    const url = new URL(a.href, location.href);
    if (!sameSite(url) || !/\.html?$|\/$/.test(url.pathname)) return;
    if (url.pathname === location.pathname) { if (!url.hash) e.preventDefault(); return; }
    e.preventDefault();
    go(url.href);
  }

  async function go(href, { push = true } = {}) {
    if (busy) return;
    const current = document.querySelector(SEL);
    if (!current) { location.href = href; return; }
    busy = true;
    FK.runtime.lenis?.stop();                                  // = swup hook "visit:start"

    try {
      const animate = FK.reduced ? Promise.resolve() : FK.transition.out(current);
      const [html] = await Promise.all([fetch(href).then((r) => { if (!r.ok) throw r.status; return r.text(); }), animate]);
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const next = doc.querySelector(SEL);
      if (!next) throw new Error('no container');

      document.title = doc.title;                               // = "content:replace"
      current.replaceWith(next);                                // Alpine 自動 destroy / init
      if (push) { try { history.pushState({ fk: 1 }, '', href); } catch {} }
      markCurrent(href);
      window.dispatchEvent(new CustomEvent('fk:page-view', { detail: { href } }));

      if (!FK.reduced) await FK.transition.in();                // = in 動畫
      else scrollTo(0, 0);
      ScrollTrigger.refresh();
    } catch (err) {
      location.href = href;                                     // 失敗就退回一般換頁
      return;
    } finally {
      busy = false;
      FK.runtime.lenis?.start();                                // = "page:view"
    }
  }

  /* header 的「目前頁」手寫圈 */
  function markCurrent(href = location.href) {
    const path = new URL(href, location.href).pathname.replace(/\/$/, '/index.html');
    document.querySelectorAll('[data-nav] a').forEach((a) => {
      const p = new URL(a.href, location.href).pathname.replace(/\/$/, '/index.html');
      const on = p === path;
      a.classList.toggle('is-current', on);
      on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    });
  }

  document.addEventListener('click', onClick);
  addEventListener('popstate', () => go(location.href, { push: false }));
  document.addEventListener('DOMContentLoaded', () => markCurrent());

  FK.router = { go };
})();
