// The offer, at work: records fly in and become one database, fed by the software the owner
// already uses. Then it does five different jobs, one after another. Each job opens its own
// panel, finishes its records and adds to the money found. Last, the owner asks it a question.
// The business, people and amounts are made up. Drawn on a plain canvas, so it needs no library.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const outExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const outBack = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const norm = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

const N = 6, STEP = 0.47, HALF = 0.222, HIGH = 0.085, LAYERS = 3, GAP = 0.36;
const KEY = norm([-0.5, 0.85, 0.3]), RIM = norm([0.7, 0.35, -0.7]);
const TOP = [222, 146, 100], MID = [66, 44, 46], LOW = [42, 33, 42], CREAM = [255, 233, 210];
const PALE = ['0,4', '1,1', '2,3', '4,0', '4,3', '3,5', '5,1'];
// Everything is laid out on a 335 x 486 sheet and scaled to the space it gets
const SHEET = [335, 486], SLAB = 137, UNIT = 45, PANEL = [14, 267, 307, 151], BAR = [14, 426, 307, 50], ROW = 34, ROW0 = 34, ROWGAP = 37.5;
const GREEN = '92,214,140', AMBER = '246,184,104', BLUE = '126,172,255';
// Row: title, detail, amount, first status, last status, counted
const JOBS = [
  { id: 'quotes', box: [14, 10, 148, 50], cell: [1, 2], d: ['M7 3h7l4 4v14H7z', 'M10 12h5M10 16h5M13.500 3.500V8H18'],
    en: { name: 'Open quotes', sub: 'Wins them back', head: 'Quotes nobody answered', sum: 'won back', rows: [['Kitchen remodel', 'No reply for 9 days', 7800, 'Follow-up sent', 'Won', 1], ['Panel upgrade', 'No reply for 6 days', 2400, 'Needs your OK', 'Follow-up sent'], ['Deck repair', 'No reply for 5 days', 1900, 'Needs your OK', 'Follow-up sent']] },
    es: { name: 'Presupuestos', sub: 'Los recupera', head: 'Presupuestos sin respuesta', sum: 'ganados', rows: [['Remodelación de cocina', '9 días sin respuesta', 7800, 'Mensaje enviado', 'Ganado', 1], ['Panel eléctrico', '6 días sin respuesta', 2400, 'Espera su OK', 'Mensaje enviado'], ['Reparación de terraza', '5 días sin respuesta', 1900, 'Espera su OK', 'Mensaje enviado']] } },
  { id: 'unbilled', box: [14, 211, 98, 46], cell: [1, 1], low: true, d: ['M6 3h12v18l-3-2-3 2-3-2-3 2z', 'M9 8h6M9 12h6'],
    en: { name: ['Unbilled', 'work'], head: 'Work you never billed', sum: 'billed', rows: [['Extra kitchen tile', 'Homeowner said yes', 640, 'Never billed', 'Billed', 1], ['Deck railing', 'Signed on Tuesday', 1150, 'Never billed', 'Billed', 1], ['Pendant lights', 'Added by the crew', 420, 'Never billed', 'Billed', 1]] },
    es: { name: ['Trabajo', 'sin cobrar'], head: 'Trabajo que no cobró', sum: 'facturados', rows: [['Azulejo adicional', 'El cliente dijo que sí', 640, 'Sin facturar', 'Facturado', 1], ['Baranda de terraza', 'Firmado el martes', 1150, 'Sin facturar', 'Facturado', 1], ['Lámparas colgantes', 'Agregado en la obra', 420, 'Sin facturar', 'Facturado', 1]] } },
  { id: 'late', box: [118.5, 211, 98, 46], cell: [3, 3], low: true, d: ['M12 4a8.500 8.500 0 1 0 0 17a8.500 8.500 0 0 0 0-17z', 'M12 8v5l3.500 2'],
    en: { name: ['Late', 'payments'], head: 'Invoices past due', sum: 'collected', rows: [['Invoice 1042', '18 days late', 3150, 'Reminder sent', 'Paid', 1], ['Invoice 1038', '12 days late', 1480, 'Reminder sent', 'Paid', 1], ['Invoice 1051', '4 days late', 960, 'Needs your OK', 'Reminder sent']] },
    es: { name: ['Pagos', 'atrasados'], head: 'Facturas vencidas', sum: 'cobrados', rows: [['Factura 1042', '18 días de atraso', 3150, 'Aviso enviado', 'Pagada', 1], ['Factura 1038', '12 días de atraso', 1480, 'Aviso enviado', 'Pagada', 1], ['Factura 1051', '4 días de atraso', 960, 'Espera su OK', 'Aviso enviado']] } },
  { id: 'past', box: [223, 211, 98, 46], cell: [5, 4], low: true, d: ['M4.500 12a7.500 7.500 0 1 1 2.400 5.500', 'M4 19.500v-4.500h4.500', 'M12 8.200v4.200l2.800 1.600'],
    en: { name: ['Past', 'customers'], head: 'Customers worth a call', sum: 'booked', rows: [['James C., bathroom', 'Wants a second one', 5400, 'Message sent', 'Booked', 1], ['Ana R., new roof', 'Yearly check is due', 350, 'Message sent', 'Booked', 1], ['Luis M., fence', '2 years since the last job', 900, 'Needs your OK', 'Message sent']] },
    es: { name: ['Clientes', 'anteriores'], head: 'Clientes para llamar', sum: 'agendados', rows: [['James C., baño', 'Quiere un segundo baño', 5400, 'Mensaje enviado', 'Agendado', 1], ['Ana R., techo nuevo', 'Le toca revisión anual', 350, 'Mensaje enviado', 'Agendado', 1], ['Luis M., cerca', '2 años sin trabajo', 900, 'Espera su OK', 'Mensaje enviado']] } },
  { id: 'fresh', box: [173, 10, 148, 50], cell: [3, 4], d: ['M10.500 4a6.500 6.500 0 1 0 0 13a6.500 6.500 0 0 0 0-13z', 'M15.500 15.500L20.500 20.500', 'M10.500 7.800v5.400M7.800 10.500h5.400'],
    en: { name: 'New customers', sub: 'Finds good fits', head: 'New work near you', note: '3 good fits', rows: [['Dental office', 'Remodeling its lobby', 0, 'Checking', 'Strong fit'], ['Café opening in March', 'Needs a build-out', 0, 'Checking', 'Strong fit'], ['Property manager', 'Asking for bids', 0, 'Checking', 'Good fit']] },
    es: { name: 'Clientes nuevos', sub: 'Encuentra los ideales', head: 'Trabajo nuevo cerca', note: '3 buenas opciones', rows: [['Consultorio dental', 'Remodela su recepción', 0, 'Revisando', 'Ideal'], ['Café, abre en marzo', 'Necesita construcción', 0, 'Revisando', 'Ideal'], ['Administrador de edificios', 'Pide presupuestos', 0, 'Revisando', 'Buena opción']] } },
];
const ASK = {
  en: { head: 'Ask your business anything', q: 'Where am I losing money?', a: ['3 approved extras were never billed.', '$2,210 is now on their invoices.', '1 payment is still open: $960.'] },
  es: { head: 'Pregúntele a su negocio', q: '¿Dónde pierdo dinero?', a: ['3 extras aprobados no se cobraron.', '$2,210 ya están en sus facturas.', 'Falta 1 pago por cobrar: $960.'] },
};
const FOUND = { en: ['Money found this month', 'Illustrative example'], es: ['Dinero encontrado este mes', 'Ejemplo ilustrativo'] };
const TOOLS = [
  { id: 'gmail', at: [13, 84], cell: [0, 1] }, { id: 'outlook', at: [290, 84], cell: [4, 5] }, { id: 'drive', at: [13, 130], cell: [0, 4] },
  { id: 'calendar', at: [290, 130], cell: [2, 5], d: ['M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M4 10h16M8 3v4M16 3v4', 'M8.500 14.500l2.300 2.300 4.700-4.700'] },
];
// One job, in seconds: the database sends, the card lights, its panel opens, each record is finished
const SENT = 0.55, OPEN = 0.5, FLIP = 1.55, STEP_ROW = 0.28, DONE = 2.35, NEXT = 3.7, ASKING = 4.6;
const money = (v) => '$' + Math.round(v).toString().replace(/\B(?=(\d{3})+$)/g, ',');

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
  const pens = (a) => (a.d || []).map((d) => new Path2D(d));
  const nodes = JOBS.map((a, k) => ({ ...a, k, paths: pens(a), to: a.cell, end: null, on: 0, done: 0, gain: a.en.rows.reduce((v, r) => v + (r[5] ? r[2] : 0), 0) }));
  const tools = TOOLS.map((a, k) => ({ ...a, k, paths: pens(a), to: a.cell, end: null, on: 0, done: 0 }));
  let phase = -1, pt = 0, total = 0, shownTotal = 0, bump = 0, was = -1; // phase 0 to 4 is a job, 5 is the question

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
    // One job at a time, so the eye can follow each one from start to result
    const before = pt; pt += dt;
    if (phase < 0 ? T > 2 : pt > (phase === 5 ? ASKING : NEXT)) { was = phase; phase = (phase + 1) % 6; pt = 0; if (phase === 0) total = 0; waves.push({ x: 0, z: 0, t: s.time, power: phase === 5 ? 1.5 : 0.8 }); if (phase < 5) lit.set(nodes[phase].to[0] * N + nodes[phase].to[1], s.time); }
    else if (phase >= 0 && phase < 5) nodes[phase].en.rows.forEach((q, i) => { const at = FLIP + i * STEP_ROW; if (q[5] && before < at && pt >= at) { total += q[2]; bump = 1; } });
    shownTotal += (total - shownTotal) * (1 - Math.exp(-dt * 7)); if (Math.abs(total - shownTotal) < 1) shownTotal = total; bump *= Math.exp(-dt * 2.4);
    for (const a of nodes) {
      const mine = phase === a.k, on = mine && pt > SENT * 0.8 && pt < DONE ? 1 : 0, done = mine && pt >= DONE ? 1 : 0;
      a.on += (on - a.on) * (1 - Math.exp(-dt * (on ? 14 : 6))); a.done += (done - a.done) * (1 - Math.exp(-dt * (done ? 12 : 6)));
    }
    for (const a of [...nodes, ...tools]) {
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

  function wire(g, a) { // database to job
    const grow = smooth((T - 1.5 - a.k * 0.1) / 0.8); if (grow <= 0 || !a.end) return;
    const [x, y, w, h] = a.box, p0 = sheet(x + w / 2, a.low ? y : y + h), e = turned(...a.end), p1 = [p0[0], a.low ? p0[1] - 20 * u : p0[1] + 22 * u];
    const B = (t) => { const i = 1 - t; return [t * t * p0[0] + 2 * i * t * p1[0] + i * i * e[0], t * t * p0[1] + 2 * i * t * p1[1] + i * i * e[1]]; };
    track(g, B, grow, a, phase === a.k ? pt / SENT : -1);
  }
  function feed(g, a) { // the owner's software to the database
    const grow = smooth((T - 1.2 - a.k * 0.1) / 0.7); if (grow <= 0 || !a.end) return;
    const left = a.at[0] < 160, p0 = sheet(a.at[0] + (left ? 32 : 0), a.at[1] + 16), e = turned(left ? -1.35 * cy + 0 : 1.35 * cy, GAP * 0.4, left ? -1.35 * sy : 1.35 * sy), q = [e[0], e[1] + (a.at[1] < 110 ? -10 : 12) * u];
    const p1 = [(p0[0] + q[0]) / 2, p0[1]], B = (t) => { const i = 1 - t; return [i * i * p0[0] + 2 * i * t * p1[0] + t * t * q[0], i * i * p0[1] + 2 * i * t * p1[1] + t * t * q[1]]; };
    track(g, B, grow, a, ((s.time * 0.55 + a.k * 0.27) % 1) * 1.6 - 0.2);
  }
  function tool(g, a) {
    const inn = clamp((T - 0.8 - a.k * 0.1) / 0.6); if (inn <= 0) return; const c = sheet(a.at[0] + 16, a.at[1] + 16 + Math.sin(s.time * 0.9 + a.k * 2) * 1.2), k = outBack(inn) * u;
    g.save(); g.globalAlpha = clamp(inn * 2); g.translate(c[0], c[1]); g.scale(k, k); box(g, -18, -18, 36, 36, 11); g.fillStyle = 'rgba(255,214,184,.14)'; g.fill(); icon(g, a, -15, -15, 30); g.restore();
  }

  function node(g, a) {
    const inn = clamp((T - 0.9 - a.k * 0.11) / 0.7); if (inn <= 0) return;
    const [x, y, w, h] = a.box, k = outBack(inn), big = !a.low, words = a[s.lang] || a.en, q = big ? 32 : 25, c = sheet(x + w / 2, y + h / 2);
    g.save(); g.globalAlpha = clamp(inn * 2); g.translate(c[0] + s.px * 2 * u, c[1] + Math.sin(s.time * 0.9 + a.k * 1.7) * 1.1 * u); g.scale(u * k * (1 + a.on * 0.03), u * k * (1 + a.on * 0.03)); g.translate(-w / 2, -h / 2);
    if (a.on > 0.02) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a.on * (0.75 + 0.25 * Math.sin(s.time * 9)); g.drawImage(glow, -w * 0.3, -h * 0.85, w * 1.6, h * 2.7); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    box(g, 0, 0, w, h, 12); const f = g.createLinearGradient(0, 0, w * 0.6, h * 1.4); f.addColorStop(0, '#3a3344'); f.addColorStop(1, '#211d29'); g.fillStyle = f; g.fill();
    if (a.on > 0.02) { g.fillStyle = `rgba(240,140,84,${a.on * 0.2})`; g.fill(); } if (a.done > 0.02) { g.fillStyle = `rgba(63,199,127,${a.done * 0.13})`; g.fill(); }
    g.lineWidth = 1.1; g.strokeStyle = 'rgba(255,214,184,.26)'; g.stroke();
    if (a.on > 0.02) { g.lineWidth = 2; g.strokeStyle = `rgba(255,140,84,${a.on})`; g.stroke(); } if (a.done > 0.02) { g.lineWidth = 1.7; g.strokeStyle = `rgba(63,199,127,${a.done * 0.9})`; g.stroke(); }
    const m = big ? (h - q) / 2 : 8; icon(g, a, m, (h - q) / 2, q); const tx = m * 2 + q - 1, room = w - tx - 6;
    if (big) { say(g, words.name, tx, h / 2 - 2, 14.5, 600, '#fbf5f0', room); say(g, words.sub, tx, h / 2 + 13, 11.5, 400, '#c3b7bd', room); }
    else { say(g, words.name[0], tx, h / 2 - 1.5, 12, 600, '#fbf5f0', room); say(g, words.name[1], tx, h / 2 + 12, 12, 600, '#fbf5f0', room); }
    tick(g, w - 3, 3, 8, a.done); g.restore();
  }

  function plate(g, w, h, hotness) { box(g, 0, 0, w, h, 13); const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#2b2733'); f.addColorStop(1, '#1b1821'); g.fillStyle = f; g.fill(); g.lineWidth = 1.2; g.strokeStyle = `rgba(255,${Math.round(214 - hotness * 60)},${Math.round(184 - hotness * 80)},${0.24 + hotness * 0.6})`; g.stroke(); }
  const right = (g, t, x, y, size, weight, fill, max) => { g.font = `${weight} ${size}px Outfit, system-ui, sans-serif`; const w = Math.min(g.measureText(t).width, max || 1e9); say(g, t, x - w, y, size, weight, fill, max); return w; };

  function pages(g, p, t, w, alpha) { // what is open in the panel: a job's records, or the question
    g.save(); g.globalAlpha = alpha;
    if (p === 5) {
      const a = ASK[s.lang] || ASK.en; say(g, a.head, 12, 22, 14, 600, '#fbf5f0', w - 24);
      const typed = a.q.slice(0, Math.floor(clamp((t - 0.35) / 1.1) * a.q.length + 0.001)), blink = t < 1.6 && Math.sin(s.time * 11) > 0;
      box(g, 8, ROW0, w - 16, 34, 10); g.fillStyle = '#15121a'; g.fill(); g.strokeStyle = `rgba(255,150,96,${0.45 + 0.4 * clamp(1.8 - t)})`; g.lineWidth = 1.3; g.stroke();
      const tw = typed ? say(g, typed, 20, ROW0 + 21.5, 13.5, 500, '#fff6ee', w - 70) : 0; if (blink) { g.fillStyle = '#ffab7a'; g.fillRect(21.5 + tw, ROW0 + 10, 1.6, 14); }
      g.beginPath(); g.arc(w - 26, ROW0 + 17, 10.5, 0, 6.284); g.fillStyle = '#e6a377'; g.fill(); g.strokeStyle = '#1b1218'; g.lineWidth = 1.8; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(w - 26, ROW0 + 22); g.lineTo(w - 26, ROW0 + 12.500); g.moveTo(w - 30, ROW0 + 16.5); g.lineTo(w - 26, ROW0 + 12.500); g.lineTo(w - 22, ROW0 + 16.5); g.stroke();
      a.a.forEach((l, i) => { const k = smooth((t - 1.75 - i * 0.3) / 0.35); if (k <= 0) return; g.globalAlpha = alpha * k; const y = ROW0 + 53 + i * 22 + (1 - k) * 6; g.beginPath(); g.arc(18, y - 4, 3.2, 0, 6.284); g.fillStyle = `rgb(${i === 2 ? AMBER : i ? GREEN : '255,150,96'})`; g.fill(); say(g, l, 28, y, 13, i ? 500 : 600, '#fbf5f0', w - 42); });
      g.restore(); return;
    }
    const a = nodes[p], words = a[s.lang] || a.en, got = words.rows.reduce((v, q, i) => v + (q[5] && t > FLIP + i * STEP_ROW ? q[2] : 0), 0);
    let used = 0; const seen = smooth((t - FLIP - 0.1) / 0.3);
    if (seen > 0) { g.globalAlpha = alpha * seen; used = right(g, a.gain ? `${money(got)} ${words.sum}` : words.note, w - 12, 21.5, 13, 600, `rgb(${GREEN})`); g.globalAlpha = alpha; }
    say(g, words.head, 12, 21.5, 14, 600, '#fbf5f0', w - 24 - (used ? used + 8 : 0));
    words.rows.forEach((q, i) => {
      const k = smooth((t - 0.12 - i * 0.13) / 0.35); if (k <= 0) return; const y = ROW0 + i * ROWGAP + (1 - k) * 12, at = FLIP + i * STEP_ROW, ok = smooth((t - at) / 0.22), near = t > at ? Math.exp(-(t - at) * 2.2) : 0, win = q[5] || !q[2];
      g.globalAlpha = alpha * k; box(g, 8, y, w - 16, ROW, 9); g.fillStyle = '#35303d'; g.fill();
      if (near > 0.02) { g.fillStyle = win ? `rgba(63,199,127,${near * 0.3})` : `rgba(126,172,255,${near * 0.25})`; g.fill(); }
      const st = ok < 0.5 ? q[3] : q[4], tint = ok < 0.5 ? AMBER : win ? GREEN : BLUE, pop = 1 + near * 0.08;
      // status mark: open circle while waiting, filled check when finished
      g.lineWidth = 1.6; g.strokeStyle = `rgb(${tint})`; g.beginPath(); g.arc(24, y + ROW / 2, 7.5 * pop, 0, 6.284); if (ok > 0.5) { g.fillStyle = `rgb(${tint})`; g.fill(); g.strokeStyle = '#122018'; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(20.7, y + ROW / 2 + 0.3); g.lineTo(23.2, y + ROW / 2 + 2.8); g.lineTo(27.5, y + ROW / 2 - 2.6); } g.stroke();
      let rw;
      if (q[2]) { rw = right(g, money(q[2]), w - 18, y + 15, 13, 600, '#fff6ee'); rw = Math.max(rw, right(g, st, w - 18, y + 27.5, 10.8, 600, `rgb(${tint})`)); }
      else { g.font = '600 11px Outfit, system-ui, sans-serif'; rw = g.measureText(st).width + 16; box(g, w - 15 - rw, y + 8, rw, 18, 9); g.fillStyle = `rgba(${tint},.17)`; g.fill(); say(g, st, w - 7 - rw, y + 20.8, 11, 600, `rgb(${tint})`); }
      const room = w - 18 - rw - 8 - 40; say(g, q[0], 40, y + 15, 12.8, 600, '#fbf5f0', room); say(g, q[1], 40, y + 27.5, 10.8, 400, '#c3b7bd', room);
    });
    g.restore();
  }

  function panel(g) {
    const inn = smooth((T - 1.1) / 0.8); if (inn <= 0) return;
    const [x, y, w, h] = PANEL, o = sheet(x, y + (1 - inn) * 22), t = pt - OPEN, hotness = phase >= 0 && t > 0 ? Math.exp(-t * 1.6) : 0;
    g.save(); g.globalAlpha = inn; g.translate(o[0], o[1]); g.scale(u, u); plate(g, w, h, hotness);
    g.save(); g.beginPath(); g.rect(1, 1, w - 2, h - 2); g.clip();
    if (phase < 0 || (was < 0 && t < 0)) { g.fillStyle = 'rgba(255,255,255,.06)'; box(g, 12, 12, 120, 9, 4.5); g.fill(); for (let i = 0; i < 3; i++) { box(g, 8, ROW0 + i * ROWGAP, w - 16, ROW, 9); g.fill(); } }
    else if (t < 0) pages(g, was, 9, w, inn * (1 - smooth((pt - OPEN + 0.22) / 0.2)));
    else pages(g, phase, t, w, inn);
    g.restore(); g.restore();
  }

  function bar(g) { // the payoff: money found, adding up
    const inn = smooth((T - 1.3) / 0.8); if (inn <= 0) return; const [x, y, w, h] = BAR, o = sheet(x, y + (1 - inn) * 22), words = FOUND[s.lang] || FOUND.en;
    g.save(); g.globalAlpha = inn; g.translate(o[0], o[1]); g.scale(u, u);
    if (bump > 0.02) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = bump * 0.8; g.drawImage(glow, w * 0.45, -h * 0.9, w * 0.75, h * 2.8); g.globalAlpha = inn; g.globalCompositeOperation = 'source-over'; }
    box(g, 0, 0, w, h, 13); const f = g.createLinearGradient(0, 0, w, h); f.addColorStop(0, '#f4c9a4'); f.addColorStop(1, '#d58a5e'); g.fillStyle = f; g.fill(); if (bump > 0.02) { g.fillStyle = `rgba(255,248,238,${bump * 0.45})`; g.fill(); }
    say(g, words[0], 14, 22, 13.5, 600, '#1a1015', w - 130); say(g, words[1], 14, 37.5, 11, 500, '#4a2a1c');
    const k = 1 + bump * 0.07; g.translate(w - 14, 34); g.scale(k, k); right(g, money(shownTotal), 0, 0, 27, 700, '#140d12'); g.restore();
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
    for (const a of tools) feed(g, a);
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
    panel(g); bar(g); for (const a of tools) tool(g, a); for (const a of nodes) node(g, a);
  }
  return { state: s, step, draw };
}
