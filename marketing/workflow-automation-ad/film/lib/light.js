// light.js: one light for everything in the film. The room is baked in two halves (soft room light, and sun); this adds them together again,
// moves the shadows of a branch across the sun, and tells polished things (cards, brass, silver) what they reflect.
import * as THREE from 'three';
const v = (value) => ({ value });
export const LIGHT = { sun: v(1), clock: v(0), leafT: v(null), plasterT: v(null), wb: v(new THREE.Vector3(1.022, 1, 0.958)), expo: v(1.17) };
export const SUN = [0.7583, -0.3791, -0.5308];                             // the way the sunlight travels (x right, y up, z towards the camera); the same as in blender/office.py
export const GLSL = `
  uniform sampler2D leafT, plasterT; uniform float sun, clock, expo; uniform vec3 wb;
  float leaves(vec3 p){                                                    // how much sun gets past the branch outside the window, at this point of the room
    float k = (p.z + .78) / .5308; vec2 u = (vec2(p.x + k * .7583, p.y - k * .3791) - vec2(-1., .55)) * .5;
    vec2 a = vec2(sin(clock * .62 + u.y * 5.) * .0050 + sin(clock * 1.13) * .0018, cos(clock * .50 + u.x * 4.) * .0040), b = vec2(sin(clock * .41 + u.y * 3. + 1.7) * .0085, cos(clock * .36 + u.x * 3.) * .0065);
    return (1. - .40 * texture2D(leafT, u + a).r) * (1. - .30 * texture2D(leafT, u * .93 + vec2(.05, .02) + b).g); }
  vec3 shoulder(vec3 x){ return mix(x, .62 + .38 * (1. - exp(-(x - .62) / .38)), step(vec3(.62), x)); }      // whites roll off softly instead of clipping
  // The room as a polished surface sees it. r points where the reflection comes from.
  vec3 studio(vec3 r){
    vec3 c = mix(vec3(.050, .051, .056), vec3(.30, .28, .25), smoothstep(-.05, -.80, r.y));                  // dark end of the room, pale desk and floor
    c = mix(c, vec3(.34, .345, .355), smoothstep(.12, .62, r.y)); c += vec3(1.5, 1.5, 1.48) * smoothstep(.62, .82, r.y);                     // ceiling
    c += vec3(3.4, 3.25, 3.0) * smoothstep(.72, .94, dot(r, normalize(vec3(-.80, .34, .46))));                                               // the window
    c = mix(c, vec3(.70, .69, .665) * (.72 + .28 * sun), smoothstep(-.05, -.45, r.z)); return c; }                                           // behind: the lit wall
`;
const with_ = (u) => ({ sun: LIGHT.sun, clock: LIGHT.clock, leafT: LIGHT.leafT, plasterT: LIGHT.plasterT, wb: LIGHT.wb, expo: LIGHT.expo, ...u });
export { with_ as lit };
// Everything in the room: two baked pictures added together. fine: how much of the plaster's own relief to show (the wall only).
export function roomMaterial(room, sun, { fine = 0, side = THREE.FrontSide } = {}) {
  return new THREE.ShaderMaterial({ side, uniforms: with_({ tR: v(room), tS: v(sun), fine: v(fine), dim: v(1) }),
    vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D tR, tS; uniform float fine, dim; varying vec2 vUv; varying vec3 vP; ${GLSL}
      void main(){ vec3 a = texture2D(tR, vUv).rgb * 1.6, b = texture2D(tS, vUv).rgb * 1.6;
        if (fine > 0.) { vec2 d = texture2D(plasterT, vP.xy * 1.55).rg - .5; b *= 1. + d.r * .30 * fine; a *= 1. + d.g * .055 * fine + d.r * .05 * fine; }
        gl_FragColor = vec4(shoulder((a + b * sun * leaves(vP)) * wb * expo * dim), 1.); }` });
}
