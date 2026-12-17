/* Flip Kit — 首頁接線（每一項都可以單獨拿走） */
(() => {
  const { T } = FK;
  const $ = (s) => document.querySelector(s);

  FK.paint();
  FK.applyRows();
  const loader = FK.loader();
  FK.nav();

  const ready = Promise.all([
    new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }))),
    Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 1500))]),
  ]);

  ready.then(async () => {
    await loader.out();
    // 原站：load 後 .5s 才開始觀察 [data-intersection]
    setTimeout(() => {
      FK.enter();
      // 常駐跳格等主視覺進場完才開始（原站是 load 當下就開始）
      const loops = FK.rowOf(T.hero, 'loops');
      setTimeout(() => FK.beat.start(), (FK.reduced() ? 0 : loops.at) * 1000);
    }, FK.reduced() ? 0 : T.enter.startAfter * 1000);
  });

  const rolls = $('[data-rolls]');
  if (rolls) FK.syncedCarousel(rolls);
  const collage = $('[data-collage]');
  if (collage) FK.collage = FK.shuffle(collage);
  const sticker = $('[data-sticker]');
  if (sticker) FK.toys(sticker, $('[data-toy-area]'), $('[data-cursor]'));

  // 「關掉動態」切換（示範用；系統設定的 reduced motion 一樣會觸發）
  const btn = $('[data-reduce]');
  btn?.addEventListener('click', () => {
    const on = !document.documentElement.classList.contains('force-reduce');
    FK.setForceReduce(on);
    btn.setAttribute('aria-pressed', on);
    btn.textContent = on ? '打開動態' : '關掉動態';
  });
})();
