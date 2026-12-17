/* Cue Kit — 航線進度條
 *
 * 畫面底部一條航線，每個港口對應一個區塊。小船跟著捲動前進：
 *   - 進度：畫面中線在「上一個區塊中心 → 下一個區塊中心」之間走了幾成，就在兩個港口之間走幾成
 *   - 標籤：換區塊時從左下 5px 淡入（.37s），寫上區塊名稱
 *   - 起伏：每一段的中間最高（三角波），奇數段往上、偶數段往下 → 一路上下擺
 *   - 回頭：往上捲時船掉頭（.is-turning）
 *   - 終點：抵達最後一段時亮起終點旗
 * 原站用 scroll 事件＋rAF 節流；kit 一樣，但位置在 resize / ScrollTrigger refresh 時才重算。 */
(() => {
  const { T } = CK;

  CK.trail = ({ bar, region, sections, goal }) => {
    const track = CK.$('[data-trail-track]', bar);
    const fill = CK.$('[data-trail-fill]', bar);
    const boat = CK.$('[data-trail-boat]', bar);
    const label = CK.$('[data-trail-label]', bar);
    const ports = CK.$$('[data-trail-port]', bar);
    let m = [], width = 0, lastY = scrollY, active = -1, queued = false;

    const measure = () => {
      width = track.offsetWidth;
      m = sections.map((s, i) => {
        const r = s.getBoundingClientRect(), top = r.top + scrollY;
        const p = ports[i] || ports[ports.length - 1];
        return { el: s, top, center: top + r.height / 2, x: p.offsetLeft + p.offsetWidth / 2, name: s.dataset.trailName || '' };
      });
      m.push({ top: goal.getBoundingClientRect().top + scrollY, x: width, name: '' });
      update();
    };

    const setLabel = (i) => {
      if (i === active) return;
      active = i;
      ports.forEach((p, k) => p.classList.toggle('is-active', k === i));
      label.textContent = m[i]?.name || '';
      gsap.fromTo(label, { x: -5, y: 5, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: T.trail.labelIn, ease: 'power1.out' });
    };

    const update = () => {
      queued = false;
      if (!m.length) return;
      const y = scrollY, mid = y + innerHeight / 2, last = m.length - 1;
      let seg = 0, t = 0, x = m[0].x;
      if (mid >= m[last].top) { seg = last - 1; t = 1; x = width; }
      else if (mid > m[0].top) {
        while (seg < last - 1 && mid >= m[seg + 1].center) seg++;
        const a = seg === 0 ? m[0].top : m[seg].center;
        const b = seg + 1 === last ? m[last].top : m[seg + 1].center;
        t = Math.min(Math.max((mid - a) / (b - a || 1), 0), 1);
        x = m[seg].x + t * (m[seg + 1].x - m[seg].x);
      }
      const fx = Math.min(Math.max(x, 0), width) + 'px';
      fill.style.width = fx;
      bar.style.setProperty('--fill-x', fx);
      // 三角波：段落中間最高，兩端為 0；奇偶段方向相反
      const tri = t <= 0 || t >= 1 ? 0 : t <= 0.5 ? t / 0.5 : (1 - t) / 0.5;
      const dir = seg % 2 ? 1 : -1;
      boat.style.setProperty('--bob-y', dir * T.trail.bobY * tri + 'px');
      boat.style.setProperty('--bob-r', dir * T.trail.bobDeg * tri + 'deg');
      bar.classList.toggle('is-turning', y < lastY);
      bar.classList.toggle('is-goal', mid >= m[last].top);
      setLabel(Math.min(seg, sections.length - 1));
      lastY = y;
    };
    const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };

    // 只在中段顯示（主視覺與頁尾時收起來）
    const st = ScrollTrigger.create({
      trigger: region, start: 'top 80%', end: 'bottom bottom',
      onToggle: (self) => bar.classList.toggle('is-on', self.isActive),
      onRefresh: measure,
    });
    addEventListener('scroll', onScroll, { passive: true });
    measure();

    // 原站從來不移除這些監聽器（換頁後越疊越多）；kit 回傳 destroy
    return {
      update, measure,
      destroy() { st.kill(); removeEventListener('scroll', onScroll); },
    };
  };
})();
