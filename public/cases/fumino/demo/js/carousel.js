/* Flip Kit — 三個輪播同步
 * 原站：卡片堆（effect: cards）＋說明（fade）＋縮圖（slide），在各自的 slideChange 裡互相 slideTo。
 * Kit：同一個 sync()，誰動了就帶其他兩個；最後一張時手動關掉「下一張」。 */
(() => {
  FK.syncedCarousel = (root) => {
    const q = (s) => root.querySelector(s);
    const reduced = FK.reduced();
    const speed = reduced ? 0 : 500;

    const meta = new Swiper(q('.rolls__meta'), { effect: 'fade', fadeEffect: { crossFade: true }, allowTouchMove: false, speed });
    const cards = new Swiper(q('.rolls__cards'), { effect: 'cards', grabCursor: true, speed, cardsEffect: { perSlideRotate: 4, perSlideOffset: 9 } });
    // 縮圖一排放得下時，Swiper 的 navigation 會自動把按鈕藏起來（swiper-button-lock），所以按鈕自己接
    const thumbs = new Swiper(q('.rolls__thumbs'), { slidesPerView: 'auto', spaceBetween: 12, speed });
    const prev = q('.rolls__prev'), next = q('.rolls__next');
    prev.addEventListener('click', () => cards.slidePrev());
    next.addEventListener('click', () => cards.slideNext());

    const all = [cards, meta, thumbs];
    const sync = (from) => {
      const i = from.realIndex;
      all.forEach((s) => s !== from && s.activeIndex !== i && s.slideTo(i));
      thumbs.slides.forEach((el, n) => el.classList.toggle('is-current', n === i));
      root.querySelector('.rolls__count').textContent = `${i + 1} / ${meta.slides.length}`;
      prev.disabled = i === 0;                         // 原站：最後一張時手動加 swiper-button-disabled
      next.disabled = i >= meta.slides.length - 1;
    };
    all.forEach((s) => s.on('slideChange', () => sync(s)));
    thumbs.slides.forEach((el, n) => el.addEventListener('click', () => cards.slideTo(n)));
    sync(cards);
    return { cards, meta, thumbs, destroy() { all.forEach((s) => s.destroy()); } };
  };
})();
