// logo.js: Fettle's logo as a solid piece of polished silver, hanging in the room instead of sitting on a black box.
// The outlines and the silver shading come straight from the supplied artwork (tools/logo_maps.py); the light on it comes from the scene:
// the window on the left, the ceiling, the darker room behind the camera, a soft reflection of whatever is on screen at that moment, and the
// light on the wall just behind it, so a shadow that crosses the wall crosses the metal too.
const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D shape, silver, room; uniform vec2 pad, thick, tilt, at, pan; uniform float sheen, sweep, lift, artP; uniform vec4 face, box; const int N = 14;
float small(vec2 u){ return smoothstep(.132, .124, u.y); }                              // the little line at the bottom gets a plainer, darker finish, so it stays readable
vec4 sh(vec2 u){ return texture(shape, vec2(u.x, 1. - u.y)); }                       // x, y of the surface direction; cover
float di(vec2 u){ return (texture(silver, vec2(u.x, 1. - u.y)).g - .5) * 16.; }      // distance to the nearest edge
// The room, as polished metal sees it. r points where the reflection comes from: x right, y up, z towards the camera.
vec3 studio(vec3 r){
  float up = r.y; vec3 c = mix(vec3(.052, .053, .058), vec3(.17, .16, .15), smoothstep(-.05, -.85, up));      // dark room behind the camera, pale floor below
  c = mix(c, vec3(.30, .305, .315), smoothstep(.10, .62, up)); c += vec3(1.05, 1.05, 1.03) * smoothstep(.60, .80, up);   // ceiling light
  float w = dot(r, normalize(vec3(-.80, .36, .48))); c += vec3(1.75, 1.70, 1.60) * smoothstep(.70, .93, w);              // the window, warm white
  c += vec3(.20, .21, .23) * smoothstep(.55, 1., dot(r, normalize(vec3(.92, .10, .38))));                                // light coming back off the right-hand wall
  return c; }
vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(vec3(.0031308), c)); }
vec3 metal(vec3 n, vec2 u, float art){
  vec3 V = normalize(vec3(-(at.x - .5) * .39, -(.5 - at.y) * .69, 1.)), r = reflect(-V, n);
  float flatness = smoothstep(.72, .985, n.z), d = (u.x - .5) * .80 + (u.y - .5) * .62;                    // d: position along the fall of light, top right to bottom left
  float g = d * 1.15 + pan.x + pan.y, band = .5 + .5 * sin(g * 6.2 + face.w);                               // broad soft bands of room light on the flat faces; they slide as the camera moves
  float sm = small(u); vec3 flatC = mix(vec3(face.x), vec3(mix(face.y, .060, sm)), smoothstep(.05, .95, band)) * vec3(.98, .99, 1.03);
  vec3 c = mix(studio(r) * mix(1., .30, sm), flatC, flatness);
  c += flatness * sheen * mix(1., .10, sm) * vec3(1.25, 1.22, 1.15) * exp(-pow((d - sweep) / .085, 2.));                      // a glint that runs across (not over the little line: it would vanish against the wall)
  vec3 q = texture(room, vec2(1. - (at.x + r.x * .34), at.y + .26 - r.y * .30)).rgb; q *= q; c = mix(c, c * .72 + q * .30, .45 * (1. - .8 * sm));     // the picture itself, mirrored and very soft
  return c * mix(1., art, mix(.25, 1., flatness)); }
void main(){
  vec2 u = (v - .5) * (1. + 2. * pad) + .5; vec4 s = sh(u); s.b = mix(s.b, smoothstep(.20, .60, s.b), small(u));        // thin strokes lose weight at this size, so the little line gets a touch of it back
  float art = pow(texture(silver, vec2(u.x, 1. - u.y)).r / .835, artP);
  vec3 col = vec3(0.); float a = 0.;
  vec2 th = thick * mix(1., .30, small(u));
  for (int i = N; i >= 1; i--) {                                                                            // the sides: the same outline again and again, further back
    vec2 q = u - th * float(i) / float(N); float c = sh(q).b; if (c < .02) continue;
    const float e = .0011; vec2 g = vec2(di(q + vec2(e, 0.)) - di(q - vec2(e, 0.)), di(q + vec2(0., e)) - di(q - vec2(0., e))); g /= length(g) + 1e-4;
    vec3 m = studio(normalize(vec3(-g * .92, .38))) * .62 + .012; m *= mix(1., .42, float(i) / float(N)); col = mix(col, m, c); a = mix(a, 1., c); }
  vec3 n = vec3(s.r * 2. - 1.004, -(s.g * 2. - 1.004), 0.); n.xy = n.xy * (1. - .86 * small(u)) + tilt; n.z = sqrt(max(.02, 1. - dot(n.xy, n.xy))); n = normalize(n);
  col = mix(col, metal(n, u, art), s.b); a = mix(a, 1., s.b);
  vec3 wall = texture(room, box.xy + vec2(u.x, 1. - u.y) * box.zw).rgb; float lit = clamp(dot(wall * wall, vec3(.33)) / .80, .35, 1.25); col *= mix(1., lit, .75);          // the light on the wall behind it falls on the metal as well
  col = enc(clamp(1. - exp(-col * lift), 0., 1.)); o = vec4(col * a, a); }`;
export class SilverLogo {
  async load(dir) {
    const pic = async (n) => { const i = new Image(); i.src = `${dir}/${n}`; await i.decode(); return i; }, [a, b] = await Promise.all([pic('logo-shape.webp'), pic('logo-silver.webp')]);
    this.asp = a.naturalWidth / a.naturalHeight; this.margin = 9 / 612;                                    // the maps carry a 9-pixel margin around the artwork
    const cv = this.cv = document.createElement('canvas'), g = this.g = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    const mk = (type, src) => { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s)); return s; }, p = this.p = g.createProgram();
    g.attachShader(p, mk(g.VERTEX_SHADER, VERT)); g.attachShader(p, mk(g.FRAGMENT_SHADER, FRAG)); g.linkProgram(p); g.useProgram(p);
    const q = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, q); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); const l = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
    const af = g.getExtension('EXT_texture_filter_anisotropic'); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE);
    const tex = (unit, name, img) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t); if (img) { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img); g.generateMipmap(g.TEXTURE_2D); if (af) g.texParameterf(g.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, 4); } g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, img ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.uniform1i(g.getUniformLocation(p, name), unit); return t; };
    tex(0, 'shape', a); tex(1, 'silver', b); this.roomT = tex(2, 'room', null); this.small = document.createElement('canvas'); this.small.width = 27; this.small.height = 48; this.sg = this.small.getContext('2d', { willReadFrequently: true });
    this.u = Object.fromEntries(['pad', 'thick', 'tilt', 'at', 'pan', 'sheen', 'sweep', 'lift', 'artP', 'face', 'box'].map((n) => [n, g.getUniformLocation(p, n)])); this.sil = document.createElement('canvas'); return this;
  }
  // Draws the logo into g2 (1080 x 1920 units, picture already underneath). x, y: top left of the artwork; w: its width. s: how many real pixels one unit is.
  draw(g2, src, { x, y, w, s = 1, tilt = [0, 0], pan = [0, 0], thick = [1.2, 3.2], sheen = 0, sweep = -2, lift = 1.5, o = 1, shadow = 1, face = [0.030, 0.66, 0, 0.8], artP = 3.0, over = null, ss = 3 }) {
    const { g, cv, u } = this, M = this.margin * w, W = w + 2 * M, H = W / this.asp, P = 6, SS = ss * s, cw = Math.round((W + 2 * P) * SS), ch = Math.round((H + 2 * P) * SS); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    this.sg.drawImage(src, 0, 0, src.width, src.height, 0, 0, 27, 48); this.sg.filter = 'blur(2px)'; this.sg.drawImage(this.small, 0, 0); this.sg.filter = 'none';
    g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, this.roomT); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.small);
    g.viewport(0, 0, cw, ch); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.uniform2f(u.pad, P / W, P / H); g.uniform2f(u.thick, thick[0] / W, -thick[1] / H); g.uniform2f(u.tilt, ...tilt); g.uniform2f(u.at, (x + w / 2) / 1080, (y + H / 2) / 1920); g.uniform2f(u.pan, ...pan); g.uniform1f(u.sheen, sheen); g.uniform1f(u.sweep, sweep); g.uniform1f(u.lift, lift); g.uniform1f(u.artP, artP); g.uniform4f(u.face, ...face); g.uniform4f(u.box, (x - M) / 1080, (y - M) / 1920, W / 1080, H / 1920);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    const X = x - M - P, Y = y - M - P, DW = W + 2 * P, DH = H + 2 * P;
    let to = g2; if (over) { const L = this.lay ||= document.createElement('canvas'); L.width = src.width; L.height = src.height; to = L.getContext('2d'); to.scale(s, s); }
    if (shadow > 0) {                                                                                      // shadows on the wall: tight and dark where it nearly touches, wide and soft further out, down and to the right like every other shadow
      const c = this.sil, k = 2 * s; c.width = Math.round(DW * k); c.height = Math.round(DH * k); const q = c.getContext('2d'); q.drawImage(cv, 0, 0, c.width, c.height); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#26262B'; q.fillRect(0, 0, c.width, c.height);
      const cut = (P + H * 0.872) / DH, part = (f0, f1, dx, dy, b, a) => { to.filter = `blur(${b * s}px)`; to.globalAlpha = a * shadow * o; to.drawImage(c, 0, f0 * c.height, c.width, (f1 - f0) * c.height, X + dx, Y + dy + f0 * DH, DW, (f1 - f0) * DH); };
      to.save(); for (const [dx, dy, b, a] of [[1.6, 2.4, 2.0, 0.36], [6, 8.5, 7, 0.32], [17, 24, 20, 0.24]]) part(0, cut, dx, dy, b, a); part(cut, 1, 1, 1.6, 1.4, 0.26); part(cut, 1, 4, 6, 6, 0.14); to.restore();      // the little line lies closer to the wall: a lighter shadow keeps it crisp
    }
    to.save(); to.globalAlpha = o; to.imageSmoothingEnabled = true; to.imageSmoothingQuality = 'high'; to.drawImage(cv, X, Y, DW, DH); to.restore();
    if (over) { const m = this.msk ||= document.createElement('canvas'); m.width = src.width; m.height = src.height; const q = m.getContext('2d'); q.scale(s, s); over(q); to.save(); to.setTransform(1, 0, 0, 1, 0, 0); to.globalCompositeOperation = 'destination-out'; to.drawImage(m, 0, 0); to.restore(); g2.save(); g2.setTransform(1, 0, 0, 1, 0, 0); g2.drawImage(this.lay, 0, 0); g2.restore(); }
  }
}
