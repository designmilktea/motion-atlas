import { observe, replay, resetTree, playTree } from './appear.js';
import { carousel, marquee, modal } from './components.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* =========================================================
   1. SVG 場景（取代原站照片）
   ========================================================= */
const oni = (x, y, s = 1, r = 0) =>
  `<use href="#oni" width="${100 * s}" height="${92 * s}" x="${x}" y="${y}" transform="rotate(${r} ${x + 50 * s} ${y + 46 * s})"/>`;
const SCENES = {
  plate: `<rect width="400" height="400" fill="#ebe6da"/><circle cx="200" cy="210" r="150" fill="#2b2b29"/><circle cx="200" cy="210" r="132" fill="#343432"/>
          ${oni(95, 120, 1.05, -14)}${oni(205, 110, 1.05, 12)}${oni(150, 205, 1.05, 2)}`,
  board: `<rect width="400" height="400" fill="#f2eee5"/><rect x="40" y="120" width="320" height="210" rx="18" fill="#c9a476"/>
          <rect x="40" y="120" width="320" height="210" rx="18" fill="none" stroke="#b08a5c" stroke-width="3"/>
          <path d="M60 160h280M60 200h280M60 240h280M60 280h280" stroke="#bf9a6b" stroke-width="2"/>${oni(85, 150, 1.15, -6)}${oni(210, 150, 1.15, 8)}`,
  field: `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9d9b5"/><stop offset="1" stop-color="#d9b874"/></linearGradient></defs>
          <rect width="400" height="400" fill="url(#sky)"/><circle cx="290" cy="120" r="48" fill="#f6ecd3"/>
          <path d="M0 230 Q100 200 200 228 T400 220 V400 H0Z" fill="#7d8a4e"/><path d="M0 280 Q120 250 230 278 T400 270 V400 H0Z" fill="#c4a24f"/>
          ${Array.from({ length: 14 }, (_, k) => `<path d="M${k * 30 + 6} 400 Q${k * 30 + 14} 330 ${k * 30 + 24} 300" stroke="#a5852f" stroke-width="3" fill="none"/>`).join('')}`,
  dark: `<rect width="400" height="400" fill="#1f2622"/><circle cx="200" cy="200" r="140" fill="#2c332e"/>${oni(150, 150, 1, 0)}`,
};
const scene = (k) => `<svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${SCENES[k]}</svg>`;
$$('[data-scene]').forEach((el) => { el.innerHTML = scene(el.dataset.scene); });

/* =========================================================
   2. Hero 輪播：每張 slide = 外層 fade(1s) + 內層 zoom(4s linear)
   ========================================================= */
$('#heroCar').innerHTML = ['plate', 'board', 'dark'].map((k, i) => `
  <div class="slide" data-appear="fade" style="--a-delay:0s;--a-dur:var(--dur-fade)" ${i === 0 ? 'data-label="輪播第一張淡入"' : ''}>
    <div class="scene" data-appear="zoom" style="--a-delay:0s;--a-dur:var(--dur-kb);--a-ease:linear" ${i === 0 ? 'data-label="Ken Burns 1.07→1（= 換圖間隔）"' : ''}>${scene(k)}</div>
  </div>`).join('');

/* =========================================================
   3. Presets 實驗室
   ========================================================= */
const box = `<div class="tile__box"><svg viewBox="0 0 100 92"><use href="#oni"/></svg></div>`;
const LAB = [
  ['fade', 'opacity 0 → 1', `<div class="tile__box" data-appear="fade">${box}</div>`],
  ['up', 'opacity + translate 0 20px', `<div class="tile__box" data-appear="up">${box}</div>`],
  ['down', 'opacity + translate 0 -10px', `<div class="tile__box" data-appear="down" style="--a-dur:.6s">${box}</div>`],
  ['blur', 'blur(20px) → 0', `<div class="tile__box" data-appear="blur" style="--a-dur:1s;--a-ease:var(--ease-soft)">${box}</div>`],
  ['zoom', 'scale 1.07 → 1（4s linear）', `<div class="scene" data-appear="zoom" style="--a-dur:4s;--a-ease:linear">${scene('field')}</div>`],
  ['curtain', 'scale 1 1 → 1 0（origin top）', `<div class="scene">${scene('plate')}</div><div class="curtain" data-appear="curtain" style="--curtain:#fff"></div>`],
  ['curtain down', 'origin bottom', `<div class="scene">${scene('board')}</div><div class="curtain" data-appear="curtain" data-dir="down" style="--curtain:#fff"></div>`],
  ['curtain left', 'scale 1 1 → 0 1', `<div class="scene">${scene('dark')}</div><div class="curtain" data-appear="curtain" data-dir="left" style="--curtain:#fff"></div>`],
  ['stagger', '--i × 120ms', `<div class="tile__list" data-stagger style="--base-delay:.2s">${[0, 1, 2, 3].map((i) => `<i data-appear="up" style="--i:${i}"></i>`).join('')}</div>`],
];
$('#labGrid').innerHTML = LAB.map(([name, note, stage]) =>
  `<div class="tile"><div class="tile__stage">${stage}</div><b>${name}</b><code>${note}</code></div>`).join('');
$('#replayLab').addEventListener('click', () => replay($('#labGrid')));

/* =========================================================
   4. 首屏時間軸：直接讀元素的 --a-delay / --a-dur（HTML 是唯一資料來源）
   ========================================================= */
// --a-delay 可能寫成 var(--d2)：放一個子元素，讓瀏覽器把繼承下來的變數算成秒數
const rows = $$('[data-label]').map((el) => {
  const probe = document.createElement('i');
  probe.style.cssText = 'position:absolute;transition-delay:var(--a-delay);transition-duration:var(--a-dur)';
  el.append(probe);
  const cs = getComputedStyle(probe);
  const row = { label: el.dataset.label, at: parseFloat(cs.transitionDelay), dur: parseFloat(cs.transitionDuration) };
  probe.remove();
  return row;
}).sort((a, b) => a.at - b.at);
const total = Math.max(...rows.map((r) => r.at + Math.min(r.dur, 2.4)), 3);
$('#tl').innerHTML = rows.map(({ label, at, dur }) => {
  const l = (at / total) * 100, w = (Math.min(dur, total - at) / total) * 100;
  const pos = l + w > 60 ? `right:${100 - l}%;padding-right:8px` : `left:${l + w}%;padding-left:8px`;
  return `<div class="tl__row"><i class="tl__bar" style="left:${l}%;width:${w}%"></i><span class="tl__label" style="${pos}"><b>${at.toFixed(1)}s</b>${label}${dur > total - at ? `（${dur}s）` : ''}</span></div>`;
}).join('') + `<div class="tl__axis">${Array.from({ length: Math.floor(total) + 1 }, (_, s) => `<span>${s}s</span>`).join('')}</div><i class="tl__cursor"></i>`;

function runCursor() {
  $('.tl__cursor').animate([{ left: '18px', opacity: 1 }, { left: 'calc(100% - 18px)', opacity: 1 }, { opacity: 0 }],
    { duration: total * 1000 + 300, easing: 'linear' });
}

/* =========================================================
   5. 首屏重播：所有 data-label 元素一起 reset → play（各自用自己的 delay）
   ========================================================= */
function replayHero() {
  const roots = [$('#mqTop'), $('.side'), $('#top')];
  roots.forEach(resetTree);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    roots.forEach(playTree);
    // 輪播由元件自己管：只重播目前這張
    resetTree($('#heroCar')); replay($('#heroCar .is-current'));
    runCursor();
  }));
}
$('#replayHero').addEventListener('click', replayHero);

/* =========================================================
   啟動
   ========================================================= */
carousel($('#heroCar'), { interval: 4000 });
marquee($('#mqTop'), { speed: 40 });
marquee($('#mqBig'), { speed: 80, reverse: true });
modal($('#menu'), [$('#menuBtn')]);
observe(document);
runCursor();
