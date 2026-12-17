/* Cue Kit — 動作劇本（cue sheet）
 *
 * 原站的核心：每個元件不直接寫 gsap.to()，而是交出一份「劇本資料」：
 *   init：開演前每個演員站在哪（gsap.set）
 *   main：一幕幕（label）＋每一幕的 cue（什麼時候、誰、做什麼）
 * 再交給同一個建構器變成 GSAP 時間軸。kit 保留這個想法，寫得更短、更好讀。
 *
 *   const { set, home, to, cls, call } = CK.cue;
 *   CK.script({
 *     init: [ set('.cloud', { y: 80, opacity: 0 }) ],
 *     main: [
 *       { label: ['sky', 1],             cues: [ cls('.cloud-1', 'is-on'), cls('.cloud-2', 'is-on', .13) ] },
 *       { label: ['sea', 'sky', .47],    cues: [ home('.wave', { duration: .67 }) ] },
 *     ],
 *   }, { paused: false });
 */
(() => {
  // 「回家」的預設終點：init 把演員擺到別處，main 只要說「回家」（原站 defaultTo）
  const HOME = { x: 0, y: 0, xPercent: 0, yPercent: 0, scale: 1, rotation: 0, opacity: 1, visibility: 'visible' };

  // 時間位置：'sky' 或 'sky+=0.13'
  const at = (label, offset = 0) => (offset ? `${label}+=${offset}` : label);

  // 每個 cue 都可以 .as('名稱')，實驗室的時間軸圖就用這個名稱
  const proto = { as(note, dur) { this.note = note; if (dur != null) this.dur = dur; return this; } };
  const mk = (o) => Object.assign(Object.create(proto), o);
  const cue = {
    set:  (target, props, t = 0) => mk({ type: 'set', target, props, t }),
    to:   (target, props, t = 0) => mk({ type: 'to', target, props, t }),
    home: (target, props = {}, t = 0) => mk({ type: 'to', target, props: { ...HOME, ...props }, t }),
    from: (target, from, props, t = 0) => mk({ type: 'fromTo', target, from, props, t }),
    cls:  (target, name, t = 0) => mk({ type: 'cls', target, name, t }),
    call: (fn, t = 0) => mk({ type: 'call', fn, t }),
  };

  // 空的目標直接略過（原站 $u：選不到元素的 cue 不報錯）
  const empty = (t) => t == null || (Array.isArray(t) && !t.length) || (typeof t === 'string' && !document.querySelector(t));
  const each = (t, fn) => [].concat(typeof t === 'string' ? [...document.querySelectorAll(t)] : t).forEach(fn);

  CK.cue = cue;
  CK.at = at;

  CK.script = ({ init = [], main = [] }, { paused = true, scrollTrigger, defaults, ...opt } = {}) => {
    // 1) 開演前的站位：馬上套用
    init.forEach((c) => {
      if (empty(c.target)) return;
      if (c.type === 'set') gsap.set(c.target, c.props);
      if (c.type === 'cls') each(c.target, (el) => el.classList.add(c.name));
    });

    // 2) 一幕幕排進時間軸
    const tl = gsap.timeline({ paused, defaults, scrollTrigger, ...opt });
    const log = [], classes = [];
    main.forEach(({ label, cues = [] }) => {
      let name = null;
      if (label) {
        // ['sky', 1]：sky 在 1s；['sea', 'sky', .47]：sea 在 sky 之後 .47s
        name = label[0];
        tl.addLabel(name, label.length === 3 ? at(label[1], label[2]) : label[1]);
      }
      cues.forEach((c) => {
        if (c.type !== 'call' && empty(c.target)) return;
        const pos = name ? at(name, c.t) : c.t;
        if (c.type === 'set')    tl.set(c.target, c.props, pos);
        if (c.type === 'to')     tl.to(c.target, c.props, pos);
        if (c.type === 'fromTo') tl.fromTo(c.target, c.from, c.props, pos);
        if (c.type === 'cls')    { tl.call(() => each(c.target, (el) => el.classList.add(c.name)), null, pos); classes.push(c); }
        if (c.type === 'call')   tl.call(c.fn, null, pos);
        if (c.note) log.push({ label: name || '', note: c.note, pos, dur: c.dur ?? c.props?.duration ?? 0, type: c.type });
      });
    });
    // 每個有名字的 cue 實際在幾秒開始（實驗室畫圖用）
    tl.cueLog = log.map((r) => ({ ...r, t: +(r.label ? tl.labels[r.label] + (parseFloat(String(r.pos).split('+=')[1]) || 0) : r.pos).toFixed(2) }));

    // 直接跳到結尾（跳過開場、減少動態）。
    // 坑：加 class 的 cue 是 tl.call()，progress(1, true) 會略過所有 call，class 就永遠不會加上。
    // 所以要自己把每個 class 補上；其他 call（例如啟動循環）照樣略過，由呼叫的人決定要不要做。
    tl.jumpToEnd = () => {
      tl.progress(1, true);
      classes.forEach((c) => each(c.target, (el) => el.classList.add(c.name)));
      return tl;
    };
    return tl;
  };

})();
