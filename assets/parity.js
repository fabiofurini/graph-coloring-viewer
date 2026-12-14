// Figure of parity.html: the parity clique bound on small graphs. The user chooses a family of
// k-cliques; the page computes d_v, the odd vertices, the type of certificate (Table EC of the paper),
// the dual solution pi, and checks that pi is dual feasible on every maximal stable set. The button
// "Find a certificate" runs a Gaussian elimination over GF(2) on the equations of the k-cliques.
(() => {
  'use strict';

  // ---------- core (no DOM; also run by the checks outside the site) ----------
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const frac = (p, q) => { const g = gcd(p, q) || 1; return [p / g, q / g]; };
  const fstr = (p, q) => { const [a, b] = frac(p, q); return b === 1 ? String(a) : `${a}/${b}`; };
  const adjacency = G => { const A = Array.from({length: G.n}, () => new Set()); for (const [a, b] of G.E) { A[a].add(b); A[b].add(a); } return A; };

  function kCliques(G, k) { // all cliques with k vertices, in lexicographic order
    const A = adjacency(G), out = [];
    const rec = (c, cand) => {
      if (c.length === k) { out.push(c.slice()); return; }
      for (const v of cand) rec(c.concat([v]), cand.filter(w => w > v && A[v].has(w)));
    };
    rec([], Array.from({length: G.n}, (_, v) => v));
    return out;
  }
  function omega(G) { let k = 1; while (kCliques(G, k + 1).length) k++; return k; }

  function maximalStableSets(G) { // brute force, small graphs only
    const A = adjacency(G), out = [];
    for (let mask = 1; mask < 1 << G.n; mask++) {
      const S = []; for (let v = 0; v < G.n; v++) if (mask >> v & 1) S.push(v);
      if (S.some(v => S.some(w => A[v].has(w)))) continue;
      let maximal = true;
      for (let v = 0; v < G.n && maximal; v++) if (!(mask >> v & 1) && ![...A[v]].some(w => mask >> w & 1)) maximal = false;
      if (maximal) out.push(S);
    }
    return out;
  }

  // Classification of a family of distinct k-cliques, as in the table of types of the paper.
  // pi is returned as integer numerators over a common denominator.
  function classify(G, k, fam) {
    const A = adjacency(G), m = fam.length, d = new Array(G.n).fill(0);
    for (const Q of fam) for (const v of Q) d[v]++;
    const O = []; for (let v = 0; v < G.n; v++) if (d[v] % 2) O.push(v);
    const res = {m, d, O, type: null, num: null, den: null};
    if (m % 2 === 0 && O.length === 2 && A[O[0]].has(O[1])) {
      res.type = 'b'; res.den = m; res.num = d.map((x, v) => x + (O.includes(v) ? 1 : 0));
    } else if (m % 2 === 1 && O.length < k && O.length <= 2) {
      res.type = ['a', 'c', 'd'][O.length]; res.den = m - 1; res.num = d.map((x, v) => x - (O.includes(v) ? 1 : 0));
    }
    if (res.type) res.sum = res.num.reduce((s, x) => s + x, 0);
    return res;
  }

  // Dual feasibility: every maximal stable set has weight at most 1, i.e. sum of numerators <= den.
  function dualCheck(G, num, den, sets = maximalStableSets(G)) {
    let best = 0;
    for (const S of sets) best = Math.max(best, S.reduce((s, v) => s + num[v], 0));
    return {ok: best <= den, best, count: sets.length};
  }

  // Gaussian elimination over GF(2): column 0 is the right-hand side, column v + 1 is vertex v.
  // The cliques are added in the given order; each row keeps the set of cliques whose sum it is.
  // Returns the first certificate found, in the order of the paper: an inconsistent system during
  // the elimination; then, from the normal forms of the vertices taken in order, x_v = 1 or
  // x_u + x_v = 0 on an edge with u before v; finally x_u + x_w = 1.
  function eliminate(G, k, cliques) {
    const A = adjacency(G), rows = [], combs = [], pivotRow = new Map();
    const bit = i => 1n << BigInt(i);
    const top = x => x.toString(2).length - 1;
    for (let i = 0; i < cliques.length; i++) {
      let r = 1n, c = bit(i);
      for (const v of cliques[i]) r |= bit(v + 1);
      for (const [p, j] of pivotRow) if (r & bit(p)) { r ^= rows[j]; c ^= combs[j]; }
      if (r === 0n) continue;
      const p = top(r);
      for (let j = 0; j < rows.length; j++) if (rows[j] & bit(p)) { rows[j] ^= r; combs[j] ^= c; }
      rows.push(r); combs.push(c); pivotRow.set(p, rows.length - 1);
      if (p === 0) return {type: 'a', comb: c};
    }
    const nf = [], cb = [];
    for (let v = 0; v < G.n; v++) {
      const j = pivotRow.get(v + 1);
      nf.push(j === undefined ? bit(v + 1) : rows[j] ^ bit(v + 1)); cb.push(j === undefined ? 0n : combs[j]);
    }
    for (let v = 0; v < G.n; v++) {
      if (nf[v] === 1n) return {type: 'c', comb: cb[v], u: v};
      for (let u = 0; u < v; u++) if (A[u].has(v) && nf[u] === nf[v]) return {type: 'b', comb: cb[u] ^ cb[v], u, w: v};
    }
    if (k >= 3) for (let v = 0; v < G.n; v++) for (let u = 0; u < v; u++) if ((nf[u] ^ nf[v]) === 1n) return {type: 'd', comb: cb[u] ^ cb[v], u, w: v};
    return null;
  }
  const combToIdx = (comb, n) => { const out = []; for (let i = 0; i < n; i++) if (comb >> BigInt(i) & 1n) out.push(i); return out; };

  const core = {kCliques, omega, maximalStableSets, classify, dualCheck, eliminate, combToIdx, fstr};
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
  if (typeof document === 'undefined') return;

  // ---------- the figure ----------
  const NS = 'http://www.w3.org/2000/svg';
  const PAL = ['#416b91', '#c08a2e', '#3a6651', '#8e5a9e', '#5f8f8a', '#b0603a', '#6b6f9e', '#7f8f3a'];
  const RED = '#992d43';
  const $ = id => document.getElementById(id);
  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const a in attrs) e.setAttribute(a, attrs[a]); if (parent) parent.appendChild(e); return e; };
  const fig = $('pcFig'); if (!fig) return;
  const ring = (n, R, rot = 0) => Array.from({length: n}, (_, i) => [R * Math.cos(-Math.PI / 2 + rot + 2 * Math.PI * i / n), R * Math.sin(-Math.PI / 2 + rot + 2 * Math.PI * i / n)]);
  const cyc = n => Array.from({length: n}, (_, i) => [i, (i + 1) % n]);
  // Moser spindle, drawn without crossings: two rhombi of two triangles each, {v1, v2, v3, v4} on the left and
  // {v1, v5, v6, v7} on the right, share the bottom vertex v1; their top vertices v4 and v7 are adjacent
  const moser = {n: 7, E: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [0, 4], [0, 5], [4, 5], [4, 6], [5, 6], [3, 6]],
    P: [[0, 175], [-45, 25], [-195, 85], [-150, -115], [45, 25], [195, 85], [150, -115]],
    L: {1: [0, -1], 4: [0, -1]}}; // d_v of v2 and v5 above them, where there is no edge
  const coC7 = (() => { const E = []; for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) { const s = Math.min(b - a, 7 - b + a); if (s > 1) E.push([a, b]); } return {n: 7, E, P: ring(7, 165)}; })();
  // chif: fractional chromatic number, computed outside the page by linear programming
  const EXS = [
    {label: 'Moser spindle', G: moser, chi: 4, chif: '7/2', start: 'all', about: 'the Moser spindle: two rhombi, each made of two triangles, share the vertex v<sub>1</sub>, and their top vertices v<sub>4</sub> and v<sub>7</sub> are adjacent'},
    {label: 'Wheel W<sub>5</sub>', G: {n: 6, E: cyc(5).concat([0, 1, 2, 3, 4].map(i => [i, 5])), P: ring(5, 165).concat([[0, 0]])}, chi: 4, chif: '7/2', start: [0, 2, 3, 4], about: 'the wheel W<sub>5</sub>: a 5-cycle and a hub v<sub>6</sub> adjacent to all its vertices'},
    {label: 'Complement of C<sub>7</sub>', G: coC7, chi: 4, chif: '7/2', start: [], about: 'the complement of the 7-cycle: v<sub>i</sub> and v<sub>j</sub> are adjacent unless they are consecutive around the circle'},
    {label: 'C<sub>5</sub>', G: {n: 5, E: cyc(5), P: ring(5, 165)}, chi: 3, chif: '5/2', start: [0, 2, 3, 4], about: 'the 5-cycle, where the k-cliques are the edges (k = 2)'}];
  for (const ex of EXS) { ex.k = omega(ex.G); ex.Q = kCliques(ex.G, ex.k); ex.sets = maximalStableSets(ex.G); }
  const st = {ex: 0, sel: null};
  const vs = v => `v<sub>${v + 1}</sub>`;
  const setStr = Q => '{' + Q.map(v => v + 1).join(', ') + '}';
  const segButtons = (box, items, cur, onPick) => {
    box.innerHTML = '';
    items.forEach((it, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.innerHTML = it.label; b.setAttribute('aria-pressed', String(i === cur));
      b.addEventListener('click', () => { [...box.children].forEach((c, j) => c.setAttribute('aria-pressed', String(j === i))); onPick(i); });
      box.appendChild(b);
    });
  };
  const pick = i => { st.ex = i; const ex = EXS[i]; st.sel = new Set(ex.start === 'all' ? ex.Q.map((_, j) => j) : ex.start); st.found = null; draw(); };
  segButtons($('pcEx'), EXS, 0, pick);
  $('pcFind').addEventListener('click', () => { const ex = EXS[st.ex], r = eliminate(ex.G, ex.k, ex.Q); st.sel = new Set(r ? combToIdx(r.comb, ex.Q.length) : []); st.found = r ? 'yes' : 'no'; draw(); });
  $('pcAll').addEventListener('click', () => { st.sel = new Set(EXS[st.ex].Q.map((_, j) => j)); st.found = null; draw(); });
  $('pcNone').addEventListener('click', () => { st.sel = new Set(); st.found = null; draw(); });
  const svg = $('pcSvg');

  function draw() {
    const ex = EXS[st.ex], G = ex.G, k = ex.k, P = G.P;
    const fam = [...st.sel].sort((a, b) => a - b).map(j => ex.Q[j]);
    const C = classify(G, k, fam);
    // drawing
    svg.innerHTML = '';
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]), pad = 46;
    const minX = Math.min(...xs) - pad, minY = Math.min(...ys) - pad;
    svg.setAttribute('viewBox', `${minX} ${minY} ${Math.max(...xs) - minX + pad} ${Math.max(...ys) - minY + pad}`);
    const cx = xs.reduce((s, x) => s + x, 0) / G.n, cy = ys.reduce((s, y) => s + y, 0) / G.n;
    const gq = el('g', {}, svg);
    [...st.sel].sort((a, b) => a - b).forEach(j => {
      const Q = ex.Q[j], col = PAL[j % PAL.length];
      if (k === 2) el('line', {x1: P[Q[0]][0], y1: P[Q[0]][1], x2: P[Q[1]][0], y2: P[Q[1]][1], stroke: col, 'stroke-width': 9, 'stroke-linecap': 'round', opacity: 0.45}, gq);
      else {
        // shrink each triangle towards its centroid, so that triangles sharing an edge stay distinguishable
        const mx = Q.reduce((s, v) => s + P[v][0], 0) / k, my = Q.reduce((s, v) => s + P[v][1], 0) / k;
        const pts = Q.map(v => [mx + 0.86 * (P[v][0] - mx), my + 0.86 * (P[v][1] - my)].map(z => z.toFixed(1)).join(',')).join(' ');
        el('polygon', {points: pts, fill: col, 'fill-opacity': 0.2, stroke: col, 'stroke-width': 1.6, 'stroke-linejoin': 'round'}, gq);
      }
    });
    const ge = el('g', {}, svg);
    for (const [a, b] of G.E) el('line', {x1: P[a][0], y1: P[a][1], x2: P[b][0], y2: P[b][1], class: 'pc-e'}, ge);
    if (C.type === 'b') el('line', {x1: P[C.O[0]][0], y1: P[C.O[0]][1], x2: P[C.O[1]][0], y2: P[C.O[1]][1], class: 'pc-uw'}, ge);
    const gv = el('g', {}, svg);
    for (let v = 0; v < G.n; v++) {
      const [x, y] = P[v], odd = C.d[v] % 2 === 1, g = el('g', {class: 'pc-v' + (odd ? ' odd' : '')}, gv);
      el('circle', {cx: x, cy: y, r: 15}, g);
      el('text', {x, y: y + 4.5}, g).textContent = String(v + 1);
      let dx = x - cx, dy = y - cy; const L = Math.hypot(dx, dy);
      if (L < 1) { dx = 0.75; dy = 0.66; } else { dx /= L; dy /= L; } // d_v outside the drawing; the hub of the wheel: lower right
      if (G.L && G.L[v]) [dx, dy] = G.L[v];
      const t = el('text', {x: x + dx * 30, y: y + dy * 30 + 4, class: 'pc-d' + (odd ? ' odd' : '')}, gv); t.textContent = 'd=' + C.d[v];
      el('title', {}, g).textContent = `v${v + 1}: d = ${C.d[v]}` + (odd ? ' (odd)' : ' (even)');
    }
    // chips: the k-cliques
    const box = $('pcQ'); box.innerHTML = '';
    ex.Q.forEach((Q, j) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pc-chip';
      b.setAttribute('aria-pressed', String(st.sel.has(j)));
      b.innerHTML = `<span class="gm-dot" style="background:${st.sel.has(j) ? PAL[j % PAL.length] : '#d7d5ca'}"></span>${setStr(Q)}`;
      b.addEventListener('click', () => { st.sel.has(j) ? st.sel.delete(j) : st.sel.add(j); st.found = null; draw(); });
      box.appendChild(b);
    });
    // panel
    const name = k === 2 ? 'edges' : k === 3 ? 'triangles' : k + '-cliques';
    $('pcSize').textContent = `${G.n} vertices · ${G.E.length} edges · clique number ${k} · chromatic number ${ex.chi}`;
    $('pcQh').innerHTML = `The ${ex.Q.length} ${name} (k = ${k}): choose the family`;
    const oddList = C.O.length ? C.O.map(vs).join(', ') : 'none';
    let html = `<p>m = <b>${C.m}</b> ${C.m % 2 ? '(odd)' : '(even)'} · vertices with d<sub>v</sub> odd: <b>${oddList}</b></p>`;
    if (st.found === 'no') html += `<p class="gm-warn">The elimination finds no certificate: the bound stays at ${k}.</p>`;
    else if (st.found === 'yes') html += `<p>The elimination over GF(2) selected the highlighted ${name}: the sum of their equations gives the certificate.</p>`;
    let bound = k;
    if (!C.m) html += `<p>Choose ${name} in the list, or press <b>Find a certificate</b>.</p>`;
    else if (C.type) {
      bound = k + 1;
      const [u, w] = C.O;
      if (C.type === 'b') html += `<p><b>Edge certificate</b> (type (b)): m is even and the only odd vertices are the ends of the edge ${vs(u)}${vs(w)}. In a coloring with ${k} colors, the class of ${vs(u)} does not contain ${vs(w)}, so it contains one vertex of O, an odd number, while m is even: no coloring with ${k} colors exists.</p>`;
      else if (C.type === 'a') html += `<p><b>Type (a)</b>: m is odd and no vertex has d<sub>v</sub> odd. Every color class of a coloring with ${k} colors would contain an odd number of vertices of O, which is empty: no coloring with ${k} colors exists.</p>`;
      else if (C.type === 'c') html += `<p><b>Type (c)</b>: m is odd and ${vs(u)} is the only odd vertex. Every color class of a coloring with ${k} colors would contain ${vs(u)}, which has only one color: no coloring with ${k} colors exists.</p>`;
      else html += `<p><b>Type (d)</b>: m is odd and ${vs(u)}, ${vs(w)} are the only odd vertices. Every color class of a coloring with ${k} colors would contain exactly one of them, so the two vertices would carry all the ${k} colors: no coloring with ${k} colors exists.</p>`;
      const formula = {a: 'd / (m − 1)', b: `(d + e<sub>${u + 1}</sub> + e<sub>${w + 1}</sub>) / m`, c: `(d − e<sub>${u + 1}</sub>) / (m − 1)`, d: `(d − e<sub>${u + 1}</sub> − e<sub>${w + 1}</sub>) / (m − 1)`}[C.type];
      html += `<p>Dual solution π = ${formula}:</p><div class="gm-tw"><table class="gm-t pc-pi"><thead><tr><th>v</th>` + C.d.map((_, v) => `<th>${v + 1}</th>`).join('') + '</tr></thead><tbody>';
      html += '<tr><td>d<sub>v</sub></td>' + C.d.map(x => `<td>${x}</td>`).join('') + '</tr>';
      html += '<tr><td>π<sub>v</sub></td>' + C.num.map(x => `<td>${fstr(x, C.den)}</td>`).join('') + '</tr></tbody></table></div>';
      const chk = dualCheck(G, C.num, C.den, ex.sets);
      html += `<p>Checked in the page: each of the ${chk.count} maximal stable sets of the graph has π-weight at most 1 (largest: ${fstr(chk.best, C.den)}), so π is dual feasible, and χ<sub>f</sub> ≥ Σπ = <b>${fstr(C.sum, C.den)}</b>` + (fstr(C.sum, C.den) === ex.chif ? `, the fractional chromatic number of this graph` : ` (here χ<sub>f</sub> = ${ex.chif})`) + `.</p>`;
      if (!chk.ok) html += '<p class="gm-warn">π is not dual feasible.</p>';
    } else {
      let why;
      if (C.m % 2 === 0 && C.O.length === 2) why = `m is even, but ${vs(C.O[0])} and ${vs(C.O[1])} are not adjacent, so one color class may contain both of them.`;
      else if (C.m % 2 === 0) why = C.O.length ? 'm is even, and the odd vertices are not the two ends of an edge.' : 'm is even and no vertex is odd: every color class can meet O in an even number, zero, of vertices.';
      else why = `m is odd, and O has ${C.O.length} ≥ k = ${k} vertices, enough for one in each of the ${k} color classes.`;
      html += `<p>Not a certificate: ${why}</p>`;
    }
    $('pcBound').innerHTML = `χ ≥ ${bound}`;
    $('pcPanel').innerHTML = html;
    $('pcCap').innerHTML = `The graph is ${ex.about}. Click a clique in the list to add it to the family or remove it. Each vertex shows d<sub>v</sub>, the number of chosen cliques that contain it; vertices with d<sub>v</sub> odd are red` + (C.type === 'b' ? ', and the dashed red line is the edge of the certificate' : '') + '. <b>Find a certificate</b> runs the elimination over GF(2) on all the cliques, in the order of the list, and selects the first certificate it finds.';
  }
  pick(0);
})();
