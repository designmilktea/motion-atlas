/* Cue Kit — class 脈搏
 *
 * 原站的常駐動畫不是 @keyframes，而是「定時加一個 class、時間到再拿掉」：
 *   加上 .is-swing → CSS transition 走到 --x/--y/--r 的另一組值
 *   拿掉          → transition 自己走回來
 * 一來一回就是一次搖擺。CSS 只寫兩個狀態，節奏由 JS 決定。
 *
 * 原站每個元素一個 setInterval（全頁數十個），換頁後也不會停。
 * kit 改成每個脈搏一條 GSAP 時間軸，統一登記，可以一次暫停、離開畫面就停、換頁時清掉。
 *
 *   CK.pulse(el, { cls: 'is-swing', on: 1.5, every: 2.6, delay: .2, out: 0 })
 *     on    ：class 留多久（秒）
 *     every ：多久一次
 *     out   ：拿掉後再掛一個 is-swing-out 多久（回程想用不同的曲線時）
 */
(() => {
  const all = new Set();

  CK.pulse = (el, { cls = 'is-swing', on = 1.5, every = 2.6, delay = 0, out = 0, outCls = cls + '-out', scope } = {}) => {
    const add = () => { el.classList.remove(outCls); el.classList.add(cls); };
    const drop = () => { el.classList.remove(cls); if (out) el.classList.add(outCls); };
    const tl = gsap.timeline({ repeat: -1, paused: true, delay })
      .call(add)
      .call(drop, null, on)
      .call(() => out && el.classList.remove(outCls), null, on + out)
      .to({}, { duration: Math.max(0, every - on - out) }, on + out);

    const p = {
      el, tl, visible: true, started: false,
      start() { p.started = true; sync(); return p; },
      stop() { p.started = false; tl.pause(0); el.classList.remove(cls, outCls); },
      kill() { p.stop(); offView(); all.delete(p); },
    };
    const sync = () => (p.started && p.visible && !CK.reduced() ? tl.play() : (tl.pause(), el.classList.remove(cls, outCls)));
    // 看不到就停（原站一直跑）
    const offView = CK.inView(scope || el, (v) => { p.visible = v; sync(); }, { rootMargin: '10% 0px' });
    p.sync = sync;
    all.add(p);
    return p;
  };

  CK.pulse.all = all;
  CK.pulse.killAll = () => [...all].forEach((p) => p.kill());
  CK.onReduced(() => all.forEach((p) => p.sync()));
})();
