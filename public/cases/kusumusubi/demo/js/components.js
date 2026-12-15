/* =========================================================
   components.js — 輪播 / 跑馬燈 / Modal 選單
   三個元件都「借用」appear 引擎做動畫：元件只管何時 reset / play
   ========================================================= */
import { playTree, resetTree, replay } from './appear.js';

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------------------------------------------------
   1. 淡入 + Ken Burns 輪播
   原站 <sd-carousel data-animate-duration="1" data-interval-duration="4000">：
     - 滑動動畫只有 1ms（等於瞬間切換）
     - 真正的視覺效果來自「新 slide 被重新掛上 .appear」：
         外層 opacity 0→1（1s）＋ 內層圖片 scale 1.07→1（4s linear）
     - 4s 縮放 = 4s 換圖間隔 → 畫面永遠在微微動，沒有靜止的瞬間
   本 kit 改良：新圖疊在舊圖「上面」淡入（真正的 crossfade），原站是從背景色淡入
   --------------------------------------------------------- */
export function carousel(el, { interval = 4000 } = {}) {
  const slides = [...el.children];
  let i = 0, timer;
  slides[0].classList.add('is-current');
  playTree(slides[0]);

  const next = () => {
    const prev = slides[i];
    i = (i + 1) % slides.length;
    const cur = slides[i];
    slides.forEach((s) => s !== prev && s.classList.remove('is-prev'));
    prev.classList.replace('is-current', 'is-prev'); // 舊圖墊在下面
    cur.classList.add('is-current');                 // 新圖在最上層
    replay(cur);                                     // 重新跑 fade + zoom
  };
  const start = () => { clearInterval(timer); if (!reduce()) timer = setInterval(next, interval); };
  // 分頁切走就停（原站沒有，切回來時會連跳）
  document.addEventListener('visibilitychange', () => (document.hidden ? clearInterval(timer) : start()));
  start();
  return { next };
}

/* ---------------------------------------------------------
   2. 無限跑馬燈
   原站 <sd-loop-box>：Web Animations API
     每次只把 track 移動「第一個項目的寬度」，結束時把該項目搬到最後、transform 歸零，再開下一段
     → 項目寬度不一也能無縫；hover 暫停；reduced-motion 暫停
   本 kit：項目皆相同時更簡單 —— 複製到夠長，一支無限 animation 平移「一個項目寬」
   加碼：hover 時用 playbackRate 平滑減速，而不是硬停
   --------------------------------------------------------- */
export function marquee(el, { speed = 50, reverse = false, hoverRate = 0.15 } = {}) {
  const track = el.querySelector('.marquee__track');
  const tpl = track.firstElementChild;
  let anim;
  const build = () => {
    anim?.cancel();
    [...track.children].slice(1).forEach((n) => n.remove());
    const w = tpl.getBoundingClientRect().width;
    if (!w) return;
    const need = Math.ceil(el.clientWidth / w) + 1;
    for (let k = 0; k < need; k++) track.append(tpl.cloneNode(true));
    const from = reverse ? -w : 0, to = reverse ? 0 : -w;
    anim = track.animate(
      [{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }],
      { duration: (w / speed) * 1000, iterations: Infinity, easing: 'linear' },
    );
    if (reduce()) anim.pause();
  };
  // 平滑改速：每 frame 讓 playbackRate 往目標靠近
  let target = 1, raf;
  const ease = () => {
    if (!anim) return;
    anim.playbackRate += (target - anim.playbackRate) * 0.08;
    if (Math.abs(target - anim.playbackRate) > 0.005) raf = requestAnimationFrame(ease);
    else anim.playbackRate = target;
  };
  el.addEventListener('pointerenter', () => { target = hoverRate; cancelAnimationFrame(raf); ease(); });
  el.addEventListener('pointerleave', () => { target = 1; cancelAnimationFrame(raf); ease(); });
  new ResizeObserver(build).observe(el);
  document.fonts?.ready.then(build);
  return { rebuild: build };
}

/* ---------------------------------------------------------
   3. Modal（<dialog>）
   原站流程（data-modal-transition-base='{"opacity":0,"transform":"translateY(-100px)"}'）：
     開：container 設起始 inline style → showModal() → 下一個 frame 改成 opacity 1 / none
         → 同時對 dialog 內的 [data-inited-appear] 重新 appear()（選單內容依 delay 進場）
     關：反向設回起始值 → 等 transitionend → dialog.close() → 把內部 appear 重設，下次再播
   --------------------------------------------------------- */
export function modal(dialog, openers) {
  const box = dialog.querySelector('.modal__box');
  const open = () => {
    if (dialog.open) return;
    resetTree(dialog);
    dialog.showModal();
    requestAnimationFrame(() => {
      dialog.classList.add('is-open');
      playTree(dialog);
    });
  };
  const close = () => {
    if (!dialog.open || !dialog.classList.contains('is-open')) return;
    dialog.classList.remove('is-open');
    const done = () => { dialog.close(); resetTree(dialog); };
    if (reduce()) return done();
    const onEnd = (e) => {
      if (e.target !== box) return; // 子元素的 transitionend 會冒泡上來，要過濾
      box.removeEventListener('transitionend', onEnd);
      done();
    };
    box.addEventListener('transitionend', onEnd);
  };
  openers.forEach((b) => b.addEventListener('click', open));
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); }); // Esc
  dialog.addEventListener('click', (e) => { if (e.target === dialog || e.target.closest('[data-close], a[href^="#"]')) close(); });
  return { open, close };
}
