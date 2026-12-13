// Coloring viewer: parses a DIMACS graph and a coloring, checks every edge, draws the graph or the matrix by color class.
{
const EX_GRAPH = "c FILE: myciel4.col\nc SOURCE: Michael Trick (trick@cmu.edu)\nc DESCRIPTION: Graph based on Mycielski transformation. \nc              Triangle free (clique number 2) but increasing\nc              coloring number\np edge 23 71\ne 1 2\ne 1 4\ne 1 7\ne 1 9\ne 1 13\ne 1 15\ne 1 18\ne 1 20\ne 2 3\ne 2 6\ne 2 8\ne 2 12\ne 2 14\ne 2 17\ne 2 19\ne 3 5\ne 3 7\ne 3 10\ne 3 13\ne 3 16\ne 3 18\ne 3 21\ne 4 5\ne 4 6\ne 4 10\ne 4 12\ne 4 16\ne 4 17\ne 4 21\ne 5 8\ne 5 9\ne 5 14\ne 5 15\ne 5 19\ne 5 20\ne 6 11\ne 6 13\ne 6 15\ne 6 22\ne 7 11\ne 7 12\ne 7 14\ne 7 22\ne 8 11\ne 8 13\ne 8 16\ne 8 22\ne 9 11\ne 9 12\ne 9 16\ne 9 22\ne 10 11\ne 10 14\ne 10 15\ne 10 22\ne 11 17\ne 11 18\ne 11 19\ne 11 20\ne 11 21\ne 12 23\ne 13 23\ne 14 23\ne 15 23\ne 16 23\ne 17 23\ne 18 23\ne 19 23\ne 20 23\ne 21 23\ne 22 23\n";
const EX_SOL = "1 3\n2 2\n3 3\n4 2\n5 4\n6 1\n7 1\n8 1\n9 1\n10 1\n11 2\n12 3\n13 2\n14 3\n15 2\n16 4\n17 3\n18 4\n19 3\n20 5\n21 4\n22 2\n23 1\n";
const $ = id => document.getElementById(id);
const cv = $('cv'), fig = $('fig'), tip = $('tip');
const st = {n:0, eu:null, ev:null, name:'', solName:'', solText:'', color:null, k:0, classes:[], conflicts:[], uncolored:0, bad:0, view:'graph', edges:true, hi:-1, x:null, y:null, rank:null, start:null};

function parseGraph(text){
  let n = 0; const us = [], vs = [];
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim().split(/\s+/);
    if (t[0] === 'p') n = parseInt(t[2]);
    else if (t[0] === 'e') { const a = parseInt(t[1]) - 1, b = parseInt(t[2]) - 1; if (a !== b) { us.push(Math.min(a, b)); vs.push(Math.max(a, b)); } }
  }
  if (!(n > 0)) throw new Error('no "p edge n m" line');
  const keys = new Float64Array(us.length);
  for (let i = 0; i < us.length; i++) { if (vs[i] >= n || us[i] < 0) throw new Error('edge with vertex out of range'); keys[i] = us[i] * n + vs[i]; }
  keys.sort();
  let m = 0; for (let i = 0; i < keys.length; i++) if (i === 0 || keys[i] !== keys[i - 1]) keys[m++] = keys[i];
  const eu = new Int32Array(m), ev = new Int32Array(m);
  for (let i = 0; i < m; i++) { eu[i] = Math.floor(keys[i] / n); ev[i] = keys[i] - eu[i] * n; }
  const deg = new Int32Array(n); for (let i = 0; i < m; i++) { deg[eu[i]]++; deg[ev[i]]++; }
  return {n, eu, ev, deg};
}

function parseColoring(text, n, base){
  const color = new Int32Array(n).fill(-1); let bad = 0, twice = 0;
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l && !/^[a-zA-Z#%]/.test(l));
  let entries = [];                                        // [vertex, label]
  if (lines.some(l => l.includes('['))) {
    let c = 0;
    for (const g of text.matchAll(/\[([^\]]*)\]/g)) { for (const v of g[1].split(/[\s,]+/).filter(Boolean)) entries.push([parseInt(v), c]); c++; }
  } else if (lines.every(l => l.split(/\s+/).length === 1)) {
    lines.forEach((l, i) => entries.push([i + 1, parseInt(l)])); base = '1';
  } else {
    for (const l of lines) { const t = l.split(/[\s,:]+/); if (t.length >= 2) entries.push([parseInt(t[0]), parseInt(t[1])]); }
  }
  entries = entries.filter(e => Number.isFinite(e[0]) && Number.isFinite(e[1]));
  if (base === 'auto') base = entries.some(e => e[0] === 0) ? '0' : '1';
  const off = base === '0' ? 0 : 1;
  const labels = [...new Set(entries.map(e => e[1]))].sort((a, b) => a - b);
  const idx = new Map(labels.map((l, i) => [l, i]));
  for (const [v, l] of entries) {
    const i = v - off;
    if (i < 0 || i >= n) { bad++; continue; }
    if (color[i] >= 0 && color[i] !== idx.get(l)) twice++;
    color[i] = idx.get(l);
  }
  return {color, k: labels.length, labels, bad: bad + twice, base};
}


function analyse(){
  const {n, eu, ev, color} = st;
  st.conflicts = []; st.uncolored = 0; st.classes = []; st.inv = null;
  if (!color) return;
  for (let v = 0; v < n; v++) if (color[v] < 0) st.uncolored++;
  for (let i = 0; i < eu.length; i++) if (color[eu[i]] >= 0 && color[eu[i]] === color[ev[i]]) st.conflicts.push(i);
  const cls = Array.from({length: st.k}, () => ({size: 0, clash: 0}));
  for (let v = 0; v < n; v++) if (color[v] >= 0) cls[color[v]].size++;
  for (const i of st.conflicts) cls[color[eu[i]]].clash++;
  st.classes = cls;
  // order by class: rank[v] = position in the matrix
  const order = [...Array(n).keys()].sort((a, b) => ((color[a] < 0 ? 1e9 : color[a]) - (color[b] < 0 ? 1e9 : color[b])) || a - b);
  st.rank = new Int32Array(n); order.forEach((v, p) => st.rank[v] = p);
  st.start = []; let p = 0; for (const c of cls) { st.start.push(p); p += c.size; }
}

function layout(){
  const {n, eu, ev, color} = st;
  const x = new Float64Array(n), y = new Float64Array(n);
  let s = 20261202; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  if (n <= 500 || !color) {
    for (let i = 0; i < n; i++) { x[i] = rnd(); y[i] = rnd(); }
    if (n <= 1500) {
      const k = Math.sqrt(1 / n), dx = new Float64Array(n), dy = new Float64Array(n); let t = 0.1;
      const iters = n <= 200 ? 400 : 200;
      for (let it = 0; it < iters; it++) {
        dx.fill(0); dy.fill(0);
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const ax = x[i] - x[j], ay = y[i] - y[j], d2 = Math.max(ax * ax + ay * ay, 1e-6), f = k * k / d2;
          dx[i] += ax * f; dy[i] += ay * f; dx[j] -= ax * f; dy[j] -= ay * f;
        }
        for (let e = 0; e < eu.length; e++) {
          const u = eu[e], v = ev[e], ax = x[u] - x[v], ay = y[u] - y[v], f = Math.sqrt(ax * ax + ay * ay) / k;
          dx[u] -= ax * f; dy[u] -= ay * f; dx[v] += ax * f; dy[v] += ay * f;
        }
        for (let i = 0; i < n; i++) {
          dx[i] += (0.5 - x[i]) * k * 2; dy[i] += (0.5 - y[i]) * k * 2;
          const l = Math.hypot(dx[i], dy[i]) || 1, mv = Math.min(l, t) / l;
          x[i] += dx[i] * mv; y[i] += dy[i] * mv;
        }
        t *= 0.985;
      }
    }
  } else {
    // large graphs: each class is a disc, the discs on a sunflower spiral
    const k = st.k, total = n;
    const cr = st.classes.map(c => Math.sqrt(c.size / total));
    const cx = [], cy = [];
    for (let c = 0; c < k; c++) { const a = c * 2.39996, r = Math.sqrt((c + 0.5) / k); cx.push(0.5 + 0.5 * r * Math.cos(a)); cy.push(0.5 + 0.5 * r * Math.sin(a)); }
    const seen = new Int32Array(k);
    for (let v = 0; v < n; v++) {
      const c = color[v];
      if (c < 0) { x[v] = rnd(); y[v] = rnd(); continue; }
      const j = seen[c]++, a = j * 2.39996, r = cr[c] * 0.45 * Math.sqrt((j + 0.5) / st.classes[c].size);
      x[v] = cx[c] + r * Math.cos(a); y[v] = cy[c] + r * Math.sin(a);
    }
  }
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++) { x0 = Math.min(x0, x[i]); x1 = Math.max(x1, x[i]); y0 = Math.min(y0, y[i]); y1 = Math.max(y1, y[i]); }
  for (let i = 0; i < n; i++) { x[i] = (x[i] - x0) / ((x1 - x0) || 1); y[i] = (y[i] - y0) / ((y1 - y0) || 1); }
  st.x = x; st.y = y;
}

let cols = [], css = {};
function draw(){
  const W = fig.clientWidth, H = fig.clientHeight, dpr = window.devicePixelRatio || 1;
  cv.width = W * dpr; cv.height = H * dpr;
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const cs = getComputedStyle(document.body);
  const rs = getComputedStyle(document.documentElement); css = {ink: cs.color, red: rs.getPropertyValue('--red').trim(), mute: rs.getPropertyValue('--muted').trim(), line: rs.getPropertyValue('--line').trim(), edge: '#9d9a8c'};
  if (!st.n) return;
  if (st.view === 'matrix' && st.color) drawMatrix(g, W, H); else drawGraph(g, W, H);
}

function drawGraph(g, W, H){
  const {n, eu, ev, color, x, y, hi} = st, M = 22, m = eu.length;
  const px = i => M + x[i] * (W - 2 * M), py = i => M + y[i] * (H - 2 * M);
  if (st.edges && m) {
    const step = Math.max(1, Math.floor(m / 300000));
    g.strokeStyle = css.edge; g.lineWidth = 1;
    g.globalAlpha = hi >= 0 ? 0.08 : Math.min(0.45, Math.max(0.03, 40 / Math.sqrt(m)));
    g.beginPath();
    for (let e = 0; e < m; e += step) { g.moveTo(px(eu[e]), py(eu[e])); g.lineTo(px(ev[e]), py(ev[e])); }
    g.stroke();
    if (hi >= 0) {
      g.globalAlpha = 0.35; g.beginPath();
      for (let e = 0; e < m; e++) if (color && (color[eu[e]] === hi || color[ev[e]] === hi)) { g.moveTo(px(eu[e]), py(eu[e])); g.lineTo(px(ev[e]), py(ev[e])); }
      g.stroke();
    }
    $('hint').textContent = step > 1 ? `Showing 1 edge in ${step}` : '';
  } else $('hint').textContent = '';
  g.globalAlpha = 1;
  g.strokeStyle = css.red; g.lineWidth = 3; g.beginPath();
  for (const e of st.conflicts) { g.moveTo(px(eu[e]), py(eu[e])); g.lineTo(px(ev[e]), py(ev[e])); }
  g.stroke();
  const r = n <= 60 ? 9 : n <= 250 ? 6 : n <= 1500 ? 4 : 2.2;
  for (let v = 0; v < n; v++) {
    const c = color ? color[v] : -2;
    g.globalAlpha = hi >= 0 && c !== hi ? 0.15 : 1;
    g.beginPath(); g.arc(px(v), py(v), r, 0, 7);
    if (c >= 0) { g.fillStyle = cols[c]; g.fill(); if (r > 3) { g.lineWidth = 1; g.strokeStyle = css.ink; g.stroke(); } }
    else if (c === -1) { g.lineWidth = 2; g.strokeStyle = css.red; g.stroke(); }
    else { g.fillStyle = css.mute; g.fill(); }
  }
  g.globalAlpha = 1;
}

function drawMatrix(g, W, H){
  const {n, eu, ev, rank, start, classes, color} = st, strip = 10;
  const S = Math.floor(Math.min(W, H) - 2 * 14 - strip), ox = Math.floor((W - S - strip) / 2) + strip, oy = Math.floor((H - S - strip) / 2) + strip;
  const sc = S / n;
  classes.forEach((c, i) => {
    if (!c.size) return;
    const a = start[i] * sc, b = c.size * sc;
    g.fillStyle = cols[i]; g.globalAlpha = st.hi >= 0 && st.hi !== i ? 0.12 : 0.35; g.fillRect(ox + a, oy + a, b, b);
    g.globalAlpha = 1; g.fillRect(ox + a, oy - strip, b, strip - 2); g.fillRect(ox - strip, oy + a, strip - 2, b);
  });
  const P = Math.max(1, Math.min(Math.floor(S * (window.devicePixelRatio || 1)), 2400));
  const off = document.createElement('canvas'); off.width = P; off.height = P;
  const og = off.getContext('2d'), img = og.createImageData(P, P), d = img.data;
  const ink = (css.ink.match(/\d+/g) || [17, 17, 17]).map(Number), red = [153, 45, 67];
  const put = (a, b, rgb) => {
    const x0 = Math.floor(a * P / n), x1 = Math.max(x0 + 1, Math.floor((a + 1) * P / n));
    const y0 = Math.floor(b * P / n), y1 = Math.max(y0 + 1, Math.floor((b + 1) * P / n));
    for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) { const o = (yy * P + xx) * 4; if (d[o] === red[0] && d[o + 1] === red[1] && d[o + 3] === 255) continue; d[o] = rgb[0]; d[o + 1] = rgb[1]; d[o + 2] = rgb[2]; d[o + 3] = rgb === red ? 255 : 210; }
  };
  const isC = new Uint8Array(eu.length); for (const e of st.conflicts) isC[e] = 1;
  for (let e = 0; e < eu.length; e++) if (!isC[e]) { put(rank[eu[e]], rank[ev[e]], ink); put(rank[ev[e]], rank[eu[e]], ink); }
  for (const e of st.conflicts) { put(rank[eu[e]], rank[ev[e]], red); put(rank[ev[e]], rank[eu[e]], red); }
  og.putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true; g.drawImage(off, ox, oy, S, S);
  g.strokeStyle = css.line; g.lineWidth = 1; g.strokeRect(ox - 0.5, oy - 0.5, S + 1, S + 1);
  st.mat = {ox, oy, S};
  $('hint').textContent = 'Squares on the diagonal: color classes. A dot inside one is a conflict.';
}

function setText(){
  const f = [['Vertices', st.n], ['Edges', st.eu ? st.eu.length : 0]];
  if (st.color) f.push(['Colors', st.k], ['Conflicts', st.conflicts.length + st.uncolored + st.bad]);
  $('dlRow').hidden = !st.color;
  $('figs').innerHTML = f.map(([l, v], i) => `<div class="${i === 3 && v ? 'bad' : ''}"><b>${Number(v).toLocaleString('en-US')}</b><span>${l}</span></div>`).join('');
  const vd = $('verdict');
  if (!st.n) { vd.className = 'status wait'; vd.textContent = 'No graph loaded'; }
  else if (!st.color) { vd.className = 'status wait'; vd.textContent = 'No coloring loaded: the graph is drawn in grey'; }
  else if (!st.conflicts.length && !st.uncolored && !st.bad) { vd.className = 'status'; vd.textContent = `Proper coloring with ${st.k} color${st.k === 1 ? '' : 's'}: every edge checked in your browser`; }
  else {
    const p = [];
    if (st.conflicts.length) p.push(`${st.conflicts.length} edge${st.conflicts.length > 1 ? 's' : ''} with both ends of one color`);
    if (st.uncolored) p.push(`${st.uncolored} uncolored vert${st.uncolored > 1 ? 'ices' : 'ex'}`);
    if (st.bad) p.push(`${st.bad} invalid or repeated entr${st.bad > 1 ? 'ies' : 'y'}`);
    vd.className = 'status bad'; vd.textContent = 'Not a proper coloring: ' + p.join(', ');
  }
  $('names').textContent = st.info || [st.name, st.solName].filter(Boolean).join(' with ');
  const big = Math.max(1, ...st.classes.map(c => c.size));
  const box = $('classes'); box.innerHTML = '';
  st.classes.forEach((c, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cls' + (st.hi === i ? ' on' : '');
    b.innerHTML = `<span class="sw"></span><span><span class="t"></span><span class="meter"><i></i></span></span><span class="n"></span>`;
    b.querySelector('.sw').style.background = cols[i];
    b.querySelector('.t').textContent = `Color ${st.labels[i]}`;
    if (c.clash) { const x = document.createElement('span'); x.className = 'x'; x.textContent = ` ${c.clash} conflict${c.clash > 1 ? 's' : ''}`; b.querySelector('.t').after(x); }
    b.querySelector('i').style.width = (100 * c.size / big) + '%';
    b.querySelector('.n').textContent = c.size + (c.size === 1 ? ' vertex' : ' vertices');
    b.onclick = () => { st.hi = st.hi === i ? -1 : i; setText(); draw(); };
    box.appendChild(b);
  });
  $('clsInfo').textContent = st.color ? `${st.k} color classes. Select one to highlight it.` : 'Load a coloring to see its classes.';
}

function load(graphText, name, solText, solName){
  try {
    if (graphText != null) { Object.assign(st, parseGraph(graphText)); st.name = name || 'graph'; st.color = null; st.solName = ''; st.solText = ''; st.hi = -1; st.info = ''; if (!st.fromGallery) { $('gal').value = ''; try { history.replaceState(null, '', location.pathname); } catch (e) {} } }
    if (solText != null) { st.solText = solText; st.solName = solName || 'coloring'; }
    if (st.n && st.solText) { const r = parseColoring(st.solText, st.n, $('base').value); st.color = r.color; st.k = r.k; st.labels = r.labels; st.bad = r.bad; }
    else { st.color = null; st.k = 0; st.labels = []; st.bad = 0; }
    cols = palette(st.k); analyse(); if (st.n) layout(); setText(); draw();
  } catch (e) { const vd = $('verdict'); vd.className = 'status bad'; vd.textContent = 'Cannot read the file: ' + e.message; }
}

const readFile = f => f.text().then(t => ({t, name: f.name}));
const isGraph = t => /^\s*p\s+(edge|col)\s/m.test(t);
$('fGraph').onchange = async e => { if (e.target.files[0]) { const r = await readFile(e.target.files[0]); load(r.t, r.name, null); } };
$('fSol').onchange = async e => { if (e.target.files[0]) { const r = await readFile(e.target.files[0]); load(null, null, r.t, r.name); } };
$('bEx').onclick = () => load(EX_GRAPH, 'myciel4.col', EX_SOL, 'an optimal coloring (chi = 5)');
$('bPaste').onclick = () => load($('tGraph').value, 'pasted graph', $('tSol').value.trim() ? $('tSol').value : null, 'pasted coloring');
$('base').onchange = () => load(null, null, st.solText || null, st.solName);
function downloadText(name, text){
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], {type: 'text/plain'})); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
}
// The coloring shown, as a .sol file: the site's own file for a solved instance, otherwise one line "v c" per vertex
// (both from 1, colors renumbered 1..k) after comment lines with the graph and the result of the check.
$('bDl').onclick = () => {
  if (!st.color) return;
  const inst = $('gal').value, base = (inst || st.name || 'graph').replace(/\.(col|clq|txt)$/i, '');
  if (inst && st.solName === inst + '.sol') return downloadText(inst + '.sol', st.solText);
  const bad = st.conflicts.length + st.uncolored + st.bad;
  const head = [`c graph ${st.name || 'graph'}, ${st.n} vertices, ${st.eu ? st.eu.length : 0} edges`,
    bad ? `c coloring with ${st.k} colors, NOT proper: ${st.conflicts.length} edges with both ends of one color, ${st.uncolored + st.bad} vertices uncolored or invalid`
        : `c proper coloring with ${st.k} colors, checked on every edge in the browser`,
    'c one line "v c" per vertex, both numbered from 1'];
  const body = []; for (let v = 0; v < st.n; v++) if (st.color[v] >= 0) body.push(`${v + 1} ${st.color[v] + 1}`);
  downloadText(base + '.sol', head.concat(body).join('\n') + '\n');
};
$('bCopy').onclick = async () => {
  if (!st.color) return;
  const off = $('base').value === '0' ? 0 : 1;
  const txt = Array.from(st.color, (c, v) => `${v + off} ${c >= 0 ? st.labels[c] : -1}`).join('\n');
  try { await navigator.clipboard.writeText(txt); $('bCopy').textContent = 'Copied'; } catch { $('bCopy').textContent = 'Copy refused'; }
  setTimeout(() => $('bCopy').textContent = 'Copy coloring', 1500);
};
const setView = v => { st.view = v; $('vGraph').setAttribute('aria-pressed', v === 'graph'); $('vMat').setAttribute('aria-pressed', v === 'matrix'); draw(); };
$('vGraph').onclick = () => setView('graph');
$('vMat').onclick = () => setView('matrix');
$('vEdges').onclick = () => { st.edges = !st.edges; $('vEdges').setAttribute('aria-pressed', st.edges); draw(); };

fig.addEventListener('dragover', e => { e.preventDefault(); fig.classList.add('over'); });
fig.addEventListener('dragleave', () => fig.classList.remove('over'));
fig.addEventListener('drop', async e => {
  e.preventDefault(); fig.classList.remove('over');
  const rs = await Promise.all([...e.dataTransfer.files].slice(0, 2).map(readFile));
  const gr = rs.find(r => isGraph(r.t)), so = rs.find(r => !isGraph(r.t));
  load(gr ? gr.t : null, gr ? gr.name : null, so ? so.t : null, so ? so.name : null);
});

cv.addEventListener('pointermove', e => {
  if (!st.n) return;
  const b = cv.getBoundingClientRect(), mx = e.clientX - b.left, my = e.clientY - b.top;
  let txt = '';
  if (st.view === 'matrix' && st.color && st.mat) {
    const {ox, oy, S} = st.mat, a = Math.floor((mx - ox) / S * st.n), c = Math.floor((my - oy) / S * st.n);
    if (a >= 0 && c >= 0 && a < st.n && c < st.n) {
      const inv = st.inv || (st.inv = (() => { const r = new Int32Array(st.n); st.rank.forEach((p, v) => r[p] = v); return r; })());
      const u = inv[c], v = inv[a], cl = w => st.color[w] >= 0 ? st.labels[st.color[w]] : 'none';
      txt = `vertex ${u + 1} (color ${cl(u)}), vertex ${v + 1} (color ${cl(v)})`;
    }
  } else {
    const W = fig.clientWidth, H = fig.clientHeight, M = 22;
    let best = -1, bd = 144;
    for (let v = 0; v < st.n; v++) { const dx = M + st.x[v] * (W - 2 * M) - mx, dy = M + st.y[v] * (H - 2 * M) - my, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = v; } }
    if (best >= 0) { txt = `vertex ${best + 1}, degree ${st.deg[best]}` + (st.color ? `, color ${st.color[best] >= 0 ? st.labels[st.color[best]] : 'none'}` : ''); }
  }
  tip.style.display = txt ? 'block' : 'none'; tip.textContent = txt;
  tip.style.left = Math.min(mx + 14, fig.clientWidth - tip.offsetWidth - 4) + 'px'; tip.style.top = (my + 14) + 'px';
});
cv.addEventListener('pointerleave', () => tip.style.display = 'none');
const ro = new ResizeObserver(() => draw()); ro.observe(fig);

async function fetchText(url, label){
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + ': HTTP ' + r.status);
  const reader = r.body.getReader(), parts = []; let got = 0;
  for (;;) {
    const {done, value} = await reader.read();
    if (done) break;
    parts.push(value); got += value.length;
    $('verdict').className = 'status wait'; $('verdict').textContent = `Loading ${label}: ${(got / 1048576).toFixed(1)} MB`;
  }
  return new TextDecoder().decode(await new Blob(parts).arrayBuffer());
}
let gallery = [];
async function openGallery(name){
  const it = gallery.find(g => g.name === name);
  if (!it) return;
  $('gal').value = name;
  try {
    const gt = await fetchText(`instances/${name}.col`, name + '.col'), stx = await fetchText(`colorings/${name}.sol`, name + '.sol');
    st.fromGallery = true; load(gt, name + '.col', stx, name + '.sol'); st.fromGallery = false;
    st.info = `${name} · chromatic number ${it.chi} · optimal coloring of BPCOL+`;
    setText();
    try { history.replaceState(null, '', '?instance=' + encodeURIComponent(name)); } catch (e) {}
  } catch (e) { const vd = $('verdict'); vd.className = 'status bad'; vd.textContent = 'Cannot load ' + name + ': ' + e.message; }
}
$('gal').onchange = e => { if (e.target.value) openGallery(e.target.value); };

(async () => {
  const q = new URLSearchParams(location.search), gp = q.get('graph'), sp = q.get('coloring');
  try {
    gallery = await (await fetch('gallery.json')).json();
    const fams = [...new Set(gallery.filter(g => g.coloring).map(g => g.family))].sort((a, b) => a.localeCompare(b));
    const sel = $('gal');
    for (const f of fams) {
      const og = document.createElement('optgroup'); og.label = f;
      for (const g of gallery.filter(x => x.family === f && x.coloring)) { const o = document.createElement('option'); o.value = g.name; o.textContent = `${g.name} (${g.n.toLocaleString('en-US')} vertices, \u03c7 = ${g.chi})`; og.appendChild(o); }
      sel.appendChild(og);
    }
  } catch (e) { $('gal').disabled = true; }
  const inst = q.get('instance');
  if (inst && gallery.some(g => g.name === inst && g.coloring)) return openGallery(inst);
  if (gp) {
    try {
      const gt = await (await fetch(gp)).text(), stx = sp ? await (await fetch(sp)).text() : null;
      return load(gt, gp.split('/').pop(), stx, sp ? sp.split('/').pop() : null);
    } catch (e) { /* fall back to the example */ }
  }
  openGallery('myciel5');
})();
}
