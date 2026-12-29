// The offer's database in 3D: scattered records fly in and become one database, then the
// owner's apps plug into it and feed it. Built with the MotionSites 3D Website Builder skill.
// Source: about/offer-3d/scene.js. Build steps: about/offer-3d/README.md.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createStage } from './stage.js';

const box = document.querySelector('.offer-stage');
const canvas = box && box.querySelector('canvas');
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const outExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const inOut = (t) => t * t * (3 - 2 * t);
const outBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const N = 6, STEP = 0.46, CELL = 0.42, HIGH = 0.17, LAYERS = 3, GAP = 0.3;
const COUNT = N * N * LAYERS;
const ICONS = [
  { d: ['M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z', 'm4.5 7.5 7.500 6 7.500-6'], at: [-1.62, 1.52], cell: [1, 3], bend: 0.5 },
  { d: ['M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z', 'M4 10h16M4 15h16M10 4v16'], at: [0, 1.78], cell: [2, 2], bend: 0 },
  { d: ['M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z', 'M4 10h16M8 3v4M16 3v4'], at: [1.62, 1.52], cell: [3, 1], bend: -0.5 },
  { d: ['M12 4v16M16 7.500c-1-1.200-2.400-1.600-4-1.600-2.200 0-4 1-4 3s1.800 2.700 4 3.100 4 1.100 4 3.100-1.800 3-4 3c-1.700 0-3.200-.5-4.200-1.800'], at: [-1.12, -1.62], cell: [2, 5], bend: 0.3, low: true },
  { d: ['M4 5h16v11H11l-4 4v-4H4z'], at: [1.12, -1.62], cell: [5, 2], bend: -0.3, low: true },
];

function iconTexture(paths) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.translate(32, 32); g.scale(8, 8);
  g.lineWidth = 1.7; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff';
  for (const d of paths) g.stroke(new Path2D(d));
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,.55)');
  r.addColorStop(0.5, 'rgba(255,255,255,.13)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
// A small room of light panels: metal only shows what is around it.
function room(renderer) {
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  s.background = new THREE.Color(0x0a0709);
  const panel = (color, power, w, h, at) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...at); m.lookAt(0, 0, 0); s.add(m);
  };
  panel('#ffdfc2', 9, 7, 4, [-3, 7, 1]);
  panel('#fff3e6', 5, 1.4, 7, [7, 3, 2]);
  panel('#ff9a5c', 6, 9, 1.2, [0, 1.5, -8]);
  panel('#7d8cff', 1.1, 5, 5, [-8, 1, 3]);
  panel('#ffb98a', 1.2, 8, 3, [0, 1, 9]);
  const t = pm.fromScene(s, 0.035).texture; pm.dispose(); return t;
}

const RIBBON_V = `attribute vec2 at; uniform vec3 a,b,c; uniform vec2 res; uniform float w; varying float t; varying float s;
vec3 B(float k){ float i=1.-k; return i*i*a+2.*i*k*b+k*k*c; }
void main(){ t=at.x; s=at.y; vec4 p=projectionMatrix*viewMatrix*vec4(B(t),1.); vec4 q=projectionMatrix*viewMatrix*vec4(B(t+.012),1.);
vec2 d=normalize((q.xy/q.w-p.xy/p.w)*res+vec2(1e-5)); p.xy+=vec2(-d.y,d.x)*s*w/res*2.*p.w; gl_Position=p; }`;
const RIBBON_F = `uniform float draw,pulse,on; varying float t; varying float s;
void main(){ if(t>draw) discard; float x=abs(s); float core=exp(-x*x*70.); float halo=exp(-x*x*7.)*(1.-x);
float behind=t-pulse; float run=behind>0.?exp(-behind*behind*900.):exp(-behind*behind*34.); run*=on;
float tip=exp(-pow((t-draw)*14.,2.))*step(draw,.995);
vec3 col=vec3(.95,.62,.38)*(core*.55+halo*.2)+vec3(1.,.83,.62)*(core*1.6+halo*.9)*(run+tip);
gl_FragColor=vec4(col,clamp(core*.75+halo*.35+run*(core+halo),0.,1.)); }`;

async function start() {
  const base = new THREE.Color('#d98d5f'), deep = new THREE.Color('#a45a34'), dark = new THREE.Color('#6f3a22'), cream = new THREE.Color('#ffe9d2');
  const world = new THREE.Group(), front = new THREE.Group();
  const cells = [], links = [], waves = [];
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), P = V(), S = V(), C = new THREE.Color();
  let records, glowAttr, dust, floor, seenAt = -1, spin = 0, spinV = 0, drag = null, scrollT = 0, scrollV = 0, res = new THREE.Vector2(1, 1), small = false;

  const lit = new Map();
  const cellPos = (i, j, out) => out.set((i - (N - 1) / 2) * STEP, GAP + HIGH / 2, (j - (N - 1) / 2) * STEP);

  const stage = await createStage(THREE, {
    canvas, fov: 24, maxRatio: 2,
    setup({ scene, camera, renderer }) {
      renderer.toneMappingExposure = 1.02;
      scene.environment = room(renderer);
      scene.add(world, front);
      const key = new THREE.DirectionalLight('#ffe2c8', 1.5); key.position.set(-3, 6, 3); scene.add(key);
      const rim = new THREE.DirectionalLight('#ff8f52', 2.2); rim.position.set(3, 1.5, -5); scene.add(rim);

      // Records
      const geo = new RoundedBoxGeometry(CELL, HIGH, CELL, 3, 0.035);
      glowAttr = new THREE.InstancedBufferAttribute(new Float32Array(COUNT), 1); glowAttr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('glow', glowAttr);
      const mat = new THREE.MeshPhysicalMaterial({ metalness: 0.82, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.25, envMapIntensity: 1.05 });
      mat.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=glow;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.66,.4)*vGlow;');
      };
      records = new THREE.InstancedMesh(geo, mat, COUNT); records.frustumCulled = false;
      records.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for (let l = 0; l < LAYERS; l++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const x = (i - (N - 1) / 2) * STEP, z = (j - (N - 1) / 2) * STEP, r = Math.hypot(x, z);
        const a = rnd() * 6.283, far = 3.2 + rnd() * 3.4;
        const pale = l === 0 && [[0, 4], [1, 1], [2, 3], [4, 0], [4, 3], [3, 5], [5, 1]].some(([p, q]) => p === i && q === j);
        cells.push({ i, j, l, x, z, r, y: (1 - l) * GAP, from: V(Math.cos(a) * far, (rnd() - 0.35) * 5, Math.sin(a) * far), spin: V(rnd() * 7 - 3.5, rnd() * 7 - 3.5, rnd() * 7 - 3.5), delay: 0.1 + (LAYERS - 1 - l) * 0.28 + r * 0.2 + rnd() * 0.42, pale, glow: 0 });
        C.copy(pale ? cream : l === 0 ? base : l === 1 ? deep : dark); if (!pale) C.offsetHSL(0, 0, (rnd() - 0.5) * 0.045);
        records.setColorAt(cells.length - 1, C);
      }
      world.add(records);

      // Light under and around the slab
      const glow = glowTexture();
      const sprite = (color, size, opacity) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); return s; };
      floor = sprite('#e07a40', 7.5, 0); floor.position.set(0, -0.5, -1.2); floor.renderOrder = -2; front.add(floor);

      // Dust of light rising through the scene
      const n = 170, pos = new Float32Array(n * 3), info = new Float32Array(n * 2);
      for (let k = 0; k < n; k++) { const a = rnd() * 6.283, r = 0.6 + rnd() * 3; pos.set([Math.cos(a) * r, rnd() * 5 - 2.5, Math.sin(a) * r], k * 3); info.set([rnd(), rnd()], k * 2); }
      const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); dg.setAttribute('info', new THREE.BufferAttribute(info, 2));
      dust = new THREE.Points(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 }, px: { value: 1 }, show: { value: 0 } },
        vertexShader: 'attribute vec2 info; uniform float time,px,show; varying float o; void main(){ vec3 p=position; float y=mod(p.y+2.5+time*(.09+info.x*.2),5.); o=sin(y/5.*3.1416)*(.25+.75*info.y)*show*(.7+.3*sin(time*2.+info.x*40.)); p.y=y-2.5; p.x+=sin(time*.4+info.y*30.)*.12; vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=px*(1.2+info.x*2.6)*(9./-v.z); }',
        fragmentShader: 'varying float o; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=exp(-d*d*4.)*(1.-smoothstep(.8,1.,d))*o; gl_FragColor=vec4(vec3(1.,.72,.48),a); }' }));
      dust.frustumCulled = false; front.add(dust);

      // The apps they already pay for
      const tileGeo = new RoundedBoxGeometry(0.66, 0.66, 0.16, 4, 0.075), face = new THREE.PlaneGeometry(0.56, 0.56);
      ICONS.forEach((icon, k) => {
        const g = new THREE.Group();
        const body = new THREE.Mesh(tileGeo, new THREE.MeshPhysicalMaterial({ color: '#262433', metalness: 0.35, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.9, emissive: '#e88a50', emissiveIntensity: 0 }));
        const mark = new THREE.Mesh(face, new THREE.MeshBasicMaterial({ map: iconTexture(icon.d), color: '#fff4e9', transparent: true, depthWrite: false, toneMapped: false }));
        mark.position.z = 0.0825; const halo = sprite('#f0a070', 1.9, 0); halo.position.z = -0.2;
        g.add(halo, body, mark); front.add(g);

        const seg = 56, at = new Float32Array((seg + 1) * 4), idx = [];
        for (let q = 0; q <= seg; q++) { at.set([q / seg, -1, q / seg, 1], q * 4); if (q < seg) idx.push(q * 2, q * 2 + 1, q * 2 + 2, q * 2 + 2, q * 2 + 1, q * 2 + 3); }
        const rg = new THREE.BufferGeometry(); rg.setAttribute('at', new THREE.BufferAttribute(at, 2)); rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array((seg + 1) * 6), 3)); rg.setIndex(idx);
        const u = { a: { value: V() }, b: { value: V() }, c: { value: V() }, res: { value: res }, w: { value: 9 }, draw: { value: 0 }, pulse: { value: -1 }, on: { value: 0 } };
        const line = new THREE.Mesh(rg, new THREE.ShaderMaterial({ vertexShader: RIBBON_V, fragmentShader: RIBBON_F, uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
        line.frustumCulled = false; line.renderOrder = 2; front.add(line);
        const spark = sprite('#ffd9b4', 0.62, 0); spark.renderOrder = 3; front.add(spark);
        links.push({ ...icon, k, g, body, halo, u, spark, cellAt: [...icon.cell], end: V(), next: 3.05 + k * 0.42, t: -1, kick: 0 });
      });
    },

    resize({ width, height, camera, renderer }) {
      small = width < 430;
      const tan = Math.tan((camera.fov * Math.PI) / 360), need = Math.max(4.7 / (2 * tan), 4.5 / (2 * tan * camera.aspect));
      camera.userData.dist = need;
      const r = renderer.getPixelRatio(); res.set(width, height); dust.material.uniforms.px.value = r * (small ? 1 : 1.25);
      links.forEach((l) => { l.u.w.value = small ? 7 : 9; });
    },

    frame({ dt, time, pointer, reduced, camera }) {
      const rect = canvas.getBoundingClientRect(), mid = (rect.top + rect.height / 2) / innerHeight;
      if (seenAt < 0 && (mid < 0.93 && mid > -0.1)) seenAt = time;
      const T = reduced ? 99 : seenAt < 0 ? 0 : time - seenAt;
      const k6 = 1 - Math.exp(-dt * 6);
      scrollT += (clamp(mid - 0.5, -0.7, 0.7) - scrollT) * k6;

      // Turn: a slow sway, the visitor's drag, then back to rest
      if (!drag) { spin += spinV * dt; spinV *= Math.exp(-dt * 2.4); spin -= spin * (1 - Math.exp(-dt * 0.7)); }
      const settle = 1 - outExpo(clamp(T / 3.4));
      const yaw = Math.PI / 4 + Math.sin(time * 0.42) * 0.2 * (reduced ? 0 : 1) + spin + pointer.x * 0.22 - settle * 1.5 - scrollT * 0.35;
      const lift = 0.56 + scrollT * 0.24 + pointer.y * 0.07 - settle * 0.22;
      const d = camera.userData.dist * (1 + settle * 0.16);
      camera.position.set(0, Math.sin(lift) * d, Math.cos(lift) * d); camera.lookAt(0, 0.02, 0); camera.updateMatrixWorld();
      world.rotation.y = yaw; world.position.y = Math.sin(time * 0.8) * 0.035 * (reduced ? 0 : 1); world.updateMatrixWorld();
      front.quaternion.copy(camera.quaternion); front.updateMatrixWorld();

      // Records: fly in, then ripple when data lands
      for (let w = waves.length - 1; w >= 0; w--) if (time - waves[w].t > 2.4) waves.splice(w, 1);
      const breathe = 1 + (reduced ? 0 : Math.sin(time * 0.8 + 1) * 0.045);
      for (let n = 0; n < COUNT; n++) {
        const c = cells[n], t = clamp((T - c.delay) / 1.25), e = outExpo(t);
        let up = 0, hot = 0;
        for (const w of waves) {
          const age = time - w.t, dist = Math.hypot(c.x - w.x, c.z - w.z), ring = dist - age * 2.3, fade = Math.exp(-age * 1.5) * w.power;
          const g = Math.exp(-ring * ring * 11) * fade; up += g * (c.l === 0 ? 0.19 : 0.05); hot += g * (c.l === 0 ? 0.5 : 0.22);
        }
        const flash = lit.get(c.l === 0 ? c.i * N + c.j : -1);
        if (flash !== undefined) { const age = time - flash; hot += Math.exp(-age * 1.3) * 1.5; up += Math.exp(-age * 2) * 0.12; }
        P.set(c.x, c.y * breathe + up, c.z);
        if (e < 1) {
          const arc = Math.sin(t * Math.PI) * 0.5;
          P.set(c.from.x + (P.x - c.from.x) * e, c.from.y + (P.y - c.from.y) * e + arc * (1 - e), c.from.z + (P.z - c.from.z) * e);
          E.set(c.spin.x * (1 - e), c.spin.y * (1 - e), c.spin.z * (1 - e)); Q.setFromEuler(E); hot += (1 - e) * 0.9 * clamp(t * 6);
        } else Q.identity();
        S.setScalar(clamp(t * 5)); M.compose(P, Q, S); records.setMatrixAt(n, M);
        glowAttr.array[n] = hot + (c.pale ? 0.28 : 0);
      }
      records.instanceMatrix.needsUpdate = true; glowAttr.needsUpdate = true;
      const built = inOut(clamp((T - 1.2) / 1.6));
      floor.material.opacity = 0.34 * built + 0.04 * Math.sin(time * 1.3) * built;
      dust.material.uniforms.time.value = time; dust.material.uniforms.show.value = 0.85 * inOut(clamp(T / 1.5));
      if (T > 2.05 && !stageState.boom && !reduced) { stageState.boom = true; waves.push({ x: 0, z: 0, t: time, power: 1.5 }); }

      // Apps, their lines and the data running along them
      Q2.copy(front.quaternion).invert();
      for (const l of links) {
        const inn = clamp((T - 1.75 - l.k * 0.12) / 0.75), s = inn <= 0 ? 0 : outBack(inn);
        l.kick *= Math.exp(-dt * 5);
        const bob = reduced ? 0 : Math.sin(time * 0.9 + l.k * 1.7) * 0.045;
        l.g.position.set(l.at[0] + pointer.x * 0.07, l.at[1] + bob - pointer.y * 0.05, 0.25);
        l.g.scale.setScalar(Math.max(0.0001, s * (1 + l.kick * 0.1)));
        l.g.rotation.set(-0.1 + pointer.y * 0.25 + Math.sin(time * 0.7 + l.k) * 0.05, -l.at[0] * 0.17 + pointer.x * 0.35 + Math.sin(time * 0.6 + l.k * 2) * 0.09, 0);
        l.body.material.emissiveIntensity = l.kick * 0.55; l.halo.material.opacity = 0.13 * s + l.kick * 0.5;

        // ends in camera space, so the line always meets its tile and its record
        cellPos(l.cellAt[0], l.cellAt[1], P); if (l.low) P.y = -GAP; else P.y += HIGH / 2;
        P.applyMatrix4(world.matrixWorld);
        if (l.end.lengthSq() === 0) l.end.copy(P); else l.end.lerp(P, 1 - Math.exp(-dt * 9));
        const a = l.u.a.value.set(l.g.position.x, l.g.position.y + (l.low ? 0.3 : -0.3), 0.2).applyMatrix4(front.matrixWorld);
        const c = l.u.c.value.copy(l.end);
        l.u.b.value.copy(a).lerp(c, 0.5).add(P.set(-l.bend * 0.55, l.low ? 0.12 : -0.22, 0).applyQuaternion(front.quaternion));
        l.u.draw.value = T >= 90 ? 1 : inOut(clamp((T - 2.25 - l.k * 0.1) / 0.8));

        if (!reduced && T > l.next && l.t < 0) { l.t = 0; l.kick = 1; }
        if (l.t >= 0) {
          l.t += dt / 0.95; const p = inOut(clamp(l.t));
          l.u.pulse.value = p; l.u.on.value = 1;
          const i = 1 - p; l.spark.position.set(0, 0, 0).addScaledVector(a, i * i).addScaledVector(l.u.b.value, 2 * i * p).addScaledVector(c, p * p).applyQuaternion(Q2);
          l.spark.material.opacity = 0.95 * clamp(l.t * 8);
          if (l.t >= 1) {
            l.t = -1; l.u.on.value = 0; l.spark.material.opacity = 0;
            const x = (l.cellAt[0] - (N - 1) / 2) * STEP, z = (l.cellAt[1] - (N - 1) / 2) * STEP;
            if (!l.low) lit.set(l.cellAt[0] * N + l.cellAt[1], time);
            waves.push({ x, z, t: time, power: l.low ? 0.6 : 0.95 });
            l.next = T + 1.7 + rnd() * 1.7;
            if (!l.low) l.cellAt = [clamp(l.cell[0] + Math.round(rnd() * 2 - 1), 0, N - 1), clamp(l.cell[1] + Math.round(rnd() * 2 - 1), 0, N - 1)];
          }
        }
      }
    },
  });
  if (!stage) return;
  box.classList.add('is-ready');

  // Turn it with a finger or the mouse. Up and down still scrolls the page.
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, t: performance.now() }; canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!drag) return; const now = performance.now(), dx = (e.clientX - drag.x) * 0.009; spin += dx; spinV = clamp(dx / Math.max(0.008, (now - drag.t) / 1000), -7, 7); drag.x = e.clientX; drag.t = now; });
  const end = () => { if (drag && performance.now() - drag.t > 90) spinV = 0; drag = null; };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
}
const stageState = { boom: false };
if (canvas) start().catch((e) => { console.warn('3D is off:', e); document.documentElement.classList.remove('is-3d'); document.documentElement.classList.add('no-3d'); });
