// The offer's database, alive: scattered records fly in and become one database, then Gmail,
// Outlook, a calendar and invoices feed it one at a time, and each new record lands in the
// panel below. Names and amounts are made up. Drawn on a plain canvas, so it needs no library.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const outExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const outBack = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const norm = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

const N = 6, STEP = 0.47, HALF = 0.222, HIGH = 0.085, LAYERS = 3, GAP = 0.36;
const KEY = norm([-0.5, 0.85, 0.3]), RIM = norm([0.7, 0.35, -0.7]);
const TOP = [222, 146, 100], MID = [66, 44, 46], LOW = [42, 33, 42], CREAM = [255, 233, 210];
const PALE = ['0,4', '1,1', '2,3', '4,0', '4,3', '3,5', '5,1'];
// Everything is laid out on a 335 x 448 sheet and scaled to the space it gets
const SHEET = [335, 448], SLAB = 160, UNIT = 53, PANEL = [14, 285, 307, 153], ROW = 34, ROW0 = 32, ROWGAP = 38;
const NODES = [
  { id: 'gmail', box: [14, 12, 148, 50], cell: [1, 2], en: ['Gmail', 'Finds new leads'], es: ['Gmail', 'Detecta clientes'] },
  { id: 'outlook', box: [173, 12, 148, 50], cell: [3, 4], en: ['Outlook', 'Tracks replies'], es: ['Outlook', 'Sigue respuestas'] },
  { id: 'calendar', box: [14, 224, 122, 42], cell: [0, 1], low: true, en: ['Calendar', 'Books visits'], es: ['Calendario', 'Agenda citas'], d: ['M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M4 10h16M8 3v4M16 3v4', 'M8.500 14.500l2.300 2.300 4.700-4.700'] },
  { id: 'invoices', box: [199, 224, 122, 42], cell: [4, 5], low: true, en: ['Invoices', 'Logs payments'], es: ['Facturas', 'Registra pagos'], d: ['M6 3h12v18l-3-2-3 2-3-2-3 2z', 'M9 8h6M9 12h6'] },
];
const BLUE = '110,160,255', TEAL = '72,214,190', PINK = '244,132,176', GOLD = '244,190,110', LIME = '126,214,120';
const NEWS = [
  { n: 0, who: 'Maria Lopez', c: '#b8623c', tint: BLUE, en: ['Asked for a quote', 'New lead'], es: ['Pidió una cotización', 'Nuevo'] },
  { n: 1, who: 'Priya Shah', c: '#7a5cc4', tint: PINK, en: ['Answered your estimate', 'Reply'], es: ['Contestó su presupuesto', 'Respuesta'] },
  { n: 2, who: 'James Carter', c: '#2f7f86', tint: TEAL, en: ['Tuesday, 10:00 AM', 'Booked'], es: ['Martes, 10:00 a. m.', 'Cita'] },
  { n: 3, who: 'Rosa Medina', c: '#4d7a3a', tint: LIME, en: ['Invoice 1042, $480', 'Paid'], es: ['Factura 1042, $480', 'Pagado'] },
  { n: 0, who: 'Dan Kim', c: '#3f68b5', tint: BLUE, en: ['Wants a call on Friday', 'New lead'], es: ['Quiere una llamada', 'Nuevo'] },
  { n: 1, who: 'Lena Ortiz', c: '#a8456f', tint: GOLD, en: ['Sent the signed contract', 'Signed'], es: ['Envió el contrato', 'Firmado'] },
];
const WORDS = { en: ['Your database', 'Example data'], es: ['Su base de datos', 'Datos de ejemplo'] };
// One delivery, in seconds: the app lights up, sends, the database takes it, the record appears
const SEND = 0.3, HIT = 1.1, OUT = 1.2, LAND = 1.6, NEXT = 2.25;

export function createScene({ Path2D, makeCanvas, icons = {} }) {
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const cells = [], waves = [], lit = new Map(), dust = [];
  for (let l = LAYERS - 1; l >= 0; l--) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = (i - (N - 1) / 2) * STEP, z = (j - (N - 1) / 2) * STEP, a = rnd() * 6.283, far = 2.6 + rnd() * 3;
    cells.push({ i, j, l, x, z, y: (1 - l) * GAP, from: [Math.cos(a) * far, (rnd() - 0.4) * 5, Math.sin(a) * far], spin: [rnd() * 8 - 4, rnd() * 8 - 4, rnd() * 8 - 4],
      delay: 0.05 + (LAYERS - 1 - l) * 0.3 + Math.hypot(x, z) * 0.2 + rnd() * 0.4, pale: l === 0 && PALE.includes(i + ',' + j), tone: 1 + (rnd() - 0.5) * 0.1, rows: l === 0 && rnd() > 0.45, len: 0.4 + rnd() * 0.4 });
  }
  for (let k = 0; k < 90; k++) dust.push([rnd() * 6.283, 0.5 + rnd() * 2.6, rnd(), rnd(), rnd()]);
  const nodes = NODES.map((a, k) => ({ ...a, k, paths: (a.d || []).map((d) => new Path2D(d)), to: a.cell, end: null, on: 0, done: 0 }));
  const rows = []; let job = null, turn = 0, start = 2.1;

  const glow = makeCanvas(256, 256); {
    const g = glow.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (const [s, a] of [[0, 1], [0.12, 0.72], [0.28, 0.34], [0.5, 0.12], [0.75, 0.03], [1, 0]]) r.addColorStop(s, `rgba(255,150,92,${a})`);
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  }
  const hot = makeCanvas(64, 64); {
    const g = hot.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [s, a] of [[0, 1], [0.2, 0.8], [0.45, 0.22], [1, 0]]) r.addColorStop(s, `rgba(255,${Math.round(236 - s * 60)},${Math.round(212 - s * 110)},${a})`);
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  }

  const s = { time: 0, shown: -1, spin: 0, spinV: 0, held: false, px: 0, py: 0, tx: 0, ty: 0, scroll: 0, scrollTo: 0, boom: false, lang: 'en' };
  let T = 0, W = 1, H = 1, F = 1, D = 10, cy = 0, sy = 0, cl = 1, sl = 0, bobY = 0, lift = 0, settle = 1, u = 1, ox0 = 0, oy0 = 0;

  // world point -> [screen x, screen y, depth]
  const view = (x, y, z) => { const d = y * sl + z * cl, k = F / (D - d); return [W / 2 + x * k, oy0 + SLAB * u - (y * cl - z * sl) * k, d, k]; };
  const turned = (x, y, z) => view(x * cy + z * sy, y + bobY, -x * sy + z * cy);

  function step(dt) {
    dt = Math.min(dt, 0.05); s.time += dt;
    T = s.shown < 0 ? 0 : s.time - s.shown;
    const k = 1 - Math.exp(-dt * 6);
    s.px += (s.tx - s.px) * k; s.py += (s.ty - s.py) * k; s.scroll += (s.scrollTo - s.scroll) * k;
    if (!s.held) { s.spin += s.spinV * dt; s.spinV *= Math.exp(-dt * 2.2); s.spin -= s.spin * (1 - Math.exp(-dt * 0.6)); }
    settle = 1 - outExpo(clamp(T / 3.6));
    const yaw = Math.PI / 4 + Math.sin(s.time * 0.45) * 0.24 + s.spin + s.px * 0.25 - settle * 1.7 - s.scroll * 0.5;
    lift = 0.53 + s.scroll * 0.3 + s.py * 0.08 + Math.sin(s.time * 0.33) * 0.03 - settle * 0.25;
    cy = Math.cos(yaw); sy = Math.sin(yaw); cl = Math.cos(lift); sl = Math.sin(lift);
    bobY = Math.sin(s.time * 0.8) * 0.035;
    for (let i = waves.length - 1; i >= 0; i--) if (s.time - waves[i].t > 2.6) waves.splice(i, 1);
    if (T > 1.95 && !s.boom) { s.boom = true; waves.push({ x: 0, z: 0, t: s.time, power: 1.7 }); }
    // One app at a time, so the eye can follow each delivery
    if (!job && T > start) { const news = NEWS[turn % NEWS.length], a = nodes[news.n]; job = { news, a, t: 0, hit: false, landed: false }; turn++; if (!a.low) a.to = [clamp(a.cell[0] + (turn % 3) - 1, 0, N - 1), a.cell[1]]; }
    if (job) {
      job.t += dt; const { a, t } = job;
      if (t >= HIT && !job.hit) { job.hit = true; const x = (a.to[0] - (N - 1) / 2) * STEP, z = (a.to[1] - (N - 1) / 2) * STEP; if (!a.low) lit.set(a.to[0] * N + a.to[1], s.time); waves.push({ x, z, t: s.time, power: a.low ? 0.65 : 1 }); }
      if (t >= LAND && !job.landed) { job.landed = true; rows.unshift({ ...job.news, born: s.time, y: -1 }); if (rows.length > 4) rows.pop(); }
      if (t >= (turn < 4 ? 1.7 : NEXT)) { job = null; start = T; }
    }
    rows.forEach((r, i) => { r.y += (i - r.y) * (1 - Math.exp(-dt * 9)); });
    for (const a of nodes) {
      const mine = job && job.a === a, on = mine && job.t < HIT ? 1 : 0;
      a.on += (on - a.on) * (1 - Math.exp(-dt * (on ? 14 : 6)));
      if (mine && job.hit) a.doneAt = a.doneAt ?? s.time;
      if (a.doneAt !== undefined && s.time - a.doneAt > 1.9) a.doneAt = undefined;
      const want = a.doneAt !== undefined ? 1 : 0; a.done += (want - a.done) * (1 - Math.exp(-dt * (want ? 12 : 6)));
      const e = [(a.to[0] - (N - 1) / 2) * STEP, a.low ? -GAP - HIGH : GAP + HIGH, (a.to[1] - (N - 1) / 2) * STEP];
      if (!a.end) a.end = e; else for (let q = 0; q < 3; q++) a.end[q] += (e[q] - a.end[q]) * (1 - Math.exp(-dt * 8));
    }
  }

  // Colour of one face: soft key light, a warm reflection, an orange rim and a sweep of light
  function shade(base, n, p, tone, fire, sweep, gain = 1) {
    const v = norm([-p[0], sl * D - p[1], cl * D - p[2]]), nv = n[0] * v[0] + n[1] * v[1] + n[2] * v[2];
    const r = [2 * nv * n[0] - v[0], 2 * nv * n[1] - v[1], 2 * nv * n[2] - v[2]];
    const kd = Math.max(0, n[0] * KEY[0] + n[1] * KEY[1] + n[2] * KEY[2]);
    const ks = Math.pow(Math.max(0, r[0] * KEY[0] + r[1] * KEY[1] + r[2] * KEY[2]), 7), rs = Math.pow(Math.max(0, r[0] * RIM[0] + r[1] * RIM[1] + r[2] * RIM[2]), 4);
    const m = (0.36 + 0.68 * kd) * tone * gain, w = ks * 46 + sweep * 92 + fire * 150, o = rs * 50 + fire * 60;
    return `rgb(${Math.min(255, base[0] * m + w + o) | 0},${Math.min(255, base[1] * m + w * 0.83 + o * 0.5) | 0},${Math.min(255, base[2] * m + w * 0.83 + o * 0.26) | 0})`;
  }

  function quad(g, a, b, c, d) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); }
  function soft(g, a, b, c, d, q) { // a quad with rounded corners
    const p = [a, b, c, d]; g.beginPath();
    for (let i = 0; i < 4; i++) { const u = p[(i + 3) % 4], v = p[i], w = p[(i + 1) % 4];
      const x0 = v[0] + (u[0] - v[0]) * q, y0 = v[1] + (u[1] - v[1]) * q, x1 = v[0] + (w[0] - v[0]) * q, y1 = v[1] + (w[1] - v[1]) * q;
      if (i) g.lineTo(x0, y0); else g.moveTo(x0, y0); g.quadraticCurveTo(v[0], v[1], x1, y1); }
    g.closePath();
  }

  const CORNERS = [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]];
  const FACES = [[[0, 1, 0], [4, 5, 6, 7]], [[0, -1, 0], [3, 2, 1, 0]], [[1, 0, 0], [5, 1, 2, 6]], [[-1, 0, 0], [7, 3, 0, 4]], [[0, 0, 1], [6, 2, 3, 7]], [[0, 0, -1], [4, 0, 1, 5]]];

  function record(g, c) {
    const t = clamp((T - c.delay) / 1.3), e = outExpo(t); if (t <= 0) return;
    let up = 0, fire = 0;
    for (const w of waves) { const age = s.time - w.t, ring = Math.hypot(c.x - w.x, c.z - w.z) - age * 2.2, f = Math.exp(-ring * ring * 10) * Math.exp(-age * 1.4) * w.power; up += f * (c.l ? 0.05 : 0.2); fire += f * (c.l ? 0.2 : 0.34); }
    const hit = c.l === 0 ? lit.get(c.i * N + c.j) : undefined;
    if (hit !== undefined) { const age = s.time - hit; fire += Math.exp(-age * 1.5) * 0.95; up += Math.exp(-age * 2.2) * 0.13; }
    const open = 1 + Math.sin(s.time * 0.8 + 1) * 0.05 + settle * 0.7;
    let x = c.x, y = c.y * open + up, z = c.z, size = clamp(t * 6), rot = null;
    if (e < 0.9995) {
      const q = 1 - e; x = c.x + (c.from[0] - c.x) * q; y = y + (c.from[1] - y) * q + Math.sin(t * Math.PI) * 0.5 * q; z = c.z + (c.from[2] - c.z) * q; fire += q * 0.55;
      const [a, b, d] = [c.spin[0] * q, c.spin[1] * q, c.spin[2] * q], ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cd = Math.cos(d), sd = Math.sin(d);
      rot = (v) => { let [X, Y, Z] = v; [Y, Z] = [Y * ca - Z * sa, Y * sa + Z * ca]; [X, Z] = [X * cb + Z * sb, -X * sb + Z * cb]; [X, Y] = [X * cd - Y * sd, X * sd + Y * cd]; return [X, Y, Z]; };
    }
    const pts = CORNERS.map((v) => { let p = [v[0] * HALF * size, v[1] * HIGH * size, v[2] * HALF * size]; if (rot) p = rot(p); return turned(x + p[0], y + p[1], z + p[2]); });
    const wx = x * cy + z * sy, wz = -x * sy + z * cy, pos = [wx, y, wz];
    const at = ((s.time * 0.75 + 1) % 6) - 2.6, sweep = c.l === 0 ? Math.exp(-Math.pow(wx * 0.75 + wz * 0.55 - at, 2) * 5) : 0;
    const base = c.pale ? CREAM : c.l === 0 ? TOP : c.l === 1 ? MID : LOW;
    if (c.l) fire += 0.1 * smooth((T - 1.6) / 1.2) * (1 + 0.4 * Math.sin(s.time * 1.6 + c.x * 2 + c.z));
    for (const [n0, f] of FACES) {
      const p = [pts[f[0]], pts[f[1]], pts[f[2]], pts[f[3]]];
      if ((p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]) <= 0) continue;
      const m = rot ? rot(n0) : n0, n = [m[0] * cy + m[2] * sy, m[1], -m[0] * sy + m[2] * cy], top = n0[1] === 1;
      const hotness = top ? fire : fire * 0.55, sw = top ? sweep : sweep * 0.3;
      if (top && c.l === 0) { // a soft gradient makes the face read as metal
        const f = g.createLinearGradient(p[0][0], Math.min(p[0][1], p[1][1], p[2][1], p[3][1]), p[2][0], Math.max(p[0][1], p[1][1], p[2][1], p[3][1]));
        f.addColorStop(0, shade(base, n, pos, c.tone, hotness, sw, 1.2)); f.addColorStop(0.55, shade(base, n, pos, c.tone, hotness, sw, 0.98)); f.addColorStop(1, shade(base, n, pos, c.tone, hotness, sw, 0.76)); g.fillStyle = f;
      } else g.fillStyle = shade(base, n, pos, c.tone, hotness, sw);
      if (top && c.l === 0) soft(g, ...p, 0.1); else quad(g, ...p);
      g.fill();
      if (top && c.l) { g.strokeStyle = `rgba(255,${150 - c.l * 12},${92 - c.l * 10},${0.75 - c.l * 0.2 + Math.min(0.25, fire)})`; g.lineWidth = p[0][3] * 0.014; g.stroke(); }
      if (top && c.l === 0) {
        g.strokeStyle = `rgba(255,238,220,${0.3 + sweep * 0.5 + Math.min(0.4, fire)})`; g.lineWidth = p[0][3] * 0.012; g.stroke();
        if (c.rows || c.pale) { // two lines of data on the record
          const L = (u, v) => { const A = p[0], B = p[1], C = p[2], E = p[3]; return [(A[0] * (1 - u) + B[0] * u) * (1 - v) + (E[0] * (1 - u) + C[0] * u) * v, (A[1] * (1 - u) + B[1] * u) * (1 - v) + (E[1] * (1 - u) + C[1] * u) * v]; };
          g.strokeStyle = c.pale ? 'rgba(130,70,38,.55)' : 'rgba(92,44,22,.5)'; g.lineWidth = p[0][3] * 0.03; g.lineCap = 'round'; g.beginPath();
          for (const [v, l] of [[0.38, c.len], [0.62, c.len * 0.62]]) { const a = L(0.2, v), b = L(0.2 + l * 0.8, v); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.stroke();
        }
      }
    }
  }

  const add = (g, img, x, y, r, a) => { if (a <= 0.004) return; g.globalAlpha = Math.min(1, a); g.drawImage(img, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };

  const box = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); };
  const say = (g, t, x, y, size, weight, fill, max) => { g.font = `${weight} ${size}px Outfit, system-ui, sans-serif`; g.fillStyle = fill; const w = g.measureText(t).width; if (max && w > max) { g.save(); g.translate(x, y); g.scale(max / w, max / w); g.fillText(t, 0, 0); g.restore(); return max; } g.fillText(t, x, y); return w; };
  const sheet = (x, y) => [ox0 + x * u, oy0 + y * u];

  function icon(g, a, x, y, q) { // the app's own mark on a light tile
    box(g, x, y, q, q, q * 0.25); g.fillStyle = '#fffaf5'; g.fill();
    const img = icons[a.id];
    if (img) { const p = q * 0.17, k = Math.min((q - 2 * p) / img.width, (q - 2 * p) / img.height), w = img.width * k, h = img.height * k; g.drawImage(img, x + (q - w) / 2, y + (q - h) / 2, w, h); }
    else if (a.paths.length) { g.save(); g.translate(x + q * 0.17, y + q * 0.17); g.scale((q * 0.66) / 24, (q * 0.66) / 24); g.lineWidth = 2.1; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#b8623c'; for (const p of a.paths) g.stroke(p); g.restore(); }
  }

  function tick(g, x, y, r, k) { // green check when the record is saved
    if (k < 0.02) return; g.save(); g.translate(x, y); g.scale(outBack(k), outBack(k));
    g.beginPath(); g.arc(0, 0, r + 1.8, 0, 6.284); g.fillStyle = '#17131a'; g.fill(); g.beginPath(); g.arc(0, 0, r, 0, 6.284); g.fillStyle = '#3fc77f'; g.fill();
    g.strokeStyle = '#0b1f15'; g.lineWidth = r * 0.3; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-r * 0.42, r * 0.04); g.lineTo(-r * 0.1, r * 0.36); g.lineTo(r * 0.46, -r * 0.32); g.stroke(); g.restore();
  }

  function track(g, B, grow, a, t) { // a connection, its moving dots and the record travelling on it
    const path = (from, to) => { g.beginPath(); const q = Math.max(2, Math.ceil((to - from) * 24)); for (let i = 0; i <= q; i++) { const p = B(from + ((to - from) * i) / q); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); } };
    g.lineCap = 'round'; path(0, grow);
    g.strokeStyle = `rgba(242,170,118,${0.12 + a.on * 0.2})`; g.lineWidth = 5.5 * u; g.stroke();
    g.strokeStyle = a.done > 0.02 ? `rgba(${Math.round(250 - 180 * a.done)},${Math.round(200 + 10 * a.done)},${Math.round(160 - 20 * a.done)},.85)` : `rgba(250,200,160,${0.5 + a.on * 0.4})`; g.lineWidth = 1.5 * u; g.stroke();
    if (grow < 1) { const p = B(grow); add(g, hot, p[0], p[1], 9 * u, 0.9); return; }
    for (let i = 0; i < 2; i++) { const q = (s.time * 0.32 + i / 2 + a.k * 0.2) % 1, p = B(q); add(g, hot, p[0], p[1], 4.5 * u, 0.7 * Math.sin(q * Math.PI)); }
    const e = B(1); add(g, hot, e[0], e[1], 6 * u, 0.8);
    if (t > 0 && t < 1) {
      const m = smooth(t), tail = 0.36;
      for (let i = 0; i < 9; i++) { const f = i / 9, x = clamp(m - tail * (1 - f)), y = clamp(m - tail * (1 - f - 1 / 9)); if (y <= x) continue; path(x, y); g.strokeStyle = `rgba(255,226,196,${f * f})`; g.lineWidth = (0.8 + f * 2) * u; g.stroke(); }
      const p = B(m); add(g, glow, p[0], p[1], 24 * u, 0.7); add(g, hot, p[0], p[1], 9.5 * u, 1);
    }
  }

  function wire(g, a) {
    const grow = smooth((T - 1.5 - a.k * 0.1) / 0.8); if (grow <= 0 || !a.end) return;
    const [x, y, w, h] = a.box, side = a.low ? (x < 160 ? 0.72 : 0.28) : 0.5, p0 = sheet(x + w * side, a.low ? y : y + h), e = turned(...a.end), p1 = [p0[0], a.low ? p0[1] - 22 * u : p0[1] + 26 * u];
    const B = (t) => { const i = 1 - t; return [i * i * p0[0] + 2 * i * t * p1[0] + t * t * e[0], i * i * p0[1] + 2 * i * t * p1[1] + t * t * e[1]]; };
    track(g, B, grow, a, job && job.a === a ? (job.t - SEND) / (HIT - SEND) : -1);
  }

  function node(g, a) {
    const inn = clamp((T - 0.9 - a.k * 0.13) / 0.7); if (inn <= 0) return;
    const [x, y, w, h] = a.box, k = outBack(inn), big = !a.low, words = a[s.lang] || a.en, q = big ? 32 : 26, c = sheet(x + w / 2, y + h / 2);
    g.save(); g.globalAlpha = clamp(inn * 2); g.translate(c[0] + s.px * 2.5 * u, c[1] + Math.sin(s.time * 0.9 + a.k * 1.7) * 1.3 * u - s.py * 1.5 * u); g.scale(u * k * (1 + a.on * 0.03), u * k * (1 + a.on * 0.03)); g.translate(-w / 2, -h / 2);
    if (a.on > 0.02) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a.on * (0.75 + 0.25 * Math.sin(s.time * 9)); g.drawImage(glow, -w * 0.3, -h * 0.85, w * 1.6, h * 2.7); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    box(g, 0, 0, w, h, 12); const f = g.createLinearGradient(0, 0, w * 0.6, h * 1.4); f.addColorStop(0, '#3a3344'); f.addColorStop(1, '#211d29'); g.fillStyle = f; g.fill();
    if (a.on > 0.02) { g.fillStyle = `rgba(240,140,84,${a.on * 0.2})`; g.fill(); } if (a.done > 0.02) { g.fillStyle = `rgba(63,199,127,${a.done * 0.13})`; g.fill(); }
    g.lineWidth = 1.1; g.strokeStyle = 'rgba(255,214,184,.26)'; g.stroke();
    if (a.on > 0.02) { g.lineWidth = 2; g.strokeStyle = `rgba(255,140,84,${a.on})`; g.stroke(); } if (a.done > 0.02) { g.lineWidth = 1.7; g.strokeStyle = `rgba(63,199,127,${a.done * 0.9})`; g.stroke(); }
    const m = (h - q) / 2; icon(g, a, m, m, q); const tx = m * 2 + q - 1, room = w - tx - 7;
    say(g, words[0], tx, h / 2 - (big ? 2 : 1.500), big ? 15 : 13, 600, '#fbf5f0', room); say(g, words[1], tx, h / 2 + (big ? 13 : 11.500), big ? 11.5 : 10.5, 400, '#bdb2b8', room);
    tick(g, w - 3, 3, 8, a.done); g.restore();
  }

  function panel(g) {
    const inn = smooth((T - 1.1) / 0.8); if (inn <= 0) return;
    const [x, y, w, h] = PANEL, o = sheet(x, y + (1 - inn) * 22), words = WORDS[s.lang] || WORDS.en, fresh = rows[0] ? Math.exp(-(s.time - rows[0].born) * 2.2) : 0;
    g.save(); g.globalAlpha = inn; g.translate(o[0], o[1]); g.scale(u, u);
    box(g, 0, 0, w, h, 13); const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#2b2733'); f.addColorStop(1, '#1b1821'); g.fillStyle = f; g.fill(); g.lineWidth = 1.1; g.strokeStyle = `rgba(255,${Math.round(214 - fresh * 50)},${Math.round(184 - fresh * 70)},${0.24 + fresh * 0.55})`; g.stroke();
    // header: a small stack, the name and a live dot
    g.strokeStyle = '#eda678'; g.lineWidth = 1.5; g.lineJoin = 'round'; g.beginPath(); for (const v of [0, 4, 8]) { if (!v) { g.moveTo(12, 13.5); g.lineTo(19, 10); g.lineTo(26, 13.5); g.lineTo(19, 17); g.closePath(); } else { g.moveTo(12, 13.5 + v); g.lineTo(19, 17 + v); g.lineTo(26, 13.5 + v); } } g.stroke();
    say(g, words[0], 33, 21.5, 14, 600, '#fbf5f0'); g.textAlign = 'right'; say(g, words[1], w - 12, 21, 10.5, 400, '#b3a8ae'); g.textAlign = 'left'; const ew = g.measureText(words[1]).width;
    g.beginPath(); g.arc(w - 19 - ew, 17.4, 2.7, 0, 6.284); g.fillStyle = `rgba(63,199,127,${0.6 + 0.4 * Math.sin(s.time * 3.4)})`; g.fill();
    g.save(); g.beginPath(); g.rect(0, ROW0 - 4, w, h - ROW0 - 1); g.clip();
    for (let i = 0; i < 3; i++) { const a = clamp(1 - (rows.length - i)); if (a <= 0) continue; const ry = ROW0 + i * ROWGAP; box(g, 8, ry, w - 16, ROW, 9); g.fillStyle = 'rgba(255,255,255,.035)'; g.fill(); g.fillStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.arc(26, ry + ROW / 2, 11, 0, 6.284); g.fill(); box(g, 45, ry + 9, 84, 6, 3); g.fill(); box(g, 45, ry + 20, 58, 5, 2.5); g.fill(); }
    for (let i = rows.length - 1; i >= 0; i--) {
      const r = rows[i], age = s.time - r.born, ry = ROW0 + r.y * ROWGAP, lang = r[s.lang] || r.en, near = Math.exp(-age * 1.7); g.globalAlpha = inn * clamp(age * 4) * clamp(3 - r.y);
      if (g.globalAlpha <= 0.01) continue;
      box(g, 8, ry, w - 16, ROW, 9); g.fillStyle = '#35303d'; g.fill(); if (near > 0.02) { g.fillStyle = `rgba(240,150,96,${near * 0.3})`; g.fill(); g.strokeStyle = `rgba(255,170,116,${near})`; g.lineWidth = 1.3; g.stroke(); }
      g.beginPath(); g.arc(26, ry + ROW / 2, 11.5, 0, 6.284); g.fillStyle = r.c; g.fill(); g.textAlign = 'center'; say(g, r.who.split(' ').map((q) => q[0]).join(''), 25, ry + ROW / 2 + 2.6, 9.5, 600, '#fff'); g.textAlign = 'left'; icon(g, nodes[r.n], 30.5, ry + 19, 12.5);
      g.font = '600 10.5px Outfit, system-ui, sans-serif'; const tw = g.measureText(lang[1]).width + 16, tx = w - 15 - tw;
      box(g, tx, ry + 8, tw, 18, 9); g.fillStyle = `rgba(${r.tint},.17)`; g.fill(); say(g, lang[1], tx + 8, ry + 20.7, 10.5, 600, `rgb(${r.tint})`);
      say(g, r.who, 48, ry + 15, 12.5, 600, '#fbf5f0', tx - 54); say(g, lang[0], 48, ry + 27.5, 10.8, 400, '#bdb2b8', tx - 54);
    }
    g.restore(); g.restore();
  }

  let g0 = [1, 0, 0, 1, 0, 0];

  function draw(g, width, height, ratio, ox = 0, oy = 0) {
    W = width; H = height; g0 = [ratio, 0, 0, ratio, ox, oy]; g.setTransform(...g0); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    u = Math.min(W / SHEET[0], H / SHEET[1]); ox0 = (W - SHEET[0] * u) / 2; oy0 = (H - SHEET[1] * u) / 2;
    D = 11 * (1 + settle * 0.16); F = UNIT * u * 11;
    const mid = view(0, 0, 0), k = mid[3], built = smooth((T - 1) / 1.6), beat = waves.reduce((v, w) => v + Math.exp(-(s.time - w.t) * 2.2) * w.power, 0);
    // dotted work surface
    const show = smooth(T / 1), gap = 17 * u; g.fillStyle = '#ffd9bd';
    for (let y = oy0 + gap / 2; y < H; y += gap) for (let x = (W / 2) % gap; x < W; x += gap) { const q = Math.hypot((x - W / 2) / W, (y - mid[1]) / H) * 1.5; g.globalAlpha = show * 0.2 * clamp(1.15 - q); if (g.globalAlpha > 0.01) g.fillRect(x - 0.6 * u, y - 0.6 * u, 1.2 * u, 1.2 * u); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'lighter';
    add(g, glow, mid[0], mid[1] + k * 0.15, k * 2.5, (0.55 + beat * 0.09) * built); add(g, glow, mid[0], mid[1], k * 1.8, 0.4 * built);
    for (const d of dust) { const y = ((d[2] * 5 + s.time * (0.1 + d[3] * 0.2)) % 5) - 2.5, o = Math.sin(((y + 2.5) / 5) * Math.PI) * (0.2 + d[4] * 0.6) * smooth(T / 1.4); const p = turned(Math.cos(d[0]) * d[1], y, Math.sin(d[0]) * d[1]); add(g, hot, p[0], p[1], p[3] * (0.02 + d[3] * 0.035), o); }
    // database to panel
    const out = smooth((T - 1.9) / 0.6), top = sheet(167.5, SLAB + 40), end = sheet(167.5, PANEL[1] - 2);
    if (out > 0) { const sent = job ? (job.t - OUT) / (LAND - OUT) : -1; track(g, (t) => [end[0], top[1] + (end[1] - top[1]) * t], out, { k: 2, on: sent > 0 && sent < 1 ? 1 : 0, done: 0 }, sent); }
    for (const a of nodes) if (a.low) wire(g, a);
    g.globalCompositeOperation = 'source-over';
    for (const c of cells) { const t = clamp((T - c.delay) / 1.3), q = 1 - outExpo(t), x = c.x + (c.from[0] - c.x) * q, z = c.z + (c.from[2] - c.z) * q; c.order = (q > 0.02 ? 0 : -c.l * 100) + (-x * sy + z * cy) + (q > 0.02 ? c.y + 1 : 0); }
    cells.sort((a, b) => a.order - b.order);
    let last = -1;
    for (const c of cells) {
      if (c.l !== last && last >= 0 && built > 0.95) { g.globalCompositeOperation = 'lighter'; const p = turned(0, (1 - last) * GAP + GAP / 2, 0); add(g, glow, p[0], p[1], k * 1.5, (0.42 + beat * 0.16) * built); g.globalCompositeOperation = 'source-over'; }
      last = c.l; record(g, c);
    }
    g.globalCompositeOperation = 'lighter';
    for (const a of nodes) if (!a.low) wire(g, a);
    g.globalCompositeOperation = 'source-over';
    panel(g); for (const a of nodes) node(g, a);
  }
  return { state: s, step, draw };
}
