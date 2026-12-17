/* Cue Kit — 捲動進場（data-anime 登記表）
 *
 * HTML：<h2 data-anime="title">、<li data-anime="fromLeft" data-delay=".1">
 * 一個元素可以掛多個：data-anime="title,tint"。
 * 每個動作都是「一份劇本 + scrollTrigger（once）」；載入時已經捲過頭的元素不演（CK.isPast）。 */
(() => {
  const { T, cue: { set, home, to, cls } } = CK;
  const made = [];

  const MOTIONS = {
    // 標題：逐字彈出，副標晚 .8s 淡入
    title(el) {
      if (CK.isPast(el, T.title.start)) return;
      const chars = CK.split(CK.$('[data-split]', el) || el);
      const subs = CK.$$('[data-sub]', el);
      return CK.script({
        init: [set(chars, { scale: 0, transformOrigin: '50% 60%' }), set(subs, { opacity: 0, y: 8 })],
        main: [{ label: ['in', 0], cues: [
          CK.popLetters(chars),
          home(subs, { duration: T.title.subDur, ease: 'power2.out', stagger: T.title.subEach }, T.title.subAt),
        ] }],
      }, { scrollTrigger: { trigger: el, start: T.title.start, once: true } });
    },
    // 從左下／右下斜斜地甩進來（原站 panelLeftIn / panelRightIn：四個幾乎一樣的 class，kit 合成一個）
    fromLeft: (el) => MOTIONS._side(el, -1),
    fromRight: (el) => MOTIONS._side(el, 1),
    _side(el, dir) {
      if (CK.isPast(el, T.side.start)) return;
      const S = T.side, k = +(el.dataset.far || 1);
      return CK.script({
        init: [set(el, { x: dir * S.x * k, y: S.y, rotation: -dir * S.r })],
        main: [{ cues: [
          home(el, { duration: S.dur, ease: S.ease, clearProps: 'transform' }, +(el.dataset.delay || 0)),
        ] }],
      }, { scrollTrigger: { trigger: el, start: S.start, once: true } });
    },
    // 卡片網格：一列一列進場，每列從不同方向；落定後 .37s 卡片的點亮起
    grid(box) {
      const cards = CK.$$('[data-card]', box);
      const cols = CK.narrow() ? 2 : 4;
      const G = T.grid;
      const offA = [{ x: 30, y: 100 }, { x: -30, y: 100 }, { x: 20, y: 70 }, { x: -20, y: 70 }];
      const offB = [{ x: 20, y: 70 }, { x: -20, y: 70 }, { x: 30, y: 100 }, { x: -30, y: 100 }];
      const tls = [];
      for (let r = 0; r * cols < cards.length; r++) {
        const row = cards.slice(r * cols, r * cols + cols);
        if (CK.isPast(row[0], G.start)) continue;
        const offs = r % 2 ? offB : offA;
        tls.push(CK.script({
          init: row.map((c, i) => set(c, { ...offs[i % 4], autoAlpha: 0 })),
          main: [{ label: ['row', 0], cues: [
            ...row.map((c, i) => home(c, { duration: G.dur, ease: G.ease }, i * G.each)),
            ...row.map((c, i) => cls(c, 'is-lit', i * G.each + G.dot)),
          ] }],
        }, { scrollTrigger: { trigger: row[0], start: `top-=100 ${G.start.split(' ')[1]}`, once: true } }));
      }
      return tls;
    },
    // 進場時文字從亮黃色退成白色
    tint(el) {
      return CK.script({ main: [{ cues: [to(el, { color: '#fffaf0', duration: 0.5, ease: 'circ.out', startAt: { color: '#ffc94a' } })] }] },
        { scrollTrigger: { trigger: el, start: 'top 60%', once: true } });
    },
  };
  CK.motions = MOTIONS;

  CK.enter = (scope = document) => {
    CK.$$('[data-anime]', scope).forEach((el) => {
      el.dataset.anime.split(',').map((s) => s.trim()).forEach((k) => {
        const tl = MOTIONS[k]?.(el);
        if (tl) made.push(...[].concat(tl));
      });
    });
    return made;
  };

  // 減少動態：所有進場直接到結尾
  CK.onReduced((r) => r && made.forEach((tl) => { tl.scrollTrigger?.kill(); tl.jumpToEnd(); }));
})();
