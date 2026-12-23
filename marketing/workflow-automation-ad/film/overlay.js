// overlay.js: headlines, logo and button. Drawn on top of the 3-D picture, so wording, logo or web address can change without re-rendering it.
import { E, clamp, lerp, prog } from './lib/motion.js';
import { C, rr, grad, check, txt } from './lib/ui.js';
const X = 72, HEAD = '"Inter Display"', bz = E.bezier(0.16, 0.9, 0.2, 1), soft = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : bz(x)), out = E.inCubic;
// a: starts to appear, b: has gone. Wording is exactly as briefed.
export const COPY = [
  { a: -2, b: 3.32, head: ['STOP COPYING', 'DATA MANUALLY'], sup: ['Your team deserves better', 'than repetitive admin.'], veil: 0.78, vh: 860 },
  { a: 4.2, b: 7.75, head: ['Too Many Tools.', 'Too Much', 'Manual Work.'], veil: 0.42, vh: 700 },
  { a: 8.35, b: 12.15, head: ['CONNECT', 'YOUR TOOLS'], sup: ['Let your systems communicate', 'automatically.'], veil: 0.42, vh: 740 },
  { a: 13.42, b: 18.7, head: ['ONE ACTION.', 'MULTIPLE', 'AUTOMATED TASKS.'], sup: ['Less manual work.', 'More connected operations.'], veil: 0.74, vh: 800 },
  { a: 19.7, b: 24.55, list: [['REDUCE REPETITIVE TASKS', 0], ['IMPROVE DATA ACCURACY', 1], ['FREE UP YOUR TEAM\u2019S TIME', 2]], veil: 0.92, vh: 740 },
  { a: 25.1, b: 29.6, head: ['YOUR BUSINESS.', 'CONNECTED.'], sup: ['Build smarter workflows', 'that work for you.'], veil: 0.42, vh: 700 },
  { a: 30.7, b: 99, head: ['STOP COPYING', 'DATA MANUALLY'], sup: ['Start automating your', 'business workflows today.'], veil: 0.62, vh: 720 },
];
const Q = await (await fetch('../cues.json')).json(), CTA_T = Q.button;
const SIZE = 104, LEAD = 106, TOP = 300, SUP = 46;
let logo = null, wm = null;
export async function loadOverlay(cfg) { logo = new Image(); logo.src = cfg.logo; await logo.decode(); wm = cfg.wordmark || null; }

function fit(g, s, max, size, w = 800) { g.font = `${w} ${size}px ${HEAD}`; g.letterSpacing = `${-0.018 * size}px`; const m = g.measureText(s).width; g.letterSpacing = '0px'; return m > max ? size * max / m : size; }
function headline(g, L, a, b, t) {
  const size = Math.min(...L.map((s) => fit(g, s, 936, SIZE))), lead = LEAD * size / SIZE * (L[0] === L[0].toUpperCase() ? 1 : 1.03), gone = out(prog(t, b - 0.32, b));
  L.forEach((s, i) => { const k = soft(prog(t, a + i * 0.09, a + 0.75 + i * 0.09)); if (k <= 0) return; const y = TOP + size * 0.36 + i * lead; g.save(); g.beginPath(); g.rect(0, y - size * 0.95, 1080, size * 1.22); g.clip(); g.globalAlpha = 1 - gone; g.font = `800 ${size}px ${HEAD}`; g.letterSpacing = `${-0.018 * size}px`; g.fillStyle = C.ink; g.fillText(s, X - size * 0.05, y + (1 - k) * size * 1.2 - gone * 26); g.restore(); });
  g.letterSpacing = '0px'; return TOP + size * 0.36 + (L.length - 1) * lead;
}
export function overlay(g, t, cfg) {
  g.textBaseline = 'alphabetic'; g.fontKerning = 'normal';
  // soft light behind the words
  let v = 0, vh = 0, sw = 0; for (const s of COPY) { const k = (t < 1 && s === COPY[0] ? 1 : E.inOutSine(prog(t, s.a - 0.1, s.a + 0.6))) * (1 - E.inOutSine(prog(t, s.b - 0.2, s.b + 0.5))); v = Math.max(v, s.veil * k); vh += s.vh * k; sw += k; } vh = sw > 0 ? vh / sw : 800;
  const q = g.createLinearGradient(0, 0, 0, vh); [[0, 1], [0.5, 1], [0.68, 0.84], [0.82, 0.42], [0.92, 0.12], [1, 0]].forEach(([p, a]) => q.addColorStop(p, `rgba(238,241,244,${(a * v).toFixed(4)})`)); g.fillStyle = q; g.fillRect(0, 0, 1080, vh);
  // closing scene: light rises from the bottom, so the area under the desk stays bright and the web address has a clean place to sit
  const foot = E.inOutSine(prog(t, 30.5, 31.6)); if (foot > 0) { const f = g.createLinearGradient(0, 1540, 0, 1920); [[0, 0], [0.16, 0.18], [0.36, 0.52], [0.6, 0.74], [1, 0.86]].forEach(([p, a]) => f.addColorStop(p, `rgba(236,239,242,${(a * foot).toFixed(4)})`)); g.fillStyle = f; g.fillRect(0, 1540, 1080, 380); }
  for (const s of COPY) {
    if (t < s.a || t > s.b) continue;
    if (s.head) { const y = headline(g, s.head, s.a, s.b, t); if (s.sup) s.sup.forEach((l, i) => { const k = soft(prog(t, s.a + 0.34 + i * 0.08, s.a + 1.05 + i * 0.08)), gone = out(prog(t, s.b - 0.32, s.b)); g.globalAlpha = Math.min(1, k * 1.2) * (1 - gone); txt(g, l, X, y + 82 + i * 60 + (1 - k) * 22 - gone * 18, SUP, 500, '#3C4861', { track: -0.012 }); g.globalAlpha = 1; }); }
    if (s.list) {
      const size = Math.min(...s.list.map(([w]) => fit(g, w, 936 - 78, 66))); s.list.forEach(([w], i) => { const a = Q.benefits[i] - 0.06, k = soft(prog(t, a, a + 0.7)), gone = out(prog(t, s.b - 0.32, s.b)); if (k <= 0) return; const y = 330 + i * 102, c = clamp(prog(t, a + 0.12, a + 0.5)), pc = c <= 0 ? 0 : E.outBack(c, 1.9);
        g.save(); g.globalAlpha = 1 - gone; g.save(); g.translate(X + 27, y - size * 0.355 - gone * 20); g.scale(pc, pc); check(g, 0, 0, 27); g.restore(); g.beginPath(); g.rect(0, y - size, 1080, size * 1.3); g.clip(); g.font = `800 ${size}px ${HEAD}`; g.letterSpacing = `${-0.012 * size}px`; g.fillStyle = C.ink; g.fillText(w, X + 78, y + (1 - k) * size * 1.25 - gone * 20); g.restore(); g.letterSpacing = '0px'; });
    }
  }
  // logo, top right on every scene, with a little light behind it while dark cards fly past
  const lw = 128, lh = lw * (logo.naturalHeight / logo.naturalWidth || 0.78); const dark = Math.max(...[[3.55, 4.4], [18.95, 19.75]].map(([a, b]) => E.inOutSine(prog(t, a, a + 0.18)) * (1 - E.inOutSine(prog(t, b - 0.25, b))))); if (dark > 0) { g.globalAlpha = dark; const halo = g.createRadialGradient(1080 - X - lw / 2, 104 + lh / 2, 20, 1080 - X - lw / 2, 104 + lh / 2, 150); halo.addColorStop(0, 'rgba(238,241,244,.62)'); halo.addColorStop(0.45, 'rgba(238,241,244,.42)'); halo.addColorStop(1, 'rgba(238,241,244,0)'); g.fillStyle = halo; g.fillRect(1080 - X - lw / 2 - 150, 0, 300, 320); g.globalAlpha = 1; } g.drawImage(logo, 1080 - X - lw, 104, lw, lh); if (wm) txt(g, wm, 1080 - X, 104 + lh + 34, 30, 600, C.ink, { align: 'right', track: -0.01 }); g.globalAlpha = 1;
  // button
  const k = soft(prog(t, CTA_T, CTA_T + 0.85)); if (k > 0) {
    const w = 880, h = 132, cx = 540, cy = 1506 + (1 - k) * 54, s = lerp(0.94, 1, k), glow = 0.34 + 0.10 * Math.sin((t - CTA_T) * 2.1 - 1.2); g.save(); g.globalAlpha = Math.min(1, k * 1.5); g.translate(cx, cy); g.scale(s, s);
    g.save(); g.shadowColor = `rgba(255,122,26,${glow * k})`; g.shadowBlur = 74; g.shadowOffsetY = 10; rr(g, -w / 2, -h / 2, w, h, h / 2); g.fillStyle = C.orange; g.fill(); g.shadowColor = 'rgba(120,48,4,.30)'; g.shadowBlur = 26; g.shadowOffsetY = 12; g.fill(); g.restore();
    rr(g, -w / 2, -h / 2, w, h, h / 2); g.fillStyle = grad(g, 0, -h / 2, 0, h / 2, '#F87420', '#E04E00');   // a shade deeper than the icons, so white text on it passes 3:1
    g.fill(); g.save(); g.clip(); const sx = lerp(-w * 0.75, w * 0.75, E.inOutSine(prog(t, CTA_T + 0.7, CTA_T + 1.7))), sh = g.createLinearGradient(sx - 120, 0, sx + 120, 40); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,.28)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(-w / 2, -h / 2, w, h); g.restore();
    rr(g, -w / 2 + 1.5, -h / 2 + 1.5, w - 3, h - 3, h / 2 - 1.5); g.strokeStyle = 'rgba(255,255,255,.30)'; g.lineWidth = 3; g.stroke(); txt(g, cfg.cta, 0, 17, 47, 700, '#fff', { align: 'center', track: 0.004 }); g.restore();
  }
  if (cfg.url) { const u = soft(prog(t, CTA_T + 0.45, CTA_T + 1.15)); g.globalAlpha = u; txt(g, cfg.url, 540, 1668 + (1 - u) * 18, 44, 600, C.ink, { align: 'center', track: -0.01 }); g.globalAlpha = 1; }
}
