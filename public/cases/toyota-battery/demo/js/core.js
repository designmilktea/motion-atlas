/* =========================================================
   core.js — 重構後的動畫基礎模組
   對應原站：script.js（SplitText / --vw / preload）、
            ScrollObserver.js（IntersectionObserver 包裝）、
            home.js（開場 setTimeout 巢狀）
   ========================================================= */

export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------------------------------------------------
   1. Fluid root：把 clientWidth 寫進 --vw，配合 tokens.css
      html{font-size: calc(var(--vw) / var(--base-vw))}
   原站用 ResizeObserver 監看 <html>，只有寬度改變才更新（避免手機網址列伸縮造成重算）
   --------------------------------------------------------- */
export function initFluidRoot() {
  const root = document.documentElement;
  let w = 0;
  const update = () => {
    if (root.clientWidth === w) return;
    w = root.clientWidth;
    root.style.setProperty('--vw', `${w}px`);
  };
  update();
  new ResizeObserver(update).observe(root);
}

/* ---------------------------------------------------------
   2. 移除 preload → 加上 is-loaded
      先讓瀏覽器以「無 transition」畫出初始狀態，下一拍才允許動畫
   --------------------------------------------------------- */
export function markLoaded() {
  requestAnimationFrame(() => {
    document.body.classList.remove('preload');
    requestAnimationFrame(() => document.documentElement.classList.add('is-loaded'));
  });
}

/* ---------------------------------------------------------
   3. SplitText：逐字拆成 <span class="char">，並設定 --i
      原站把 delay 直接寫進 inline style；這裡改成只給 --i，
      delay 交給 CSS：animation-delay: calc(var(--i) * var(--stagger-char))
      → 同一組字可以在不同狀態用不同節奏，JS 不必知道時間。
      無障礙：原文保留在 visually-hidden，拆開的字 aria-hidden
   --------------------------------------------------------- */
export function splitText(selector, { className = 'char' } = {}) {
  document.querySelectorAll(selector).forEach((el) => {
    if (el.dataset.split) return;
    const text = el.textContent.trim();
    const sr = document.createElement('span');
    sr.className = 'u-visually-hidden';
    sr.textContent = text;
    el.textContent = '';
    [...text].forEach((ch, i) => {
      const s = document.createElement('span');
      s.className = className;
      s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--i', i);
      s.textContent = ch === ' ' ? ' ' : ch;
      el.append(s);
    });
    el.append(sr);
    el.dataset.split = '1';
  });
}

/* ---------------------------------------------------------
   4. ScrollReveal：進入視窗就加 class（預設 is-active）
      原站設定：rootMargin '0px 0px -20% 0px'（元素進到畫面下方 20% 以上才觸發）、once
      額外：自動給子元素 --i，讓 CSS 做 stagger
   --------------------------------------------------------- */
export function scrollReveal(selector, {
  className = 'is-active',
  once = true,
  rootMargin = '0px 0px -20% 0px',
  onEnter,
} = {}) {
  const els = document.querySelectorAll(selector);
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add(className);
        onEnter?.(e.target);
        if (once) io.unobserve(e.target);
      } else if (!once) {
        e.target.classList.remove(className);
      }
    });
  }, { rootMargin });
  els.forEach((el) => {
    [...el.querySelectorAll('[data-stagger] > *')].forEach((c, i) => c.style.setProperty('--i', i));
    io.observe(el);
  });
  return () => io.disconnect();
}

/* ---------------------------------------------------------
   5. Timeline：取代原站 7 層巢狀 setTimeout
      steps = [[延遲ms, fn], ...]，每一步的延遲是「距離上一步」
      - 可中止（AbortController）
      - reduced-motion 或 skip 時，延遲全部歸零、直接跑到最終狀態
   --------------------------------------------------------- */
const wait = (ms, signal) => new Promise((res) => {
  if (ms <= 0) return res();
  const t = setTimeout(res, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); res(); }, { once: true });
});

export async function timeline(steps, { signal, instant = false } = {}) {
  for (const [delay, fn] of steps) {
    await wait(instant ? 0 : delay, signal);
    if (signal?.aborted) return false;
    fn();
  }
  return true;
}

/* 便利函式：一次對多個元素切 class */
export const addClass = (sel, cls, root = document) =>
  root.querySelectorAll(sel).forEach((el) => el.classList.add(cls));
export const removeClass = (sel, cls, root = document) =>
  root.querySelectorAll(sel).forEach((el) => el.classList.remove(cls));

/* ---------------------------------------------------------
   6. 捲動鎖定（開場期間）。原站用 body position:fixed（backfaceFixed.js）
      這裡用較簡單的 overflow 版本＋補 scrollbar 寬度避免版面跳動
   --------------------------------------------------------- */
export function lockScroll(lock) {
  const b = document.body;
  if (lock) {
    const sw = window.innerWidth - document.documentElement.clientWidth;
    b.style.paddingRight = `${sw}px`;
    b.style.overflow = 'hidden';
  } else {
    b.style.removeProperty('padding-right');
    b.style.removeProperty('overflow');
  }
}

/* ---------------------------------------------------------
   7. 「看過就跳過開場」：原站用 cookie（3 天），?opening 可強制重播
   --------------------------------------------------------- */
export function shouldPlayIntro(key = 'intro-seen', days = 3) {
  const force = new URLSearchParams(location.search).has('opening');
  try {
    const seen = Number(localStorage.getItem(key) || 0);
    if (!force && Date.now() - seen < days * 864e5) return false;
    localStorage.setItem(key, String(Date.now()));
  } catch { /* storage 被封鎖（例如 iframe）→ 每次都播 */ }
  return true;
}
