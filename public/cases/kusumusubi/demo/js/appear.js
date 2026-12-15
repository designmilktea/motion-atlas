/* =========================================================
   appear.js — 進場引擎（約 60 行，取代 STUDIO runtime 的 appear 部分）

   原站 runtime 的關鍵一招（函式 ve）：
     1. 讀 .appear 狀態下 computed 的 transition-*，暫時寫成 inline style
     2. 把 .appear 換成 .appear-active → 元素開始往正常狀態過渡（用的是剛剛那組 transition）
     3. 強制 reflow 後立刻把 inline style 還原
     → 進場用「進場的時間軸」，之後 hover 用元素自己的 transition，兩者互不干擾
   本 kit 用 .is-entering class 做同一件事：不需讀寫 inline style，
   並在 delay + duration 結束後移除。
   ========================================================= */

const PRESET_SELECTOR = '[data-appear]';
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 讀出元素「最長的一條 transition」要多久（delay + duration），單位 ms */
function totalTime(el) {
  const cs = getComputedStyle(el);
  const list = (v) => v.split(',').map((s) => parseFloat(s) * (s.includes('ms') ? 1 : 1000));
  const durs = list(cs.transitionDuration);
  const dels = list(cs.transitionDelay);
  return Math.max(...durs.map((d, i) => d + (dels[i] ?? dels[0] ?? 0)));
}

/** 播放單一元素的進場 */
export function play(el) {
  if (el.classList.contains('is-in')) return;
  if (reduce()) { el.classList.add('is-in'); return; }
  el.classList.add('is-entering'); // 先掛上進場用 transition
  el.classList.add('is-in');       // 同一個 frame 切到最終狀態 → 觸發過渡
  clearTimeout(el._appearTimer);
  el._appearTimer = setTimeout(() => el.classList.remove('is-entering'), totalTime(el) + 50);
}

/** 立即回到起始狀態（沒有動畫：因為 transition 只掛在 .is-entering 上） */
export function reset(el) {
  clearTimeout(el._appearTimer);
  el.classList.remove('is-in', 'is-entering');
}

const within = (root) => [
  ...(root.matches?.(PRESET_SELECTOR) ? [root] : []),
  ...root.querySelectorAll(PRESET_SELECTOR),
];
export const playTree = (root) => within(root).forEach(play);
export const resetTree = (root) => within(root).forEach(reset);

/** 重播：先重設，等兩個 frame 讓瀏覽器畫出起始狀態，再播放 */
export function replay(root) {
  resetTree(root);
  requestAnimationFrame(() => requestAnimationFrame(() => playTree(root)));
}

/**
 * 觀察捲動：進入視窗就播放（once）
 * 原站 IntersectionObserver 用預設參數（露出 1px 就觸發）；
 * 這裡預設把觸發線往上提 10%，避免元素剛露頭、動畫在畫面外播完。
 * 有 data-appear-manual 的祖先 → 不自動播（輪播、modal 自己控制）
 */
export function observe(root = document, { rootMargin = '0px 0px -10% 0px' } = {}) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      play(e.target);
      io.unobserve(e.target);
    }
  }, { rootMargin });
  within(root).forEach((el) => {
    if (el.closest('[data-appear-manual]')) return;
    io.observe(el);
  });
  return io;
}
