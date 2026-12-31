// The car outdoors: a clear day on pale concrete, the light and surroundings of a real photograph of a car.
// Shared by any page that wants it. Given a photographed place (a 360-degree picture made by studio/place.py), the car
// stands on that road and reflects it; without one, the sky, trees and ground are worked out in shaders.
import * as THREE from 'three';
import {UNDER, world} from './surface.js';

const NOISE = `float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21));p += dot(p, p + 45.32);return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p);f = f * f * (3. - 2. * f);return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float many(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 3.) * .27 + noise(p * 4.3 + 7.) * .15 + noise(p * 8.7) * .08; }`;
const SKY = `uniform vec3 uSun;uniform float uSoft, uDisc;
vec3 sky(vec3 d) { float h = max(d.y, 0.), a = max(dot(d, uSun), 0.);
  vec3 c = mix(vec3(1.0, .97, .92), vec3(.66, .78, .92), smoothstep(-.02, .32, h));c = mix(c, vec3(.24, .40, .68), smoothstep(.2, .95, h));
  float w = many(d.xz / (h + .16) * vec2(.55, 1.3) + 4.);c = mix(c, vec3(1.12, 1.1, 1.07), smoothstep(.5, .82, w) * smoothstep(.02, .3, h) * .55);
  return c + vec3(1., .86, .66) * (.35 * pow(a, 6.) + 1.1 * pow(a, 60.)) + vec3(90., 82., 66.) * smoothstep(.9988, .9994, a) * uDisc; }
vec3 around(vec3 d) { vec3 c = sky(d);vec2 r = normalize(d.xz + 1e-5) * 9.;float lit = .5 + .5 * dot(normalize(d.xz), normalize(uSun.xz));
  float far = .020 + .016 * noise(r * .9 + 1.) + .005 * noise(r * 5. + 20.);c = mix(c, vec3(.62, .68, .72), .75 * smoothstep(uSoft, -uSoft, d.y - far));
  for (int i = 0; i < 2; i++) { float n = float(i), stand = smoothstep(.40, .72, noise(r * (.42 + .25 * n) + 30. + 9. * n)), crown = noise(r * 3.4 + 40. + n * 5.) * .42 + noise(r * 9. + 6. + n) * .34 + noise(r * 23. + 3.) * .24;
    float high = (.034 + (.026 - .008 * n) * crown) * stand + .010, leaf = many(vec2((r.x - r.y) * 13., d.y * 120.) + n * 9.);
    vec3 green = mix(vec3(.075, .095, .055), vec3(.23, .26, .15), leaf * (1.25 - .75 * lit));c = mix(c, mix(green, vec3(.55, .60, .60), .34 - .20 * n), smoothstep(uSoft * 1.2, -uSoft * 1.2, d.y - high)); }
  float wall = .024;c = mix(c, vec3(.60, .57, .52) * mix(1.12, .50, lit) * (.92 + .16 * noise(r * 3. + 1.)), smoothstep(uSoft * .5, -uSoft * .5, d.y - wall));
  return c; }`;
const GROUND = `vec3 floorColour(vec2 p) { vec2 q = mat2(.94, .34, -.34, .94) * p;float px = length(fwidth(q));
  float big = many(q * .22), mid = many(q * 1.7 + 5.), fine = mix(noise(q * 120.) * .6 + noise(q * 47.) * .4, .5, smoothstep(.004, .03, px));
  vec3 c = vec3(.50, .47, .425) * (.80 + .22 * big + .16 * mid + .16 * (fine - .5));
  float brush = mix(noise(vec2(q.x * 3., q.y * 160.)), .5, smoothstep(.002, .012, px));c *= .97 + .06 * brush;
  vec2 j = abs(mod(q + vec2(2.1, 1.3), vec2(6.2, 5.4)) - vec2(3.1, 2.7));float joint = min(3.1 - max(j.x, 0.), 2.7 - max(j.y, 0.));c *= mix(.55, 1., smoothstep(.004, .012 + px, joint));
  c *= 1. - .16 * smoothstep(.45, .85, many(q * .9 + 31.)) - .07 * smoothstep(.35, .9, noise(q * 5.) * .6 + .4 * noise(q * 19.));
  float crack = abs(noise(q * .8 + 3. * noise(q * 3.)) - .5);c *= mix(.80, 1., smoothstep(.0, .006 + px * .5, crack + .02 * step(.42, noise(q * .3 + 8.))));
  float stripe = smoothstep(.055 + px, .05, abs(mod(q.x + 4.7, 5.6) - 2.8)) * smoothstep(3.5, 3.45, abs(q.y - 6.6));c = mix(c, vec3(.74, .72, .67), stripe * (.45 + .4 * mid));
  return c; }`;

// The photograph: which way each part of it lies, and its light, stored as sqrt(L / (1 + L)).
const PHOTO = `uniform sampler2D uPhoto;uniform float uTurn;
vec3 photo(vec3 d, float soft) { float a = atan(d.z, d.x) / 6.2831853 + .5 + uTurn;vec2 t = vec2(a, asin(clamp(d.y, -1., 1.)) / 3.14159265 + .5), s = vec2(4096., 2048.), p = t * s - .5, i = floor(p), f = p - i;
  vec2 w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w12 = w1 + w2, o = w2 / w12;
  vec2 a0 = (i - .5) / s, a1 = (i + .5 + o) / s, a2 = (i + 2.5) / s;
  vec3 c = soft > 0. ? textureLod(uPhoto, t, soft).rgb : (textureLod(uPhoto, vec2(a1.x, a0.y), 0.).rgb * w12.x * w0.y + textureLod(uPhoto, vec2(a0.x, a1.y), 0.).rgb * w0.x * w12.y + textureLod(uPhoto, a1, 0.).rgb * w12.x * w12.y + textureLod(uPhoto, vec2(a2.x, a1.y), 0.).rgb * w3.x * w12.y + textureLod(uPhoto, vec2(a1.x, a2.y), 0.).rgb * w12.x * w3.y) / (w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y);
  c = clamp(c, 0., .966);c *= c;return c / (1. - c); }`;
/** what studio/place.py measured in the photograph: the sun's light and where it stands (turns, radians) */
const CROSSWALK = {lamp: [3.64, 3.23, 2.49], at: .6004, high: .6697, eye: 1.7, shade: [.227, .303, .409]};

/** options: `place` {picture: texture, turn}, the photograph to stand in; `sun` [toward x, up, toward z]; `shadow` pixels of the shadow map; `ground: false` for the light alone */
export function daylight(renderer, scene, {sun = [-.42, .74, .62], shadow = 2048, ground = true, strength = 1, y = -.33, place = null} = {}) {
  if (place) return photographed(renderer, scene, place, {shadow, y});
  world.on.value = 1;world.sun.value.set(...sun).normalize();world.ground.value = y;const group = new THREE.Group();group.name = 'daylight';scene.add(group);
  const dome = (disc, soft) => new THREE.Mesh(new THREE.SphereGeometry(400, 64, 40), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, toneMapped: true, uniforms: {uSun: world.sun, uSoft: {value: soft}, uDisc: {value: disc}},
    vertexShader: 'varying vec3 d;void main() { d = position;gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d;${NOISE}${SKY}void main() { gl_FragColor = vec4(around(normalize(d)), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}));
  // What the paint reflects: the same place, seen once from the middle of the car. The sun itself is the lamp below.
  const room = new THREE.Scene(), inner = dome(0, .006), plane = new THREE.Mesh(new THREE.CircleGeometry(300, 48).rotateX(-Math.PI / 2).translate(0, -1.1, 0), new THREE.MeshBasicMaterial({color: new THREE.Color(.60, .565, .51)}));room.add(inner, plane);
  const pm = new THREE.PMREMGenerator(renderer), target = pm.fromScene(room, 0, .1, 1000, {size: 512});pm.dispose();scene.environment = target.texture;scene.environmentIntensity = .92 * strength;
  const lamp = new THREE.DirectionalLight('#fff0d8', 3.6 * strength);lamp.castShadow = true;lamp.target.position.set(1.55, .1, -.13);lamp.position.copy(lamp.target.position).addScaledVector(world.sun.value, 7);
  Object.assign(lamp.shadow.camera, {left: -2.9, right: 2.9, top: 2.3, bottom: -2.3, near: 1, far: 13});lamp.shadow.mapSize.set(shadow, shadow);lamp.shadow.bias = -.0003;lamp.shadow.normalBias = .014;lamp.shadow.radius = 2.2;group.add(lamp, lamp.target);
  const back = dome(0, .0035);back.renderOrder = -5;group.add(back);
  if (ground) {
    const m = new THREE.MeshStandardMaterial({roughness: .93, metalness: 0});
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, {uSunAt: world.sun});
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt;uniform vec3 uSunAt;${NOISE}${GROUND}${UNDER}`).replace('#include <map_fragment>', 'diffuseColor.rgb = floorColour(vAt.xz);')
        .replace('#include <aomap_fragment>', 'float open = 1. - carHides(vAt.xz);reflectedLight.indirectDiffuse *= open * open * .96 + .04;reflectedLight.indirectSpecular *= open;')
        .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, vec3(.66, .63, .57), smoothstep(14., 120., length(vAt.xz)) * .8);\n#include <opaque_fragment>');
    };
    const floor = new THREE.Mesh(new THREE.CircleGeometry(390, 72).rotateX(-Math.PI / 2), m);floor.position.y = y;floor.receiveShadow = true;group.add(floor);
  }
  return {group, lamp, back, dispose() { world.on.value = 0;target.dispose();lamp.shadow.map?.dispose();scene.remove(group);scene.environment = null;group.traverse(o => { o.geometry?.dispose();o.material?.dispose(); }); }};
}

function photographed(renderer, scene, {picture, turn = 0}, {shadow, y}) {
  const P = CROSSWALK, group = new THREE.Group(), photo = {value: picture}, turned = {value: turn};group.name = 'daylight';scene.add(group);world.on.value = 1;world.ground.value = y;
  Object.assign(picture, {colorSpace: THREE.NoColorSpace, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true});picture.needsUpdate = true;
  const dome = soft => new THREE.Mesh(new THREE.SphereGeometry(400, 64, 40), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, uniforms: {uPhoto: photo, uTurn: turned, uSoft: {value: soft}},
    vertexShader: 'varying vec3 d;void main() { d = position;gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d;uniform float uSoft;${PHOTO}void main() { gl_FragColor = vec4(photo(normalize(d), uSoft), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}));
  const back = dome(0), room = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);back.renderOrder = -5;group.add(back);room.add(dome(.5));let target = null;
  const lamp = new THREE.DirectionalLight(new THREE.Color(...P.lamp).multiplyScalar(1 / P.lamp[0]), P.lamp[0]);lamp.castShadow = true;lamp.target.position.set(1.55, .1, -.13);
  Object.assign(lamp.shadow.camera, {left: -3.1, right: 3.1, top: 2.5, bottom: -2.5, near: 1, far: 13});lamp.shadow.mapSize.set(shadow, shadow);lamp.shadow.bias = -.0003;lamp.shadow.normalBias = .012;lamp.shadow.radius = 2.6;group.add(lamp, lamp.target);
  // The photographed road, laid flat: it already holds its own light, so the car only takes light away from it.
  const m = new THREE.ShadowMaterial(), from = new THREE.Vector3(1.55, y + P.eye, -.13), eye = {value: from.clone()};
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, {uPhoto: photo, uTurn: turned, uEye: eye, uShade: {value: new THREE.Vector3(...P.shade)}});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt;uniform vec3 uEye, uShade;${NOISE}${UNDER}${PHOTO}`).replace(/gl_FragColor = vec4\( color[^;]*;/, `
      vec3 way = normalize(vAt - uEye);vec2 q = vAt.xz;float px = length(fwidth(q)), near = smoothstep(16., 5., length(q - uEye.xz));
      vec3 c = photo(way, 0.);float grit = mix(noise(q * 210.), .5, smoothstep(.002, .010, px)) * .55 + mix(noise(q * 83. + 7.), .5, smoothstep(.005, .025, px)) * .45;c *= 1. + near * (grit - .5) * 1.1;
      float hid = 1. - carHides(q), lit = getShadowMask() * smoothstep(.0, .35, hid);gl_FragColor = vec4(c * (uShade * (.05 + .95 * hid * sqrt(hid)) + (1. - uShade) * lit), 1.);`);
  };
  const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 72).rotateX(-Math.PI / 2).translate(1.55, 0, -.13), m);floor.position.y = y;floor.receiveShadow = true;floor.renderOrder = -4;group.add(floor);
  const day = {group, lamp, back, photographed: true,
    /** the point the road is seen from: from inside the car it is the driver's own eye, so that posts and kerbs run straight into the ground */
    seenFrom(p) { eye.value.copy(p || from); },
    /** turns the whole place around the car, sun and reflections included */
    turn(v) {
      turned.value = v;const a = (P.at - .5 - v) * 2 * Math.PI, c = Math.cos(P.high);world.sun.value.set(c * Math.cos(a), Math.sin(P.high), c * Math.sin(a));lamp.position.copy(lamp.target.position).addScaledVector(world.sun.value, 7);
      const next = pm.fromScene(room, 0, .1, 1000, {size: 512});scene.environment = next.texture;scene.environmentIntensity = 1;target?.dispose();target = next;lamp.shadow.needsUpdate = true;
    },
    dispose() { world.on.value = 0;target.dispose();pm.dispose();picture.dispose();lamp.shadow.map?.dispose();scene.remove(group);scene.environment = null;group.traverse(o => { o.geometry?.dispose();o.material?.dispose(); }); }};
  day.turn(turn);return day;
}
