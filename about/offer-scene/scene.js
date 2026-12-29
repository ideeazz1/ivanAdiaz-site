// The offer's database, alive: scattered records fly in and become one database, then the
// owner's apps plug in and feed it. Drawn on a plain canvas, so it needs no library.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const outExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const outBack = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const norm = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

const N = 6, STEP = 0.47, HALF = 0.222, HIGH = 0.085, LAYERS = 3, GAP = 0.36;
const KEY = norm([-0.5, 0.85, 0.3]), RIM = norm([0.7, 0.35, -0.7]);
const TOP = [222, 146, 100], MID = [66, 44, 46], LOW = [42, 33, 42], CREAM = [255, 233, 210];
const PALE = ['0,4', '1,1', '2,3', '4,0', '4,3', '3,5', '5,1'];
const APPS = [
  { d: ['M6 6h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z', 'M4.500 7.500L12 13.500L19.500 7.500'], at: [-1.66, 1.42], cell: [1, 1], bend: -0.34 },
  { d: ['M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M4 10h16M4 15h16M10 4v16'], at: [0, 1.68], cell: [2, 3], bend: 0 },
  { d: ['M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M4 10h16M8 3v4M16 3v4'], at: [1.66, 1.42], cell: [4, 4], bend: 0.34 },
  { d: ['M12 4v16', 'M16 7.500C15 6.300 13.600 5.900 12 5.900C9.800 5.900 8 6.900 8 8.900C8 10.900 9.800 11.600 12 12C14.200 12.400 16 13.100 16 15.100C16 17.100 14.200 18.100 12 18.100C10.300 18.100 8.800 17.600 7.800 16.300'], at: [-1.16, -1.62], cell: [0, 3], bend: -0.2, low: true },
  { d: ['M4 5h16v11H11l-4 4v-4H4z'], at: [1.16, -1.62], cell: [2, 5], bend: 0.2, low: true },
];

export function createScene({ Path2D, makeCanvas }) {
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const cells = [], waves = [], lit = new Map(), dust = [];
  for (let l = LAYERS - 1; l >= 0; l--) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = (i - (N - 1) / 2) * STEP, z = (j - (N - 1) / 2) * STEP, a = rnd() * 6.283, far = 2.6 + rnd() * 3;
    cells.push({ i, j, l, x, z, y: (1 - l) * GAP, from: [Math.cos(a) * far, (rnd() - 0.4) * 5, Math.sin(a) * far], spin: [rnd() * 8 - 4, rnd() * 8 - 4, rnd() * 8 - 4],
      delay: 0.05 + (LAYERS - 1 - l) * 0.3 + Math.hypot(x, z) * 0.2 + rnd() * 0.4, pale: l === 0 && PALE.includes(i + ',' + j), tone: 1 + (rnd() - 0.5) * 0.1, rows: l === 0 && rnd() > 0.45, len: 0.4 + rnd() * 0.4 });
  }
  for (let k = 0; k < 90; k++) dust.push([rnd() * 6.283, 0.5 + rnd() * 2.6, rnd(), rnd(), rnd()]);
  const apps = APPS.map((a, k) => ({ ...a, k, paths: a.d.map((d) => new Path2D(d)), to: [...a.cell], end: null, next: 2.75 + k * 0.4, t: -1, kick: 0 }));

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

  const s = { time: 0, shown: -1, spin: 0, spinV: 0, held: false, px: 0, py: 0, tx: 0, ty: 0, scroll: 0, scrollTo: 0, boom: false };
  let T = 0, W = 1, H = 1, F = 1, D = 10, cy = 0, sy = 0, cl = 1, sl = 0, bobY = 0, lift = 0, settle = 1;

  // world point -> [screen x, screen y, depth]
  const view = (x, y, z) => { const d = y * sl + z * cl, k = F / (D - d); return [W / 2 + x * k, H / 2 - (y * cl - z * sl) * k, d, k]; };
  const turned = (x, y, z) => view(x * cy + z * sy, y + bobY, -x * sy + z * cy);
  const flat = (x, y, w) => { const k = F / (D - w); return [W / 2 + x * k, H / 2 - y * k, w, k]; };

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
    for (const a of apps) {
      a.kick *= Math.exp(-dt * 4.5);
      if (T > a.next && a.t < 0) { a.t = 0; a.kick = 1; }
      if (a.t >= 0) {
        a.t += dt / 0.9;
        if (a.t >= 1) {
          a.t = -1; const x = (a.to[0] - (N - 1) / 2) * STEP, z = (a.to[1] - (N - 1) / 2) * STEP;
          if (!a.low) lit.set(a.to[0] * N + a.to[1], s.time);
          waves.push({ x, z, t: s.time, power: a.low ? 0.65 : 1 }); a.next = T + 1.5 + rnd() * 1.6;
          if (!a.low) a.to = [clamp(a.cell[0] + Math.round(rnd() * 2 - 1), 0, N - 1), clamp(a.cell[1] + Math.round(rnd() * 2 - 1), 0, N - 1)];
        }
      }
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

  function appState(a) {
    const inn = clamp((T - 1.55 - a.k * 0.12) / 0.8), size = inn <= 0 ? 0 : outBack(inn);
    const c = flat(a.at[0] + s.px * 0.08, a.at[1] + Math.sin(s.time * 0.9 + a.k * 1.7) * 0.05 - s.py * 0.05, 0.3);
    return { size, c, k: c[3] * size * (1 + a.kick * 0.1), draw: smooth((T - 2 - a.k * 0.1) / 0.8) };
  }
  function line(g, a, st) {
    if (st.draw <= 0 || !a.end) return;
    const p0 = [st.c[0], st.c[1] + (a.low ? -1 : 1) * 0.3 * st.k], e = turned(...a.end), k = st.c[3];
    const p1 = [(p0[0] * 0.8 + e[0] * 0.2) + a.bend * 0.25 * k, p0[1] + (e[1] - p0[1]) * 0.68];
    const B = (t) => { const i = 1 - t; return [i * i * p0[0] + 2 * i * t * p1[0] + t * t * e[0], i * i * p0[1] + 2 * i * t * p1[1] + t * t * e[1]]; };
    const path = (from, to) => { g.beginPath(); const q = Math.max(2, Math.ceil((to - from) * 26)); for (let i = 0; i <= q; i++) { const p = B(from + ((to - from) * i) / q); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); } };
    g.lineCap = 'round';
    path(0, st.draw); g.strokeStyle = 'rgba(242,170,118,.16)'; g.lineWidth = k * 0.1; g.stroke();
    path(0, st.draw); g.strokeStyle = 'rgba(250,205,168,.75)'; g.lineWidth = k * 0.017; g.stroke();
    if (st.draw < 1) { const p = B(st.draw); add(g, hot, p[0], p[1], k * 0.2, 0.9); }
    else add(g, hot, e[0], e[1], k * 0.11, 0.75);
    if (a.t >= 0) {
      const t = smooth(a.t), tail = 0.34;
      for (let i = 0; i < 9; i++) { const f = i / 9, u = clamp(t - tail * (1 - f)), v = clamp(t - tail * (1 - f - 1 / 9)); if (v <= u) continue; path(u, v); g.strokeStyle = `rgba(255,226,196,${f * f})`; g.lineWidth = k * (0.012 + f * 0.035); g.stroke(); }
      const p = B(t); add(g, glow, p[0], p[1], k * 0.42, 0.6); add(g, hot, p[0], p[1], k * 0.17, 1);
    }
  }
  function tile(g, a, st) {
    if (st.size <= 0.01) return;
    const { c, k } = st, ry = -a.at[0] * 0.2 + s.px * 0.4 + Math.sin(s.time * 0.6 + a.k * 2) * 0.13, rx = 0.1 + s.py * 0.25 + Math.sin(s.time * 0.7 + a.k) * 0.06, h = 0.335, q = 0.09;
    g.globalCompositeOperation = 'lighter'; add(g, glow, c[0], c[1], k * 0.95, 0.2 + a.kick * 0.75); g.globalCompositeOperation = 'source-over';
    const face = (off) => { g.setTransform(...mul(g0, [k * Math.cos(ry), k * Math.sin(ry) * Math.sin(rx), 0, k * Math.cos(rx), c[0] + off * Math.sin(ry) * k, c[1] + off * Math.sin(rx) * k])); };
    const plate = () => { g.beginPath(); g.moveTo(-h + q, -h); g.lineTo(h - q, -h); g.quadraticCurveTo(h, -h, h, -h + q); g.lineTo(h, h - q); g.quadraticCurveTo(h, h, h - q, h); g.lineTo(-h + q, h); g.quadraticCurveTo(-h, h, -h, h - q); g.lineTo(-h, -h + q); g.quadraticCurveTo(-h, -h, -h + q, -h); g.closePath(); };
    for (let i = 0; i < 6; i++) { face(-0.13 + i * 0.022); plate(); g.fillStyle = i ? '#3a2a2c' : '#120f16'; g.fill(); }
    face(0); plate();
    const f = g.createLinearGradient(-h, -h, h * 0.7, h); f.addColorStop(0, '#3b3547'); f.addColorStop(0.45, '#25222f'); f.addColorStop(1, '#191720'); g.fillStyle = f; g.fill();
    if (a.kick > 0.01) { g.fillStyle = `rgba(240,150,96,${a.kick * 0.42})`; g.fill(); }
    const b = g.createLinearGradient(-h, -h, h, h); b.addColorStop(0, 'rgba(255,226,200,.75)'); b.addColorStop(0.5, 'rgba(160,130,125,.3)'); b.addColorStop(1, 'rgba(240,160,110,.55)'); g.strokeStyle = b; g.lineWidth = 0.014; g.stroke();
    g.save(); plate(); g.clip(); const gx = -0.75 + ((s.time * 0.28 + a.k * 0.21) % 1) * 2.2, sh = g.createLinearGradient(gx - 0.16, -0.1, gx + 0.16, 0.1); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,236,220,.16)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(-h, -h, h * 2, h * 2); g.restore();
    g.scale(0.0168, 0.0168); g.translate(-12, -12); g.lineWidth = 1.7; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff3e8'; for (const p of a.paths) g.stroke(p);
    g.setTransform(...g0);
  }
  let g0 = [1, 0, 0, 1, 0, 0];
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];

  function draw(g, width, height, ratio, ox = 0, oy = 0) {
    W = width; H = height; g0 = [ratio, 0, 0, ratio, ox, oy]; g.setTransform(...g0);
    D = 11 * (1 + settle * 0.16); F = Math.min(H / 4.55, W / 4.6) * 11;
    const mid = view(0, 0, 0), k = mid[3], built = smooth((T - 1) / 1.6), beat = waves.reduce((v, w) => v + Math.exp(-(s.time - w.t) * 2.2) * w.power, 0);
    const st = apps.map(appState);
    g.globalCompositeOperation = 'lighter';
    add(g, glow, mid[0], mid[1] + k * 0.15, k * 2.35, (0.55 + beat * 0.09) * built); add(g, glow, mid[0], mid[1], k * 1.7, 0.4 * built);
    for (const d of dust) { const y = ((d[2] * 5 + s.time * (0.1 + d[3] * 0.2)) % 5) - 2.5, o = Math.sin(((y + 2.5) / 5) * Math.PI) * (0.2 + d[4] * 0.6) * smooth(T / 1.4); const p = turned(Math.cos(d[0]) * d[1], y, Math.sin(d[0]) * d[1]); add(g, hot, p[0], p[1], p[3] * (0.02 + d[3] * 0.035), o); }
    apps.forEach((a, i) => { if (a.low) line(g, a, st[i]); });
    g.globalCompositeOperation = 'source-over';
    for (const c of cells) { const t = clamp((T - c.delay) / 1.3), q = 1 - outExpo(t), x = c.x + (c.from[0] - c.x) * q, z = c.z + (c.from[2] - c.z) * q; c.order = (q > 0.02 ? 0 : -c.l * 100) + (-x * sy + z * cy) + (q > 0.02 ? c.y + 1 : 0); }
    cells.sort((a, b) => a.order - b.order);
    let last = -1;
    for (const c of cells) {
      if (c.l !== last && last >= 0 && built > 0.95) { g.globalCompositeOperation = 'lighter'; const p = turned(0, (1 - last) * GAP + GAP / 2, 0); add(g, glow, p[0], p[1], k * 1.5, (0.42 + beat * 0.16) * built); g.globalCompositeOperation = 'source-over'; }
      last = c.l; record(g, c);
    }
    g.globalCompositeOperation = 'lighter';
    apps.forEach((a, i) => { if (!a.low) line(g, a, st[i]); });
    g.globalCompositeOperation = 'source-over';
    apps.forEach((a, i) => tile(g, a, st[i]));
  }
  return { state: s, step, draw };
}
