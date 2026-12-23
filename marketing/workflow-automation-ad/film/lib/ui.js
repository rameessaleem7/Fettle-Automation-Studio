// ui.js: every piece of software interface in the film, drawn with real type. All names, addresses and numbers are made up.
export const C = { ink: '#141D33', navy: '#1B2540', navyA: '#2B3759', navyB: '#18213D', edge: '#141B31', orange: '#FF7A1A', orangeA: '#FF9142', orangeB: '#F2630D', orangeText: '#D9540B',
  teal: '#1FB5A6', tealA: '#2CC7B6', tealB: '#0E9384', tealD: '#0B7F73', white: '#FFFFFF', sub: '#AEB9D2', paper: '#FFFFFF', g1: '#F5F7F9', g2: '#E6EAEF', g3: '#CBD2DB', g4: '#8B96A8', g5: '#56627A' };
let ICONS = {};
export async function loadUi() {
  const F = [['Inter', 400, 'Inter-Regular'], ['Inter', 500, 'Inter-Medium'], ['Inter', 600, 'Inter-SemiBold'], ['Inter', 700, 'Inter-Bold'],
    ['Inter Display', 600, 'InterDisplay-SemiBold'], ['Inter Display', 700, 'InterDisplay-Bold'], ['Inter Display', 800, 'InterDisplay-ExtraBold']];
  await Promise.all(F.map(async ([f, w, file]) => { const ff = new FontFace(f, `url(fonts/${file}.otf)`, { weight: String(w) }); document.fonts.add(await ff.load()); }));
  const raw = await (await fetch('assets/icons.json')).json();
  for (const k in raw) ICONS[k] = raw[k].map(([tag, a]) => {
    const n = (x) => parseFloat(a[x] || 0), p = new Path2D();
    if (tag === 'path') return new Path2D(a.d);
    if (tag === 'circle') p.arc(n('cx'), n('cy'), n('r'), 0, 7);
    else if (tag === 'ellipse') p.ellipse(n('cx'), n('cy'), n('rx'), n('ry'), 0, 0, 7);
    else if (tag === 'rect') p.roundRect(n('x'), n('y'), n('width'), n('height'), n('rx') || 0);
    else if (tag === 'line') { p.moveTo(n('x1'), n('y1')); p.lineTo(n('x2'), n('y2')); }
    else { const v = a.points.trim().split(/[\s,]+/).map(Number); for (let i = 0; i < v.length; i += 2) p[i ? 'lineTo' : 'moveTo'](v[i], v[i + 1]); if (tag === 'polygon') p.closePath(); }
    return p;
  });
}
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.textBaseline = 'alphabetic'; g.fontKerning = 'normal'; return [c, g]; };
export const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
export const box = (g, x, y, w, h, r, fill, stroke, lw = 2) => { rr(g, x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
export const grad = (g, x0, y0, x1, y1, a, b) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
export function icon(g, name, x, y, size, color, sw = 2) {             // x, y = centre
  if (!ICONS[name]) throw new Error('no icon ' + name);
  g.save(); g.translate(x - size / 2, y - size / 2); g.scale(size / 24, size / 24); g.lineWidth = sw; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = color; for (const p of ICONS[name]) g.stroke(p); g.restore();
}
export function txt(g, s, x, y, size, weight = 500, color = C.white, { fam = 'Inter', align = 'left', track = 0 } = {}) {
  g.font = `${weight} ${size}px "${fam}"`; g.letterSpacing = `${track * size}px`; g.textAlign = align; g.fillStyle = color; g.fillText(s, x, y); const w = g.measureText(s).width; g.letterSpacing = '0px'; g.textAlign = 'left'; return w;
}
export function tile(g, x, y, s, name, { a = C.orangeA, b = C.orangeB, sw = 2, k = 0.56, col = C.white } = {}) {
  box(g, x, y, s, s, s * 0.25, grad(g, x, y, x + s * 0.4, y + s, a, b)); rr(g, x + 1.5, y + 1.5, s - 3, s - 3, s * 0.24); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 3; g.stroke();
  icon(g, name, x + s / 2, y + s / 2, s * k, col, sw);
}
export function navy(g, w, h, a = C.navyA, b = C.navyB) {
  g.fillStyle = grad(g, 0, 0, w * 0.35, h, a, b); g.fillRect(0, 0, w, h);
  const q = g.createRadialGradient(w * 0.12, 0, 0, w * 0.12, 0, w * 0.9); q.addColorStop(0, 'rgba(255,255,255,.075)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
}
export function check(g, x, y, r, { fill = [C.tealA, C.tealB], col = C.white } = {}) {
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = grad(g, x, y - r, x, y + r, ...fill); g.fill();
  g.beginPath(); g.moveTo(x - r * 0.42, y + r * 0.03); g.lineTo(x - r * 0.1, y + r * 0.34); g.lineTo(x + r * 0.45, y - r * 0.3); g.lineWidth = r * 0.2; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = col; g.stroke();
}
const lines = (s) => s.split('|');

// ---------------------------------------------------------------- Scene 2: the six separate apps (1080 x 690)
export const APPS = [['CRM', 'users'], ['Email', 'mail'], ['Spreadsheets', 'table-2'], ['Customer|Database', 'database'], ['Accounting|Software', 'calculator'], ['Project|Management', 'square-kanban']];
export function appCard(i) {
  const [c, g] = canvas(1080, 690), [name, ic] = APPS[i], L = lines(name); navy(g, 1080, 690);
  tile(g, 60, 60, 176, ic);
  if (L.length === 1) txt(g, L[0], 280, 178, 88, 600, C.white, { track: -0.015 }); else { txt(g, L[0], 280, 138, 80, 600, C.white, { track: -0.015 }); txt(g, L[1], 280, 228, 80, 600, C.white, { track: -0.015 }); }
  const y0 = 316, row = (y, h = 134) => box(g, 60, y, 960, h, 26, 'rgba(255,255,255,.07)');
  const person = (y, n, tag, col) => { row(y); g.beginPath(); g.arc(134, y + 67, 38, 0, 7); g.fillStyle = 'rgba(255,255,255,.16)'; g.fill(); txt(g, n.replace(/[^A-Z]/g, ''), 134, y + 80, 34, 600, C.white, { align: 'center' }); txt(g, n, 200, y + 84, 50, 500); txt(g, tag, 984, y + 82, 42, 500, col, { align: 'right' }); };
  if (i === 0) { person(y0, 'J. Carter', 'New lead', C.orangeA); person(y0 + 156, 'A. Patel', 'Contacted', C.sub); }
  if (i === 1) { [['Quote request', '09:12'], ['Order update', '08:47']].forEach(([a, b], k) => { const y = y0 + k * 156; row(y); g.beginPath(); g.arc(112, y + 67, 13, 0, 7); g.fillStyle = C.orange; g.fill(); txt(g, a, 156, y + 84, 50, 500); txt(g, b, 984, y + 82, 42, 500, C.sub, { align: 'right' }); }); }
  if (i === 2) { for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) box(g, 60 + k * 324, y0 + r * 102, 312, 90, 14, r ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.17)');
    [['Name', 'Order', 'Status'], ['J. Carter', '2051', 'Open'], ['A. Patel', '2052', 'Open']].forEach((R, r) => R.forEach((v, k) => txt(g, v, 84 + k * 324, y0 + 61 + r * 102, 44, r ? 400 : 600, r ? C.white : C.sub))); }
  if (i === 3) { [['Customer ID', 'C-0318'], ['Last update', '3 weeks ago']].forEach(([a, b], k) => { const y = y0 + k * 156; row(y); txt(g, a, 96, y + 84, 46, 500, C.sub); txt(g, b, 984, y + 84, 48, 500, C.white, { align: 'right' }); }); }
  if (i === 4) { [['INV-1042', 'Unpaid', C.orangeA], ['INV-1041', 'Paid', C.sub]].forEach(([a, b, col], k) => { const y = y0 + k * 156; row(y); icon(g, 'receipt-text', 126, y + 67, 58, C.sub, 1.8); txt(g, a, 184, y + 84, 50, 500); txt(g, b, 984, y + 84, 44, 500, col, { align: 'right' }); }); }
  if (i === 5) { ['To do', 'Doing', 'Done'].forEach((n, k) => { const x = 60 + k * 326; box(g, x, y0, 308, 290, 24, 'rgba(255,255,255,.06)'); txt(g, n, x + 26, y0 + 58, 42, 600, C.sub); for (let r = 0; r < [2, 1, 1][k]; r++) { box(g, x + 22, y0 + 86 + r * 94, 264, 78, 16, 'rgba(255,255,255,.14)'); box(g, x + 44, y0 + 118 + r * 94, [150, 190, 120][(k + r) % 3], 14, 7, 'rgba(255,255,255,.5)'); } }); }
  return c;
}
// ---------------------------------------------------------------- Scene 3: nodes and the engine
export function nodeCard(name, ic, sub, subCol = C.sub) {
  const [c, g] = canvas(900, 640); navy(g, 900, 640); tile(g, 60, 60, 210, ic); txt(g, name, 58, 424, 124, 600, C.white, { track: -0.02 });
  txt(g, sub, 62, 540, 66, 500, subCol); return c;
}
export function engineCard(on) {
  const [c, g] = canvas(1060, 1060);
  if (on) navy(g, 1060, 1060, '#25BFAF', '#0B8478'); else navy(g, 1060, 1060);
  tile(g, 80, 80, 270, 'workflow', on ? { a: '#FFFFFF', b: '#E3F6F3', col: C.tealB, sw: 1.9 } : { sw: 1.9 });
  g.beginPath(); g.arc(900 - (on ? 0 : 0), 130, 26, 0, 7); g.fillStyle = on ? '#FFFFFF' : 'rgba(255,255,255,.28)'; g.fill();
  txt(g, 'Automation', 78, 510, 158, 600, C.white, { track: -0.025 }); txt(g, on ? 'Active' : 'Connecting', 82, 622, 84, 500, on ? '#E2FBF7' : C.sub);
  for (let i = 0; i < 3; i++) box(g, 80 + i * 312, 720, 276, 260, 60, 'rgba(10,16,34,.20)', 'rgba(255,255,255,.12)', 3); return c;
}
export function miniTile(ic) { const [c, g] = canvas(256, 256); navy(g, 256, 256, '#33416A', '#1C2644'); icon(g, ic, 128, 128, 132, C.orangeA, 2); return c; }
export function hubCard() {
  const [c, g] = canvas(720, 640); navy(g, 720, 640, '#25BFAF', '#0B8478'); tile(g, 250, 78, 220, 'workflow', { a: '#FFFFFF', b: '#E3F6F3', col: C.tealB, sw: 1.9 });
  txt(g, 'Automation', 360, 430, 112, 600, C.white, { align: 'center', track: -0.02 }); txt(g, 'Active', 360, 528, 74, 500, '#E2FBF7', { align: 'center' }); return c;
}
// ---------------------------------------------------------------- Scene 4: six steps
export const STEPS = [['New enquiry|received', 'inbox', 'J. Carter, website form'], ['Customer details|captured', 'clipboard-list', 'Name, email, phone'], ['Added to|CRM', 'user-plus', 'New contact created'],
  ['Spreadsheet record|created', 'file-spreadsheet', 'Row added to Enquiries'], ['Confirmation email|sent', 'mail', 'j.carter@example.com'], ['Team|notified', 'bell-ring', 'Alert on dashboard']];
export function stepCard(i, done) {
  const [c, g] = canvas(1040, 646), [name, ic, sub] = STEPS[i], L = lines(name); if (done) navy(g, 1040, 646); else navy(g, 1040, 646, '#26304D', '#1A2340');
  if (done) tile(g, 58, 56, 184, ic); else { box(g, 58, 56, 184, 184, 46, 'rgba(255,255,255,.08)'); icon(g, ic, 150, 148, 104, '#8794B4', 2); }
  L.forEach((s, k) => txt(g, s, 58, 356 + k * 98, 88, 600, done ? C.white : '#C3CCE0', { track: -0.02 }));
  txt(g, done ? sub : 'Waiting', 60, 574, 58, 500, done ? C.sub : '#8794B4'); return c;
}
export function stepRow(i) {
  const [c, g] = canvas(1360, 400), [name, ic] = STEPS[i], L = lines(name); navy(g, 1360, 400); tile(g, 60, 80, 240, ic);
  L.forEach((s, k) => txt(g, s, 350, 182 + k * 94, 77, 600, C.white, { track: -0.02 })); return c;
}
export function stepWide(i) {                                              // the same step, one line, for the wide list
  const [c, g] = canvas(1900, 380), [name, ic] = STEPS[i]; navy(g, 1900, 380); tile(g, 64, 78, 224, ic); txt(g, name.replace('|', ' '), 350, 223, 95, 600, C.white, { track: -0.02 }); return c;
}
// ---------------------------------------------------------------- Scene 6: the ecosystem
export const ECO = [['Customer|management', 'users'], ['Data|processing', 'refresh-cw'], ['Email|automation', 'mail-check'], ['Reporting|dashboards', 'chart-column'], ['Task|management', 'list-checks'], ['Business|notifications', 'bell-ring']];
export function ecoCard(i) {
  const [c, g] = canvas(1020, 640), [name, ic] = ECO[i], L = lines(name); navy(g, 1020, 640); tile(g, 60, 60, 210, ic); L.forEach((s, k) => txt(g, s, 60, 420 + k * 118, 108, 600, C.white, { track: -0.02 })); return c;
}
export function badge() { const [c, g] = canvas(256, 256); check(g, 128, 128, 122); return c; }
export function port() { const [c, g] = canvas(128, 128); g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fillStyle = C.orange; g.fill(); g.beginPath(); g.arc(64, 64, 34, 0, 7); g.fillStyle = '#fff'; g.fill(); return c; }
export function toast() {
  const [c, g] = canvas(1040, 300); g.fillStyle = '#fff'; g.fillRect(0, 0, 1040, 300); check(g, 150, 150, 82); txt(g, 'Workflow complete', 276, 138, 78, 600, C.ink, { track: -0.02 }); txt(g, '6 of 6 tasks done', 278, 226, 62, 500, C.g5); return c;
}
// ---------------------------------------------------------------- Scene 2: records drifting about
export function chip(name, ic) { const [c, g] = canvas(520, 150); g.fillStyle = '#fff'; g.fillRect(0, 0, 520, 150); box(g, 24, 24, 102, 102, 28, '#FFE9DA'); icon(g, ic, 75, 75, 62, C.orangeB, 2.1); txt(g, name, 154, 98, 66, 600, C.ink, { track: -0.015 }); return c; }
export function dupTag() { const [c, g] = canvas(380, 110); g.fillStyle = C.orangeB; g.fillRect(0, 0, 380, 110); icon(g, 'copy', 62, 55, 52, '#fff', 2.3); txt(g, 'Duplicate', 104, 74, 54, 600, '#fff'); return c; }

// ---------------------------------------------------------------- Scene 1: white windows (1080 x 690)
export const PEOPLE = [['J. Carter', 'j.carter@example.com', '020 7946 0101'], ['A. Patel', 'a.patel@example.com', '020 7946 0118'], ['M. Evans', 'm.evans@example.com', '020 7946 0124'], ['S. Khan', 's.khan@example.com', '020 7946 0137'],
  ['L. Brown', 'l.brown@example.com', '020 7946 0149'], ['R. Osei', 'r.osei@example.com', '020 7946 0152'], ['T. Novak', 't.novak@example.com', '020 7946 0166'], ['E. Walsh', 'e.walsh@example.com', '020 7946 0173'],
  ['N. Price', 'n.price@example.com', '020 7946 0181'], ['C. Hughes', 'c.hughes@example.com', '020 7946 0190']];
function winBar(g, w, title, ic, hh = 96) {
  g.fillStyle = '#DCE3EB'; g.fillRect(0, 0, w, hh); g.fillStyle = '#C6CFDA'; g.fillRect(0, hh - 3, w, 3); icon(g, ic, 58, hh / 2, hh * 0.5, C.g5, 2); txt(g, title, 100, hh / 2 + hh * 0.165, hh * 0.46, 600, C.ink);
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(w - 44 - i * 42, hh / 2, 10, 0, 7); g.fillStyle = '#A9B5C3'; g.fill(); }
}
export const WINS = [['Customer list', 'table-2'], ['Inbox', 'mail'], ['Orders', 'sheet'], ['Contacts', 'contact'], ['Invoices', 'receipt-text'], ['Project tracker', 'square-kanban']];
export function win(i) {
  const [c, g] = canvas(1080, 690); g.fillStyle = '#fff'; g.fillRect(0, 0, 1080, 690); winBar(g, 1080, ...WINS[i]); const y0 = 96;
  const table = (cols, rows, xs, sz = 38, rh = 84) => { g.fillStyle = '#F6F8FA'; g.fillRect(0, y0, 1080, rh); rows.unshift(cols); rows.forEach((R, r) => { R.forEach((v, k) => txt(g, v, xs[k] + 26, y0 + rh * r + rh * 0.64, sz, r ? 400 : 600, r ? C.ink : C.g5)); g.fillStyle = '#E3E7EC'; g.fillRect(0, y0 + rh * (r + 1) - 1, 1080, 2); }); xs.slice(1).forEach((x) => { g.fillStyle = '#E3E7EC'; g.fillRect(x, y0, 2, 690); }); };
  if (i === 0) table(['Name', 'Email', 'Phone'], PEOPLE.slice(0, 6).map((p) => [...p]), [0, 250, 760], 36);
  if (i === 1) [['J. Carter', 'Quote request', '09:12', 1], ['A. Patel', 'Order update', '08:47', 1], ['M. Evans', 'Change of address', '08:20', 0], ['S. Khan', 'Invoice query', 'Tue', 1], ['L. Brown', 'New enquiry', 'Tue', 0]].forEach(([a, b, d, u], r) => { const y = y0 + r * 119; if (u) { g.beginPath(); g.arc(42, y + 60, 11, 0, 7); g.fillStyle = C.orange; g.fill(); } txt(g, a, 78, y + 52, 40, u ? 600 : 400, C.ink); txt(g, b, 78, y + 98, 36, 400, C.g5); txt(g, d, 1040, y + 54, 34, 400, C.g4, { align: 'right' }); g.fillStyle = '#E8ECF0'; g.fillRect(40, y + 117, 1000, 2); });
  if (i === 2) table(['Order', 'Customer', 'Status', 'Sent'], [['2051', 'J. Carter', 'Open', 'No'], ['2052', 'A. Patel', 'Open', 'No'], ['2053', 'M. Evans', 'Packed', 'No'], ['2054', 'S. Khan', 'Open', 'No'], ['2055', 'L. Brown', 'Closed', 'Yes'], ['2056', 'R. Osei', 'Open', 'No']], [0, 230, 560, 850], 38);
  if (i === 3) for (let k = 0; k < 6; k++) { const x = 40 + (k % 2) * 510, y = y0 + 36 + Math.floor(k / 2) * 184; box(g, x, y, 490, 160, 20, '#F5F7F9', '#E3E7EC'); g.beginPath(); g.arc(x + 80, y + 80, 44, 0, 7); g.fillStyle = ['#D9E2EF', '#FFE3D0', '#D5EEEA'][k % 3]; g.fill(); txt(g, PEOPLE[k][0].replace(/[^A-Z]/g, ''), x + 80, y + 93, 36, 600, C.g5, { align: 'center' }); txt(g, PEOPLE[k][0], x + 146, y + 74, 40, 600, C.ink); txt(g, PEOPLE[k][2], x + 146, y + 118, 32, 400, C.g5); }
  if (i === 4) [['INV-1042', 'J. Carter', 'Unpaid'], ['INV-1041', 'A. Patel', 'Paid'], ['INV-1040', 'S. Khan', 'Unpaid'], ['INV-1039', 'T. Novak', 'Paid'], ['INV-1038', 'E. Walsh', 'Overdue']].forEach(([a, b, s], r) => { const y = y0 + r * 119; txt(g, a, 48, y + 74, 40, 600, C.ink); txt(g, b, 330, y + 74, 40, 400, C.g5); const hot = s !== 'Paid'; box(g, 820, y + 32, 212, 60, 30, hot ? '#FFE9DA' : '#EEF1F4'); txt(g, s, 926, y + 74, 34, 600, hot ? C.orangeText : C.g5, { align: 'center' }); g.fillStyle = '#E8ECF0'; g.fillRect(40, y + 117, 1000, 2); });
  if (i === 5) ['To do', 'Doing', 'Done'].forEach((n, k) => { const x = 32 + k * 344; box(g, x, y0 + 30, 328, 540, 20, '#F1F4F7'); txt(g, n, x + 26, y0 + 88, 38, 600, C.g5); const items = [['Update CRM', 'Send quotes', 'Chase invoice'], ['Copy orders', 'Weekly report'], ['File receipts']][k]; items.forEach((s, r) => { box(g, x + 18, y0 + 116 + r * 134, 292, 112, 16, '#fff', '#DFE4EA'); txt(g, s, x + 40, y0 + 168 + r * 134, 34, 500, C.ink); box(g, x + 40, y0 + 190 + r * 134, 130, 12, 6, '#D6DCE4'); }); });
  rr(g, 3, 3, 1074, 684, 46); g.strokeStyle = '#B4BFCC'; g.lineWidth = 6; g.stroke(); return c;
}
// The laptop screen while the person is copying by hand. s: which cell is picked, what has been pasted, "Copied" label.
export const SCR = { w: 1600, h: 1000, cellName: [150, 252], cellMail: [470, 252], cellTel: [150, 336], fName: [1230, 330], fMail: [1230, 520], fTel: [1230, 710] };
export function manualScreen(g, s = {}) {
  const { pick = 0, copied = 0, nm = 0, em = 0, focus = 0, blink = 1 } = s; g.fillStyle = '#C9D2DC'; g.fillRect(0, 0, 1600, 1000);
  g.fillStyle = '#fff'; rr(g, 24, 30, 900, 940, 18); g.fill(); g.save(); rr(g, 24, 30, 900, 940, 18); g.clip(); g.translate(24, 30); winBar(g, 900, 'Customer list', 'table-2', 84);
  const xs = [0, 268], rh = 84, y0 = 84; g.fillStyle = '#F4F6F8'; g.fillRect(0, y0, 900, rh); ['Name', 'Email'].forEach((v, k) => txt(g, v, xs[k] + 26, y0 + 54, 36, 600, C.g5));
  for (let r = 0; r < 10; r++) { const p = PEOPLE[r % 10]; txt(g, p[0], 26, y0 + rh * (r + 1) + 55, 40, 400, C.ink); txt(g, p[1], 294, y0 + rh * (r + 1) + 55, 38, 400, C.ink); }
  g.fillStyle = '#E1E6EB'; for (let r = 1; r < 12; r++) g.fillRect(0, y0 + rh * r, 900, 2); g.fillRect(268, y0, 2, 900); g.fillRect(780, y0, 2, 900);
  if (pick) { const x = pick === 1 ? 0 : 268, w = pick === 1 ? 268 : 512; g.fillStyle = 'rgba(255,122,26,.13)'; g.fillRect(x, y0 + rh, w, rh); g.strokeStyle = C.orange; g.lineWidth = 6; g.setLineDash(copied ? [16, 10] : []); g.lineDashOffset = -(s.t || 0) * 60; g.strokeRect(x + 3, y0 + rh + 3, w - 6, rh - 6); g.setLineDash([]); }
  g.restore();
  g.save(); g.shadowColor = 'rgba(25,35,60,.28)'; g.shadowBlur = 40; g.shadowOffsetY = 14; g.fillStyle = '#fff'; rr(g, 868, 96, 708, 826, 18); g.fill(); g.restore();
  g.save(); rr(g, 868, 96, 708, 826, 18); g.clip(); g.translate(868, 96); winBar(g, 708, 'New contact', 'user-plus', 84);
  [['Name', nm ? 'J. Carter' : '', 1], ['Email', em ? 'j.carter@example.com' : '', 2], ['Phone', '', 3]].forEach(([l, v, k], r) => { const y = 122 + r * 190; txt(g, l, 44, y + 30, 34, 600, C.g5); box(g, 44, y + 50, 620, 94, 14, focus === k ? '#FFF8F3' : '#F6F8FA', focus === k ? C.orange : '#CFD6DE', focus === k ? 5 : 3); if (v) txt(g, v, 70, y + 111, 42, 500, C.ink); if (focus === k && blink) { g.fillStyle = C.ink; const w = v ? (g.font = '500 42px "Inter"', g.measureText(v).width + 6) : 0; g.fillRect(70 + w, y + 72, 4, 50); } });
  box(g, 44, 700, 300, 90, 16, C.navy); txt(g, 'Save contact', 194, 757, 38, 600, '#fff', { align: 'center' }); g.restore();
}
export function cursor() {                                                                // tip of the arrow at (16, 16) of 128
  const [c, g] = canvas(256, 256); g.scale(2, 2); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 12; g.shadowOffsetY = 6; const p = new Path2D('M16 14 L16 92 L36 74 L49 104 L64 97 L51 68 L78 66 Z');
  g.lineJoin = 'round'; g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 12; g.stroke(p); g.shadowColor = 'transparent'; g.fillStyle = '#141D33'; g.fill(p); return c;
}
export function bubble(s) { const [c, g] = canvas(340, 120); g.fillStyle = C.ink; g.fillRect(0, 0, 340, 120); icon(g, 'copy', 66, 60, 54, '#fff', 2.2); txt(g, s, 112, 80, 58, 600, '#fff'); return c; }

// ---------------------------------------------------------------- The dashboard (2560 x 1600 = the laptop screen)
export const DASH = { w: 2560, h: 1600, side: 172, head: 150, cw: 0.074, ch: 0.046, W: 0.2985, H: 0.1866, cols: [-0.07808, 0.01003, 0.09814], rows: [0.0255, -0.0462], slot: [[0, 0], [0, 1], [1, 1], [1, 0], [2, 0], [2, 1]] };
export const slotXY = (i) => [DASH.cols[DASH.slot[i][0]], DASH.rows[DASH.slot[i][1]]];
const K = DASH.w / DASH.W, px = (x) => (x + DASH.W / 2) * K, py = (y) => (DASH.H / 2 - y) * K;
export function dash(done) {
  const [c, g] = canvas(DASH.w, DASH.h); g.fillStyle = '#EFF2F5'; g.fillRect(0, 0, 2560, 1600); g.fillStyle = '#D5DBE2'; for (let y = 190; y < 1600; y += 56) for (let x = 206; x < 2560; x += 56) { g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); }
  g.fillStyle = grad(g, 0, 0, 0, 1600, C.navyA, C.navyB); g.fillRect(0, 0, DASH.side, 1600); tile(g, 38, 34, 96, 'workflow'); ['house', 'workflow', 'users', 'chart-column', 'bell', 'settings'].forEach((n, i) => { const y = 260 + i * 132; if (i === 1) box(g, 30, y - 56, 112, 112, 28, 'rgba(255,255,255,.14)'); icon(g, n, 86, y, 60, i === 1 ? '#fff' : '#8F9CBC', 2); });
  g.fillStyle = '#fff'; g.fillRect(DASH.side, 0, 2560, DASH.head); g.fillStyle = '#DDE3E9'; g.fillRect(DASH.side, DASH.head - 2, 2560, 3); txt(g, 'Enquiry workflow', 224, 95, 60, 700, C.ink, { track: -0.02 });
  box(g, 900, 40, done ? 300 : 178, 70, 35, '#D9F3EF'); g.beginPath(); g.arc(938, 75, 12, 0, 7); g.fillStyle = C.tealB; g.fill(); txt(g, done ? 'Complete' : 'Live', 966, 91, 44, 600, C.tealD);
  icon(g, 'search', 2230, 76, 58, C.g5, 2); icon(g, 'bell', 2344, 76, 58, C.g5, 2); g.beginPath(); g.arc(2458, 75, 40, 0, 7); g.fillStyle = '#D9E2EF'; g.fill(); txt(g, 'TM', 2458, 88, 34, 600, C.g5, { align: 'center' });
  if (!done) { for (let i = 0; i < 6; i++) { const [x, y] = slotXY(i), w = DASH.cw * K - 40, h = DASH.ch * K - 40; box(g, px(x) - w / 2, py(y) - h / 2, w, h, 44, '#E3E8EE'); } return c; }
  g.strokeStyle = C.orange; g.lineWidth = 34; for (let i = 0; i < 5; i++) { const a = slotXY(i), b = slotXY(i + 1); g.beginPath(); g.moveTo(px(a[0]), py(a[1])); g.lineTo(px(b[0]), py(b[1])); g.stroke(); }
  for (let i = 0; i < 6; i++) { const [x, y] = slotXY(i), w = DASH.cw * K, h = DASH.ch * K, X = px(x) - w / 2, Y = py(y) - h / 2; g.save(); g.shadowColor = 'rgba(25,35,60,.35)'; g.shadowBlur = 50; g.shadowOffsetY = 22; box(g, X, Y, w, h, 60, C.navy); g.restore(); g.save(); rr(g, X, Y, w, h, 60); g.clip(); g.drawImage(stepCard(i, 1), X, Y, w, h); g.restore(); check(g, X + w - 86, Y + 86, 46); }
  return c;
}
// The desktop monitor behind the laptop: calm, never asks to be read.
export function monitor(clean) {
  const [c, g] = canvas(1640, 905); g.fillStyle = clean ? '#EFF2F5' : '#C5CEDA'; g.fillRect(0, 0, 1640, 905);
  if (!clean) { [[60, 60, 900, 640, 0], [620, 210, 860, 600, 2], [980, 40, 600, 420, 4]].forEach(([x, y, w, h, i]) => { g.save(); g.shadowColor = 'rgba(25,35,60,.3)'; g.shadowBlur = 40; g.shadowOffsetY = 16; box(g, x, y, w, h, 16, '#fff'); g.restore(); g.save(); rr(g, x, y, w, h, 16); g.clip(); g.drawImage(win(i), x, y, w, w * 0.64); g.restore(); }); return c; }
  g.fillStyle = '#fff'; g.fillRect(0, 0, 110, 905); g.fillStyle = '#DDE3E9'; g.fillRect(108, 0, 3, 905); tile(g, 24, 24, 62, 'workflow'); for (let i = 0; i < 5; i++) box(g, 38, 140 + i * 84, 34, 34, 10, i === 1 ? C.orange : '#C9D2DD');
  txt(g, 'Overview', 160, 92, 52, 700, C.ink, { track: -0.02 });
  [['Enquiries', C.orange], ['Tasks', C.tealB], ['Reports', C.navyA]].forEach(([n, col], i) => { const x = 160 + i * 490; box(g, x, 140, 450, 190, 24, '#fff', '#E1E6EB'); txt(g, n, x + 34, 200, 36, 600, C.g5); box(g, x + 34, 236, 382, 20, 10, '#E8ECF0'); box(g, x + 34, 236, [250, 330, 200][i], 20, 10, col); box(g, x + 34, 282, 160, 14, 7, '#DDE3E9'); });
  box(g, 160, 370, 940, 480, 24, '#fff', '#E1E6EB'); [.62, .78, .55, .84, .66, .8, .6, .74].forEach((v, i) => box(g, 214 + i * 108, 800 - v * 360, 62, v * 360, 12, i % 3 === 1 ? C.orange : '#C6D0DE'));
  box(g, 1140, 370, 450, 480, 24, '#fff', '#E1E6EB'); for (let i = 0; i < 5; i++) { check(g, 1196, 430 + i * 88, 22); box(g, 1240, 422 + i * 88, [280, 220, 300, 200, 250][i], 16, 8, '#D3DAE3'); } return c;
}
