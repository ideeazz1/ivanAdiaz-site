import { createScene } from './scene.js';
import gmail from './icons/gmail.svg';
import outlook from './icons/outlook.svg';
import drive from './icons/drive.svg';
const box = document.querySelector('.offer-stage'), canvas = box && box.querySelector('canvas'), g = canvas && canvas.getContext && canvas.getContext('2d');
if (g && window.Path2D) {
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, icons = {}, makeCanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const scene = createScene({ Path2D, makeCanvas, icons }), s = scene.state;
  // Each app's own icon file, turned into a picture once so every frame stays quick
  for (const [name, svg] of Object.entries({ gmail, outlook, drive })) { const img = new Image(); img.onload = () => { const k = 128 / Math.max(img.width, img.height), c = makeCanvas(Math.round(img.width * k), Math.round(img.height * k)); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); icons[name] = c; if (still) paint(); }; img.src = 'data:image/svg+xml,' + encodeURIComponent(svg); }
  let w = 0, h = 0, ratio = Math.min(devicePixelRatio || 1, 2), seen = false, raf = 0, last = 0, slow = 0, drag = null;
  const fit = () => { const W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return; w = W; h = H; canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); };
  const paint = () => { if (!w) return; s.lang = document.documentElement.lang === 'es' ? 'es' : 'en'; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); scene.draw(g, w, h, ratio); };
  const loop = (now) => {
    raf = 0; if (!seen || document.hidden || !w) return;
    const ms = last ? now - last : 16; last = now;
    const r = canvas.getBoundingClientRect(), mid = (r.top + r.height / 2) / innerHeight;
    if (s.shown < 0 && innerHeight - r.top > r.height * 0.25) s.shown = s.time; // start as it comes into view
    s.scrollTo = Math.max(-0.6, Math.min(0.6, mid - 0.5));
    scene.step(ms / 1000);
    // Lower the sharpness once if a phone can't keep up
    if (ms < 250) { slow = ms > 24 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 40 && ratio > 1.1) { ratio = Math.max(1, ratio * 0.75); slow = 0; fit(); } }
    paint(); raf = requestAnimationFrame(loop);
  };
  const wake = () => { if (!raf && !still) { last = 0; raf = requestAnimationFrame(loop); } };
  if (still) { // motion is off on this device: show one finished picture instead
    s.shown = 0; for (let i = 0; i < 975; i++) scene.step(1 / 60);
    new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] }); document.fonts?.ready.then(() => paint());
  }
  fit(); new ResizeObserver(() => { fit(); if (w) paint(); }).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }, { rootMargin: '60px' }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; s.tx = (e.clientX / innerWidth) * 2 - 1; s.ty = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { s.tx = s.ty = 0; });
  if (!still) {
  // Turn it with a finger or the mouse. Swiping up and down still scrolls the page.
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, t: performance.now() }; s.held = true; s.spinV = 0; try { canvas.setPointerCapture(e.pointerId); } catch {} });
  canvas.addEventListener('pointermove', (e) => { if (!drag) return; const now = performance.now(), d = (e.clientX - drag.x) * 0.01; s.spin += d; s.spinV = Math.max(-7, Math.min(7, d / Math.max(0.008, (now - drag.t) / 1000))); drag = { x: e.clientX, t: now }; });
  const end = () => { if (!drag) return; if (performance.now() - drag.t > 90) s.spinV = 0; drag = null; s.held = false; };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  }
  box.classList.add('is-live');
}
