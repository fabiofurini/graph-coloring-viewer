// Generalized Mycielski bound: the computations behind the figures of bound.html.
// Graphs are {n, E} with vertices 0..n-1 and E a list of pairs. Everything is exact and deterministic.
(function (root) {
  'use strict';
  function adjacency(G) {
    const A = Array.from({length: G.n}, () => new Uint8Array(G.n));
    const N = Array.from({length: G.n}, () => []);
    for (const [a, b] of G.E) if (a !== b && !A[a][b]) { A[a][b] = A[b][a] = 1; N[a].push(b); N[b].push(a); }
    for (const l of N) l.sort((x, y) => x - y);
    return {A, N};
  }

  // M_r(T): vertex (x, i) is i * T.n + x, the apex is r * T.n
  function genMyc(T, r) {
    const n = T.n, E = [];
    for (const [x, y] of T.E) {
      E.push([x, y]);
      for (let i = 0; i + 1 < r; i++) { E.push([i * n + x, (i + 1) * n + y]); E.push([i * n + y, (i + 1) * n + x]); }
    }
    for (let x = 0; x < n; x++) E.push([r * n, (r - 1) * n + x]);
    const level = [], base = [];
    for (let i = 0; i < r; i++) for (let x = 0; x < n; x++) { level.push(i); base.push(x); }
    level.push(r); base.push(-1);
    return {n: r * n + 1, E, level, base};
  }

  // exact chromatic number by DSATUR branch and bound (small graphs only)
  function chromatic(G, limit = 2e6) {
    const {A, N} = adjacency(G), n = G.n;
    if (n === 0) return {chi: 0, color: [], exact: true};
    let best = n + 1, bestCol = null, nodes = 0, aborted = false;
    const col = new Int32Array(n).fill(-1);
    const sat = Array.from({length: n}, () => new Int32Array(n + 1)); // sat[v][c] = neighbours of v with color c
    const satDeg = new Int32Array(n);
    function pick() {
      let v = -1;
      for (let u = 0; u < n; u++) if (col[u] < 0 && (v < 0 || satDeg[u] > satDeg[v] || (satDeg[u] === satDeg[v] && N[u].length > N[v].length))) v = u;
      return v;
    }
    function set(v, c, d) {
      col[v] = d ? c : -1;
      for (const u of N[v]) { if (d) { if (sat[u][c]++ === 0) satDeg[u]++; } else { if (--sat[u][c] === 0) satDeg[u]--; } }
    }
    function rec(k, used) {
      if (aborted) return;
      if (++nodes > limit) { aborted = true; return; }
      if (k === n) { best = used; bestCol = Array.from(col); return; }
      const v = pick();
      for (let c = 0; c < Math.min(used + 1, best - 1); c++) {
        if (sat[v][c]) continue;
        set(v, c, true); rec(k + 1, Math.max(used, c + 1)); set(v, c, false);
        if (aborted) return;
      }
    }
    rec(0, 0);
    return {chi: best, color: bestCol, exact: !aborted};
  }

  // all maximum cliques (Bron-Kerbosch with pivot; small graphs)
  function maxCliques(G) {
    const {A, N} = adjacency(G);
    let best = 0, out = [];
    (function bk(R, P, X) {
      if (!P.length && !X.length) { if (R.length > best) { best = R.length; out = []; } if (R.length === best) out.push(R.slice().sort((a, b) => a - b)); return; }
      if (R.length + P.length < best) return;
      const u = (P.length ? P : X)[0];
      for (const v of P.filter(v => !A[u][v])) {
        bk(R.concat([v]), P.filter(w => A[v][w]), X.filter(w => A[v][w]));
        P = P.filter(w => w !== v); X = X.concat([v]);
      }
    })([], Array.from({length: G.n}, (_, i) => i), []);
    return out.sort((a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; });
  }

  // One extension step: H has vertex list S and edge list EH. Returns {r, w, f} or null, where f[i][j] is the
  // image of S[j] at level i (f[0] is S itself). Values of r are tried in increasing order, apexes in increasing order.
  function extend(adj, S, EH, maxR, nodeLimit) {
    const {A, N} = adj, n = A.length, m = S.length;
    const idx = new Map(S.map((v, j) => [v, j]));
    const NH = Array.from({length: m}, () => []);
    for (const [a, b] of EH) { const ja = idx.get(a), jb = idx.get(b); NH[ja].push(jb); NH[jb].push(ja); }
    for (let r = 1; r <= maxR; r++) {
      for (let w = 0; w < n; w++) {
        if (r === 1) { if (S.every(v => A[w][v])) return {r, w, f: [S.slice()]}; continue; }
        if (!S.some(v => true)) continue;
        // domains of the levels 1..r-1
        const D = [S.map(v => [v])];
        for (let i = 1; i < r; i++) D.push(S.map(() => Array.from({length: n}, (_, a) => a)));
        D[r - 1] = D[r - 1].map(d => d.filter(a => A[w][a]));
        let changed = true, empty = false;
        while (changed && !empty) {
          changed = false;
          for (let i = 1; i < r && !empty; i++) for (let j = 0; j < m && !empty; j++) for (const k of NH[j]) {
            // f_{i-1}(S[k]) ~ f_i(S[j])
            const lo = D[i - 1][k], hi = D[i][j];
            const nh = hi.filter(a => lo.some(b => A[a][b]));
            if (nh.length < hi.length) { D[i][j] = nh; changed = true; }
            if (!nh.length) { empty = true; break; }
            if (i - 1 >= 1) {
              const nl = lo.filter(b => nh.some(a => A[a][b]));
              if (nl.length < lo.length) { D[i - 1][k] = nl; changed = true; }
              if (!nl.length) { empty = true; break; }
            }
          }
        }
        if (empty) continue;
        const f = [S.slice()];
        for (let i = 1; i < r; i++) f.push(new Array(m).fill(-1));
        let nodes = 0;
        const rec = (i, j) => {
          if (i === r) return true;
          if (j === m) return rec(i + 1, 0);
          if (++nodes > nodeLimit) return false;
          for (const a of D[i][j]) {
            let ok = true;
            for (const k of NH[j]) if (!A[f[i - 1][k]][a]) { ok = false; break; }
            if (!ok) continue;
            f[i][j] = a;
            if (rec(i, j + 1)) return true;
          }
          f[i][j] = -1;
          return false;
        };
        if (rec(1, 0)) return {r, w, f};
      }
    }
    return null;
  }

  // the bound from one initial clique: rounds of extension steps until none is found
  function runFrom(G, clique, maxR, nodeLimit = 20000, maxRounds = 12) {
    const adj = adjacency(G);
    let S = clique.slice(), EH = [];
    for (let a = 0; a < S.length; a++) for (let b = a + 1; b < S.length; b++) EH.push([S[a], S[b]]);
    const rounds = [];
    while (rounds.length < maxRounds) {
      const st = extend(adj, S, EH, maxR, nodeLimit);
      if (!st) break;
      const {r, w, f} = st, newE = [];
      for (const [a, b] of EH) for (const [u, v] of [[a, b], [b, a]]) {
        const ju = S.indexOf(u), jv = S.indexOf(v);
        for (let i = 0; i + 1 < r; i++) newE.push([f[i][ju], f[i + 1][jv]]);
      }
      for (let j = 0; j < S.length; j++) newE.push([w, f[r - 1][j]]);
      const key = e => e[0] < e[1] ? e[0] + ',' + e[1] : e[1] + ',' + e[0];
      const have = new Set(EH.map(key)), added = [];
      for (const e of newE) { const k = key(e); if (!have.has(k)) { have.add(k); added.push(e[0] < e[1] ? e : [e[1], e[0]]); } }
      const S2 = Array.from(new Set(S.concat([w], f.flat()))).sort((a, b) => a - b);
      rounds.push({r, w, f: f.map(l => l.slice()), S: S.slice(), added, bound: clique.length + rounds.length + 1});
      S = S2; EH = EH.concat(added);
    }
    return {clique: clique.slice(), bound: clique.length + rounds.length, rounds, S, EH};
  }

  // best run over all maximum cliques (the first one that reaches the best value)
  function bestRun(G, maxR, nodeLimit) {
    let best = null;
    for (const K of maxCliques(G)) {
      const run = runFrom(G, K, maxR, nodeLimit);
      if (!best || run.bound > best.bound) best = run;
    }
    return best;
  }

  const api = {adjacency, genMyc, chromatic, maxCliques, extend, runFrom, bestRun};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GM = api;
})(this);
