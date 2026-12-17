/* Cue Kit — 實驗室 */
(() => {
  const { T, $, $$ } = CK;
  const { set, home, cls } = CK.cue;
  CK.paint();
  const tls = [];   // 減少動態時要跳到結尾的時間軸

  // ── 01 三幕開場 ──────────────────────────────────────
  const mini = $('[data-mini-hero]');
  let heroTl, loops;
  const resetHero = () => {
    heroTl?.kill(); loops?.kill();
    gsap.killTweensOf(CK.$$('.hero__title .ch, .hero__num > span', mini));
    $$('.is-on, .is-swing, .is-swing-out', mini).forEach((el) => el.classList.remove('is-on', 'is-swing', 'is-swing-out'));
    gsap.set($$('.hero__title .ch, .hero__num > span, .hero__boat, .hero__flag, .hero__shore', mini), { clearProps: 'all' });
  };
  const playHero = () => {
    resetHero();
    heroTl = CK.script(CK.heroScript(mini), { paused: true });
    heroTl.timeScale(+$('#heroSpeed').value);
    if (CK.reduced()) heroTl.jumpToEnd(); else heroTl.play(0);
    drawChart(heroTl);
    return heroTl;
  };
  $('#heroPlay').addEventListener('click', playHero);
  $('#heroSpeed').addEventListener('input', (e) => { heroTl?.timeScale(+e.target.value); $('#heroSpeedOut').textContent = '×' + e.target.value; });
  gsap.ticker.add(() => heroTl && ($('#heroTime').textContent = heroTl.time().toFixed(2)));

  const COLORS = { sky: '#bfe3f0', sea: '#2a9d8f', title: '#ff6b5b' };
  const drawChart = (tl) => {
    const rows = tl.cueLog, end = Math.max(...rows.map((r) => r.t + Math.max(r.dur, 0.2))) + 0.1;
    const head = Object.entries(tl.labels).map(([k, v]) => `<span class="lbl" style="left:${(v / end) * 100}%"><i></i>${k} ${v.toFixed(2)}s</span>`).join('');
    $('#heroChart').innerHTML = `<div class="tl-head">${head}</div>` + rows.map((r) => {
      const l = (r.t / end) * 100, w = Math.max((r.dur / end) * 100, 0.8);
      return `<div class="tl-row"><span class="tl-k">${r.note}</span><span class="tl-bar"><i style="left:${l}%;width:${w}%;background:${COLORS[r.label] || '#ccc'}"></i></span><span class="tl-t">${r.t.toFixed(2)}s</span></div>`;
    }).join('');
  };

  // ── 02 class 脈搏 ────────────────────────────────────
  let pulses = [];
  const makePulses = () => {
    pulses.forEach((p) => p.kill());
    const on = +$('#pulseOn').value, every = Math.max(+$('#pulseEvery').value, on + 0.1);
    pulses = [
      CK.pulse($('.pulse-buoy'), { on, every }),
      CK.pulse($('.pulse-cloud'), { on, every, delay: 0.4 }),
    ].map((p) => p.start());
  };
  ['pulseOn', 'pulseEvery'].forEach((id) => $('#' + id).addEventListener('input', (e) => { $('#' + id + 'Out').textContent = e.target.value + 's'; makePulses(); }));
  new MutationObserver(() => ($('#pulseCls').textContent = $('.pulse-buoy').classList.contains('is-swing') ? 'cue is-swing' : 'cue'))
    .observe($('.pulse-buoy'), { attributes: true, attributeFilter: ['class'] });
  makePulses();

  // ── 03 逐字彈出 ──────────────────────────────────────
  const popChars = CK.split($('#popWord'));
  const playPop = () => {
    gsap.killTweensOf(popChars);
    const pop = CK.popLetters(popChars);
    pop.props.stagger = +$('#popEach').value;
    const tl = CK.script({ init: [set(popChars, { scale: 0 })], main: [{ cues: [pop] }] }, { paused: CK.reduced() });
    tls.push(tl);
    if (CK.reduced()) tl.jumpToEnd();
  };
  $('#popPlay').addEventListener('click', playPop);
  $('#popEach').addEventListener('input', (e) => { $('#popEachOut').textContent = (+e.target.value).toFixed(2).replace(/^0/, '') + 's'; playPop(); });

  // ── 04 數字四方飛入 ──────────────────────────────────
  const playFly = () => {
    $$('[data-fly]').forEach((box) => {
      const d = $$('span', box);
      gsap.killTweensOf(d);
      const init = CK.flyStart(d);
      const main = box.dataset.fly === 'over'
        ? CK.flyDigits(d)
        : d.map((s) => home(s, { duration: T.fly.over + T.fly.settle, ease: 'circ.out', autoAlpha: 1 }));
      tls.push(CK.script({ init, main: [{ cues: main }] }, { paused: CK.reduced() }));
    });
  };
  $('#flyPlay').addEventListener('click', playFly);

  // ── 05 航線進度條（用滑桿模擬捲動） ──────────────────
  const bar = $('#miniTrail'), ports = [0, 0.33, 0.66, 1], names = ['居民的話', '島的數字', '散步路線'];
  let last = 0, activeSeg = -1;
  const drawTrail = (p) => {
    const w = $('.trail__track', bar).offsetWidth;
    let seg = Math.min(Math.floor(p * 3), 2); const t = p >= 1 ? 1 : p * 3 - seg;
    const x = (ports[seg] + (ports[seg + 1] - ports[seg]) * t) * w;
    bar.style.setProperty('--fill-x', x + 'px');
    $('[data-trail-fill]', bar).style.width = x + 'px';
    const tri = t <= 0 || t >= 1 ? 0 : t <= 0.5 ? t / 0.5 : (1 - t) / 0.5, dir = seg % 2 ? 1 : -1;
    $('[data-trail-boat]', bar).style.setProperty('--bob-y', dir * T.trail.bobY * tri + 'px');
    $('[data-trail-boat]', bar).style.setProperty('--bob-r', dir * T.trail.bobDeg * tri + 'deg');
    bar.classList.toggle('is-turning', p < last);
    $$('.trail__port', bar).forEach((el, i) => el.classList.toggle('is-active', i === seg));
    if (seg !== activeSeg) {
      activeSeg = seg;
      const lab = $('[data-trail-label]', bar); lab.textContent = names[seg];
      gsap.fromTo(lab, { x: -5, y: 5, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: T.trail.labelIn, ease: 'power1.out' });
    }
    last = p;
  };
  $('#trailScroll').addEventListener('input', (e) => { $('#trailOut').textContent = e.target.value + '%'; drawTrail(e.target.value / 100); });
  drawTrail(0);

  // ── 06 側甩進場 ──────────────────────────────────────
  const playSide = () => {
    const [a, b] = $$('#sideStage .mini-card');
    gsap.killTweensOf([a, b]);
    [[a, -1], [b, 1]].forEach(([el, dir], i) => tls.push(CK.script({
      init: [set(el, { x: dir * T.side.x * 0.5, y: T.side.y * 0.6, rotation: -dir * T.side.r })],
      main: [{ cues: [home(el, { duration: T.side.dur, ease: T.side.ease }, i * 0.1)] }],
    }, { paused: CK.reduced() })));
  };
  $('#sidePlay').addEventListener('click', playSide);

  // ── 07 依列進場 ──────────────────────────────────────
  const playGrid = () => {
    const cards = $$('#gridStage [data-card]');
    gsap.killTweensOf(cards);
    cards.forEach((c) => c.classList.remove('is-lit'));
    const A = [{ x: 30, y: 100 }, { x: -30, y: 100 }, { x: 20, y: 70 }, { x: -20, y: 70 }], B = [A[2], A[3], A[0], A[1]];
    [cards.slice(0, 4), cards.slice(4)].forEach((row, r) => tls.push(CK.script({
      init: row.map((c, i) => set(c, { ...(r ? B : A)[i], autoAlpha: 0 })),
      main: [{ label: ['row', r * 0.3], cues: [
        ...row.map((c, i) => home(c, { duration: T.grid.dur, ease: T.grid.ease }, i * T.grid.each)),
        ...row.map((c, i) => cls(c, 'is-lit', i * T.grid.each + T.grid.dot)),
      ] }],
    }, { paused: false })));
  };
  $('#gridPlay').addEventListener('click', playGrid);

  // ── 08 散開（在格子裡，用格子的中心判斷左右） ─────────
  const stage = $('#leaveStage');
  $$('.leave-card', stage).forEach((btn) => btn.addEventListener('click', () => {
    if (stage.classList.contains('is-leaving')) return;
    const mid = stage.getBoundingClientRect().left + stage.offsetWidth / 2;
    $$('[data-away="side"], [data-away="card"]', stage).forEach((el) => {
      const r = el.getBoundingClientRect(), s = r.left + r.width / 2 < mid ? -1 : 1, card = el.dataset.away === 'card';
      el.style.setProperty('--away-x', s * (card ? 260 : +(el.dataset.dist || 130)) + 'px');
      el.style.setProperty('--away-r', card ? s * 24 + 'deg' : '0deg');
    });
    btn.classList.add('is-clicked');
    stage.classList.add('is-leaving');
    setTimeout(() => { stage.classList.remove('is-leaving'); btn.classList.remove('is-clicked'); }, 1200);
  }));

  // ── 09 輪流說話 ──────────────────────────────────────
  CK.labChatter = CK.chatter($$('#chatStage [data-balloon]'), $('#chatStage'));

  // ── 10 hover ─────────────────────────────────────────
  CK.swap($('.swap-demo'));
  $$('[data-boing]').forEach(CK.boing);

  // ── 11 多層視差 ──────────────────────────────────────
  const layers = $$('#depthStage > span');
  const drawDepth = (p) => layers.forEach((el, i) => gsap.to(el, { y: T.depth[i] * (1 - p) * 0.6, duration: CK.reduced() ? 0 : T.scrub, ease: 'power3.out', overwrite: true }));
  $('#depthScroll').addEventListener('input', (e) => { $('#depthOut').textContent = Math.round(e.target.value * 100) + '%'; drawDepth(+e.target.value); });
  drawDepth(0);

  // ── 12 減少動態 ──────────────────────────────────────
  const render = () => {
    $('#reduceStatus').innerHTML = [
      ['開場劇本', CK.reduced() ? '直接跳到結尾（class 也補上）' : '照時間表演'],
      ['class 脈搏', CK.reduced() ? '全部暫停' : '定時加／拿掉 class'],
      ['對話框', CK.reduced() ? '每組固定顯示一個' : '輪流說話'],
      ['hover', CK.reduced() ? '不動' : '換姿勢、彈一下'],
    ].map(([k, v]) => `<li><b>${k}</b><span>${v}</span></li>`).join('');
  };
  CK.onReduced((r) => {
    render();
    if (!r) return;
    heroTl?.jumpToEnd(); tls.forEach((tl) => tl.jumpToEnd());
    // 常駐的呼吸／晃動也停下來、歸位
    const actors = $$('.hero__title .ch, .hero__num > span', mini);
    gsap.killTweensOf(actors); gsap.set(actors, { x: 0, y: 0, rotation: 0, scale: 1 });
  });
  render();
  const rb = $('#reduceToggle');
  rb.addEventListener('click', () => {
    const on = rb.getAttribute('aria-pressed') !== 'true';
    CK.setForceReduce(on);
    rb.setAttribute('aria-pressed', on);
    rb.textContent = on ? '取消模擬' : '模擬「減少動態」';
  });

  addEventListener('load', () => { playHero(); playFly(); playSide(); playGrid(); playPop(); }, { once: true });
})();
