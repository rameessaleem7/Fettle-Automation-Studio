// overlay.js: headlines, logo and button. Drawn on top of the 3-D picture, so wording, logo or web address can change without re-rendering it.
import { E, clamp, lerp, prog } from './lib/motion.js';
import { C, rr, grad, check, txt } from './lib/ui.js';
const X = 72, HEAD = '"Geist"', HW = 660, TRACK = -0.032, bz = E.bezier(0.16, 0.9, 0.2, 1), soft = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : bz(x)), out = E.inCubic;
// a: starts to appear, b: has gone. Wording is exactly as briefed. *word*: the key word, in the site's gold fade.
export const COPY = [
  { a: -2, b: 3.32, head: ['STOP COPYING', 'DATA *MANUALLY*'], sup: ['Your team deserves better', 'than repetitive admin.'], veil: 0.78, vh: 860 },
  { a: 4.2, b: 7.75, head: ['Too Many Tools.', 'Too Much', '*Manual Work.*'], veil: 0.42, vh: 700 },
  { a: 8.35, b: 12.15, head: ['*CONNECT*', 'YOUR TOOLS'], sup: ['Let your systems communicate', 'automatically.'], veil: 0.42, vh: 740 },
  { a: 13.42, b: 18.7, head: ['ONE ACTION.', 'MULTIPLE', '*AUTOMATED TASKS.*'], sup: ['Less manual work.', 'More connected operations.'], veil: 0.74, vh: 800 },
  { a: 19.7, b: 24.55, list: [['REDUCE REPETITIVE TASKS', 0], ['IMPROVE DATA ACCURACY', 1], ['FREE UP YOUR TEAM\u2019S TIME', 2]], veil: 0.92, vh: 740 },
  { a: 25.1, b: 29.6, head: ['YOUR BUSINESS.', '*CONNECTED.*'], sup: ['Build smarter workflows', 'that work for you.'], veil: 0.42, vh: 700 },
  { a: 30.7, b: 99, head: ['STOP COPYING', 'DATA *MANUALLY*'], sup: ['Start automating your', 'business workflows today.'], veil: 0.9, vh: 1100 },
];
const Q = await (await fetch('../cues.json')).json(), CTA_T = Q.button;
const SIZE = 104, LEAD = 106, TOP = 300, SUP = 46;
let logo = null;
export async function loadOverlay(cfg) { logo = new Image(); logo.src = cfg.logo; await logo.decode(); }

const bare = (s) => s.replace(/\*/g, '');
function fit(g, s, max, size, track = TRACK) { g.font = `${HW} ${size}px ${HEAD}`; g.letterSpacing = `${track * size}px`; const m = g.measureText(bare(s)).width; g.letterSpacing = '0px'; return m > max ? size * max / m : size; }
// The site's headline fade: ink, then deep gold, then gold. It runs a little past the word, so the last letter keeps enough contrast.
const fade = (g, x, y, w, size) => { const e = w * 1.13, q = g.createLinearGradient(x, y - size * 0.8, x + e, y - size * 0.8 + Math.min(e * 0.176, size)); [[0, C.ink], [0.2, C.ink], [0.78, C.goldText], [1, C.gold]].forEach((v) => q.addColorStop(...v)); return q; };
function headline(g, L, a, b, t) {
  const size = Math.min(...L.map((s) => fit(g, s, 936, SIZE))), lead = LEAD * size / SIZE * (L[0] === L[0].toUpperCase() ? 1 : 1.03), gone = out(prog(t, b - 0.32, b));
  L.forEach((s, i) => { const k = soft(prog(t, a + i * 0.09, a + 0.75 + i * 0.09)); if (k <= 0) return; const y = TOP + size * 0.36 + i * lead, dy = (1 - k) * size * 1.2 - gone * 26; let x = X - size * 0.05; g.save(); g.beginPath(); g.rect(0, y - size * 0.95, 1080, size * 1.22); g.clip(); g.globalAlpha = 1 - gone; g.font = `${HW} ${size}px ${HEAD}`; g.letterSpacing = `${TRACK * size}px`;
    s.split('*').forEach((part, n) => { if (!part) return; const w = g.measureText(part).width; g.fillStyle = n % 2 ? fade(g, x, y + dy, w, size) : C.ink; g.fillText(part, x, y + dy); x += w; }); g.restore(); });
  g.letterSpacing = '0px'; return TOP + size * 0.36 + (L.length - 1) * lead;
}
// The logo hangs from the top right corner on its own black tab. It is silver, so it needs a dark background, and the film's walls are light.
function tab(g) {
  const h = 177, w = h * logo.naturalWidth / logo.naturalHeight, W = Math.round(w) + 56, x = 1080 - X - W, b = 231, shape = (d) => rr(g, x + d, -60, W - 2 * d, b + 60 - d, 26 - d);
  g.save(); g.shadowColor = 'rgba(20,20,26,.30)'; g.shadowBlur = 34; g.shadowOffsetY = 14; shape(0); g.fillStyle = '#0a0a0b'; g.fill(); g.restore();
  const q = g.createRadialGradient(x + W / 2, b * 0.45, 0, x + W / 2, b * 0.45, W * 0.72); q.addColorStop(0, '#141517'); q.addColorStop(1, '#050506'); shape(0); g.fillStyle = q; g.fill();   // the logo's own soft black
  shape(0.75); g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 1.5; g.stroke();
  g.imageSmoothingQuality = 'high'; g.drawImage(logo, x + 28, b - 19 - h, w, h);
}
export function overlay(g, t, cfg) {
  g.textBaseline = 'alphabetic'; g.fontKerning = 'normal';
  // soft light behind the words
  let v = 0, vh = 0, sw = 0; for (const s of COPY) { const k = (t < 1 && s === COPY[0] ? 1 : E.inOutSine(prog(t, s.a - 0.1, s.a + 0.6))) * (1 - E.inOutSine(prog(t, s.b - 0.2, s.b + 0.5))); v = Math.max(v, s.veil * k); vh += s.vh * k; sw += k; } vh = sw > 0 ? vh / sw : 800;
  const q = g.createLinearGradient(0, 0, 0, vh); [[0, 1], [0.5, 1], [0.68, 0.84], [0.82, 0.42], [0.92, 0.12], [1, 0]].forEach(([p, a]) => q.addColorStop(p, `rgba(241,240,236,${(a * v).toFixed(4)})`)); g.fillStyle = q; g.fillRect(0, 0, 1080, vh);
  // closing scene: light rises from the bottom, so the desk stays bright to the edge of the frame
  const foot = E.inOutSine(prog(t, 30.5, 31.6)); if (foot > 0) { const f = g.createLinearGradient(0, 1540, 0, 1920); [[0, 0], [0.16, 0.18], [0.36, 0.52], [0.6, 0.74], [1, 0.86]].forEach(([p, a]) => f.addColorStop(p, `rgba(239,238,234,${(a * foot).toFixed(4)})`)); g.fillStyle = f; g.fillRect(0, 1540, 1080, 380); }
  for (const s of COPY) {
    if (t < s.a || t > s.b) continue;
    if (s.head) { const y = headline(g, s.head, s.a, s.b, t); if (s.sup) s.sup.forEach((l, i) => { const k = soft(prog(t, s.a + 0.34 + i * 0.08, s.a + 1.05 + i * 0.08)), gone = out(prog(t, s.b - 0.32, s.b)); g.globalAlpha = Math.min(1, k * 1.2) * (1 - gone); txt(g, l, X, y + 82 + i * 60 + (1 - k) * 22 - gone * 18, SUP, 450, C.body, { track: -0.014 }); g.globalAlpha = 1; }); }
    if (s.list) {
      const size = Math.min(...s.list.map(([w]) => fit(g, w, 936 - 78, 66, -0.026))); s.list.forEach(([w], i) => { const a = Q.benefits[i] - 0.06, k = soft(prog(t, a, a + 0.7)), gone = out(prog(t, s.b - 0.32, s.b)); if (k <= 0) return; const y = 330 + i * 102, c = clamp(prog(t, a + 0.12, a + 0.5)), pc = c <= 0 ? 0 : E.outBack(c, 1.9);
        g.save(); g.globalAlpha = 1 - gone; g.save(); g.translate(X + 27, y - size * 0.355 - gone * 20); g.scale(pc, pc); check(g, 0, 0, 27); g.restore(); g.beginPath(); g.rect(0, y - size, 1080, size * 1.3); g.clip(); g.font = `${HW} ${size}px ${HEAD}`; g.letterSpacing = `${-0.026 * size}px`; g.fillStyle = C.ink; g.fillText(w, X + 78, y + (1 - k) * size * 1.25 - gone * 20); g.restore(); g.letterSpacing = '0px'; });
    }
  }
  tab(g);   // the logo, top right, from the first frame to the last
  // button: the site's pill with its round arrow badge. It and the line under it stay above y 1248: Meta asks for the bottom 35 % to be kept clear in Reels ads.
  const k = soft(prog(t, CTA_T, CTA_T + 0.85)); if (k > 0) {
    const h = 132, bd = 100, pad = 58, gap = 34, size = 48, F = `600 ${size}px ${HEAD}`; g.font = F; g.letterSpacing = `${-0.018 * size}px`; const tw = g.measureText(cfg.cta).width; g.letterSpacing = '0px';
    const w = pad + tw + gap + bd + (h - bd) / 2, cy = 722 + (1 - k) * 54, s = lerp(0.94, 1, k), glow = 0.42 + 0.12 * Math.sin((t - CTA_T) * 2.1 - 1.2), pill = () => rr(g, -w / 2, -h / 2, w, h, h / 2);
    g.save(); g.globalAlpha = Math.min(1, k * 1.5); g.translate(540, cy); g.scale(s, s);
    g.save(); g.shadowColor = `rgba(214,160,48,${glow * k})`; g.shadowBlur = 78; g.shadowOffsetY = 10; pill(); g.fillStyle = C.gold; g.fill(); g.shadowColor = 'rgba(70,48,10,.30)'; g.shadowBlur = 26; g.shadowOffsetY = 12; g.fill(); g.restore();
    pill(); g.fillStyle = grad(g, 0, -h / 2, 0, h / 2, '#DDB04E', '#C48F27'); g.fill();
    g.save(); g.clip(); const sx = lerp(-w * 0.75, w * 0.75, E.inOutSine(prog(t, CTA_T + 0.7, CTA_T + 1.7))), sh = g.createLinearGradient(sx - 120, 0, sx + 120, 40); [[0, 0], [0.5, 0.38], [1, 0]].forEach(([p, a]) => sh.addColorStop(p, `rgba(255,250,235,${a})`)); g.fillStyle = sh; g.fillRect(-w / 2, -h / 2, w, h); g.restore();
    rr(g, -w / 2 + 1.5, -h / 2 + 1.5, w - 3, h - 3, h / 2 - 1.5); g.strokeStyle = 'rgba(255,255,255,.34)'; g.lineWidth = 3; g.stroke();
    txt(g, cfg.cta, -w / 2 + pad, size * 0.355, size, 600, C.ink, { track: -0.018 });
    const bx = w / 2 - h / 2; g.beginPath(); g.arc(bx, 0, bd / 2, 0, 7); g.fillStyle = C.ink; g.fill(); g.save(); g.translate(bx, 0); g.scale(3.1, 3.1); g.translate(-8, -8); g.lineWidth = 1.5; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.stroke(new Path2D('M5 11 11 5M6 5h5v5')); g.restore(); g.restore();
  }
  if (cfg.url) { const u = soft(prog(t, CTA_T + 0.45, CTA_T + 1.15)); g.globalAlpha = u; txt(g, cfg.url, 540, 876 + (1 - u) * 18, 44, 550, C.ink, { align: 'center', track: -0.014 }); g.globalAlpha = 1; }
}
