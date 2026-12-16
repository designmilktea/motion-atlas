/* =========================================================
   lab.js — 實驗室：每一格都呼叫首頁用的同一個函式
   ========================================================= */
(() => {
  const SK = window.SK;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const press = (group, btn) => $$('button', group).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));

  /* ---------- 時間軸圖 ---------- */
  function chart(el, rows) {
    const end = Math.max(...rows.map((r) => r.at + SK.span(r)));
    const total = Math.ceil(end / 0.5) * 0.5;
    const ticks = total / 0.5;
    el.innerHTML = rows.map((r) => {
      const span = SK.span(r);
      const stag = span - r.dur;
      return `<div class="chart__row" title="${r.label}｜${r.at}s 開始｜${r.dur}s｜${r.ease}${r.each ? `｜stagger ${r.each} × ${r.n}` : ''}">
        <span class="chart__label">${r.at.toFixed(2)}s ${r.label}</span>
        <span class="chart__track" style="--ticks:${ticks}"><span class="chart__bar" style="--l:${(r.at / total) * 100}%;--w:${(span / total) * 100}%;--s:${span ? (stag / span) * 100 : 0}%"><i></i></span></span>
      </div>`;
    }).join('') + `<div class="chart__axis"><span></span><div>${Array.from({ length: ticks + 1 }, (_, i) => `<span>${(i * 0.5).toFixed(1)}</span>`).join('')}</div></div>`;
  }
  chart($('[data-chart="pre"]'), SK.T.pre.exit);
  chart($('[data-chart="hero"]'), SK.T.hero);

  /* ---------- 01 迷你 preloader ---------- */
  const mini = $('[data-mini-pre]');
  const log = $('[data-pre-log]');
  let running = false;
  const resetMini = () => {
    gsap.killTweensOf([mini, ...$$('*', mini)]);
    gsap.set(mini, { '--_p': 0, '--_run': 1, '--_set': 0, '--_squash': 1, '--_open': 0, opacity: 1 });
    gsap.set($$('.pre__sparks i', mini), { '--_burst': 0, opacity: 1 });
    gsap.set([$('.pre__dial', mini), ...$$('.pre__num', mini)], { opacity: 1 });
    $$('[data-pre-num]', mini).forEach((n) => (n.textContent = '0'));
  };
  $$('[data-pre-run]').forEach((btn) => btn.addEventListener('click', async () => {
    if (running) return;
    running = true;
    $$('[data-pre-run]').forEach((b) => (b.disabled = true));
    resetMini();
    const slow = btn.dataset.preRun === 'slow';
    const each = slow ? 1.6 : 0.1;
    log.innerHTML = `<li>${slow ? '慢網路' : '快網路'}：3 項資源，每 ${each}s 完成一項</li>`;
    const add = (html) => log.insertAdjacentHTML('beforeend', `<li>${html}</li>`);
    const tasks = [1, 2, 3].map((i) => new Promise((r) => setTimeout(r, i * each * 1000)));
    const t0 = performance.now();
    await SK.Preloader(mini, {
      tasks,
      cover: () => (Math.hypot(mini.offsetWidth, mini.offsetHeight) / 2) * 1.08,
      onStep: (step, s, why) => add(`<b>${s.toFixed(2)}s</b> 跳到 ${Math.round(step * 100)}%（${why === 'real' ? '真實進度已到' : why === 'cap' ? '9 秒上限' : '等滿 3 秒，強制往前'}）`),
      onStable: (ms) => add(`<b>${((performance.now() - t0) / 1000).toFixed(2)}s</b> 幀率穩定（等了 ${Math.round(ms)}ms）→ 開幕`),
      onReveal: () => add(`<b>${((performance.now() - t0) / 1000).toFixed(2)}s</b> 光圈開始打開 → 主視覺開始進場`),
    });
    add(`<b>${((performance.now() - t0) / 1000).toFixed(2)}s</b> 完成`);
    running = false;
    $$('[data-pre-run]').forEach((b) => (b.disabled = false));
  }));

  /* ---------- 02 互補遮罩 ---------- */
  const mask = $('[data-mask-demo]');
  $('[data-mask-range]').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    mask.style.setProperty('--_p', v);
    $$('.pre__num', mask).forEach((n) => (n.firstChild.textContent = String(Math.round(v * 100))));
  });
  $$('[data-mask-show]').forEach((b) => b.addEventListener('click', () => { mask.dataset.show = b.dataset.maskShow; press(b.parentElement, b); }));

  /* ---------- 03 / 04 閃爍：同一個產生器，換亂數來源 ---------- */
  function flickerTo(tl, chars, rand, { from = 0.1, spread = 0.45, end = 0.95 } = {}) {
    chars.forEach((c, n) => {
      const startAt = from + rand(n, 3) * spread;
      const times = 2 + Math.floor(rand(n, 11) * 3);
      const seg = ((end - startAt) * 0.5) / (times * 2 + 1);
      const kf = [];
      for (let k = 0; k < times; k++) {
        kf.push({ opacity: 1, duration: seg * (0.6 + rand(n * 7 + k, 5) * 0.8) });
        kf.push({ opacity: 0, duration: seg * (0.6 + rand(n * 7 + k, 13) * 0.8) });
      }
      kf.push({ opacity: 1, duration: seg });
      gsap.set(c, { opacity: 0 });
      tl.to(c, { keyframes: kf, ease: 'none' }, startAt);
    });
    return tl;
  }
  const fChars = SK.splitChars($('[data-flicker-word]'));
  let fMode = 'seed', fTl;
  const runFlicker = () => {
    fTl?.kill();
    const rand = fMode === 'seed' ? SK.seeded : () => Math.random();
    fTl = flickerTo(gsap.timeline(), fChars, rand);
    fTl.timeScale(0.6);
  };
  $('[data-flicker-run]').addEventListener('click', runFlicker);
  $$('[data-flicker-mode]').forEach((b) => b.addEventListener('click', () => { fMode = b.dataset.flickerMode; press(b.parentElement, b); runFlicker(); }));
  runFlicker();

  const sTl = gsap.timeline({ paused: true });
  sTl.fromTo($('[data-scrub-band]'), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.25, ease: 'power2.out' }, 0)
    .to($('[data-scrub-band]'), { clipPath: 'inset(0 0% 0 100%)', duration: 0.3, ease: 'power2.inOut' }, 0.3)
    .fromTo($('[data-scrub-text]'), { clipPath: 'inset(-50% 100% -50% 0)' }, { clipPath: 'inset(-50% 0% -50% 0)', duration: 0.3, ease: 'power2.inOut' }, 0.3);
  flickerTo(sTl, SK.splitChars($('[data-scrub-title]')), SK.seeded);
  sTl.set({}, {}, 1);
  const sOut = $('[data-scrub-out]');
  $('[data-scrub-range]').addEventListener('input', (e) => { const v = Number(e.target.value); sTl.time(v); sOut.textContent = `tl.time(${v.toFixed(2)})`; });

  /* ---------- 05 滾動的星 ---------- */
  const rollRange = $('[data-roll-range]');
  const rolls = $$('[data-roll]');
  const renderRoll = () => {
    const v = Number(rollRange.value);
    rolls.forEach((rule) => {
      const len = rule.offsetHeight;
      const total = rule.dataset.roll === 'snap' ? SK.rollSpin(len) : (len / 11) * (180 / Math.PI);
      const deg = v * total;
      rule.style.setProperty('--star-pos', v);
      $('.roll__star', rule).style.rotate = `${deg.toFixed(1)}deg`;
      const rest = ((deg % 90) + 90) % 90;
      $(`[data-roll-out="${rule.dataset.roll}"]`).textContent = `${Math.round(deg)}°${v === 1 ? (rest < 0.5 || rest > 89.5 ? '（正）' : `（歪 ${Math.round(rest)}°）`) : ''}`;
    });
  };
  rollRange.addEventListener('input', renderRoll);
  renderRoll();

  /* ---------- 06 收束弧線 ---------- */
  const cv = $('[data-converge]'), cPaths = $('[data-converge-paths]', cv), cDots = $('[data-converge-dots]', cv);
  const cRange = $('[data-converge-range]'), cBend = $('[data-converge-bend]');
  const out1 = gsap.parseEase('power1.out');
  const pts = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 + (SK.seeded(i, 5) - 0.5) * 0.6;
    const rr = 80 * (0.8 + SK.seeded(i, 9) * 0.45);
    const sx = 150 + Math.cos(a) * rr * 1.5, sy = 100 + Math.sin(a) * rr;
    const dx = 150 - sx, dy = 100 - sy, len = Math.hypot(dx, dy);
    const bend = len * 0.22 * (i % 2 ? 1 : -1);
    return { sx, sy, ox: (-dy / len) * bend, oy: (dx / len) * bend };
  });
  const at = (p, e, bend) => {
    const bow = bend ? Math.sin(Math.PI * e) : 0;
    return [SK.lerp(p.sx, 150, e) + p.ox * bow, SK.lerp(p.sy, 100, e) + p.oy * bow];
  };
  cDots.innerHTML = pts.map(() => '<circle r="4" class="converge__dot"/>').join('');
  const renderConverge = () => {
    const e = out1(Number(cRange.value)), bend = cBend.checked;
    cPaths.innerHTML = pts.map((p) => `<path d="M${Array.from({ length: 31 }, (_, k) => at(p, k / 30, bend).map((n) => n.toFixed(1)).join(' ')).join(' L')}"/>`).join('');
    $$('circle', cDots).forEach((c, i) => { const [x, y] = at(pts[i], e, bend); c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); });
  };
  cRange.addEventListener('input', renderConverge);
  cBend.addEventListener('change', renderConverge);
  renderConverge();

  /* ---------- 07 圓環進度弧 ---------- */
  const rRange = $('[data-ring-range]'), rArc = $('[data-ring-arc]'), rStar = $('[data-ring-star]');
  const renderRing = () => {
    const deg = Number(rRange.value), rad = (deg * Math.PI) / 180;
    const d = SK.arcPath(deg);
    rArc.setAttribute('d', d);
    rStar.style.left = `${50 + 48 * Math.sin(rad)}%`;
    rStar.style.top = `${50 - 48 * Math.cos(rad)}%`;
    $('[data-ring-out]').textContent = `${deg}°`;
    $('[data-ring-d]').textContent = d || '（0°：不畫）';
  };
  rRange.addEventListener('input', renderRing);
  renderRing();

  /* ---------- 08 reveal 重置 ---------- */
  $$('[data-reset-run]').forEach((b) => b.addEventListener('click', () => {
    const box = $(`[data-reset-box="${b.dataset.resetRun}"]`);
    if (b.dataset.resetRun === 'good') return SK.replayClass([box]);
    box.classList.remove('is-in');                                    // 錯誤示範：下一幀就加回去
    requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('is-in')));
  }));

  /* ---------- 09 光球 + 品質 ---------- */
  const oc = $('[data-orb-mini]');
  let dark = 0, orb = null;
  try { orb = SK.Orb(oc, { scroll: false, getDark: () => dark }); } catch (e) { console.warn(e); }
  if (orb) {
    orb.setTheme(document.documentElement.dataset.theme);
    let off = null;
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !off) off = SK.loop.add(() => orb.draw(), 50);
      else if (!e.isIntersecting && off) { off(); off = null; }
    }).observe(oc);
    $$('[data-q]').forEach((b) => b.addEventListener('click', () => { orb.setQuality(Number(b.dataset.q)); press(b.parentElement, b); }));
    $('[data-orb-dots]').addEventListener('change', (e) => orb.set('dots', e.target.checked ? 6 : 0));
    $('[data-orb-grain]').addEventListener('change', (e) => orb.set('grain', e.target.checked ? 0.09 : 0));
    $('[data-orb-dark]').addEventListener('input', (e) => (dark = Number(e.target.value)));
    const stats = $('[data-orb-stats]');
    let lastDraws = 0;
    setInterval(() => {
      const s = orb.stats;
      stats.textContent = `畫布 ${s.w}×${s.h}px・DPR ${s.dpr}・每秒畫 ${s.draws - lastDraws} 次`;
      lastDraws = s.draws;
    }, 1000);
  } else {
    oc.replaceWith(Object.assign(document.createElement('p'), { className: 'hint', textContent: '這個瀏覽器不支援 WebGL2：首頁會改用 CSS 漸層（html.no-webgl）。' }));
  }

  /* ---------- 10 指標 ---------- */
  const area = $('[data-pointer-area]');
  SK.trail(document.body, { area });
  SK.clickBursts({ area });

  /* ---------- 11 場景變暗 ---------- */
  const dd = $('[data-darken-demo]');
  $('[data-darken-range]').addEventListener('input', (e) => dd.style.setProperty('--scene-darken', e.target.value));

  /* ---------- 12 延後的常駐循環 ---------- */
  const ld = $('[data-loops-demo]'), lo = $('[data-loops-out]');
  const runLoops = () => {
    ld.classList.remove('is-loops-live');
    lo.textContent = '進場中…（星星還不會閃）';
    gsap.timeline()
      .fromTo($('.loops-demo__word', ld), { opacity: 0, yPercent: 60, filter: 'blur(6px)' }, { opacity: 1, yPercent: 0, filter: 'blur(0px)', duration: 0.9, ease: 'power3.out' }, 0)
      .fromTo($$('.loops-demo__star', ld), { scale: 0, rotate: -90 }, { scale: 1, rotate: 0, duration: 0.5, ease: 'back.out(2)', stagger: 0.08 }, 0.5)
      .call(() => { ld.classList.add('is-loops-live'); lo.textContent = '1.4s：加上 .is-loops-live → CSS 循環開始'; }, null, 1.4);
  };
  $('[data-loops-run]').addEventListener('click', runLoops);
  runLoops();
})();
