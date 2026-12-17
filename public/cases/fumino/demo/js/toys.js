/* Flip Kit — 玩具：丟得出去的貼紙、跟著游標的小手、點一下縮掉
 * 原站：Draggable＋Inertia；游標用永不停止的 rAF 每幀寫 transform。
 * Kit：游標只在 pointermove 時更新（gsap.quickSetter），而且只在 footer 裡顯示。 */
(() => {
  const { T } = FK;

  // 桌面：拖曳＋慣性；丟出畫面外就回原位
  FK.throwable = (el) => {
    gsap.registerPlugin(Draggable, InertiaPlugin);
    const [d] = Draggable.create(el, {
      type: 'x,y',
      inertia: true,
      throwResistance: 10000,          // 原站數值：阻力很大，丟不遠
      onPress() { gsap.killTweensOf(this.target); },
      onThrowComplete() {
        const r = this.target.getBoundingClientRect();
        if (r.right < 0 || r.left > innerWidth || r.bottom < 0 || r.top > innerHeight) {
          gsap.to(this.target, { x: 0, y: 0, duration: T.throwBack.dur, ease: T.throwBack.ease });
        }
      },
    });
    return { draggable: d, home: () => gsap.to(el, { x: 0, y: 0, duration: T.throwBack.dur, ease: T.throwBack.ease }), destroy: () => d.kill() };
  };

  // 觸控：點一下縮掉，捲動就彈回來
  FK.tapAway = (el) => {
    let gone = false;
    const hide = (e) => {
      e.preventDefault();
      if (gone) return;
      gone = true;
      gsap.killTweensOf(el);
      gsap.to(el, { scale: 0, opacity: 0, duration: T.tap.dur, ease: T.tap.out });
    };
    const back = () => {
      if (!gone) return;
      gone = false;
      gsap.killTweensOf(el);
      gsap.to(el, { scale: 1, opacity: 1, duration: T.tap.dur, ease: T.tap.in });
    };
    el.addEventListener('click', hide);
    addEventListener('scroll', back, { passive: true });
    return { destroy() { el.removeEventListener('click', hide); removeEventListener('scroll', back); } };
  };

  // 自訂游標：只在 area 裡出現，移動時才寫位置
  FK.cursor = (area, dot) => {
    const sx = gsap.quickSetter(dot, 'x', 'px');
    const sy = gsap.quickSetter(dot, 'y', 'px');
    const move = (e) => {
      const r = area.getBoundingClientRect();
      sx(e.clientX - r.left); sy(e.clientY - r.top);
    };
    const enter = () => area.classList.add('has-cursor');
    const leave = () => area.classList.remove('has-cursor');
    area.addEventListener('pointermove', move);
    area.addEventListener('pointerenter', enter);
    area.addEventListener('pointerleave', leave);
    return { destroy() { area.removeEventListener('pointermove', move); area.removeEventListener('pointerenter', enter); area.removeEventListener('pointerleave', leave); } };
  };

  // 依裝置能力接上對應的玩具；能力改變時換掉（原站改斷點會整頁重新整理）
  FK.toys = (sticker, area, dot) => {
    let cur = [];
    const mount = (fine) => {
      cur.forEach((t) => t.destroy());
      gsap.set(sticker, { clearProps: 'all' });
      cur = fine ? [FK.throwable(sticker), FK.cursor(area, dot)] : [FK.tapAway(sticker)];
      area.classList.toggle('is-fine', fine);
    };
    mount(FK.fine());
    FK.onFine(mount);
  };
})();
