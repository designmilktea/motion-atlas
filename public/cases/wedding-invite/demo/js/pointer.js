/* =========================================================
   pointer.js — 游標拖尾（印章序列）+ 點擊星火
   - 只在「有 hover 的裝置」啟用（手機觸控沒有游標，做了也只是浪費）
   - 拖尾不是每次 pointermove 都蓋：每移動 step px 才蓋一個，形狀照固定序列輪流
   - DOM 節點預先建好一池重複使用（不在移動時一直 createElement）
   ========================================================= */
(() => {
  const SK = window.SK;
  const canHover = matchMedia('(any-hover: hover)').matches;

  const SEQ = {
    day: { seq: ['star:22', 'c:8', 'c:5', 'star:14', 'c:10', 'star:10', 'c:7', 'star:16', 'c:5', 'c:8', 'star:11', 'c:7'], step: 22, stepDrag: 10, jitter: 14, tilt: 24 },
    night: { seq: ['c:5', 'c:9', 'c:4', 'star:12', 'c:6', 'c:8', 'c:4', 'star:9', 'c:5', 'c:7', 'c:4', 'c:9'], step: 30, stepDrag: 14, jitter: 12, tilt: 0 },
  };
  const svgFor = (token) => {
    const [kind, size] = token.split(':');
    return { w: Number(size), html: kind === 'star' ? '<svg viewBox="0 0 10 10"><use href="#star4"/></svg>' : '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4.5"/></svg>' };
  };

  SK.trail = (host = document.body, { cycles = 3, area = null } = {}) => {
    if (!canHover) return () => {};
    const layer = document.createElement('div');
    layer.className = 'trail';
    layer.setAttribute('aria-hidden', 'true');
    host.append(layer);
    const pools = {};
    const poolFor = (name) => {
      if (pools[name]) return pools[name];
      const cfg = SEQ[name];
      const nodes = [];
      for (let c = 0; c < cycles; c++) cfg.seq.forEach((tok) => {
        const { w, html } = svgFor(tok);
        const n = document.createElement('span');
        n.className = 'trail__stamp';
        n.style.setProperty('--_w', `${w}px`);
        n.innerHTML = html;
        layer.append(n);
        nodes.push(n);
      });
      return (pools[name] = { cfg, nodes, i: 0 });
    };
    let px = NaN, py = NaN, acc = 0, down = false;
    const stamp = (pool, x, y, dirX, dirY) => {
      const n = pool.nodes[pool.i];
      pool.i = (pool.i + 1) % pool.nodes.length;
      const j = (Math.random() - 0.5) * pool.cfg.jitter;      // 往「移動方向的垂直方向」抖一點
      n.style.setProperty('--_x', `${(x - dirY * j).toFixed(1)}px`);
      n.style.setProperty('--_y', `${(y + dirX * j).toFixed(1)}px`);
      n.style.setProperty('--_r', `${((Math.random() - 0.5) * 2 * pool.cfg.tilt).toFixed(0)}deg`);
      n.classList.remove('is-on'); void n.offsetWidth; n.classList.add('is-on');   // 重新觸發 CSS animation
    };
    const skip = (t) => t.closest?.('input, textarea, select, dialog, [data-no-trail]');
    const onMove = (e) => {
      if (SK.reduced() || e.pointerType === 'touch' || skip(e.target) || (area && !area.contains(e.target))) { px = NaN; return; }
      const pool = poolFor(document.documentElement.dataset.theme === 'night' || SK.sceneDarken > 0.5 ? 'night' : 'day');
      const { clientX: x, clientY: y } = e;
      if (Number.isNaN(px)) { px = x; py = y; return; }
      const dx = x - px, dy = y - py, d = Math.hypot(dx, dy);
      if (!d) return;
      const step = down ? pool.cfg.stepDrag : pool.cfg.step;
      acc += d;
      let made = 0;
      while (acc >= step && made < 8) {                         // 一次移動很遠時最多補 8 個
        acc -= step;
        const k = 1 - acc / d;
        stamp(pool, px + dx * k, py + dy * k, dx / d, dy / d);
        made++;
      }
      px = x; py = y;
    };
    const onDown = () => (down = true), onUp = () => (down = false), onLeave = () => (px = NaN);
    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('pointerdown', onDown);
    addEventListener('pointerup', onUp);
    document.addEventListener('pointerleave', onLeave);
    return () => { removeEventListener('pointermove', onMove); removeEventListener('pointerdown', onDown); removeEventListener('pointerup', onUp); document.removeEventListener('pointerleave', onLeave); layer.remove(); };
  };

  /* 點擊星火：8 顆往外拋、各自轉一點，0.7 秒後整組移除 */
  SK.burst = (x, y, { count = 8, host = document.body } = {}) => {
    if (SK.reduced()) return;
    const b = document.createElement('span');
    b.className = 'burst';
    b.setAttribute('aria-hidden', 'true');
    b.style.setProperty('--_x', `${x}px`);
    b.style.setProperty('--_y', `${y}px`);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const r = 36 + Math.random() * 48;
      const s = document.createElement('i');
      s.style.setProperty('--_tx', `${(Math.cos(a) * r).toFixed(1)}px`);
      s.style.setProperty('--_ty', `${(Math.sin(a) * r).toFixed(1)}px`);
      s.style.setProperty('--_spin', `${Math.round((Math.random() - 0.5) * 240)}deg`);
      s.style.scale = (0.6 + Math.random() * 0.7).toFixed(2);
      s.innerHTML = '<svg viewBox="0 0 10 10"><use href="#star4"/></svg>';
      b.append(s);
    }
    host.append(b);
    setTimeout(() => b.remove(), 760);
  };

  SK.clickBursts = ({ area = null } = {}) => {
    if (!canHover) return () => {};
    const onDown = (e) => {
      if (e.button !== 0 || e.target.closest('input, textarea, select, [data-no-burst]') || (area && !area.contains(e.target))) return;
      SK.burst(e.clientX, e.clientY);
    };
    addEventListener('pointerdown', onDown);
    return () => removeEventListener('pointerdown', onDown);
  };
})();
