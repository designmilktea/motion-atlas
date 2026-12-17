/* Cue Kit — 換頁：依路線決定怎麼離場
 *
 * 原站用 Swup 換頁，依「從哪裡到哪裡」挑不同的出場：
 *   首頁 → 內頁：畫面上的東西往「自己所在的那一側」散開，被點的卡片留著；等 .7s 才換
 *   內頁 → 首頁：先放下一道幕（.83s），回到首頁時跳過開場、回到原本的捲動位置
 * kit 用一般的連結換頁（不重新實作 Swup），出場動畫與時間完全一樣；
 * 要接 Swup 時，把 scatter() / curtain() 放進 Swup 路線動畫的 out() 裡就好（筆記有範例）。
 *
 * HTML：
 *   <a data-scatter href="detail.html">         點了就散開
 *   [data-away="side"] data-dist="130"          往自己那一側滑出 130px
 *   [data-away="card"]                          卡片：滑出 500px 並轉 24°
 *   [data-away="up"] / [data-away="down"]       往上／往下 80px 淡出
 *   <a data-curtain href="index.html">          放幕再走 */
(() => {
  const { T } = CK;
  const root = document.documentElement;

  // 元素在畫面左半還是右半？左邊往左散、右邊往右散
  const side = (el) => { const r = el.getBoundingClientRect(); return r.left + r.width / 2 < innerWidth / 2 ? -1 : 1; };

  CK.scatter = async (link) => {
    CK.$$('[data-away="side"], [data-away="card"]').forEach((el) => {
      const s = side(el), card = el.dataset.away === 'card';
      el.style.setProperty('--away-x', s * (card ? 500 : +(el.dataset.dist || 130)) + 'px');
      el.style.setProperty('--away-r', card ? s * 24 + 'deg' : '0deg');
    });
    link.closest('[data-away]')?.classList.add('is-clicked');
    sessionStorage.setItem('ck:scroll', String(scrollY));
    root.classList.add('is-leaving');
    await CK.wait(T.leave.wait);
  };

  CK.curtain = async () => {
    root.classList.add('is-curtain');
    sessionStorage.setItem('ck:back', '1');
    await CK.wait(T.leave.curtain);
  };

  CK.routes = () => {
    document.addEventListener('click', async (e) => {
      const a = e.target.closest('a[data-scatter], a[data-curtain]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
      e.preventDefault();
      if (!CK.reduced()) await (a.hasAttribute('data-scatter') ? CK.scatter(a) : CK.curtain());
      else if (a.hasAttribute('data-curtain')) sessionStorage.setItem('ck:back', '1');
      location.href = a.href;
    });
    // 按「上一頁」從快取回來：把離場狀態拿掉
    addEventListener('pageshow', (e) => {
      if (!e.persisted) return;
      root.classList.remove('is-leaving', 'is-curtain');
      CK.$$('.is-clicked').forEach((el) => el.classList.remove('is-clicked'));
    });
  };

  // 回到首頁：回到離開時的捲動位置（原站存在 sessionStorage 的 scrollOffset）
  CK.restoreScroll = () => {
    const y = sessionStorage.getItem('ck:scroll');
    if (sessionStorage.getItem('ck:back') !== '1' || y == null) return false;
    history.scrollRestoration = 'manual';
    scrollTo(0, +y);
    return true;
  };
})();
