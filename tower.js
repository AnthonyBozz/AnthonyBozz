// Supertall: move the pointer up the tower to light its floors and read the level/elevation.
(function () {
  const svg = document.getElementById('skyline');
  const tower = document.getElementById('supertall');
  if (!svg || !tower) return;
  const H = 520, BODY = 405, TIP = 480, FLOORS = 163, HEIGHT_M = 828;
  const bands = [...tower.querySelectorAll('.bands rect')];
  const scan = tower.querySelector('.scan');
  const readout = tower.querySelector('.readout');
  const r1 = readout.querySelector('.r1'), r2 = readout.querySelector('.r2');
  const hit = tower.querySelector('.hit');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function show(h) {
    h = Math.max(0, Math.min(TIP, h));
    bands.forEach(b => b.classList.toggle('lit', +b.dataset.h <= h));
    const y = H - h;
    scan.setAttribute('y1', y); scan.setAttribute('y2', y);
    readout.setAttribute('transform', `translate(0 ${Math.min(y, H - 40)})`);
    r1.textContent = h > BODY ? 'SPIRE' : 'LEVEL ' + Math.round((h / BODY) * FLOORS);
    r2.textContent = Math.round((h / TIP) * HEIGHT_M) + ' m';
  }
  function heightAt(e) {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    return H - pt.matrixTransform(svg.getScreenCTM().inverse()).y;
  }

  let anim = null;
  function sweep(from, to, ms, done) {
    cancelAnimationFrame(anim);
    if (reduce) { show(to); done && done(); return; }
    const t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      show(from + (to - from) * e);
      if (k < 1) anim = requestAnimationFrame(step); else done && done();
    };
    anim = requestAnimationFrame(step);
  }

  let current = 0;
  const track = e => { cancelAnimationFrame(anim); tower.classList.add('active'); current = heightAt(e); show(current); };
  hit.addEventListener('pointerenter', track);
  hit.addEventListener('pointermove', track);
  hit.addEventListener('pointerdown', track);
  hit.addEventListener('pointerleave', () => {
    sweep(current, 0, 700, () => tower.classList.remove('active'));
  });

  // One intro sweep when the skyline first comes into view
  const io = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return;
    io.disconnect();
    tower.classList.add('active');
    sweep(0, TIP, 1800, () => setTimeout(() => sweep(TIP, 0, 900, () => tower.classList.remove('active')), 700));
  }, { threshold: 0.5 });
  io.observe(svg);
  show(0);
})();
