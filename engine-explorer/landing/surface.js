// What the surfaces of the car do up close and how they sit in the world, added to three's own materials.
//
// Up close (always on): flakes in the paint, grain in the moulded trim, the weave of the seat cloth, flutes in
// the lamp glass, and window glass that keeps its reflections although you can see through it.
// In the world (only where a page turns it on with `world`): less light reaches the inside of the car, the wheel
// arches and the underside, and the paint reflects the car's own shadow on the ground.
// Everything is worked out from positions, so no texture is shipped and nothing needs unwrapping.
import * as THREE from 'three';

/** shared by every material: `on` 0..1, where the sun stands, and the height of the ground, in metres */
export const world = {on: {value: 0}, sun: {value: new THREE.Vector3(.4, .7, .5).normalize()}, ground: {value: -.33}, inside: {value: 1}};

/** seen from under the car, how much of the sky it hides from a point on the ground, and whether that point is in its shadow */
export const UNDER = `
float formOne(float a, float b) { float p = sqrt(1. + a * a), q = sqrt(1. + b * b);return (a / p * atan(b / p) + b / q * atan(a / q)) * .15915494; }
float slab(vec2 q, vec2 r, float h) { vec2 a = (q + r) / h, b = (r - q) / h;return clamp(formOne(a.x, a.y) + formOne(a.x, b.y) + formOne(b.x, a.y) + formOne(b.x, b.y), 0., 1.); }
float carHides(vec2 p) { vec2 q = p - vec2(1.55, -.13);float f = slab(q, vec2(2.22, .77), .2), w = 0.;
  for (int i = 0; i < 4; i++) { vec2 c = abs(p - vec2(i < 2 ? .125 : 2.845, i == 0 || i == 2 ? .608 : -.868));w = max(w, 1. - smoothstep(0., .13, length(max(c - vec2(.075, .09), 0.)))); }
  return 1. - (1. - f) * (1. - .82 * w); }
float boxed(vec2 q, vec2 r, float s) { q = abs(q) - r;return 1. - smoothstep(-s, s, max(q.x, q.y)); }
float carShades(vec2 p, vec3 sun) { vec2 k = sun.xz / max(sun.y, .08), c = vec2(1.55, -.13);return max(boxed(p + k * .5 - c, vec2(2.25, .8), .07), boxed(p + k * 1.3 - c - vec2(.45, 0.), vec2(.95, .52), .1)); }`;

const NOISE = `
float hash31(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973));p += dot(p, p.yxz + 33.33);return fract((p.x + p.y) * p.z); }
vec3 hash33(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973));p += dot(p, p.yxz + 33.33);return fract((p.xxy + p.yxx) * p.zyx); }
vec4 bumps(vec3 x) { vec3 i = floor(x), w = fract(x), u = w * w * (3. - 2. * w), du = 6. * w * (1. - w);
  float a = hash31(i), b = hash31(i + vec3(1, 0, 0)), c = hash31(i + vec3(0, 1, 0)), d = hash31(i + vec3(1, 1, 0)), e = hash31(i + vec3(0, 0, 1)), f = hash31(i + vec3(1, 0, 1)), g = hash31(i + vec3(0, 1, 1)), h = hash31(i + vec3(1));
  float k0 = a, k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + g, k6 = a - b - e + f, k7 = -a + b + c - d + e - f - g + h;
  return vec4(k0 + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z, du * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y)); }`;

const HEAD = `
varying vec3 vMade;varying vec3 vMadeN;uniform float uOn, uGround, uInside;uniform vec3 uSunAt;
${NOISE}
${UNDER}
/** pushes the normal by a slope given in the part's own directions */
vec3 tilt(vec3 n, vec3 slope, mat3 turn) { vec3 g = turn * slope;return normalize(n - (g - dot(g, n) * n)); }
/** share of daylight that reaches a point of the car: x for soft light, y for reflections in direction r */
vec2 reach(vec3 p, vec3 n, vec3 r) {
  float h = p.y + .33, z = abs(p.z + .13), s = p.x;vec2 k = vec2(1.);
  // the cabin: light comes in through the windows and falls away towards the floor
  float wide = h < .88 ? .74 : mix(.735, .50, clamp((h - .88) / .45, 0., 1.)), in1 = smoothstep(wide + .012, wide - .02, z) * smoothstep(.215, .24, h) * smoothstep(1.375, 1.35, h) * smoothstep(.50, .56, s) * smoothstep(3.32, 3.2, s) * uInside;
  float low = smoothstep(.18, 1.02, h), near = smoothstep(.45, .72, z) * smoothstep(.6, .95, h), front = smoothstep(1.35, .8, s) * smoothstep(.82, .95, h), v = mix(.42, .95, low * low * (3. - 2. * low)) + .16 * near + .34 * front;
  v *= mix(1., .55 + .45 * smoothstep(-.6, .5, n.y), .7);
  float out1 = smoothstep(-.12, .22, r.y) * mix(1., .25, smoothstep(.75, .95, r.y));
  k = mix(k, vec2(v, clamp(v * mix(.28, 1.25, out1), 0., 1.)), in1);
  // the wheel arches and everything under the sills
  float d = min(length(vec2(s - .125, h - .304)), length(vec2(s - 2.845, h - .304))), arch = smoothstep(.40, .37, d) * smoothstep(.835, .60, z) * (1. - in1), up = smoothstep(.15, .60, h);
  k *= 1. - arch * vec2(.45 + .5 * up, .35 + .6 * up);
  float below = smoothstep(.30, .16, h) * smoothstep(.80, .66, z) * smoothstep(-1.0, -.7, s) * smoothstep(3.95, 3.7, s);k *= 1. - .85 * below;
  return k;
}
/** what the car does to the bright ground its own paint would otherwise reflect */
float mirrored(vec3 p, vec3 r) {
  if (r.y > -.004) return 1.;float t = (uGround - p.y) / r.y;vec2 q = p.xz + r.xz * t;float far = smoothstep(9., 3., t);
  return mix(1., (1. - carHides(q)) * mix(.38, 1., 1. - carShades(q, uSunAt)), far * smoothstep(0., .06, -r.y)); }`;

// After three has worked out the normal: detail too fine to model, faded out before it could shimmer.
const DETAIL = `
{ vec3 q = vMade;float px = length(fwidth(q));mat3 turn = vTurn;
  #ifdef FLAKES
  { float far = smoothstep(2.2, .5, px);vec3 c = floor(q * 1.4), f = hash33(c) - .5;normal = tilt(normal, f * (.17 * far + .02), turn); }
  #endif
  #ifdef GRAIN
  { float a = smoothstep(1.1, .25, px / GRAIN);vec4 g = bumps(q / GRAIN), w = bumps(q / GRAIN * .47 + 9.);normal = tilt(normal, (g.yzw * smoothstep(.75, .35, g.x) + w.yzw * .8) * GRAIN_DEEP * a, turn);
    roughnessFactor = clamp(roughnessFactor + (g.x - .5) * .16 * a, .05, 1.); }
  #endif
  #ifdef WEAVE
  { vec3 b = abs(vMadeN);vec2 t = b.y > b.x && b.y > b.z ? q.xz : b.x > b.z ? q.zy : q.xy;t /= WEAVE;float row = floor(t.y);t.x += .5 * mod(row, 2.);vec2 c = floor(t), f = fract(t) - .5;
    float a = smoothstep(.9, .28, px / WEAVE), r = hash31(vec3(c, 3.)), slub = bumps(vec3(q * .06)).x, dot2 = smoothstep(.5, .12, length(f * vec2(1., 1.2)));
    diffuseColor.rgb *= mix(1., .62 + .62 * dot2 * (.72 + .56 * r), a) * (.9 + .2 * slub) * mix(1., .82 + .36 * step(.86, hash31(vec3(floor(t / vec2(1., 2.)), 7.))), a);
    vec3 d2 = b.y > b.x && b.y > b.z ? vec3(f.x, 0., f.y) : b.x > b.z ? vec3(0., f.y, f.x) : vec3(f.x, f.y, 0.);normal = tilt(normal, -d2 * 1.5 * a, turn); }
  #endif
  #ifdef PILE
  { float a = smoothstep(1.3, .3, px / 2.4);vec4 g = bumps(q / 2.4), w = bumps(q / 31.);diffuseColor.rgb *= mix(1., .55 + .9 * g.x, a) * (.8 + .4 * w.x);normal = tilt(normal, g.yzw * .9 * a, turn); }
  #endif
  #ifdef FLUTES
  { float w = q.z / FLUTES, a = smoothstep(.8, .3, px / FLUTES);normal = tilt(normal, vec3(0., 0., cos(w * 6.2831853) * .42) * a, turn); }
  #endif
  #ifdef PRISMS
  { vec2 w = vec2(q.z, q.y) / PRISMS;float a = smoothstep(.8, .3, px / PRISMS);normal = tilt(normal, vec3(0., cos(w.y * 6.2831853) * .5, cos(w.x * 6.2831853) * .5) * a, turn); }
  #endif
  #ifdef FACETS
  { vec2 w = q.zy / FACETS, f = fract(w) - .5;vec3 h = hash33(vec3(floor(w), 5.)) - .5;normal = tilt(normal, vec3(0., h.x * 1.1 + f.y * .9, h.y * 1.5 + f.x * 1.1), turn);diffuseColor.rgb *= .35 + .65 * hash31(vec3(floor(w), 9.)) ; }
  #endif
  #ifdef TREAD
  { float r = length(q.xy);float side = smoothstep(.55, .8, abs(vMadeN.z)), a = smoothstep(1.6, .4, px);normal = tilt(normal, vec3(normalize(q.xy + 1e-4) * cos(r * 1.9) * .10 * side * a, 0.), turn);diffuseColor.rgb *= 1. + .25 * side * smoothstep(290., 200., r); }
  #endif
}`;
const REACH = `
if (uOn > 0.) { vec3 wn = inverseTransformDirection(normal, viewMatrix), wr = reflect(-inverseTransformDirection(normalize(vViewPosition), viewMatrix), wn);
  #ifdef OUTSIDE
  vec2 k = vec2(1.);
  #else
  vec2 k = reach(vAt, wn, wr);
  #ifdef RECESS
  k *= vec2(.22, .02);reflectedLight.directDiffuse *= .35;reflectedLight.directSpecular *= .1; // the gauges sit deep under their hood
  #endif
  #endif
  #ifdef USE_CLEARCOAT
  vec3 cr = reflect(-inverseTransformDirection(normalize(vViewPosition), viewMatrix), inverseTransformDirection(clearcoatNormal, viewMatrix));clearcoatSpecularIndirect *= mix(1., k.y * mirrored(vAt, cr), uOn);
  #endif
  // Inside, light has bounced off so many surfaces that the blue of the sky and the brown of the ground have mixed.
  float mixed = uOn * smoothstep(.95, .4, k.x) * .85;vec3 grey = vec3(.2126, .7152, .0722);reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, diffuseColor.rgb * dot(reflectedLight.indirectDiffuse, grey) / max(1e-4, dot(diffuseColor.rgb, grey)), mixed);reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, vec3(dot(reflectedLight.indirectSpecular, grey)), mixed * .8);
  reflectedLight.indirectDiffuse *= mix(1., k.x * mix(1., mix(.42, 1., 1. - carHides(vAt.xz + wn.xz * .5)), smoothstep(.1, -.6, wn.y)), uOn);reflectedLight.indirectSpecular *= mix(1., k.y * mirrored(vAt, wr), uOn); }`;

/** adds the above to a material while three compiles it; the caller provides the varying vAt (metres) */
export function surface(s) {
  Object.assign(s.uniforms, {uOn: world.on, uSunAt: world.sun, uGround: world.ground, uInside: world.inside});
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMade, vMadeN;flat varying mat3 vTurn;').replace('#include <project_vertex>', '#include <project_vertex>\nvMade = position;vMadeN = normal;{ float l = length(normalMatrix[0]);vTurn = normalMatrix / l; }');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nflat varying mat3 vTurn;' + HEAD).replace('#include <clearcoat_normal_fragment_begin>', DETAIL + '\n#include <clearcoat_normal_fragment_begin>').replace('#include <aomap_fragment>', '#include <aomap_fragment>' + REACH);
  // Glass: the reflection is added on top of what is behind it, instead of fading away with it.
  // Without daylight the glass stays dark, because those scenes show the car before its cabin is loaded.
  s.fragmentShader = s.fragmentShader.replace('#include <premultiplied_alpha_fragment>', '#ifndef CLEAR\n#include <premultiplied_alpha_fragment>\n#elif !defined(FLUTES)\ngl_FragColor = mix(vec4(gl_FragColor.rgb * min(1., gl_FragColor.a / .24), min(1., gl_FragColor.a * 3.7)), gl_FragColor, uOn);\n#endif');
}
