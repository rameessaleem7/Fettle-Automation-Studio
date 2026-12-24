// engine.js: the 3-D half of the film. Every frame is N renders of the scene, each from a slightly different point on
// the lens and moment in the shutter, averaged in linear light: real depth of field, motion blur and anti-aliasing.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { C } from './theme.js';
import { GLSL, LIGHT, lit, roomMaterial } from './light.js';
export { THREE };
export const W = 1080, H = 1920, FOV = 38;

const fsq = (frag, uniforms, extra = {}) => {
  const m = new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, ...extra,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: frag });
  const s = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q);
  return { scene: s, mat: m };
};

// a step close to f * n that shares no factor with n, so counting round in steps of it visits every place once
const stride = (n, f) => { const gcd = (a, b) => (b ? gcd(b, a % b) : a); let k = Math.max(1, Math.round(n * f)); while (gcd(k, n) > 1) k++; return k; };
// The n samples of one picture: when each is taken (0 to 1 is the nominal shutter), how much it counts, and which stretch of a fade it stands for.
// The shutter opens and closes gradually, like a real one, so a fast move has no hard edge at either end of its blur; `soft` is the share of the
// time that takes, and it stays open a little longer to make up for it. The order is shuffled, so time, lens position and fades are unrelated.
const opening = (x, soft) => { const e = Math.min(x, 1 - x) / Math.max(soft / 2, 1e-6); return e >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * e); }, longer = (soft) => 1 + 0.6 * soft, taken = new Map();
export function exposure(n, soft = 0) {
  const id = `${n} ${soft.toFixed(3)}`; if (taken.has(id)) return taken.get(id);
  const a = stride(n, 0.618), b = stride(n, 0.382), E = Array.from({ length: n }, (_, i) => { const j = (i * a) % n, x = (j + 0.5) / n; return { at: x * longer(soft), w: opening(x, soft), turn: (j * b) % n }; });
  const sum = E.reduce((s, e) => s + e.w, 0); let from = 0; for (const e of [...E].sort((p, q) => p.turn - q.turn)) { e.w /= sum; e.from = from; from += e.w; }
  taken.set(id, E); return E;
}
// The same shutter as n moments that all count the same: they lie closer together where it is fully open.
export function moments(n, soft = 0) {
  const M = 600, c = [0]; for (let k = 0; k < M; k++) c.push(c[k] + opening((k + 0.5) / M, soft)); const a = stride(n, 0.618);
  return Array.from({ length: n }, (_, i) => { const q = (((i * a) % n) + 0.5) / n * c[M]; let k = 0; while (c[k + 1] < q) k++; return (k + (q - c[k]) / (c[k + 1] - c[k])) / M * longer(soft); });
}
export const lensAt = (i, n) => { const r = Math.sqrt((i + 0.5) / n), a = i * 2.399963; return [r * Math.cos(a), r * Math.sin(a)]; };      // and where on the lens

export class Engine {
  constructor(scale = 1) {
    this.w = Math.round(W * scale); this.h = Math.round(H * scale);
    const cv = document.createElement('canvas'); cv.width = this.w; cv.height = this.h;
    const R = this.R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, preserveDrawingBuffer: true });
    R.setPixelRatio(1); R.setSize(this.w, this.h, false); R.autoClear = false; R.toneMapping = THREE.NoToneMapping;
    R.setClearColor(0xdddcd8, 1);
    this.rt = new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.acc = new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.add = fsq('uniform sampler2D t; uniform float k; varying vec2 vUv; void main(){ gl_FragColor = vec4(min(texture2D(t, vUv).rgb, vec3(4.)) * k, 1.); }',
      { t: { value: this.rt.texture }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
    this.out = fsq(`uniform sampler2D t, bloom; uniform float gain, seed; varying vec2 vUv;
      float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031 + seed); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(vec3(.0031308), c)); }
      void main(){
        vec3 c = (texture2D(t, vUv).rgb + texture2D(bloom, vUv).rgb * .55) * gain;
        vec2 p = (vUv - .5) * vec2(.82, 1.); c *= 1. - .13 * smoothstep(.36, .80, length(p));      // lens fall-off
        c = mix(c, c * c * (3. - 2. * c), .10);                                                       // a touch of contrast
        vec3 s = enc(clamp(c, 0., 1.));
        float g = (h(gl_FragCoord.xy) + h(gl_FragCoord.xy + 71.7) - 1.);                            // fine grain, also stops banding
        gl_FragColor = vec4(s + g * 1.5 / 255., 1.);
      }`, { t: { value: this.acc.texture }, bloom: { value: null }, gain: { value: 1 }, seed: { value: 0 } });
    const bw = Math.round(this.w / 4), bh = Math.round(this.h / 4), bt = () => new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.b1 = bt(); this.b2 = bt();                                                                        // anything brighter than white (a glint on metal or glass) gets a small soft glow; nothing else does
    this.pick = fsq('uniform sampler2D t; varying vec2 vUv; uniform vec2 px; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) c += min(max(texture2D(t, vUv + (vec2(float(i), float(j)) - 1.5) * px).rgb - 1., 0.), vec3(2.5)); gl_FragColor = vec4(c / 16., 1.); }', { t: { value: this.acc.texture }, px: { value: new THREE.Vector2(1 / this.w, 1 / this.h) } });
    this.blur = fsq('uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c = vec3(0.); float k = 0.; for (int i = -9; i <= 9; i++) { float x = float(i), g = exp(-x * x / 10.) + .22 * exp(-x * x / 60.); c += texture2D(t, vUv + d * x).rgb * g; k += g; } gl_FragColor = vec4(c / k, 1.); }', { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(FOV, W / H, 0.02, 12);
    this.loader = new THREE.TextureLoader();
  }

  tex(canvas, aniso = 8) {
    const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
  }
  async image(url, flipY = true) {
    const t = await this.loader.loadAsync(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = flipY; return t;
  }

  // Each object comes with two pictures of its light: the room's, and the sun's.
  async office(dir, names) {
    const gl = new GLTFLoader(); this.set = {}; const rep = async (n, mode, cs) => { const t = await this.loader.loadAsync(`${dir}/${n}.webp`); t.colorSpace = cs; t.wrapS = t.wrapT = mode; t.anisotropy = 4; return t; };
    [LIGHT.leafT.value, LIGHT.plasterT.value] = await Promise.all([rep('leaves', THREE.MirroredRepeatWrapping, THREE.NoColorSpace), rep('plaster', THREE.RepeatWrapping, THREE.NoColorSpace)]);
    await Promise.all(names.map(async (n) => {
      const [g, a, b] = await Promise.all([gl.loadAsync(`${dir}/${n}.glb`), this.image(`${dir}/${n}-room.webp`, false), this.image(`${dir}/${n}-sun.webp`, false)]);
      const mat = roomMaterial(a, b, { fine: n.startsWith('wall') ? 0.42 : 0, side: n === 'plant' ? THREE.DoubleSide : THREE.FrontSide });
      g.scene.traverse((o) => { if (o.isMesh) o.material = mat; });
      this.scene.add(g.scene); this.set[n] = g.scene;
    }));
  }

  // cam: { p, t, roll, focus (m), lens (m, aperture radius) }.  update(time) poses everything for one moment.
  render(t, { samples = 20, shutter = 1 / 60, soft = 0, camAt, update, gain = 1 }) {
    const { R, cam } = this, N = samples, shots = exposure(N, soft); this.samples = N;
    R.setRenderTarget(this.acc); R.setClearColor(0, 0); R.clear(); R.setClearColor(0xdddcd8, 1);
    const right = new THREE.Vector3(), up = new THREE.Vector3(), fw = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      const ti = t + shutter * shots[i].at; this.add.mat.uniforms.k.value = shots[i].w;
      const c = camAt(ti);
      cam.position.set(...c.p); cam.up.set(Math.sin(c.roll || 0), Math.cos(c.roll || 0), 0); cam.lookAt(...c.t); cam.updateMatrixWorld();
      this.focusCam = { p: cam.position.clone(), q: cam.quaternion.clone() };
      update(ti, cam, shots[i].from, shots[i].w);
      cam.matrixWorld.extractBasis(right, up, fw);
      const [lx, ly] = lensAt(i, N).map((v) => v * (c.lens || 0));
      cam.position.addScaledVector(right, lx).addScaledVector(up, ly); cam.updateMatrixWorld();
      cam.updateProjectionMatrix();
      const P = cam.projectionMatrix.elements, f = c.focus || 1;
      const jx = ((i * 0.754877666 + 0.5) % 1 - 0.5) * 1.15, jy = ((i * 0.569840291 + 0.5) % 1 - 0.5) * 1.15;
      P[8] += -P[0] * lx / f - 2 * jx / this.w; P[9] += -P[5] * ly / f - 2 * jy / this.h;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      R.setRenderTarget(this.rt); R.clear(); R.render(this.scene, cam);
      R.setRenderTarget(this.acc); R.render(this.add.scene, cam);
    }
    this.out.mat.uniforms.gain.value = gain; this.out.mat.uniforms.seed.value = (Math.round(t * 30) * 0.0137) % 1;
    const B = this.blur.mat.uniforms, k = this.w / 1080; R.setRenderTarget(this.b1); R.render(this.pick.scene, cam);
    B.t.value = this.b1.texture; B.d.value.set(k / this.b1.width, 0); R.setRenderTarget(this.b2); R.render(this.blur.scene, cam); B.t.value = this.b2.texture; B.d.value.set(0, k / this.b1.height); R.setRenderTarget(this.b1); R.render(this.blur.scene, cam); this.out.mat.uniforms.bloom.value = this.b1.texture;
    R.setRenderTarget(null); R.render(this.out.scene, cam);
    return R.domElement;
  }
}

// ------------------------------------------------------------------ objects
const IGN = 'float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }';
// Fades are done by sample coverage: every pixel shows the surface in samples whose weights add up to exactly the opacity, starting at a different sample. Faded cards still sort correctly and there is no grain.
const cardVert = `attribute vec2 aC, aO; uniform vec2 size; uniform float rad, thick; varying vec2 vUv; varying vec3 vN, vP; void main(){
  vec3 p = position; vUv = uv; if (size.x > 0.) { p = vec3(aC * (size * .5 - rad) + aO * rad, position.z * thick); vUv = p.xy / size + .5; }
  vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const cardFrag = `uniform sampler2D tA, tB; uniform float fitA, fitB, mixAmt, thru, opacity, from, share, gloss, dim, ghost; uniform vec3 flat3, ghostTo; uniform bool useTex; uniform vec2 clip, size; uniform float rad;
  varying vec2 vUv; varying vec3 vN, vP; ${GLSL} ${IGN}
  void main(){
    if (gl_FragCoord.x < clip.x || gl_FragCoord.x > clip.y) discard;
    float cover = 1.; if (opacity < .998) { float x = fract(from + ign(gl_FragCoord.xy)); cover = (clamp(opacity - x, 0., share) + clamp(min(opacity, x + share - 1.), 0., share)) / share; if (cover <= 0.) discard; }
    vec3 c = flat3;
    if (useTex) {                                                                                 // fit: artwork stays put on the left while the card gets longer
      vec3 a = texture2D(tA, vec2(min(vUv.x * fitA, .998), vUv.y)).rgb, b = texture2D(tB, vec2(min(vUv.x * fitB, .998), vUv.y)).rgb, lo = thru > 2.5 ? max(a, b) : min(a, b);
      if (thru > 1.5 && thru < 2.5 && vUv.x * size.x > .85 * size.y) lo = min(lo, mix(texture2D(tB, vec2(min(vUv.x * fitB, .998), .1)).rgb, texture2D(tB, vec2(min(vUv.x * fitB, .998), .9)).rgb, clamp((vUv.y - .1) / .8, 0., 1.)));   // rows: right of the icon, clear to the bare card
      c = thru > .5 ? (mixAmt < .5 ? mix(a, lo, mixAmt * 2.) : mix(lo, b, mixAmt * 2. - 1.)) : mix(a, b, mixAmt);   // thru: old words clear before the new ones appear, so two labels never overlap (1 light words on dark, 2 rows, 3 dark words on light)
    }
    vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(cameraPosition - vP), R = reflect(-V, N); float nv = clamp(dot(N, V), 0., 1.), fr = pow(1. - nv, 5.), s = sun * leaves(vP);
    c *= dim * (.835 + .085 * dot(N, vec3(-.532, .436, .726)) + .125 * s * max(0., dot(N, vec3(-.7583, .3791, .5308))) / .5308);      // room light, and the same moving sun as on the wall
    if (useTex) { float sheen = smoothstep(-.30, .34, R.y * .62 - R.x * .95 - .06); c += gloss * (studio(R) * (.040 + .96 * fr) + vec3(.034, .035, .037) * sheen * nv);   // dark glass: the room at a glance, and the tall window behind the camera as a slow sheen
      if (size.x > 0.) { vec2 q = abs((vUv - .5) * size) - size * .5 + rad, k = max(q, 0.); float l = length(k), d = -(l + min(max(q.x, q.y), 0.) - rad), px = fwidth(d); vec2 n = sign(vUv - .5) * (l > 1e-6 ? k / l : (q.x > q.y ? vec2(1., 0.) : vec2(0., 1.)));   // the ground edge of the glass: it catches the window along the top and left
        float e = smoothstep(max(rad * .085, px * 1.7), max(rad * .03, px * .4), d), up = dot(n, vec2(-.62, .785)); c += gloss * e * (vec3(1., .985, .95) * (.30 * pow(max(up, 0.), 1.6) + .035) - c * .35 * max(-up, 0.)); } }
    else c = c * .8 + studio(R) * mix(.20, 1., fr) * min(gloss, 1.) * .62;                                                                                                       // its polished edge
    gl_FragColor = vec4(mix(c, ghostTo, ghost), cover);
  }`;
const WHITE = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); WHITE.needsUpdate = true;
export function surface({ tex = null, color = '#ffffff', gloss = 1 } = {}) {
  return new THREE.ShaderMaterial({ vertexShader: cardVert, fragmentShader: cardFrag, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: lit({
    tA: { value: tex || WHITE }, tB: { value: tex || WHITE }, mixAmt: { value: 0 }, thru: { value: 0 }, fitA: { value: 1 }, fitB: { value: 1 }, opacity: { value: 1 }, from: { value: 0 }, share: { value: 1 }, gloss: { value: gloss },
    dim: { value: 1 }, ghost: { value: 0 }, ghostTo: { value: new THREE.Color('#e4e3df') }, flat3: { value: new THREE.Color(color) }, useTex: { value: !!tex },
    size: { value: new THREE.Vector2(0, 0) }, rad: { value: .01 }, thick: { value: 1 }, clip: { value: new THREE.Vector2(-1e6, 1e6) } }) });
}
export function roundedShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s;
}
// A slab with a printed face. Origin at the centre of the front face, facing +z. Shape is set live with setSize().
let SLAB = null;
function slabGeo() {
  if (SLAB) return SLAB; const w = 4, h = 3, r = 1, d = 0.5, bev = 0.09;                    // in units of the corner radius
  const tag = (g) => { const p = g.attributes.position, n = p.count, C = new Float32Array(n * 2), O = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), sx = Math.sign(x), sy = Math.sign(y); C.set([sx, sy], i * 2); O.set([x - sx * (w / 2 - r), y - sy * (h / 2 - r)], i * 2); } g.setAttribute('aC', new THREE.BufferAttribute(C, 2)); g.setAttribute('aO', new THREE.BufferAttribute(O, 2)); return g; };
  const face = tag(new THREE.ShapeGeometry(roundedShape(w - bev * 1.2, h - bev * 1.2, r - bev * 0.6), 12));
  const body = new THREE.ExtrudeGeometry(roundedShape(w - 2 * bev, h - 2 * bev, r - bev), { depth: d - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 12 });
  body.translate(0, 0, -d + bev - 0.012); return (SLAB = { face, body: tag(body) });
}
export function slab({ tex, tex2, side = C.edge, gloss = 1, w = .2, h = .13, r = .011, depth = .006 } = {}) {
  const g = new THREE.Group(), G = slabGeo(), front = new THREE.Mesh(G.face, surface({ tex, gloss })), body = new THREE.Mesh(G.body, surface({ color: side, gloss: gloss * 1.6 }));
  if (tex2) front.material.uniforms.tB.value = tex2; front.frustumCulled = body.frustumCulled = false; g.add(body, front);
  g.userData = { front, body, mats: [front.material, body.material] }; setSize(g, w, h, r, depth); return g;
}
export function setSize(g, w, h, r, depth) { Object.assign(g.userData, { w, h, r, depth }); for (const m of g.userData.mats) { const u = m.uniforms; u.size.value.set(w, h); u.rad.value = r; u.thick.value = depth / 0.5; } }
export function setSurf(g, o) { for (const m of g.userData.mats) for (const k in o) if (m.uniforms[k]) m.uniforms[k].value = o[k]; }

// A soft shadow (or, with a colour, a glow) of a rounded rectangle; computed, so any size and softness.
export function shadow(color = C.shade) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { b: { value: new THREE.Vector2(.1, .06) }, r: { value: .011 }, s: { value: .01 },
    o: { value: .3 }, col: { value: new THREE.Color(color) }, ring: { value: 0 }, clip: { value: new THREE.Vector2(-1e6, 1e6) } },
    vertexShader: 'varying vec2 vP; uniform vec2 b; uniform float s; void main(){ vP = position.xy * (b + 3. * s) * 2.; gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 0., 1.); }',
    fragmentShader: `varying vec2 vP; uniform vec2 b; uniform float r, s, o, ring; uniform vec3 col; uniform vec2 clip;
      void main(){ if (gl_FragCoord.x < clip.x || gl_FragCoord.x > clip.y) discard; float rr = min(r + s * .9, min(b.x, b.y)); vec2 q = abs(vP) - b + rr; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - rr;
        float a = 1. / (1. + exp(d * 1.9 / s)); if (ring > 0.) a *= mix(1., smoothstep(-ring, 0., d), .9);
        gl_FragColor = vec4(col, a * o); if (gl_FragColor.a < .002) discard; }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.frustumCulled = false; q.renderOrder = 1; return q;
}
export function setShadow(q, { w, h, r = 0.011, s = 0.01, o = 0.3, color, ring }) {
  const u = q.material.uniforms; u.b.value.set(w / 2, h / 2); u.r.value = r; u.s.value = s; u.o.value = o; if (color) u.col.value.set(color); if (ring !== undefined) u.ring.value = ring; q.visible = o > 0.003;
}

// ---- brass: tubes that run between the cards, and the wire frames on the wall at the end
// The way from point to point: straight pieces joined by true round bends. R is negative for a bend to the right.
export function route(pts, r) {
  const P = []; for (const p of pts) { const l = P[P.length - 1]; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 1e-5) P.push(p); } if (P.length < 2) P.push([P[0][0] + 1e-4, P[0][1], P[0][2]]);
  const S = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], x = b[0] - a[0], y = b[1] - a[1], L = Math.hypot(x, y); S.push({ a, b, dx: x / L, dy: y / L, L, t0: 0, t1: 0, R0: 0, R1: 0, h0: 0, h1: 0, f0: 0, f1: 0 }); }
  for (let i = 0; i < S.length - 1; i++) { const A = S[i], B = S[i + 1], phi = Math.atan2(A.dx * B.dy - A.dy * B.dx, A.dx * B.dx + A.dy * B.dy), f = Math.abs(phi) / 2; if (f < 0.01 || r <= 0) continue;
    const h = Math.tan(f), t = Math.min(r * h, A.L / 2, B.L / 2); A.t1 = B.t0 = t; A.R1 = B.R0 = Math.sign(phi) * t / h; A.h1 = B.h0 = h; A.f1 = B.f0 = f; }
  let s = 0; for (const q of S) { q.s = s + Math.abs(q.R0) * q.f0; s = q.s + q.L - q.t0 - q.t1 + Math.abs(q.R1) * q.f1; q.e = s; }       // q.s: how far along the way its straight part starts
  const at = (f) => { const d = Math.min(1, Math.max(0, f)) * s, q = S.find((o) => d <= o.e) || S[S.length - 1], st = q.L - q.t0 - q.t1; let u = q.t0 + d - q.s, v = 0;
    if (d < q.s && q.R0) { const R = Math.abs(q.R0), th = (q.s - d) / R; u = q.t0 - R * Math.sin(th); v = Math.sign(q.R0) * R * (1 - Math.cos(th)); }
    else if (d > q.s + st && q.R1) { const R = Math.abs(q.R1), th = (d - q.s - st) / R; u = q.L - q.t1 + R * Math.sin(th); v = Math.sign(q.R1) * R * (1 - Math.cos(th)); }
    return [q.a[0] + q.dx * u - q.dy * v, q.a[1] + q.dy * u + q.dx * v, q.a[2] + (q.b[2] - q.a[2]) * u / q.L]; };
  return { S, len: s, at };
}
const BRASS = `vec3 brass(vec3 col, float n, vec2 across, vec3 P){ n = clamp(n, -1., 1.); vec3 N = vec3(normalize(across) * n, sqrt(max(0., 1. - n * n))), V = normalize(cameraPosition - P), R = reflect(-V, N);
  return col * (.46 + .40 * max(0., dot(N, vec3(-.532, .436, .726))) + .20 * sun * leaves(P)) + studio(R) * vec3(.95, .68, .32) * .42; }`;      // its own warm colour, and the room mirrored along it
const WALK = `varying vec2 vQ; varying vec4 vA, vB;                                  // where this pixel is relative to the way: v = how far off it (left is +), s = how far along it, n = straight across it
  void walk(out float v, out float s, out vec2 n){ vec2 m = vec2(0., 1.); v = vQ.y; s = vA.w + vQ.x - vB.x; float e = vA.z - vB.z;
    if (vB.y != 0. && vQ.x < vB.x) { float R = abs(vB.y), k = sign(vB.y); vec2 c = vQ - vec2(vB.x, vB.y); float l = max(length(c), 1e-6); m = -k * c / l; v = k * (R - l); s = vA.w - R * atan(vB.x - vQ.x, max(R - k * vQ.y, 1e-6)); }
    else if (vB.w != 0. && vQ.x > e) { float R = abs(vB.w), k = sign(vB.w); vec2 c = vQ - vec2(e, vB.w); float l = max(length(c), 1e-6); m = -k * c / l; v = k * (R - l); s = vA.w + e - vB.x + R * atan(vQ.x - e, max(R - k * vQ.y, 1e-6)); }
    n = vA.xy * m.x + vec2(-vA.y, vA.x) * m.y; }`;
const NP = 4, NS = 4;
export class Line {
  constructor({ color = C.gold, hot = C.goldHot } = {}) {
    const g = this.geo = new THREE.BufferGeometry(), at = (name, k) => g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(NS * 4 * k), k).setUsage(THREE.DynamicDrawUsage)); at('position', 3); at('q', 2); at('sa', 4); at('sb', 4);
    g.setIndex(Array.from({ length: NS }, (_, i) => [0, 1, 2, 1, 3, 2].map((k) => k + i * 4)).flat());
    const u = { col: { value: new THREE.Color(color) }, hot: { value: new THREE.Color(hot) }, shade: { value: new THREE.Color(C.shade) }, rad: { value: .0022 }, ext: { value: .016 }, len: { value: 1 }, head: { value: 1 }, top: { value: 0 }, o: { value: 1 }, glow: { value: 1 },
      ps: { value: new Float32Array(NP).fill(-9) }, ghost: { value: 0 }, drop: { value: new THREE.Vector3(.0070, -.0088, -.006) }, soft: { value: .0040 }, dark: { value: .38 }, blur: { value: 0 } };
    const vert = (off) => `attribute vec2 q; attribute vec4 sa, sb; varying vec2 vQ; varying vec4 vA, vB; varying vec3 vP; uniform vec3 drop; void main(){ vQ = q; vA = sa; vB = sb; vP = position${off}; gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.); }`;
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: lit(u), vertexShader: vert(''),
      fragmentShader: `varying vec3 vP; uniform vec3 col, hot; uniform float rad, ext, len, head, top, o, glow, ghost, blur; uniform float ps[${NP}]; ${GLSL} ${BRASS} ${WALK}
        void main(){ float v, s; vec2 n; walk(v, s, n); if (s < 0. || s > len || s > head + ext * 2.2) discard;
          float w = fwidth(v) * .75, a0 = abs(v), tip = smoothstep(rad * 1.5, -rad * .5, s - head), core = (blur > 0. ? exp(-v * v / ((rad + blur) * (rad + blur))) * rad * 1.35 / (rad + blur) : 1. - smoothstep(rad - w, rad + w, a0)) * tip; vec3 c = brass(col, v / rad, n, vP);
          float g = exp(-v * v / (ext * ext * .10)) * .13 * tip, p = 0.;
          for (int i = 0; i < ${NP}; i++) { float d = s - ps[i]; p += exp(-d * d / (ext * ext * .48)); }
          float front = head < len - .0005 ? exp(-pow((s - head) / (ext * .85), 2.)) : 0.; p = min(p + front, 1.3);
          c = mix(c, hot, clamp(p * .75, 0., 1.)); g += p * exp(-v * v / (ext * ext * .16)) * .50; g *= smoothstep(ext, ext * .6, a0);
          float a = max(core * mix(1., .62, ghost), clamp(g * glow, 0., .8)) * o * (top > 0. ? smoothstep(0., top, s) : 1.); gl_FragColor = vec4(mix(col, c, core), a); if (a < .003) discard; }` });
    this.shm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: vert(' + drop'),
      fragmentShader: `uniform vec3 shade; uniform float ext, len, head, top, o, ghost, soft, dark; ${WALK}
        void main(){ float v, s; vec2 n; walk(v, s, n); float a = dark * exp(-v * v / (2. * soft * soft)) * (head < len - .0005 ? smoothstep(0., soft * 2.5, head - s) : 1.) * o * mix(1., .45, ghost) * smoothstep(ext, ext * .75, abs(v)) * (top > 0. ? smoothstep(0., top, s) : 1.); if (a < .003) discard; gl_FragColor = vec4(shade, a); }` });
    this.mesh = new THREE.Group(); const top = new THREE.Mesh(g, this.mat), low = new THREE.Mesh(g, this.shm); top.frustumCulled = low.frustumCulled = false; top.renderOrder = 3; low.renderOrder = 2; this.low = low; this.mesh.add(low, top);
  }
  // pts: [[x, y, z], ...] corner points; corners are rounded by r. head: 0..1, how far it has been drawn; pulses in 0..1; top: fades in over this length; dark: strength of its shadow.
  set(pts, { r = 0.02, head = 1, o = 1, rad = 0.0022, ext = 0.016, pulses = [], glow = 1, ghost = 0, top = 0, dark = 0.38, blur = 0, cap = 0.024 } = {}) {
    this.mesh.visible = o > 0.003 && head > 0.0005; if (!this.mesh.visible) return this;
    const W = route(pts, r), { position: pos, q: aq, sa, sb } = this.geo.attributes;                       // cap: its shadow runs on this far past the ends, under the card it is plugged into
    for (let i = 0; i < NS; i++) {
      const g = W.S[i], j = i * 4; if (!g) { for (let k = 0; k < 4; k++) pos.setXYZ(j + k, 0, 0, -99); continue; }
      [ext, -ext].forEach((v, k) => {                                      // the piece is cut along the middle of each bend, so neighbouring pieces meet without a gap or an overlap
        let u0 = i ? v * Math.sign(g.R0) * g.h0 : -cap, u1 = i < W.S.length - 1 ? g.L - v * Math.sign(g.R1) * g.h1 : g.L + cap; if (u0 > u1) u0 = u1 = (u0 + u1) / 2;
        [u0, u1].forEach((x, m) => { const n = j + k + m * 2; pos.setXYZ(n, g.a[0] + g.dx * x - g.dy * v, g.a[1] + g.dy * x + g.dx * v, g.a[2] + (g.b[2] - g.a[2]) * x / g.L); aq.setXY(n, x, v); sa.setXYZW(n, g.dx, g.dy, g.L, g.s); sb.setXYZW(n, g.t0, g.R0, g.t1, g.R1); }); });
    }
    pos.needsUpdate = aq.needsUpdate = sa.needsUpdate = sb.needsUpdate = true;
    const u = this.mat.uniforms, len = W.len; u.len.value = len; u.head.value = head * len; u.top.value = top; u.o.value = o; u.rad.value = rad; u.ext.value = ext; u.glow.value = glow; u.ghost.value = ghost; u.dark.value = dark; u.blur.value = blur; this.low.visible = dark > 0.003;
    for (let i = 0; i < NP; i++) u.ps.value[i] = pulses[i] === undefined ? -9 : pulses[i] * len;
    this.path = W; return this;
  }
}
// The outline of a card in brass wire, with its shadow on the wall just behind.
export function wire() {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: lit({ b: { value: new THREE.Vector2(.1, .06) }, r: { value: .01 }, rad: { value: .0012 }, soft: { value: 0 }, o: { value: 0 }, col: { value: new THREE.Color(C.gold) }, shade: { value: new THREE.Color(C.shade) } }),
    vertexShader: 'varying vec2 vQ; varying vec3 vP; uniform vec2 b; void main(){ vQ = position.xy * (b + .02) * 2.; vec4 w = modelMatrix * vec4(vQ, 0., 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec2 vQ; varying vec3 vP; uniform vec2 b; uniform float r, rad, soft, o; uniform vec3 col, shade; ${GLSL} ${BRASS}
      float box(vec2 p, out vec2 n){ vec2 q = abs(p) - b + r, k = max(q, 0.); float l = length(k); n = sign(p) * (l > 1e-6 ? k / l : (q.x > q.y ? vec2(1., 0.) : vec2(0., 1.))); return l + min(max(q.x, q.y), 0.) - r; }
      void main(){ vec2 n, m; float d = box(vQ, n), e = box(vQ - vec2(.0042, -.0054), m), w = fwidth(d) * .75, core = soft > 0. ? exp(-d * d / ((rad + soft) * (rad + soft))) * rad * 1.35 / (rad + soft) : 1. - smoothstep(rad - w, rad + w, abs(d)), sh = .24 * exp(-e * e / .000016) * (1. - core), a = core + sh; if (a * o < .003) discard;
        gl_FragColor = vec4(mix(shade, brass(col, d / rad, n, vP), core / a), a * o); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.frustumCulled = false; q.renderOrder = 3; q.visible = false; return q;
}
export function setWire(q, { w, h, r, rad, o, soft = 0 }) { const u = q.material.uniforms; q.visible = o > 0.003; u.b.value.set(w / 2, h / 2); u.r.value = r; u.rad.value = rad; u.o.value = o; u.soft.value = soft; }

// A glowing data particle: always faces the lens.
export function particle() {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { o: { value: 1 }, col: { value: new THREE.Color(C.gold) } },
    vertexShader: 'varying vec2 v; void main(){ v = position.xy * 2.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 v; uniform float o; uniform vec3 col; void main(){ float d = length(v); float core = smoothstep(.24, .18, d), hot = smoothstep(.17, .08, d);
      float halo = exp(-d * d * 7.) * .55; float a = max(core, halo) * o; gl_FragColor = vec4(mix(col, vec3(1., .975, .90), hot), a); if (a < .004) discard; }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.frustumCulled = false; q.renderOrder = 4; return q;
}

// A cut-out photograph standing in the room. lod blurs it in step with the lens, so a handful of samples stays smooth.
export function cutout(tex, w, h) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: tex }, lod: { value: 0 }, opacity: { value: 1 }, gain: { value: new THREE.Vector3(1, 1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D t; uniform float lod, opacity; uniform vec3 gain; varying vec2 vUv;
      void main(){ vec4 c = textureLod(t, vUv, lod); float a = c.a * opacity; if (a < .004) discard;
        vec3 s = c.rgb / max(c.a, .001); gl_FragColor = vec4(mix(s / 12.92, pow((s + .055) / 1.055, vec3(2.4)), step(vec3(.04045), s)) * gain, a); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.frustumCulled = false; q.renderOrder = 9; return q;
}
// A photograph locked to the frame (left half of the split screen). Graded in the shader; hidden right of clip.y.
export function plate(tex) {
  const m = new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: tex }, uvr: { value: new THREE.Vector4(0, 0, 1, 1) }, clip: { value: new THREE.Vector2(-1e6, 1e6) }, opacity: { value: 1 }, sat: { value: .3 }, dim: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D t; uniform vec4 uvr; uniform vec2 clip; uniform float opacity, sat, dim; varying vec2 vUv;
      void main(){ if (gl_FragCoord.x < clip.x || gl_FragCoord.x > clip.y || opacity < .004) discard;
        vec3 c = texture2D(t, mix(uvr.xy, uvr.zw, vUv)).rgb; float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l) * vec3(1.02, 1., .96), c, sat); gl_FragColor = vec4(c * dim, opacity); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.frustumCulled = false; q.renderOrder = 0; return q;
}
