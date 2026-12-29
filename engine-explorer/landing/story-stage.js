// The film behind the text. pose(t) is a pure function of scroll: t = 0 is the top of the page
// and every whole number is the point where the next section has filled the screen.
import * as THREE from 'three';
import {buildEngine} from '../src/engine.js';
import {CYL, firingNow, TDC} from '../src/kin.js';
import {configureStudioRenderer} from '../src/studio.js';
import {buildCar, ROAD_Y} from './car-lines.js';
import {buildCharge} from './charge.js';
import {lighten} from './lighten.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a));return t * t * (3 - 2 * t); };
const Z1 = CYL[0].z;

// t, target x y z (mm), azimuth, elevation, distance (m), picture shift x y, width the shot needs
// (as an aspect ratio; narrower screens step back). Azimuth 0 faces the timing end, -90 the car's nose.
const CAMERA = [
  [0, 1400, 330, 0, -47, 9, 8.5, .04, .09, 1.2],
  [.12, 1400, 330, 0, -47, 9, 8.5, .04, .09, 1.2],
  [.95, 0, 135, 0, -52, 22, 1.95, .14, .01, .95],
  [1.55, 0, 135, 0, -40, 18, 1.9, .14, .01, .95],
  [2, 0, 135, 0, -20, 16, 1.75, 0, 0, .95],
  [2.72, 0, 140, 0, 262, 20, 1.7, 0, 0, .95],
  [3.05, 0, 285, -20, 300, 52, 1.6, .12, .01, .95],
  [3.65, 0, 285, -20, 316, 46, 1.5, .12, .01, .95],
  [4.05, 0, 172, Z1, 368, 9, 1.1, .13, .01, .74],
  [5, 0, 178, Z1, 368, 9, 1.04, .13, .01, .74],
  [5.95, 0, 205, Z1, 370, 8, .84, .13, .01, .74],
  [6.45, 0, 178, Z1, 368, 7, .98, .13, .01, .74],
  [7.9, 0, 172, Z1, 365, 10, 1.08, .13, .01, .74],
  [8.15, 0, 85, 0, 402, 15, 1.5, .12, .02, .95],
  [8.75, 0, 85, 0, 428, 13, 1.5, .12, .02, .95],
  [9.1, 0, 130, 0, 404, 20, 3.3, .12, .01, .95],
  [9.72, 0, 130, 0, 420, 18, 3.2, .12, .01, .95],
  [10.02, 0, 135, 0, 380, 14, 1.9, 0, .02, .95],
  [10.6, 1480, 300, 0, 362, 4, 9.6, 0, .2, 1.15],
  [11, 1480, 300, 0, 360, 3, 9.4, 0, .2, 1.15],
];
// Crank angle against t. Cylinder 1 runs exactly one stroke per section from 4 to 8.
const CRANK = [[0, -330], [1, -200], [3, 120], [4, 360], [8, 1080], [9, 2160], [10, 2520], [11, 2880]];
const track = (keys, t) => {
  let i = 0;while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  return [keys[i], keys[i + 1], clamp((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))];
};
export const crankAt = t => { const [a, b, k] = track(CRANK, t);return mix(a[1], b[1], k); };

const COVER = ['valveCover', 'oilCap', 'plugLeads'];
const FRONT = ['timingCoverUpper', 'timingCoverLower', 'engineMount', 'crankPulley', 'accessoryBelts', 'psHose', 'timingBelt', 'camPulley', 'crankTimingPulley', 'timingTensioner', 'waterPump', 'balancerBelt', 'balancerAdjuster', 'dipstick', 'psPump', 'alternator'];
const SIDES = ['plenum', 'intakeDuct', 'throttleBody', 'fuelRail', 'injectors', 'heatShield', 'coolantOutlet', 'distributor', 'oilFilter', 'ignitionCoil', 'iabBody', 'iabButterflies', 'iabShaft', 'iabActuator', 'iabSolenoid', 'iabVacuumTank', 'flywheel', 'clutchDisc', 'clutchPressurePlate', 'runners', 'exhaustManifold', 'thermostat'];
const LOWER = new Set(['crankshaft', 'crankFlange', 'pistons', 'rings', 'wristPins', 'rods', 'balancerFront', 'balancerRear', 'flywheel']);
const LEAVE = {valveCover: [0, 1, 0], oilCap: [0, 1.15, 0], plugLeads: [0, 1.3, 0]};

export function createStoryStage(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true, powerPreference: 'high-performance'});
  configureStudioRenderer(renderer);
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .04, 60);

  // Studio: long softboxes against a dim room, so machined edges catch a line of light.
  const room = new THREE.Scene();room.background = new THREE.Color('#4c5156');
  const box = (w, h, at, power) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color().setScalar(power), side: THREE.DoubleSide}));m.position.set(...at);m.lookAt(0, 0, 0);room.add(m); };
  box(9, 5, [0, 9, 0], 5);box(1.4, 10, [-9, 3, 5], 8);box(1.2, 10, [9, 2, 4], 7);box(12, 1, [0, 1.5, 10], 3);box(5, 5, [6, 4, -9], 2.5);box(5, 5, [-7, 3, -8], 2.5);
  const pm = new THREE.PMREMGenerator(renderer);scene.environment = pm.fromScene(room, .015).texture;pm.dispose();
  const key = new THREE.DirectionalLight('#fff', 2.1);key.position.set(-1.2, 3, 1.9);key.castShadow = true;
  Object.assign(key.shadow.camera, {left: -.75, right: .75, top: .75, bottom: -.75, near: .5, far: 8});
  key.shadow.mapSize.set(2048, 2048);key.shadow.bias = -.0002;key.shadow.normalBias = .001;
  const rim = new THREE.DirectionalLight('#ffdcae', 0);rim.position.set(1.6, .9, -2);
  scene.add(key, key.target, rim);

  const engine = buildEngine({consolidate: true}), {G, M} = engine;
  lighten(engine);
  scene.add(engine.root);
  // The explorer's cover texture reads backwards; mirror it here so 16 VALVE is legible.
  M.coverTop.map.wrapS = THREE.RepeatWrapping;M.coverTop.map.repeat.x = -1;M.coverTop.map.offset.x = 1;
  const ghosts = new Set(engine.GHOST.values()), materials = new Set();
  engine.root.traverse(m => { if (m.isMesh) materials.add(m.userData.mat0 ?? m.material); });
  // Both faces from the start: the section view then needs no shader change mid-scroll.
  for (const m of [...materials, ...ghosts]) { m.side = THREE.DoubleSide;m.shadowSide = THREE.DoubleSide; }
  const car = buildCar();scene.add(car.root);
  const charge = buildCharge();scene.add(charge.root, charge.light);

  const shade = document.createElement('canvas');shade.width = shade.height = 128;
  { const g = shade.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);r.addColorStop(0, 'rgba(16,22,26,.62)');r.addColorStop(.55, 'rgba(16,22,26,.36)');r.addColorStop(1, 'rgba(16,22,26,0)');g.fillStyle = r;g.fillRect(0, 0, 128, 128); }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.7), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(shade), transparent: true, depthWrite: false, toneMapped: false}));
  ground.rotation.x = -Math.PI / 2;ground.position.set(1.55, ROAD_Y / 1000, 0);scene.add(ground);

  const cut = new THREE.Plane(new THREE.Vector3(0, 0, -1), 9);renderer.clippingPlanes = [cut];
  const size = {w: 1, h: 1};
  function resize(w, h) {
    size.w = w;size.h = h;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 800 ? 1.6 : 2));
    renderer.setSize(w, h, false);car.setSize(w, h);
  }

  const none = new Set(), target = new THREE.Vector3(), point = new THREE.Vector3();
  const sets = {deep: new Set([...FRONT, ...SIDES, ...COVER]), cover: new Set(COVER), low: null, shell: null};
  const all = Object.keys(G), hoses = engine.root.children.filter(g => !g.userData.part); // loose wiring and hoses

  sets.low = new Set(all.filter(id => !LOWER.has(id)));
  sets.shell = new Set([...sets.low].filter(id => !sets.deep.has(id)));
  let explodeNow = 0;

  function pose(t) {
    const [a, b, k0] = track(CAMERA, t), k = k0 * k0 * (3 - 2 * k0), portrait = size.w / size.h < .9, aspect = size.w / size.h;
    const v = a.map((x, i) => mix(x, b[i], k));
    // Beside the copy the picture has about half the width, so it needs a wider screen.
    const need = mix(a[9], b[9], k) * (portrait ? 1 : 1 + .8 * Math.min(1, v[7] / .12)), dist = Math.exp(mix(Math.log(a[6]), Math.log(b[6]), k)) * Math.max(1, need / aspect);
    const az = v[4] * Math.PI / 180, el = v[5] * Math.PI / 180;
    target.set(v[1], v[2], v[3]).multiplyScalar(.001);
    camera.position.set(target.x + dist * Math.sin(az) * Math.cos(el), target.y + dist * Math.sin(el), target.z + dist * Math.cos(az) * Math.cos(el));
    camera.lookAt(target);camera.aspect = aspect;
    // Copy sits beside the engine on wide screens and below it on tall ones.
    const sx = portrait ? 0 : v[7], sy = portrait ? (v[7] > .07 ? -.17 * Math.min(1, v[7] / .12) : v[8] * .7) : v[8];
    camera.setViewOffset(size.w, size.h, -sx * size.w, -sy * size.h, size.w, size.h);

    const dark = ease(2.8, 3, t) * (1 - ease(9.86, 10.04, t));
    scene.environmentIntensity = mix(.95, .72, dark);
    key.intensity = mix(2.1, 1.4, dark);rim.intensity = dark * 2.4;
    renderer.toneMappingExposure = mix(1.05, 1, dark);

    const th = crankAt(t), carOn = Math.max(1 - ease(.45, .86, t), ease(10.12, 10.5, t));
    car.setOpacity(carOn);ground.material.opacity = carOn;ground.visible = carOn > .01;

    // What is still bolted on.
    const lift = ease(2.86, 3.22, t), crankOnly = ease(7.98, 8.22, t) * (1 - ease(8.86, 9.06, t));
    let hidden = none, ghost = none;
    if (t > 2.8 && t < 8.75) hidden = lift < 1 ? none : sets.cover;
    if (t >= 3.84 && t < 8.75) hidden = sets.deep;
    if (t >= 7.98 && t < 9.06) {
      hidden = t < 8.75 ? sets.deep : none;ghost = t < 8.75 ? sets.shell : sets.low;
      if (crankOnly > .985) { hidden = sets.low;ghost = none; }
    }
    for (const m of ghosts) m.opacity = mix(.85, .015, crankOnly);
    explodeNow = ease(8.8, 9.2, t) * (1 - ease(9.72, 10.04, t));
    engine.setExplode(explodeNow);
    engine.update(th, {hidden, ghost, explode: explodeNow, charge: false});
    if (lift > 0 && lift < 1) for (const id of COVER) G[id].position.addScaledVector(point.fromArray(LEAVE[id]), 620 * lift * lift);
    for (const g of hoses) g.visible = t < 3.6 || t > 9.9;
    // Side and front assemblies slide off just before the section plane arrives.
    const strip = ease(3.6, 3.84, t);
    if (strip > 0 && t < 3.84) {
      for (const id of FRONT) G[id].position.z += 1100 * strip * strip;
      for (const id of SIDES) { const x = engine.anchors[id].x, z = engine.anchors[id].z;if (z < -245) G[id].position.z -= 1100 * strip * strip;else G[id].position.x += Math.sign(x || 1) * 1100 * strip * strip; }
    }
    const open = ease(3.8, 4.06, t) * (1 - ease(8, 8.12, t));
    cut.constant = open > 0 ? mix(.3, (Z1 + .5) / 1000, open) : 9;
    const flash = charge.update(th, ease(3.92, 4.02, t) * (1 - ease(7.9, 8, t)));
    renderer.render(scene, camera);
    return {dark, flash, crank: th, firing: firingNow(th), explode: explodeNow, focus: project(0, 235, 0), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles};
  }
  /** engine millimetres to CSS pixels */
  const project = (x, y, z) => { point.set(x, y, z).multiplyScalar(.001).project(camera);return [(point.x * .5 + .5) * size.w, (-point.y * .5 + .5) * size.h]; };
  const anchor = id => { const p = engine.anchorOf(id);return project(p.x, p.y, p.z); };
  return {pose, resize, anchor, renderer, size};
}
export {TDC};
