// The film behind the text. pose(t) is a pure function of scroll: t = 0 is the top of the page
// and every whole number is the point where the next section has filled the screen.
import * as THREE from 'three';
import {buildEngine} from '../src/engine.js';
import {CYL, firingNow, TDC} from '../src/kin.js';
import {configureStudioRenderer} from '../src/studio.js';
import {buildCar, DEEP, ROAD_Y, SIDE} from './car-lines.js';
import {buildSystems, FINAL, RATIOS} from './car-systems.js';
import {buildCharge} from './charge.js';
import {mphAt} from './dials.js';
import {lighten} from './lighten.js';
import {ease} from './plans.js';
import {backdrop, stepBack} from './solid.js';
import {buildSolids, stand} from './solids.js';
import {softboxes} from './softboxes.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
const Z1 = CYL[0].z, END = 21;

// t, target x y z (mm), azimuth, elevation, distance (m), picture shift x y, width the shot needs
// (as an aspect ratio; narrower screens step back). Azimuth 0 faces the timing end, -90 the car's nose.
// Section 0 is the nameplate, 1 the body, 2 to 10 the engine, 11 to 19 the rest of the car, 20 the car complete.
const CAMERA = [
  [0, 1400, 330, 0, -47, 9, 8.5, .04, .09, 1.2],
  [.4, 1400, 330, 0, -47, 9, 8.5, .04, .09, 1.2],
  [1.02, 1552, 300, 0, 0, 4, 10.8, .06, -.03, 1.3],
  [1.2, 1552, 300, 0, -4, 5, 10.7, .06, -.03, 1.3],
  [1.44, 1500, 260, 0, -52, 9, 9, .07, -.05, 1.2], // the finished car
  [1.7, 1500, 420, 0, -56, 18, 9.8, .06, -.04, 1.2], // it comes apart
  [1.98, 0, 135, 0, -52, 22, 1.95, .14, .01, .95],
  [2.55, 0, 135, 0, -40, 18, 1.9, .14, .01, .95],
  [3, 0, 135, 0, -20, 16, 1.75, 0, 0, .95],
  [3.72, 0, 140, 0, 262, 20, 1.7, 0, 0, .95],
  [4.05, 0, 285, -20, 300, 52, 1.6, .12, .01, .95],
  [4.65, 0, 285, -20, 316, 46, 1.5, .12, .01, .95],
  [5.05, 0, 172, Z1, 368, 9, 1.1, .13, .01, .74],
  [6, 0, 178, Z1, 368, 9, 1.04, .13, .01, .74],
  [6.95, 0, 205, Z1, 370, 8, .84, .13, .01, .74],
  [7.45, 0, 178, Z1, 368, 7, .98, .13, .01, .74],
  [8.9, 0, 172, Z1, 365, 10, 1.08, .13, .01, .74],
  [9.15, 0, 85, 0, 402, 15, 1.5, .12, .02, .95],
  [9.75, 0, 85, 0, 428, 13, 1.5, .12, .02, .95],
  [10.1, 0, 130, 0, 404, 20, 3.3, .12, .01, .95],
  [10.72, 0, 130, 0, 420, 18, 3.2, .12, .01, .95],
  [11.05, 40, 110, -330, 500, 16, 2.7, .15, .01, 1], // clutch and gearbox
  [11.3, 40, 80, -400, 504, 16, 2.4, .15, .01, 1],
  [11.5, 55, 30, -470, 508, 20, 1.45, .15, .01, 1],
  [11.84, 55, 30, -480, 496, 22, 1.4, .15, .01, 1],
  [11.98, 60, 50, -400, 510, 17, 2.1, .15, .01, 1],
  [12.1, 125, -10, 0, 486, 10, 3, .14, .01, 1], // drive
  [12.9, 125, -10, 20, 462, 3, 2.7, .14, .01, 1],
  [13.1, 125, 90, 560, 330, 14, 2.9, .15, .01, .9], // suspension
  [13.45, 125, 90, 560, 318, 12, 2.6, .15, .01, .9],
  [13.62, 2700, 70, 580, 330, 15, 2.9, .15, .01, .95],
  [13.76, 2700, 70, 580, 324, 14, 2.8, .15, .01, .95],
  [13.95, 1300, 90, 0, 316, 14, 8, .11, .01, 1.15],
  [14.1, 640, 220, 60, 306, 34, 4.6, .12, .01, 1], // steering
  [14.4, 640, 220, 60, 318, 38, 4.5, .12, .01, 1],
  [14.6, 300, 40, 130, 414, 26, 2.3, .14, .01, 1], // round to the rack, behind the engine
  [14.88, 300, 40, 130, 424, 24, 2.2, .14, .01, 1],
  [15.08, 125, 0, 690, 332, 12, 2.4, .15, .01, .9], // brakes
  [15.44, 125, 0, 690, 322, 10, 1.7, .15, .01, .9],
  [15.6, 360, 350, 0, 305, 34, 3.2, .14, .01, 1],
  [15.76, 360, 350, 0, 298, 34, 3.1, .14, .01, 1],
  [15.95, 1360, 60, 0, 334, 32, 8, .11, .01, 1.15],
  [16.14, 1450, 60, 0, 398, -20, 7.6, .11, 0, 1.15], // fuel and exhaust, from below
  [16.4, 1450, 60, 0, 404, -22, 7.4, .11, 0, 1.15],
  [16.56, 640, -110, 60, 412, -24, 3.1, .14, .01, 1], // front pipe and converter
  [16.68, 860, -100, 50, 416, -24, 3.1, .14, .01, 1],
  [16.82, 2660, 10, 0, 500, 32, 4.4, .13, .01, 1], // tank and silencer, from behind
  [16.95, 2660, 10, 0, 506, 32, 4.3, .13, .01, 1],
  [17.12, -120, 120, 0, 318, 18, 3.2, .13, .01, 1], // cooling
  [17.48, -120, 120, 0, 308, 20, 3.1, .13, .01, 1],
  [17.64, -330, 170, -20, 392, 44, 2.3, .14, .01, 1], // over the engine, onto the fans
  [17.86, -330, 170, -20, 400, 42, 2.2, .14, .01, 1],
  [18.12, 1250, 180, 0, 312, 9, 9, .14, .01, 1.15], // electrical, at night
  [18.46, 1250, 180, 0, 320, 8, 8.8, .14, .01, 1.15],
  [18.64, -60, 300, -250, 304, 38, 2.7, .14, .01, 1], // battery and boxes
  [18.86, 40, 300, -210, 316, 38, 2.7, .14, .01, 1],
  [19.1, 1300, 400, 100, 400, 16, 5.2, .06, .01, 1.1], // into the driver's seat
  [19.3, 830, 590, 300, 404, 18, 2.1, .1, .02, .9], // over the driver's door, clear of the head restraint
  [19.42, 830, 590, 300, 428, 16, 1.05, .13, .02, .8],
  [19.55, 830, 590, 300, 450, 15, .84, .13, .02, .8],
  [20, 830, 590, 290, 450, 14, .78, .13, .02, .8],
  [20.14, 1300, 420, 60, 432, 18, 5, .05, 0, 1.1], // out through the back: everything built so far
  [20.36, 1550, 420, 0, 338, 20, 11, 0, .13, 1.05],
  [20.55, 1550, 420, 0, 318, 18, 11, 0, .13, 1.05], // the panels wait around it, then close
  [20.86, 1500, 260, 0, 308, 9, 9.2, 0, .13, .95],
  [21, 1500, 260, 0, 306, 8, 9, 0, .13, .95],
].map(k => k[0] < 1.9 || k[0] > 12 ? k.map((x, i) => i === 3 ? x - SIDE : x) : k); // the car's own views aim at its centre, not the engine's
// A phone holds the picture in the space its text leaves free (see frames), so it needs its own angles: the long
// parts turn towards the reader to fill the height. z = zoom against the step back above, h = height the subject
// needs, in screen widths; the camera steps back only when the free space is lower than that.
const TALL = {1.02: {z: .76, h: .5}, 1.2: {z: .76, h: .5}, 1.44: {z: .76, h: .6}, 1.7: {z: .84, h: .6},
  3: {h: .9}, 3.72: {h: .9}, 4.05: {h: .96}, 4.65: {h: .96}, 5.05: {h: 1.22}, 6: {h: 1.22}, 6.95: {h: 1.42}, 7.45: {h: 1.28}, 8.9: {h: 1.22},
  12.1: {az: 512, el: 26, z: .7}, 12.9: {az: 502, el: 20, z: .78},
  13.95: {h: .5}, 14.1: {z: .84}, 14.4: {z: .84}, 14.6: {az: 396, el: 30, z: .62}, 14.88: {az: 404, el: 28, z: .62},
  15.95: {z: .94, h: .5}, 16.14: {h: .5}, 16.4: {h: .5},
  18.12: {az: 322, el: 12, z: .93, h: .55}, 18.46: {az: 330, el: 11, z: .92, h: .55},
  20.36: {h: .5}, 20.55: {h: .5}, 20.86: {z: .96, h: .55}, 21: {z: .96, h: .55}};
const CAMERA_TALL = CAMERA.map(k => { const o = TALL[k[0]] ?? {}, c = [...k, o.z ?? 1, o.h ?? .74];if (o.az) c[4] = o.az;if (o.el) c[5] = o.el;return c; });
// Crank angle against t. Cylinder 1 runs exactly one stroke per section from 5 to 9.
const CRANK = [[0, -330], [1, -290], [2, -200], [4, 120], [5, 360], [9, 1080], [10, 2160], [11, 2520], [END, 2520 + (END - 11) * 1440]];
const track = (keys, t) => {
  let i = 0;while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  return [keys[i], keys[i + 1], clamp((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))];
};
const follow = (keys, t) => { const [a, b, k] = track(keys, t);return mix(a[1], b[1], k); };
export const crankAt = t => follow(CRANK, t);
// Gears run 1 to 5 in the gearbox section; the car then stays in third.
const SHIFTS = [[11, 1], [11.52, 2], [11.63, 3], [11.74, 4], [11.85, 5], [12, 3], [END, 3]];
export const gearAt = t => { let g = 1;for (const [at, n] of SHIFTS) if (t >= at) g = n;return g; };
/** road-wheel angle: the crank's turning divided by gear and final drive, summed over the shifts */
const wheelAt = t => { let sum = 0;for (let i = 0; i < SHIFTS.length - 1 && t > SHIFTS[i][0]; i++) sum += (crankAt(Math.min(t, SHIFTS[i + 1][0])) - crankAt(SHIFTS[i][0])) / RATIOS[SHIFTS[i][1] - 1] / FINAL;return sum; };
const TURN = [[14.12, 0], [14.36, 1], [14.76, -1], [14.93, 0], [19.55, 0], [19.75, .05], [20, -.03]];
const CHAPTER = {dims: 1, gearbox: 11, drive: 12, suspension: 13, steering: 14, brakes: 15, fuel: 16, cooling: 17, electric: 18, cabin: 19};
// Every part has its own ground, as dark as the engine's oil brown: gear steel, grease, damper oil, road at dusk,
// hot disc, petrol, coolant, night, seat cloth. The car starts and ends on silver.
const GROUNDS = [[2, '#2b2019'], [11, '#2f3c48'], [12, '#363c22'], [13, '#17443d'], [14, '#1d3560'], [15, '#50171b'], [16, '#50380f'], [17, '#0f475a'], [18, '#271f52'], [19, '#38343d']].map(([n, c]) => [n, new THREE.Color(c)]);
// Matte: one even tone per section, a little greyed, like flat paint. The page adds a fine grain (see `grain` in main.js).
const wash = new THREE.Color(), MATTE = .2, matte = k => { const c = tone.copyLinearToSRGB(wash), grey = c.r * .3 + c.g * .59 + c.b * .11;return ['r', 'g', 'b'].map(x => (c[x] + (grey - c[x]) * MATTE) * k); };
const shadeOf = k => '#' + matte(k).map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
function groundAt(t) {
  let i = 0;while (i < GROUNDS.length - 1 && t > GROUNDS[i + 1][0] - .1) i++;
  if (i) wash.copyLinearToSRGB(GROUNDS[i - 1][1]).lerp(tone.copyLinearToSRGB(GROUNDS[i][1]), ease(GROUNDS[i][0] - .1, GROUNDS[i][0] + .1, t)).convertSRGBToLinear();else wash.copy(GROUNDS[0][1]);
  return wash;
}
const tone = new THREE.Color();
// The sections in which each system is the one being shown. Before and after, it stands behind.
const SHOWN = {box: [11], drive: [12], corners: [13, 15], steering: [14, 19], wheels: [15], fuel: [16], cooling: [17], electric: [18], lamps: [18], cabin: [19], lining: [19]}, BACK = .62;
const during = (n, t) => ease(n - .08, n + .1, t) * (1 - ease(n + .92, n + 1.04, t));

const COVER = ['valveCover', 'oilCap', 'plugLeads'];
const FRONT = ['timingCoverUpper', 'timingCoverLower', 'engineMount', 'crankPulley', 'accessoryBelts', 'psHose', 'timingBelt', 'camPulley', 'crankTimingPulley', 'timingTensioner', 'waterPump', 'balancerBelt', 'balancerAdjuster', 'dipstick', 'psPump', 'alternator'];
const SIDES = ['plenum', 'intakeDuct', 'throttleBody', 'fuelRail', 'injectors', 'heatShield', 'coolantOutlet', 'distributor', 'oilFilter', 'ignitionCoil', 'iabBody', 'iabButterflies', 'iabShaft', 'iabActuator', 'iabSolenoid', 'iabVacuumTank', 'flywheel', 'clutchDisc', 'clutchPressurePlate', 'runners', 'exhaustManifold', 'thermostat'];
const LOWER = new Set(['crankshaft', 'crankFlange', 'pistons', 'rings', 'wristPins', 'rods', 'balancerFront', 'balancerRear', 'flywheel']);
// Sealed inside the closed engine: not worth drawing until it opens.
const INSIDE = ['pistons', 'rings', 'wristPins', 'rods', 'balancerFront', 'balancerRear', 'camshaft', 'intakeValves', 'exhaustValves', 'exhaustRockers', 'intakeRockers', 'rockerShafts', 'oilPump', 'oilStrainer', 'headGasket', 'timingBelt', 'balancerBelt', 'camPulley', 'crankTimingPulley', 'timingTensioner', 'iabButterflies', 'iabShaft'];
const LEAVE = {valveCover: [0, 1, 0], oilCap: [0, 1.15, 0], plugLeads: [0, 1.3, 0]};

// `still`: for scripts/film.mjs, which always holds the picture in the same place, whatever the section.
export function createStoryStage(canvas, onChange, {still = false} = {}) {
  const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true, stencil: true, powerPreference: 'high-performance'});
  configureStudioRenderer(renderer);
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .04, 60);

  const key = softboxes(renderer, scene);
  const rim = new THREE.DirectionalLight('#ffdcae', 0);rim.position.set(1.6, .9, -2);
  scene.add(rim);

  const engine = buildEngine({consolidate: true}), {G, M} = engine;
  lighten(engine);
  scene.add(engine.root);
  const ghosts = new Set(engine.GHOST.values()), materials = new Set();
  engine.root.traverse(m => { if (m.isMesh) materials.add(m.userData.mat0 ?? m.material); });
  // Both faces from the start: the section view then needs no shader change mid-scroll.
  for (const m of [...materials, ...ghosts]) { m.side = THREE.DoubleSide;m.shadowSide = THREE.DoubleSide; }
  const engineBack = {value: 0};let enginePlace = 'free';
  for (const m of [...materials, ...ghosts]) { m.onBeforeCompile = s => stepBack(s, engineBack);m.customProgramCacheKey = () => 'back'; }
  const car = buildCar(), systems = buildSystems();scene.add(car.root, systems.root);
  const solids = buildSolids(g => { const seen = g.visible;g.visible = true;renderer.compile(g, camera, scene);g.visible = seen;onChange?.(); }, car);scene.add(solids.root);
  const charge = buildCharge();scene.add(charge.root, charge.light);

  const shade = document.createElement('canvas');shade.width = shade.height = 128;
  { const g = shade.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);r.addColorStop(0, 'rgba(16,22,26,.62)');r.addColorStop(.55, 'rgba(16,22,26,.36)');r.addColorStop(1, 'rgba(16,22,26,0)');g.fillStyle = r;g.fillRect(0, 0, 128, 128); }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.7), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(shade), transparent: true, depthWrite: false, toneMapped: false}));
  ground.rotation.x = -Math.PI / 2;ground.position.set(1.55, ROAD_Y / 1000, -SIDE / 1000);scene.add(ground);

  const cut = new THREE.Plane(new THREE.Vector3(0, 0, -1), 9);renderer.clippingPlanes = [cut];
  const size = {w: 1, h: 1};
  let sharp = 1; // a phone that cannot keep up draws fewer pixels
  const relax = () => { if (sharp < .7) return false;sharp -= .2;resize(size.w, size.h);return true; };
  function resize(w, h) {
    size.w = w;size.h = h;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * sharp);
    renderer.setSize(w, h, false);car.setSize(w, h);systems.setSize(w, h);
  }

  // The free space of each section, [top, bottom] in CSS pixels, measured by the page. Null on wide screens.
  let frames = null;
  const freeAt = t => {
    if (!frames) return null;
    const i = Math.max(0, Math.min(frames.length - 1, Math.floor(t + .12))), was = frames[Math.max(0, i - 1)], k = ease(i - .12, i + .1, t);
    return frames[i].map((x, j) => mix(was[j], x, k));
  };
  const none = new Set(), target = new THREE.Vector3(), point = new THREE.Vector3();
  const sets = {deep: new Set([...FRONT, ...SIDES, ...COVER]), cover: new Set(COVER), inside: new Set(INSIDE), low: null, shell: null};
  const all = Object.keys(G), hoses = engine.root.children.filter(g => !g.userData.part); // loose wiring and hoses

  sets.low = new Set(all.filter(id => !LOWER.has(id)));
  sets.shell = new Set([...sets.low].filter(id => !sets.deep.has(id)));
  let explodeNow = 0;const on = {}, seen = {}, reveal = {};

  function pose(t) {
    const e = t - 1; // the engine's own story starts one section later than the page
    const [a, b, k0] = track(size.w / size.h < .9 ? CAMERA_TALL : CAMERA, t), k = k0 * k0 * (3 - 2 * k0), portrait = size.w / size.h < .9, aspect = size.w / size.h;
    const v = a.map((x, i) => mix(x, b[i], k));
    const free = portrait ? freeAt(t) : null, held = free ? still ? 1 : ease(.8, 1.05, t) : 0, room = free ? free[1] - free[0] : 1;
    // Beside the copy the picture has about half the width, so it needs a wider screen.
    const need = mix(a[9], b[9], k) * (portrait ? 1 : 1 + .8 * Math.min(1, v[7] / .12)), far = Math.exp(mix(Math.log(a[6]), Math.log(b[6]), k)) * Math.max(1, need / aspect) * (still ? 1 - .2 * ease(4.6, 5.02, t) * (1 - ease(8.9, 9.1, t)) : 1) * (portrait ? v[10] * mix(1, Math.min(2.4, Math.max(1, v[11] * size.w / room)), held) : 1);
    // Seated, a narrow screen gets a wider lens instead of stepping back through the seat.
    const seat = ease(19.1, 19.45, t) * (1 - ease(20.02, 20.16, t)), dist = mix(far, Math.min(far, .9), seat);
    const az = v[4] * Math.PI / 180, el = v[5] * Math.PI / 180;
    target.set(v[1], v[2], v[3]).multiplyScalar(.001);
    camera.position.set(target.x + dist * Math.sin(az) * Math.cos(el), target.y + dist * Math.sin(el), target.z + dist * Math.cos(az) * Math.cos(el));
    camera.lookAt(target);camera.aspect = aspect;
    // Copy sits beside the engine on wide screens and below it on tall ones.
    const sx = portrait ? 0 : v[7], sy = portrait ? (v[7] > .07 ? -.17 * Math.min(1, v[7] / .12) : v[8] * .7) : v[8], low = portrait && !still ? ease(19.05, 19.5, t) * (1 - ease(20.02, 20.2, t)) : 0;
    camera.setViewOffset(size.w, size.h, -sx * size.w, -mix(free ? mix(sy, (free[0] + free[1]) / 2 / size.h - .5, held) : sy, .2, low) * size.h, size.w, size.h);

    const dusk = 1 - ease(20.5, 20.7, t), night = ease(17.88, 18.06, t) * dusk, dark = ease(2.8, 3, e) * dusk;
    groundAt(t);backdrop.value.setRGB(...matte(1));
    scene.environmentIntensity = mix(mix(.95, .72, dark), 1.5, seat);
    key.intensity = mix(2.1, 1.4, dark);rim.intensity = dark * 2.4;
    renderer.toneMappingExposure = mix(1.05, 1, dark);

    const th = crankAt(t), sketch = ease(10.98, 11.2, t), done = ease(20.06, 20.3, t);
    const first = 1 - ease(1.55, 1.88, t), carOn = mix(first, mix(.52, .62, dark), ease(1.55, 1.88, t)); // the car's drawing surrounds every part
    ground.material.opacity = Math.max(first, sketch * .8 * ease(3.4, 7, dist)) * (1 - .6 * dark);ground.visible = ground.material.opacity > .01;
    on.dims = ease(1.0, 1.1, t) * (1 - ease(1.24, 1.32, t));
    for (const [id, n] of Object.entries(CHAPTER)) if (n > 1) { on[id] = id === 'cabin' ? ease(18.98, 19.3, t) * (1 - done) : id === 'gearbox' ? ease(11.36, 11.5, t) * (1 - ease(11.94, 12.06, t)) : during(n, t);seen[id] = t > n + .5 ? 1 : 0;reveal[id] = id === 'gearbox' ? ease(11.36, 11.56, t) : ease(n - .06, n + .26, t); }
    // The drawing of each corner turns into metal from the road up, and back into a drawing afterwards.
    if (t > 7) solids.ask();
    const last = t > 15, shell = last ? ease(20.2, 20.44, t) : ease(.8, 1.1, t) * (1 - ease(1.68, 1.9, t)), parted = last ? 1 - ease(20.52, 20.84, t) : ease(1.46, 1.78, t), shut = last && shell >= 1 && parted === 0;
    const bump = i => 58 * Math.sin((t * 2.6 + (i >> 1) * .22 + (i & 1) * .5) * 2 * Math.PI) * ease(13.02, 13.2, t) * (1 - ease(13.8, 13.96, t));
    const outside = seat < .999 ? 1 : 0, inSusp = ease(13.04, 13.26, t) * outside, steer = follow(TURN, t) * systems.LOCK * Math.PI / 180, inBrake = ease(14.93, 15.03, t) * outside;
    const slot = {}; // how far each gear is engaged; third comes back at the end, so keep the larger
    SHIFTS.slice(0, -1).forEach(([from, g], i) => { const next = SHIFTS[i + 1][0];slot[g] = Math.max(slot[g] ?? 0, ease(from, from + .03, t) * (next < END ? 1 - ease(next - .03, next, t) : 1)); });
    const apart = ease(11.06, 11.18, t) * (1 - ease(11.33, 11.42, t)), closed = ease(11.9, 12, t);
    const stays = outside, pull = ease(19.45, 20, t), rpm = mix(800, 4600, pull), mph = mphAt(rpm) * ease(0, .35, pull), made = solids.update({shut, open: parted, plain: {body: shell, lamps: Math.max(shell, ease(18, 18.24, t) * stays), fuel: ease(16, 16.24, t) * stays, cooling: ease(17, 17.24, t) * stays, electric: ease(18, 18.24, t) * stays, cabin: Math.max(parted > 0 ? shell : 0, ease(18.98, 19.3, t)), lining: ease(19.32, 19.45, t) * (1 - ease(20.02, 20.1, t))}, gauges: {rpm, mph}, lamps: ease(18.1, 18.24, t), fans: t * 6 * 26, box: {made: ease(11.38, 11.52, t) * (seat < .999 ? 1 : 0), closed: seat < .999 ? closed : 0, controls: t > 14, apart, slot, glow: ease(11.46, 11.52, t) * (1 - ease(11.86, 11.92, t)), input: th, wheel: wheelAt(t)}, drive: ease(12.04, 12.24, t) * (seat < .999 ? 1 : 0), steering: ease(14, 14.2, t), corners: inSusp, hydraulics: inBrake, wheels: Math.max(shell, ease(14.95, 15.06, t) * (1 - ease(15.2, 15.36, t)), ease(15.82, 15.94, t) * outside), off: ease(15.1, 15.3, t) * (1 - ease(15.84, 15.97, t)), bump, steer, road: steer / systems.RATIO, roll: wheelAt(t) * Math.PI / 180});
    // Where the body is solid the drawing steps back, and the closed car hides its engine.
    { // the system being shown stands in front; the finished ones step back until the car is complete
      const seated = seat >= .999, free = t < 12 || t > 20 || seated, order = {};
      for (const [id, list] of Object.entries(SHOWN)) {
        const mine = list.findLast(n => t >= n - .06), ends = mine === undefined ? 0 : mine + 1, here = mine !== undefined && t < ends - .06;
        order[id] = free ? ['free', 0] : here ? ['front', mine > list[0] ? BACK * (1 - ease(mine - .06, mine + .1, t)) : 0] : ['back', BACK * (ends ? ease(ends - .06, ends + .1, t) : 1)];
      }
      solids.arrange(order);
      const place = free ? 'free' : 'back';engineBack.value = free ? 0 : BACK * ease(12, 12.16, t);
      if (enginePlace !== place) { enginePlace = place;engine.root.traverse(m => { if (m.isMesh) stand(m, m.userData.mat0 ?? m.material, place); });for (const m of ghosts) stand({userData: {}}, m, place); }
    }
    const solid = made.body;car.set(carOn * (1 - solid), dark);
    car.keepClear(size.w, size.h, renderer.getPixelRatio(), ease(1.6, 1.88, t) * (1 - sketch) * (1 - done), portrait ? -1 : Math.min(1, v[7] / .12));
    if (sketch > 0 || first > 0) systems.update({on, seen, reveal, seat, night: dark, shell: solid, solid: {gearbox: made.gearbox, drive: made.drive, steering: made.steering, suspension: made.corners, brakes: made.hydraulics, fuel: made.fuel, cooling: made.cooling, electric: made.electric, cabin: t > 10 ? made.cabin : 0}, crank: th, gear: gearAt(t), wheel: wheelAt(t), steer: follow(TURN, t) * systems.LOCK, run: t * 6,
      bump,
      lamps: ease(18.1, 18.24, t) * mix(1, .12, seat), speed: ease(19.45, 20, t)}, car);
    // The page opens with the car's lines alone: the engine waits until the painted body comes apart.
    engine.root.visible = t > 1.44 && seat < .999 && !(solid >= 1 && parted === 0);
    { const wide = solid > 0 ? 2.9 : .75, c = key.shadow.camera;if (c.right !== wide) { c.left = c.bottom = -wide;c.right = c.top = wide;c.updateProjectionMatrix();key.target.position.set(solid > 0 ? 1.55 : 0, solid > 0 ? .2 : 0, solid > 0 ? -SIDE / 1000 : 0);key.position.set(-1.2, 3, 1.9).add(key.target.position);key.target.updateMatrixWorld(); } }
    systems.root.visible = (sketch > 0 || first > 0) && !(seat >= .999 && made.cabin >= 1);
    camera.fov = 360 / Math.PI * Math.atan(Math.tan(mix(15, 29, seat) * Math.PI / 180) * far / dist);camera.updateProjectionMatrix();

    // What is still bolted on.
    const lift = ease(2.86, 3.22, e), crankOnly = ease(7.98, 8.22, e) * (1 - ease(8.86, 9.06, e));
    let hidden = none, ghost = none;
    if (e < 2.8 || e > 10.05) hidden = sets.inside;
    if (e > 2.8 && e < 8.75) hidden = lift < 1 ? none : sets.cover;
    if (e >= 3.84 && e < 8.75) hidden = sets.deep;
    if (e >= 7.98 && e < 9.06) {
      hidden = e < 8.75 ? sets.deep : none;ghost = e < 8.75 ? sets.shell : sets.low;
      if (crankOnly > .985) { hidden = sets.low;ghost = none; }
    }
    for (const m of ghosts) m.opacity = mix(.85, .015, crankOnly);
    explodeNow = ease(8.8, 9.2, e) * (1 - ease(9.72, 10.04, e));
    engine.setExplode(explodeNow);
    engine.update(th, {hidden, ghost, explode: explodeNow, charge: false});
    if (lift > 0 && lift < 1) for (const id of COVER) G[id].position.addScaledVector(point.fromArray(LEAVE[id]), 620 * lift * lift);
    for (const g of hoses) g.visible = e < 3.6 || e > 9.9;
    // Side and front assemblies slide off just before the section plane arrives.
    const strip = ease(3.6, 3.84, e);
    if (strip > 0 && e < 3.84) {
      for (const id of FRONT) G[id].position.z += 1100 * strip * strip;
      for (const id of SIDES) { const x = engine.anchors[id].x, z = engine.anchors[id].z;if (z < -245) G[id].position.z -= 1100 * strip * strip;else G[id].position.x += Math.sign(x || 1) * 1100 * strip * strip; }
    }
    const open = ease(3.8, 4.06, e) * (1 - ease(8, 8.12, e));
    cut.constant = open > 0 ? mix(.3, (Z1 + .5) / 1000, open) : 9;
    // The clutch lets go: flywheel, disc and pressure plate slide apart, then close behind the gearbox.
    if (apart > 0) { G.clutchDisc.position.z -= 95 * apart;G.clutchPressurePlate.position.z -= 210 * apart; }
    const flash = charge.update(th, ease(3.92, 4.02, e) * (1 - ease(7.9, 8, e)));
    if (seat > 0) { charge.light.position.set(1.25, .86, -SIDE / 1000);charge.light.color.set('#ffe0b4');charge.light.intensity = 1.6 * seat; } // the map light in the roof
    renderer.render(scene, camera);
    return {dark, flash, sketch: sketch * (1 - done), ground: [1, .6].map(shadeOf), crank: th, firing: firingNow(th), explode: explodeNow, focus: t > 12 ? project(1500, 100, -SIDE) : night > 0 ? project(-600, 300, 0) : project(0, 235, 0), gear: gearAt(t), steer: follow(TURN, t) * systems.LOCK, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles};
  }
  /** engine millimetres to CSS pixels */
  const project = (x, y, z) => { point.set(x, y, z).multiplyScalar(.001).project(camera);return [(point.x * .5 + .5) * size.w, (-point.y * .5 + .5) * size.h]; };
  const anchor = id => { const c = systems.anchors[id];if (c) return project(c.x, c.y, c.z - SIDE);const p = engine.anchorOf(id);return project(p.x, p.y, p.z); };
  return {prepare: () => solids.ask(true), solidsReady: () => solids.settled(), bodyReady: () => solids.bodyReady(), pose, resize, anchor, setFrames: f => { frames = f; }, freeAt, relax, renderer, size};
}
export {TDC};
