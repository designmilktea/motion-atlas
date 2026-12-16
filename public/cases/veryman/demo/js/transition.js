/* =========================================================
   transition.js — 換頁邊框動畫（對應原站 Swup JS plugin 的 out / in）
   out：舊內容模糊上飄 + 四邊 40 格「順時針」點亮 + 角落轉圈
   in ：四條邊同時往畫面外退場
   與 router 無關：任何換頁工具（Swup、Barba、自寫）都能呼叫 FK.transition.out()/in()
   ========================================================= */
(() => {
  const { T } = FK;
  let els = null;
  let spinTween = null;

  /* 邊框 DOM 用 JS 產生——原站在 HTML 裡手寫了 40 個空 div */
  function mount() {
    if (els) return els;
    const root = document.createElement('div');
    root.className = 'frame';
    root.setAttribute('aria-hidden', 'true');
    const edge = (side) => {
      const e = document.createElement('div');
      e.className = `frame__edge frame__edge--${side}`;
      for (let i = 0; i < T.seg.count; i++) e.append(document.createElement('i'));
      root.append(e);
      return e;
    };
    const top = edge('top'), right = edge('right'), bottom = edge('bottom'), left = edge('left');
    root.insertAdjacentHTML('beforeend',
      '<svg class="frame__spin" viewBox="0 0 40 40"><use href="#orn"/></svg>');
    document.body.append(root);
    els = { root, top, right, bottom, left, spin: root.querySelector('.frame__spin') };
    return els;
  }

  const segs = (edge) => [...edge.children];

  function out(content) {
    const f = mount();
    const s = { duration: T.seg.dur, ease: 'power2.out' };
    gsap.set([f.top, f.bottom], { yPercent: 0 });
    gsap.set([f.left, f.right], { xPercent: 0 });
    document.documentElement.classList.add('is-changing');

    return gsap.timeline()
      .to(content, {
        opacity: 0, y: -16, filter: 'blur(4px)', duration: T.out.content, ease: 'power1.out',
        onStart: () => f.root.classList.add('is-change'),
      })
      .to(f.spin, {
        opacity: 1, duration: T.out.spinIn,
        onStart: () => { spinTween = gsap.fromTo(f.spin, { rotation: 0 }, { rotation: 360, duration: 2, repeat: -1, ease: 'none' }); },
      }, '<')
      // 順時針：上(左→右) 右(上→下) 下(右→左) 左(下→上)
      .fromTo(segs(f.top),    { opacity: 0, y: -8 }, { ...s, opacity: 1, y: 0, stagger: { each: T.seg.each } }, '<')
      .fromTo(segs(f.right),  { opacity: 0, x: 8 },  { ...s, opacity: 1, x: 0, stagger: { each: T.seg.each } }, '<')
      .fromTo(segs(f.bottom), { opacity: 0, y: 8 },  { ...s, opacity: 1, y: 0, stagger: { each: T.seg.each, from: 'end' } }, '<')
      .fromTo(segs(f.left),   { opacity: 0, x: -8 }, { ...s, opacity: 1, x: 0, stagger: { each: T.seg.each, from: 'end' } }, '<');
  }

  function enter({ scroll = true } = {}) {
    const f = mount();
    const e = { duration: T.in.edges, ease: 'power3.inOut' };
    return gsap.timeline({ delay: T.in.delay })
      .to(f.spin, {
        opacity: 0, duration: T.in.spinOut, ease: 'power2.out',
        // Lenis 在換頁期間是 stop() 狀態，scrollTo 不加 force 會被忽略（原站是靠 Swup 內建的「換頁捲回頂端」才沒出事）
        onStart: () => { if (!scroll) return; FK.runtime.lenis ? FK.runtime.lenis.scrollTo(0, { immediate: true, force: true }) : scrollTo(0, 0); },
        onComplete: () => { spinTween?.kill(); spinTween = null; },
      })
      .to(f.top,    { ...e, yPercent: -100 }, '<')
      .to(f.right,  { ...e, xPercent: 100 }, '<')
      .to(f.bottom, { ...e, yPercent: 100 }, '<')
      .to(f.left,   { ...e, xPercent: -100, onComplete: () => {
        f.root.classList.remove('is-change');
        document.documentElement.classList.remove('is-changing');
      } }, '<');
  }

  /* 不換頁、只播一次（lab 頁的「播放轉場」按鈕） */
  async function preview(content) {
    await out(content);
    await new Promise((r) => setTimeout(r, 250));
    gsap.set(content, { clearProps: 'opacity,transform,filter' });
    await enter({ scroll: false });
  }

  FK.transition = { mount, out, in: enter, preview };
})();
