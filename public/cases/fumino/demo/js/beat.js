/* Flip Kit — 節拍器
 * 原站：每個會動的裝飾各自建一條 gsap.timeline({repeat:-1})，全頁 20 多條，內容都一樣：
 *   to(el, {rotateZ: t, duration: 0}) → 停 .25s → to(el, {rotateZ: 0, duration: 0}) → 停 .25s
 * Kit：只留一個節拍器，每拍在 <html> 切換 data-beat="0/1"；每個元素的「兩個姿勢」寫在 CSS。
 *   加一個會跳的裝飾 = 加一個 class，不用寫 JS。 */
(() => {
  const { T } = FK;
  const root = document.documentElement;
  let tl = null;
  let count = 0;

  const set = (v) => {
    root.dataset.beat = v;
    count++;
    document.dispatchEvent(new CustomEvent('fk:beat', { detail: { beat: v, count } }));
  };

  const build = () => {
    tl?.kill();
    tl = gsap.timeline({ repeat: -1, paused: true })
      .call(set, [1])
      .to({}, { duration: T.beat.hold })
      .call(set, [0])
      .to({}, { duration: T.beat.hold });
  };

  FK.beat = {
    start() {
      if (FK.reduced()) return FK.beat.stop();
      if (!tl) build();
      tl.play();
      root.classList.add('is-beating');
    },
    stop() {
      tl?.pause();
      root.dataset.beat = '0';           // 停在「原本的姿勢」
      root.classList.remove('is-beating');
    },
    setHold(sec) { T.beat.hold = sec; root.style.setProperty('--beat', sec + 's'); const on = tl && !tl.paused(); build(); if (on) FK.beat.start(); },
    get count() { return count; },
    get running() { return !!tl && !tl.paused(); },
  };

  root.dataset.beat = '0';
  FK.onReduced((r) => (r ? FK.beat.stop() : FK.beat.start()));
})();
