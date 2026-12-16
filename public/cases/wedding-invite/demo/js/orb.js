/* =========================================================
   orb.js — WebGL2 背景：融合的光球（metaball）+ 中間調顆粒 + 依暗度增加的墨點 + 暗角
   SK.Orb(canvas, options) → { setQuality, setDark, draw, destroy }
   效能設計（原站註解裡實測過的做法）：
   - 墨點只檢查「最近的 2×2 格」，不檢查 3×3（少一半以上的計算）
   - 大部分格子是空的 → 先用亂數判斷「這格有沒有點」，沒有就跳過（early exit）
   - 顆粒每秒只換 12 次（看起來像底片在跳，也省 GPU）
   - 品質 1：DPR 降到 1；品質 2：每 2 幀才畫 1 次
   ========================================================= */
(() => {
  const SK = window.SK;

  const VS = `#version 300 es
  in vec2 aPos; void main(){ gl_Position = vec4(aPos, 0., 1.); }`;

  const FS = `#version 300 es
  precision highp float;
  uniform vec2 uRes;
  uniform float uDpr;
  uniform vec4 uOrbs[4];          // xy = 位置（x 已乘長寬比）、z = 半徑、w = 強度
  uniform vec3 uPaper, uTint, uInk, uNight;
  uniform float uDark;            // 場景變暗 0–1
  uniform float uGrain, uGrainT, uDot;
  out vec4 outColor;

  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

  void main(){
    vec2 px = gl_FragCoord.xy;
    float asp = uRes.x / uRes.y;
    vec2 uv = px / uRes; uv.x *= asp;

    // 1. metaball 場：每顆球貢獻 r² / d²，加總後用 smoothstep 切出柔邊
    float f = 0.;
    for (int i = 0; i < 4; i++) { vec2 d = uv - uOrbs[i].xy; f += uOrbs[i].z * uOrbs[i].z / (dot(d, d) + 1e-4) * uOrbs[i].w; }
    float m = smoothstep(.55, 2.4, f);

    vec3 bg = mix(uPaper, uNight, uDark);
    vec3 orbC = mix(uTint, uNight * 1.9 + .02, uDark);
    vec3 col = mix(bg, orbC, m * .62);

    // 2. 墨點：格子大小 uDot（CSS px），只看最近 2×2 格；暗的地方點比較多
    if (uDot > 0.) {
      vec2 g = px / (uDot * uDpr);
      vec2 base = floor(g - .5);
      float ink = 0.;
      for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) {
        vec2 c = base + vec2(i, j);
        if (hash(c) > m * .85) continue;               // early exit：這格沒有點
        vec2 cp = c + .5 + (vec2(hash(c + 7.1), hash(c + 3.3)) - .5) * .5;
        float rad = .16 + .2 * hash(c + 1.7);
        float d = length(g - cp);
        ink = max(ink, 1. - smoothstep(rad - .07, rad + .07, d));
      }
      col = mix(col, mix(uInk, uPaper * .85, uDark), ink * .55);
    }

    // 3. 顆粒：中間調最強（亮部、暗部都弱），像底片
    float lum = dot(col, vec3(.299, .587, .114));
    float n = hash(floor(px / uDpr) + uGrainT * 17.13) - .5;
    col += n * uGrain * (1. - abs(2. * lum - 1.));

    // 4. 暗角
    vec2 q = px / uRes - .5;
    col *= 1. - dot(q, q) * .32;
    outColor = vec4(col, 1.);
  }`;

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const THEMES = {
    day: { paper: hex('#efe9dc'), tint: hex('#a9b2a6'), ink: hex('#1e3a33') },
    night: { paper: hex('#11241f'), tint: hex('#2f5148'), ink: hex('#efe9dc') },
  };
  const NIGHT = hex('#0e1f1b');

  SK.Orb = function Orb(canvas, opt = {}) {
    const o = { dots: 6, grain: 0.09, grainFps: 12, scroll: true, ...opt };
    let gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return null;
    let prog, loc = {}, quality = 0, frame = 0, draws = 0, t = 0, last = performance.now(), dark = 0, lost = false;
    const theme = { paper: [...THEMES.day.paper], tint: [...THEMES.day.tint], ink: [...THEMES.day.ink] };
    let target = THEMES[document.documentElement.dataset.theme] || THEMES.day;

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    function init() {
      prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // 一個蓋滿畫面的大三角形
      const a = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      ['uRes', 'uDpr', 'uOrbs', 'uPaper', 'uTint', 'uInk', 'uNight', 'uDark', 'uGrain', 'uGrainT', 'uDot'].forEach((n) => (loc[n] = gl.getUniformLocation(prog, n)));
    }
    init();

    let dpr = 1;
    function resize() {
      dpr = quality >= 1 ? 1 : Math.min(devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
    }
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    /* 四顆球各自繞著 Lissajous 曲線慢慢漂；捲動時整體往上推一點（視差） */
    const ORBS = [
      { x: 0.25, y: 0.65, r: 0.2, w: 1, ax: 0.08, ay: 0.06, sx: 0.07, sy: 0.05, ph: 0 },
      { x: 0.78, y: 0.82, r: 0.17, w: 1, ax: 0.07, ay: 0.08, sx: 0.05, sy: 0.08, ph: 2 },
      { x: 0.6, y: 0.3, r: 0.15, w: 0.9, ax: 0.1, ay: 0.05, sx: 0.06, sy: 0.04, ph: 4 },
      { x: 0.1, y: 0.15, r: 0.13, w: 0.8, ax: 0.06, ay: 0.07, sx: 0.09, sy: 0.06, ph: 1 },
    ];
    const orbBuf = new Float32Array(16);

    function draw(force) {
      if (lost || (document.hidden && !force)) return;
      const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!SK.reduced()) t += dt;
      frame++;
      if (quality >= 2 && frame % 2 && !force) return;     // 品質 2：每 2 幀畫 1 次
      // 主題顏色慢慢過去（換日夜時不會「啪」一下）
      const k = SK.reduced() ? 1 : 1 - Math.pow(0.001, dt);
      ['paper', 'tint', 'ink'].forEach((key) => { for (let i = 0; i < 3; i++) theme[key][i] += (target[key][i] - theme[key][i]) * k; });
      const asp = canvas.width / canvas.height;
      const sy = o.scroll ? (scrollY / Math.max(1, innerHeight)) * 0.06 : 0;
      ORBS.forEach((b, i) => {
        orbBuf[i * 4] = (b.x + Math.sin(t * b.sx * 6.283 + b.ph) * b.ax) * asp;
        orbBuf[i * 4 + 1] = ((b.y + Math.cos(t * b.sy * 6.283 + b.ph) * b.ay + sy * (1 + i * 0.3)) % 1.3) - 0.15;
        orbBuf[i * 4 + 2] = b.r;
        orbBuf[i * 4 + 3] = b.w;
      });
      gl.uniform2f(loc.uRes, canvas.width, canvas.height);
      gl.uniform1f(loc.uDpr, dpr);
      gl.uniform4fv(loc.uOrbs, orbBuf);
      gl.uniform3fv(loc.uPaper, theme.paper);
      gl.uniform3fv(loc.uTint, theme.tint);
      gl.uniform3fv(loc.uInk, theme.ink);
      gl.uniform3fv(loc.uNight, NIGHT);
      gl.uniform1f(loc.uDark, opt.getDark ? opt.getDark() : dark);
      gl.uniform1f(loc.uGrain, o.grain);
      gl.uniform1f(loc.uGrainT, SK.reduced() ? 0 : Math.floor(t * o.grainFps) / o.grainFps);
      gl.uniform1f(loc.uDot, o.dots);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      draws++;
      if (frame < 3) canvas.classList.add('is-ready');   // 第一次畫完才顯示（避免空白畫布閃黑）
    }

    const onLost = (e) => { e.preventDefault(); lost = true; };
    const onRestored = () => { lost = false; init(); resize(); draw(true); };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    return {
      draw,
      setDark: (v) => (dark = v),
      setTheme: (name) => (target = THEMES[name] || THEMES.day),
      setQuality(level) { quality = level; resize(); },
      set: (key, v) => (o[key] = v),
      get quality() { return quality; },
      get stats() { return { w: canvas.width, h: canvas.height, dpr, draws }; },
      destroy() { ro.disconnect(); canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onRestored); gl.getExtension('WEBGL_lose_context')?.loseContext(); gl = null; },
    };
  };
})();
