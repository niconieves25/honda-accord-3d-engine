// The world outside: an endless straight road at the end of the day. The car stays put and the world goes by.
import * as THREE from 'three';

const NOISE = `float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21));p += dot(p, p + 45.32);return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p);f = f * f * (3. - 2. * f);return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`;
const SKY = `vec3 sky(vec3 d) { float h = max(d.y, 0.), a = max(dot(d, uSun), 0.);
  vec3 c = mix(vec3(.93, .53, .33), vec3(.50, .47, .56), smoothstep(0., .2, h));c = mix(c, vec3(.13, .20, .34), smoothstep(.12, .75, h));
  c += vec3(1., .5, .2) * (.5 * pow(a, 9.) + .9 * pow(a, 160.));return c + vec3(9., 6., 3.4) * smoothstep(.99935, .9997, a); }`;
export const SUN = new THREE.Vector3(-1, .085, -.34).normalize();

export function buildRoad(scene, roadY) {
  const u = {uAt: {value: new THREE.Vector2()}, uTurn: {value: 0}, uSun: {value: SUN.clone()}, uLamps: {value: 0}, uWorldSun: {value: SUN.clone()}, uNose: {value: new THREE.Vector2()}};
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 d;void main() { d = position;gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d;uniform vec3 uSun;uniform float uTurn;${NOISE}\n${SKY}
      void main() { vec3 v = normalize(d), c = sky(v);
        float co = cos(uTurn), si = sin(uTurn);vec2 around = vec2(co * v.x + si * v.z, -si * v.x + co * v.z), a1 = normalize(around), q = around / (v.y + .12);float w = noise(q * vec2(1.1, 3.4) + 7.) * .6 + noise(q * vec2(3., 8.)) * .4;
        c = mix(c, vec3(1., .58, .42) * (.62 + .5 * max(dot(v, uSun), 0.)), smoothstep(.55, .85, w) * smoothstep(.03, .2, v.y) * .5);
        float ridge = .028 + .03 * noise(a1 * 4. + 23.) + .016 * noise(a1 * 13. + 41.), low = .014 + .017 * noise(a1 * 9. + 67.);
        c = mix(c, vec3(.40, .27, .31) + .22 * vec3(1., .5, .25) * pow(max(dot(v, uSun), 0.), 5.), smoothstep(.0016, -.0016, v.y - ridge));c = mix(c, vec3(.22, .165, .19), smoothstep(.0014, -.0014, v.y - low));
        gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}));
  dome.renderOrder = -5;scene.add(dome);
  // Ground: drawn from the place in the world under each pixel, so it never ends and never repeats in view.
  const ground = new THREE.Mesh(new THREE.CircleGeometry(880, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({uniforms: u,
    vertexShader: 'varying vec3 l;varying vec3 e;void main() { l = position;vec4 p = modelMatrix * vec4(position, 1.);e = p.xyz - cameraPosition;gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 l;varying vec3 e;uniform vec2 uAt, uNose;uniform float uTurn, uLamps;uniform vec3 uSun;${NOISE}\n${SKY}
      float line(float x, float w, float s) { return smoothstep(w + s, w - s, abs(x)); }
      void main() { float c = cos(uTurn), s = sin(uTurn);vec2 q = vec2(c * l.x + s * l.z, -s * l.x + c * l.z), w = q + uAt;w.y = -w.y; // from here on, right of the car is positive
        float far = length(l.xz), soft = clamp(far * .0016, .012, 1.4), z = w.y;
        float grain = noise(w * 34.) * .5 + noise(w * 9.) * .3 + noise(w * 1.3) * .5;grain = mix(grain, .62, smoothstep(8., 90., far));
        vec3 tar = vec3(.105, .102, .108) * (.7 + .52 * grain);tar *= 1. - .16 * (line(z - .95, .34, .3) + line(z + .72, .34, .3) + line(z + 2.6, .34, .3) + line(z + 4.4, .34, .3)) * noise(vec2(w.x * .05, 2.));
        float patchy = noise(w * .13) * .6 + noise(w * .7) * .4, tuft = noise(w * 5.) * noise(w * 1.9);
        vec3 land = mix(vec3(.32, .225, .125), vec3(.22, .195, .10), patchy) * (.62 + .8 * mix(tuft, .3, smoothstep(12., 120., far)));
        land = mix(vec3(.30, .245, .19) * (.6 + .6 * grain), land, smoothstep(.0, 1.6, abs(z + 1.8) - 5.2 + patchy));
        vec3 col = mix(tar, land, smoothstep(-soft, soft + .12, abs(z + 1.8) - 4.9));
        float wear = .72 + .28 * noise(w * vec2(3., 22.)), dash = smoothstep(-soft, soft, 1.5 - abs(mod(w.x, 12.) - 6.));
        col = mix(col, vec3(.86, .60, .16), .9 * wear * line(z + 1.8, .06, soft) * dash);col = mix(col, vec3(.82, .80, .76), .88 * wear * (line(z - 1.8, .06, soft) + line(z + 5.4, .06, soft)));
        col *= vec3(1.12, .88, .78);
        vec2 n = l.xz - uNose;float ahead = -n.x, beam = smoothstep(.2, 5., ahead) * exp(-ahead * .034) * (exp(-pow((n.y - .5) / (.7 + ahead * .13), 2.)) + exp(-pow((n.y + .5) / (.7 + ahead * .13), 2.)));
        col += col * vec3(1., .9, .7) * beam * 7. * uLamps + vec3(1., .9, .72) * .02 * beam * uLamps;
        float under = smoothstep(1.35, .55, length(max(abs(l.xz - vec2(1.42, -.13)) - vec2(1.75, .35), 0.)) + .55);col *= 1. - .82 * under;
        vec3 d = normalize(e);float shine = pow(1. - abs(d.y), 14.) * smoothstep(5.2, 4.6, abs(z + 1.8));col = mix(col, sky(normalize(vec3(d.x, .05, d.z))), .22 * shine);
        vec3 air = sky(normalize(vec3(d.x, .012, d.z)));col = mix(col, mix(air, vec3(.30, .21, .22), .35), 1. - exp(-far * .0032));
        gl_FragColor = vec4(col, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}));
  const world = new THREE.Group();world.position.y = roadY;scene.add(world);world.add(ground);
  // Roadside: reflector posts, power poles with their wires, and low brush. Each repeats along the road and is placed around the car.
  const mat = (color, more) => new THREE.MeshStandardMaterial({color, roughness: .9, ...more}), kinds = [], AHEAD = 420;
  const put = (geo, m, every, z, {jitter = 0, both = false, size = () => 1} = {}) => {
    const n = Math.ceil(AHEAD * 1.5 / every) * (both ? 2 : 1), mesh = new THREE.InstancedMesh(geo, m, n);mesh.frustumCulled = false;world.add(mesh);kinds.push({mesh, every, z, jitter, both, n, size}); };
  put(new THREE.BoxGeometry(.1, 1.05, .1).translate(0, .52, 0), mat('#d8d2c6'), 40, 3.75, {both: true});
  put(new THREE.BoxGeometry(.13, .12, .115).translate(.0, .88, 0), mat('#ff9a3c', {emissive: '#ff7a1c', emissiveIntensity: .9}), 40, 3.75, {both: true});
  put(new THREE.CylinderGeometry(.11, .16, 9.4, 10).translate(0, 4.7, 0), mat('#33241d'), 50, 10.5);put(new THREE.BoxGeometry(.13, .13, 2.5).translate(0, 8.7, 0), mat('#33241d'), 50, 10.5);
  { const pts = [];for (const dz of [-1.1, 0, 1.1]) for (let i = 0; i < 12; i++) for (const k of [i, i + 1]) { const t = k / 12;pts.push(t * 50, 8.8 - 4.4 * t * (1 - t) * 1.1, dz); }
    const wire = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), new THREE.LineBasicMaterial({color: '#2a1f22', transparent: true, opacity: .7}));wire.frustumCulled = false;
    for (let i = 0; i < 13; i++) { const w = wire.clone();world.add(w);kinds.push({one: w, i, every: 50, z: 10.5}); } }
  const tuft = new THREE.BufferGeometry(), blades = [];for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .05 + .34 * ((i * 7) % 11) / 11, h = .35 + .4 * ((i * 5) % 7) / 7, x = r * Math.cos(a), z = r * Math.sin(a), l = 1.6;blades.push(x - .02, 0, z, x + .02, 0, z + .01, x * l + .03, h, z * l); }
  tuft.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3));tuft.computeVertexNormals();
  const grass = mat('#a98a4c', {side: THREE.DoubleSide});
  put(tuft, grass, 1.7, 5.2, {both: true, jitter: 2.2, size: k => .6 + k});put(tuft, mat('#7c7440', {side: THREE.DoubleSide}), 3.1, 9.5, {both: true, jitter: 7, size: k => .9 + 1.6 * k});
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), z1 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), rnd = n => { const v = Math.sin(n * 127.1) * 43758.5453;return v - Math.floor(v); };
  let base = null;
  const place = X => {
    for (const k of kinds) {
      if (k.one) { k.one.position.set((Math.floor((X - AHEAD) / 50) + k.i) * 50, 0, 1.8 + k.z);continue; }
      const first = Math.floor((X - AHEAD) / k.every), rows = k.n / (k.both ? 2 : 1);
      for (let i = 0; i < k.n; i++) { const row = first + i % rows, s = k.both && i >= rows ? 1 : -1, r = row * 2 + s, big = k.size(rnd(r));p.set(row * k.every + k.jitter * (rnd(r + .3) - .5), 0, 1.8 + s * (k.z + k.jitter * rnd(r + .7)));q.setFromAxisAngle(up, k.jitter ? rnd(r + .9) * 6.3 : 0);m4.compose(p, q, z1.setScalar(big));k.mesh.setMatrixAt(i, m4); }
      k.mesh.instanceMatrix.needsUpdate = true;
    }
  };
  const things = new THREE.Group();things.matrixAutoUpdate = false;world.add(things);for (const k of kinds) things.add(k.mesh ?? k.one);
  const inv = new THREE.Matrix4();
  /** pivot: where the rear axle stands in the scene [x, z]; the car's place in the world is that of its rear axle */
  function update(s, pivot, tilt, lamps) {
    const cell = Math.round(s.x / 25);if (cell !== base) { base = cell;place(cell * 25); }
    // scene = pivot + R(-heading) (world - car)
    const c = Math.cos(s.heading), n = Math.sin(s.heading);
    inv.makeRotationY(-s.heading);const ox = -(c * s.x - n * s.z), oz = -(n * s.x + c * s.z);inv.setPosition(pivot[0] + ox, 0, pivot[1] + oz);things.matrix.copy(inv);things.matrixWorldNeedsUpdate = true;
    // the ground asks the reverse: which world point is under this scene point
    u.uTurn.value = s.heading;u.uAt.value.set(s.x - (c * pivot[0] + n * pivot[1]), s.z - (-n * pivot[0] + c * pivot[1]));u.uNose.value.set(-.75, -.13);u.uLamps.value = lamps;
    u.uSun.value.copy(SUN).applyAxisAngle(up, -s.heading);world.rotation.set(tilt.roll, 0, tilt.pitch);
    return u.uSun.value;
  }
  return {update, dome, world};
}
