// Shared by all pages: mobile menu and the palette of the color classes.
(() => {
  const b = document.querySelector('.menu-toggle'), nav = document.querySelector('.site-header nav');
  if (b && nav) b.addEventListener('click', () => { const o = nav.classList.toggle('open'); b.setAttribute('aria-expanded', o); });
})();
const PALETTE = ['#416b91', '#c08a2e', '#3a6651', '#8e5a9e', '#c2653f', '#2f8a8f', '#7b7f2a', '#b0577a', '#4f5d75', '#9c7a4c', '#5f9a64', '#6d4f9c'];
function palette(k){
  const out = [];
  for (let i = 0; i < k; i++) out.push(k <= PALETTE.length ? PALETTE[i] : `hsl(${(i * 137.508) % 360} ${30 + (i % 3) * 9}% ${38 + (i % 4) * 8}%)`);
  return out;
}
// Thumbnail of a coloring: vertices on a circle grouped by color class, a sample of the edges as chords.
function drawThumb(canvas, t){
  if (!t) return;
  const dpr = window.devicePixelRatio || 1, S = canvas.clientWidth || 220;
  canvas.width = S * dpr; canvas.height = S * dpr;
  const g = canvas.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const n = t.n, R = S * 0.42, c = S / 2, cols = palette(t.sizes.length);
  const ang = i => -Math.PI / 2 + 2 * Math.PI * (i + 0.5) / n;
  g.strokeStyle = '#222923'; g.lineWidth = 0.6; g.globalAlpha = Math.min(0.5, Math.max(0.06, 9 / Math.sqrt(t.edges.length + 1)));
  g.beginPath();
  for (const [a, b] of t.edges) { g.moveTo(c + R * Math.cos(ang(a)), c + R * Math.sin(ang(a))); g.quadraticCurveTo(c, c, c + R * Math.cos(ang(b)), c + R * Math.sin(ang(b))); }
  g.stroke(); g.globalAlpha = 1;
  let p = 0;
  t.sizes.forEach((s, k) => {
    g.strokeStyle = cols[k]; g.lineWidth = n > 120 ? 7 : 5; g.lineCap = 'butt';
    const e = Math.min(0.01, 0.4 * Math.PI / n); g.beginPath(); g.arc(c, c, R + 7, ang(p) - Math.PI / n + e, ang(p + s - 1) + Math.PI / n - e); g.stroke();
    p += s;
  });
  if (n <= 160) {
    const r = n <= 40 ? 3.6 : n <= 90 ? 2.6 : 1.8; p = 0;
    t.sizes.forEach((s, k) => { g.fillStyle = cols[k]; for (let j = 0; j < s; j++, p++) { g.beginPath(); g.arc(c + R * Math.cos(ang(p)), c + R * Math.sin(ang(p)), r, 0, 7); g.fill(); } });
  }
}
// Method pages: on narrow screens, scroll the method navigation so that the current page is visible.
(() => {
  const cur = document.querySelector('.mnav a[aria-current=page]'); if (!cur) return;
  const bar = cur.parentElement; bar.scrollLeft = Math.max(0, cur.offsetLeft - bar.clientWidth / 2 + cur.offsetWidth / 2);
})();
