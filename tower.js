// Interactive skyscraper: builds floor by floor, floors grouped by portfolio entry.
(function () {
  const svg = document.getElementById('tower-svg');
  if (!svg) return;
  const NS = 'http://www.w3.org/2000/svg';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const W = 420, GROUND = 640, FH = 34, N = 14;
  const TX = 130, TW = 160; // tower x and width

  // Floor groups (bottom to top)
  const groups = [
    { id: 'g1', from: 0, to: 4, num: '01', title: 'Commercial Construction', sub: '2025 · Childcare Facility Fit-Out · BozzBuilt', href: 'commercial-construction-bozzbuilt.html', done: true, color: '#e8590c' },
    { id: 'g2', from: 5, to: 9, num: '02', title: 'Construction Management', sub: '2026 · Toronto Western Hospital Surgical Tower · EllisDon', href: 'construction-management-ellisdon.html', done: true, color: '#1c7ed6' },
    { id: 'g3', from: 10, to: 13, num: '03–05', title: 'Under Construction', sub: 'More entries coming soon', href: null, done: false, color: '#868e96' }
  ];

  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };

  // Sky + sun/moon + city skyline
  const sky = el('rect', { x: 0, y: 0, width: W, height: GROUND, class: 'sky' }, svg);
  const orb = el('circle', { cx: 350, cy: 80, r: 26, class: 'orb' }, svg);
  const city = el('g', { class: 'city' }, svg);
  [[0, 520, 50], [55, 560, 40], [300, 540, 45], [350, 500, 70], [20, 580, 60], [380, 575, 40]].forEach(([x, y, w]) => {
    el('rect', { x, y, width: w, height: GROUND - y }, city);
  });
  el('rect', { x: 0, y: GROUND, width: W, height: 60, class: 'ground' }, svg);

  // Tower crane (beside the tower)
  const crane = el('g', { class: 'crane' }, svg);
  const mastX = 320, mastTop = 100;
  el('rect', { x: mastX - 6, y: mastTop, width: 12, height: GROUND - mastTop }, crane);
  for (let y = mastTop; y < GROUND; y += 24) {
    el('line', { x1: mastX - 6, y1: y, x2: mastX + 6, y2: y + 24 }, crane);
    el('line', { x1: mastX + 6, y1: y, x2: mastX - 6, y2: y + 24 }, crane);
  }
  const jib = el('g', { class: 'jib' }, crane);
  el('rect', { x: mastX - 200, y: mastTop - 8, width: 260, height: 8 }, jib);
  el('rect', { x: mastX + 30, y: mastTop - 4, width: 26, height: 18, class: 'counterweight' }, jib);
  el('rect', { x: mastX - 10, y: mastTop - 22, width: 20, height: 22, class: 'cab' }, jib);
  const hookLine = el('line', { x1: 210, y1: mastTop, x2: 210, y2: 200, class: 'cable' }, jib);
  const hookLoad = el('rect', { x: 185, y: 200, width: 50, height: 6, class: 'steel' }, jib);

  // Tower floors
  const tower = el('g', { class: 'tower' }, svg);
  const floors = [];
  for (let i = 0; i < N; i++) {
    const g = groups.find(gr => i >= gr.from && i <= gr.to);
    const y = GROUND - (i + 1) * FH;
    const f = el('g', { class: 'floor ' + (g.done ? 'built' : 'formwork'), 'data-group': g.id }, tower);
    el('rect', { x: TX, y, width: TW, height: FH, class: 'slab' }, f);
    if (g.done) {
      for (let c = 0; c < 6; c++) {
        el('rect', { x: TX + 10 + c * 25, y: y + 8, width: 16, height: FH - 14, class: 'win', 'data-lit': Math.random() < 0.55 ? 1 : 0 }, f);
      }
    } else {
      // columns + scaffold for unbuilt floors
      for (let c = 0; c <= 4; c++) el('line', { x1: TX + c * 40, y1: y, x2: TX + c * 40, y2: y + FH, class: 'col' }, f);
      el('line', { x1: TX, y1: y + FH, x2: TX + TW, y2: y, class: 'brace' }, f);
    }
    el('rect', { x: TX - 3, y: y - 2, width: TW + 6, height: 4, class: 'edge' }, f);
    floors.push({ node: f, y, group: g });
  }
  // Group label leaders on the left
  const labels = el('g', { class: 'labels' }, svg);
  groups.forEach(g => {
    const yMid = GROUND - ((g.from + g.to + 1) / 2) * FH;
    const lab = el('g', { class: 'label', 'data-group': g.id }, labels);
    el('line', { x1: TX - 8, y1: yMid, x2: 64, y2: yMid }, lab);
    const t = el('text', { x: 60, y: yMid + 6, 'text-anchor': 'end' }, lab);
    t.textContent = g.num;
    g.yMid = yMid;
  });

  // Invisible hit areas per group (for hover/click/keyboard)
  const hits = el('g', {}, svg);
  groups.forEach(g => {
    const yTop = GROUND - (g.to + 1) * FH;
    const r = el('rect', {
      x: 20, y: yTop, width: TX + TW - 10, height: (g.to - g.from + 1) * FH,
      class: 'hit', tabindex: 0, role: g.href ? 'link' : 'img',
      'aria-label': g.num + ' ' + g.title
    }, hits);
    r.addEventListener('mouseenter', () => select(g));
    r.addEventListener('focus', () => select(g));
    r.addEventListener('click', () => { if (g.href) location.href = g.href; });
    r.addEventListener('keydown', e => { if (e.key === 'Enter' && g.href) location.href = g.href; });
  });

  // Info panel
  const info = document.getElementById('tower-info');
  function select(g) {
    svg.querySelectorAll('[data-group]').forEach(n => n.classList.toggle('active', n.getAttribute('data-group') === g.id));
    info.style.setProperty('--c', g.color);
    info.innerHTML =
      `<div class="ti-num">${g.num}</div><h3>${g.title}</h3><p>${g.sub}</p>` +
      (g.href ? `<a class="btn primary" href="${g.href}">Open entry &rarr;</a>` : `<span class="ti-tag">Under construction</span>`);
  }
  select(groups[1]);

  // Build animation
  let built = 0, building = false;
  function setBuilt(n) {
    built = n;
    floors.forEach((f, i) => f.node.classList.toggle('show', i < n));
    const top = GROUND - n * FH;
    // crane hook follows the top of the build
    const hy = Math.max(mastTop + 10, top - 40);
    hookLine.setAttribute('y2', hy);
    hookLoad.setAttribute('y', hy);
    document.getElementById('tower-count').textContent = n;
  }
  function build() {
    if (building) return;
    building = true;
    if (reduceMotion) { setBuilt(N); building = false; return; }
    setBuilt(0);
    let i = 0;
    const step = () => {
      setBuilt(++i);
      if (i < N) setTimeout(step, 160); else building = false;
    };
    setTimeout(step, 200);
  }
  setBuilt(0);
  const io = new IntersectionObserver(es => {
    if (es.some(e => e.isIntersecting)) { build(); io.disconnect(); }
  }, { threshold: 0.35 });
  io.observe(svg);
  document.getElementById('tower-rebuild').addEventListener('click', build);

  // Wind sway: cantilever-like drift profile, offset grows with (h/H)^2
  const wind = document.getElementById('tower-wind');
  const windOut = document.getElementById('tower-wind-out');
  let t0 = performance.now();
  function frame(now) {
    const w = +wind.value; // 0..100
    const osc = reduceMotion ? 1 : 1 + 0.25 * Math.sin((now - t0) / 380);
    const tip = (w / 100) * 26 * osc; // px at roof (exaggerated)
    floors.forEach((f, i) => {
      const r = (i + 0.5) / N;
      f.node.setAttribute('transform', `translate(${(tip * r * r).toFixed(2)},0)`);
    });
    if (!reduceMotion) jib.setAttribute('transform', `rotate(${(Math.sin((now - t0) / 2600) * 4).toFixed(2)} ${mastX} ${mastTop})`);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  wind.addEventListener('input', () => {
    const v = +wind.value;
    windOut.textContent = v === 0 ? 'Calm' : v < 35 ? 'Breezy' : v < 70 ? 'Strong wind' : 'Storm';
  });

  // Day / night
  const night = document.getElementById('tower-night');
  night.addEventListener('click', () => {
    const on = svg.classList.toggle('night');
    night.setAttribute('aria-pressed', on);
    night.textContent = on ? '☀ Day' : '☾ Night';
  });
})();
