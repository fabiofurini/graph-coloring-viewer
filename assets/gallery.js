// Gallery: one card per family of DIMACS instances; a family opens on its instances, and the search lists instances by name.
(async () => {
  const [gal, thumbs] = await Promise.all([fetch('gallery.json', {cache: 'no-cache'}).then(r => r.json()), fetch('assets/thumbs.json', {cache: 'no-cache'}).then(r => r.json())]);
  const grid = document.getElementById('cards'), q = document.getElementById('q'), count = document.getElementById('count'), back = document.getElementById('famBack');
  const ok = gal.filter(g => g.coloring), pend = gal.filter(g => !g.coloring);
  const fmt = x => Number(x).toLocaleString('en-US');
  const range = (a, b) => a === b ? fmt(a) : `${fmt(a)}–${fmt(b)}`;
  const fams = [...new Set(ok.map(g => g.family))].map(f => {
    const xs = ok.filter(g => g.family === f).sort((a, b) => a.n - b.n || a.name.localeCompare(b.name));
    return {f, xs, rep: xs[0]};
  }).sort((a, b) => b.xs.length - a.xs.length || a.f.localeCompare(b.f));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const c = e.target.querySelector('canvas'); drawThumb(c, thumbs[c.dataset.g]); io.unobserve(e.target); } }), {rootMargin: '300px'});
  const card = (href, title, right, bottom, thumb, label) => {
    const a = document.createElement('a'); a.className = 'card'; a.href = href; a.setAttribute('aria-label', label);
    a.innerHTML = `<div class="card-top"><strong></strong><span>${right}</span></div><canvas aria-hidden="true"></canvas><div class="card-bottom"><span>${bottom}</span><span>→</span></div>`;
    a.querySelector('strong').textContent = title; a.querySelector('canvas').dataset.g = thumb;
    grid.appendChild(a); io.observe(a); return a;
  };
  const instCard = g => card('viewer.html?instance=' + encodeURIComponent(g.name), g.name, `χ(G) = ${g.chi}`, `${fmt(g.n)} vertices · ${fmt(g.m)} edges`, g.name, `${g.name}: ${g.n} vertices, chromatic number ${g.chi}. Open in the viewer`);
  const show = () => {
    const s = q.value.trim().toLowerCase(), f = decodeURIComponent((location.hash.match(/^#family=(.+)$/) || [])[1] || '');
    const fam = fams.find(x => x.f === f);
    grid.replaceChildren(); io.disconnect();
    if (s) {
      const xs = ok.filter(g => g.name.toLowerCase().includes(s)).sort((a, b) => a.name.localeCompare(b.name));
      xs.forEach(instCard); back.hidden = true;
      count.textContent = `${xs.length} of ${ok.length} colorings match “${q.value.trim()}”`;
    } else if (fam) {
      fam.xs.forEach(instCard); back.hidden = false;
      count.textContent = `${fam.f}: ${fam.xs.length} coloring${fam.xs.length > 1 ? 's' : ''}`;
    } else {
      for (const x of fams) {
        const ns = x.xs.map(g => g.n), cs = x.xs.map(g => g.chi), k = x.xs.length;
        card('#family=' + encodeURIComponent(x.f), x.f, `${k} instance${k > 1 ? 's' : ''}`, `${range(Math.min(...ns), Math.max(...ns))} vertices · χ(G) = ${range(Math.min(...cs), Math.max(...cs))}`, x.rep.name, `Family ${x.f}: ${k} colorings. Show the instances`);
      }
      back.hidden = true;
      count.textContent = `${ok.length} colorings in ${fams.length} families`;
    }
  };
  q.oninput = show; addEventListener('hashchange', () => { q.value = ''; show(); window.scrollTo({top: grid.closest('section').offsetTop - 90}); });
  show();
  const dl = document.getElementById('dlRows'); document.getElementById('nDl').textContent = ok.length;
  for (const g of [...ok].sort((a, b) => a.name.localeCompare(b.name))) {
    const tr = document.createElement('tr'), e = encodeURIComponent(g.name);
    tr.innerHTML = `<td><a class="inline" href="viewer.html?instance=${e}"></a></td><td>${g.family}</td><td class="num">${fmt(g.n)}</td><td class="num">${fmt(g.m)}</td><td class="num">${g.chi}</td><td><a class="inline" href="colorings/${e}.sol" download>${g.name}.sol</a></td><td><a class="inline" href="instances/${e}.col" download>${g.name}.col</a></td>`;
    tr.querySelector('td a').textContent = g.name; dl.appendChild(tr);
  }
  const tb = document.getElementById('pending');
  if (tb) for (const g of pend.sort((a, b) => a.name.localeCompare(b.name))) { const tr = document.createElement('tr'); tr.innerHTML = `<td></td><td>${g.family}</td><td class="num">${fmt(g.n)}</td><td class="num">${fmt(g.m)}</td><td class="num">${g.chi}</td>`; tr.firstChild.textContent = g.name; tb.appendChild(tr); }
})();
