// FIG. 02 of the method page: the ZDD of the maximal stable sets of a small graph, complete or reduced
// by reduced-cost fixing (Lemmas 1 and 2 of arXiv:2606.08356) for a dual vector and a target chosen by the reader.
// Dual values are multiples of 1/4 and all arithmetic is done in quarters, so it is exact.
(() => {
  const fig = document.getElementById('zfig'); if (!fig) return;
  const NS = 'http://www.w3.org/2000/svg';
  const EX = [
    {key: 'paper', label: 'Paper example', n: 6,
     E: [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1], [1, 4]],
     P: {1: [37, 105], 2: [76, 37.5], 3: [154, 37.5], 4: [193, 105], 5: [154, 172.5], 6: [76, 172.5]},
     pi: [4, 0, 0, 4, 0, 0], tau: 2,
     // node positions of Figure 2 of the paper (x in units of the tikz picture), keyed by the family each node encodes
     fixed: {'18,21,36,42': 4.0, '18,36,42': 5.28, '20': 1.45, '36': 6.55, '16,40': 4.0, '16': 1.45, '32': 5.28, one: 3.15, zero: 5.28},
     // bends of the arcs of Figure 2, keyed by the node of the complete ZDD, the arc and its head (0, 1 or n for a node)
     // (tikz 'bend right=t' is a quadratic bend of tan(t)/2, positive to the right of the arc; all other arcs are straight)
     bends: {'20:lo:0': .182, '36:lo:0': -.182, '16:hi:1': .088, '16:lo:0': .134, '18,36,42:lo:0': -.233, '16,40:lo:0': .162},
     about: 'a cycle on six vertices with the chord v<sub>1</sub>v<sub>4</sub>'},
    {key: 'g8', label: 'Eight vertices', n: 8,
     E: [[1, 2], [1, 3], [1, 7], [1, 8], [2, 4], [2, 5], [2, 7], [2, 8], [3, 5], [3, 8], [4, 5], [4, 6], [5, 6], [5, 7], [5, 8], [6, 8]],
     P: Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map(i => [i, [115 + 84 * Math.cos(Math.PI / 2 - 2 * Math.PI * (i - 1) / 8), 108 - 84 * Math.sin(Math.PI / 2 - 2 * Math.PI * (i - 1) / 8)]])),
     pi: [0, 4, 0, 0, 4, 0, 0, 4], tau: 3,
     about: 'a graph with eight vertices and chromatic number 3'},
    {key: 'c5', label: 'Odd cycle C<sub>5</sub>', n: 5,
     E: [[1, 2], [2, 3], [3, 4], [4, 5], [5, 1]],
     P: Object.fromEntries([1, 2, 3, 4, 5].map(i => [i, [115 + 82 * Math.cos(Math.PI / 2 - 2 * Math.PI * (i - 1) / 5), 110 - 82 * Math.sin(Math.PI / 2 - 2 * Math.PI * (i - 1) / 5)]])),
     pi: [2, 2, 2, 2, 2], tau: 2,
     about: 'the cycle on five vertices, whose chromatic number is 3'},
    {key: 'moser', label: 'Moser spindle', n: 7,
     E: [[1, 2], [1, 3], [2, 3], [2, 4], [3, 4], [1, 5], [1, 6], [5, 6], [5, 7], [6, 7], [4, 7]],
     P: {1: [115, 190], 2: [52, 128], 3: [95, 102], 4: [34, 42], 5: [135, 102], 6: [178, 128], 7: [196, 42]},
     pi: [2, 2, 2, 2, 2, 2, 2], tau: 3,
     about: 'the Moser spindle, whose chromatic number is 4'}];
  const st = {ex: 0, mode: 'c', pi: null, tau: 0, hover: null};
  const $ = id => document.getElementById(id);
  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const SUP = {1: '¼', 2: '½', 3: '¾'};
  const fq = q => { // a number of quarters as text: 6 -> "1½", -2 -> "−½"
    const s = q < 0 ? '−' : '', a = Math.abs(q), i = Math.floor(a / 4), r = a % 4;
    return s + (r ? (i ? i : '') + SUP[r] : String(i));
  };
  const vs = v => `v<sub>${v}</sub>`;
  const bits = (m, n) => { const r = []; for (let v = 1; v <= n; v++) if (m >> (v - 1) & 1) r.push(v); return r; };

  // maximal stable sets, as bit masks, largest first and then lexicographic (the order of the paper)
  function mss(g) {
    const adj = Array(g.n + 1).fill(0);
    for (const [a, b] of g.E) { adj[a] |= 1 << (b - 1); adj[b] |= 1 << (a - 1); }
    const out = [];
    for (let m = 1; m < 1 << g.n; m++) {
      let ok = true;
      for (let v = 1; v <= g.n && ok; v++) if (m >> (v - 1) & 1 && adj[v] & m) ok = false;
      for (let v = 1; v <= g.n && ok; v++) if (!(m >> (v - 1) & 1) && !(adj[v] & m)) ok = false;
      if (ok) out.push(m);
    }
    const key = m => bits(m, g.n);
    return out.sort((a, b) => { const A = key(a), B = key(b); if (A.length !== B.length) return B.length - A.length; for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) return A[i] - B[i]; return 0; });
  }

  // reduced ZDD (zero-suppressed, equal nodes merged) of a family of sets; ids 0 and 1 are the terminals
  function zdd(F) {
    const nodes = [null, null], uniq = new Map(), memo = new Map();
    const rec = fam => {
      if (!fam.length) return 0;
      if (fam.length === 1 && fam[0] === 0) return 1;
      const k = fam.slice().sort((a, b) => a - b).join(',');
      if (memo.has(k)) return memo.get(k);
      let all = 0; for (const s of fam) all |= s;
      const b = all & -all, v = Math.log2(b) + 1;
      const hi = rec(fam.filter(s => s & b).map(s => s ^ b)), lo = rec(fam.filter(s => !(s & b)));
      const u = v + ':' + hi + ':' + lo;
      if (!uniq.has(u)) { uniq.set(u, nodes.length); nodes.push({v, hi, lo, key: k}); }
      memo.set(k, uniq.get(u)); return uniq.get(u);
    };
    return {root: rec(F), nodes};
  }

  // layered layout: rows are the vertices, nodes in a row ordered by the barycenter of their parents
  function layout(Z, n, fixed) {
    const W = 420, top = 34, dy = fixed ? 1.6 * 52 : Math.min(83.2, 640 / n), pos = {};
    const rowY = v => top + (v - 1) * dy, yT = rowY(n + 1);
    if (Z.root < 2) return {W, H: yT + 40, pos, rowY, dy};
    if (fixed && Z.nodes.slice(2).every(nd => nd.key in fixed)) {
      const X = t => 40 + t * 52;
      Z.nodes.forEach((nd, u) => { if (u >= 2) pos[u] = [X(fixed[nd.key]), rowY(nd.v)]; });
      pos[1] = [X(fixed.one), yT]; pos[0] = [X(fixed.zero), yT];
      return {W, H: yT + 40, pos, rowY, dy};
    }
    const order = new Map(); let c = 0;
    const dfs = u => { if (u < 2 || order.has(u)) return; order.set(u, c++); dfs(Z.nodes[u].hi); dfs(Z.nodes[u].lo); };
    dfs(Z.root);
    const ids = [...order.keys()], rows = {};
    for (const u of ids) (rows[Z.nodes[u].v] ||= []).push(u);
    const par = {}; for (const u of ids) for (const [w, side] of [[Z.nodes[u].hi, -1], [Z.nodes[u].lo, 1]]) if (w >= 2) (par[w] ||= []).push([u, side]);
    const levels = Object.keys(rows).map(Number).sort((a, b) => a - b);
    for (const v of levels) rows[v].forEach((u, i) => pos[u] = [W / 2 + (i - (rows[v].length - 1) / 2) * 70, rowY(v)]);
    const kids = {}; for (const u of ids) kids[u] = [[Z.nodes[u].hi, -1], [Z.nodes[u].lo, 1]].filter(([w]) => w >= 2);
    const place = r => {
      r.sort((a, b) => pos[a][0] - pos[b][0] || order.get(a) - order.get(b));
      const gap = 112, mean = r.reduce((s, u) => s + pos[u][0], 0) / r.length;
      for (let i = 1; i < r.length; i++) pos[r[i]][0] = Math.max(pos[r[i]][0], pos[r[i - 1]][0] + gap);
      const shift = mean - r.reduce((s, u) => s + pos[u][0], 0) / r.length;
      for (const u of r) pos[u][0] += shift;
      const lo = pos[r[0]][0], hi = pos[r[r.length - 1]][0];
      if (lo < 44) for (const u of r) pos[u][0] += 44 - lo;
      if (hi > W - 44) for (const u of r) pos[u][0] -= hi - (W - 44);
    };
    const setOne = () => { const ones = ids.filter(u => Z.nodes[u].hi === 1); pos[1] = [ones.reduce((s, u) => s + pos[u][0], 0) / ones.length, yT]; };
    const segs = () => { const S = []; for (const u of ids) for (const w of [Z.nodes[u].hi, Z.nodes[u].lo]) if (w >= 1) S.push([u, w]); return S; };
    const cross = () => { // number of pairs of arcs that cross, arcs taken as segments
      const S = segs(), P = k => pos[k]; let c = 0;
      const ccw = (a, b, d) => (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
      for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
        const [a, b] = S[i], [d, e] = S[j]; if (a === d || a === e || b === d || b === e) continue;
        const A = P(a), B = P(b), D = P(d), E = P(e);
        if (ccw(A, B, D) * ccw(A, B, E) < 0 && ccw(D, E, A) * ccw(D, E, B) < 0) c++;
      }
      return c;
    };
    let best = null;
    for (let it = 0; it < 8; it++) {
      if (it % 2 === 0) for (const v of levels) { for (const u of rows[v]) if (par[u]) pos[u][0] = par[u].reduce((s, [p, side]) => s + pos[p][0] + side * 64, 0) / par[u].length; place(rows[v]); }
      else for (const v of levels.slice().reverse()) { for (const u of rows[v]) if (kids[u].length) pos[u][0] = kids[u].reduce((s, [w, side]) => s + pos[w][0] - side * 64, 0) / kids[u].length; place(rows[v]); }
      setOne();
      const c = cross();
      if (!best || c < best.c) best = {c, p: Object.fromEntries(Object.entries(pos).map(([k, v]) => [k, v.slice()]))};
    }
    for (const k in best.p) pos[k] = best.p[k];
    pos[1][0] = Math.max(44, Math.min(W - 148, pos[1][0] - 52)); pos[0] = [pos[1][0] + 104, yT];
    return {W, H: yT + 40, pos, rowY, dy};
  }

  // a quadratic arc from p to q, bent away from the nodes it would otherwise cross
  function arcPath(p, q, others, rEnd, force) {
    const [x1, y1] = p, [x2, y2] = q, L = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / L, ny = (x2 - x1) / L;
    let best = null;
    for (const b of force !== undefined ? [force] : [0, .16, -.16, .3, -.3, .45, -.45]) {
      const cx = (x1 + x2) / 2 + nx * b * L, cy = (y1 + y2) / 2 + ny * b * L;
      let dmin = 1e9;
      for (let t = .12; t <= .88; t += .04) {
        const x = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * cx + t * t * x2, y = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * cy + t * t * y2;
        for (const [ox, oy] of others) dmin = Math.min(dmin, Math.hypot(x - ox, y - oy));
      }
      if (!best || dmin > best.d + 1) best = {d: dmin, cx, cy};
      if (dmin > 24) break;
    }
    const {cx, cy} = best, u1 = Math.hypot(cx - x1, cy - y1) || 1, u2 = Math.hypot(x2 - cx, y2 - cy) || 1;
    const sx = x1 + (cx - x1) / u1 * 15, sy = y1 + (cy - y1) / u1 * 15, ex = x2 - (x2 - cx) / u2 * rEnd, ey = y2 - (y2 - cy) / u2 * rEnd;
    return `M${sx.toFixed(1)},${sy.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
  }

  // positions of the reduced ZDD: each node keeps the place of the node of the complete ZDD that it comes from
  function samePlaces(Z, Zc, P, rowY) {
    const pos = {}, used = new Set(), map = {};
    if (Z.root < 2) return {pos, map};
    pos[1] = P[1].slice(); pos[0] = P[0].slice();
    const down = (c, v) => { while (c >= 2 && Zc.nodes[c].v < v) c = Zc.nodes[c].lo; return c; };
    const stack = [[Z.root, Zc.root]];
    while (stack.length) {
      const [r, c] = stack.pop(); if (r < 2 || pos[r]) continue;
      if (c >= 2 && Zc.nodes[c].v === Z.nodes[r].v && !used.has(c)) { pos[r] = P[c].slice(); used.add(c); map[r] = c; }
      else { // a node with no counterpart of its own: next free place in its row
        const y = rowY(Z.nodes[r].v), row = Object.values(pos).filter(q => Math.abs(q[1] - y) < 1).map(q => q[0]);
        let x = (P[c]?.[0] ?? 210) + 60; while (row.some(q => Math.abs(q - x) < 50)) x += 60;
        pos[r] = [Math.min(x, 396), y];
      }
      const nd = Z.nodes[r], cn = c >= 2 ? Zc.nodes[c] : {hi: 0, lo: 0};
      for (const [w, cw] of [[nd.hi, cn.hi], [nd.lo, cn.lo]]) if (w >= 2) stack.push([w, down(cw, Z.nodes[w].v)]);
    }
    return {pos, map};
  }

  function compute() {
    const g = EX[st.ex], sets = g.sets, sumq = st.pi.reduce((a, b) => a + b, 0);
    const rc = sets.map(m => 4 - bits(m, g.n).reduce((s, v) => s + st.pi[v - 1], 0));
    const rcStar = Math.min(...rc), feas = rcStar >= 0;
    const thr = 4 * st.tau - sumq - (feas ? 0 : (st.tau - 1) * rcStar);
    const keep = rc.map(r => r <= thr);
    return {g, sets, rc, rcStar, feas, thr, keep, sumq};
  }

  function draw() {
    const C = compute(), {g, sets, rc, keep} = C;
    const F = st.mode === 'c' ? sets : sets.filter((_, i) => keep[i]);
    const Zc = zdd(sets), Lay = layout(Zc, g.n, g.fixed), {W, H, rowY} = Lay;
    const Z = st.mode === 'c' ? Zc : zdd(F), SP = st.mode === 'c' ? {pos: Lay.pos, map: null} : samePlaces(Z, Zc, Lay.pos, rowY), pos = SP.pos;
    fig.dataset.z = st.mode;
    // graph
    const G = $('zG'); G.replaceChildren();
    for (const [a, b] of g.E) el('line', {class: 'edge', x1: g.P[a][0], y1: g.P[a][1], x2: g.P[b][0], y2: g.P[b][1]}, G);
    const cx = 115, cy = 105;
    for (let v = 1; v <= g.n; v++) {
      const [x, y] = g.P[v], gv = el('g', {class: 'zg-v', 'data-v': v}, G);
      el('circle', {cx: x, cy: y, r: 15}, gv);
      const t = el('text', {x, y: y + 4.5}, gv); t.innerHTML = `v<tspan class="sub" dy="3">${v}</tspan>`;
      const d = Math.hypot(x - cx, y - cy) || 1, px = x + (x - cx) / d * 27, py = y + (y - cy) / d * 25 + 4;
      const pt = el('text', {class: 'zg-pi', x: px.toFixed(1), y: py.toFixed(1)}, G); pt.textContent = fq(st.pi[v - 1]);
    }
    // dual values and target
    $('zPis').innerHTML = st.pi.map((q, i) => `<span class="z-pi1"><span class="z-pv">π<sub>${i + 1}</sub></span><span class="z-step"><button type="button" data-v="${i}" data-d="-1" aria-label="Decrease π${i + 1}"${q <= 0 ? ' disabled' : ''}>−</button><b>${fq(q)}</b><button type="button" data-v="${i}" data-d="1" aria-label="Increase π${i + 1}"${q >= 4 ? ' disabled' : ''}>+</button></span></span>`).join('');
    $('zT').textContent = st.tau; $('zTm').disabled = st.tau <= 1; $('zTp').disabled = st.tau >= g.n;
    const nk = keep.filter(Boolean).length, nr = sets.length - nk;
    $('zThr').innerHTML = (C.feas
      ? `Σπ = ${fq(C.sumq)}, and π is dual feasible: a set is removed if its reduced cost exceeds τ − Σπ = <b>${fq(C.thr)}</b>.`
      : `π is not dual feasible (minimum reduced cost rc* = ${fq(C.rcStar)}): a set is removed if its reduced cost exceeds τ − Σπ − (τ − 1) rc* = <b>${fq(C.thr)}</b>.`)
      + ` ${nr ? `${nr} of ${sets.length} sets removed.` : 'No set is removed.'}`
      + (nk === 0 ? ` <span class="z-proof">No set survives: no coloring with ${st.tau} color${st.tau > 1 ? 's' : ''} exists, so χ(G) &gt; ${st.tau}.</span>` : '');
    // sets
    $('zSets').innerHTML = sets.map((m, i) => `<li data-i="${i}" class="${keep[i] ? '' : 'gone'}" tabindex="0"><span class="z-sn">S<sub>${i + 1}</sub></span><span class="z-sv">{${bits(m, g.n).map(vs).join(', ')}}</span><span class="z-rc">reduced cost ${fq(rc[i])}${keep[i] ? '' : ' · removed'}</span></li>`).join('');
    $('zSets').classList.toggle('two', sets.length > 10);
    // diagram
    const D = $('zD'); D.replaceChildren(); D.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const defs = el('defs', {}, D), mk = el('marker', {id: 'zar', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse'}, defs);
    el('path', {d: 'M0,1 L10,5 L0,9 z', fill: 'context-stroke'}, mk);
    for (let v = 1; v <= g.n; v++) {
      if (v > 1) el('line', {class: 'z-layer', x1: 30, y1: (rowY(v) - Lay.dy / 2).toFixed(1), x2: W - 10, y2: (rowY(v) - Lay.dy / 2).toFixed(1)}, D);
      el('text', {class: 'z-ll', x: 6, y: rowY(v) + 4}, D).textContent = 'v' + v;
    }
    const ids = Object.keys(pos).map(Number).filter(u => u >= 2), centers = ids.map(u => pos[u]);
    const A = el('g', {}, D);
    // arcs into a terminal end at distinct points of its top side, ordered by the position of their tail
    const land = {};
    if (!g.fixed) for (const t of [0, 1]) {
      const inc = []; for (const u of ids) for (const kind of ['hi', 'lo']) if (Z.nodes[u][kind] === t) inc.push([u, kind]);
      inc.sort((a, b) => pos[a[0]][0] - pos[b[0]][0] || pos[a[0]][1] - pos[b[0]][1]);
      inc.forEach(([u, kind], j) => land[u + kind] = [pos[t][0] + (inc.length > 1 ? (j / (inc.length - 1) - .5) * 20 : 0), pos[t][1]]);
    }
    for (const u of ids) {
      const nd = Z.nodes[u], p = pos[u];
      for (const [w, kind] of [[nd.hi, 'hi'], [nd.lo, 'lo']]) {
        const q = land[u + kind] || pos[w], others = centers.concat([pos[0], pos[1]]).filter(c => c !== p && c !== pos[w]);
        const cu = SP.map ? SP.map[u] : u, bend = cu !== undefined && g.bends ? (g.bends[`${Zc.nodes[cu].key}:${kind}:${w < 2 ? w : 'n'}`] ?? 0) : undefined;
        el('path', {class: `z-arc z-${kind}`, 'data-a': u + kind, d: arcPath(p, q, others, w < 2 ? 14 : 16, bend), 'marker-end': 'url(#zar)'}, A);
      }
    }
    for (const u of ids) {
      const [x, y] = pos[u], gn = el('g', {class: 'z-node', 'data-n': u}, D);
      el('circle', {cx: x, cy: y, r: 15}, gn);
      el('text', {x, y: y + 4.5}, gn).innerHTML = `v<tspan class="sub" dy="3">${Z.nodes[u].v}</tspan>`;
    }
    if (Z.root >= 2) {
      const [x, y] = pos[1], gt = el('g', {class: 'z-term', 'data-t': 1}, D);
      el('rect', {x: x - 13, y: y - 13, width: 26, height: 26, rx: 3}, gt);
      el('text', {x, y: y + 5}, gt).textContent = '1';
      const [x0, y0] = pos[0], g0 = el('g', {class: 'z-term', 'data-t': 0}, D);
      el('rect', {x: x0 - 13, y: y0 - 13, width: 26, height: 26, rx: 3}, g0);
      el('text', {x: x0, y: y0 + 5}, g0).textContent = '0';
    } else {
      const t = el('text', {class: 'z-empty', x: W / 2, y: H / 2}, D); t.textContent = 'Empty diagram: every maximal stable set is removed';
    }
    const nn = ids.length;
    $('zddSize').textContent = `${nn} node${nn === 1 ? '' : 's'} · ${2 * nn} arcs`;
    $('zddCap').innerHTML = st.mode === 'r' && !nk
      ? `The reduced ZDD of ${g.about}, for the target τ = ${st.tau}, is empty: every maximal stable set has a reduced cost larger than the threshold, so no coloring with at most τ colors exists.`
      : st.mode === 'c'
      ? `The complete ZDD of ${g.about}. Each path from the root to the terminal 1 is a maximal stable set: a solid arc includes the vertex of its node and a dashed arc excludes it. Point at a set to see its path, and change π or τ, then switch to the reduced ZDD.`
      : `The reduced ZDD of ${g.about}, for the target τ = ${st.tau}: it encodes only the ${nk} maximal stable set${nk === 1 ? '' : 's'} whose reduced cost does not exceed the threshold, ${nn} node${nn === 1 ? '' : 's'} instead of ${Zc.nodes.length - 2}. A removed set cannot belong to any coloring with at most τ colors.`;
    st.Z = Z; st.C = C; hi(null);
  }

  function hi(i) {
    const {g, sets, keep} = st.C, Z = st.Z;
    const show = i !== null && (st.mode === 'c' || keep[i]);
    const on = new Set(), nodes = new Set();
    if (show) { let u = Z.root; const m = sets[i]; while (u >= 2) { nodes.add(u); const nd = Z.nodes[u], inS = m >> (nd.v - 1) & 1; on.add(u + (inS ? 'hi' : 'lo')); u = inS ? nd.hi : nd.lo; } }
    fig.querySelectorAll('.z-arc').forEach(a => a.classList.toggle('on', on.has(a.dataset.a)));
    fig.querySelectorAll('.z-node').forEach(n => n.classList.toggle('on', nodes.has(+n.dataset.n)));
    fig.querySelectorAll('.z-term[data-t="1"]').forEach(t => t.classList.toggle('on', show));
    fig.querySelectorAll('.zg-v').forEach(n => n.classList.toggle('on', show && !!(sets[i] >> (+n.dataset.v - 1) & 1)));
    fig.querySelectorAll('#zSets li').forEach(li => li.classList.toggle('on', show && +li.dataset.i === i));
  }

  const load = k => { st.ex = k; const g = EX[k]; g.sets ||= mss(g); st.pi = g.pi.slice(); st.tau = g.tau; draw();
    $('zEx').querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', j === k)); };
  $('zEx').innerHTML = EX.map((g, k) => `<button type="button" aria-pressed="${k === 0}">${g.label}</button>`).join('');
  $('zEx').querySelectorAll('button').forEach((b, k) => b.onclick = () => load(k));
  $('zddView').querySelectorAll('button').forEach(b => b.onclick = () => { st.mode = b.dataset.z; $('zddView').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  $('zPis').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const v = +b.dataset.v; st.pi[v] = Math.max(0, Math.min(4, st.pi[v] + +b.dataset.d)); draw(); $('zPis').querySelector(`button[data-v="${v}"][data-d="${b.dataset.d}"]`)?.focus(); });
  $('zTm').onclick = () => { st.tau = Math.max(1, st.tau - 1); draw(); };
  $('zTp').onclick = () => { st.tau = Math.min(EX[st.ex].n, st.tau + 1); draw(); };
  $('zReset').onclick = () => { const g = EX[st.ex]; st.pi = g.pi.slice(); st.tau = g.tau; draw(); };
  const L = $('zSets'), pick = e => { const li = e.target.closest('li'); hi(li ? +li.dataset.i : null); };
  L.addEventListener('pointerover', pick); L.addEventListener('pointerleave', () => hi(null));
  L.addEventListener('focusin', pick); L.addEventListener('focusout', () => hi(null));
  load(0);
})();
