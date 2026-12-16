/* =========================================================
   lab.js — 實驗室頁的互動（重播、主題切換、轉場預覽、時間軸圖、曲線圖）
   注意：換頁只換 #swup，新頁裡的 <script> 不會執行
   → 頁面專屬邏輯一樣要寫成 Alpine 元件，並在每一頁都載入
   ========================================================= */
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-replay-intro]')) {
    FK.session.del('fk-intro');
    location.reload();
  }
});

document.addEventListener('alpine:init', () => {
  Alpine.data('lab', () => ({
    init() {
      const el = this.$el;
      el.addEventListener('click', (e) => {
        const tile = e.target.closest('.tile');
        if (e.target.closest('[data-replay]') && tile) {
          if (tile.hasAttribute('data-xfade-tile')) {
            tile.querySelectorAll('[data-xfade]').forEach((x) => x.querySelectorAll('i').forEach((i) => i.classList.toggle('is-current')));
          } else {
            FK.replay(tile.querySelector('.tile__stage'));
          }
        }
        const tb = e.target.closest('[data-toggle-theme]');
        if (tb) {
          const box = tb.closest('.themebox');
          box.dataset.theme = box.dataset.theme === 'dark' ? 'light' : 'dark';
        }
        if (e.target.closest('[data-play-frame]') && !FK.reduced) FK.transition.preview(document.querySelector('#swup'));
      });
      renderTimeline(el.querySelector('[data-timeline]'));
      renderCurves(el.querySelector('[data-curves]'));
    },
  }));

  /* ---------- 時間軸圖：數字全部來自 FK.T ---------- */
  function renderTimeline(box) {
    if (!box) return;
    const { seg, out, in: inn, name } = FK.T;
    const edgesOut = seg.dur + seg.each * (seg.count - 1);
    const swap = Math.max(out.content, edgesOut);
    const inStart = swap + inn.delay;
    const chars = 3;                                   // 「實驗室」三個字
    const cStart = swap + name.delay;
    const cEnd = cStart + name.each * (chars - 1) + name.dur;
    const endAt = cEnd + name.hold;
    const rows = [
      ['out', '舊內容 模糊上飄', 0, out.content],
      ['out', '角落裝飾 淡入＋轉圈', 0, out.spinIn],
      ['out', '四邊 40 格 順時針點亮', 0, edgesOut],
      ['net', '同時 fetch 新頁 HTML', 0, swap],
      ['swap', '換掉 #swup → Alpine destroy / init', swap, 0.03],
      ['in', '角落裝飾 淡出', inStart, inn.spinOut],
      ['in', '四條邊 退出畫面', inStart, inn.edges],
      ['name', '頁名 逐字出現', cStart, cEnd - cStart],
      ['name', '頁名 歸位（.is-end）', endAt, name.move],
      ['name', '下方內容 淡入', endAt + name.contentDelay, name.contentDur],
    ];
    const total = Math.max(...rows.map((r) => r[2] + r[3]));
    const pct = (v) => (v / total) * 100;
    const ticks = [];
    for (let t = 0; t <= total + 1e-6; t += 0.5) ticks.push(`<span style="left:${pct(t)}%">${t.toFixed(1)}</span>`);
    box.innerHTML = `<div class="tl__axis">${ticks.join('')}</div>` + rows.map(([k, label, s, d]) => `
      <div class="tl__row"><span class="tl__label">${label}</span>
        <span class="tl__track"><i class="tl__bar tl__bar--${k}" style="left:${pct(s)}%;width:max(4px,${pct(d)}%)"></i>
        <em style="${pct(s + d) > 80 ? `right:calc(${100 - pct(s)}% + 6px)` : `left:calc(${pct(s + d)}% + 6px)`}">${s.toFixed(2)}–${(s + d).toFixed(2)}</em></span></div>`).join('');
  }

  /* ---------- 曲線圖：SVG 的三次貝茲 = CSS cubic-bezier，控制點直接帶入 ---------- */
  function renderCurves(box) {
    if (!box) return;
    const curves = [
      ['--ease-base', [0.71, -0.02, 0.27, 1.04], '重 in-out，頭尾各帶一點點回彈：位移、線條、手寫圈都用它'],
      ['--ease-back', [0.68, -0.55, 0.265, 1.55], '超出 0–1 的部分被夾住 → 透明度前後各「卡住」一段：主視覺 6 秒交叉淡化'],
    ];
    const W = 220, H = 220, m = 24, yMin = -0.7, yMax = 1.7;
    const X = (x) => m + x * (W - 2 * m);
    const Y = (y) => H - m - ((y - yMin) / (yMax - yMin)) * (H - 2 * m);
    box.innerHTML = curves.map(([name, [x1, y1, x2, y2], note]) => `
      <figure class="curve">
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${name} 曲線">
          <rect x="${X(0)}" y="${Y(yMax)}" width="${X(1) - X(0)}" height="${Y(1) - Y(yMax)}" class="curve__clip"/>
          <rect x="${X(0)}" y="${Y(0)}" width="${X(1) - X(0)}" height="${Y(yMin) - Y(0)}" class="curve__clip"/>
          <path d="M${X(0)} ${Y(0)}H${X(1)}M${X(0)} ${Y(1)}H${X(1)}" class="curve__guide"/>
          <path d="M${X(0)} ${Y(0)}L${X(x1)} ${Y(y1)}M${X(1)} ${Y(1)}L${X(x2)} ${Y(y2)}" class="curve__handle"/>
          <path d="M${X(0)} ${Y(0)}C${X(x1)} ${Y(y1)} ${X(x2)} ${Y(y2)} ${X(1)} ${Y(1)}" class="curve__line"/>
          <circle cx="${X(x1)}" cy="${Y(y1)}" r="3.5" class="curve__pt"/><circle cx="${X(x2)}" cy="${Y(y2)}" r="3.5" class="curve__pt"/>
          <text x="${X(1) + 4}" y="${Y(1) + 4}">1</text><text x="${X(1) + 4}" y="${Y(0) + 4}">0</text>
        </svg>
        <figcaption><code>${name}: cubic-bezier(${[x1, y1, x2, y2].join(', ')})</code><span>${note}</span></figcaption>
      </figure>`).join('');
  }
});
