/* Flip Kit — 實驗室 */
(() => {
  const { T } = FK;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  FK.paint();
  const loader = FK.loader();
  addEventListener('load', () => loader.out().then(() => {
    $$('[data-lab-in]').forEach((el) => el.classList.add('is-in'));
    FK.beat.start();
  }), { once: true });

  // ── 時間軸圖（讀 FK.T.hero） ─────────────────────────
  const tl = $('#timeline');
  const end = Math.max(...T.hero.map((r) => r.at + Math.max(r.dur, 0.25)));
  tl.innerHTML = T.hero.map((r) => {
    const l = (r.at / end) * 100, w = Math.max((r.dur / end) * 100, 1.2);
    return `<div class="tl-row"><span class="tl-k">${r.label}</span><span class="tl-bar"><i class="tl-${r.ease}" style="left:${l}%;width:${w}%"></i></span><span class="tl-t">${r.at}s${r.dur ? ' · ' + r.dur + 's' : ''}</span></div>`;
  }).join('') + `<p class="tl-note">最後一列：常駐跳格在 ${FK.rowOf(T.hero, 'loops').at}s 才開始（等進場演完）。</p>`;

  // ── 曲線圖（超過 1 的部分要畫出來） ─────────────────────
  const bez = (x1, y1, x2, y2) => {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, u = 1 - t;
      pts.push([3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t, 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t]);
    }
    return pts.map(([x, y]) => `${(x * 200).toFixed(1)},${(150 - y * 120).toFixed(1)}`).join(' ');
  };
  $('#curves').innerHTML = `<svg viewBox="-10 -10 220 180" class="curve-svg" role="img" aria-label="easeOutCubic 與 back-out 曲線">
    <line x1="0" y1="30" x2="200" y2="30" class="guide"/><text x="204" y="34" class="gl">1</text>
    <line x1="0" y1="150" x2="200" y2="150" class="guide"/><text x="204" y="154" class="gl">0</text>
    <polyline points="${bez(.215, .61, .355, 1)}" class="c-out"/>
    <polyline points="${bez(.175, .885, .32, 1.275)}" class="c-pop"/>
    <text x="70" y="74" class="lbl lbl-out">easeOutCubic</text><text x="30" y="16" class="lbl lbl-pop">back-out（超過 1）</text></svg>`;

  // ── 02 節拍器 ─────────────────────────────────────
  const hold = $('#hold'), holdOut = $('#holdOut');
  hold.addEventListener('input', () => { FK.beat.setHold(+hold.value); holdOut.textContent = (+hold.value).toFixed(2).replace(/^0/, '') + 's'; });
  const toggle = $('#beatToggle');
  toggle.addEventListener('click', () => {
    FK.beat.running ? FK.beat.stop() : FK.beat.start();
    toggle.textContent = FK.beat.running ? '停止' : '開始';
  });
  document.addEventListener('fk:beat', (e) => ($('#beatCount').textContent = e.detail.count));

  // ── 04 翻頁書 ─────────────────────────────────────
  const fbStep = $('#fbStep');
  fbStep.addEventListener('input', () => {
    $('#fbStage').style.setProperty('--fb-step', fbStep.value + 's');
    $('#fbOut').textContent = fbStep.value + 's';
    FK.replayAnim($('#fbStage'));
  });

  // ── 重播 ──────────────────────────────────────────
  $$('[data-replay-anim]').forEach((b) => b.addEventListener('click', () => FK.replayAnim($(b.dataset.replayAnim))));
  $$('[data-replay-in]').forEach((b) => b.addEventListener('click', () => FK.replayClass($(b.dataset.replayIn))));

  // ── 05 拼貼 ───────────────────────────────────────
  const sh = FK.shuffle($('#shuffleStage'));
  FK.labShuffle = sh;
  const count = $('#shuffleCount');
  new MutationObserver(() => (count.textContent = $$('#shuffleStage .is-shown').length))
    .observe($('#shuffleStage'), { subtree: true, attributes: true, attributeFilter: ['class'] });
  const slow = $('#shuffleSlow');
  slow.addEventListener('click', () => {
    const s = sh.tl.timeScale() === 1 ? 0.25 : 1;
    sh.tl.timeScale(s);
    slow.textContent = s === 1 ? '慢動作 ×4' : '回到正常速度';
  });

  // ── 08 換頁預覽 ───────────────────────────────────
  $('#leavePreview').addEventListener('click', () => {
    const m = $('#leaveStage .mini-loader');
    m.classList.add('is-on');
    setTimeout(() => m.classList.remove('is-on'), (T.leave.fade + 0.6) * 1000);
  });

  // ── 09 丟貼紙（出界＝離開格子） ─────────────────────
  gsap.registerPlugin(Draggable, InertiaPlugin);
  const stage = $('#throwStage'), stk = $('.throw-sticker', stage), log = $('#throwLog');
  const home = () => gsap.to(stk, { x: 0, y: 0, duration: T.throwBack.dur, ease: T.throwBack.ease });
  Draggable.create(stk, {
    type: 'x,y', inertia: true, throwResistance: 10000,
    onPress() { gsap.killTweensOf(this.target); },
    onThrowComplete() {
      const a = this.target.getBoundingClientRect(), b = stage.getBoundingClientRect();
      const out = a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom;
      log.textContent = out ? '出界了 → 回原位（.25s power2.out）' : '停在格子裡';
      if (out) home();
    },
  });
  $('#throwHome').addEventListener('click', home);

  // ── 12 減少動態 ───────────────────────────────────
  const status = $('#reduceStatus');
  const render = () => {
    status.innerHTML = [
      ['節拍器', FK.beat.running ? '在跑' : '停在第一個姿勢'],
      ['拼貼', FK.reduced() ? '全部顯示、不閃' : '在閃（離開畫面時暫停）'],
      ['翻頁書', FK.reduced() ? '停在第一格' : '在翻'],
      ['進場', FK.reduced() ? '直接完成' : '.5s easeOutCubic'],
    ].map(([k, v]) => `<li><b>${k}</b>${v}</li>`).join('');
  };
  FK.onReduced(() => setTimeout(render, 0));
  document.addEventListener('fk:beat', (e) => e.detail.count < 3 && render());
  render();
  const rb = $('#reduceToggle');
  rb.addEventListener('click', () => {
    const on = rb.getAttribute('aria-pressed') !== 'true';
    FK.setForceReduce(on);
    rb.setAttribute('aria-pressed', on);
    rb.textContent = on ? '取消模擬' : '模擬「減少動態」';
    toggle.textContent = FK.beat.running ? '停止' : '開始';
  });
})();
