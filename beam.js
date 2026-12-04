// Simply supported steel beam: point load P at distance a + UDL w.
// Live reactions, shear force diagram, bending moment diagram and deflection.
(function () {
  const svg = document.getElementById('beam-svg');
  if (!svg) return;
  const NS = 'http://www.w3.org/2000/svg';
  const E = 200e6; // kN/m^2 (200 GPa structural steel)

  // Section properties: strong-axis Ix in mm^4 (CISC Handbook values, rounded)
  const sections = {
    'W250x33': 48.9e6,
    'W310x39': 85.1e6,
    'W410x46': 156e6,
    'W530x66': 351e6
  };

  const $ = id => document.getElementById(id);
  const inL = $('b-L'), inP = $('b-P'), inA = $('b-a'), inW = $('b-w'), inS = $('b-sec');

  const X0 = 70, X1 = 730;                // beam x-extent in svg
  const BEAM_Y = 120, SFD_Y = 345, BMD_Y = 495;
  const SFD_H = 70, BMD_H = 90;

  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };

  // Static layers
  const layer = {};
  ['beam', 'sfd', 'bmd', 'cursor'].forEach(k => (layer[k] = el('g', { class: 'b-' + k }, svg)));

  function solve() {
    const L = +inL.value, P = +inP.value, w = +inW.value;
    const a = Math.min(+inA.value, L);
    const b = L - a;
    const I = sections[inS.value] * 1e-12; // m^4
    const EI = E * I;
    const RA = P * b / L + w * L / 2;
    const RB = P * a / L + w * L / 2;
    const n = 240, pts = [];
    for (let i = 0; i <= n; i++) {
      const x = (L * i) / n;
      const V = RA - w * x - (x > a ? P : 0);
      const M = RA * x - (w * x * x) / 2 - (x > a ? P * (x - a) : 0);
      let y = 0;
      if (P) {
        y += x <= a
          ? (P * b * x * (L * L - b * b - x * x)) / (6 * EI * L)
          : (P * a * (L - x) * (L * L - a * a - (L - x) * (L - x))) / (6 * EI * L);
      }
      y += (w * x * (L * L * L - 2 * L * x * x + x * x * x)) / (24 * EI);
      pts.push({ x, V, M, d: y * 1000 }); // deflection in mm
    }
    return { L, P, w, a, RA, RB, pts };
  }

  const fmt = (v, d = 1) => (Math.abs(v) < 0.05 ? 0 : v).toFixed(d);

  let state;
  function draw() {
    state = solve();
    const { L, P, w, a, RA, RB, pts } = state;
    const sx = x => X0 + (x / L) * (X1 - X0);
    Object.values(layer).forEach(g => (g.innerHTML = ''));

    // ----- Beam, supports, loads -----
    const g = layer.beam;
    const dMax = Math.max(...pts.map(p => p.d), 1e-9);
    const scale = 38 / dMax; // exaggerated deflected shape
    el('path', {
      d: 'M' + pts.map(p => `${sx(p.x).toFixed(1)},${(BEAM_Y + p.d * scale).toFixed(1)}`).join('L'),
      class: 'deflected'
    }, g);
    el('rect', { x: X0, y: BEAM_Y - 7, width: X1 - X0, height: 14, class: 'beam' }, g);
    // pin (left) and roller (right)
    el('path', { d: `M${X0},${BEAM_Y + 7} l-14,24 h28 z`, class: 'support' }, g);
    el('path', { d: `M${X1},${BEAM_Y + 7} l-14,22 h28 z`, class: 'support' }, g);
    el('circle', { cx: X1 - 8, cy: BEAM_Y + 34, r: 4, class: 'support' }, g);
    el('circle', { cx: X1 + 8, cy: BEAM_Y + 34, r: 4, class: 'support' }, g);
    // reactions
    [[X0, RA, 'A'], [X1, RB, 'B']].forEach(([x, R, n]) => {
      el('line', { x1: x, y1: BEAM_Y + 82, x2: x, y2: BEAM_Y + 44, class: 'react', 'marker-end': 'url(#arrow-up)' }, g);
      el('text', { x: n === 'A' ? x - 40 : x + 40, y: BEAM_Y + 100, 'text-anchor': n === 'A' ? 'start' : 'end', class: 'lbl react-t' }, g).textContent = `R${n} = ${fmt(R)} kN`;
    });
    // UDL
    if (w > 0) {
      const top = BEAM_Y - 40;
      el('line', { x1: X0, y1: top, x2: X1, y2: top, class: 'udl' }, g);
      for (let i = 0; i <= 20; i++) {
        const x = X0 + ((X1 - X0) * i) / 20;
        el('line', { x1: x, y1: top, x2: x, y2: BEAM_Y - 10, class: 'udl', 'marker-end': 'url(#arrow-down-s)' }, g);
      }
      el('text', { x: X1, y: top - 8, 'text-anchor': 'end', class: 'lbl udl-t' }, g).textContent = `w = ${w} kN/m`;
    }
    // Point load (draggable)
    if (P > 0) {
      const px = sx(a);
      const pg = el('g', { class: 'pload', tabindex: 0, role: 'slider', 'aria-label': 'Point load position', 'aria-valuenow': a.toFixed(2) }, g);
      el('line', { x1: px, y1: BEAM_Y - 78, x2: px, y2: BEAM_Y - 11, 'marker-end': 'url(#arrow-down)' }, pg);
      el('circle', { cx: px, cy: BEAM_Y - 84, r: 10, class: 'grip' }, pg);
      el('text', { x: px, y: BEAM_Y - 100, 'text-anchor': 'middle', class: 'lbl p-t' }, pg).textContent = `P = ${P} kN`;
      pg.addEventListener('pointerdown', startDrag);
      pg.addEventListener('keydown', e => {
        const step = L / 40;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          inA.value = Math.max(0, Math.min(L, a + (e.key === 'ArrowRight' ? step : -step))).toFixed(2);
          draw();
          svg.querySelector('.pload').focus();
          e.preventDefault();
        }
      });
    }
    // dimension
    const DY = BEAM_Y + 62;
    el('line', { x1: X0 + 20, y1: DY, x2: X1 - 20, y2: DY, class: 'dim' }, g);
    el('text', { x: (X0 + X1) / 2, y: DY + 20, 'text-anchor': 'middle', class: 'lbl dim-t' }, g).textContent = `span L = ${L} m`;

    // ----- Diagrams -----
    const diagram = (layerG, y0, h, key, unit, title, cls) => {
      const maxAbs = Math.max(...pts.map(p => Math.abs(p[key])), 1e-9);
      const sy = v => y0 - (v / maxAbs) * h;
      el('text', { x: X0 - 60, y: y0 - h - 32, class: 'lbl title' }, layerG).textContent = title;
      const path = 'M' + sx(0) + ',' + y0 + 'L' +
        pts.map(p => `${sx(p.x).toFixed(1)},${sy(p[key]).toFixed(1)}`).join('L') + `L${sx(L)},${y0}Z`;
      el('path', { d: path, class: 'area ' + cls }, layerG);
      el('line', { x1: X0, y1: y0, x2: X1, y2: y0, class: 'axis' }, layerG);
      // label extreme values
      const pos = pts.reduce((m, p) => (p[key] > m[key] ? p : m), pts[0]);
      const neg = pts.reduce((m, p) => (p[key] < m[key] ? p : m), pts[0]);
      [pos, neg].forEach(p => {
        if (Math.abs(p[key]) < 0.05) return;
        el('text', {
          x: Math.min(X1 - 4, Math.max(X0 + 4, sx(p.x))), y: sy(p[key]) + (p[key] > 0 ? -6 : 16),
          'text-anchor': 'middle', class: 'lbl val'
        }, layerG).textContent = `${fmt(p[key])} ${unit}`;
      });
    };
    diagram(layer.sfd, SFD_Y, SFD_H, 'V', 'kN', 'Shear Force Diagram (kN)', 'sfd');
    // BMD drawn with sagging moments below the axis (common Canadian/UK convention: plotted on tension side)
    const maxM = Math.max(...pts.map(p => Math.abs(p.M)), 1e-9);
    el('text', { x: X0 - 60, y: BMD_Y - 24, class: 'lbl title' }, layer.bmd).textContent = 'Bending Moment Diagram (kN·m, drawn on tension side)';
    el('path', {
      d: `M${sx(0)},${BMD_Y}L` + pts.map(p => `${sx(p.x).toFixed(1)},${(BMD_Y + (p.M / maxM) * BMD_H * 0.8).toFixed(1)}`).join('L') + `L${sx(L)},${BMD_Y}Z`,
      class: 'area bmd'
    }, layer.bmd);
    el('line', { x1: X0, y1: BMD_Y, x2: X1, y2: BMD_Y, class: 'axis' }, layer.bmd);
    const mPeak = pts.reduce((m, p) => (p.M > m.M ? p : m), pts[0]);
    if (mPeak.M > 0.05) {
      el('text', { x: Math.min(X1 - 30, Math.max(X0 + 30, sx(mPeak.x))), y: BMD_Y + BMD_H * 0.8 + 18, 'text-anchor': 'middle', class: 'lbl val' }, layer.bmd)
        .textContent = `Mmax = ${fmt(mPeak.M)} kN·m`;
    }

    // ----- Results panel -----
    const Vmax = Math.max(...pts.map(p => Math.abs(p.V)));
    const dPeak = pts.reduce((m, p) => (p.d > m.d ? p : m), pts[0]);
    const limit = (L * 1000) / 360;
    $('r-RA').textContent = fmt(RA) + ' kN';
    $('r-RB').textContent = fmt(RB) + ' kN';
    $('r-V').textContent = fmt(Vmax) + ' kN';
    $('r-M').textContent = fmt(mPeak.M) + ' kN·m';
    $('r-d').textContent = fmt(dPeak.d, 2) + ' mm';
    $('r-lim').textContent = fmt(limit, 1) + ' mm';
    const ok = dPeak.d <= limit;
    const chk = $('r-check');
    chk.textContent = ok ? '✓ Passes L/360' : '✗ Exceeds L/360';
    chk.className = 'check ' + (ok ? 'ok' : 'bad');

    $('o-L').textContent = L + ' m';
    $('o-P').textContent = P + ' kN';
    $('o-a').textContent = (+a).toFixed(2) + ' m';
    $('o-w').textContent = w + ' kN/m';
    inA.max = L;
  }

  // Dragging the point load
  function toBeamX(evt) {
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX; pt.y = evt.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    const L = +inL.value;
    const x = ((p.x - X0) / (X1 - X0)) * L;
    return Math.max(0, Math.min(L, Math.round(x * 20) / 20));
  }
  function startDrag(e) {
    e.preventDefault();
    svg.classList.add('dragging');
    const move = ev => { inA.value = toBeamX(ev); draw(); };
    const up = () => {
      svg.classList.remove('dragging');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  // Hover cursor: read V, M, deflection at any x
  const tip = $('beam-tip');
  svg.addEventListener('pointermove', e => {
    if (svg.classList.contains('dragging') || !state) return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    if (p.x < X0 || p.x > X1 || p.y < 160) { layer.cursor.innerHTML = ''; tip.hidden = true; return; }
    const { L, pts } = state;
    const idx = Math.round(((p.x - X0) / (X1 - X0)) * (pts.length - 1));
    const q = pts[idx];
    layer.cursor.innerHTML = '';
    el('line', { x1: p.x, y1: 180, x2: p.x, y2: BMD_Y + BMD_H, class: 'cursor' }, layer.cursor);
    tip.hidden = false;
    tip.innerHTML = `x = ${q.x.toFixed(2)} m<br>V = ${fmt(q.V)} kN<br>M = ${fmt(q.M)} kN·m<br>δ = ${fmt(q.d, 2)} mm`;
    const box = svg.getBoundingClientRect();
    tip.style.left = Math.min(e.clientX - box.left + 14, box.width - 150) + 'px';
    tip.style.top = (e.clientY - box.top + 14) + 'px';
  });
  svg.addEventListener('pointerleave', () => { layer.cursor.innerHTML = ''; tip.hidden = true; });

  [inL, inP, inA, inW, inS].forEach(i => i.addEventListener('input', () => {
    if (i === inL && +inA.value > +inL.value) inA.value = inL.value;
    draw();
  }));
  $('b-reset').addEventListener('click', () => {
    inL.value = 8; inP.value = 80; inA.value = 3; inW.value = 10; inS.value = 'W410x46';
    draw();
  });

  draw();
})();
