/* =========================================================
   components.js — Alpine stores + x-data 元件
   原則（也是對原站的修正）：
   · 每個元件只管自己的 this.$el，不去 document.querySelectorAll 全頁
   · GSAP / ScrollTrigger / Observer 實例放在 closure，不放進 reactive 資料
   · destroy() 一定清乾淨：換頁時 Alpine 會呼叫它
   ========================================================= */
document.addEventListener('alpine:init', () => {
  const { T, splitChars, inView, session } = FK;
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- stores：全站單例 ---------- */
  Alpine.store('motion', {
    reduced: FK.reduced,
    init() {
      // Lenis ↔ ScrollTrigger 橋接：Lenis 捲動時更新 ST；用 GSAP 的 ticker 驅動 Lenis（只有一個 rAF 迴圈）
      if (this.reduced) return;
      const lenis = new Lenis({ autoRaf: false });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      FK.runtime.lenis = lenis;
    },
  });

  /* ---------- header：切字給 hover 波浪用 ---------- */
  Alpine.data('header', () => ({
    init() { this.$el.querySelectorAll('[data-split]').forEach(splitChars); },
  }));

  /* ---------- reveal：取代原站 fadeinY / zoom / border / workList 四個幾乎一樣的元件 ----------
     放在每頁內容的根節點；底下所有 [data-fx] 進入畫面就加 .is-in */
  Alpine.data('reveal', () => {
    let stops = [];
    return {
      init() {
        const root = this.$el;
        root.querySelectorAll('[data-split]').forEach(splitChars);
        const targets = root.matches('[data-fx]') ? [root] : [...root.querySelectorAll('[data-fx], [data-split~="reveal"][data-auto]')];
        targets.forEach((el) => {
          if (FK.reduced) { el.classList.add('is-in'); return; }
          const threshold = parseFloat(el.dataset.threshold ?? 0.15);
          stops.push(inView(el, () => el.classList.add('is-in'), { threshold }));
        });
      },
      destroy() { stops.forEach((s) => s()); stops = []; },
    };
  });

  /* ---------- theme：區塊進到畫面 65% 時，自己和 header 一起換成 dark ----------
     原站寫了 onEnter / onLeave / onEnterBack / onLeaveBack 四個回呼，onToggle 一個就夠 */
  Alpine.data('theme', () => {
    let st;
    return {
      init() {
        const el = this.$el;
        const on = el.dataset.themeOn || 'dark';
        const set = (active) => {
          const v = active ? on : 'light';
          el.dataset.theme = v;
          document.querySelectorAll('[data-theme-follow]').forEach((f) => (f.dataset.theme = v));
        };
        st = ScrollTrigger.create({ trigger: el, start: 'top 65%', end: 'bottom 40%', onToggle: (self) => set(self.isActive) });
      },
      destroy() {
        st?.kill();
        document.querySelectorAll('[data-theme-follow]').forEach((f) => (f.dataset.theme = 'light'));
      },
    };
  });

  /* ---------- parallax：scrub 視差；gsap.context 讓 destroy 一行清掉所有 tween + trigger ---------- */
  Alpine.data('parallax', () => {
    let ctx;
    return {
      init() {
        if (FK.reduced) return;
        const el = this.$el;
        const amount = (parseFloat(el.dataset.parallax) || -50) * (FK.isMD ? 1 : 1.2);
        ctx = gsap.context(() => {
          gsap.fromTo(el, { y: 0 }, {
            y: amount, ease: 'none',
            scrollTrigger: { trigger: el.closest(el.dataset.trigger || '*') || el, start: 'top bottom', end: 'bottom top', scrub: 1 },
          });
        });
      },
      destroy() { ctx?.revert(); },
    };
  });

  /* ---------- loader：每個分頁階段只播一次（sessionStorage） ---------- */
  Alpine.data('loader', () => {
    let tl, t;
    return {
      init() {
        const el = this.$el;
        const msg = el.querySelector('.loader__msg');
        splitChars(msg);
        FK.intro.reset();
        const seen = session.get('fk-intro');
        session.set('fk-intro', '1');
        if (seen || FK.reduced) {
          el.classList.add('is-hidden');
          t = setTimeout(() => FK.intro.finish(), seen ? T.loader.copyAfter * 1000 : 0);
          return;
        }
        tl = gsap.timeline()
          .call(() => msg.classList.add('is-show'))
          .to(el, {
            duration: T.loader.fade, opacity: 0, filter: 'blur(5px)', ease: 'power4.inOut',
            onStart: () => { el.classList.add('is-loaded'); t = setTimeout(() => FK.intro.finish(), T.loader.copyAfter * 1000); },
            onComplete: () => el.classList.add('is-hidden'),
          }, `+=${T.loader.hold}`);
      },
      destroy() { tl?.kill(); clearTimeout(t); },
    };
  });

  /* ---------- hero：交叉淡化主視覺 ----------
     換張時：裝飾 +45°、直書文案逐字重播（延遲 1.6s）、圖片 2.6s 後才對焦 */
  Alpine.data('hero', () => {
    let timer, copyTimer, io, visible = true, deg = 0, index = 0, paused = false;
    return {
      paused: false,
      init() {
        const el = this.$el;
        const slides = [...el.querySelectorAll('.hero__slide')];
        const navs = [...el.querySelectorAll('[data-go]')];
        const copies = [...el.querySelectorAll('.hero__copy')];
        const orn = el.querySelector('.hero__orn');
        const interval = parseFloat(el.dataset.interval) || 6800;
        copies.forEach((c) => c.querySelectorAll('[data-split]').forEach(splitChars));

        const lines = (c) => c.querySelectorAll('[data-split]');
        const show = (i, first = false) => {
          index = (i + slides.length) % slides.length;
          slides.forEach((s, k) => { s.classList.toggle('is-current', k === index); s.setAttribute('aria-hidden', String(k !== index)); });
          navs.forEach((n, k) => n.classList.toggle('is-current', k === index));
          copies.forEach((c, k) => c.classList.toggle('is-current', k === index));
          if (!first) { deg += 45; orn.style.rotate = `${deg}deg`; }
          clearTimeout(copyTimer);
          copies.forEach((c) => lines(c).forEach((l) => l.classList.remove('is-in')));
          copyTimer = setTimeout(() => lines(copies[index]).forEach((l) => l.classList.add('is-in')), first ? 0 : 1600);
        };
        const tick = () => {
          clearTimeout(timer);
          if (FK.reduced || paused) return;
          timer = setTimeout(() => { if (visible && !document.hidden) show(index + 1); tick(); }, interval);
        };
        this.toggle = () => { paused = !paused; this.paused = paused; tick(); };
        navs.forEach((n, k) => n.addEventListener('click', () => { if (k !== index) show(k); tick(); }));
        io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
        io.observe(el);
        FK.intro.wait().then(() => { show(0, true); tick(); });
      },
      destroy() { clearTimeout(timer); clearTimeout(copyTimer); io?.disconnect(); },
    };
  });

  /* ---------- odometer：期刊輪播，日期橫向、期數直向的「里程表」換字 ---------- */
  Alpine.data('odometer', () => {
    let t1, t2, index = 0, busy = false;
    return {
      init() {
        const el = this.$el;
        const items = [...el.querySelectorAll('.issue')];
        const date = el.querySelector('[data-odo="date"] > span');
        const vol = el.querySelector('[data-odo="vol"] > span');
        const title = el.querySelector('[data-odo="title"] > span');
        const dur = 560;
        const write = () => {
          const d = items[index].dataset;
          date.textContent = d.date; vol.textContent = d.vol; title.textContent = d.title;
        };
        const go = (dir) => {
          if (busy) return;
          busy = true;
          const prev = index;
          index = (index + dir + items.length) % items.length;
          el.classList.add(dir > 0 ? 'is-forward' : 'is-backward');
          items.forEach((it, k) => {
            it.classList.toggle('is-current', k === index);
            it.classList.toggle('is-leaving', k === prev);
          });
          // 原站在 150ms 換字（動畫中點是 280ms，字還在畫面上就換掉了）→ 改在中點換
          t1 = setTimeout(write, FK.reduced ? 0 : dur / 2);
          t2 = setTimeout(() => {
            el.classList.remove('is-forward', 'is-backward');
            items.forEach((it) => it.classList.remove('is-leaving'));
            busy = false;
          }, FK.reduced ? 0 : dur);
        };
        this.next = () => go(1);
        this.prev = () => go(-1);
        items[0].classList.add('is-current');
        write();
      },
      destroy() { clearTimeout(t1); clearTimeout(t2); },
    };
  });

  /* ---------- pageName：換頁後大字逐字出現 → 往上歸位 → 下方內容淡入 ---------- */
  Alpine.data('pageName', () => {
    let tl, t;
    return {
      init() {
        const el = this.$el;
        const chars = splitChars(el.querySelector('.page-name__title'));
        if (FK.reduced) { el.classList.add('is-end'); return; }
        tl = gsap.timeline().to(chars, {
          delay: T.name.delay, opacity: 1, y: 0, ease: 'power4.out', duration: T.name.dur, stagger: T.name.each,
          onComplete: () => { t = setTimeout(() => el.classList.add('is-end'), T.name.hold * 1000); },
        });
      },
      destroy() { tl?.kill(); clearTimeout(t); },
    };
  });
});
