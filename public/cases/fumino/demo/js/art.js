/* Flip Kit — 插畫（全部原創的簡單幾何 SVG）
 * HTML 寫 <span data-art="roll" data-color="tomato" data-pattern="check"></span>，這裡填入 SVG。 */
(() => {
  const C = { tomato: '#e4572e', mint: '#5fb49c', butter: '#f3c64b', sky: '#7fa7d9', ink: '#2d2a26', paper: '#fffaf0', plum: '#9b5d8c' };
  let uid = 0;

  const pattern = (id, kind, color) => {
    const c = C[color] || color;
    switch (kind) {
      case 'check': return `<pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${C.paper}"/><rect width="5" height="10" fill="${c}" opacity=".55"/><rect width="10" height="5" fill="${c}" opacity=".55"/></pattern>`;
      case 'dots':  return `<pattern id="${id}" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="${c}"/><circle cx="4.5" cy="4.5" r="1.8" fill="${C.paper}"/></pattern>`;
      case 'stripe':return `<pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="${C.paper}"/><rect width="4" height="8" fill="${c}"/></pattern>`;
      case 'wave':  return `<pattern id="${id}" width="16" height="8" patternUnits="userSpaceOnUse"><rect width="16" height="8" fill="${c}"/><path d="M0 4q4-4 8 0t8 0" fill="none" stroke="${C.paper}" stroke-width="1.6"/></pattern>`;
      default:      return `<pattern id="${id}" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="${c}"/></pattern>`;
    }
  };

  // 一捲膠帶；pose 0–3 讓尾巴換角度，翻頁書用
  const roll = ({ color = 'tomato', pattern: p = 'check', pose = 0 }) => {
    const id = 'p' + uid++;
    const tails = [
      'M88 50 C 110 52, 128 70, 150 66 L 152 82 C 128 88, 108 70, 88 66 Z',
      'M88 50 C 108 40, 126 30, 148 36 L 146 52 C 124 46, 106 58, 88 66 Z',
      'M88 50 C 104 62, 112 86, 132 100 L 120 112 C 100 96, 92 74, 88 66 Z',
      'M88 50 C 112 48, 132 52, 156 46 L 158 62 C 134 68, 110 66, 88 66 Z',
    ];
    return `<svg viewBox="0 0 170 120" aria-hidden="true"><defs>${pattern(id, p, color)}</defs>
      <path d="${tails[pose % 4]}" fill="url(#${id})" stroke="${C.ink}" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="58" cy="58" r="44" fill="url(#${id})" stroke="${C.ink}" stroke-width="2.6"/>
      <circle cx="58" cy="58" r="20" fill="${C.paper}" stroke="${C.ink}" stroke-width="2.6"/>
      <path d="M36 38 q8-8 18-10" fill="none" stroke="${C.paper}" stroke-width="3" stroke-linecap="round" opacity=".8"/></svg>`;
  };

  const star = ({ color = 'butter', points = 4 }) => {
    const n = +points, R = 46, r = n === 4 ? 14 : 20, pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = (Math.PI / n) * i - Math.PI / 2, rad = i % 2 ? r : R;
      pts.push((50 + Math.cos(a) * rad).toFixed(1) + ',' + (50 + Math.sin(a) * rad).toFixed(1));
    }
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="${pts.join(' ')}" fill="${C[color] || color}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/></svg>`;
  };

  const badge = ({ text = 'NEW', color = 'tomato' }) =>
    `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4 L60 18 77 12 79 30 96 36 86 50 96 64 79 70 77 88 60 82 50 96 40 82 23 88 21 70 4 64 14 50 4 36 21 30 23 12 40 18Z" fill="${C[color]}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/><text x="50" y="58" text-anchor="middle" font-family="Gochi Hand, cursive" font-size="24" fill="${C.paper}">${text}</text></svg>`;

  const arrow = () =>
    `<svg viewBox="0 0 60 90" aria-hidden="true"><path d="M30 6 C 22 30, 38 48, 30 74" fill="none" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/><path d="M16 60 L30 80 L44 60" fill="none" stroke="${C.ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  // 圓形印章（loader 與 footer 用）；pose 換內圈文字位置做 2 格動畫
  const stamp = ({ pose = 0, color = 'tomato' }) =>
    `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88" fill="${C.paper}" stroke="${C.ink}" stroke-width="5"/>
      <circle cx="100" cy="100" r="70" fill="none" stroke="${C[color]}" stroke-width="3" stroke-dasharray="${pose ? '10 7' : '4 6'}"/>
      <g transform="rotate(${pose ? 8 : -8} 100 100)"><circle cx="100" cy="92" r="30" fill="${C[color]}" stroke="${C.ink}" stroke-width="4"/><circle cx="100" cy="92" r="12" fill="${C.paper}" stroke="${C.ink}" stroke-width="4"/>
      <path d="M126 104 C 140 110, 150 124, 160 120" fill="none" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/></g>
      <text x="100" y="158" text-anchor="middle" font-family="Gochi Hand, cursive" font-size="26" fill="${C.ink}">Tapé Tapé</text></svg>`;

  // 隨手剪的紙片（拼貼用）
  const scrap = ({ color = 'mint', shape = 0 }) => {
    const shapes = [
      'M8 14 L92 6 L96 84 L4 92 Z',
      'M50 4 C 80 4, 96 26, 94 52 C 92 82, 66 96, 44 94 C 16 92, 4 70, 6 46 C 8 20, 24 4, 50 4 Z',
      'M6 30 L50 4 L94 30 L84 92 L16 92 Z',
      'M4 20 Q 30 4 50 18 Q 72 4 96 20 L 92 80 Q 70 96 50 82 Q 30 96 8 80 Z',
    ];
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${shapes[shape % 4]}" fill="${C[color] || color}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/></svg>`;
  };

  // 跟著游標的小手（footer）
  const hand = () =>
    `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M20 54 C 12 44, 8 34, 12 28 C 15 24, 20 28, 22 32 L22 10 C 22 5, 30 5, 30 10 L30 26 L32 8 C 32 3, 40 3, 40 8 L40 28 L42 14 C 42 9, 50 9, 50 14 L50 38 C 50 48, 44 54, 36 56 Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/></svg>`;

  // 實心／空心兩個姿勢（hover 換一格、目前章節）
  const dot = ({ filled = 0, color = 'tomato' }) =>
    `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2 L12.5 7.5 18 8.2 14 12.2 15 18 10 15.2 5 18 6 12.2 2 8.2 7.5 7.5Z" fill="${filled ? C[color] : 'none'}" stroke="${C.ink}" stroke-width="1.8" stroke-linejoin="round"/></svg>`;

  const ART = { roll, star, badge, arrow, stamp, scrap, hand, dot };
  FK.art = (kind, opt = {}) => (ART[kind] ? ART[kind](opt) : '');
  FK.paint = (scope = document) => {
    scope.querySelectorAll('[data-art]').forEach((el) => {
      if (el.dataset.painted) return;
      el.innerHTML = FK.art(el.dataset.art, { ...el.dataset });
      el.dataset.painted = '1';
    });
  };
})();
