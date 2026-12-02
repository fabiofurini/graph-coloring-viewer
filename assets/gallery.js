// Gallery: one card per instance with a verified optimal coloring.
(async () => {
  const [gal, thumbs] = await Promise.all([fetch('gallery.json').then(r => r.json()), fetch('assets/thumbs.json').then(r => r.json())]);
  const grid = document.getElementById('cards'), fam = document.getElementById('family'), q = document.getElementById('q'), count = document.getElementById('count');
  const ok = gal.filter(g => g.coloring), pend = gal.filter(g => !g.coloring);
  const fams = [...new Set(ok.map(g => g.family))].sort((a, b) => a.localeCompare(b));
  for (const f of fams) { const o = document.createElement('option'); o.value = f; o.textContent = `${f} (${ok.filter(g => g.family === f).length})`; fam.appendChild(o); }
  const fmt = x => Number(x).toLocaleString('en-US');
  const cards = ok.map(g => {
    const a = document.createElement('a'); a.className = 'card'; a.href = 'viewer.html?instance=' + encodeURIComponent(g.name);
    a.dataset.family = g.family; a.dataset.name = g.name.toLowerCase();
    a.innerHTML = `<div class="card-top"><strong></strong><span>χ = ${g.chi}</span></div><canvas aria-hidden="true"></canvas><div class="card-bottom"><span>${fmt(g.n)} vertices · ${fmt(g.m)} edges</span><span>→</span></div>`;
    a.querySelector('strong').textContent = g.name;
    a.setAttribute('aria-label', `${g.name}: ${g.n} vertices, chromatic number ${g.chi}. Open in the viewer`);
    grid.appendChild(a); return a;
  });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const a = e.target; drawThumb(a.querySelector('canvas'), thumbs[gal.find(g => g.name === a.querySelector('strong').textContent).name]); io.unobserve(a); } }), {rootMargin: '300px'});
  cards.forEach(c => io.observe(c));
  const apply = () => {
    const f = fam.value, s = q.value.trim().toLowerCase(); let k = 0;
    cards.forEach(c => { const on = (!f || c.dataset.family === f) && (!s || c.dataset.name.includes(s)); c.hidden = !on; k += on; });
    count.textContent = `${k} of ${cards.length} colorings`;
  };
  fam.onchange = apply; q.oninput = apply; apply();
  const tb = document.getElementById('pending');
  for (const g of pend.sort((a, b) => a.name.localeCompare(b.name))) { const tr = document.createElement('tr'); tr.innerHTML = `<td></td><td>${g.family}</td><td class="num">${fmt(g.n)}</td><td class="num">${fmt(g.m)}</td><td class="num">${g.chi}</td>`; tr.firstChild.textContent = g.name; tb.appendChild(tr); }
})();
