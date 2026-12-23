// engine.js: the 3-D half of the film. Every frame is N renders of the scene, each from a slightly different point on
// the lens and moment in the shutter, averaged in linear light: real depth of field, motion blur and anti-aliasing.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { C, ROOM } from './theme.js';
export { THREE };
export const W = 1080, H = 1920, FOV = 38;

const fsq = (frag, uniforms, extra = {}) => {
  const m = new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, ...extra,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: frag });
  const s = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q);
  return { scene: s, mat: m };
};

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
    this.out = fsq(`uniform sampler2D t; uniform float gain, seed; varying vec2 vUv;
      float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031 + seed); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(vec3(.0031308), c)); }
      void main(){
        vec3 c = texture2D(t, vUv).rgb * gain;
        vec2 p = (vUv - .5) * vec2(.82, 1.); c *= 1. - .16 * smoothstep(.34, .78, length(p));      // lens fall-off
        vec3 s = enc(clamp(c, 0., 1.));
        float g = (h(gl_FragCoord.xy) + h(gl_FragCoord.xy + 71.7) - 1.);                            // fine grain, also stops banding
        gl_FragColor = vec4(s + g * 1.5 / 255., 1.);
      }`, { t: { value: this.acc.texture }, gain: { value: 1 }, seed: { value: 0 } });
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

  async office(dir, names, ext) {
    const gl = new GLTFLoader(); this.set = {};
    await Promise.all(names.map(async (n) => {
      const [g, t] = await Promise.all([gl.loadAsync(`${dir}/${n}.glb`), this.image(`${dir}/${n}.${ext}`, false)]);
      const mat = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(...ROOM), side: n === 'plant' ? THREE.DoubleSide : THREE.FrontSide });
      g.scene.traverse((o) => { if (o.isMesh) o.material = mat; });
      this.scene.add(g.scene); this.set[n] = g.scene;
    }));
  }

  // cam: { p, t, roll, focus (m), lens (m, aperture radius) }.  update(time) poses everything for one moment.
  render(t, { samples = 20, shutter = 1 / 60, camAt, update, gain = 1 }) {
    const { R, cam } = this, N = samples; this.samples = N;
    R.setRenderTarget(this.acc); R.setClearColor(0, 0); R.clear(); R.setClearColor(0xdddcd8, 1);
    this.add.mat.uniforms.k.value = 1 / N;
    const right = new THREE.Vector3(), up = new THREE.Vector3(), fw = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      const ti = t + shutter * (((i * 7) % N) + 0.5) / N;          // shuffled, so lens position and time are unrelated
      const c = camAt(ti);
      cam.position.set(...c.p); cam.up.set(Math.sin(c.roll || 0), Math.cos(c.roll || 0), 0); cam.lookAt(...c.t); cam.updateMatrixWorld();
      this.focusCam = { p: cam.position.clone(), q: cam.quaternion.clone() };
      update(ti, cam, (i * 11 % N + 0.5) / N);
      cam.matrixWorld.extractBasis(right, up, fw);
      const r = Math.sqrt((i + 0.5) / N) * (c.lens || 0), a = i * 2.399963;
      const lx = r * Math.cos(a), ly = r * Math.sin(a);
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
    R.setRenderTarget(null); R.render(this.out.scene, cam);
    return R.domElement;
  }
}

// ------------------------------------------------------------------ objects
const IGN = 'float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }';
// Fades are done by sample coverage (each of the N samples shows or hides the surface), so faded cards still sort correctly.
const cardVert = `attribute vec2 aC, aO; uniform vec2 size; uniform float rad, thick; varying vec2 vUv; varying vec3 vN, vP; void main(){
  vec3 p = position; vUv = uv; if (size.x > 0.) { p = vec3(aC * (size * .5 - rad) + aO * rad, position.z * thick); vUv = p.xy / size + .5; }
  vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const cardFrag = `uniform sampler2D tA, tB; uniform float fitA, fitB, mixAmt, thru, opacity, thr, gloss, dim, ghost; uniform vec3 flat3, ghostTo; uniform bool useTex; uniform vec2 clip, size;
  varying vec2 vUv; varying vec3 vN, vP; ${IGN}
  void main(){
    if (gl_FragCoord.x < clip.x || gl_FragCoord.x > clip.y) discard;
    if (opacity < .998 && opacity <= fract(thr + ign(gl_FragCoord.xy))) discard;
    vec3 c = flat3;
    if (useTex) {                                                                                 // fit: artwork stays put on the left while the card gets longer
      vec3 a = texture2D(tA, vec2(min(vUv.x * fitA, .998), vUv.y)).rgb, b = texture2D(tB, vec2(min(vUv.x * fitB, .998), vUv.y)).rgb, lo = thru > 2.5 ? max(a, b) : min(a, b);
      if (thru > 1.5 && thru < 2.5 && vUv.x * size.x > .85 * size.y) lo = min(lo, mix(texture2D(tB, vec2(min(vUv.x * fitB, .998), .1)).rgb, texture2D(tB, vec2(min(vUv.x * fitB, .998), .9)).rgb, clamp((vUv.y - .1) / .8, 0., 1.)));   // rows: right of the icon, clear to the bare card
      c = thru > .5 ? (mixAmt < .5 ? mix(a, lo, mixAmt * 2.) : mix(lo, b, mixAmt * 2. - 1.)) : mix(a, b, mixAmt);   // thru: old words clear before the new ones appear, so two labels never overlap (1 light words on dark, 2 rows, 3 dark words on light)
    }
    vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(cameraPosition - vP), R = reflect(-V, N);
    float lit = .90 + .16 * dot(N, normalize(vec3(-.55, .45, .75)));                              // window side a little brighter
    float win = smoothstep(.62, .98, dot(R, normalize(vec3(-.80, .34, .50))) * 1.12 - (1. - vUv.x) * .34 - (1. - vUv.y) * .10);   // the window mirrored in the surface: slides across a card as it turns
    float fr = pow(1. - clamp(dot(N, V), 0., 1.), 4.);
    c = c * lit * dim + gloss * (win * .13 + fr * .20) * vec3(1., .985, .965);
    gl_FragColor = vec4(mix(c, ghostTo, ghost), 1.);
  }`;
const WHITE = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); WHITE.needsUpdate = true;
export function surface({ tex = null, color = '#ffffff', gloss = 1 } = {}) {
  return new THREE.ShaderMaterial({ vertexShader: cardVert, fragmentShader: cardFrag, uniforms: {
    tA: { value: tex || WHITE }, tB: { value: tex || WHITE }, mixAmt: { value: 0 }, thru: { value: 0 }, fitA: { value: 1 }, fitB: { value: 1 }, opacity: { value: 1 }, thr: { value: 0 }, gloss: { value: gloss },
    dim: { value: 1 }, ghost: { value: 0 }, ghostTo: { value: new THREE.Color('#e4e3df') }, flat3: { value: new THREE.Color(color) }, useTex: { value: !!tex },
    size: { value: new THREE.Vector2(0, 0) }, rad: { value: .01 }, thick: { value: 1 }, clip: { value: new THREE.Vector2(-1e6, 1e6) } } });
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

// A gold cable: a ribbon shaded as a tube, with a soft halo, a draw-on head and light pulses that run along it.
const NP = 4;
export class Line {
  constructor({ n = 160, color = C.gold, hot = C.goldHot } = {}) {
    this.n = n; const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('sv', new THREE.BufferAttribute(new Float32Array(n * 2 * 2), 2).setUsage(THREE.DynamicDrawUsage));
    const ix = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { col: { value: new THREE.Color(color) }, hot: { value: new THREE.Color(hot) },
      rad: { value: .0022 }, ext: { value: .016 }, len: { value: 1 }, head: { value: 1 }, tail: { value: 0 }, o: { value: 1 }, glow: { value: 1 }, ps: { value: new Float32Array(NP).fill(-9) }, ghost: { value: 0 } },
      vertexShader: 'attribute vec2 sv; varying vec2 vS; void main(){ vS = sv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 vS; uniform vec3 col, hot; uniform float rad, ext, len, head, tail, o, glow, ghost; uniform float ps[${NP}];
        void main(){ float s = vS.x, v = abs(vS.y) * ext; if (s > head + ext * 2.2 || s < tail) discard;
          float w = fwidth(vS.y * ext) * .75; float tip = smoothstep(rad * 1.5, -rad * .5, s - head);
          float core = (1. - smoothstep(rad - w, rad + w, v)) * tip;
          float n = clamp(vS.y * ext / rad, -1., 1.); vec3 c = col * (.80 + .34 * (1. - n * n)) + .16 * pow(max(0., 1. - pow(abs(n - .32) * 1.6, 2.)), 3.);
          float g = exp(-v * v / (ext * ext * .10)) * .20 * tip, p = 0.;
          for (int i = 0; i < ${NP}; i++) { float d = s - ps[i]; p += exp(-d * d / (ext * ext * .48)); }
          float front = head < len - .0005 ? exp(-pow((s - head) / (ext * .85), 2.)) : 0.; p = min(p + front, 1.3);
          c = mix(c, hot, clamp(p * .75, 0., 1.)); g += p * exp(-v * v / (ext * ext * .16)) * .55;
          float a = max(core * mix(1., .55, ghost), clamp(g * glow, 0., .8)); gl_FragColor = vec4(mix(col, c, core), a * o); if (gl_FragColor.a < .003) discard; }` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
  }
  // pts: [[x, y, z], ...] corner points; corners are rounded by r. head/tail in 0..1 of the length; pulses in 0..1.
  set(pts, { r = 0.02, head = 1, tail = 0, o = 1, rad = 0.0022, ext = 0.016, pulses = [], glow = 1, ghost = 0 } = {}) {
    this.mesh.visible = o > 0.003 && head > 0.0005 && head > tail; if (!this.mesh.visible) return this;
    const P = roundPath(pts, r, this.n), pos = this.geo.attributes.position, sv = this.geo.attributes.sv, len = P.len;
    for (let i = 0; i < this.n; i++) {
      const a = P.p[Math.max(0, i - 1)], b = P.p[Math.min(this.n - 1, i + 1)], q = P.p[i];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      pos.setXYZ(i * 2, q[0] - ty * ext, q[1] + tx * ext, q[2]); pos.setXYZ(i * 2 + 1, q[0] + ty * ext, q[1] - tx * ext, q[2]);
      sv.setXY(i * 2, P.s[i], 1); sv.setXY(i * 2 + 1, P.s[i], -1);
    }
    pos.needsUpdate = sv.needsUpdate = true;
    const u = this.mat.uniforms; u.len.value = len; u.head.value = head * len; u.tail.value = tail * len; u.o.value = o; u.rad.value = rad; u.ext.value = ext; u.glow.value = glow; u.ghost.value = ghost;
    for (let i = 0; i < NP; i++) u.ps.value[i] = pulses[i] === undefined ? -9 : pulses[i] * len;
    this.path = P; return this;
  }
}
export function roundPath(pts, r, n) {
  const seg = [];                                        // straight pieces and arcs, as dense points
  const add = (p) => { const l = seg[seg.length - 1]; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]) > 1e-6) seg.push(p); };
  add(pts[0]);
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - b[k]), lu = Math.hypot(...u), lw = Math.hypot(...w);
    if (lu < 1e-6 || lw < 1e-6) continue;
    const q = Math.min(r, lu / 2, lw / 2), p0 = b.map((v, k) => v - u[k] / lu * q), p1 = b.map((v, k) => v + w[k] / lw * q);
    for (let j = 0; j <= 10; j++) { const t = j / 10; add([0, 1, 2].map((k) => (1 - t) ** 2 * p0[k] + 2 * t * (1 - t) * b[k] + t * t * p1[k])); }
  }
  add(pts[pts.length - 1]);
  const S = [0]; for (let i = 1; i < seg.length; i++) S.push(S[i - 1] + Math.hypot(...seg[i].map((v, k) => v - seg[i - 1][k])));
  const len = S[S.length - 1] || 1e-6, p = [], s = []; let j = 0;
  for (let i = 0; i < n; i++) {
    const d = (len * i) / (n - 1); while (j < S.length - 2 && S[j + 1] < d) j++;
    const k = S[j + 1] > S[j] ? (d - S[j]) / (S[j + 1] - S[j]) : 0; p.push(seg[j].map((v, m) => v + ((seg[j + 1] || seg[j])[m] - v) * k)); s.push(d);
  }
  return { p, s, len, at: (f) => { const x = Math.min(0.99999, Math.max(0, f)) * (n - 1), i = Math.floor(x), k = x - i; return p[i].map((v, m) => v + (p[i + 1][m] - v) * k); } };
}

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
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: tex }, lod: { value: 0 }, opacity: { value: 1 }, thr: { value: 0 }, gain: { value: new THREE.Vector3(1, 1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D t; uniform float lod, opacity; uniform vec3 gain; varying vec2 vUv;
      void main(){ vec4 c = textureLod(t, vUv, lod); float a = c.a * opacity; if (a < .004) discard;
        vec3 s = c.rgb / max(c.a, .001); gl_FragColor = vec4(mix(s / 12.92, pow((s + .055) / 1.055, vec3(2.4)), step(vec3(.04045), s)) * gain, a); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.frustumCulled = false; q.renderOrder = 9; return q;
}
// A photograph locked to the frame (left half of the split screen). Graded in the shader; hidden right of clip.y.
export function plate(tex) {
  const m = new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: tex }, uvr: { value: new THREE.Vector4(0, 0, 1, 1) }, clip: { value: new THREE.Vector2(-1e6, 1e6) }, opacity: { value: 1 }, thr: { value: 0 }, sat: { value: .3 }, dim: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D t; uniform vec4 uvr; uniform vec2 clip; uniform float opacity, sat, dim; varying vec2 vUv;
      void main(){ if (gl_FragCoord.x < clip.x || gl_FragCoord.x > clip.y || opacity < .004) discard;
        vec3 c = texture2D(t, mix(uvr.xy, uvr.zw, vUv)).rgb; float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l) * vec3(1.02, 1., .96), c, sat); gl_FragColor = vec4(c * dim, opacity); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.frustumCulled = false; q.renderOrder = 0; return q;
}
