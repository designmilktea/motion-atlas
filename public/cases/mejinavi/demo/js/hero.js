/* Cue Kit — 主視覺：一份三幕的劇本
 *
 *   sky   （1s）    雲一朵朵出來、島浮上來
 *   sea   （+.47s） 船出港、五層浪由後往前湧上來
 *   title （+.8s）  標題逐字彈出 → 數字從四方飛入 → 按鈕、標語、選單 → 動物 → 常駐循環
 *
 * 大部分 cue 只是「在某個時間加一個 class」——長相與時間長度寫在 CSS。
 * JS 只管「什麼時候」，CSS 管「怎麼動」。 */
(() => {
  const { T, cue: { set, home, to, cls, call } } = CK;
  const H = T.hero, P = T.pop, F = T.fly;

  // 四個數字從四個方向飛進來：先停在 phase1，衝過頭到 phase2，再歸零
  const FLY = [
    { p1: { x: 130, y: -20, rotation: 14 },  p2: { x: -10, y: 5, rotation: -5 } },
    { p1: { x: 50, y: -10, rotation: 4 },    p2: { x: -6, y: 3, rotation: -3 } },
    { p1: { x: -50, y: -10, rotation: -4 },  p2: { x: 6, y: 3, rotation: 3 } },
    { p1: { x: -130, y: -20, rotation: -14 }, p2: { x: 10, y: 5, rotation: 5 } },
  ];
  // 常駐時數字的小晃動（每個方向不同）
  const WOBBLE = [
    [{ x: -10, y: 5, rotation: -5 }, { x: 2, y: -1, rotation: 2 }],
    [{ x: -6, y: 3, rotation: -3 },  { x: 1, y: -1, rotation: 1 }],
    [{ x: 6, y: 3, rotation: 3 },    { x: -1, y: -1, rotation: -1 }],
    [{ x: 10, y: 5, rotation: 5 },   { x: -2, y: -1, rotation: -2 }],
  ];

  CK.popLetters = (chars, t = 0) =>
    to(chars, { keyframes: [{ scale: P.scale, duration: P.up, ease: 'power1.inOut' }, { scale: 1, duration: P.settle, ease: 'power1.inOut' }], stagger: P.each }, t);

  CK.flyDigits = (digits, t = 0) =>
    digits.map((d, i) => to(d, {
      keyframes: [
        { ...FLY[i % 4].p2, scale: 1.05, autoAlpha: 1, duration: F.over, ease: 'circ.out' },
        { x: 0, y: 0, rotation: 0, scale: 1, duration: F.settle, ease: 'circ.out' },
      ],
    }, t));
  CK.flyStart = (digits) => digits.map((d, i) => set(d, { ...FLY[i % 4].p1, autoAlpha: 0 }));

  CK.heroScript = (root = document) => {
    const $ = (s) => CK.$$(s, root);
    const chars = CK.split(CK.$('.hero__title', root));
    const digits = $('.hero__num > span');
    const skipHeader = sessionStorage.getItem('ck:back') === '1';

    return {
      init: [
        set(chars, { scale: 0, transformOrigin: '50% 60%' }),
        ...CK.flyStart(digits),
        set($('.hero__shore'), { y: 50, opacity: 0 }),
        set($('.hero__boat'), { y: 10, autoAlpha: 0 }),
        set($('.hero__flag'), { rotation: 8, transformOrigin: '0% 100%' }),
        set(skipHeader ? [] : $('.nav'), { y: -20, opacity: 0 }),
      ],
      main: [
        { label: ['sky', H.sky], cues: [
          cls($('[data-cloud="1"], [data-cloud="7"]'), 'is-on').as('雲 1、7'),
          cls($('[data-cloud="2"], [data-cloud="3"]'), 'is-on', 0.13).as('雲 2、3'),
          cls($('[data-cloud="4"], [data-cloud="5"]'), 'is-on', 0.17).as('雲 4、5'),
          cls($('[data-cloud="6"]'), 'is-on', 0.33).as('雲 6'),
          cls($('.hero__island'), 'is-on', 0.37).as('島', 0.67),
        ] },
        { label: ['sea', 'sky', H.seaGap], cues: [
          home($('.hero__boat'), { duration: 0.33, ease: 'power1.out' }).as('船出港', 0.33),
          to($('.hero__flag'), { rotation: 0, duration: 0.67, ease: 'power1.inOut' }),
          cls($('[data-wave="1"], [data-wave="2"]'), 'is-on', 0.17).as('浪 1、2', 0.67),
          cls($('.hero__props'), 'is-on', 0.17),
          cls($('[data-wave="3"]'), 'is-on', 0.23).as('浪 3', 0.67),
          cls($('[data-wave="4"]'), 'is-on', 0.3).as('浪 4', 0.67),
          home($('.hero__shore'), { duration: 0.33, ease: 'power1.out' }, 0.3).as('沙灘', 0.33),
          cls($('[data-wave="5"]'), 'is-on', 0.37).as('浪 5', 0.67),
        ] },
        { label: ['title', 'sea', H.titleGap], cues: [
          CK.popLetters(chars).as('標題逐字彈出', P.up + P.settle + P.each * (chars.length - 1)),
          ...CK.flyDigits(digits, F.at).map((c, i) => (i ? c : c.as('數字四方飛入', F.over + F.settle))),
          cls($('.hero__pickup'), 'is-on', 1.97).as('精選按鈕', 0.5),
          cls($('.hero__tag'), 'is-on', 2.14).as('標語', 0.5),
          home(skipHeader ? [] : $('.nav'), { duration: 0.47, ease: 'circ.out' }, 2.5).as('選單', 0.47),
          cls($('[data-gull="1"]'), 'is-on', 2.34).as('海鷗 1', 0.8),
          cls($('[data-gull="2"], .hero__whale'), 'is-on', 2.6).as('海鷗 2、鯨魚', 0.8),
          call(() => gsap.set([$('.nav'), $('.hero__shore')].flat(), { clearProps: 'transform,opacity' }), H.loopsAfter),
          call(() => { const l = CK.heroLoops(root); if (!CK.reduced()) l.play(); }, H.loopsAfter).as('常駐循環開始'),
        ] },
      ],
    };
  };

  // 常駐：標題每 2.6s 呼吸一次、數字跟著晃（兩條 repeat:-1 的時間軸）
  let loops;
  CK.heroLoops = (root = document) => {
    loops?.kill();
    const chars = CK.$$('.hero__title .ch', root), digits = CK.$$('.hero__num > span', root);
    loops = gsap.timeline({ paused: true });
    const breathe = gsap.timeline({ repeat: -1, repeatDelay: T.loop.every - 1.07 })
      .to(chars, { keyframes: [{ scale: 1.15, duration: 0.4, ease: 'power1.inOut' }, { scale: 0.97, duration: 0.4, ease: 'power1.inOut' }, { scale: 1, duration: 0.27, ease: 'none' }] });
    const wobble = gsap.timeline({ repeat: -1, repeatDelay: T.loop.every - 1.2 });
    digits.forEach((d, i) => wobble.to(d, { keyframes: [
      { ...WOBBLE[i % 4][0], scale: 1.05, duration: 0.4, ease: 'power1.inOut' },
      { ...WOBBLE[i % 4][1], scale: 0.98, duration: 0.4, ease: 'power1.inOut' },
      { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.4, ease: 'power1.inOut' },
    ] }, 0));
    loops.add(breathe, 0).add(wobble, 0);
    if (CK.reduced()) loops.pause();
    return loops;
  };

  // 開演後 3.6s 才開始的 class 脈搏（浮標、招牌、雲、海鷗）
  CK.heroPulses = (root = document) => {
    const hero = CK.$('.hero', root), P2 = T.pulse, out = [];
    CK.$$('[data-buoy]', root).forEach((el) => out.push(CK.pulse(el, { ...P2.buoy, delay: +(el.dataset.delay || 0), scope: hero })));
    CK.$$('.hero__sign', root).forEach((el) => out.push(CK.pulse(el, { ...P2.sign, scope: hero })));
    CK.$$('[data-cloud]', root).forEach((el) => out.push(CK.pulse(el, { ...P2.cloud, scope: hero })));
    CK.$$('[data-gull], .hero__whale', root).forEach((el) => out.push(CK.pulse(el, { ...P2.gull, scope: hero })));
    return out;
  };

  CK.hero = (root = document) => {
    const tl = CK.script(CK.heroScript(root), { paused: true });
    const pulses = CK.heroPulses(root);
    const startPulses = () => pulses.forEach((p) => p.start());
    tl.call(startPulses, null, T.hero.pulsesAfter);

    // 從內頁回來：不再演一次開場（原站 heroSkip 只跳過選單；kit 整段跳過）
    const back = sessionStorage.getItem('ck:back') === '1';
    sessionStorage.removeItem('ck:back');
    // progress(1, true)：直接跳到結尾、不觸發中間的 call（避免減少動態時還啟動循環）
    const finish = () => { tl.jumpToEnd(); gsap.set(CK.$$('.nav, .hero__shore', root), { clearProps: 'transform,opacity' }); startPulses(); };
    if (back || CK.reduced()) { finish(); if (!CK.reduced()) CK.heroLoops(root).play(); startPulses(); }
    else tl.play();
    CK.onReduced((r) => {
      if (r) { finish(); loops?.pause(); gsap.set(CK.$$('.hero__title .ch, .hero__num > span', root), { x: 0, y: 0, rotation: 0, scale: 1 }); }
      else (loops || CK.heroLoops(root)).play();
    });
    return { tl, pulses };
  };
})();
