// The scene of the first drive. Same car, lights and materials as landing/story-stage.js; pose(t) is a pure
// function of the story, so it runs backwards too and phones can show pictures of it (scripts/film.mjs).
import * as THREE from 'three';
import {buildEngine} from '../src/engine.js';
import {firingNow} from '../src/kin.js';
import {configureStudioRenderer} from '../src/studio.js';
import {buildCar, ROAD_Y, SIDE} from '../landing/car-lines.js';
import {buildSystems, FINAL, RATIOS} from '../landing/car-systems.js';
import {mphAt} from '../landing/dials.js';
import {lighten} from '../landing/lighten.js';
import {ease} from '../landing/plans.js';
import {backdrop} from '../landing/solid.js';
import {buildSolids} from '../landing/solids.js';
import {softboxes} from '../landing/softboxes.js';
import {buildKey} from './key.js';
import {setLever} from './lever.js';
import {buildRoad} from './road.js';
import {END} from './story.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
// t, target back up left (mm, in car space from the crank), azimuth, elevation, distance (m), picture shift x y, width the
// shot needs, and for tall screens: zoom, height needed. Azimuth 0 looks at the driver's side, 90 looks forward from behind.
export const CAMERA = [
  [0, 1400, 330, 0, -47, 9, 8.5, .04, .09, 1.2, 1, .5],
  [.35, 1400, 330, 0, -47, 9, 8.5, .04, .09, 1.2, 1, .5],
  [1.02, 1450, 280, 0, -58, 5, 8.2, 0, .02, 1.2, .86, .5],
  [1.5, 1450, 280, 0, -30, 6, 8, 0, .02, 1.2, .98, .5],
  [1.82, 1250, 380, 500, -12, 9, 5, .02, .02, 1.1, .8, .6],
  [2.1, 1180, 400, 450, 14, 13, 4.2, .02, .02, 1.1, .8, .7],
  [2.4, 900, 560, 360, 50, 17, 2.1, 0, .02, .9, 1, .8],
  [2.62, 830, 590, 300, 78, 15, 1, 0, .02, .8, 1, .8],
  [3, 830, 590, 290, 90, 14, .8, 0, .02, .8, 1, .8],
  [3.26, 1082, 538, 310, 171, 19, .175, 0, 0, .8, 1, .8], // the key, inside the ring of the wheel
  [3.6, 1080, 540, 310, 167, 14, .16, 0, 0, .8, 1, .8],
  [3.76, 960, 610, 372, 93, 11, .62, 0, 0, .8, 1, .8], // the needles
  [3.9, 960, 610, 372, 90, 11, .6, 0, 0, .8, 1, .8],
  [4.24, 0, 120, SIDE, 84, 14, 2.1, 0, .02, .95, 1, .9], // through the dash, to the engine
  [4.5, 0, 100, SIDE, 62, 13, 1.7, 0, .02, .95, 1, .95],
  [4.92, 0, 100, SIDE, 40, 12, 1.6, 0, .02, .95, 1, .95],
  [5.16, 1130, 225, -10, 62, 17, 1.12, 0, .02, 1, 1, .8], // the lever
  [5.38, 1110, 225, -20, 72, 19, 1.02, 0, .02, 1, 1, .8],
  [5.62, 60, 30, -340, 132, 21, 1.5, 0, .02, 1, 1, .8],
  [5.92, 60, 30, -340, 126, 19, 1.45, 0, .02, 1, 1, .8],
  [6.14, 125, -10, 60, 112, 8, 2.7, 0, 0, 1, .8, .6], // out to the wheels
  [6.4, 900, 160, 0, 124, 10, 6.2, 0, .02, 1.1, .9, .55],
  [6.7, 1500, 260, 0, 134, 9, 9, 0, .03, 1.1, .95, .5],
  [7, 1500, 260, 0, 148, 7, 9.6, 0, .03, 1.1, 1, .5],
];
const track = (keys, t) => { let i = 0;while (i < keys.length - 2 && t > keys[i + 1][0]) i++;return [keys[i], keys[i + 1], clamp((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))]; };
const follow = (keys, t) => { const [a, b, k] = track(keys, t);return mix(a[1], b[1], k); };
// The engine stands still until the key turns it, then never stops again.
const CRANK = [[0, 40], [3.5, 40], [3.64, 300], [4, 1500], [5, 4400], [6, 6900], [6.4, 8900], [7, 24000]], RPM = [[0, 0], [3.5, 0], [3.58, 260], [3.68, 320], [3.76, 1500], [3.9, 850], [7, 900]], GO = 6;
export const crankAt = t => follow(CRANK, t);
const wheelAt = t => t <= GO ? 0 : (crankAt(t) - crankAt(GO)) / RATIOS[0] / FINAL; // degrees
/** the gearbox input stops while the pedal is down */
const inputAt = t => crankAt(Math.min(t, 5)) + (t > GO ? crankAt(t) - crankAt(GO) : 0);
const GROUNDS = [[1, '#38343d'], [4, '#2b2019'], [5, '#2f3c48'], [6, '#1d3560']].map(([n, c]) => [n, new THREE.Color(c)]);
const wash = new THREE.Color(), tone = new THREE.Color(), MATTE = .2;
const matte = k => { const c = tone.copyLinearToSRGB(wash), grey = c.r * .3 + c.g * .59 + c.b * .11;return ['r', 'g', 'b'].map(x => (c[x] + (grey - c[x]) * MATTE) * k); };
const shadeOf = k => '#' + matte(k).map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
function groundAt(t) {
  let i = 0;while (i < GROUNDS.length - 1 && t > GROUNDS[i + 1][0] - .1) i++;
  if (i) wash.copyLinearToSRGB(GROUNDS[i - 1][1]).lerp(tone.copyLinearToSRGB(GROUNDS[i][1]), ease(GROUNDS[i][0] - .1, GROUNDS[i][0] + .1, t)).convertSRGBToLinear();else wash.copy(GROUNDS[0][1]);
}
const COVERS = ['valveCover', 'oilCap', 'plugLeads', 'timingCoverUpper', 'timingCoverLower', 'engineMount', 'crankPulley', 'accessoryBelts', 'psHose', 'timingBelt', 'camPulley', 'crankTimingPulley', 'timingTensioner', 'waterPump', 'balancerBelt', 'balancerAdjuster', 'dipstick', 'psPump', 'alternator', 'plenum', 'intakeDuct', 'throttleBody', 'fuelRail', 'injectors', 'heatShield', 'coolantOutlet', 'distributor', 'oilFilter', 'ignitionCoil', 'iabBody', 'iabButterflies', 'iabShaft', 'iabActuator', 'iabSolenoid', 'iabVacuumTank', 'clutchDisc', 'clutchPressurePlate', 'runners', 'exhaustManifold', 'thermostat'];
const MOVING = new Set(['crankshaft', 'crankFlange', 'pistons', 'rings', 'wristPins', 'rods', 'balancerFront', 'balancerRear', 'flywheel', 'camshaft', 'intakeValves', 'exhaustValves', 'exhaustRockers', 'intakeRockers', 'rockerShafts']);
const HINGE = [1452 - 800, 744]; // the driver's door turns about its front edge

export function createStoryStage(canvas, onChange, {still = false} = {}) {
  const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true, stencil: true, powerPreference: 'high-performance'});
  configureStudioRenderer(renderer);renderer.setClearColor(0, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .04, 90), key = softboxes(renderer, scene);
  const rim = new THREE.DirectionalLight('#ffdcae', 0);rim.position.set(1.6, .9, -2);scene.add(rim);
  const map = new THREE.PointLight('#ffe0b4', 0, 0, 1.6);map.position.set(1.25, .86, -SIDE / 1000);scene.add(map); // the light in the roof
  const fire = new THREE.PointLight('#ff8a3a', 0, .9, 1.6);scene.add(fire);
  const engine = buildEngine({consolidate: true}), {G} = engine;lighten(engine);scene.add(engine.root);
  const ghosts = new Set(engine.GHOST.values());for (const m of ghosts) m.side = THREE.DoubleSide;
  const car = buildCar(), systems = buildSystems();scene.add(car.root, systems.root);
  const solids = buildSolids(g => { const seen = g.visible;g.visible = true;renderer.compile(g, camera, scene);g.visible = seen;onChange?.(); }, car);scene.add(solids.root);
  const ignition = buildKey(), road = buildRoad();solids.root.add(ignition.root);scene.add(road.root);
  const shade = document.createElement('canvas');shade.width = shade.height = 128;
  { const g = shade.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);r.addColorStop(0, 'rgba(16,22,26,.62)');r.addColorStop(.55, 'rgba(16,22,26,.36)');r.addColorStop(1, 'rgba(16,22,26,0)');g.fillStyle = r;g.fillRect(0, 0, 128, 128); }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.7), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(shade), transparent: true, depthWrite: false, toneMapped: false}));
  ground.rotation.x = -Math.PI / 2;ground.position.set(1.55, ROAD_Y / 1000, -SIDE / 1000);ground.renderOrder = 1;scene.add(ground);

  const size = {w: 1, h: 1};let sharp = 1, frames = null;
  const relax = () => { if (sharp < .7) return false;sharp -= .2;resize(size.w, size.h);return true; };
  function resize(w, h) { size.w = w;size.h = h;renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * sharp);renderer.setSize(w, h, false);car.setSize(w, h);systems.setSize(w, h); }
  const freeAt = t => { if (!frames) return null;const i = Math.max(0, Math.min(frames.length - 1, Math.floor(t + .12))), was = frames[Math.max(0, i - 1)], k = ease(i - .12, i + .1, t);return frames[i].map((x, j) => mix(was[j], x, k)); };
  const target = new THREE.Vector3(), point = new THREE.Vector3(), hidden = new Set(COVERS), block = new Set(Object.keys(G).filter(id => !MOVING.has(id) && !hidden.has(id))), none = new Set();
  const hoses = engine.root.children.filter(g => !g.userData.part);

  // Parts that were out of sight only learn their height once they show, so a jump is set twice.
  let was = -9;
  const pose = t => { const jump = Math.abs(t - was) > .2;was = t;if (jump) set(t);return set(t); };
  function set(t) {
    const portrait = size.w / size.h < .9, aspect = size.w / size.h, [a, b, k0] = track(CAMERA, t), k = k0 * k0 * (3 - 2 * k0), v = a.map((x, i) => mix(x, b[i], k));
    const free = portrait ? freeAt(t) : null, room = free ? free[1] - free[0] : 1, seat = ease(2.42, 2.66, t) * (1 - ease(3.92, 4.06, t));
    const far = Math.exp(mix(Math.log(a[6]), Math.log(b[6]), k)) * Math.max(1, v[9] / aspect) * (portrait ? v[10] * Math.min(2.4, Math.max(1, free ? v[11] * size.w / room : 1)) : 1);
    const dist = mix(far, Math.min(far, v[6] * 1.08), seat), az = v[4] * Math.PI / 180, el = v[5] * Math.PI / 180;
    target.set(v[1], v[2], v[3] - SIDE).multiplyScalar(.001);
    camera.position.set(target.x + dist * Math.sin(az) * Math.cos(el), target.y + dist * Math.sin(el), target.z + dist * Math.cos(az) * Math.cos(el));camera.lookAt(target);camera.aspect = aspect;camera.near = seat > .5 ? .012 : .04;camera.far = seat > .5 ? 14 : 90;
    camera.setViewOffset(size.w, size.h, -(portrait ? 0 : v[7]) * size.w, -(free ? (free[0] + free[1]) / 2 / size.h - .5 : portrait ? v[8] * .7 : v[8]) * size.h, size.w, size.h);
    camera.fov = 360 / Math.PI * Math.atan(Math.tan(mix(15, 29, seat) * Math.PI / 180) * Math.min(1.9, far / dist));camera.updateProjectionMatrix();

    const dark = ease(1.96, 2.2, t);groundAt(t);backdrop.value.setRGB(...matte(1));
    const contact = ease(3.3, 3.4, t); // the first turn of the key: the dash lights up
    scene.environmentIntensity = mix(mix(.95, .72, dark), mix(.42, 1.05, contact), seat) * (1 - .4 * ease(6, 6.3, t));key.intensity = mix(2.1, 1.4, dark) * (1 - .35 * ease(6, 6.3, t));rim.intensity = dark * 2.4;renderer.toneMappingExposure = mix(1.05, 1, dark);
    map.intensity = seat * mix(.5, 1.4, contact);

    const th = crankAt(t), rpm = follow(RPM, t), go = ease(GO, 6.2, t);
    const paint = ease(.55, .92, t) * (1 - ease(2.12, 2.42, t)), closing = ease(6.3, 6.6, t), shell = Math.max(paint, closing), door = ease(1.6, 1.96, t) * (t < 3 ? 1 : 0), opened = door > 0 && t < 3;
    const cabin = t < 3 ? ease(1.58, 1.62, t) : 1 - ease(3.92, 4.2, t), shut = shell >= 1 && !opened;
    const lever = ease(5.24, 5.36, t), slot = {1: ease(5.32, 5.4, t)}, box = ease(4.96, 5.14, t), wheel = wheelAt(t) * Math.PI / 180;
    const made = solids.update({shut, open: opened ? 1e-6 : 0,
      plain: {body: shell, lamps: shell, cabin, lining: ease(2.5, 2.64, t) * (1 - ease(3.92, 4.05, t))},
      gauges: {rpm, mph: 0}, lamps: Math.max(seat * contact, ease(6.4, 6.6, t)), fans: 0,
      box: {made: box, closed: 0, controls: t > 4.97 && t < 6.6, apart: 0, slot, glow: lever * (1 - ease(6.2, 6.4, t)), input: inputAt(t), wheel: wheelAt(t)},
      drive: ease(5.94, 6.14, t), steering: Math.max(ease(1.58, 1.62, t) * (t < 4.2 ? 1 - ease(3.92, 4.2, t) : 0), ease(4.96, 5.14, t)), corners: ease(6, 6.2, t), hydraulics: 0,
      wheels: Math.max(shell, ease(5.98, 6.16, t)), off: 0, bump: () => 0, steer: 0, road: 0, roll: wheel});
    // The door swings on its hinge, and the cabin waits behind it.
    const leaf = solids.plain.body.named.doorFL;
    if (leaf) { const q = -1.12 * door, c = Math.cos(q), s = Math.sin(q), [x, z] = HINGE;leaf.rotation.y = q;leaf.position.set(x - (c * x + s * z), 0, z - (-s * x + c * z)); }
    ignition.set(ease(3.26, 3.4, t) * .45 + ease(3.46, 3.56, t) * .55 - ease(3.72, 3.8, t) * .35);ignition.root.visible = cabin > .97 && t > 2;
    const stick = solids.box.lines?.named.gearLever;
    if (stick) setLever(stick, ease(5.2, 5.28, t), lever);

    car.set(mix(mix(1, .56, dark), .3, seat) * (1 - made.body), dark);
    systems.update({on: {}, seen: {}, reveal: {}, seat: 0, night: dark, shell: made.body, solid: {}, crank: th, gear: 1, wheel: wheelAt(t), steer: 0, run: t * 6, bump: () => 0, lamps: 0, speed: 0}, car);systems.root.visible = false;
    engine.root.visible = t > 3.86 && !shut;
    if (engine.root.visible) {
      const glass = ease(4.28, 4.46, t) * (1 - ease(4.96, 5.1, t)), clear = glass > .02;
      for (const m of ghosts) m.opacity = mix(.85, .05, glass);
      engine.setExplode(0);engine.update(th, {hidden: clear ? hidden : none, ghost: clear ? block : none, explode: 0, charge: false});for (const g of hoses) g.visible = !clear;
      const n = firingNow(th), into = (((th % 180) + 180) % 180) / 180, z = engine.anchorOf('pistons').z + (2.5 - n) * -94;
      fire.position.set(0, .2, z / 1000);fire.intensity = glass * 1.1 * Math.exp(-into * 4);
    } else fire.intensity = 0;
    ground.material.opacity = Math.max(1 - dark, closing) * (closing ? .9 : 1);ground.visible = ground.material.opacity > .01;
    road.set(ease(6.02, 6.4, t), wheel * .304);
    { const wide = solids.root.visible && shell > 0 || seat > 0 ? 2.9 : 1.6, c = key.shadow.camera;if (c.right !== wide) { c.left = c.bottom = -wide;c.right = c.top = wide;c.updateProjectionMatrix();key.target.position.set(wide > 2 ? 1.55 : .3, wide > 2 ? .2 : 0, -SIDE / 1000);key.position.set(-1.2, 3, 1.9).add(key.target.position);key.target.updateMatrixWorld(); } }
    renderer.render(scene, camera);
    return {dark, flash: 0, sketch: 0, ground: [1, .6].map(shadeOf), crank: th, firing: firingNow(th), explode: 0, focus: project(1180, 400, 450 - SIDE), gear: 1, steer: 0, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles};
  }
  const project = (x, y, z) => { point.set(x, y, z).multiplyScalar(.001).project(camera);return [(point.x * .5 + .5) * size.w, (-point.y * .5 + .5) * size.h]; };
  /** where the hand goes: on the key, on the lever */
  const anchor = id => id === 'key' ? project(ignition.at.x, ignition.at.y, ignition.at.z - SIDE) : project(1985 - 834, 672 - 330, -SIDE);
  return {prepare: () => solids.ask(['body', 'lamps', 'wheel', 'dash', 'seats', 'lining', 'steering', 'gears', 'bell', 'case', 'release', 'lines', 'drive', 'front', 'rear', 'hydraulics']), solidsReady: () => solids.settled(), bodyReady: () => solids.bodyReady(), pose, resize, anchor, /** the thing the hand takes is already made */ has: id => +!!(id === 'key' ? solids.plain.cabin.groups.length : solids.box.lines), setFrames: f => { frames = f; }, freeAt, relax, renderer, size, solids, engine};
}
export const WARM = [.8, 1.8, 2.8, 3.4, 4.1, 4.6, 5.3, 6.2, 6.8];
export {END};
