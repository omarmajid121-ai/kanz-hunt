const NTFY = 'https://ntfy.sh/shi-kanz-d4-b8w3n5k1rv';
const STATIONS = ['ابحث', 'صوّر', 'ترجم', 'لخّص', 'صمّم', 'أرسل', 'اعرض'];
const PTS = [10, 10, 10, 15, 25, 10, 20];
const TEAM_COLORS = { 1: '#19B5A5', 2: '#FF6B5E', 3: '#8E7CFF', 4: '#FFC83D' };
const score = (s) => PTS.slice(0, Math.max(0, s)).reduce((a, b) => a + b, 0);
function fmt(ms) { ms = Math.max(0, ms); const s = Math.floor(ms / 1000), m = Math.floor(s / 60); return String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
/* reads the relay: who holds each paper since the last board reset. Resolves null if the relay cannot be reached. */
function fetchOwners(ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), ms || 3000);
    try {
      fetch(NTFY + '/json?poll=1&since=5h').then((r) => r.text()).then((txt) => {
        const msgs = [];
        txt.split('\n').forEach((ln) => { try { const o = JSON.parse(ln); if (o.event === 'message') msgs.push(JSON.parse(o.message)); } catch (e) {} });
        msgs.sort((a, b) => (a.ts || 0) - (b.ts || 0));
        let own = {};
        msgs.forEach((m) => {
          if (m.k === 'kanz-reset') own = {};
          else if (m.k === 'kanz' && m.t >= 1 && m.t <= 4) {
            if (m.rel) { if (own[m.t] && own[m.t].d === m.d) delete own[m.t]; }
            else if (!own[m.t]) own[m.t] = { d: m.d, n: m.n };
          }
        });
        clearTimeout(timer); resolve(own);
      }).catch(() => { clearTimeout(timer); resolve(null); });
    } catch (e) { clearTimeout(timer); resolve(null); }
  });
}
function confetti(canvas, ms) {
  const c = canvas.getContext('2d'); const W = canvas.width = innerWidth, H = canvas.height = innerHeight;
  const cols = ['#19B5A5', '#FF6B5E', '#8E7CFF', '#FFC83D', '#FFFFFF'];
  const P = Array.from({ length: 140 }, () => ({ x: Math.random() * W, y: -20 - Math.random() * H * 0.5, r: 5 + Math.random() * 7, vx: -2 + Math.random() * 4, vy: 3 + Math.random() * 5, a: Math.random() * 6, col: cols[Math.floor(Math.random() * cols.length)] }));
  const end = Date.now() + (ms || 2600); canvas.style.display = 'block';
  (function tick() {
    c.clearRect(0, 0, W, H);
    P.forEach((p) => { p.x += p.vx; p.y += p.vy; p.a += 0.15; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = p.col; c.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.6); c.restore(); });
    if (Date.now() < end) requestAnimationFrame(tick); else { c.clearRect(0, 0, W, H); canvas.style.display = 'none'; }
  })();
}
