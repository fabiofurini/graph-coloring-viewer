// Figures of bound.html: FIG. 01 builds the generalized Mycielskian M_r(T) and colors it optimally;
// FIG. 02 runs the generalized Mycielski bound on a graph, one extension step at a time. Both use gmcore.js.
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const DATA = {"myciel3":{"n":11,"E":[[1,2],[1,4],[1,7],[1,9],[2,3],[2,6],[2,8],[3,5],[3,7],[3,10],[4,5],[4,6],[4,10],[5,8],[5,9],[6,11],[7,11],[8,11],[9,11],[10,11]],"P":{"1":[0.0,-180.0],"2":[180.7,-48.7],"3":[111.7,163.7],"4":[-180.7,-48.7],"5":[-111.7,163.7],"6":[0.0,-85.0],"7":[90.4,-19.4],"8":[55.8,86.9],"9":[-90.4,-19.4],"10":[-55.8,86.9],"11":[0.0,10.0]}},"ins23":{"n":37,"E":[[1,2],[1,4],[1,11],[1,13],[2,3],[2,10],[2,12],[3,6],[3,11],[3,15],[4,5],[4,10],[4,14],[5,8],[5,13],[5,17],[6,7],[6,12],[6,16],[7,9],[7,15],[7,18],[8,9],[8,14],[8,18],[9,16],[9,17],[10,20],[10,22],[11,19],[11,21],[12,20],[12,24],[13,19],[13,23],[14,22],[14,26],[15,21],[15,25],[16,24],[16,27],[17,23],[17,27],[18,25],[18,26],[19,29],[19,31],[20,28],[20,30],[21,29],[21,33],[22,28],[22,32],[23,31],[23,35],[24,30],[24,34],[25,33],[25,36],[26,32],[26,36],[27,34],[27,35],[28,37],[29,37],[30,37],[31,37],[32,37],[33,37],[34,37],[35,37],[36,37]],"P":{"1":[0.0,-200.0],"2":[128.6,-153.2],"3":[197.0,-34.7],"4":[-128.6,-153.2],"5":[-197.0,-34.7],"6":[173.2,100.0],"7":[68.4,187.9],"8":[-173.2,100.0],"9":[-68.4,187.9],"10":[0.0,-152.0],"11":[97.7,-116.4],"12":[149.7,-26.4],"13":[-97.7,-116.4],"14":[-149.7,-26.4],"15":[131.6,76.0],"16":[52.0,142.8],"17":[-131.6,76.0],"18":[-52.0,142.8],"19":[0.0,-104.0],"20":[66.8,-79.7],"21":[102.4,-18.1],"22":[-66.8,-79.7],"23":[-102.4,-18.1],"24":[90.1,52.0],"25":[35.6,97.7],"26":[-90.1,52.0],"27":[-35.6,97.7],"28":[0.0,-58.0],"29":[37.3,-44.4],"30":[57.1,-10.1],"31":[-37.3,-44.4],"32":[-57.1,-10.1],"33":[50.2,29.0],"34":[19.8,54.5],"35":[-50.2,29.0],"36":[-19.8,54.5],"37":[0,0]}}};
  const PAL = ['#416b91', '#c08a2e', '#3a6651', '#8e5a9e', '#5f8f8a', '#b0603a', '#6b6f9e', '#7f8f3a'];
  const LVL = ['#222923', '#416b91', '#c08a2e', '#3a6651', '#8e5a9e', '#5f8f8a', '#b0603a'];
  const RED = '#992d43';
  const $ = id => document.getElementById(id);
  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const sub = (s, i) => `${s}<sub>${i}</sub>`;
  const segButtons = (box, items, cur, onPick) => {
    box.innerHTML = '';
    items.forEach((it, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.innerHTML = it.label; b.setAttribute('aria-pressed', String(i === cur));
      b.addEventListener('click', () => { [...box.children].forEach((c, j) => c.setAttribute('aria-pressed', String(j === i))); onPick(i); });
      box.appendChild(b);
    });
  };
  const cyc = n => ({n, E: Array.from({length: n}, (_, i) => [i, (i + 1) % n])});
  const K = k => { const E = []; for (let a = 0; a < k; a++) for (let b = a + 1; b < k; b++) E.push([a, b]); return {n: k, E}; };
  const coC7 = (() => { const E = []; for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) { const d = Math.min(b - a, 7 - b + a); if (d > 1) E.push([a, b]); } return {n: 7, E}; })();

  // ---------- FIG. 01: the construction ----------
  (() => {
    const fig = $('gmBuild'); if (!fig) return;
    const BASES = [
      {label: 'K' + '<sub>2</sub>', name: 'K<sub>2</sub>', T: K(2), clique: true},
      {label: 'K' + '<sub>3</sub>', name: 'K<sub>3</sub>', T: K(3), clique: true},
      {label: 'C<sub>5</sub>', name: 'C<sub>5</sub>', T: cyc(5), clique: false, note: 'C<sub>5</sub> = M<sub>2</sub>(K<sub>2</sub>) is itself obtained from a clique'},
      {label: 'Complement of C<sub>7</sub>', name: 'the complement of C<sub>7</sub>', T: coC7, clique: false, note: 'not obtained from a clique'}];
    const st = {b: 0, r: 2, view: 'col'};
    const svg = $('gmBuildSvg');
    segButtons($('gmBase'), BASES, st.b, i => { st.b = i; draw(); });
    segButtons($('gmR'), [1, 2, 3, 4].map(r => ({label: 'r = ' + r})), st.r - 1, i => { st.r = i + 1; draw(); });
    segButtons($('gmView'), [{label: 'Optimal coloring'}, {label: 'Levels'}], 0, i => { st.view = i ? 'lvl' : 'col'; draw(); });
    function draw() {
      const B = BASES[st.b], T = B.T, r = st.r, M = GM.genMyc(T, r);
      const cT = GM.chromatic(T), cM = GM.chromatic(M);
      const gapX = 118, gapY = T.n > 5 ? 46 : 58, x0 = 70, y0 = 46;
      const W = x0 + r * gapX + 70, H = y0 + (T.n - 1) * gapY + 60;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.maxWidth = Math.round(W * 1.45) + 'px'; svg.innerHTML = '';
      const pos = v => M.level[v] === r ? [x0 + r * gapX - 10, y0 + (T.n - 1) * gapY / 2] : [x0 + M.level[v] * gapX, y0 + M.base[v] * gapY];
      for (let i = 0; i < r; i++) {
        const t = el('text', {x: x0 + i * gapX, y: 16, class: 'gm-colh'}, svg); t.textContent = i ? 'level ' + i : 'level 0 = T';
      }
      el('text', {x: x0 + r * gapX - 10, y: 16, class: 'gm-colh'}, svg).textContent = 'apex';
      const ge = el('g', {}, svg);
      for (const [a, b] of M.E) {
        const [xa, ya] = pos(a), [xb, yb] = pos(b);
        const inT = M.level[a] === 0 && M.level[b] === 0;
        if (inT) { // edges of the copy of T, drawn as arcs to the left of level 0
          const d = Math.abs(ya - yb), bend = Math.min(60, 12 + d * 0.32);
          el('path', {d: `M${xa},${ya} Q${xa - bend},${(ya + yb) / 2} ${xb},${yb}`, class: 'gm-e gm-e0'}, ge);
        } else el('line', {x1: xa, y1: ya, x2: xb, y2: yb, class: 'gm-e' + (M.level[a] === r || M.level[b] === r ? ' gm-ea' : '')}, ge);
      }
      for (let v = 0; v < M.n; v++) {
        const [x, y] = pos(v), g = el('g', {class: 'gm-v'}, svg);
        const fill = st.view === 'col' ? PAL[cM.color[v] % PAL.length] : (M.level[v] === r ? RED : LVL[M.level[v]]);
        el('circle', {cx: x, cy: y, r: 13, fill}, g);
        const t = el('text', {x, y: y + 4}, g); t.textContent = M.level[v] === r ? 'w' : String(M.base[v] + 1);
        const ti = el('title', {}, g); ti.textContent = M.level[v] === r ? 'apex w' : `(${M.base[v] + 1}, ${M.level[v]})` + (st.view === 'col' ? `, color ${cM.color[v] + 1}` : '');
      }
      const up = cM.chi > cT.chi;
      $('gmBuildRes').innerHTML = `χ(T) = ${cT.chi} &nbsp;→&nbsp; χ(M<sub>${r}</sub>(T)) = ${cM.chi}` + (up ? '' : ' &nbsp;·&nbsp; <span class="gm-warn">no increase</span>');
      $('gmBuildSize').textContent = `${M.n} vertices · ${M.E.length} edges`;
      let cap = `M<sub>${r}</sub>(T) for T = ${B.name}: the vertex (x, i) is the copy of x at level i, drawn as the label x in column i. `;
      cap += r === 1 ? 'With r = 1 the apex is joined to every vertex of T. ' : `Each edge xy of T gives the edges (x, i)(y, i + 1) and (y, i)(x, i + 1) between consecutive levels; the apex w is adjacent to the last level. `;
      cap += st.view === 'col' ? 'Colors: an optimal coloring, computed exactly in the page.' : 'Colors: the levels; the apex in red.';
      if (!up) cap += ' The chromatic number does not grow, because T is not obtained from a clique: this is why the bound starts from a clique.';
      $('gmBuildCap').innerHTML = cap;
    }
    draw();
  })();

  // ---------- FIG. 02: the bound at work ----------
  (() => {
    const fig = $('gmRun'); if (!fig) return;
    const ring = (n, R, i0 = 0) => Array.from({length: n}, (_, k) => [R * Math.cos(-Math.PI / 2 + 2 * Math.PI * (k + i0) / n), R * Math.sin(-Math.PI / 2 + 2 * Math.PI * (k + i0) / n)]);
    const M3C7 = GM.genMyc(cyc(7), 3);
    const pM3 = (() => { const R = [200, 140, 80], P = []; for (let i = 0; i < 3; i++) for (const p of ring(7, R[i])) P.push(p); P.push([0, 0]); return P; })();
    const fromFile = d => ({n: d.n, E: d.E.map(([a, b]) => [a - 1, b - 1]), P: Array.from({length: d.n}, (_, v) => d.P[String(v + 1)])});
    const EXS = [
      {label: 'C<sub>5</sub>', G: Object.assign(cyc(5), {P: ring(5, 170)}), chi: 3, about: 'the 5-cycle, which is M<sub>2</sub>(K<sub>2</sub>)'},
      {label: 'C<sub>7</sub>', G: Object.assign(cyc(7), {P: ring(7, 180)}), chi: 3, about: 'the 7-cycle, which is M<sub>3</sub>(K<sub>2</sub>)'},
      {label: 'Grötzsch', G: Object.assign(fromFile(DATA.myciel3), {}), chi: 4, about: 'the Grötzsch graph (DIMACS myciel3), which is M<sub>2</sub>(M<sub>2</sub>(K<sub>2</sub>))'},
      {label: 'M<sub>3</sub>(C<sub>7</sub>)', G: {n: M3C7.n, E: M3C7.E, P: pM3}, chi: 4, about: 'M<sub>3</sub>(M<sub>3</sub>(K<sub>2</sub>)), drawn by levels: level 0 is the outer 7-cycle, the apex is at the center'},
      {label: '2-Insertions_3', G: fromFile(DATA.ins23), chi: 4, about: 'the DIMACS instance 2-Insertions_3, drawn by levels: it is isomorphic to M<sub>4</sub>(M<sub>4</sub>(K<sub>2</sub>)) (checked by computer); level 0 is the outer 9-cycle, the apex is at the center'}];
    const q = new URLSearchParams(location.search);
    const st = {ex: Math.min(4, Math.max(0, +(q.get('ex') ?? 1) || 0)), R: q.get('r') === '2' ? 2 : 6, step: 0, run: null};
    const step0 = Math.max(0, +(q.get('step') || 0) || 0);
    const svg = $('gmRunSvg');
    segButtons($('gmEx'), EXS, st.ex, i => { st.ex = i; st.step = 0; compute(); });
    segButtons($('gmMaxR'), [{label: 'Steps with r ≤ 2'}, {label: 'Steps with r ≤ 6'}], st.R === 6 ? 1 : 0, i => { st.R = i ? 6 : 2; st.step = 0; compute(); });
    $('gmPrev').addEventListener('click', () => { if (st.step > 0) { st.step--; draw(); } });
    $('gmNext').addEventListener('click', () => { if (st.step < st.run.rounds.length) { st.step++; draw(); } });
    function compute() {
      const ex = EXS[st.ex];
      if (!ex.runs) ex.runs = {};
      if (!ex.runs[st.R]) ex.runs[st.R] = GM.runFrom(ex.G, GM.maxCliques(ex.G)[0], st.R, 20000);
      st.run = ex.runs[st.R]; draw();
    }
    const vn = v => sub('v', v + 1);
    function draw() {
      const ex = EXS[st.ex], G = ex.G, run = st.run, s = st.step;
      svg.innerHTML = '';
      const P = G.P;
      const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
      const pad = 26, minX = Math.min(...xs) - pad, minY = Math.min(...ys) - pad;
      svg.setAttribute('viewBox', `${minX} ${minY} ${Math.max(...xs) - minX + pad} ${Math.max(...ys) - minY + pad}`);
      // state: H before the shown round, and the roles of the round
      const rd = s > 0 ? run.rounds[s - 1] : null;
      const key = (a, b) => a < b ? a + ',' + b : b + ',' + a;
      const Hedges = new Set(); const Hverts = new Set(run.clique);
      for (let a = 0; a < run.clique.length; a++) for (let b = a + 1; b < run.clique.length; b++) Hedges.add(key(run.clique[a], run.clique[b]));
      for (let k = 0; k < s - 1; k++) { const q = run.rounds[k]; q.added.forEach(([a, b]) => Hedges.add(key(a, b))); q.f.flat().concat([q.w]).forEach(v => Hverts.add(v)); }
      const role = new Map(); // vertex -> list of roles in the shown round
      const addRole = (v, r) => { if (!role.has(v)) role.set(v, []); role.get(v).push(r); };
      const addLvl = new Map();
      if (rd) {
        rd.f.forEach((lvl, i) => { if (i > 0) lvl.forEach(v => addRole(v, i)); });
        addRole(rd.w, 'w');
        for (const [a, b] of rd.added) addLvl.set(key(a, b), 0);
        // level of each added edge: (f_i(u), f_{i+1}(v)) gets i + 1, apex edges get 'w'
        const idx = new Map(rd.S.map((v, j) => [v, j]));
        const EH = [...Hedges].map(k => k.split(',').map(Number));
        for (const [a, b] of EH) for (const [u, v] of [[a, b], [b, a]]) { const ju = idx.get(u), jv = idx.get(v); for (let i = 0; i + 1 < rd.r; i++) { const k = key(rd.f[i][ju], rd.f[i + 1][jv]); if (addLvl.get(k) === 0) addLvl.set(k, i + 1); } }
        for (let j = 0; j < rd.S.length; j++) { const k = key(rd.w, rd.f[rd.r - 1][j]); if (addLvl.get(k) === 0) addLvl.set(k, 'w'); }
      }
      const ge = el('g', {}, svg);
      for (const [a, b] of G.E) {
        const k = key(a, b), [xa, ya] = P[a], [xb, yb] = P[b];
        let cls = 'gr-e', stroke = null;
        if (Hedges.has(k)) cls += ' gr-h';
        else if (addLvl.has(k)) { const l = addLvl.get(k); cls += ' gr-n'; stroke = l === 'w' ? RED : LVL[l]; }
        const ln = el('line', {x1: xa, y1: ya, x2: xb, y2: yb, class: cls}, ge);
        if (stroke) ln.style.stroke = stroke;
      }
      const gv = el('g', {}, svg);
      for (let v = 0; v < G.n; v++) {
        const g = el('g', {class: 'gr-v', 'data-v': v}, gv), [x, y] = P[v];
        const rs = role.get(v) || [];
        let fill = 'var(--paper)', tc = 'var(--ink)';
        if (rs.includes('w')) { fill = RED; tc = '#fff'; }
        else if (rs.length) { fill = LVL[Math.max(...rs)]; tc = '#fff'; }
        else if (Hverts.has(v) && (s > 0 || run.clique.includes(v))) { fill = LVL[0]; tc = '#fff'; }
        const rr = G.n > 30 ? 10.5 : 13;
        el('circle', {cx: x, cy: y, r: rr, fill}, g);
        const t = el('text', {x, y: y + (G.n > 30 ? 3.5 : 4.5), style: 'fill:' + tc, class: G.n > 30 ? 'sm' : ''}, g); t.textContent = String(v + 1);
        const ti = el('title', {}, g);
        ti.textContent = 'v' + (v + 1) + (Hverts.has(v) && s > 0 ? ', in H' : '') + rs.map(r => r === 'w' ? ', apex w' : `, image at level ${r}`).join('');
      }
      // panel
      const bound = run.clique.length + s;
      $('gmBound').innerHTML = `χ(G) ≥ ${bound}`;
      $('gmStep').textContent = s === 0 ? 'Start' : `Step ${s} of ${run.rounds.length}`;
      $('gmPrev').disabled = s === 0; $('gmNext').disabled = s === run.rounds.length;
      let html = '';
      if (s === 0) {
        html += `<p>Start from the clique {${run.clique.map(vn).join(', ')}}: H is this clique, T = K<sub>${run.clique.length}</sub>, and χ(G) ≥ ${run.clique.length}.</p>`;
        if (!run.rounds.length) html += `<p class="gm-warn">No extension step with r ≤ ${st.R} was found: the bound stays at ${bound}.` + (st.R === 2 ? ' Allow longer paths (r ≤ 6) to continue.' : '') + '</p>';
        else html += `<p>Press <b>Next</b> to apply the first extension step.</p>`;
      } else {
        html += `<p>Extension step with <b>r = ${rd.r}</b> and apex <b>${vn(rd.w)}</b>. Each row is a vertex u of H and its images f<sub>1</sub>(u), …, f<sub>${rd.r - 1}</sub>(u); every edge uv of H gives the edges f<sub>i−1</sub>(u) f<sub>i</sub>(v), and the apex is adjacent to every f<sub>${rd.r - 1}</sub>(u).</p>`;
        html += '<div class="gm-tw"><table class="gm-t pc-pi"><thead><tr><th>u</th>' + Array.from({length: rd.r - 1}, (_, i) => `<th><span class="gm-dot" style="background:${LVL[i + 1]}"></span>f<sub>${i + 1}</sub>(u)</th>`).join('') + '</tr></thead><tbody>';
        rd.S.forEach((u, j) => { html += `<tr data-j="${j}"><td>${vn(u)}</td>` + Array.from({length: rd.r - 1}, (_, i) => `<td>${vn(rd.f[i + 1][j])}</td>`).join('') + '</tr>'; });
        html += '</tbody></table></div>';
        html += `<p>The image of M<sub>${rd.r}</sub>(T) is in G, so χ(G) ≥ χ(T) + 1 = ${bound}.` + (s === run.rounds.length ? ` No further step with r ≤ ${st.R} was found.` : '') + '</p>';
      }
      if (s === run.rounds.length && run.rounds.length) html += `<p class="gm-ok">Bound ${bound}` + (bound === ex.chi ? ` = χ(G): the bound is tight.` : `; χ(G) = ${ex.chi}.`) + '</p>';
      $('gmPanel').innerHTML = html;
      $('gmRunSize').textContent = `${G.n} vertices · ${G.E.length} edges · chromatic number ${ex.chi}`;
      $('gmRunCap').innerHTML = `The graph G is ${ex.about}. Black: the subgraph H found so far; colored: the images of the levels of the current step and the edges it adds (one color per level); red: the apex. Point at a row of the table to follow one vertex through the levels.`;
      // hover a row: highlight u, its images and the apex
      $('gmPanel').querySelectorAll('tr[data-j]').forEach(tr => {
        tr.addEventListener('mouseenter', () => { const j = +tr.dataset.j; const on = new Set(rd.f.map(l => l[j]).concat([rd.w])); svg.classList.add('dim'); gv.querySelectorAll('.gr-v').forEach(g => g.classList.toggle('on', on.has(+g.dataset.v))); });
        tr.addEventListener('mouseleave', () => { svg.classList.remove('dim'); gv.querySelectorAll('.gr-v').forEach(g => g.classList.remove('on')); });
      });
    }
    compute();
    if (step0) { st.step = Math.min(step0, st.run.rounds.length); draw(); }
  })();
})();
