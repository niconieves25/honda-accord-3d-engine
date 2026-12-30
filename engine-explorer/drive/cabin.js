// One scene: the finished Accord, seen from the driver's seat or from outside, posed by the machine on every frame.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {buildEngine} from '../src/engine.js';
import {configureStudioRenderer} from '../src/studio.js';
import {VIEWS} from '../src/views.js';
import {CRANK_H, CRANK_S, ROAD_Y, SIDE} from '../landing/car-lines.js';
import {lighten} from '../landing/lighten.js';
import {dialAngle} from '../landing/dials.js';
import {finishes, rising} from '../landing/solid.js';
import {buildSolids} from '../landing/solids.js';
import {GATE} from './gate.js';
import {bootFrom, brakeFrom, buildKey, leverFrom, pedalsFrom, take} from './handles.js';
import {mph, RPM} from './machine.js';
import {buildRoad} from './road.js';
import {STEER} from './ratios.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
const at = (s, h, z) => V((s - CRANK_S) / 1000, (h - CRANK_H) / 1000, (z - SIDE) / 1000), EYE = at(2470, 1168, 370), AXLE = [(3645 - CRANK_S) / 1000, -SIDE / 1000], D = Math.PI / 180;
// Turned to glass: these keep their finish, because they are what the driver holds and reads.
const HELD = new Set(['gauges', 'handbrake']), SHELL = ['body', 'lining', 'cabin'], CLUTCH = ['flywheel', 'clutchPressurePlate'];
export const FIRST = ['body', 'dash', 'steering', 'lines', 'hydraulics', 'lining', 'seats', 'lamps', 'wheel'], REST = ['gears', 'bell', 'case', 'release', 'drive', 'front', 'rear', 'exhaust', 'fuel', 'cooling', 'climate', 'electric'];

export function createCabin(canvas, {still, onReady, onTouch, onFail}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, stencil: false, powerPreference: 'high-performance'});configureStudioRenderer(renderer);renderer.toneMapping = THREE.ACESFilmicToneMapping;renderer.toneMappingExposure = 1.02;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(66, 1, .03, 1500), road = buildRoad(scene, ROAD_Y / 1000);
  // Light: the sky itself, painted once into the reflections, and the low sun.
  { const pm = new THREE.PMREMGenerator(renderer), sky = new THREE.Scene(), dome = road.dome.clone(), floor = new THREE.Mesh(new THREE.CircleGeometry(400, 32).rotateX(-Math.PI / 2).translate(0, -4, 0), new THREE.MeshBasicMaterial({color: '#4a3a34'}));sky.add(dome, floor);scene.environment = pm.fromScene(sky, .02, .1, 1000).texture;pm.dispose(); }
  const sun = new THREE.DirectionalLight('#ffb27a', 2.6);sun.castShadow = true;Object.assign(sun.shadow.camera, {left: -2.6, right: 2.6, top: 2.2, bottom: -2.2, near: .5, far: 12});sun.shadow.mapSize.set(2048, 2048);sun.shadow.bias = -.0004;sun.shadow.normalBias = .004;scene.add(sun, sun.target);sun.target.position.set(1.4, 0, -.13);
  const fill = new THREE.HemisphereLight('#c9cfe4', '#5a4438', .55);scene.add(fill);
  const inside = new THREE.PointLight('#ffe2c4', .55, 2.4, 1.4);inside.position.copy(at(2180, 1010, 190));scene.add(inside); // daylight finding its way into the footwells

  // ---- parts
  const solids = buildSolids(arrived, null, {split: true});scene.add(solids.root);
  const ownRise = {value: 9}, keep = finishes(ownRise, {value: 0}), kept = new Map(), mine = name => { if (!kept.has(name)) kept.set(name, keep[name]);return keep[name]; };
  const ghosts = [], grab = [], handles = {};let boot = null, engine = null, pending = null, glassy = 0, failed = false;
  const xrays = new Map(), ink = {value: new THREE.Color('#ffe9d2')};
  /** the body as glass: only edges catch light. It shows above the height the solid body has sunk to */
  function xray(rise, faint) {
    const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: {ink, uRise: rise, uFaint: {value: faint}},
      vertexShader: 'varying vec3 n, e;varying float h;void main() { vec4 w = modelMatrix * vec4(position, 1.);h = w.y;vec4 p = viewMatrix * w;e = -p.xyz;n = normalMatrix * normal;gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform vec3 ink;uniform float uRise, uFaint;varying vec3 n, e;varying float h;void main() { if (h < uRise) discard;float a = 1. - abs(dot(normalize(n), normalize(e)));gl_FragColor = vec4(ink, (.018 + .34 * a * a * a) * uFaint);\n#include <colorspace_fragment>\n}'});
    return m;
  }
  const FAINT = {body: .75, lining: .5, cabin: .55, box: .8};
  function ghost(group, id, rise) {
    const list = [];group.traverse(m => { if (m.isMesh && !m.userData.ghost && !m.userData.held && m.name !== 'dark') list.push(m); });if (!xrays.has(id)) xrays.set(id, xray(rise, FAINT[id]));
    for (const m of list) { if (id === 'body' && m.parent.name === 'core') continue;const g = new THREE.Mesh(m.geometry, xrays.get(id));g.userData.ghost = true;g.renderOrder = 6;g.castShadow = false;g.visible = false;g.position.copy(m.position);g.quaternion.copy(m.quaternion);m.parent.add(g);ghosts.push(g); }
  }
  // Mirrors: the road behind is drawn small, and each glass, angled at the driver, looks up its own reflection in it.
  const rear = {target: new THREE.WebGLRenderTarget(960, 320, {type: THREE.HalfFloatType}), camera: new THREE.PerspectiveCamera(24, 3, .1, 1500), every: 0};rear.camera.position.copy(at(3000, 1150, 0));rear.camera.rotation.y = -Math.PI / 2;rear.camera.updateMatrixWorld();
  const aim = (s, h, z) => { const p = at(s, h, z);return EYE.clone().sub(p).normalize().add(V(1, -.035, 0).normalize()).normalize(); };
  const mirrorOf = rise => new THREE.ShaderMaterial({uniforms: {uRear: {value: rear.target.texture}, uView: {value: new THREE.Matrix4().multiplyMatrices(rear.camera.projectionMatrix, rear.camera.matrixWorldInverse)}, uRise: rise, uAim: {value: [aim(1998, 1226, 0), aim(1757, 938, 870), aim(1757, 938, -870)]}},
    vertexShader: 'varying vec3 w;void main() { vec4 p = modelMatrix * vec4(position, 1.);w = p.xyz;gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 w;uniform sampler2D uRear;uniform mat4 uView;uniform float uRise;uniform vec3 uAim[3];void main() { if (w.y > uRise) discard;float z = w.z + ${(SIDE / 1000).toFixed(3)};vec3 n = abs(z) < .4 ? uAim[0] : z > 0. ? uAim[1] : uAim[2], r = reflect(normalize(w - cameraPosition), n);
      vec4 q = uView * vec4(r, 0.);vec2 uv = clamp(q.xy / max(q.w, .05) * .5 + .5, .003, .997);gl_FragColor = vec4(texture2D(uRear, uv).rgb * vec3(.80, .84, .86), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
  function reflect() { if (outside || rear.every++ % 2) return;const hide = [solids.root, engine?.root].filter(Boolean), was = hide.map(o => o.visible);for (const o of hide) o.visible = false;renderer.setRenderTarget(rear.target);renderer.render(scene, rear.camera);renderer.setRenderTarget(null);hide.forEach((o, i) => { o.visible = was[i]; }); }
  const touchable = (mesh, id) => { mesh?.traverse?.(m => { if (m.isMesh) { m.userData.handle = id;m.userData.held = true;grab.push(m); } }); };
  function arrived(root, id) {
    if (!id) { failed = true;return onFail(); }
    if (id === 'dash') {
      const g = solids.plain.cabin.groups.at(-1);handles.pedals = pedalsFrom(g, mine);boot = bootFrom(g, mine);
      const hold = [];g.traverse(m => { if (m.isMesh && m.geometry.userData.pieces?.some(p => HELD.has(p[0]))) hold.push(m); });for (const m of hold) take(m, (c, n) => HELD.has(n), mine(m.name)).userData.held = true;
      for (const n of ['rpm', 'mph', 'fuel', 'temp']) solids.plain.cabin.named[n].traverse(m => { if (m.isMesh) { m.material = mine(m.name);m.userData.held = true; } });
      const dials = g.children.find(m => m.isMesh && m.material.map);dials.userData.held = true;handles.dials = dials.material = rising(dials.material.clone(), ownRise);
      touchable(handles.pedals.clutch, 'clutch');touchable(handles.pedals.gas, 'gas');
    }
    if (id === 'hydraulics') { handles.brake = brakeFrom(solids.hydraulics, mine);touchable(handles.brake, 'brake'); }
    if (id === 'lines') { handles.lever = leverFrom(solids.box.lines.named, mine);touchable(handles.lever, 'lever'); }
    if (id === 'steering') { const n = solids.steering.named, reach = at(1945, 905, 0).distanceTo(at(1300, 520, -25)) * 1000;Object.assign(handles, buildKey(n.column, reach, mine));touchable(handles.root, 'key');touchable(n.wheel, 'wheel'); }
    if (id === 'body') solids.sets.body.glass = Object.assign(solids.sets.body.glass, {opacity: .1, roughness: .02});
    for (const s of SHELL) if (solids.plain[s].parts.includes(id)) ghost(solids.plain[s].groups.at(-1), s, solids.rises[s]);
    if (id === 'body' || id === 'lining') solids.plain[id].groups.at(-1).traverse(m => { if (m.isMesh && m.name === 'mirror' && !m.userData.ghost) m.material = mirrorOf(solids.rises[id]); });
    if (id === 'bell' || id === 'case') ghost(solids.box[id].group, 'box', boxCut);
    solids.root.traverse(m => { if (m.isMesh && !m.userData.seen) { m.userData.seen = true;m.frustumCulled = true; } });
    const have = list => list.every(x => solids.ready[x]);
    if (have(FIRST) && !engine) setTimeout(() => { engine ??= makeEngine();solids.ask(REST);onReady('seat'); }, 30);
    if (have([...FIRST, ...REST])) onReady('all');
  }
  const boxCut = {value: -9}, bare = new Set([...VIEWS.cutaway.hidden]);
  function makeEngine() { const e = buildEngine({consolidate: true});lighten(e);scene.add(e.root);return e; }
  const releaseHome = {};

  // ---- looking
  const orbit = new OrbitControls(camera, canvas);Object.assign(orbit, {enabled: false, enablePan: false, enableDamping: true, minDistance: 2.2, maxDistance: 9, maxPolarAngle: 1.62, rotateSpeed: .6});orbit.target.set(1.35, .12, -.13);
  const look = {yaw: 0, pitch: -.2, goYaw: 0, goPitch: -.2, fov: 66, goFov: 66}, seat = V(0, 0, 0), swing = V(0, 0, 0), eye = V(0, 0, 0), dir = V(0, 0, 0);let outside = false, w = 1, h = 1, ratio = 2, blend = null;
  function resize() { w = canvas.clientWidth;h = canvas.clientHeight;renderer.setPixelRatio(Math.min(devicePixelRatio || 1, ratio));renderer.setSize(w, h, false);camera.aspect = w / h;camera.updateProjectionMatrix(); }
  addEventListener('resize', resize);resize();
  const FROM = V(-2.75, .95, 3.3);
  function view(out) {
    if (out === outside) return;blend = still ? null : {t: 0, p: camera.position.clone(), q: camera.quaternion.clone(), f: camera.fov};outside = out;orbit.enabled = out;if (out) { camera.position.copy(FROM);orbit.update(); }
  }

  // ---- touching: finds the control under the pointer
  const ray = new THREE.Raycaster(), spot = new THREE.Vector2(), tmp = V(0, 0, 0);
  const onScreen = p => { p.applyMatrix4(handles.lever.matrixWorld).project(camera);return p.z > 1 ? null : [(p.x * .5 + .5) * w, (.5 - p.y * .5) * h]; };
  /** the gear knob on screen, and the lever below it */
  function where() { if (!handles.lever) return null;if (!handles.knob) { const box = new THREE.Box3();for (const m of handles.lever.children) { m.geometry.computeBoundingBox();box.union(m.geometry.boundingBox); }handles.knob = box.getCenter(V(0, 0, 0)).setY(box.max.y - 28);const top = [];for (const m of handles.lever.children) { const q = m.geometry.attributes.position;for (let i = 0; i < q.count; i++) if (q.getY(i) > box.max.y - 50) top.push([q.getX(i), q.getZ(i)]); }handles.knob.x = top.reduce((n, q) => n + q[0], 0) / top.length;handles.knob.z = top.reduce((n, q) => n + q[1], 0) / top.length; }return onScreen(tmp.copy(handles.knob)); }
  function under(x, y) {
    ray.setFromCamera(spot.set(x / w * 2 - 1, 1 - y / h * 2), camera);const hit = ray.intersectObjects(grab, false)[0], on = hit ? hit.object.userData.handle : null;if (on === 'lever') return on;
    const k = where(), f = k && onScreen(tmp.copy(handles.knob).multiplyScalar(.45));if (f) { const dx = f[0] - k[0], dy = f[1] - k[1], u = clamp(((x - k[0]) * dx + (y - k[1]) * dy) / (dx * dx + dy * dy));if (Math.hypot(x - k[0] - dx * u, y - k[1] - dy * u) < h * .04 && on !== 'wheel') return 'lever'; }
    return on;
  }

  // ---- one frame
  const lever = [0, 0], tilt = {pitch: 0, roll: 0, up: 0, vp: 0, vr: 0}, lift = [0, 0, 0, 0], fans = {a: 0};let keyAt = 0, idler = 0, slow = 0, count = 0, relAt = 0;
  const sinkTo = {body: [1.14, -.42], lining: [1.05, -.42], cabin: [.98, -.42]};
  function pose(s, ui, dt) {
    const rpm = s.engine * RPM, fast = k => still ? 1 : 1 - Math.exp(-dt * k);
    // Body on its springs: it squats, dives and leans, and the road gives it a little life.
    { const p = clamp(-s.push * .0036, -.035, .035), r = clamp(s.side * .0058, -.05, .05), shake = still ? 0 : Math.min(1, Math.abs(s.v) / 12);
      tilt.vp += ((p - tilt.pitch) * 90 - tilt.vp * 11) * dt;tilt.pitch += tilt.vp * dt;tilt.vr += ((r - tilt.roll) * 90 - tilt.vr * 12) * dt;tilt.roll += tilt.vr * dt;
      const hum = still ? 0 : (s.running ? .00022 * clamp(1.6 - rpm / 1600, .25, 1) * Math.sin(s.crankAngle * 2) : s.cranking ? .0011 * Math.sin(s.crankAngle * 2) : 0);
      tilt.shown = {pitch: tilt.pitch, roll: tilt.roll + hum + shake * .0011 * Math.sin(s.distance * 1.7) * Math.sin(s.distance * .43)};
      for (let i = 0; i < 4; i++) { const x = i < 2 ? -1.17 : 1.55, z = (i & 1 ? -1 : 1) * .74;lift[i] = clamp((x * Math.sin(tilt.pitch) - z * Math.sin(tilt.roll)) * 1000 + shake * 3 * Math.sin(s.distance * 2.3 + i * 2.1) * Math.sin(s.distance * .7 + i), -60, 60); } }
    const turn = s.steer, roadAngle = turn / STEER.ratio;fans.a += dt * (s.running && s.temp > .82 ? 34 : 0);
    const need = glassy > .001, D180 = 180 / Math.PI;
    solids.update({shut: false, open: 0, plain: {body: 1, lamps: 1, fuel: need ? 1 : 0, cooling: need ? 1 : 0, electric: need ? 1 : 0, cabin: 1, lining: 1}, corners: need || outside ? 1 : 0, wheels: 1, hydraulics: 1, drive: need ? 1 : 0, steering: 1, off: 0, bump: i => lift[i], road: roadAngle, roll: s.wheelAngle, steer: turn, lamps: ui.lamps, fans: fans.a, gauges: {rpm, mph: mph(s.v)},
      box: {made: need ? 1 : 0, closed: need ? .9989 : 0, apart: 0, slot: s.slot, input: s.inputAngle * D180, wheel: s.wheelAngle * D180, glow: .55 * glassy, controls: true}});
    // The gauges wake with the key; a car with no power has them dark and at rest.
    { const c = solids.plain.cabin, n = c.named, power = s.key > 0 ? 1 : 0;if (n.fuel) { n.fuel.rotation.x = mix(-2.18, -1.2, slow = mix(slow, power, fast(4)));n.temp.rotation.x = mix(2.18, 2.18 - .95 * s.temp, slow); }
      for (const k of ['glow', 'screen', 'needle']) keep[k].emissiveIntensity = c.set[k].emissiveIntensity * power;if (handles.dials) handles.dials.emissiveIntensity = power * (.34 + .55 * ui.lamps);c.set.screen.emissiveIntensity *= power; }
    // Controls.
    const P = handles.pedals;if (P) { P.clutch.rotation.z = -.36 * s.clutch;P.gas.rotation.z = -.30 * s.gas; }if (handles.brake) handles.brake.rotation.z = -.24 * s.brake;
    { const [a, b] = ui.lever ?? GATE[s.gear], shake = ui.grind > 0 ? Math.sin(ui.grind * 160) * .1 : 0;lever[0] = mix(lever[0], a, fast(ui.lever ? 40 : 16));lever[1] = mix(lever[1], b + shake, fast(ui.lever ? 40 : 16));
      const fore = lever[1] * .165, across = lever[0] * .1;if (handles.lever) handles.lever.rotation.set(across, 0, fore);boot?.(-216 * Math.sin(fore) * .9, 216 * Math.sin(across) * .9);
      const L = solids.box.case?.named.shiftLever;if (L) { const q = fore * 1.4, c = Math.cos(q), n = Math.sin(q);L.rotation.x = q;L.position.set(lever[0] * 7, 120 - (120 * c + 541 * n), -541 - (120 * n - 541 * c)); } }
    keyAt = mix(keyAt, s.key * .82, fast(18));if (handles.key) handles.key.rotation.z = -keyAt;
    // Clutch: the disc turns with the gearbox, the rest with the engine, and the fork opens it.
    { const r = solids.box.release?.named;relAt = mix(relAt, s.clutch, fast(30));if (r) { releaseHome.b ??= r.releaseBearing.position.z;r.releaseBearing.position.z = releaseHome.b + 9 * relAt;r.releaseBearing.rotation.z = s.crankAngle * relAt;r.releaseFork.position.z = 5 * relAt; }
      const g = solids.box.gears?.named;if (g?.idler) { idler = mix(idler, s.slot[-1], fast(20));g.idler.position.z = -50 * idler; } }
    if (engine) { engine.root.visible = need;if (need) { engine.update((s.crankAngle * D180) % 1440, {explode: 0, charge: true, hidden: bare});engine.G.clutchDisc.rotation.z = s.inputAngle; } }
    // Turning to glass: the solid shell sinks to the road, and only its edges stay.
    glassy = still ? ui.glass : clamp(glassy + Math.sign(ui.glass - glassy) * dt / 1.5);if (Math.abs(glassy - ui.glass) < dt) glassy = ui.glass;
    for (const id of SHELL) solids.rises[id].value = glassy ? mix(...sinkTo[id], smooth(glassy)) : 9;solids.rises.lamps.value = 9;solids.rises.lines.value = 9;
    for (const id of ['bell', 'case']) { const g = solids.box[id]?.group;if (g) { g.visible = need;solids.rises[id].value = -9; } }
    if (need !== shown || ghosts.length !== count) { shown = need;count = ghosts.length;for (const g of ghosts) g.visible = need; }
    { const core = solids.plain.body.named.core;if (core) core.visible = false; }
    if (solids.box.lines) solids.box.lines.group.visible = true;
  }
  let shown = false, slowFor = 0;
  function draw(s, ui, dt) {
    pose(s, ui, dt);const low = road.update(s, AXLE, tilt.shown, ui.lamps);sun.position.copy(sun.target.position).addScaledVector(V(low.x, low.y + .28, low.z).normalize(), 6);
    const shadows = outside;if (sun.castShadow !== shadows) sun.castShadow = shadows;sun.intensity = outside ? 2.6 : 1.15;scene.environmentIntensity = outside ? .95 : .62;scene.environmentRotation.y = s.heading;
    if (outside) orbit.update();
    else {
      const k = still ? 1 : 1 - Math.exp(-dt * 12);look.yaw = mix(look.yaw, look.goYaw, k);look.pitch = mix(look.pitch, look.goPitch, k);look.fov = mix(look.fov, look.goFov, k);
      // The head gives a little with the car, and leans out of the way of the wheel when looking down.
      swing.set(clamp(s.push * .0045, -.03, .03), 0, clamp(-s.side * .005, -.03, .03));if (still) swing.set(0, 0, 0);seat.lerp(swing, 1 - Math.exp(-dt * 6));
      eye.copy(EYE).add(seat);const down = clamp((-look.pitch - .45) / .5);eye.x -= .07 * down;eye.y -= .02 * down;camera.position.copy(eye);
      dir.set(-Math.cos(look.yaw) * Math.cos(look.pitch), Math.sin(look.pitch), Math.sin(look.yaw) * Math.cos(look.pitch));camera.lookAt(tmp.copy(eye).add(dir));
    }
    reflect();
    const fov = outside ? 34 : look.fov;if (camera.fov !== fov) { camera.fov = fov;camera.updateProjectionMatrix(); }
    if (blend) { blend.t = Math.min(1, blend.t + dt / 1.1);const k = smooth(blend.t);if (!outside || blend.t < 1) { const p = camera.position.clone(), q = camera.quaternion.clone();camera.position.lerpVectors(blend.p, p, k);camera.quaternion.slerpQuaternions(blend.q, q, k);renderer.render(scene, camera);camera.position.copy(p);camera.quaternion.copy(q); } if (blend.t === 1) blend = null;else return; }
    renderer.render(scene, camera);
    // If the computer cannot keep up, draw fewer pixels rather than fewer frames.
    if (dt > .026) slowFor += dt;else slowFor = Math.max(0, slowFor - dt * .5);if (slowFor > 1.5 && ratio > .8) { ratio = Math.max(.8, Math.min(ratio, devicePixelRatio || 1) - .3);slowFor = 0;resize(); }
  }
  solids.ask(FIRST);
  return {draw, view, under, where, resize, look: {turn(dx, dy) { look.goYaw = clamp(look.goYaw + dx, -2.5, 2.5);look.goPitch = clamp(look.goPitch + dy, -1.15, .7); }, zoom(d) { look.goFov = clamp(look.goFov * d, 32, 78); }, to(yaw, pitch, fov = 66) { look.goYaw = yaw;look.goPitch = pitch;look.goFov = fov; }}, get outside() { return outside; }, get glass() { return glassy; },
    info: () => ({calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ratio, ready: Object.keys(solids.ready).length, handles: Object.keys(handles)}), camera, scene, solids};
}
