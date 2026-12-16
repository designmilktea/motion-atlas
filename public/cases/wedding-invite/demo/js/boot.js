/* =========================================================
   boot.js — 把各模組接起來（原站 Layout 的開機清單）
   每一項都回傳 cleanup 函式，需要時可以整組拆掉。
   ========================================================= */
(() => {
  const SK = window.SK;
  const root = document.documentElement;
  const cleanups = [];

  /* 背景：WebGL2 不行就退回 CSS 漸層 */
  const canvas = document.getElementById('orb');
  let orb = null;
  try { orb = canvas && SK.Orb(canvas, { getDark: () => SK.sceneDarken }); } catch (e) { console.warn('[orb]', e); }
  if (orb) {
    orb.setTheme(root.dataset.theme);
    cleanups.push(SK.loop.add(() => orb.draw(), 50), () => orb.destroy());   // order 50：場景先算完 --scene-darken 再畫
    addEventListener('sk:quality', (e) => orb.setQuality(e.detail));
  } else {
    root.classList.add('no-webgl');
  }
  SK.orb = orb;

  /* 日 / 夜切換：存 localStorage、同步 theme-color、背景顏色慢慢換過去 */
  const btn = document.querySelector('[data-theme-toggle]');
  const label = btn?.querySelector('.chrome__theme-label');
  const applyTheme = (t) => {
    root.dataset.theme = t;
    if (label) label.textContent = t === 'night' ? 'NIGHT' : 'DAY';
    btn?.setAttribute('aria-pressed', String(t === 'night'));
    orb?.setTheme(t);
    SK.syncThemeColor?.();
  };
  applyTheme(root.dataset.theme || 'day');
  btn?.addEventListener('click', () => {
    const t = root.dataset.theme === 'night' ? 'day' : 'night';
    try { localStorage.setItem('sk-theme', t); } catch (e) { /* 無痕模式 */ }
    applyTheme(t);
  });

  /* 指標效果 */
  cleanups.push(SK.trail(), SK.clickBursts());

  /* 登記按鈕（示範：只切換狀態，不送出任何資料） */
  const join = document.querySelector('[data-join]');
  const done = document.querySelector('.join__done');
  join?.addEventListener('click', () => {
    const on = join.classList.toggle('is-done');
    join.querySelector('.join__btn-label').textContent = on ? '已登記（示範）' : '我想參加';
    done.textContent = on ? '收到了，週五見。（這是示範，沒有送出任何資料）' : '';
  });

  /* 品質降級時告訴使用者（示範用；正式站可以不顯示） */
  const badge = document.querySelector('.quality-badge');
  addEventListener('sk:quality', (e) => {
    if (!badge) return;
    badge.hidden = false;
    badge.textContent = e.detail === 1 ? '畫質 1：背景改 1x、裝飾暫停' : '畫質 2：背景每 2 幀畫一次';
    clearTimeout(badge._t);
    badge._t = setTimeout(() => (badge.hidden = true), 4000);
  });
  /* ?quality=1 或 2：直接指定等級（測試用） */
  const forced = Number(new URLSearchParams(location.search).get('quality'));
  if (forced === 1 || forced === 2) SK.setQuality(forced);

  SK.destroyAll = () => cleanups.splice(0).forEach((fn) => fn?.());
})();
