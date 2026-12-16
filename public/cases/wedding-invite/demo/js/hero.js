/* =========================================================
   hero.js — 主視覺：一條時間軸、每個元素用「絕對時間」排
   為什麼不用 '<' '+=0.2' 這種相對位置？
   → 22 個元素互相牽動時，相對位置改一個會全部位移；絕對時間可以直接對照時間表（SK.T.hero）。
   ========================================================= */
(() => {
  const SK = window.SK;
  const hero = document.getElementById('hero');
  if (!hero) return;
  const root = document.documentElement;
  const q = (s) => hero.querySelector(s);
  const qa = (s) => [...hero.querySelectorAll(s)];

  /* 格子：每格自己的閃爍節奏，用種子亂數 → 每次載入都一樣（可重現 = 可調整） */
  const grid = q('.hero__grid');
  for (let i = 0; i < 48; i++) {
    const c = document.createElement('i');
    c.style.setProperty('--_dur', `${(0.9 + SK.seeded(i, 3) * 2.4).toFixed(2)}s`);
    c.style.setProperty('--_delay', `${(-SK.seeded(i, 11) * 3).toFixed(2)}s`);
    grid.append(c);
  }
  const chars = SK.splitChars(q('[data-hero-word]'));
  const callChars = SK.splitChars(q('[data-type]'));
  const nav = [...document.querySelectorAll('.chrome__nav a')];
  const theme = document.querySelector('.chrome__theme');

  const A = Object.fromEntries(SK.T.hero.map((r) => [r.k, r]));
  const at = (k) => A[k].at;
  const tw = (k, to) => ({ duration: A[k].dur, ease: A[k].ease, ...(A[k].each ? { stagger: A[k].each } : {}), ...to });

  /* will-change：只在進場期間開，結束 0.2 秒後清掉（一直開著會吃記憶體） */
  const heavy = [...chars, q('.hero__name--l'), q('.hero__name--r'), q('.hero__photo svg'), q('.hero__frame')];
  gsap.set(heavy, { willChange: 'transform, opacity, filter' });

  const tl = gsap.timeline({
    paused: true,
    onComplete: () => gsap.delayedCall(0.2, () => gsap.set(heavy, { clearProps: 'willChange' })),
  });
  tl.fromTo(chars, { yPercent: 120, skewX: 8, filter: 'blur(6px)' }, tw('title', { yPercent: 0, skewX: 0, filter: 'blur(0px)' }), at('title'))
    .fromTo(q('.hero__pill--a'), { scale: 0.8, opacity: 0 }, tw('pillA', { scale: 1, opacity: 1 }), at('pillA'))
    .fromTo(q('.hero__name--l'), { x: -64, opacity: 0, filter: 'blur(5px)' }, tw('names', { x: 0, opacity: 1, filter: 'blur(0px)' }), at('names'))
    .fromTo(q('.hero__name--r'), { x: 64, opacity: 0, filter: 'blur(5px)' }, tw('names', { x: 0, opacity: 1, filter: 'blur(0px)' }), at('names'))
    .fromTo(q('.hero__mid'), { scaleX: 0 }, tw('mid', { scaleX: 1 }), at('mid'))
    .fromTo(qa('.hero__card li'), { opacity: 0, y: 6, filter: 'blur(4px)' }, tw('card', { opacity: 1, y: 0, filter: 'blur(0px)' }), at('card'))
    .fromTo(q('.hero__pill--b'), { scale: 0.8, opacity: 0 }, tw('pillB', { scale: 1, opacity: 1 }), at('pillB'))
    .fromTo(q('.hero__invite'), { clipPath: 'inset(0 100% 0 0)' }, tw('invite', { clipPath: 'inset(0 0% 0 0)' }), at('invite'))
    .fromTo(q('.hero__tail'), { scaleX: 0 }, tw('tail', { scaleX: 1 }), at('tail'))
    .fromTo(qa('.hero__bars i'), { scaleY: 0 }, tw('bars', { scaleY: 1 }), at('bars'))
    // 時間軸不一定要補間：這一格只是「在 1.3 秒加 class」，彈跳交給 CSS transition
    .call(() => q('.hero__stamp').classList.add('is-pop'), null, at('stamp'))
    .fromTo(q('.hero__cue'), { opacity: 0, y: -8 }, tw('cue', { opacity: 1, y: 0 }), at('cue'))
    .fromTo(qa('.hero__grid i'), { opacity: 0 }, tw('grid', { opacity: 1 }), at('grid'))
    .fromTo(q('.hero__frame'), { clipPath: 'inset(100% 0% 0% 0%)' }, tw('frame', { clipPath: 'inset(0% 0% 0% 0%)' }), at('frame'))
    .fromTo(q('.hero__photo svg'), { scale: 1.08, filter: 'blur(12px)' }, tw('photo', { scale: 1, filter: 'blur(0px)' }), at('photo'))
    .fromTo(callChars, { opacity: 0 }, tw('call', { opacity: 1 }), at('call'))
    .fromTo(qa('.hero__decor circle'), { strokeDashoffset: 1 }, tw('decor', { strokeDashoffset: 0 }), at('decor'))
    .fromTo(nav, { letterSpacing: '0.5em', opacity: 0 }, tw('nav', { letterSpacing: '0.08em', opacity: 1 }), at('nav'))
    .fromTo(qa('.hero__mark'), { scaleY: 0 }, tw('rail', { scaleY: 1 }), at('rail'))
    .fromTo(qa('.hero__label'), { clipPath: 'inset(0 0 100% 0)' }, tw('labels', { clipPath: 'inset(0 0 0% 0)' }), at('labels'))
    .fromTo(qa('.hero__star'), { scale: 0, rotate: -90 }, tw('stars', { scale: 1, rotate: 0 }), at('stars'))
    .fromTo(q('.hero__orbit ellipse'), { strokeDashoffset: 1 }, tw('orbit', { strokeDashoffset: 0 }), at('orbit'))
    .fromTo(theme, { opacity: 0 }, tw('theme', { opacity: 1 }), at('theme'))
    // 常駐循環（星星閃、格子閃、軌道星）等進場全部結束才開：不跟進場搶畫面
    .call(() => hero.classList.add('is-loops-live'), null, at('loops'));

  SK.heroTimeline = tl;

  /* 等字型（最多 1.5 秒）：字型沒到就開始，逐字動畫會在換字型時跳一下 */
  const fonts = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 1500))]);

  SK.intro.reveal.then(() => fonts).then(() => {
    SK.heroStarted = true;
    root.classList.remove('is-entering');
    if (SK.reduced()) tl.progress(1);   // 減少動態：直接給結果，不是什麼都不給
    else tl.play(0);
  });
  SK.onReduced((r) => r && tl.progress(1));
})();
