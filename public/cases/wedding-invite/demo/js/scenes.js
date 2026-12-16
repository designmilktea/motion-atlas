/* =========================================================
   scenes.js — 四個捲動場景 + 一般 reveal
   共通寫法（原站每個場景都一樣）：
     p = 這一段捲了幾成（0–1，由 SK.scene 算好）
     SK.win(p, a, b) 切出「這個動作負責的那一小段」
     把結果寫成 CSS 變數 / class，或拿去 scrub 一條暫停的 GSAP 時間軸（tl.time(x)）
   ========================================================= */
(() => {
  const SK = window.SK;
  const root = document.documentElement;
  const ease = (name) => gsap.parseEase(name);
  const out2 = ease('power2.out'), inOut1 = ease('power1.inOut'), out1 = ease('power1.out');

  /* 減少動態切換時：拆掉場景、清掉 inline style，再依新設定重建 */
  const scenes = [];
  const define = (setup) => {
    let api = null;
    const start = () => { api = SK.reduced() ? null : setup(); };
    const stop = () => { api?.destroy(); api = null; };
    scenes.push({ start, stop });
    start();
  };
  SK.onReduced(() => scenes.forEach((s) => { s.stop(); s.start(); }));
  const debounce = (fn, ms = 150) => { let t; return () => { clearTimeout(t); t = setTimeout(fn, ms); }; };

  /* =========================================================
     Letter：星火收束 → 卡片綻開 → 標題閃爍 → 星沿線滾下、文字跟著出現
     ========================================================= */
  define(() => {
    const sec = document.getElementById('letter');
    if (!sec) return null;
    const $ = (s) => sec.querySelector(s), $$ = (s) => [...sec.querySelectorAll(s)];
    const card = $('.letter__card'), sparks = $$('.letter__sparks i');
    const band = $('.letter__band'), eyeText = $('.letter__eyebrow-text');
    const rule = $('[data-rule]'), star = $('.rule__star'), paras = $$('.letter__para');
    const stamp = $('.letter__stamp'), plate = $('.letter__plate');
    const chars = SK.splitChars($('[data-flicker]'));
    let head, body, geo, spin = 180;

    /* 星火起點：繞一圈、半徑與角度用種子亂數，弧線往垂直方向偏 → 不是直直飛進來 */
    function measure() {
      const r = sec.querySelector('.scene__pin').getBoundingClientRect();
      const cx = r.width / 2, cy = r.height / 2;
      const R = Math.min(r.width, r.height) * 0.46;
      geo = {
        w: card.offsetWidth, h: card.offsetHeight,
        pts: sparks.map((_, i) => {
          const a = (i / sparks.length) * Math.PI * 2 + (SK.seeded(i, 5) - 0.5) * 0.6;
          const rr = R * (0.8 + SK.seeded(i, 9) * 0.45);
          const sx = cx + Math.cos(a) * rr * 1.5, sy = cy + Math.sin(a) * rr;
          const dx = cx - sx, dy = cy - sy, len = Math.hypot(dx, dy) || 1;
          const bend = len * 0.22 * (i % 2 ? 1 : -1);
          return { sx, sy, ex: cx, ey: cy, ox: (-dy / len) * bend, oy: (dx / len) * bend };
        }),
      };
      spin = SK.rollSpin(rule.offsetHeight);
    }

    /* 標題的時間軸：總長固定 1，之後用 tl.time(0–1) 控制 */
    function buildHead() {
      head?.kill();
      const tl = gsap.timeline({ paused: true });
      tl.fromTo(band, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.25, ease: 'power2.out' }, 0)
        .to(band, { clipPath: 'inset(0 0% 0 100%)', duration: 0.3, ease: 'power2.inOut' }, 0.3)
        .fromTo(eyeText, { clipPath: 'inset(-50% 100% -50% 0)' }, { clipPath: 'inset(-50% 0% -50% 0)', duration: 0.3, ease: 'power2.inOut' }, 0.3);
      /* 種子閃爍：每個字閃 2–4 次、每次長短不同，但同一個字每次都一樣 */
      chars.forEach((c, n) => {
        const startAt = 0.1 + SK.seeded(n, 3) * 0.45;
        const times = 2 + Math.floor(SK.seeded(n, 11) * 3);
        const seg = ((0.95 - startAt) * 0.5) / (times * 2 + 1);
        const kf = [];
        for (let k = 0; k < times; k++) {
          kf.push({ opacity: 1, duration: seg * (0.6 + SK.seeded(n * 7 + k, 5) * 0.8) });
          kf.push({ opacity: 0, duration: seg * (0.6 + SK.seeded(n * 7 + k, 13) * 0.8) });
        }
        kf.push({ opacity: 1, duration: seg });
        gsap.set(c, { opacity: 0 });
        tl.to(c, { keyframes: kf, ease: 'none' }, startAt);
      });
      tl.set({}, {}, 1);
      head = tl;
    }

    /* 內文的時間軸：每段的開始時間 = 它在線上的位置 → 星滾到哪，字就出現到哪 */
    function buildBody() {
      body?.kill();
      const tl = gsap.timeline({ paused: true });
      const rr = rule.getBoundingClientRect();
      paras.forEach((p) => {
        const lines = p.querySelectorAll('.letter__line');
        const t = SK.clamp((p.getBoundingClientRect().top - rr.top) / rr.height - 0.04);
        tl.fromTo(lines, { opacity: 0, y: 10, filter: 'blur(5px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.1, ease: 'power2.out', stagger: 0.022 }, t);
      });
      tl.fromTo(stamp, { opacity: 0, scale: 1.35, rotate: -6 }, { opacity: 1, scale: 1, rotate: 0, duration: 0.08, ease: 'back.out(1.7)' }, 0.84)
        .fromTo(plate, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.09, ease: 'power2.out' }, 0.9)
        .set({}, {}, 1);
      body = tl;
    }

    let lastHead = NaN, lastBody = NaN;
    function render(p) {
      // A. 星火收束（0 – .2）
      const a = SK.win(p, 0, 0.2), e = out1(a);
      geo.pts.forEach((pt, i) => {
        const bow = Math.sin(Math.PI * e);
        const x = SK.lerp(pt.sx, pt.ex, e) + pt.ox * bow, y = SK.lerp(pt.sy, pt.ey, e) + pt.oy * bow;
        const s = sparks[i].style;
        s.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
        s.opacity = (SK.win(p, 0, 0.03) * (1 - SK.win(a, 0.92, 1))).toFixed(3);
        s.scale = (1 - SK.win(a, 0.7, 1) * 0.6).toFixed(3);
      });
      // B. 卡片從一個點綻開（.17 – .32）
      const dot = 10 * SK.win(a, 0.85, 1), b = out2(SK.win(p, 0.17, 0.32));
      const iy = (geo.h / 2 - dot) * (1 - b), ix = (geo.w / 2 - dot) * (1 - b);
      card.style.clipPath = `inset(${iy.toFixed(1)}px ${ix.toFixed(1)}px round ${SK.lerp(dot, 28, b).toFixed(1)}px)`;
      // C. 標題（.30 – .50）
      const c = SK.win(p, 0.3, 0.5);
      if (c !== lastHead) { lastHead = c; head.time(c); }
      // D. 星沿線滾下 + 內文（.50 – .94）
      const v = SK.win(p, 0.5, 0.94);
      if (v !== lastBody) {
        lastBody = v;
        SK.setVar(rule, '--star-pos', v);
        star.style.rotate = `${(v * spin).toFixed(1)}deg`;
        body.time(v);
      }
    }

    measure(); buildHead(); buildBody();
    const sc = SK.scene(sec, render);
    const onResize = debounce(() => { measure(); buildHead(); buildBody(); lastHead = lastBody = NaN; sc.measure(); render(sc.progress()); });
    addEventListener('resize', onResize);
    document.fonts?.ready.then(onResize);
    return {
      destroy() {
        sc.destroy(); removeEventListener('resize', onResize);
        head.kill(); body.kill();
        gsap.set([band, eyeText, ...chars, ...$$('.letter__line'), stamp, plate, ...sparks, star], { clearProps: 'all' });
        card.style.clipPath = ''; rule.style.removeProperty('--star-pos');
      },
    };
  });

  /* =========================================================
     Stacks：釘住 + 橫向平移；卡片依「捲動速度」傾斜，停下來慢慢回正
     ========================================================= */
  define(() => {
    const sec = document.getElementById('stacks');
    if (!sec) return null;
    const track = sec.querySelector('.stacks__track');
    const books = [...sec.querySelectorAll('.book')];
    const covers = books.map((b) => b.querySelector('.book__cover'));
    const count = sec.querySelector('[data-stacks-count]');
    let max = 0, centers = [], lastX = 0, tilt = 0, idx = -1;
    const measure = () => {
      max = Math.max(0, track.scrollWidth - innerWidth);
      centers = books.map((b) => b.offsetLeft + b.offsetWidth / 2);
    };
    function render(p) {
      const x = -inOut1(SK.win(p, 0.08, 0.92)) * max;
      const vel = x - lastX; lastX = x;
      tilt = SK.lerp(tilt, SK.clamp(vel * 0.3, -9, 9), 0.12);   // 每幀往目標靠 12%：停下來自然回正
      SK.setVar(track, '--_pan-x', `${x.toFixed(1)}px`);
      const mid = innerWidth / 2;
      let best = 0, bestD = Infinity;
      centers.forEach((c, i) => {
        const d = Math.abs(c + x - mid);
        if (d < bestD) { bestD = d; best = i; }
        SK.setVar(books[i], '--_lift', Math.max(0, 1 - d / (innerWidth * 0.35)) * 18, 1);
        SK.setVar(covers[i], '--_tilt', `${tilt.toFixed(2)}deg`);
      });
      if (best !== idx) { idx = best; count.textContent = String(best + 1).padStart(2, '0'); }
    }
    measure();
    const sc = SK.scene(sec, render, { every: true });
    const onResize = debounce(() => { measure(); sc.measure(); });
    addEventListener('resize', onResize);
    return {
      destroy() {
        sc.destroy(); removeEventListener('resize', onResize);
        track.style.removeProperty('--_pan-x');
        books.forEach((b, i) => { b.style.removeProperty('--_lift'); covers[i].style.removeProperty('--_tilt'); });
      },
    };
  });

  /* =========================================================
     Story：四章節。圓環進度弧 + 沿弧滾動的星 + 章節交疊（舊的那張「變舊」退場）
     ========================================================= */
  const arcPath = (deg, R = 48) => {
    const d = SK.clamp(deg, 0, 360);
    if (d < 0.01) return '';
    const pt = (a) => { const r = (a * Math.PI) / 180; return `${(50 + R * Math.sin(r)).toFixed(3)} ${(50 - R * Math.cos(r)).toFixed(3)}`; };
    if (d > 359.99) return `M ${pt(0)} A ${R} ${R} 0 1 1 ${pt(180)} A ${R} ${R} 0 1 1 ${pt(0)}`;
    return `M ${pt(0)} A ${R} ${R} 0 ${d > 180 ? 1 : 0} 1 ${pt(d)}`;
  };
  SK.arcPath = arcPath;

  define(() => {
    const sec = document.getElementById('timeline');
    if (!sec) return null;
    const $$ = (s) => [...sec.querySelectorAll(s)];
    const shots = $$('.story__shot'), caps = $$('.story__cap'), dots = $$('.story__dots li');
    const photo = sec.querySelector('.story__photo'), stage = sec.querySelector('.story__stage');
    const arc = sec.querySelector('.story__ring-arc'), star = sec.querySelector('.story__star');
    const yearEl = sec.querySelector('[data-story-year]');
    const years = ['1987', '1999', '2011', 'NOW'];
    const N = shots.length;
    const ticks = sec.querySelector('.story__ticks');
    ticks.innerHTML = Array.from({ length: N }, (_, i) => {
      const a = (i / N) * Math.PI * 2;
      return `<line x1="${50 + 45.5 * Math.sin(a)}" y1="${50 - 45.5 * Math.cos(a)}" x2="${50 + 50.5 * Math.sin(a)}" y2="${50 - 50.5 * Math.cos(a)}"/>`;
    }).join('');
    let spin = 180, cur = 0;
    const measure = () => { spin = SK.rollSpin(Math.PI * 2 * stage.offsetWidth * 0.5664); };

    function setChapter(i) {
      if (i === cur) return;
      cur = i;
      caps.forEach((c, k) => c.classList.toggle('is-current', k === i));
      dots.forEach((d, k) => d.classList.toggle('is-current', k === i));
      gsap.killTweensOf(yearEl);
      gsap.to(yearEl, {
        yPercent: -40, opacity: 0, duration: 0.16, ease: 'power2.in',
        onComplete: () => { yearEl.textContent = years[i]; gsap.fromTo(yearEl, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.32, ease: 'power3.out' }); },
      });
    }

    function render(p) {
      const pp = SK.win(p, 0.04, 0.96);
      const f = pp * N, i = Math.min(N - 1, Math.floor(f)), t = f - i;
      const mix = i < N - 1 ? SK.win(t, 0.75, 1) : 0;     // 每章最後 25% 和下一章交疊
      const blending = mix > 0;
      shots.forEach((s, k) => {
        s.classList.toggle('is-current', !blending && k === i);
        s.classList.toggle('is-lower', blending && k === i);
        s.classList.toggle('is-upper', blending && k === i + 1);
        SK.setVar(s, '--_age', blending && k === i ? mix : 0, 3);   // 要退場的那張慢慢泛黃、變糊
      });
      SK.setVar(photo, '--_mix', mix, 3);
      setChapter(mix > 0.5 ? i + 1 : i);
      const deg = pp * 360, rad = (deg * Math.PI) / 180;
      arc.setAttribute('d', arcPath(deg));
      star.style.left = `${(50 + 56.64 * Math.sin(rad)).toFixed(2)}%`;
      star.style.top = `${(50 - 56.64 * Math.cos(rad)).toFixed(2)}%`;
      SK.setVar(star, '--_star-roll', `${(pp * spin).toFixed(1)}deg`);
    }
    measure();
    const sc = SK.scene(sec, render);
    const onResize = debounce(() => { measure(); sc.measure(); render(sc.progress()); });
    addEventListener('resize', onResize);
    return {
      destroy() {
        sc.destroy(); removeEventListener('resize', onResize);
        arc.setAttribute('d', arcPath(360));
        star.style.left = '50%'; star.style.top = `${50 - 56.64}%`;
      },
    };
  });

  /* =========================================================
     Hours：整個畫面變暗（--scene-darken），句子跟著線條出現，日期的星星彈出
     ========================================================= */
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  SK.sceneDarken = 0;
  SK.syncThemeColor = () => {
    const night = SK.sceneDarken > 0.5 || root.dataset.theme === 'night';
    themeMeta?.setAttribute('content', night ? '#0e1f1b' : '#efe9dc');
  };
  define(() => {
    const sec = document.getElementById('hours');
    if (!sec) return null;
    const phrase = [...sec.querySelectorAll('.hours__phrase span')];
    let popped = false, wasNight = null;
    function render(p) {
      const d = SK.clamp(SK.win(p, 0, 0.2) - SK.win(p, 0.86, 1));
      SK.sceneDarken = d;
      SK.setVar(root, '--scene-darken', d, 3);
      const night = d > 0.5;
      if (night !== wasNight) { wasNight = night; SK.syncThemeColor(); }
      SK.setVar(sec, '--_lead', out2(SK.win(p, 0.12, 0.45)));
      phrase.forEach((s, i) => {
        const o = out2(SK.win(p, 0.2 + i * 0.1, 0.38 + i * 0.1));
        s.style.opacity = o.toFixed(3);
        s.style.translate = `0 ${((1 - o) * 24).toFixed(1)}px`;
        s.style.filter = o < 1 ? `blur(${((1 - o) * 6).toFixed(1)}px)` : '';
      });
      // 遲滯：.42 以上彈出、.30 以下才收回 → 在邊界附近捲動不會一直閃
      if (!popped && p > 0.42) { popped = true; sec.classList.add('is-pop', 'is-loops-live'); }
      else if (popped && p < 0.3) { popped = false; sec.classList.remove('is-pop', 'is-loops-live'); }
    }
    const sc = SK.scene(sec, render);
    return {
      destroy() {
        sc.destroy();
        SK.sceneDarken = 0; root.style.removeProperty('--scene-darken'); SK.syncThemeColor();
        sec.style.removeProperty('--_lead'); sec.classList.remove('is-pop', 'is-loops-live');
        phrase.forEach((s) => s.removeAttribute('style'));
      },
    };
  });

  /* =========================================================
     一般 reveal：進畫面加 .is-in；data-reveal-reset → 從下方離開（使用者往回捲）時重置
     重置一定要先加 .fx-reset 關掉 transition，不然會看到它「倒著播」
     ========================================================= */
  const revealIO = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const el = e.target;
      if (e.isIntersecting) el.classList.add('is-in');
      else if (el.hasAttribute('data-reveal-reset') && e.boundingClientRect.top > 0 && el.classList.contains('is-in')) {
        el.classList.add('fx-reset'); el.classList.remove('is-in');
        void el.offsetWidth; el.classList.remove('fx-reset');
      }
    }
  }, { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('[data-reveal]').forEach((el) => revealIO.observe(el));

  /* 畫面外暫停常駐動畫（rootMargin 25%：快進來前就先恢復） */
  const offIO = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle('is-offscreen', !e.isIntersecting)), { rootMargin: '25% 0px' });
  document.querySelectorAll('[data-offscreen-pause]').forEach((el) => offIO.observe(el));

  /* 導覽列標示目前章節：只看「畫面正中間那一條線」碰到誰 */
  const links = new Map([...document.querySelectorAll('.chrome__nav a')].map((a) => [a.hash.slice(1), a]));
  const navIO = new IntersectionObserver((entries) => entries.forEach((e) => {
    const a = links.get(e.target.id);
    if (a) e.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  }), { rootMargin: '-50% 0px -50% 0px' });
  document.querySelectorAll('[data-section]').forEach((s) => navIO.observe(s));
})();
