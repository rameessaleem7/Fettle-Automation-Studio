// film.js: the 35-second timeline. Everything is a pure function of t (seconds), so any frame can be drawn on its own.
import { THREE, Engine, moments, lensAt, slab, setSize, setSurf, shadow, setShadow, Line, wire, setWire, particle, surface, cutout, plate } from './lib/engine.js';
import * as U from './lib/ui.js';
import { C } from './lib/theme.js';
import { LIGHT } from './lib/light.js';
import { E, spring, clamp, lerp, prog, noise1 } from './lib/motion.js';

export const DUR = 35, FPS = 30;
export const Q = await (await fetch('../cues.json')).json();                 // when things happen; the soundtrack reads the same file
const K = 1920 / (2 * Math.tan(19 * Math.PI / 180));                      // px per metre at 1 m
const V = { add: (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub: (a, b) => a.map((v, i) => v - b[i]), len: (a) => Math.hypot(...a), nor: (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); },
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] };
const ez = (t, a, b, e = E.inOutCubic) => e(prog(t, a, b));
const bez = (...a) => { const f = E.bezier(...a); return (x) => (x <= 0 ? 0 : x >= 1 ? 1 : f(x)); };
const soft = bez(0.62, 0.02, 0.18, 1);                                 // the house move: quick to leave, long to settle
const glide = bez(0.45, 0, 0.2, 1);
const pop = (t, t0, k = 210, c = 19) => spring(t - t0, { stiffness: k, damping: c });

// ------------------------------------------------------------------ camera
// key: [t, position, target, focus distance or null (= target distance), lens radius, stop?]
const smooth = (keys) => (t) => {
  const n = keys.length; if (t <= keys[0][0]) return keys[0][1].slice(); if (t >= keys[n - 1][0]) return keys[n - 1][1].slice();
  let i = 0; while (t > keys[i + 1][0]) i++;
  const h = keys[i + 1][0] - keys[i][0], s = (t - keys[i][0]) / h, s2 = s * s, s3 = s2 * s;
  const tan = (j, k) => { if (j === 0 || j === n - 1 || keys[j][2]) return 0; const a = (keys[j][1][k] - keys[j - 1][1][k]) / (keys[j][0] - keys[j - 1][0]), b = (keys[j + 1][1][k] - keys[j][1][k]) / (keys[j + 1][0] - keys[j][0]);
    if (a * b <= 0) return 0; const m = (a * (keys[j + 1][0] - keys[j][0]) + b * (keys[j][0] - keys[j - 1][0])) / (keys[j + 1][0] - keys[j - 1][0]); return Math.sign(m) * Math.min(Math.abs(m), 3 * Math.abs(a), 3 * Math.abs(b)); };
  return keys[i][1].map((v, k) => (2 * s3 - 3 * s2 + 1) * v + (s3 - 2 * s2 + s) * h * tan(i, k) + (-2 * s3 + 3 * s2) * keys[i + 1][1][k] + (s3 - s2) * h * tan(i + 1, k));
};
const CK = (t, p, q, lens = 0.006, stop = false, f = 0) => [t, [...p, ...q, lens, f || Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])], stop];
const SWAP = 12.8;                                                        // the camera changes place here, behind the full-screen dashboard
const camA = smooth([
  CK(-0.4, [0.20, 1.40, 1.93], [0.055, 1.03, -0.03], 0.013), CK(0, [0.192, 1.392, 1.895], [0.054, 1.028, -0.03], 0.013), CK(1.4, [0.12, 1.27, 1.44], [0.032, 0.985, -0.03], 0.011), CK(3.25, [0.012, 1.075, 0.93], [0.004, 0.905, -0.03], 0.0032),
  CK(4.6, [-0.235, 1.565, 0.86], [-0.225, 1.56, -0.55], 0.005), CK(5.3, [-0.17, 1.6, 0.83], [-0.165, 1.595, -0.55], 0.005), CK(7.3, [0.165, 1.6, 0.83], [0.16, 1.595, -0.55], 0.005), CK(8.9, [0, 1.6, 0.93], [0, 1.595, -0.55], 0.005), CK(12.1, [0, 1.585, 0.735], [0, 1.58, -0.55], 0.005), CK(13, [0, 1.575, 0.55], [0, 1.57, -0.55], 0.005)]);
// How far the dashboard has opened out of the automation card: 1 = it fills the frame, half a metre from the lens. The focus is pulled along with it.
const opened = (t) => (t <= 12.12 || t >= 13.72 ? 0 : t < SWAP ? bez(0.6, 0, 0.55, 1)(prog(t, 12.12, 12.72)) : 1 - soft(prog(t, SWAP, 13.72)));
const camB = smooth([
  CK(12.4, [-0.05, 0.985, 0.50], [-0.044, 0.925, -0.03], 0.0035), CK(13.4, [-0.044, 0.978, 0.46], [-0.038, 0.918, -0.03], 0.003), CK(14.75, [-0.034, 0.975, 0.445], [-0.031, 0.917, -0.03], 0.003), CK(16.4, [0.051, 0.975, 0.445], [0.046, 0.917, -0.03], 0.003), CK(17.3, [0.057, 0.976, 0.455], [0.05, 0.917, -0.03], 0.003),
  CK(18.62, [0.004, 1.035, 0.87], [0.002, 0.93, -0.03], 0.005), CK(20.05, [-0.004, 1.63, 0.76], [-0.002, 1.625, -0.55], 0.005), CK(22.3, [0.004, 1.655, 0.735], [0.004, 1.65, -0.55], 0.005), CK(24.3, [0.128, 1.675, 0.70], [0.126, 1.67, -0.55], 0.005),
  CK(25.35, [0.0, 1.702, 0.68], [0, 1.697, -0.55], 0.005), CK(27.6, [0, 1.693, 0.84], [0, 1.688, -0.55], 0.005), CK(29.55, [0, 1.685, 0.95], [0, 1.679, -0.55], 0.005), CK(31.35, [0.0, 1.185, 1.43], [0, 0.888, -0.03], 0.011), CK(32.7, [0, 1.172, 1.375], [0, 0.882, -0.03], 0.011), CK(36.5, [0, 1.166, 1.35], [0, 0.88, -0.03], 0.011)]);
// Closing scene: the camera ends a little higher than its keys say, so the laptop sits low and the button fits above it.
export function camAt(t) { const v = (t < SWAP ? camA : camB)(t); const a = 0.0016, up = 0.095 * ez(t, 29.55, 31.35), k = opened(t); return { p: [v[0] + noise1(t * 0.35, 5) * a, v[1] + noise1(t * 0.3, 6) * a + up, v[2]], t: [v[3], v[4] + up, v[5]], lens: lerp(v[6], 0.0026, k), focus: lerp(v[7], 0.5, k) }; }
const basis = (c) => { const f = V.nor(V.sub(c.t, c.p)), r = V.nor(V.cross(f, [0, 1, 0])); return { f, r, u: V.cross(r, f) }; };
export function onZ(c, x, y, z) { const b = basis(c), d = V.add(V.add(b.f, b.r, (x - 540) / K), b.u, (960 - y) / K); return V.add(c.p, d, (z - c.p[2]) / d[2]); }
export function project(c, p) { const b = basis(c), d = V.sub(p, c.p), z = V.dot(d, b.f); return [540 + V.dot(d, b.r) / z * K, 960 - V.dot(d, b.u) / z * K]; }       // a point of the room -> where it is on the picture
const at = (c, x, y, d) => { const b = basis(c); return V.add(V.add(V.add(c.p, b.f, d), b.r, (x - 540) / K * d), b.u, (960 - y) / K * d); };
const depthOf = (c, p) => V.dot(V.sub(p, c.p), basis(c).f);

// ------------------------------------------------------------------ the laptop screen as a drawing surface
const TILT = 17 * Math.PI / 180, SC = [0, 0.85875, -0.031268], SU = [0, Math.cos(TILT), -Math.sin(TILT)], SN = [0, Math.sin(TILT), Math.cos(TILT)], SW = 0.2985, SH = 0.1866;
const onScreen = (x, y, lift = 0) => V.add(V.add([SC[0] + x, SC[1], SC[2]], SU, y), SN, lift);
const scrPx = (x, y, lift) => onScreen((x / 1600 - 0.5) * SW, (0.5 - y / 1000) * SH, lift);

// ------------------------------------------------------------------ cards
const PLANE = new THREE.PlaneGeometry(1, 1), HASH = [], CARDS = [], WSOFT = 0.0015;       // WSOFT: the brass drawing on the far wall is out of focus at the end; this much softness is drawn in, the lens adds the rest
let T = {}, badgeTex, portTex, eng, scene;
const flat = (tex) => new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
class Card {
  constructor(tex, { side = C.edge, gloss = 1, tex2 } = {}) {
    this.g = new THREE.Group(); this.g.rotation.order = 'YXZ'; this.s = slab({ tex, tex2, side, gloss }); this.a = shadow(); this.b = shadow(); this.h = shadow(C.gold); this.bd = new THREE.Mesh(PLANE, flat(badgeTex)); this.bd.renderOrder = 5; this.wf = wire();
    this.g.add(this.s, this.a, this.b, this.h, this.bd, this.wf); this.g.visible = false; scene.add(this.g); HASH.push(...this.s.userData.mats); this.mats = this.s.userData.mats; this.p = {}; CARDS.push(this);
  }
  // o: x y z w h r d | rx ry rz s | op dim ghost gloss | A B mix thru side | sh soft lift | glow glowCol | bd bdr | clip
  pose(o) {
    const p = this.p = { rx: 0, ry: 0, rz: 0, s: 1, op: 1, dim: 1, ghost: 0, gloss: 1, mix: 0, sh: 1, soft: 1, glow: 0, glowCol: C.gold, bd: 0, d: 0.006, r: 0.011, wire: 0, ...o };
    this.g.visible = Math.max(p.op, p.wire) > 0.004 && p.s > 0.004; this.s.visible = p.op > 0.004; setWire(this.wf, { w: p.w, h: p.h, r: p.r, rad: 0.0015, soft: WSOFT, o: p.wire }); if (!this.g.visible) return p;
    this.g.position.set(p.x, p.y, p.z); this.g.rotation.set(p.rx, p.ry, p.rz); this.g.scale.setScalar(p.s); setSize(this.s, p.w, p.h, p.r, p.d);
    const [f, b] = this.mats, asp = p.w / p.h; f.uniforms.mixAmt.value = p.mix; f.uniforms.thru.value = p.thru || 0; f.uniforms.fitA.value = p.aspA ? asp / p.aspA : 1; f.uniforms.fitB.value = p.aspB ? asp / p.aspB : 1; if (p.A) f.uniforms.tA.value = p.A; if (p.B) f.uniforms.tB.value = p.B; if (p.side) b.uniforms.flat3.value.set(p.side);
    for (const m of this.mats) { m.uniforms.opacity.value = p.op; m.uniforms.dim.value = p.dim; m.uniforms.ghost.value = p.ghost; m.uniforms.gloss.value = p.gloss * (m === b ? 1.6 : 1); }
    const face = Math.max(0, Math.cos(p.ry) * Math.cos(p.rx)) ** 2, so = p.sh * p.op * face * (1 - p.ghost), k = p.h * p.soft;
    this.a.position.set(k * 0.02, -k * 0.055, -p.d - 0.0006); setShadow(this.a, { w: p.w * 0.985, h: p.h * 0.97, r: p.r, s: k * 0.042, o: 0.34 * so });
    this.b.position.set(k * 0.09, -k * 0.21, -p.d - k * 0.16); setShadow(this.b, { w: p.w * 0.96, h: p.h * 0.9, r: p.r, s: k * 0.15, o: 0.26 * so });
    this.h.position.set(0, 0, -p.d - 0.0003); setShadow(this.h, { w: p.w + p.h * 0.02, h: p.h + p.h * 0.02, r: p.r * 1.1, s: p.h * 0.075, o: p.glow * p.op * face, color: p.glowCol });
    const br = (p.bdr || p.h * 0.17) * p.bd; this.bd.visible = p.bd > 0.01 && face > 0.05 && p.op > 0.5; if (this.bd.visible) { const m = p.bdAt || [p.w / 2 - p.h * 0.2, p.h / 2 - p.h * 0.2]; this.bd.position.set(m[0], m[1], p.d * 0.12 + 0.0004); this.bd.scale.setScalar(br); this.bd.material.opacity = p.op * (1 - p.ghost); }
    if (p.clip) { for (const m of [...this.mats, this.a.material, this.b.material]) m.uniforms.clip.value.set(...p.clip); }
    return p;
  }
}
const mixP = (a, b, k) => { const o = { ...b }; for (const q of ['x', 'y', 'z', 'w', 'h', 'r', 'd', 'rx', 'ry', 'rz']) o[q] = lerp(a[q] || 0, b[q] || 0, k); return o; };
const arc = (p, k, up = 0, out = 0) => { const s = Math.sin(Math.PI * k); p.y += up * s; p.z += out * s; return p; };
// Turn a card over: half way round, it is edge-on and the other face takes over.
const flip = (k) => (k < 0.5 ? { ry: Math.PI * k, back: false } : { ry: Math.PI * (k - 1), back: true });
const drift = (i, t, a) => ({ x: noise1(t * 0.32 + i * 7.3, 11 + i) * a, y: noise1(t * 0.36 + i * 3.1, 31 + i) * a, rz: noise1(t * 0.3 + i, 51 + i) * a * 1.4, ry: noise1(t * 0.34 + i, 71 + i) * a * 5 });
const plus = (p, d) => { for (const k in d) p[k] = (p[k] || 0) + d[k]; return p; };

// ------------------------------------------------------------------ where things live
const Z = -0.55, L = {};
function layout() {
  const c1 = camAt(3.1), w1 = [[206, 772, 0.06, 372, 0.05, 0.03], [872, 752, 0.02, 360, -0.05, -0.025], [1026, 1062, 0.12, 344, -0.12, 0.022], [122, 1064, 0.13, 356, 0.12, -0.02], [232, 1420, 0.17, 392, 0.06, 0.025], [848, 1430, 0.15, 384, -0.07, -0.03]];
  L.win = w1.map(([x, y, z, pw, ry, rz]) => { const q = onZ(c1, x, y, z), w = pw * depthOf(c1, q) / K; return { x: q[0], y: q[1], z, w, h: w * 0.639, r: w * 0.045, d: w * 0.02, ry, rz, rx: -0.04 }; });
  const col = [0, 1, 2, 0, 1, 2], row = [0, 0, 0, 1, 1, 1], yc = 1.513, dy = [0.012, -0.014, 0.01];
  L.app = col.map((c, i) => ({ x: (c - 1) * 0.302, y: yc + (row[i] ? -0.107 : 0.107) + dy[c], z: Z + [0.02, -0.02, 0.03, -0.015, 0.03, -0.01][i], w: 0.268, h: 0.1712, r: 0.0125, d: 0.008, rx: 0, ry: 0, rz: 0 }));
  const c3 = camAt(10.4), P = (c, x, y, pw, asp, z = Z) => { const q = onZ(c, x, y, z), w = pw * depthOf(c, q) / K; return { x: q[0], y: q[1], z, w, h: w * asp, r: w * 0.05, d: 0.008, rx: 0, ry: 0, rz: 0 }; };
  L.eng = { ...P(c3, 540, 1156, 330, 1), r: 0.0135, d: 0.012, z: Z + 0.012 };
  L.node = { 0: P(c3, 244, 826, 308, 0.711), 2: P(c3, 836, 826, 308, 0.711), 1: P(c3, 836, 1486, 308, 0.711), n: P(c3, 244, 1486, 308, 0.711) }; for (const k in L.node) L.node[k].r = 0.0105;
  L.mini = [3, 4, 5].map((_, i) => { const e = L.eng, s = e.w / 1060; return { x: e.x + (80 + i * 312 + 138 - 530) * s, y: e.y - (720 + 130 - 530) * s, z: e.z + 0.006, w: 226 * s, h: 226 * s, r: 52 * s, d: 0.005, rx: 0, ry: 0, rz: 0 }; });
  L.step = [0, 1, 2, 3, 4, 5].map((i) => { const [x, y] = U.slotXY(i); return { sx: x, sy: y, w: U.DASH.cw, h: U.DASH.ch, r: 0.0036, d: 0.0028 }; });
  const c5 = camAt(20.6), c5b = camAt(24.3);
  L.rowA = [0, 1, 2, 3, 4, 5].map((i) => P(c5, 810, 748 + i * 168, 478, 400 / 1360)); L.rowB = [0, 1, 2, 3, 4, 5].map((i) => P(c5b, 540, 752 + i * 178, 770, 380 / 1900)); for (const a of [L.rowA, L.rowB]) a.forEach((p) => { p.r = 0.0095; });
  const c6 = camAt(29.3), e6 = [[540, 790], [850, 1000], [850, 1318], [540, 1528], [230, 1318], [230, 1000]];
  L.eco = e6.map(([x, y]) => ({ ...P(c6, x, y, 312, 0.6275), r: 0.0102 }));
  const c7 = camAt(33), Z7 = -0.735; L.halo = [[540, 1006], [884, 1062], [884, 1252], [540, 1516], [196, 1252], [196, 1062]].map(([x, y]) => ({ ...P(c7, x, y, 236, 0.6275, Z7), r: 0.0085, d: 0.004 })); L.hub7 = { ...P(c7, 540, 1252, 150, 640 / 720, Z7), r: 0.0085, d: 0.004 };
  L.hub = { ...P(c6, 540, 1159, 226, 640 / 720), r: 0.0115, d: 0.012, z: Z + 0.01 };
}

// ------------------------------------------------------------------ build
const O = {};
export async function build(scale = 1, assets = 'assets') {
  await U.loadUi(); eng = new Engine(scale); scene = eng.scene; const X = (c) => eng.tex(c); layout(); O.eng = eng;
  await eng.office(assets + '/office', ['laptop', 'lid', 'desk', 'oak', 'wall', 'monitor', 'mouse', 'cup', 'notebook', 'plant', 'floor', 'wallfar']);
  badgeTex = X(U.badge()); portTex = X(U.port());
  for (const [k, n, f] of [['win', 6, U.win], ['app', 6, U.appCard], ['idle', 6, (i) => U.stepCard(i, 0)], ['done', 6, (i) => U.stepCard(i, 1)], ['row', 6, U.stepRow], ['wide', 6, U.stepWide], ['eco', 6, U.ecoCard]]) T[k] = Array.from({ length: n }, (_, i) => X(f(i)));
  T.node = { 0: X(U.nodeCard('CRM', 'users', 'New customer')), 2: X(U.nodeCard('Spreadsheet', 'table-2', 'Row added')), 1: X(U.nodeCard('Email', 'mail', 'Reply sent')), n: X(U.nodeCard('Notification', 'bell-ring', 'Team alerted')) };
  T.eng = [X(U.engineCard(0)), X(U.engineCard(1)), X(U.engineCard(0, ''))]; T.mini = ['database', 'calculator', 'square-kanban'].map((n) => X(U.miniTile(n))); T.hub = X(U.hubCard()); { const [c, g] = U.canvas(256, 256); U.panel(g, 256, 256, C.liveA, C.liveB); T.live = X(c); } T.dash = [X(U.dash(0)), X(U.dash(1))]; T.mon = [X(U.monitor(0)), X(U.monitor(1))]; T.toast = X(U.toast());

  // the two real screens
  const scr = (corners, tex, gloss) => { const g = new THREE.BufferGeometry(), v = corners.flat(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); const m = new THREE.Mesh(g, surface({ tex, gloss })); m.frustumCulled = false; scene.add(m); return m; };
  const J = await (await fetch(assets + '/office/screens.json')).json(); const e = 0.0002, nud = (q) => q.map((p) => V.add(p, SN, e));
  const [mc, mg] = U.canvas(U.SCR.w, U.SCR.h); O.man = { g: mg, tex: X(mc) }; O.screen = scr(nud(J.screen), O.man.tex, 0.35); O.mon = scr(J.monscreen.map((p) => V.add(p, [-0.26, 0, 0.966], e)), T.mon[0], 0.25); O.mon.material.uniforms.tB.value = T.mon[1]; { const [a, b, , d] = J.monscreen, x = V.nor(V.sub(b, a)), y = V.nor(V.sub(d, a)), z = V.cross(x, y), m = V.add(b, V.sub(d, b), 0.5); O.monAt = new THREE.Matrix4().set(x[0], y[0], z[0], m[0], x[1], y[1], z[1], m[1], x[2], y[2], z[2], m[2], 0, 0, 0, 1); }
  O.room = [O.screen.material, O.mon.material]; Object.values(eng.set).forEach((g) => g.traverse((o) => { if (o.isMesh) O.room.push(o.material); }));

  const pt = await new THREE.TextureLoader().loadAsync(assets + '/person.png'); pt.colorSpace = THREE.NoColorSpace; pt.premultiplyAlpha = true; pt.generateMipmaps = true; pt.minFilter = THREE.LinearMipmapLinearFilter; pt.needsUpdate = true;
  O.person = cutout(pt, 0.94, 0.94); scene.add(O.person);
  O.cursor = new THREE.Mesh(PLANE, flat(X(U.cursor()))); O.cursor.renderOrder = 7; scene.add(O.cursor);
  O.copied = new Card(X(U.bubble('Copied')), { side: C.ink });

  O.app = T.win.map((t) => new Card(t)); O.note = new Card(T.node.n); O.engine = new Card(T.eng[0], { tex2: T.eng[1] }); O.mini = T.mini.map((t) => new Card(t)); O.dash = new Card(T.eng[1], { tex2: T.dash[0] });
  O.step = T.idle.map((t) => new Card(t)); O.hub = new Card(T.hub, { side: C.okSide }); O.toast = new Card(T.toast, { side: C.sideLight });
  O.pl = T.win.slice(0, 5).map((t) => new Card(t, { side: C.sideLight, gloss: 0.5 }));
  O.chip = [['J. Carter', 'contact'], ['INV-1042', 'receipt-text'], ['A. Patel', 'contact']].map(([n, i]) => { const t = X(U.chip(n, i)); return [new Card(t, { side: C.sideLight, gloss: 0.6 }), new Card(t, { side: C.sideLight, gloss: 0.6 })]; }); O.dup = [0, 1, 2].map(() => new Card(X(U.dupTag()), { side: C.goldTagSide }));
  const LN = (n) => Array.from({ length: n }, () => { const l = new Line(); scene.add(l.mesh); return l; }); O.link = LN(5); O.chain = LN(4); O.flow = LN(5); O.col = LN(1); O.net = LN(12); O.div = LN(1)[0];
  O.dot = Array.from({ length: 16 }, () => { const p = particle(); scene.add(p); return p; }); O.port = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(PLANE, flat(portTex)); m.renderOrder = 4; scene.add(m); return m; });
  const ph = await eng.image(assets + '/before.jpg'); O.plate = plate(ph); scene.add(O.plate);
}

// ------------------------------------------------------------------ scene 1 helper: the hand-copying loop
const CUR = [[0, [700, 660]], [0.5, [700, 660]], [0.94, [196, 262]], [1.24, [196, 262]], [1.68, [1262, 338]], [2.02, [1262, 338]], [2.43, [560, 262]], [2.68, [560, 262]], [3.06, [1262, 528]], [3.3, [1262, 528]], [3.7, [196, 346]], [9, [196, 346]]];
function cursorAt(t) { let i = 0; while (i < CUR.length - 2 && t > CUR[i + 1][0]) i++; const [a, p] = CUR[i], [b, q] = CUR[i + 1], k = glide(prog(t, a, b)), s = Math.sin(Math.PI * k), dx = q[0] - p[0]; return [lerp(p[0], q[0], k), lerp(p[1], q[1], k) - s * Math.abs(dx) * 0.06]; }
const CL = Q.clicks;
const manual = (t) => ({ t, pick: t > CL[2] ? 2 : t > CL[0] ? 1 : 0, copied: (t > CL[0] + 0.12 && t < CL[1] + 0.12) || t > CL[2] + 0.1, nm: t > CL[1] + 0.14, em: t > CL[3] + 0.12, focus: t > CL[3] ? 2 : t > CL[1] && t < 2.35 ? 1 : 0, blink: Math.floor(t * 3) % 2 === 0 });

// ------------------------------------------------------------------ the timeline
const STEP_T = Q.steps, ACTIVE = Q.active, flashAt = (t) => Math.max(0, 1 - Math.abs(t - ACTIVE - 0.16) / 0.55);
const WIRE = 0.95;                                                          // how strongly the brass drawing shows behind the laptop at the end
const FAN = [0, 5, 1, 4, 2, 3];                                            // list order -> place in the ring (0 top, clockwise)
const hide = (...a) => a.flat(9).forEach((o) => { (o.g || o.mesh || o).visible = false; });
const edge = (p, side, off = 0) => { const c = Math.cos(p.ry || 0); return side === 'l' ? [p.x - p.w / 2 * c, p.y + off, p.z - p.d * 0.5] : side === 'r' ? [p.x + p.w / 2 * c, p.y + off, p.z - p.d * 0.5] : side === 't' ? [p.x + off, p.y + p.h / 2, p.z - p.d * 0.5] : [p.x + off, p.y - p.h / 2, p.z - p.d * 0.5]; };
const pulses = (t, t0, period, n = 2, sp = 1) => t < t0 ? [] : Array.from({ length: n }, (_, i) => ((t - t0) * sp / period + i / n) % 1);

// The dashboard on its flight from the engine, through the whole frame, down onto the laptop (12.1 to 13.75 s).
const look = (c) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(...c.p), new THREE.Vector3(...c.t), new THREE.Vector3(0, 1, 0)));
function dashAt(t) {
  const c = camAt(t), cq = look(c), inv = cq.clone().invert(), toCam = (p) => new THREE.Vector3(...V.sub(p, c.p)).applyQuaternion(inv), D = 0.5, full = { p: new THREE.Vector3(0.1835, 0, -D), w: 0.5665, h: 0.3541, q: new THREE.Quaternion() }, k = opened(t); let a;
  if (t < SWAP) a = { p: toCam([L.eng.x, L.eng.y, L.eng.z + 0.004]), w: L.eng.w, h: L.eng.h, q: inv.clone() }; else a = { p: toCam(onScreen(0, 0, 0.0006)), w: SW, h: SH, q: inv.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -TILT)) };
  return { c: a.p.clone().lerp(full.p, k).applyQuaternion(cq).add(new THREE.Vector3(...c.p)), q: cq.multiply(a.q.clone().slerp(full.q, k)), w: lerp(a.w, full.w, k), h: lerp(a.h, full.h, k), k };
}
export const sunAt = (t) => lerp(lerp(0.96, 0.66, ez(t, 2.2, 5.2, E.inOutSine)), 1, ez(t, ACTIVE - 0.1, ACTIVE + 1.5, E.inOutSine));

function update(t, cam, from, share) {
  for (const m of HASH) { m.uniforms.from.value = from; m.uniforms.share.value = share; }
  const c = camAt(t), px = eng.w / 1080; let nd = 0, np = 0;
  const dot = (p, size, o = 1) => { const d = O.dot[nd++]; if (!d) return; d.visible = o > 0.02; d.position.set(p[0], p[1], p[2] + 0.002); d.quaternion.copy(cam.quaternion); d.scale.setScalar(size); d.material.uniforms.o.value = o; };
  const port = (p, size, z = 0.0012) => { const m = O.port[np++]; if (!m) return; m.visible = size > 0.0004; m.position.set(p[0], p[1], p[2] + z); m.quaternion.copy(cam.quaternion); m.scale.setScalar(Math.max(size, 1e-4)); };

  // ---- the sun: thin cloud while the work is done by hand, and out it comes when the automation switches on
  LIGHT.clock.value = t; LIGHT.sun.value = sunAt(t);

  // ---- laptop and monitor
  const sm = O.screen.material.uniforms; if (t < 11) { sm.tA.value = O.man.tex; sm.mixAmt.value = 0; } else { sm.tA.value = T.dash[0]; sm.tB.value = T.dash[1]; sm.mixAmt.value = ez(t, 18.25, 18.6); sm.thru.value = 3; } sm.gloss.value = 0.35; sm.dim.value = t > 11 && t < 13.72 ? 0.05 : 1;
  O.mon.position.x = eng.set.monitor.position.x = t > 22 ? 0.13 : t > 3 ? 0.30 : 0;      // moved aside while it is out of view: it belongs to the opening, and a corner of it would cut into the later scenes
  O.mon.material.uniforms.mixAmt.value = ez(t, 9, 10); O.mon.material.uniforms.dim.value = 0.92;

  // ---- the person (scene 1)
  if (t < 2.6) { const u = O.person.material.uniforms, x = -0.17 - 0.2 * ez(t, 0.5, 2.4, E.inQuad), z = 0.60; O.person.visible = true; O.person.position.set(x, 0.945 + 0.0025 * Math.sin(t * 1.9), z); O.person.rotation.y = 0.05; const d = c.p[2] - z, blur = K * 2 * c.lens * Math.abs(1 / d - 1 / c.focus); u.lod.value = clamp(Math.log2(Math.max(1, blur * 2048 / 0.94 * d / K * 0.16)), 0, 6); u.opacity.value = 1 - ez(t, 1.35, 2.3); u.gain.value.set(1.075, 1.03, 0.965); } else O.person.visible = false;

  // ---- cursor and "Copied"
  if (t < 4.3) { const q = cursorAt(t), pr = CL.reduce((a, k) => a + Math.max(0, 1 - Math.abs(t - k) / 0.1), 0), s = 0.0165 * (1 - 0.16 * pr), P = scrPx(q[0], q[1], 0.0014); O.cursor.visible = true; O.cursor.position.set(...V.add(V.add(P, [1, 0, 0], s * 0.375), SU, -s * 0.39)); O.cursor.rotation.x = -TILT; O.cursor.scale.setScalar(s); O.cursor.material.opacity = 1 - ez(t, 3.7, 4.2);
    const k0 = [CL[0] + 0.1, CL[2] + 0.08].find((a) => t > a && t < a + 0.62); if (k0) { const f = pop(t, k0, 420, 26) * (1 - ez(t, k0 + 0.42, k0 + 0.6)), Q = scrPx(q[0] + 40, q[1] + 120, 0.003); O.copied.pose({ x: Q[0] + 0.02, y: Q[1], z: Q[2], w: 0.034, h: 0.012, r: 0.0026, d: 0.001, rx: -TILT, s: f, sh: 0.7 }); } else hide(O.copied); } else hide(O.cursor, O.copied);

  // ---- six apps: windows, then app cards, then nodes
  const app = [];
  for (let i = 0; i < 6; i++) {
    const cd = O.app[i]; if (t > SWAP) { hide(cd); continue; }
    const born = Q.windows[i] - 0.04, a = L.win[i], b = L.app[i]; let o;
    const k1 = soft(prog(t, 3.04 + [0.07, 0.09, 0.15, 0.04, 0.11, 0.18][i], 4.42 + [0.04, 0.07, 0.12, 0.03, 0.09, 0.15][i]));
    const isMini = i > 2, tgt = isMini ? L.mini[i - 3] : L.node[i], k2 = soft(prog(t, 7.95 + [0, 0.1, 0.05, 0.14, 0.2, 0.26][i], 9.1 + [0, 0.1, 0.05, 0.14, 0.2, 0.26][i]));
    if (k1 <= 0) { const g = pop(t, born, 150, 17), from = onScreen(clamp(a.x, -0.1, 0.1), 0.02, 0.004), q = { ...a }; q.x = lerp(from[0], a.x, g); q.y = lerp(from[1], a.y, g); q.z = lerp(from[2], a.z, g); o = { ...plus(q, drift(i, t, 0.0035)), s: Math.max(0, lerp(0.12, 1, g)) * (t > born ? 1 : 0), op: prog(t, born, born + 0.1), A: T.win[i], side: C.g2, gloss: 0.55, sh: 1.05 }; }
    else { const f = flip(k1), q = arc(mixP(plus({ ...a }, drift(i, t, 0.0035)), b, k1), k1, 0.05, 0.10); q.ry += f.ry; o = { ...q, A: f.back ? T.app[i] : T.win[i], side: f.back ? C.edge : C.g2, gloss: f.back ? 1 : 0.55, sh: 1 }; plus(o, drift(i + 6, t, 0.0028 * k1 * (1 - k2))); }
    if (k2 > 0) { const q = arc(mixP(o, tgt, k2), k2, 0.012, isMini ? 0.13 : 0.06); if (i === 1) q.x += 0.13 * Math.sin(Math.PI * k2); o = { ...o, ...q, A: T.app[i], B: isMini ? T.mini[i - 3] : T.node[i], mix: isMini ? ez(k2, 0.6, 0.9) : ez(k2, 0.25, 0.75), thru: 1, gloss: 1 }; }
    const live = t > ACTIVE;
    if (!isMini && k2 >= 1) { const tb = { 0: Q.nodeTicks.crm, 2: Q.nodeTicks.sheet, 1: Q.nodeTicks.email }[i] - 0.03; o.bd = pop(t, tb, 330, 17); o.glowCol = C.okGlow; o.glow = 0.55 * Math.max(0, 1 - Math.abs(t - tb - 0.1) / 0.5) + (live ? 0.10 : 0); }
    if (t > 12.1) { const x = ez(t, 12.1, 12.8, E.inCubic); if (!isMini) { o.x += (o.x - L.eng.x) * x * 1.5; o.y += (o.y - L.eng.y) * x * 1.5; o.z -= x * 0.05; } else o.op = 1 - ez(t, 12.12, 12.32); }
    if (isMini && t > ACTIVE - 0.5) { const f = flashAt(t), k = 1 + 0.035 * f; o.x = L.eng.x + (o.x - L.eng.x) * k; o.y = L.eng.y + (o.y - L.eng.y) * k; o.z += 0.02 * f; o.s = (o.s || 1) * k; o.sh = 0.6; }
    app[i] = cd.pose(o);
  }
  // ---- loose records drifting between apps (scene 2)
  if (t > 4.5 && t < 8.6) {
    const path = [[0, 1, 4.7, 6.5, -0.060, -0.066, 0.06, -0.045], [4, 2, 5.5, 7.2, 0.098, -0.080, 0.092, -0.042], [2, 4, 5.0, 6.9, -0.066, -0.066, -0.02, 0.045]];
    path.forEach(([a, b, t0, t1, oy, oy2, ox, ox2], i) => {
      const A = L.app[a], B = L.app[b], k = ez(t, t0, t1, bez(0.4, 0, 0.45, 1)), out = 1 - ez(t, t1 + 0.35 + i * 0.1, t1 + 0.7 + i * 0.1), q = { x: lerp(A.x + ox, B.x + ox2, k), y: lerp(A.y + oy, B.y + oy2, k), z: Z + 0.075 + Math.sin(k * 3.14) * 0.03, w: 0.127, h: 0.0366, r: 0.0098, d: 0.005 }, inn = pop(t, t0 - 0.15, 260, 20);
      const td = Q.duplicates[i] - 0.02, sp = soft(prog(t, td, td + 0.6)); O.chip[i][0].pose({ ...q, ...{ rz: noise1(t * 0.6, 90 + i) * 0.05 }, s: inn * out, op: out, sh: 1.1, soft: 1.6 });
      O.chip[i][1].pose({ ...q, x: q.x + 0.052 * sp, y: q.y - 0.027 * sp, z: q.z - 0.012, rz: 0.035 * sp, s: inn * out, op: out * ez(sp, 0, 0.1), sh: 1.1, soft: 1.6 });
      O.dup[i].pose({ x: q.x + 0.052 * sp + 0.05, y: q.y - 0.027 * sp - 0.024, z: q.z + 0.006, w: 0.0868, h: 0.0256, r: 0.0128, d: 0.004, rz: 0.035, s: pop(t, td + 0.25, 380, 20) * out, op: out, sh: 0.8, soft: 1.6 });
    });
  } else hide(O.chip, O.dup);
  // ---- first gold lines (end of scene 2)
  if (t > 6.95 && t < 8.7 && app.length === 6) {
    const out = 1 - ez(t, 8.25, 8.6), W1 = [[app[1], 'r', app[2], 'l'], [app[4], 'r', app[5], 'l'], [app[1], 'b', app[4], 't'], [app[2], 'b', app[5], 't'], [app[0], 'r', app[1], 'l']];
    W1.forEach(([a, s, b, e], i) => { const p = edge(a, s, i < 2 ? 0.0 : 0), q = edge(b, e, 0), head = ez(t, Q.links[i], Q.links[i] + 0.5), pts = s === 'r' ? [p, [(p[0] + q[0]) / 2, p[1], p[2]], [(p[0] + q[0]) / 2, q[1], q[2]], q] : [p, [p[0], (p[1] + q[1]) / 2, p[2]], [q[0], (p[1] + q[1]) / 2, q[2]], q]; O.link[i].set(pts, { head, o: out, rad: 0.0026, r: 0.012 }); });
  } else hide(O.link);

  // ---- scene 3: engine, chain, notification
  if (t > 8.2 && t < SWAP) {
    const k = pop(t, 8.66, 130, 15), on = ez(t, ACTIVE - 0.02, ACTIVE + 0.18), flash = flashAt(t), x = E.inCubic(prog(t, 12.1, 12.8));
    const e = O.engine.pose({ ...L.eng, z: L.eng.z + 0.02 * flash, s: k * (1 + 0.035 * flash), ...(on < 0.35 ? { A: T.eng[0], B: T.eng[2], mix: on / 0.35 } : { A: T.eng[2], B: T.eng[1], mix: (on - 0.35) / 0.65 }), side: on > 0.5 ? C.okSide : C.edge, glowCol: C.okGlow, glow: 0.32 * on + 0.5 * flash, op: t > 12.62 ? 0 : 1 });
    const nk = soft(prog(t, 8.75, 9.55)), n = { ...L.node.n }; n.y -= 0.12 * (1 - nk); const tb = Q.nodeTicks.note - 0.03;
    const nt = O.note.pose({ ...n, x: n.x + (n.x - L.eng.x) * x * 1.5, y: n.y + (n.y - L.eng.y) * x * 1.5, z: n.z - 0.05 * x, op: ez(t, 8.75, 9.1), A: T.node.n, bd: pop(t, tb, 330, 17), glowCol: C.okGlow, glow: 0.55 * Math.max(0, 1 - Math.abs(t - tb - 0.1) / 0.5) + 0.1 * on });
    if (t > 9.0 && app[0]) {
      const cr = app[0], sp = app[2], em = app[1], ix = e.w * 0.5, vx = L.eng.x + ix + 0.026, ox = sp.w * 0.27, fade = 1 - ez(t, 12.1, 12.4), T0 = Q.chain;
      const C1 = edge(cr, 'b', 0), C2 = edge(sp, 'b', 0), y0 = L.eng.y + e.h * 0.16, zz = L.eng.z - 0.008, zf = e.z - zz + 0.0015;                     // zf: the two joints on the engine sit on its face, which comes forward as it goes live
      const P = [[[cr.x, cr.y - cr.h / 2, zz], [cr.x, y0, zz], [L.eng.x - ix, y0, zz]], [[L.eng.x + ix, y0, zz], [sp.x - ox, y0, zz], [sp.x - ox, sp.y - sp.h / 2, zz]], [[sp.x + ox, sp.y - sp.h / 2, zz], [em.x + ox, em.y + em.h / 2, zz]], [[em.x - em.w / 2, em.y, zz], [nt.x + nt.w / 2, nt.y, zz]]];
      P.forEach((p, i) => { const head = ez(t, T0[i], T0[i] + 0.42, E.inOutSine), pl = t > ACTIVE ? pulses(t, ACTIVE + i * 0.2, 1.1, 1) : []; const ln = O.chain[i].set(p, { head, o: fade, rad: 0.0027, r: 0.02, pulses: pl, glow: 1 + 0.5 * flash }); if (ln.mesh.visible) { if (head > 0 && head < 1) dot(ln.path.at(head), 0.032, fade); pl.forEach((f) => dot(ln.path.at(f), 0.033, fade * Math.min(1, f * 8, (1 - f) * 8))); if (t > ACTIVE) { const f2 = ((t - ACTIVE) / 1.1 + 0.5 + i * 0.13) % 1; dot(ln.path.at(f2), 0.023, 0.9 * fade * Math.min(1, f2 * 8, (1 - f2) * 8)); } port(p[0], 0.0105 * pop(t, T0[i], 300, 18) * fade, i === 1 ? zf : 0.0012); port(p[p.length - 1], 0.0105 * pop(t, T0[i] + 0.38, 300, 18) * fade, i === 0 ? zf : 0.0012); } });
    } else hide(O.chain);
  } else hide(O.engine, O.note, O.chain);

  // ---- the dashboard opens out of the engine, fills the frame, then lands on the laptop. While it lands, the whole room counts
  //      as slightly further away than it is, so the laptop's frame can't poke through the tilting dashboard
  O.room.forEach((m) => { m.polygonOffset = t >= SWAP && t < 13.72; m.polygonOffsetUnits = 9e4; });
  let DP = null;                                                             // where the dashboard is, so the step cards can ride on it
  if (t > 12.1 && t < 13.75) {
    const { c: w, q, w: dw, h: dh, k } = dashAt(t), eu = new THREE.Euler().setFromQuaternion(q, 'YXZ');
    if (t >= 12.6) DP = { c: w, q, s: dw / SW, sy: dh / SH, eu };
    O.dash.pose({ x: w.x, y: w.y, z: w.z, rx: eu.x, ry: eu.y, rz: eu.z, w: dw, h: dh, r: lerp(t < SWAP ? L.eng.r : 0.0012, 0.004, k), d: lerp(t < SWAP ? 0.008 : 0.0004, 0.002, k), ...(t < 12.25 ? { A: T.eng[1], B: T.live, mix: ez(t, 12.1, 12.24) } : { A: T.live, B: T.dash[0], mix: ez(t, 12.27, 12.52) }), side: C.okSide, gloss: lerp(0.35, 0.8, t < SWAP ? 1 : k), sh: t < SWAP ? 1 : k });
  } else hide(O.dash);

  // ---- six steps: on the laptop, then the tidy column, then the ecosystem, then a faint diagram
  const st = [], face = [], E6 = 24.45;
  for (let i = 0; i < 6; i++) {
    const cd = O.step[i]; if (t < 12.6) { hide(cd); continue; }
    const s = L.step[i], ta = STEP_T[i], on = ez(t, ta, ta + 0.22), hot = Math.max(0, 1 - Math.abs(t - ta - 0.22) / 0.5), wake = pop(t, 12.62 + i * 0.04, 260, 22), lift = 0.0026 + 0.0035 * on + 0.0045 * hot, P0 = DP ? new THREE.Vector3(s.sx * DP.s, s.sy * DP.sy, lift * wake * DP.s).applyQuaternion(DP.q).add(DP.c).toArray() : onScreen(s.sx, s.sy, lift * wake), m = DP ? DP.s : 1; face[i] = lift * wake + 0.12 * s.d + 0.0007;
    let o = { x: P0[0], y: P0[1], z: P0[2], w: s.w * m, h: s.h * (DP ? DP.sy : 1), r: s.r * m, d: s.d * m, rx: DP ? DP.eu.x : -TILT, ry: DP ? DP.eu.y : 0, rz: DP ? DP.eu.z : 0, s: 0.8 + 0.2 * wake + 0.035 * hot, op: ez(t, 12.6 + i * 0.04, 12.75 + i * 0.04), A: T.idle[i], B: T.done[i], mix: on, thru: 1, sh: 1, glow: 0.75 * hot, bd: pop(t, ta + 0.16, 360, 17), bdr: s.h * 0.235 * m, bdAt: [(s.w / 2 - s.h * 0.2) * m, s.h * 0.3 * m] };
    const k1 = soft(prog(t, 18.5 + i * 0.06, 19.85 + i * 0.07));
    if (k1 > 0) { const wide = soft(prog(t, 22.2 + i * 0.04, 24.0 + i * 0.05)), tg = mixP(L.rowA[i], L.rowB[i], wide), q = arc(mixP(o, tg, k1), k1, 0.03, 0.11); q.rz = Math.sin(Math.PI * k1) * (i % 2 ? 0.05 : -0.05); o = { ...o, ...q, s: 1, ...(wide > 0 ? { A: T.row[i], B: T.wide[i], aspA: 3.4, aspB: 5, mix: ez(wide, 0.8, 0.96), thru: 2 } : { A: T.done[i], B: T.row[i], aspA: s.w / s.h, aspB: 3.4, mix: ez(k1, 0.35, 0.8), thru: 1 }), glow: 0, bdr: lerp(s.h * 0.235, tg.h * 0.4, k1), bdAt: [q.w / 2 - lerp(s.h * 0.2, tg.h * 0.36, k1), lerp(s.h * 0.3, 0, k1)] }; plus(o, drift(i + 20, t, 0.0011 * k1)); o.dim = lerp(1, 1.05, wide); }
    const k2 = soft(prog(t, E6 + i * 0.06, E6 + 1.15 + i * 0.06));
    if (k2 > 0) { const ec = FAN[i], f = flip(k2), q = arc(mixP(o, L.eco[ec], k2), k2, 0, 0.05 + 0.03 * i), tb = Q.ecoTicks[ec] - 0.03; q.ry += f.ry; const hot6 = Math.max(0, 1 - Math.abs(t - tb - 0.12) / 0.5); o = { ...o, ...q, dim: 1, A: f.back ? T.eco[ec] : T.wide[i], aspA: f.back ? 1 / 0.6275 : 5, aspB: 0, mix: 0, thru: 0, bd: f.back ? pop(t, tb, 330, 17) * ez(t, tb - 0.01, tb) : 1 - ez(k2, 0.1, 0.4), bdr: f.back ? L.eco[ec].h * 0.27 : o.bdr, bdAt: f.back ? [q.w / 2 - L.eco[ec].h * 0.24, q.h / 2 - L.eco[ec].h * 0.24] : o.bdAt, glow: 0.5 * hot6, glowCol: C.okGlow }; plus(o, drift(i + 30, t, 0.0014)); }
    const gh = ez(t, 29.7, 30.9); if (gh > 0) { const k3 = soft(prog(t, 29.62, 31.5)), w0 = o.w; Object.assign(o, mixP(o, L.halo[FAN[i]], k3)); const f = o.w / w0; o.bdr *= f; o.bdAt = o.bdAt.map((v) => v * f); o.op = 1 - ez(t, 29.75, 30.75); o.wire = WIRE * ez(t, 29.7, 30.5); o.sh = 1 - gh; o.glow = 0; o.bd = 1; }
    st[i] = cd.pose(o);
  }
  // step lines on the laptop
  if (t > 13.2 && t < 19.3) {
    const out = 1 - ez(t, 18.5, 18.75);
    for (let i = 0; i < 5; i++) { const a = st[i], b = st[i + 1], A = L.step[i], B = L.step[i + 1], vert = A.sx === B.sx, sg = vert ? Math.sign(B.sy - A.sy) : 1, z = 0.0022, from = (z) => vert ? onScreen(A.sx, A.sy + sg * A.h / 2, z) : onScreen(A.sx + A.w / 2, A.sy, z), to = (z) => vert ? onScreen(B.sx, B.sy - sg * B.h / 2, z) : onScreen(B.sx - B.w / 2, B.sy, z);
      const head = ez(t, STEP_T[i] + 0.3, STEP_T[i + 1] - 0.02, E.inOutSine), pl = t > STEP_T[5] ? pulses(t, STEP_T[5] + i * 0.12, 0.9, 1) : []; const l = O.flow[i].set([from(z), to(z)], { head, o: out, rad: 0.00125, ext: 0.008, r: 0.002, pulses: pl }); if (l.mesh.visible) { if (head < 1) dot(l.path.at(head), 0.011, 1); port(from(face[i]), 0.0047 * pop(t, STEP_T[i] + 0.26, 300, 18) * out, 0); port(to(face[i + 1]), 0.0047 * pop(t, STEP_T[i + 1] - 0.05, 300, 18) * out, 0); } }
  } else hide(O.flow);
  if (t > 17.5 && t < 19.4) { const k = pop(t, Q.toast - 0.05, 170, 19), out = ez(t, 18.55, 18.85), P = onScreen(0.098 + 0.03 * (1 - k), 0.0622, 0.012 + 0.02 * out); O.toast.pose({ x: P[0], y: P[1], z: P[2], w: 0.092, h: 0.02654, r: 0.005, d: 0.002, rx: -TILT, op: ez(t, Q.toast - 0.05, Q.toast + 0.1) * (1 - out), sh: 1.2, soft: 1.6 }); } else hide(O.toast);

  // ---- scene 5: split screen
  const div = t < 19 ? -40 : t < 22 ? lerp(-40, 540, soft(prog(t, 19.05, 19.95))) : lerp(540, -60, glide(prog(t, 22.35, 24.35)));
  if (div > -30 && t > 19 && t < 24.6) {
    const F = c.focus, clip = [-1e6, div * px], gone = ez(t, 22.3, 23.9), op = 1 - ez(t, 22.9, 24.1), u = O.plate.material.uniforms, dp = F - 0.05, wpx = 720, hpx = 1960, pan = lerp(-20, -60, ez(t, 19, 24.4, E.linear)), P = at(c, 300 + pan, 960, dp), sc = dp / K;
    O.plate.visible = true; O.plate.position.set(...P); O.plate.quaternion.copy(cam.quaternion); O.plate.scale.set(wpx * sc, hpx * sc, 1); u.clip.value.set(...clip); u.opacity.value = op; u.sat.value = lerp(0.42, 0.05, gone); u.dim.value = lerp(1.0, 0.9, gone); const s0 = 1.16, x0 = 38; u.uvr.value.set(x0 / 700, 1 - hpx / s0 / 1720, (x0 + wpx / s0) / 700, 1);   // photo is 700 x 1720
    const W5 = [[112, 1168, 268, -0.05, 1, 19.75], [430, 1235, 262, 0.045, 2, 20.1], [128, 1448, 292, 0.03, 4, 20.5], [418, 1530, 280, -0.035, 0, 20.9], [262, 1716, 270, 0.02, 3, 21.3]];
    O.pl.forEach((cd, i) => { const [x, y, w, rz, tx, tb] = W5[i], k = pop(t, tb, 190, 16), d = F - 0.09 - i * 0.012, Q = at(c, x + pan * 0.4 + noise1(t * 0.8, 200 + i) * 7, y + noise1(t * 0.7, 210 + i) * 8, d), eu = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'); cd.pose({ x: Q[0], y: Q[1], z: Q[2], rx: eu.x, ry: eu.y, rz: rz + noise1(t * 0.6, 220 + i) * 0.02, w: w * d / K, h: w * 0.639 * d / K, r: w * 0.045 * d / K, d: 0.003, s: k, op: op * (t > tb ? 1 : 0), A: T.win[tx], side: C.sideLight, gloss: 0.3, dim: lerp(0.97, 0.86, gone), clip, sh: 1.1, soft: 1.3 }); });
    const a = at(c, div, lerp(-40, 560, ez(t, 19.5, 20.1)), F - 0.16), b = at(c, div, 1960, F - 0.16), pm = (F - 0.16) / K; O.div.set([a, b], { rad: 3.2 * pm, ext: 34 * pm, r: 0, top: 150 * pm, dark: 0.16, o: ez(t, 19.05, 19.2) * (1 - ez(t, 24.0, 24.4)), glow: 1.2, pulses: [((t - 19) * 0.55) % 1] });
  } else hide(O.plate, O.pl, O.div);
  // the column's own line
  if (t > 19.6 && t < 25.2 && st.length === 6) { const x = (p) => p.x - p.w * 0.5 + p.h * 0.5, zz = Z - 0.004, k = ez(t, 19.9, 20.7), out = 1 - ez(t, 24.35, 24.7); const l = O.col[0].set([[x(st[0]), st[0].y, zz], [x(st[5]), st[5].y, zz]], { head: k, o: out, rad: 0.0026, ext: 0.018, r: 0, pulses: pulses(t, 20.4, 2.4, 3) }); if (l.mesh.visible) pulses(t, 20.4, 2.4, 3).forEach((f) => dot(l.path.at(f), 0.024, out)); } else hide(O.col);

  // ---- scene 6: hub and network
  if (t > 24.6) {
    const gh = ez(t, 29.7, 30.9), hb = O.hub.pose({ ...mixP(L.hub, L.hub7, soft(prog(t, 29.62, 31.5))), s: pop(t, Q.hub - 0.05, 130, 15), glowCol: C.okGlow, glow: (0.3 + 0.08 * Math.sin(t * 3)) * (1 - gh), op: 1 - ez(t, 29.75, 30.75), wire: WIRE * ez(t, 29.7, 30.5), sh: 1 - gh }), e = FAN.map((_, k) => st[FAN.indexOf(k)]), z = hb.z - 0.016, lines = [];
    const top = e[0], ur = e[1], lr = e[2], bt = e[3], ll = e[4], ul = e[5], L2 = (a, b) => [a, b], q = (x, y) => [x, y, z];
    lines.push(L2(q(hb.x, hb.y + hb.h / 2), q(hb.x, top.y - top.h / 2)), L2(q(hb.x, hb.y - hb.h / 2), q(hb.x, bt.y + bt.h / 2)));
    const ix = ur.x - ur.w * 0.24, jx = ul.x + ul.w * 0.24; lines.push([q(hb.x + hb.w / 2, hb.y), q(ix, hb.y), q(ix, ur.y - ur.h / 2)], [q(hb.x - hb.w / 2, hb.y), q(jx, hb.y), q(jx, ul.y - ul.h / 2)], [q(hb.x + hb.w / 2, hb.y), q(ix, hb.y), q(ix, lr.y + lr.h / 2)], [q(hb.x - hb.w / 2, hb.y), q(jx, hb.y), q(jx, ll.y + ll.h / 2)]);
    const ex = ur.w * 0.2; lines.push([q(top.x + top.w / 2, top.y), q(ur.x + ex, top.y), q(ur.x + ex, ur.y + ur.h / 2)], [q(ur.x + ex, ur.y - ur.h / 2), q(lr.x + ex, lr.y + lr.h / 2)], [q(lr.x + ex, lr.y - lr.h / 2), q(lr.x + ex, bt.y), q(bt.x + bt.w / 2, bt.y)], [q(bt.x - bt.w / 2, bt.y), q(ll.x - ex, bt.y), q(ll.x - ex, ll.y - ll.h / 2)], [q(ll.x - ex, ll.y + ll.h / 2), q(ul.x - ex, ul.y - ul.h / 2)], [q(ul.x - ex, ul.y + ul.h / 2), q(ul.x - ex, top.y), q(top.x - top.w / 2, top.y)]);
    lines.forEach((p, i) => { const t0 = i < 6 ? 25.25 + i * 0.06 : 25.75 + (i - 6) * 0.125, head = ez(t, t0, t0 + 0.5, E.inOutSine), f = ((t - t0) / 1.5 + i * 0.37) % 1, live = t > t0 + 0.5, o = lerp(1, WIRE, gh); const l = O.net[i].set(p, { head, o, rad: lerp(0.0025, 0.0015, gh), blur: WSOFT * gh, cap: lerp(0.024, 0, Math.min(1, gh * 2)), r: 0.026, ext: 0.0135, pulses: live && gh < 1 ? [f] : [], glow: 1 - gh, dark: lerp(0.38, 0.2, gh) }); if (l.mesh.visible && live) dot(l.path.at(f), 0.029, (1 - gh) * Math.min(1, f * 8, (1 - f) * 8)); });
  } else hide(O.hub, O.net);
  for (; nd < O.dot.length; nd++) O.dot[nd].visible = false; for (; np < O.port.length; np++) O.port[np].visible = false;
}

function poseAt(u) { const c = camAt(u), cam = eng.cam; cam.position.set(...c.p); cam.up.set(0, 1, 0); cam.lookAt(...c.t); cam.updateMatrixWorld(); update(u, cam, 0, 1); return c; }
// Outlines of everything that is in front of the wall inside the frame [x0, y0, x1, y1] while the shutter is open, one list per sample: the logo hangs
// on the wall, so these hide it. They use the same shutter and lens as the picture, so the edges are as soft as the picture's.
const RIM = [0, 1, 2, 3, 4, 5].map((i) => [Math.cos(i * Math.PI / 10), Math.sin(i * Math.PI / 10)]);
const hull = (P) => { P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = (Q) => { const H = []; for (const p of Q) { while (H.length > 1 && (H[H.length - 1][0] - H[H.length - 2][0]) * (p[1] - H[H.length - 2][1]) - (H[H.length - 1][1] - H[H.length - 2][1]) * (p[0] - H[H.length - 2][0]) <= 0) H.pop(); H.push(p); } H.pop(); return H; }; return [...half(P), ...half(P.slice().reverse())]; };
export function inFront(t, [x0, y0, x1, y1], n = 51) {
  const { shutter, soft } = plan(t, 20), v = new THREE.Vector3(), shapes = (u, lens, near) => {
    const c = poseAt(u), b = basis(c), out = [], px = (m, x, y, z) => { v.set(x, y, z).applyMatrix4(m); const d = V.sub([v.x, v.y, v.z], c.p), q = V.dot(d, b.f), k = K * (1 / c.focus - 1 / q); return [540 + V.dot(d, b.r) / q * K + lens[0] * c.lens * k, 960 - V.dot(d, b.u) / q * K - lens[1] * c.lens * k, q]; };
    const add = (m, w, h, r, d, a) => { const P = []; for (const z of [0, -d]) for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) for (const [cx, cy] of RIM) P.push(px(m, sx * (w / 2 - r + r * cx), sy * (h / 2 - r + r * cy), z));
      if (P.some((p) => p[2] < 0.03)) return; const X = P.map((p) => p[0]), Y = P.map((p) => p[1]); if (Math.max(...X) < x0 - near || Math.min(...X) > x1 + near || Math.max(...Y) < y0 - near || Math.min(...Y) > y1 + near) return; out.push({ a, p: hull(P) }); };
    for (const { g, p } of CARDS) if (g.visible && p.op > 0.02 && !p.clip) { g.updateMatrixWorld(true); add(g.matrixWorld, p.w, p.h, p.r, p.d, p.op); }
    O.mon.updateMatrixWorld(true); add(new THREE.Matrix4().multiplyMatrices(O.mon.matrixWorld, O.monAt), 0.612, 0.348, 0.009, 0.016, 1);
    return out; };
  if (![0, 0.7, 1.4].some((k) => shapes(t + shutter * k, [0, 0], 60).length)) return null;
  return moments(n, soft).map((at, i) => shapes(t + shutter * at, lensAt(i, n), 0));                                     // n = 51: 51 layers of 5/255 add up to exactly 1
}

// How far things travel across the picture in the time sh: the room itself, and the fastest thing on screen (every card's corners).
function travel(t, sh) {
  const snap = (u) => { const c = poseAt(u); return CARDS.map(({ g, p }) => (g.visible && p.op > 0.1 ? [[-1, 1], [1, -1]].map(([x, y]) => project(c, V.add([p.x, p.y, p.z], [x * p.w / 2 * p.s * Math.cos(p.ry), y * p.h / 2 * p.s, -x * p.w / 2 * p.s * Math.sin(p.ry)]))) : null)); };
  const A = snap(t), B = snap(t + sh), c0 = camAt(t), c1 = camAt(t + sh), room = Math.max(...[-0.03, -0.55, -0.78].map((z) => { const q = project(c1, onZ(c0, 540, 1300, z)); return Math.hypot(q[0] - 540, q[1] - 1300); })); let all = room;
  A.forEach((a, i) => { const b = B[i]; if (a && b) a.forEach((q, k) => { const on = (e) => e[0] > -60 && e[0] < 1140 && e[1] > -60 && e[1] < 1980; if (on(q) || on(b[k])) all = Math.max(all, Math.hypot(q[0] - b[k][0], q[1] - b[k][1])); }); }); return [room, all];
}
// How long the shutter stays open, as a share of 1/60 s. While the camera moves slowly it is short, so the words on the cards stay crisp. Fast moves get
// all of it, so they blur smoothly. It follows the speeds of the frames around it, so the sharpness never jumps from one frame to the next.
const speeds = new Map(), memo = new Map();
const speed = (i, k) => { i = clamp(i, 0, 1049); if (!speeds.has(i)) speeds.set(i, travel(i / 30, 1 / 60)); return speeds.get(i)[k]; };
const nearby = (i, k) => { let s = 0; for (let j = -4; j <= 4; j++) s += (5 - Math.abs(j)) / 25 * Math.max(...[-2, -1, 0, 1, 2].map((q) => speed(i + j + q, k))); return s; };
const openFor = (t) => { const i = Math.round(t * 30); return Math.max(lerp(0.42, 1, ez(nearby(i, 0), 9, 24)), lerp(0.42, 0.85, ez(nearby(i, 1), 16, 48))); };
// Fast moves also get more samples, and a shutter that opens and closes gradually.
export function plan(t, base) {
  const id = `${t} ${base}`; if (memo.has(id)) return memo.get(id); let shutter = openFor(t) / 60, m = travel(t, shutter)[1]; const most = 130; if (m > most) { shutter *= most / m; m = most; }
  const soft = 0.6 * ez(m, 5, 15); const r = { shutter, soft, travel: m, samples: Math.round(clamp(Math.max(base * (0.8 + m / 60), m * (1 + 0.6 * soft) / 1.45), base * (t > 31.6 ? 1.4 : 0.8), base * 3.4)) }; memo.set(id, r); return r;
}
export function beauty(t, { samples = 20, gain = 1 } = {}) {
  if (t < 4.6) { U.manualScreen(O.man.g, manual(t)); O.man.tex.needsUpdate = true; }
  return eng.render(t, { ...plan(t, samples), camAt, update, gain });
}
export { O, L };
