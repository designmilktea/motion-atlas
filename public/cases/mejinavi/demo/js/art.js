/* Cue Kit — 插畫（全部原創的簡單幾何 SVG）
 * HTML 寫 <span data-art="cloud" data-v="1"></span>，CK.paint() 填入 SVG。 */
(() => {
  const C = { ink: '#1f2a36', navy: '#1d3557', sea: '#2a9d8f', deep: '#1b6f6a', sky: '#bfe3f0', sand: '#f6e7c8', coral: '#ff6b5b', sun: '#ffc94a', foam: '#fffaf0', moss: '#7cb518', lilac: '#b8a1e3' };
  const col = (c, d) => C[c] || c || d;
  const S = `stroke="${C.ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

  const A = {
    cloud: ({ v = 0 }) => {
      const p = [
        'M20 60 q-14 0 -14 -14 q0 -16 18 -16 q4 -20 26 -20 q20 0 26 16 q6 -6 16 -6 q20 0 20 20 q12 2 12 12 q0 8 -10 8 z',
        'M14 52 q0 -14 16 -14 q6 -22 32 -22 q24 0 30 22 q18 -2 22 14 z',
        'M10 50 q0 -18 22 -18 q10 -16 30 -10 q14 -10 30 2 q20 0 20 26 z',
      ][v % 3];
      return `<svg viewBox="0 0 130 70" aria-hidden="true"><path d="${p}" fill="${C.foam}" ${S}/></svg>`;
    },
    island: () => `<svg viewBox="0 0 600 260" aria-hidden="true">
      <path d="M20 250 C 80 170, 150 120, 230 110 C 300 60, 380 70, 430 120 C 500 130, 560 190, 590 250 Z" fill="${C.moss}" ${S}/>
      <path d="M150 250 C 200 190, 260 160, 320 170 C 380 160, 430 200, 470 250 Z" fill="#5a9216" ${S}/>
      <g transform="translate(372 30)"><path d="M10 110 L18 20 L42 20 L50 110 Z" fill="${C.foam}" ${S}/>
        <path d="M14 70 L46 70 M16 45 L44 45" ${S} stroke="${C.coral}" stroke-width="9"/>
        <rect x="12" y="6" width="36" height="16" rx="3" fill="${C.sun}" ${S}/><path d="M8 6 L30 -10 L52 6 Z" fill="${C.coral}" ${S}/></g>
      <circle cx="150" cy="170" r="22" fill="#5a9216" ${S}/><circle cx="178" cy="160" r="18" fill="#6aa31a" ${S}/></svg>`,
    wave: ({ color = 'sea', v = 0 }) => {
      const tops = ['M0 40 Q 90 0 180 40 T 360 40 T 540 40 T 720 40 T 900 40 T 1080 40 T 1260 40 T 1440 40', 'M0 30 Q 120 70 240 30 T 480 30 T 720 30 T 960 30 T 1200 30 T 1440 30', 'M0 50 Q 60 20 120 50 T 240 50 T 360 50 T 480 50 T 600 50 T 720 50 T 840 50 T 960 50 T 1080 50 T 1200 50 T 1320 50 T 1440 50'];
      return `<svg viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true"><path d="${tops[v % 3]} L1440 220 L0 220 Z" fill="${col(color)}" ${S}/></svg>`;
    },
    boat: ({ color = 'coral' }) => `<svg viewBox="0 0 120 100" aria-hidden="true">
      <path d="M58 8 L58 66 M58 12 L96 60 L58 60 Z" fill="${C.foam}" ${S}/><path d="M54 18 L22 60 L54 60 Z" fill="${col(color)}" ${S}/>
      <path d="M8 66 L112 66 L96 90 L22 90 Z" fill="${C.navy}" ${S}/><circle cx="44" cy="78" r="4" fill="${C.sun}"/><circle cx="70" cy="78" r="4" fill="${C.sun}"/></svg>`,
    gull: () => `<svg viewBox="0 0 120 70" aria-hidden="true"><path d="M8 34 Q 30 8 58 34 Q 86 8 112 34" fill="none" ${S} stroke-width="5"/><circle cx="58" cy="36" r="7" fill="${C.foam}" ${S}/><path d="M64 36 l10 3 -10 3" fill="${C.sun}" ${S} stroke-width="2"/></svg>`,
    whale: () => `<svg viewBox="0 0 140 110" aria-hidden="true"><path d="M70 104 C 60 70, 50 50, 22 30 C 40 30, 58 40, 70 52 C 82 40, 100 30, 118 30 C 90 50, 80 70, 70 104 Z" fill="${C.navy}" ${S}/><path d="M48 18 q4 -12 0 -16 M70 14 q0 -10 0 -14 M92 18 q-4 -12 0 -16" fill="none" stroke="${C.sky}" stroke-width="4" stroke-linecap="round"/></svg>`,
    buoy: ({ color = 'coral' }) => `<svg viewBox="0 0 80 120" aria-hidden="true"><path d="M40 4 L40 26" ${S}/><circle cx="40" cy="6" r="5" fill="${C.sun}" ${S}/>
      <path d="M18 92 L26 26 L54 26 L62 92 Z" fill="${C.foam}" ${S}/><path d="M22 60 L58 60 L60 76 L20 76 Z M25 36 L55 36 L56 46 L24 46 Z" fill="${col(color)}"/>
      <path d="M18 92 L26 26 L54 26 L62 92 Z" fill="none" ${S}/><ellipse cx="40" cy="98" rx="34" ry="10" fill="${C.navy}" ${S}/></svg>`,
    sign: ({ text = '港口' }) => `<svg viewBox="0 0 160 150" aria-hidden="true"><path d="M74 40 L74 146 M86 40 L86 146" ${S} stroke-width="6"/>
      <path d="M14 22 L130 22 L150 40 L130 58 L14 58 Z" fill="${C.sun}" ${S}/><text x="72" y="48" text-anchor="middle" font-size="24" font-weight="700" fill="${C.ink}" font-family="Huninn, sans-serif">${text}</text>
      <path d="M146 76 L30 76 L10 94 L30 112 L146 112 Z" fill="${C.coral}" ${S}/></svg>`,
    // 居民：pose off＝平常；on＝揮手＋亮色背景（hover 換姿勢）
    resident: ({ kind = 'cat', pose = 'off' }) => {
      const on = pose === 'on';
      const bg = on ? `<circle cx="80" cy="80" r="74" fill="${C.sun}"/>` : `<circle cx="80" cy="80" r="74" fill="${C.sky}"/>`;
      const eye = on ? `<path d="M58 74 q6 -6 12 0 M90 74 q6 -6 12 0" fill="none" ${S}/>` : `<circle cx="64" cy="74" r="4" fill="${C.ink}"/><circle cx="96" cy="74" r="4" fill="${C.ink}"/>`;
      const mouth = on ? `<path d="M68 92 q12 14 24 0" fill="${C.coral}" ${S}/>` : `<path d="M72 92 q8 6 16 0" fill="none" ${S}/>`;
      const arm = on ? `<path d="M128 110 q16 -24 4 -44" fill="none" ${S} stroke-width="8"/><circle cx="130" cy="62" r="9" fill="${C.foam}" ${S}/>` : '';
      const heads = {
        cat:    `<path d="M40 60 L44 24 L66 44 Q80 40 94 44 L116 24 L120 60 Q130 100 80 112 Q30 100 40 60 Z" fill="#f4a259" ${S}/>`,
        crab:   `<ellipse cx="80" cy="82" rx="46" ry="34" fill="${C.coral}" ${S}/><path d="M38 60 q-20 -20 -6 -36 q8 10 18 4 M122 60 q20 -20 6 -36 q-8 10 -18 4" fill="${C.coral}" ${S}/>`,
        turtle: `<circle cx="80" cy="80" r="40" fill="#8ab17d" ${S}/><path d="M60 50 q20 -14 40 0" fill="none" ${S}/>`,
        gull:   `<circle cx="80" cy="80" r="40" fill="${C.foam}" ${S}/><path d="M80 88 l26 6 -26 6 z" fill="${C.sun}" ${S}/>`,
      };
      return `<svg viewBox="0 0 160 160" aria-hidden="true">${bg}${arm}${heads[kind] || heads.cat}${eye}${kind === 'gull' ? '' : mouth}</svg>`;
    },
    route: ({ kind = 'lighthouse' }) => {
      const k = {
        lighthouse: `<path d="M62 120 L70 34 L90 34 L98 120 Z" fill="${C.foam}" ${S}/><path d="M66 88 L94 88 M68 62 L92 62" stroke="${C.coral}" stroke-width="10"/><path d="M62 120 L70 34 L90 34 L98 120 Z" fill="none" ${S}/><rect x="64" y="18" width="32" height="18" rx="3" fill="${C.sun}" ${S}/>`,
        shell: `<path d="M80 120 C 30 110, 26 50, 80 30 C 134 50, 130 110, 80 120 Z" fill="${C.sand}" ${S}/><path d="M80 120 L80 34 M80 120 L56 44 M80 120 L104 44 M80 120 L40 64 M80 120 L120 64" ${S}/>`,
        pool: `<ellipse cx="80" cy="84" rx="58" ry="34" fill="${C.sea}" ${S}/><circle cx="60" cy="80" r="8" fill="${C.coral}" ${S}/><path d="M96 74 l14 -6 0 14 z" fill="${C.sun}" ${S}/><circle cx="84" cy="98" r="5" fill="${C.foam}" ${S}/>`,
        sunset: `<circle cx="80" cy="82" r="34" fill="${C.coral}" ${S}/><rect x="12" y="84" width="136" height="40" fill="${C.navy}"/><path d="M12 84 L148 84 M30 100 L70 100 M90 112 L130 112" ${S} stroke="${C.foam}"/>`,
      };
      return `<svg viewBox="0 0 160 140" aria-hidden="true">${k[kind] || k.shell}</svg>`;
    },
    dot: ({ filled }) => `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" fill="${filled ? C.coral : C.foam}" ${S} stroke-width="2.5"/></svg>`,
    // 頁尾的遠山（四層，越前面越深）
    ridge: ({ v = 0 }) => {
      const fills = ['#9fd3c7', '#5fb3a1', '#2a9d8f', '#1b6f6a'];
      const tops = ['M0 120 L120 60 L240 100 L380 40 L520 110 L660 50 L800 100 L940 30 L1080 90 L1220 50 L1440 110',
        'M0 130 L160 70 L300 120 L460 60 L620 120 L780 70 L940 130 L1100 60 L1260 120 L1440 80',
        'M0 140 C 200 80, 360 80, 520 130 C 680 80, 860 70, 1020 130 C 1180 90, 1320 90, 1440 120',
        'M0 150 C 240 110, 480 110, 720 150 C 960 110, 1200 110, 1440 150'];
      return `<svg viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true"><path d="${tops[v % 4]} L1440 220 L0 220 Z" fill="${fills[v % 4]}" ${S}/></svg>`;
    },
  };

  CK.art = (kind, opt = {}) => (A[kind] ? A[kind](opt) : '');
  CK.paint = (scope = document) => {
    scope.querySelectorAll('[data-art]:not([data-painted])').forEach((el) => {
      el.innerHTML = CK.art(el.dataset.art, { ...el.dataset });
      el.dataset.painted = '';
    });
  };
})();
