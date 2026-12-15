import {
  initFluidRoot, markLoaded, splitText, scrollReveal, timeline,
  lockScroll, shouldPlayIntro, prefersReducedMotion,
} from './core.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

initFluidRoot();
splitText('.js-split');

/* =========================================================
   1. 筆畫資料：用資料描述「字由哪些筆畫組成、從哪裡飛進來」
      單位 = 設計格（字框 365 × 140），JS 轉成 % 所以會隨字框縮放
      原站是把每個筆畫畫成 SVG path，起始角度寫死在 CSS（.ugo1…ugo11）
   ========================================================= */
const W = 365, H = 140;
const STROKES = [
  // type, x, y, w, h,  rotate, tx, ty (rem), delay(s)
  ['v',   0,   0, 20, 140, -40, -30, -10, 0],    // L
  ['h',   0, 120, 80,  20, -33, -20,  24, .08],
  ['v', 110,   0, 20, 140,  28,  18, -26, .04],  // I
  ['v', 160,   0, 20, 140, -52, -24,  12, .12],  // F
  ['h', 160,   0, 85,  20,  35,  30, -18, .06],
  ['h', 160,  60, 70,  20, -24,  22,  20, .16],
  ['h', 265,   0,100,  20,  46,  34, -30, .1],   // T
  ['v', 305,   0, 20, 140, -30,  16,  28, .14],
];
const word = $('#word');
word.style.setProperty('--sx', '8%');
word.style.setProperty('--sy', '35%');
STROKES.forEach(([t, x, y, w, h, r, tx, ty, d]) => {
  const s = document.createElement('i');
  s.className = `stroke stroke--${t}`;
  Object.assign(s.style, {
    left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`,
    width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%`,
  });
  s.style.setProperty('--r', `${r}deg`);
  s.style.setProperty('--x', `${tx}rem`);
  s.style.setProperty('--y', `${ty}rem`);
  s.style.setProperty('--d', `${d}s`);
  word.append(s);
});

/* =========================================================
   2. 開場 Timeline（對照原站 home.js 的 setTimeout 鏈）
      [距上一步 ms, 動作, 標籤, 該狀態 CSS 動畫長度 ms]
   ========================================================= */
const html = document.documentElement;
const title = $('#title');
const STEPS = [
  [0,    () => lockScroll(true),                                 'lock scroll + LOADING 波浪', 2000],
  [2000, () => $('#loading').classList.add('is-hide'),             'loading.is-hide',            400],
  [420,  () => $$('.stroke').forEach((e) => e.classList.add('is-show')), 'stroke.is-show（擦出）', 660],
  [220,  () => $$('.stroke').forEach((e) => e.classList.add('is-move')), 'stroke.is-move（回彈歸位）', 660],
  [1200, () => title.classList.add('is-move'),                   'title.is-move（FLIP 移到左側）', 800],
  [360,  () => word.classList.add('is-start'),                   'word.is-start（L 形路徑）',   600],
  [260,  () => $('#sub').classList.add('is-show'),                'sub.is-show（逐字擦出）',     1900],
  [300,  () => { $('#intro').classList.add('is-done'); $('#map').classList.add('is-show'); }, 'map.is-show（圓形遮罩）', 1000],
  [920,  () => {
    ['#header', '#hint'].forEach((s) => $(s).classList.add('is-done'));
    $('#cars').classList.add('is-show');
    title.classList.add('is-settled');
    lockScroll(false);
  }, 'header / cars 進場、解鎖捲動', 600],
];

/* FLIP：量出標題「最終位置」，算出到畫面中心的差值，先用 transform 推回中心
   → 之後只要拿掉 transform 就會滑回原位。取代原站寫死的 translate(-609rem, 4rem) */
function flipTitleToCenter() {
  title.style.setProperty('--dx', '0px');
  title.style.setProperty('--dy', '0px');
  const r = title.getBoundingClientRect();
  title.style.setProperty('--dx', `${innerWidth / 2 - (r.left + r.width / 2)}px`);
  title.style.setProperty('--dy', `${innerHeight / 2 - (r.top + r.height / 2)}px`);
}

/* 重設成初始狀態：先禁用 transition（preload），移除所有狀態 class，再恢復 */
function resetIntro() {
  document.body.classList.add('preload');
  const states = ['is-show', 'is-move', 'is-start', 'is-hide', 'is-done', 'is-settled'];
  $$('.hero *, #header, #hint').forEach((el) => el.classList.remove(...states));
  flipTitleToCenter();
  void document.body.offsetWidth; // 強制 reflow，讓初始狀態先生效
  document.body.classList.remove('preload');
}

let ctrl;
async function playIntro({ instant = false } = {}) {
  ctrl?.abort();
  ctrl = new AbortController();
  scrollTo(0, 0);
  resetIntro();
  if (instant) html.classList.add('is-skip-intro');
  else runCursor();
  await timeline(STEPS.map(([d, fn]) => [d, fn]), { signal: ctrl.signal, instant });
  requestAnimationFrame(() => html.classList.remove('is-skip-intro'));
}

$('#replay').addEventListener('click', () => playIntro());

/* =========================================================
   3. Timeline 視覺化
   ========================================================= */
const tl = $('#tl');
let acc = 0;
const rows = STEPS.map(([d, , label, dur]) => { acc += d; return { at: acc, dur, label }; });
const total = Math.max(...rows.map((r) => r.at + r.dur));
tl.innerHTML = rows.map(({ at, dur, label }) => {
  const l = (at / total) * 100, w = (dur / total) * 100;
  // 標籤放在色條旁：前半段放右邊、後半段放左邊，避免超出容器
  const pos = l > 50 ? `right:${100 - l}%;padding-right:8px` : `left:${l + w}%;padding-left:8px`;
  return `<div class="tl__row"><i class="tl__bar" style="left:${l}%;width:${w}%"></i>
    <span class="tl__label" style="${pos}"><b>${(at / 1000).toFixed(2)}s</b> ${label}</span></div>`;
}).join('') + `<div class="tl__axis">${[0, 1, 2, 3, 4, 5, 6, 7].filter((s) => s * 1000 <= total).map((s) => `<span>${s}s</span>`).join('')}</div><i class="tl__cursor"></i>`;

function runCursor() {
  const c = $('.tl__cursor', tl);
  c.animate(
    [{ left: '20px', opacity: 1 }, { left: 'calc(100% - 20px)', opacity: 1 }],
    { duration: total, easing: 'linear', fill: 'forwards' },
  );
}

/* =========================================================
   4. Easing Lab：從 CSS 讀 token → 畫曲線 + 小球
   ========================================================= */
const EASES = [
  ['--ease-out-sine', '淡入 / hover'],
  ['--ease-out-4', '遮罩 / 大位移'],
  ['--ease-inout-sine', '循環'],
  ['--ease-bounce', '按鈕 / 歸位'],
  ['--ease-bounce-sine', '弱回彈'],
];
const cs = getComputedStyle(html);
$('#labRows').innerHTML = EASES.map(([v, use]) => {
  const [x1, y1, x2, y2] = cs.getPropertyValue(v).match(/[\d.]+/g).map(Number);
  const P = (x, y) => `${x * 60},${60 - y * 60}`;
  return `<div class="lab__row">
    <div class="lab__name">${v.replace('--', '')}<small>${use}</small></div>
    <svg class="lab__curve" viewBox="0 0 60 60"><rect width="60" height="60" fill="#f4f6fa"/>
      <path d="M${P(0, 0)} L${P(x1, y1)} M${P(1, 1)} L${P(x2, y2)}" stroke="#c5ccd8" stroke-width="1"/>
      <path d="M${P(0, 0)} C${P(x1, y1)} ${P(x2, y2)} ${P(1, 1)}" fill="none" stroke="#d8001b" stroke-width="2"/></svg>
    <div class="lab__rail"><div class="lab__runner" style="--ease:var(${v})"><i class="lab__dot"></i></div></div>
  </div>`;
}).join('');
$('#labPlay').addEventListener('click', () => $('#labRows').classList.toggle('is-go'));

/* =========================================================
   5. Scroll reveal（原站 ScrollObserver：rootMargin -20%、once）
   ========================================================= */
scrollReveal('.js-reveal', {
  onEnter: (el) => { if (el.id === 'kb') startKenBurns(); },
});

/* =========================================================
   6. Accordion
   ========================================================= */
$('#accBtn').addEventListener('click', () => {
  const open = $('#acc').classList.toggle('is-open');
  $('#accBtn').textContent = open ? '收合新聞' : '展開新聞';
});

/* =========================================================
   7. Slider：進度條長度 = autoplay 間隔（CSS 變數 --autoplay 共用同一個數字）
   ========================================================= */
const sl = $('#sl');
const AUTOPLAY = parseFloat(getComputedStyle(sl).getPropertyValue('--autoplay')) * 1000;
const GRADS = ['#d8001b,#f0a500', '#2f6fd6,#3aa66b', '#6b4fd8,#d8001b', '#1a1d23,#5b6270', '#3aa66b,#f0a500'];
$('#slTrack').innerHTML = GRADS.map((g, i) =>
  `<article class="slide" style="--g:linear-gradient(135deg,${g})"><div class="slide__img"><i></i></div>
   <div class="slide__body">Interview 0${i + 1}<div class="progress"></div></div></article>`).join('');
const slides = $$('.slide', sl);
let cur = 0, timer = null, paused = false;
function go(i) {
  slides[cur].classList.remove('is-current');
  cur = (i + slides.length) % slides.length;
  const track = $('#slTrack');
  const max = Math.max(0, track.scrollWidth - sl.clientWidth); // 最後幾張不要留白
  track.style.transform = `translateX(${-Math.min(slides[cur].offsetLeft, max)}px)`;
  void slides[cur].offsetWidth;
  slides[cur].classList.add('is-current');
}
function start() { clearInterval(timer); timer = setInterval(() => go(cur + 1), AUTOPLAY); }
slides.forEach((s, i) => s.addEventListener('click', () => { go(i); if (!paused) start(); }));
$('#slPause').addEventListener('click', () => {
  paused = !paused;
  $('#slPause').textContent = paused ? '播放' : '暫停';
  const bar = $('.progress', slides[cur]);
  if (paused) {
    clearInterval(timer);
    bar.style.transform = getComputedStyle(bar).transform; // 凍結在當下比例
    bar.style.transition = 'none';
  } else {
    bar.removeAttribute('style');
    go(cur);
    start();
  }
});
go(0); start();

/* =========================================================
   8. Ken Burns
   ========================================================= */
let kbStarted = false;
function startKenBurns() {
  if (kbStarted) return; kbStarted = true;
  const panes = $$('.kb__pane');
  let k = 0;
  panes[0].classList.add('is-current');
  setInterval(() => {
    panes[k].classList.remove('is-current');
    k = (k + 1) % panes.length;
    panes[k].classList.add('is-current');
  }, 5000);
}

/* =========================================================
   啟動
   ========================================================= */
markLoaded();
requestAnimationFrame(() => {
  const play = shouldPlayIntro('motionkit-intro', 0.01) && !prefersReducedMotion();
  playIntro({ instant: !play });
});
