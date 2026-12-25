// overlay.js: headlines, the silver logo and the button. Drawn on top of the 3-D picture, so wording, logo or web address can change without re-rendering it.
import { E, clamp, lerp, prog } from './lib/motion.js';
import { C, rr, grad, check, txt } from './lib/ui.js';
import { SilverLogo } from './logo.js';
import { camAt, inFront, Q } from './film.js';
const X = 72, HEAD = '"Geist"', HW = 660, TRACK = -0.032, bz = E.bezier(0.24, 0.2, 0.04, 1), soft = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : bz(x)), out = E.inCubic, LEADIN = 0.06;      // soft: gathers speed for three frames, then settles. LEADIN: so that it is felt on the beat
// a: starts to appear, b: has gone. Wording is exactly as briefed. *word*: the key word, in the site's gold fade.
export const COPY = [
  { a: -2, b: 3.32, head: ['STOP COPYING', 'DATA *MANUALLY*'], sup: ['Your team deserves better', 'than repetitive admin.'], veil: 0.46 },
  { a: 4.2, b: 7.75, head: ['Too Many Tools.', 'Too Much', '*Manual Work.*'], veil: 0.34 },
  { a: 8.35, b: 12.15, head: ['*CONNECT*', 'YOUR TOOLS'], sup: ['Let your systems communicate', 'automatically.'], veil: 0.34 },
  { a: 13.42, b: 18.7, head: ['ONE ACTION.', 'MULTIPLE', '*AUTOMATED TASKS.*'], sup: ['Less manual work.', 'More connected operations.'], veil: 0.40 },
  { a: 19.7, b: 24.55, list: [['REDUCE REPETITIVE TASKS', 0], ['IMPROVE DATA ACCURACY', 1], ['FREE UP YOUR TEAM\u2019S TIME', 2]], veil: 0.80, whole: 1 },
  { a: 25.1, b: 29.6, head: ['YOUR BUSINESS.', '*CONNECTED.*'], sup: ['Build smarter workflows', 'that work for you.'], veil: 0.34 },
  { a: 30.7, b: 99, head: ['STOP COPYING', 'DATA *MANUALLY*'], sup: ['Start automating your', 'business workflows today.'], veil: 0.42 },
];
const CTA = Q.button;
const SIZE = 104, LEAD = 106, TOP = 300, SUP = 46;
let logo = null;
export async function loadOverlay() { logo = await new SilverLogo().load('assets'); }

const bare = (s) => s.replace(/\*/g, '');
function fit(g, s, max, size, track = TRACK) { g.font = `${HW} ${size}px ${HEAD}`; g.letterSpacing = `${track * size}px`; const m = g.measureText(bare(s)).width; g.letterSpacing = '0px'; return m > max ? size * max / m : size; }
// The site's headline fade: ink, then deep gold, then gold. It runs a little past the word, so the last letter keeps enough contrast.
const fade = (g, x, y, w, size) => { const e = w * 1.13, q = g.createLinearGradient(x, y - size * 0.8, x + e, y - size * 0.8 + Math.min(e * 0.176, size)); [[0, C.ink], [0.2, C.ink], [0.78, C.goldText], [1, C.gold]].forEach((v) => q.addColorStop(...v)); return q; };
// A line of large type. It rises out of a soft edge, with the same motion blur as the room: drawn several times while the shutter is open, and averaged.
function rising(g, S, y, size, low, draw) {
  const open = 1 / 60, a = low(0), n = clamp(Math.ceil(Math.abs(low(open) - a) / 1.1), 1, 14); if (n === 1 && Math.abs(a) < 0.3) return draw(g, a);
  const H = Math.ceil(size * 2.2), top = Math.floor(y - size * 1.5), W = Math.round(1080 * S), HS = Math.round(H * S), q = pad(0, W, HS); q.setTransform(S, 0, 0, S, 0, -top * S); q.textBaseline = 'alphabetic'; q.fontKerning = 'normal';
  q.globalCompositeOperation = 'lighter'; q.globalAlpha = 1 / n; for (let j = 0; j < n; j++) draw(q, low((j + 0.5) / n * open));
  const e = q.createLinearGradient(0, y + size * 0.25, 0, y + size * 0.52); for (let i = 0; i <= 6; i++) e.addColorStop(i / 6, `rgba(0,0,0,${(0.5 + 0.5 * Math.cos(Math.PI * i / 6)).toFixed(3)})`); q.globalCompositeOperation = 'destination-in'; q.globalAlpha = 1; q.fillStyle = e; q.fillRect(0, top, 1080, H);
  g.drawImage(pads[0], 0, top, W / S, HS / S);
}
const leaving = (t, b) => 1 - E.inOutSine(prog(t, b - 0.34, b)), arriving = (t, a) => E.inOutSine(prog(t, a, a + 0.2));      // arriving: only a hint of the first slivers of the letters, full strength once they can be read
function headline(g, L, a, b, t, S) {
  const size = Math.min(...L.map((s) => fit(g, s, 936, SIZE))), lead = LEAD * size / SIZE * (L[0] === L[0].toUpperCase() ? 1 : 1.03);
  L.forEach((s, i) => { const t0 = a - LEADIN + i * 0.09, y = TOP + size * 0.36 + i * lead, low = (u) => (1 - soft(prog(t + u, t0, t0 + 0.8))) * size * 1.24 - out(prog(t + u, b - 0.34, b)) * 26; if (t + 1 / 60 <= t0) return; g.save(); g.globalAlpha = leaving(t, b) * arriving(t, t0);
    rising(g, S, y, size, low, (q, dy) => { q.font = `${HW} ${size}px ${HEAD}`; q.letterSpacing = `${TRACK * size}px`; let x = X - size * 0.05; s.split('*').forEach((part, n) => { if (!part) return; const w = q.measureText(part).width; q.fillStyle = n % 2 ? fade(q, x, y + dy, w, size) : C.ink; q.fillText(part, x, y + dy); x += w; }); q.letterSpacing = '0px'; }); g.restore(); });
  return TOP + size * 0.36 + (L.length - 1) * lead;
}
// What is in front of the wall, painted as a mask: one thin layer for every moment that the shutter is open.
const mask = (cover) => (q) => { q.globalCompositeOperation = 'lighter';
  const fill = (L, o) => { if (!L.length) return; q.fillStyle = `rgba(0,0,0,${o / cover.length})`; q.beginPath(); for (const { p } of L) { p.forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](x, y)); q.closePath(); } q.fill(); };
  for (const L of cover) { fill(L.filter((e) => e.a > 0.99), 1); for (const e of L) if (e.a <= 0.99) fill([e], e.a); } };
// The words and their light belong to the wall. So whatever flies past, or stands lower down in the light, is put back in front of them, exactly as it was filmed.
const LIT = 944, pads = [];
const pad = (i, w, h) => { const c = pads[i] ||= document.createElement('canvas'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const q = c.getContext('2d', { willReadFrequently: true }); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.clearRect(0, 0, w, h); return q; };
function onWall(g, t, S, draw) {
  const cover = inFront(t, [0, 0, 1080, LIT]); if (!cover) return draw(); const w = Math.round(1080 * S), h = Math.round(LIT * S), was = pad(1, w, h); was.drawImage(g.canvas, 0, 0, w, h, 0, 0, w, h);
  draw(); const m = pad(2, w, h); m.scale(S, S); mask(cover)(m); was.globalCompositeOperation = 'destination-in'; was.drawImage(pads[2], 0, 0); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(pads[1], 0, 0); g.restore();
}
// That light falls on the pale wall only. Dark things in front of it, such as hair, leaves and the laptop's frame, stay as dark as they were filmed.
const LIGHT = [244, 243, 240], DOWN = [[0, 1], [0.6, 1], [0.8, 0.5], [0.92, 0.14], [1, 0]];
const down = (y) => { const k = y / 740; for (let i = 1; i < DOWN.length; i++) if (k <= DOWN[i][0]) return lerp(DOWN[i - 1][1], DOWN[i][1], (k - DOWN[i - 1][0]) / (DOWN[i][0] - DOWN[i - 1][0])); return 0; };
function lighten(g, S, v, all) {
  const w = Math.round(1080 * S), h = Math.round(LIT * S), img = g.getImageData(0, 0, w, h), d = img.data;
  for (let y = 0, i = 0; y < h; y++) { const dy = ((y / S - 420) / 520) ** 2, flat = v * all * down(y / S);
    for (let x = 0; x < w; x++, i += 4) { const r = 1 - dy - ((x / S - 330) / 900) ** 2, a = flat + (r > 0 ? v * (1 - all) * r * r * (1 - flat) : 0); if (a < 0.002) continue;
      const m = clamp((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 - 62) / 70), k = a * m * m * (3 - 2 * m); if (k > 0) for (let c = 0; c < 3; c++) { const e = LIGHT[c] - d[i + c]; if (e > 0) d[i + c] += e * k; } } }
  g.putImageData(img, 0, 0);
}
// The logo: polished silver, hanging in the room at the top right. The window light slides over it as the camera moves, it casts a shadow on the
// wall like everything else, and whatever flies past in the room passes in front of it. A glint runs across at the start, when the automation switches on, and at the end.
const GLINT = [[0.55, 1.25, 0.9], [Q.active + 0.05, 1.0, 1], [CTA + 1.5, 1.3, 1.1]];
function sign(g, t, S) {
  const c = camAt(t), a = GLINT.find(([t0, d]) => t > t0 && t < t0 + d), k = a ? prog(t, a[0], a[0] + a[1]) : 0, w = 236;
  const cover = inFront(t, [752, 0, 1050, 292]), over = cover ? mask(cover) : null;
  logo.draw(g, g.canvas, { x: 1080 - X - w, y: 30, w, s: S, pan: [c.p[0] * 0.9 + t * 0.012, c.p[1] * 0.75], tilt: [clamp(c.p[0] * 0.10, -0.05, 0.05), 0], sheen: a ? a[2] * Math.sin(Math.PI * k) ** 0.6 : 0, sweep: lerp(-0.85, 0.85, E.inOutSine(k)), over });
}
function words(g, t, S) {
  // A little extra light on the wall behind the words. It fades to the right, so the corner with the logo keeps the room's own light and shadow.
  let v = 0, all = 0; for (const s of COPY) { const k = (t < 1 && s === COPY[0] ? 1 : E.inOutSine(prog(t, s.a - 0.1, s.a + 0.6))) * (1 - E.inOutSine(prog(t, s.b - 0.2, s.b + 0.5))); v = Math.max(v, s.veil * k); if (s.whole) all = k; }
  if (v > 0.002) lighten(g, S, v, all);
  for (const s of COPY) {
    if (t < s.a - LEADIN || t > s.b) continue;
    if (s.head) { const y = headline(g, s.head, s.a, s.b, t, S); if (s.sup) s.sup.forEach((l, i) => { const t0 = s.a + 0.30 + i * 0.08, k = soft(prog(t, t0, t0 + 0.8)), gone = out(prog(t, s.b - 0.34, s.b)); g.globalAlpha = E.inOutSine(prog(t, t0, t0 + 0.42)) * leaving(t, s.b); txt(g, l, X, y + 82 + i * 60 + (1 - k) * 22 - gone * 18, SUP, 450, C.body, { track: -0.014 }); g.globalAlpha = 1; }); }
    if (s.list) {
      const size = Math.min(...s.list.map(([w]) => fit(g, w, 936 - 78, 66, -0.026))); s.list.forEach(([w], i) => { const a = Q.benefits[i] - 0.06 - LEADIN, low = (u) => (1 - soft(prog(t + u, a, a + 0.75))) * size * 1.28 - out(prog(t + u, s.b - 0.34, s.b)) * 20, gone = out(prog(t, s.b - 0.34, s.b)); if (t + 1 / 60 <= a) return; const y = 330 + i * 102, c = clamp(prog(t, a + 0.18, a + 0.56)), pc = c <= 0 ? 0 : E.outBack(c, 1.9);
        g.save(); g.globalAlpha = leaving(t, s.b); g.save(); g.translate(X + 27, y - size * 0.355 - gone * 20); g.scale(pc, pc); check(g, 0, 0, 27); g.restore();
        g.globalAlpha = leaving(t, s.b) * arriving(t, a); rising(g, S, y, size, low, (q, dy) => { q.font = `${HW} ${size}px ${HEAD}`; q.letterSpacing = `${-0.026 * size}px`; q.fillStyle = C.ink; q.fillText(w, X + 78, y + dy); q.letterSpacing = '0px'; }); g.restore(); });
    }
  }
}
export function overlay(g, t, cfg, S = 1) {
  g.textBaseline = 'alphabetic'; g.fontKerning = 'normal'; onWall(g, t, S, () => words(g, t, S)); sign(g, t, S);
  // button: the site's pill with its round arrow badge, as wide as the text margins, so it lines up with the headline and the logo. It and the line under it stay above y 1248: Meta asks for the bottom 35 % to be kept clear in Reels ads.
  const k = soft(prog(t, CTA - 0.12, CTA + 0.78)), seen = E.inOutSine(prog(t, CTA - 0.12, CTA + 0.24)); if (k > 0) {      // half there just as its chime sounds
    const h = 132, bd = 100, w = 1080 - 2 * X, room = w - bd - (h - bd) / 2, long = (px) => { g.font = `600 ${px}px ${HEAD}`; g.letterSpacing = `${-0.018 * px}px`; const m = g.measureText(cfg.cta).width; g.letterSpacing = '0px'; return m; };
    const size = Math.min(48, 48 * (room - 88) / long(48)), side = (room - long(size)) / 2 + 12, cy = 722 + (1 - k) * 54, s = lerp(0.94, 1, k), glow = 0.42 + 0.12 * Math.sin((t - CTA) * 2.1 - 1.2), pill = () => rr(g, -w / 2, -h / 2, w, h, h / 2);
    g.save(); g.globalAlpha = seen; g.translate(540, cy); g.scale(s, s);
    g.save(); for (const [c, bl, dx, dy] of [[`rgba(206,152,44,${(glow * 0.5 * k).toFixed(3)})`, 64, 0, 12], ['rgba(44,36,20,.16)', 52, 20, 30], ['rgba(44,34,14,.30)', 15, 5, 8]]) { g.shadowColor = c; g.shadowBlur = bl * S; g.shadowOffsetX = dx * S; g.shadowOffsetY = dy * S; pill(); g.fillStyle = C.gold; g.fill(); } g.restore();      // lit from the upper left, like the room
    pill(); g.fillStyle = grad(g, 0, -h / 2, 0, h / 2, '#DDB04E', '#C48F27'); g.fill();
    g.save(); g.clip(); const sx = lerp(-w * 0.75, w * 0.75, E.inOutSine(prog(t, CTA + 0.7, CTA + 1.7))), sh = g.createLinearGradient(sx - 120, 0, sx + 120, 40); [[0, 0], [0.5, 0.38], [1, 0]].forEach(([p, a]) => sh.addColorStop(p, `rgba(255,250,235,${a})`)); g.fillStyle = sh; g.fillRect(-w / 2, -h / 2, w, h); g.restore();
    rr(g, -w / 2 + 1.5, -h / 2 + 1.5, w - 3, h - 3, h / 2 - 1.5); g.strokeStyle = 'rgba(255,255,255,.34)'; g.lineWidth = 3; g.stroke();
    txt(g, cfg.cta, -w / 2 + side, size * 0.355, size, 600, C.ink, { track: -0.018 });
    const bx = w / 2 - h / 2; g.beginPath(); g.arc(bx, 0, bd / 2, 0, 7); g.fillStyle = C.ink; g.fill(); g.save(); g.translate(bx, 0); g.scale(3.1, 3.1); g.translate(-8, -8); g.lineWidth = 1.5; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.stroke(new Path2D('M5 11 11 5M6 5h5v5')); g.restore(); g.restore();
  }
  if (cfg.url) { const u = soft(prog(t, CTA + 0.28, CTA + 1.08)); g.globalAlpha = E.inOutSine(prog(t, CTA + 0.28, CTA + 0.70)); txt(g, cfg.url, 540, 876 + (1 - u) * 18, 44, 550, C.ink, { align: 'center', track: -0.014 }); g.globalAlpha = 1; }
}
