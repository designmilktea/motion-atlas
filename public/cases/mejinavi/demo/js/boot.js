/* Cue Kit — 示範頁的啟動順序 */
(() => {
  gsap.registerPlugin(ScrollTrigger);
  const $ = CK.$, $$ = CK.$$;

  CK.paint();
  CK.routes();

  // 從內頁回來：先回到原本的捲動位置（hero 會讀同一個旗標決定跳過開場）
  CK.restoreScroll();

  // 主視覺：三幕劇本
  CK.heroState = CK.hero();

  // 捲動進場（減少動態時不建立，內容直接顯示）
  if (!CK.reduced()) CK.enter();

  // 航線進度條
  CK.trailState = CK.trail({
    bar: $('[data-trail]'),
    region: $('[data-trail-region]'),
    sections: $$('[data-trail-name]'),
    goal: $('[data-trail-goal]'),
  });

  // 小互動
  CK.chatterState = CK.chatter($$('[data-balloon]'), $('#voices'));
  $$('.voice').forEach(CK.swap);
  $$('[data-boing]').forEach(CK.boing);
  CK.depth($('.foot'));

  // 示範用：模擬減少動態
  const btn = $('[data-reduce]');
  btn?.addEventListener('click', () => {
    const on = btn.getAttribute('aria-pressed') !== 'true';
    CK.setForceReduce(on);
    btn.setAttribute('aria-pressed', on);
    btn.textContent = on ? '打開動態' : '關掉動態';
  });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
