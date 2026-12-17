// Figure of parity.html: the parity bound on small graphs. The user chooses a family of
// k-cliques; the page counts how many chosen cliques contain each vertex (d_v), explains in four steps
// why the family rules out every coloring with k colors (or why it does not), and, in a separate panel,
// builds the dual solution pi and checks it on every maximal stable set. The button "Find a certificate"
// runs a Gaussian elimination over GF(2) on the equations of the k-cliques.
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

  // Number of families of the given cliques that are certificates (all the subsets; small graphs only).
  function countCertificates(G, k, Q) {
    if (Q.length > 16) return null;
    let n = 0;
    for (let mask = 1; mask < 1 << Q.length; mask++) if (classify(G, k, Q.filter((_, j) => mask >> j & 1)).type) n++;
    return n;
  }

  // ---------- the explanation in words (no DOM; checked outside the site) ----------
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const num = n => n < WORDS.length ? WORDS[n] : String(n);
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const times = n => n === 0 ? 'does not occur' : n === 1 ? 'once' : n === 2 ? 'twice' : `${num(n)} times`;
  const vs = v => `v<sub>${v + 1}</sub>`;
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const noun = (k, m) => k === 2 ? (m === 1 ? 'edge' : 'edges') : k === 3 ? (m === 1 ? 'triangle' : 'triangles')
    : `${m === 1 ? 'clique' : 'cliques'} with ${num(k)} vertices`;
  const aNoun = k => (k === 2 ? 'an ' : 'a ') + noun(k, 1);
  const colorsOf = k => k === 2 ? 'two colors, red and blue' : `${num(k)} colors`;
  // why each chosen clique contains exactly one red vertex
  const oneEach = k => k === 2 ? 'the two endpoints of an edge receive different colors'
    : `the ${num(k)} vertices of ${k === 3 ? 'a triangle' : 'such a clique'} are pairwise adjacent, so they receive the ${num(k)} colors, one each`;

  // "every other vertex occurs twice" / "every other vertex occurs an even number of times: v2 and v3 twice, v6 four times"
  function evenPart(d, skip, who) {
    const vsList = d.map((x, v) => v).filter(v => !skip.includes(v));
    if (!vsList.length) return '';
    const groups = new Map();
    for (const v of vsList) { if (!groups.has(d[v])) groups.set(d[v], []); groups.get(d[v]).push(v); }
    if (groups.size === 1) {
      const x = d[vsList[0]];
      return x === 0 ? `${cap(who)} does not occur at all` : `${cap(who)} occurs ${times(x)}`;
    }
    const parts = [...groups.keys()].sort((a, b) => b - a).map(x => `${list(groups.get(x).map(vs))} ${x === 0 ? 'not at all' : times(x)}`);
    return `${cap(who)} occurs an even number of times: ${list(parts)}`;
  }

  // explain(G, k, family, noun of the graph) -> {cert, steps (4 HTML strings), interp} or {cert: false, why}
  function explain(G, k, fam, gname = 'the graph') {
    const C = classify(G, k, fam), m = C.m, d = C.d, [u, w] = C.O;
    const cl = noun(k, m), cl1 = noun(k, 1), redOcc = 'the number of red occurrences';
    if (!m) return {C, cert: false, why: [`No ${cl1} is selected yet. Click the ${noun(k, 2)} in the list to build a family, or press <b>Find a certificate</b>.`]};
    const count = `Each of the ${num(m)} selected ${cl} must contain exactly one red ${k === 2 ? 'endpoint' : 'vertex'}, because ${oneEach(k)}. Counting repeated occurrences separately, ${redOcc} must therefore be exactly ${num(m)}.`;
    if (!C.type) {
      const why = [`Suppose that ${gname} can be colored with ${colorsOf(k)}${k === 2 ? '' : ', and call one of them red'}. ` +
        `${m === 1 ? `The selected ${cl1} contains` : `Each of the ${num(m)} selected ${cl} contains`} exactly one red ${k === 2 ? 'endpoint' : 'vertex'}, so ${redOcc} must be ${num(m)}, an ${m % 2 ? 'odd' : 'even'} number.`];
      const odd = C.O.map(vs);
      if (m % 2 === 0 && !C.O.length) why.push(`Every vertex occurs an even number of times, so ${redOcc} is even, whichever vertices are red. This agrees with ${num(m)}, so the count gives no contradiction. Try adding or removing ${aNoun(k)}.`);
      else if (m % 2 === 0 && C.O.length === 2) why.push(`Only ${odd[0]} and ${odd[1]} occur an odd number of times. They are not adjacent, so they may have the same color: if both are red, or neither, ${redOcc} is even, as required, and the count gives no contradiction. It would give one if the two vertices with an odd count were adjacent.`);
      else if (m % 2 === 0) why.push(`${cap(num(C.O.length))} vertices occur an odd number of times: ${list(odd)}. Since m is even, the count only requires every color class to contain an even number of them, and this alone gives no contradiction.`);
      else if (C.O.length >= k) why.push(`${cap(num(C.O.length))} vertices occur an odd number of times: ${list(odd)}. They are at least as many as the ${num(k)} colors, so each color class may contain an odd number of them, and ${redOcc} may be odd, as required: the count gives no contradiction.`);
      else why.push(`The ${num(C.O.length)} vertices with an odd count are fewer than the colors, so this family also rules out the colorings with ${num(k)} colors, but it is not one of the four types of certificate of the table below.`);
      return {C, cert: false, why};
    }
    const step1 = {
      a: k === 2 ? `Suppose that ${gname} can be colored with two colors, red and blue.` : `Suppose that ${gname} can be colored with ${num(k)} colors, and call one of them red; any of them will do.`,
      b: `Suppose that ${gname} can be colored with ${colorsOf(k)}, and let ${vs(u)} be red.`,
      c: `Suppose that ${gname} can be colored with ${colorsOf(k)}. Vertex ${vs(u)} has one of them; call red ${k === 2 ? 'the other one' : `one of the other ${num(k - 1)}`}.`,
      d: `Suppose that ${gname} can be colored with ${num(k)} colors. Vertices ${vs(u)} and ${vs(w)} use at most two of them; since there are ${num(k)} colors, call red a color that neither of them has.`}[C.type];
    const step3 = {
      a: `${evenPart(d, [], 'every vertex')}. Each red vertex therefore contributes an even number of occurrences, and so ${redOcc} is even, whichever vertices are red.`,
      b: `Vertex ${vs(u)} occurs ${times(d[u])}. Vertex ${vs(w)} cannot be red, because it is adjacent to ${vs(u)}. ${evenPart(d, [u, w], 'every other vertex')}, so each other red vertex adds an even number of occurrences. ${cap(redOcc)} is therefore odd.`,
      c: `Vertex ${vs(u)}, the only vertex that occurs an odd number of times (${times(d[u])}), is not red. ${evenPart(d, [u], 'every other vertex')}. Each red vertex therefore contributes an even number of occurrences, and ${redOcc} is even.`,
      d: `Vertices ${vs(u)} and ${vs(w)}, the only vertices that occur an odd number of times (${d[u] === d[w] ? `both ${times(d[u])}` : `${times(d[u])} and ${times(d[w])}`}), are not red. ${evenPart(d, [u, w], 'every other vertex')}. Each red vertex therefore contributes an even number of occurrences, and ${redOcc} is even.`}[C.type];
    const step4 = (C.type === 'b' ? `But it must also be ${num(m)}, an even number.` : `But it must be ${num(m)}, an odd number.`) +
      ` This is a contradiction. Hence, ${gname} cannot be colored with ${num(k)} colors, and χ(G)&nbsp;≥&nbsp;${k + 1}.`;
    const Ostr = C.O.length ? `O = {${C.O.map(vs).join(', ')}}` : 'O is empty';
    const interp = {
      a: `m = ${m} is odd and ${Ostr}: a certificate of type (a)`,
      b: `m = ${m} is even and ${Ostr}, whose two vertices are adjacent: an edge certificate, type (b)`,
      c: `m = ${m} is odd and ${Ostr}: a certificate of type (c)`,
      d: `m = ${m} is odd, ${Ostr} and k = ${k} ≥ 3: a certificate of type (d)`}[C.type];
    return {C, cert: true, steps: [step1, count, step3, step4],
      interp: `In the notation used below, the family has m = ${m} ${cl}, d<sub>v</sub> is the number of occurrences of v, and O is the set of the vertices with d<sub>v</sub> odd: ${interp}.`};
  }

  const core = {kCliques, omega, maximalStableSets, classify, dualCheck, eliminate, combToIdx, fstr, countCertificates, explain, noun};
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
  if (typeof document === 'undefined') return;

  // ---------- the figure ----------
  const NS = 'http://www.w3.org/2000/svg';
  const PAL = ['#416b91', '#c08a2e', '#3a6651', '#8e5a9e', '#5f8f8a', '#b0603a', '#6b6f9e', '#7f8f3a'];
  const $ = id => document.getElementById(id);
  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const a in attrs) e.setAttribute(a, attrs[a]); if (parent) parent.appendChild(e); return e; };
  const fig = $('pcFig'); if (!fig) return;
  const ring = (n, R, rot = 0) => Array.from({length: n}, (_, i) => [R * Math.cos(-Math.PI / 2 + rot + 2 * Math.PI * i / n), R * Math.sin(-Math.PI / 2 + rot + 2 * Math.PI * i / n)]);
  const cyc = n => Array.from({length: n}, (_, i) => [i, (i + 1) % n]);
  // Moser spindle, drawn without crossings: two rhombi of two triangles each, {v1, v2, v3, v4} on the left and
  // {v1, v5, v6, v7} on the right, share the bottom vertex v1; their top vertices v4 and v7 are adjacent
  const moser = {n: 7, E: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [0, 4], [0, 5], [4, 5], [4, 6], [5, 6], [3, 6]],
    P: [[0, 175], [-45, 25], [-195, 85], [-150, -115], [45, 25], [195, 85], [150, -115]],
    L: {1: [0, -1], 4: [0, -1]}}; // counts of v2 and v5 above them, where there is no edge
  const coC7 = (() => { const E = []; for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) { const s = Math.min(b - a, 7 - b + a); if (s > 1) E.push([a, b]); } return {n: 7, E, P: ring(7, 165)}; })();
  // join of K2 and C5: the cycle v1..v5 outside, the two adjacent vertices v6 and v7 in the middle
  const joinK2C5 = {n: 7, E: cyc(5).concat([[5, 6]], [0, 1, 2, 3, 4].flatMap(i => [[i, 5], [i, 6]])),
    P: ring(5, 175).concat([[-30, 6], [30, 6]])};
  // C5, W5, Moser and the complement of C7 in order of difficulty, then the only certificate of type (d).
  // start: the indices of the initial family in the list of the k-cliques.
  // chif: fractional chromatic number, computed outside the page by linear programming
  const EXS = [
    {label: 'C<sub>5</sub>', G: {n: 5, E: cyc(5), P: ring(5, 165)}, chi: 3, chif: '5/2', start: [0, 1, 2, 3, 4], gname: 'the cycle',
      about: 'the cycle with five vertices; its largest cliques are its edges (k = 2)'},
    {label: 'Wheel W<sub>5</sub>', G: {n: 6, E: cyc(5).concat([0, 1, 2, 3, 4].map(i => [i, 5])), P: ring(5, 165).concat([[0, 0]])}, chi: 4, chif: '7/2', start: [0, 2, 3, 4], gname: 'the wheel',
      about: 'the wheel W<sub>5</sub>: a cycle with five vertices and a hub v<sub>6</sub> adjacent to all of them'},
    {label: 'Moser spindle', G: moser, chi: 4, chif: '7/2', start: [0, 1, 2, 3], gname: 'the Moser spindle',
      about: 'the Moser spindle: two rhombi, each made of two triangles, share the vertex v<sub>1</sub>, and their top vertices v<sub>4</sub> and v<sub>7</sub> are adjacent'},
    {label: 'Complement of C<sub>7</sub>', G: coC7, chi: 4, chif: '7/2', start: [0, 1, 2, 4, 5], gname: 'the graph',
      about: 'the complement of the cycle with seven vertices: v<sub>i</sub> and v<sub>j</sub> are adjacent unless they are consecutive around the circle'},
    {label: 'Join of K<sub>2</sub> and C<sub>5</sub>', G: joinK2C5, chi: 5, chif: '9/2', start: [0, 1, 2, 3, 4], gname: 'the graph',
      about: 'the join of K<sub>2</sub> and C<sub>5</sub>: the cycle v<sub>1</sub>, …, v<sub>5</sub> and two adjacent vertices v<sub>6</sub> and v<sub>7</sub>, each adjacent to every vertex of the cycle; each clique with four vertices consists of v<sub>6</sub>, v<sub>7</sub> and an edge of the cycle'}];
  for (const ex of EXS) { ex.k = omega(ex.G); ex.Q = kCliques(ex.G, ex.k); ex.sets = maximalStableSets(ex.G); ex.nCert = countCertificates(ex.G, ex.k, ex.Q); }
  const st = {ex: 0, sel: null, found: null, step: null};
  const setStr = Q => '{' + Q.map(v => v + 1).join(', ') + '}';
  const segButtons = (box, items, cur, onPick) => {
    box.innerHTML = '';
    items.forEach((it, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.innerHTML = it.label; b.setAttribute('aria-pressed', String(i === cur));
      b.addEventListener('click', () => { [...box.children].forEach((c, j) => c.setAttribute('aria-pressed', String(j === i))); onPick(i); });
      box.appendChild(b);
    });
  };
  const reset = () => { st.sel = new Set(EXS[st.ex].start); st.found = null; st.step = st.step === null ? null : 1; draw(); };
  const pick = i => { st.ex = i; reset(); };
  const changed = () => { st.found = null; if (st.step !== null) st.step = 1; draw(); };
  segButtons($('pcEx'), EXS, 0, pick);
  $('pcFind').addEventListener('click', () => { const ex = EXS[st.ex], r = eliminate(ex.G, ex.k, ex.Q); st.sel = new Set(r ? combToIdx(r.comb, ex.Q.length) : []); st.found = r ? 'yes' : 'no'; if (st.step !== null) st.step = 1; draw(); });
  $('pcAll').addEventListener('click', () => { st.sel = new Set(EXS[st.ex].Q.map((_, j) => j)); changed(); });
  $('pcNone').addEventListener('click', () => { st.sel = new Set(); changed(); });
  $('pcReset').addEventListener('click', reset);
  const stepBtn = $('pcStep');
  stepBtn.addEventListener('click', () => { st.step = st.step === null ? 1 : null; stepBtn.setAttribute('aria-pressed', String(st.step !== null)); draw(); });
  const svg = $('pcSvg');

  // highlight on hover: a clique of the list (its vertices), or a vertex (the chosen cliques that contain it)
  function hl(on) {
    const ex = EXS[st.ex];
    svg.classList.toggle('pc-hl', !!on);
    svg.querySelectorAll('.pc-q.hl, .pc-v.hl').forEach(e => e.classList.remove('hl'));
    $('pcQ').querySelectorAll('.pc-chip.hl').forEach(e => e.classList.remove('hl'));
    if (!on) return;
    const js = on.j !== undefined ? [on.j] : ex.Q.map((Q, j) => j).filter(j => st.sel.has(j) && ex.Q[j].includes(on.v));
    const vset = new Set(on.j !== undefined ? ex.Q[on.j] : [on.v]);
    for (const j of js) {
      const q = svg.querySelector(`.pc-q[data-j="${j}"]`); if (q) q.classList.add('hl');
      const c = $('pcQ').querySelector(`.pc-chip[data-j="${j}"]`); if (c) c.classList.add('hl');
    }
    svg.querySelectorAll('.pc-v').forEach(g => { if (vset.has(+g.dataset.v)) g.classList.add('hl'); });
  }

  function draw() {
    const ex = EXS[st.ex], G = ex.G, k = ex.k, P = G.P;
    const idx = [...st.sel].sort((a, b) => a - b), fam = idx.map(j => ex.Q[j]);
    const X = explain(G, k, fam, ex.gname), C = X.C;
    const level = X.cert && st.step !== null ? st.step : 4; // how much of the argument the figure shows
    const [u, w] = C.O;
    const red = new Set(), notRed = new Set();
    if (X.cert && level >= 1) {
      if (C.type === 'b') { red.add(u); if (level >= 3) notRed.add(w); }
      if (C.type === 'c') notRed.add(u);
      if (C.type === 'd') { notRed.add(u); notRed.add(w); }
    }
    const showParity = !X.cert || level >= 3;
    // drawing
    svg.innerHTML = '';
    svg.dataset.step = String(level);
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]), pad = 52;
    const minX = Math.min(...xs) - pad, minY = Math.min(...ys) - pad;
    svg.setAttribute('viewBox', `${minX} ${minY} ${Math.max(...xs) - minX + pad} ${Math.max(...ys) - minY + pad}`);
    const cx = xs.reduce((s, x) => s + x, 0) / G.n, cy = ys.reduce((s, y) => s + y, 0) / G.n;
    const gq = el('g', {}, svg);
    idx.forEach(j => {
      const Q = ex.Q[j], col = PAL[j % PAL.length];
      if (k === 2) el('line', {x1: P[Q[0]][0], y1: P[Q[0]][1], x2: P[Q[1]][0], y2: P[Q[1]][1], stroke: col, class: 'pc-q', 'data-j': j}, gq);
      else {
        // shrink each clique towards its centroid, so that cliques sharing an edge stay distinguishable;
        // the vertices are taken in angular order around the centroid, so that the polygon does not cross itself
        const mx = Q.reduce((s, v) => s + P[v][0], 0) / k, my = Q.reduce((s, v) => s + P[v][1], 0) / k;
        const pts = Q.slice().sort((a, b) => Math.atan2(P[a][1] - my, P[a][0] - mx) - Math.atan2(P[b][1] - my, P[b][0] - mx)).map(v => [mx + 0.86 * (P[v][0] - mx), my + 0.86 * (P[v][1] - my)].map(z => z.toFixed(1)).join(',')).join(' ');
        el('polygon', {points: pts, fill: col, stroke: col, class: 'pc-q', 'data-j': j}, gq);
      }
    });
    const ge = el('g', {}, svg);
    for (const [a, b] of G.E) el('line', {x1: P[a][0], y1: P[a][1], x2: P[b][0], y2: P[b][1], class: 'pc-e'}, ge);
    if (C.type === 'b' && level >= 3) el('line', {x1: P[u][0], y1: P[u][1], x2: P[w][0], y2: P[w][1], class: 'pc-uw'}, ge);
    const gv = el('g', {}, svg);
    for (let v = 0; v < G.n; v++) {
      const [x, y] = P[v], odd = C.d[v] % 2 === 1;
      const g = el('g', {class: 'pc-v' + (showParity && odd ? ' odd' : '') + (red.has(v) ? ' red' : '') + (notRed.has(v) ? ' notred' : ''), 'data-v': v}, gv);
      if (showParity && odd) el('circle', {cx: x, cy: y, r: 21, class: 'pc-ring'}, g);
      el('circle', {cx: x, cy: y, r: 15, class: 'pc-dot'}, g);
      el('text', {x, y: y + 4.5}, g).textContent = String(v + 1);
      let dx = x - cx, dy = y - cy; const L = Math.hypot(dx, dy);
      if (L < 1) { dx = 0.75; dy = 0.66; } else { dx /= L; dy /= L; } // count outside the drawing; the hub of the wheel: lower right
      if (G.L && G.L[v]) [dx, dy] = G.L[v];
      const bx = x + dx * 36, by = y + dy * 36, label = '×' + C.d[v];
      const b = el('g', {class: 'pc-d' + (showParity && odd ? ' odd' : '') + (C.d[v] ? '' : ' zero')}, g);
      el('rect', {x: bx - 15, y: by - 10, width: 30, height: 20, rx: 10}, b);
      el('text', {x: bx, y: by + 4.5}, b).textContent = label;
      el('title', {}, g).textContent = `v${v + 1} occurs in ${C.d[v]} of the selected ${noun(k, 2)}` + (C.d[v] % 2 ? ' (odd)' : ' (even)');
      g.addEventListener('mouseenter', () => hl({v}));
      g.addEventListener('mouseleave', () => hl(null));
    }
    // chips: the k-cliques
    const box = $('pcQ'); box.innerHTML = '';
    ex.Q.forEach((Q, j) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pc-chip'; b.dataset.j = j;
      b.setAttribute('aria-pressed', String(st.sel.has(j)));
      b.innerHTML = `<span class="gm-dot" style="background:${st.sel.has(j) ? PAL[j % PAL.length] : '#d7d5ca'}"></span>${setStr(Q)}`;
      b.addEventListener('click', () => { st.sel.has(j) ? st.sel.delete(j) : st.sel.add(j); changed(); });
      for (const [a, f] of [['mouseenter', () => hl({j})], ['mouseleave', () => hl(null)], ['focus', () => hl({j})], ['blur', () => hl(null)]]) b.addEventListener(a, f);
      box.appendChild(b);
    });
    // side panel
    const nm = noun(k, 2);
    $('pcSize').textContent = `${G.n} vertices · ${G.E.length} edges · largest cliques: ${k} vertices · chromatic number ${ex.chi}`;
    $('pcQh').innerHTML = `The ${ex.Q.length} ${nm}${k >= 4 ? '' : ' of the graph'}: click to select`;
    $('pcBound').innerHTML = X.cert ? (level >= 4 ? `χ(G) ≥ ${k + 1}` : `χ(G) ≥ ${k} <span class="pc-bsub">so far: the clique bound</span>`) : `χ(G) ≥ ${k} <span class="pc-bsub">the clique bound</span>`;
    $('pcCount').innerHTML = `<p class="pc-h">Occurrences in the ${C.m} selected ${noun(k, C.m)}</p><div class="gm-tw pc-dt"><table class="gm-t pc-pi"><thead><tr><th>Vertex</th>` +
      C.d.map((_, v) => `<th>v<sub>${v + 1}</sub></th>`).join('') + '</tr></thead><tbody><tr><td>Occurs</td>' +
      C.d.map(x => `<td class="${x % 2 ? 'odd' : ''}">${x}</td>`).join('') + '</tr></tbody></table></div>';
    let html = '';
    if (st.found === 'yes') html += `<p class="pc-note">The elimination over GF(2) (Section 03) selected these ${nm}.</p>`;
    if (X.cert) {
      const n = st.step === null ? 4 : st.step;
      html += '<ol class="pc-steps">' + ['Assume a coloring with ' + num(k) + ' colors', 'Count the occurrences of one color', 'Use the parity of the occurrences', 'Derive the contradiction']
        .map((t, i) => `<li class="${i < n ? '' : 'off'}${i === n - 1 && st.step !== null ? ' cur' : ''}"><b>${t}.</b> ${X.steps[i]}</li>`).join('') + '</ol>';
      if (st.step !== null) html += `<div class="pc-btns"><button type="button" class="tab" id="pcPrev"${n <= 1 ? ' disabled' : ''}>Previous step</button><button type="button" class="tab" id="pcNext"${n >= 4 ? ' disabled' : ''}>Next step</button></div>`;
      if (n >= 4) html += `<p class="pc-interp">${X.interp}</p>`;
    } else {
      html += X.why.map(p => `<p>${p}</p>`).join('');
      if (C.m) {
        if (st.found === 'no' || ex.nCert === 0) html += `<p>In this graph, no family of ${nm} gives a contradiction of this kind. This does not mean that the graph can be colored with ${k} colors: the parity argument can prove that more colors are needed, never that fewer suffice.</p>`;
        else if (ex.nCert) html += `<p>In this graph, other families of ${nm} do give a contradiction: add or remove some ${nm}, or press <b>Find a certificate</b>. Not finding one in the current selection says nothing about the colorings of the graph.</p>`;
      }
    }
    $('pcPanel').innerHTML = html;
    stepBtn.disabled = !X.cert;
    if ($('pcPrev')) $('pcPrev').addEventListener('click', () => { st.step--; draw(); });
    if ($('pcNext')) $('pcNext').addEventListener('click', () => { st.step++; draw(); });
    drawDual(ex, X);
    $('pcCap').innerHTML = `The graph is ${ex.about}. Click ${k >= 4 ? 'a clique' : aNoun(k)} in the list to add it to the family or to remove it; point at ${k >= 4 ? 'a clique' : aNoun(k)} or at a vertex to see which vertices and ${k >= 4 ? 'cliques' : nm} it involves. The badge next to each vertex counts the selected ${k >= 4 ? 'cliques' : nm} that contain it; a ring marks an odd count. In the argument, a red vertex is red in the assumed coloring, a dashed red border marks a vertex that cannot be red` + (C.type === 'b' ? ', and the dashed red line is the edge that forbids it' : '') + `. <b>Find a certificate</b> runs the elimination of Section 03 on all the ${nm}.`;
  }

  function drawDual(ex, X) {
    const C = X.C, G = ex.G, k = ex.k, box = $('pcDual');
    if (!X.cert) { box.innerHTML = `<p>The current selection does not prove that more than ${k} colors are needed, so this construction does not provide a dual solution of value strictly larger than ${k}. Select a family that does, or press <b>Find a certificate</b>.</p>`; return; }
    const [u, w] = C.O;
    const formula = {a: 'd<sub>v</sub> / (m − 1)', b: `(d<sub>v</sub> + 1) / m for v ∈ {v<sub>${u + 1}</sub>, v<sub>${w + 1}</sub>}, and d<sub>v</sub> / m otherwise`,
      c: `(d<sub>v</sub> − 1) / (m − 1) for v = v<sub>${u + 1}</sub>, and d<sub>v</sub> / (m − 1) otherwise`,
      d: `(d<sub>v</sub> − 1) / (m − 1) for v ∈ {v<sub>${u + 1}</sub>, v<sub>${w + 1}</sub>}, and d<sub>v</sub> / (m − 1) otherwise`}[C.type];
    const chk = dualCheck(G, C.num, C.den, ex.sets);
    const sum = fstr(C.sum, C.den), extra = fstr(C.sum - k * C.den, C.den);
    let h = `<p>The argument above needs no linear programming. The same family also gives an explicit solution of the dual of the linear relaxation of the set-covering formulation: a weight π<sub>v</sub> ≥ 0 on each vertex such that every stable set has total weight at most 1. Any such π proves χ<sub>f</sub>(G) ≥ Σ<sub>v</sub> π<sub>v</sub>, where χ<sub>f</sub>(G) is the fractional chromatic number, the value of the relaxation.</p>`;
    h += `<p><b>Weights.</b> With m = ${C.m} and the counts d<sub>v</sub> of the figure, π<sub>v</sub> = ${formula}:</p>`;
    h += '<div class="gm-tw"><table class="gm-t pc-pi"><thead><tr><th>Vertex</th>' + C.d.map((_, v) => `<th>v<sub>${v + 1}</sub></th>`).join('') + '</tr></thead><tbody>';
    h += '<tr><td>d<sub>v</sub></td>' + C.d.map(x => `<td>${x}</td>`).join('') + '</tr>';
    h += '<tr><td>π<sub>v</sub></td>' + C.num.map(x => `<td>${fstr(x, C.den)}</td>`).join('') + '</tr></tbody></table></div>';
    h += `<p><b>Sum of the weights.</b> Σ<sub>v</sub> π<sub>v</sub> = ${sum} = ${k} + ${extra}.</p>`;
    const items = ex.sets.map(S => { const s = S.reduce((t, v) => t + C.num[v], 0); return `<li${s === chk.best ? ' class="max"' : ''}>{${S.map(v => v + 1).join(', ')}}: ${fstr(s, C.den)}</li>`; }).join('');
    h += `<p><b>Check on the stable sets.</b> It is enough to check the ${chk.count} maximal stable sets of the graph, since removing vertices from a stable set never increases its weight. Their weights are:</p><ul class="pc-sets">${items}</ul>`;
    h += chk.ok ? `<p>The largest is ${fstr(chk.best, C.den)} ≤ 1, so π is a feasible dual solution.</p>` : '<p class="gm-warn">π is not dual feasible.</p>';
    h += `<p><b>From the fractional bound to the integer bound.</b> χ<sub>f</sub>(G) ≥ ${sum}` + (sum === ex.chif ? `, which is the fractional chromatic number of this graph` : ` (here χ<sub>f</sub>(G) = ${ex.chif})`) + `. Since χ(G) is an integer and χ(G) ≥ χ<sub>f</sub>(G), rounding up gives χ(G) ≥ ⌈${sum}⌉ = ${k + 1}, the bound of the parity argument.</p>`;
    box.innerHTML = h;
  }
  pick(0);
})();
