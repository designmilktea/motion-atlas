/* Cue Kit — 小互動：對話框輪流說話、hover 換姿勢、彈性按鈕、頁尾多層視差 */
(() => {
  const { T } = CK;

  // ── 對話框輪流說話 ──────────────────────────────────
  // 每 4 個一組、組內打亂順序；每次每組各挑一個出來說話（淡入、上下晃 6 次、淡出），休息 1s 換下一個。
  CK.chatter = (balloons, scope) => {
    const ORDER = [[1, 3, 0, 2], [3, 0, 2, 1], [0, 2, 1, 3], [2, 1, 3, 0]];
    const groups = [];
    balloons.forEach((b, i) => (groups[Math.floor(i / 4)] ??= []).push(b));
    const cols = groups.map((g, gi) => ORDER[gi % 4].map((k) => g[k]).filter(Boolean));
    const C = T.chatter;
    let n = 0, tl = null, visible = false, stopped = false;
    gsap.set(balloons, { autoAlpha: 0 });

    const round = () => {
      const pick = cols.map((g) => g[n % g.length]).filter(Boolean);
      n = (n + 1) % 4;
      tl = gsap.timeline({ onComplete: () => (visible && !stopped ? round() : (tl = null)) })
        .fromTo(pick, { autoAlpha: 0 }, { autoAlpha: 1, duration: C.fade, ease: 'power1.out', stagger: 0.1 })
        .fromTo(pick, { yPercent: 2.5 }, { yPercent: -2.5, duration: C.bob, ease: 'sine.inOut', repeat: C.bobs, yoyo: true }, 0)
        .to(pick, { autoAlpha: 0, duration: C.fade, ease: 'power1.out' })
        .set(pick, { clearProps: 'transform' })
        .to({}, { duration: C.rest });
    };
    const sync = () => {
      if (CK.reduced()) { tl?.kill(); tl = null; gsap.set(balloons, { autoAlpha: 0 }); gsap.set(cols.map((g) => g[0]), { autoAlpha: 1 }); return; }
      if (visible && !tl && !stopped) round();
    };
    const off = CK.inView(scope, (v) => { visible = v; sync(); });
    const offR = CK.onReduced(sync);
    return { get tl() { return tl; }, stop() { stopped = true; tl?.kill(); tl = null; off(); offR(); } };
  };

  // ── hover 換姿勢：舊的縮小淡出，新的從 .5 衝到 1.1 再落到 1 ──
  CK.swap = (card) => {
    const off = CK.$('[data-pose="off"]', card), on = CK.$('[data-pose="on"]', card);
    if (!off || !on) return;
    gsap.set(on, { autoAlpha: 0, scale: 0.5 });
    let tl;
    const enter = () => {
      tl?.kill();
      tl = gsap.timeline()
        .to(off, { scale: 0.5, autoAlpha: 0, duration: 0.33, ease: 'power2.out' }, 0)
        .fromTo(on, { autoAlpha: 1, scale: 0.5 }, { keyframes: [{ scale: 1.1, duration: 0.33, ease: 'back.out(3)' }, { scale: 1, duration: 0.33, ease: 'power2.out' }] }, 0.02);
      card.classList.add('is-on');
    };
    const leave = () => {
      tl?.kill();
      tl = gsap.timeline()
        .to(on, { autoAlpha: 0, scale: 0.5, duration: 0.33, ease: 'power2.out' }, 0)
        .fromTo(off, { scale: 0.8, autoAlpha: 1 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' }, 0.03);
      card.classList.remove('is-on');
    };
    // 原站：滑鼠進出太快時用 isAnimating / doubleAction 旗標排隊；kit 直接 kill 舊的時間軸重來
    card.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && !CK.reduced() && enter());
    card.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && !CK.reduced() && leave());
    card.addEventListener('focusin', enter);
    card.addEventListener('focusout', leave);
    return { enter, leave };
  };

  // ── 彈性按鈕：圖示放大 1.2，elastic.out(1.1, .3) 1.2s ──
  CK.boing = (btn) => {
    const icon = CK.$('[data-boing-icon]', btn) || btn;
    const go = (s) => !CK.reduced() && gsap.to(icon, { scale: s, duration: T.boing.dur, ease: T.boing.ease, overwrite: true });
    btn.addEventListener('pointerenter', () => go(T.boing.scale));
    btn.addEventListener('pointerleave', () => go(1));
    btn.addEventListener('focus', () => go(T.boing.scale));
    btn.addEventListener('blur', () => go(1));
  };

  // ── 頁尾多層視差：越前面的層一開始壓得越低，跟著捲動 scrub 1.2 浮上來 ──
  CK.depth = (footer) => CK.$$('[data-depth]', footer).map((el) => {
    const y = T.depth[(+el.dataset.depth || 1) - 1] || 0;
    return gsap.fromTo(el, { y }, { y: 0, ease: 'none', scrollTrigger: { trigger: footer, start: 'top bottom', end: 'bottom bottom', scrub: T.scrub } });
  });
})();
