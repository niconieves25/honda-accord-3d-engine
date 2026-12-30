// The whole Accord in 3D: one scene that shows the car, opens any of its systems and takes them apart.
// Every part is the one the landing uses. A system's parts are made the first time it is needed.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {buildEngine} from '../src/engine.js';
import {CYL} from '../src/kin.js';
import {configureStudioRenderer} from '../src/studio.js';
import {VIEWS} from '../src/views.js';
import {PARTS} from '../src/parts.js';
import {buildCar, ROAD_Y, SIDE} from '../landing/car-lines.js';
import {FINAL, RATIOS, STEER} from '../landing/car-systems.js';
import {lighten} from '../landing/lighten.js';
import {rising} from '../landing/solid.js';
import {buildSolids} from '../landing/solids.js';
import {softboxes} from '../landing/softboxes.js';
import {NODE, SPREAD} from './gearbox-pieces.js';
import {COVER, ID, OWNER, SHEET} from './pieces/index.js';
import {IDS, SYSTEMS} from './systems.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = x => Math.min(1, Math.max(0, x)), smooth = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
const KEYS = ['body', 'lamps', 'wheels', 'corners', 'hydraulics', 'drive', 'steering', 'fuel', 'cooling', 'electric', 'cabin', 'lining', 'box', 'bell', 'case', 'lines', 'clutch', 'engine'];
const JOB_OF = {gears: 'box', release: 'box', bell: 'bell', case: 'case', lines: 'lines', front: 'corners', rear: 'corners', wheel: 'wheels', exhaust: 'fuel', climate: 'cooling', dash: 'cabin', seats: 'cabin'};
const SYSTEM_OF = {box: 'clutch', bell: 'clutch', case: 'clutch', lines: 'clutch', clutch: 'clutch', corners: 'suspension', hydraulics: 'brakes', lamps: 'electric', wheels: 'body', lining: 'cabin'};
const LINING = new Set(['doorTrim', 'pillars', 'headliner', 'visors', 'mirrorIn', 'mapLight', 'handles']);
const CLUTCH = ['flywheel', 'clutchDisc', 'clutchPressurePlate'], EVERY = [...new Set(IDS.flatMap(id => SYSTEMS[id].jobs)), 'lining'];
// The car taken apart: how far each system leaves its place, in mm (back, up, left). The body panels have their own ways out.
const LEAVE = {engine: [-160, 640, 0], box: [-160, 640, -420], bell: [-160, 640, -420], case: [-160, 640, -420], lines: [260, 900, 0], drive: [-200, -420, 0], corners: [0, 0, 460], hydraulics: [0, 330, 0], steering: [340, 760, 0], fuel: [0, -640, 0], cooling: [-880, 40, 0], electric: [0, 420, 0], cabin: [420, 780, 0]};
const BODY_BOX = new THREE.Box3(V(-.86, -.33, -1.0), V(3.9, 1.08, .74)), APART_BOX = new THREE.Box3(V(-1.9, -.95, -2.1), V(5.1, 2.5, 1.85));
const LOWER = new Set(['crankshaft', 'crankFlange', 'pistons', 'rings', 'wristPins', 'rods', 'balancerFront', 'balancerRear', 'flywheel']), none = new Set(), PART_IDS = PARTS.map(p => p.id);
const HIDE = {cut: new Set(VIEWS.cutaway.hidden), inside: new Set(PART_IDS.filter(id => !LOWER.has(id)))}, others = Object.fromEntries(PART_IDS.map(id => [id, new Set(PART_IDS.filter(x => x !== id))]));
// Engine: target (mm), azimuth, elevation, distance (m), width it needs as an aspect ratio
const LOOK = {full: [[0, 130, 0], -50, 20, 1.95, 1.05], cut: [[0, 172, CYL[0].z], 8, 9, 1.55, .9], inside: [[0, 85, 0], 42, 15, 1.4, 1.05], apart: [[0, 130, 0], 48, 20, 3.4, 1.05]};

export function createStage(canvas, state, {still, onPick, onFrame, onBusy}) {
  const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true, stencil: true, powerPreference: 'high-performance'});
  const phone = matchMedia('(pointer: coarse)').matches;
  configureStudioRenderer(renderer);if (phone) renderer.shadowMap.enabled = false; // half the drawing on a phone
  renderer.setClearColor(0, 0);renderer.localClippingEnabled = true;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .04, 60), key = softboxes(renderer, scene);
  const rim = new THREE.DirectionalLight('#ffdcae', 0);rim.position.set(1.6, .9, -2);scene.add(rim);
  const cut = new THREE.Plane(V(0, 0, -1), 99), shellCut = new THREE.Plane(V(1, 0, 0), 99);renderer.clippingPlanes = [cut];

  // ---- finishes: both faces, a red section where a solid is cut, and an x-ray for whatever stands around a chosen piece
  const section = {value: 0}, RED = new THREE.Color('#a01530'), dressed = new WeakSet();
  const THIN = new Set(['paint', 'glass', 'lens', 'mirror', 'fabric', 'weave', 'ceiling', 'trim', 'panel', 'lining2', 'carpet', 'mat', 'dark']);
  function dress(m, name) {
    if (dressed.has(m)) return m;dressed.add(m);m.side = THREE.DoubleSide;m.shadowSide = THREE.DoubleSide;
    if (THIN.has(name)) return m;
    const before = m.onBeforeCompile, k = m.customProgramCacheKey?.() ?? '';
    m.onBeforeCompile = (s, r) => { before.call(m, s, r);s.uniforms.uSection = section;s.uniforms.uRed = {value: RED};s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSection;uniform vec3 uRed;').replace('#include <opaque_fragment>', 'if (!gl_FrontFacing) outgoingLight = mix(outgoingLight, uRed, uSection);\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => k + 'section';return m;
  }
  const thin = {value: 1}, xrayInk = {value: new THREE.Color('#fbf3e9')}, xrayOf = new Map();
  function xray(rise) {
    if (xrayOf.has(rise)) return xrayOf.get(rise);
    const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: {ink: xrayInk, uRise: rise, uThin: thin},
      vertexShader: 'varying vec3 n, e;varying float h;void main() { vec4 w = modelMatrix * vec4(position, 1.);h = w.y;vec4 p = viewMatrix * w;e = -p.xyz;n = normalMatrix * normal;gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform vec3 ink;uniform float uRise, uThin;varying vec3 n, e;varying float h;void main() { if (h > uRise) discard;float a = 1. - abs(dot(normalize(n), normalize(e)));gl_FragColor = vec4(ink, (.025 + .3 * a * a * a) * uThin);\n#include <colorspace_fragment>\n}'});
    xrayOf.set(rise, m);return m;
  }

  // ---- parts
  const car = buildCar();scene.add(car.root);
  const meshes = [], pieces = [], ready = new Set(), nodes = {};
  const solids = buildSolids(arrived, car, {split: true});scene.add(solids.root);
  const level = Object.fromEntries(KEYS.map(k => [k, 0])), rises = {...solids.rises, clutch: {value: 9}, engine: {value: 9}, hydraulics: solids.rises.corners};
  const groupsOf = k => (k === 'box' ? [solids.box.gears?.group, solids.box.release?.group] : k in solids.box ? [solids.box[k].group] : k === 'corners' ? solids.corners.map(n => n.body.parent.parent) : k === 'wheels' ? solids.wheels.map(w => w.parent.parent) : k === 'drive' ? [solids.drive?.group] : k === 'steering' ? [solids.steering?.group] : k === 'hydraulics' ? [solids.hydraulics] : k === 'engine' ? [engine?.root] : k === 'clutch' ? [clutch] : solids.plain[k]?.groups ?? []).filter(Boolean);
  let engine = null, clutch = null, loose = [], ghosts = [];
  const list = (group, k) => group.traverse(m => {
    if (!m.isMesh || m.userData.fx) return;
    let piece = null;if (SYSTEM_OF[k] === 'clutch') for (let o = m; o && !piece; o = o.parent) piece = NODE[o.name] ?? null;
    if (m.geometry.userData.pieces || !['engine', 'clutch'].includes(k)) m.userData.ranges = rangesOf(m, k);
    m.userData.set = k;m.userData.piece = k === 'engine' ? m.userData.part : piece;m.userData.own = m.material;m.userData.shade = m.castShadow;
    if (k !== 'engine') { dress(m.material, m.name);const near = m.geometry.userData.near;if (near) m.userData.far = [near, m.geometry.index.count - near]; }
    if (k !== 'engine' || m.userData.part) meshes.push(m);
  });
  /** the pieces inside one mesh: [piece, first index, how many, box] */
  function rangesOf(m, k) {
    if (SYSTEM_OF[k] === 'clutch') return null;
    let panel = '';for (let o = m; o && !panel; o = o.parent) panel = ID[o.name] ?? '';
    if (!m.geometry.userData.pieces) { m.geometry.computeBoundingBox();const {min, max} = m.geometry.boundingBox;return [[k === 'cabin' ? 'gauges' : panel, 0, (m.geometry.index ?? m.geometry.attributes.position).count, ...min.toArray(), ...max.toArray()]]; }
    return m.geometry.userData.pieces.map(([name, ...rest]) => [ID[name] ?? (name || panel), ...rest]);
  }
  // Loose pieces: the same vertices drawn one piece at a time. They exist only for a system that is being taken apart,
  // seen inside, or has a piece chosen; the rest of the time a whole system is a handful of meshes.
  const cutUp = new WeakMap(), MIDDLE = -SIDE / 1000, box = new THREE.Box3();
  function piecesOf(m) {
    if (m.userData.split) return m.userData.split;
    m.updateWorldMatrix(true, false);
    let made = cutUp.get(m.geometry);
    if (!made) cutUp.set(m.geometry, made = m.userData.ranges.flatMap(([id, first, count, ...b]) => {
      const make = (index, from, n, bounds) => { const g = new THREE.BufferGeometry();for (const [k, a] of Object.entries(m.geometry.attributes)) g.setAttribute(k, a);g.setIndex(index);g.setDrawRange(from, n);g.boundingBox = bounds;g.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());return {id, g}; };
      const whole = new THREE.Box3(V(...b.slice(0, 3)), V(...b.slice(3)));
      return SHEET[id]?.away[2] && m.geometry.index ? halves(m, first, count, whole, make) : [make(m.geometry.index, first, count, whole)];
    }));
    return m.userData.split = made.map(({id, g}) => {
      const p = new THREE.Mesh(g, m.userData.own);p.name = m.name;p.receiveShadow = m.receiveShadow;p.visible = false;p.position.copy(m.position);p.quaternion.copy(m.quaternion);p.scale.copy(m.scale);
      box.copy(g.boundingBox).applyMatrix4(m.matrixWorld);
      p.userData = {from: m, home: m.position.clone(), set: m.userData.set, piece: id, own: m.userData.own, shade: m.userData.shade, side: box.min.z + box.max.z > 2 * MIDDLE ? 1 : -1};
      m.parent.add(p);pieces.push(p);return p;
    });
  }
  /** a piece that is on both sides of the car becomes two, so each can leave on its own side */
  function halves(m, first, count, whole, make) {
    box.copy(whole).applyMatrix4(m.matrixWorld);if (box.min.z > MIDDLE - .06 || box.max.z < MIDDLE + .06) return [make(m.geometry.index, first, count, whole)];
    const at = m.geometry.attributes.position, index = m.geometry.index, sides = [[], []], bounds = [new THREE.Box3(), new THREE.Box3()], p = V(0, 0, 0);
    for (let i = first; i < first + count; i += 3) {
      const t = [0, 1, 2].map(j => index.getX(i + j)), z = p.fromBufferAttribute(at, t[0]).applyMatrix4(m.matrixWorld).z - MIDDLE;
      if (Math.abs(z) < .05) return [make(index, first, count, whole)];
      const s = z > 0 ? 0 : 1;sides[s].push(...t);for (const j of t) bounds[s].expandByPoint(p.fromBufferAttribute(at, j));
    }
    return sides.flatMap((list, s) => list.length ? [make(new THREE.BufferAttribute(new index.array.constructor(list), 1), 0, list.length, bounds[s])] : []);
  }
  const wayOf = p => { const [x, y, z] = SHEET[p.userData.piece]?.away ?? [0, 0, 0];return V(x, y, z * p.userData.side).multiplyScalar(.001); };
  const looseIn = k => meshes.filter(m => m.userData.set === k && m.userData.ranges).flatMap(piecesOf);
  /** moves every loose piece along its way out, whatever its parent is doing */
  const inverse = new THREE.Matrix3(), turned = new Map();
  function spreadPieces(a) {
    turned.clear();
    for (const p of pieces) {
      if (!p.visible) continue;p.position.copy(p.userData.home);if (a <= 0) continue;
      let m = turned.get(p.parent);if (!m) { p.parent.updateWorldMatrix(true, false);turned.set(p.parent, m = inverse.clone().setFromMatrix4(p.parent.matrixWorld).invert()); }
      p.position.add(wayOf(p).multiplyScalar(a).applyMatrix3(m));
    }
  }
  function arrived(root, job) {
    if (!job) return;const k = JOB_OF[job] ?? job;
    const groups = job === 'gears' || job === 'release' ? [solids.box[job].group] : job === 'front' ? groupsOf('corners').slice(0, 2) : job === 'rear' ? groupsOf('corners').slice(-2) : solids.plain[k] ? solids.plain[k].groups.slice(-1) : groupsOf(k);
    for (const g of groups) { list(g, k);g.traverse(o => { if (NODE[o.name]) nodes[o.name] = o; }); }
    if (job === 'case') for (const m of Object.values(solids.sets.case)) m.clippingPlanes = [shellCut];if (job === 'bell') for (const m of Object.values(solids.sets.bell)) m.clippingPlanes = [shellCut];
    if (nodes.diff === undefined && job === 'gears') nodes.diff = solids.box.gears.named.diff;
    ready.add(job);show.dirty = true;measured.clear();paint();wake();
  }
  function needEngine() {
    if (engine) return;
    engine = buildEngine({consolidate: true});lighten(engine);
    clutch = new THREE.Group();clutch.scale.setScalar(.001);
    for (const id of CLUTCH) { const g = engine.G[id].clone(true);g.name = id;nodes[id] = g;clutch.add(g); }
    const own = new Map();clutch.traverse(m => { if (m.isMesh) { const was = m.material;m.userData = {...m.userData, mat0: null};if (!own.has(was)) own.set(was, dress(rising(was.clone(), rises.clutch, {value: 0})));m.material = own.get(was); } });
    ghosts = [...engine.GHOST.values()];for (const m of ghosts) { m.opacity = .13;m.side = THREE.DoubleSide;rising(m, rises.engine, {value: 0}); }
    const seen = new Set();engine.root.traverse(m => { if (m.isMesh) seen.add(m.userData.mat0 ?? m.material); });for (const m of seen) { if (!m.isMeshStandardMaterial) continue;rising(m, rises.engine, {value: 0});dress(m); }
    loose = engine.root.children.filter(g => !g.userData.part);scene.add(engine.root, clutch);list(engine.root, 'engine');list(clutch, 'clutch');measured.clear();
  }
  const have = k => k === 'engine' || k === 'clutch' ? !!engine : EVERY.filter(j => (JOB_OF[j] ?? j) === k).every(j => ready.has(j));

  // ---- what should be on screen for the current state
  const show = {dirty: true, sets: {}, xray: new Set(), split: new Set(), detail: null}, piecewise = s => s && s !== 'engine' && s !== 'clutch';
  function plan() {
    const {system, view, part, hint} = state, sets = {}, on = (...ks) => { for (const k of ks) sets[k] = 1; };
    let xs = new Set();
    if (system) { on(...SYSTEMS[system].sets);if (system === 'clutch' && view === 'inside') xs = new Set(['bell', 'case']);if (system === 'body' && view === 'inside') { delete sets.body;delete sets.lamps; } if (system === 'body' && view === 'apart') on('cabin');
      if (system === 'electric' && view === 'inside') { on('body');xs = new Set(['body']); } if (system === 'cabin' && (view === 'apart' || LINING.has(part))) on('lining'); }
    else if (hint) { on('body', 'lamps', 'wheels', ...SYSTEMS[hint].sets);if (hint !== 'body') { const mine = new Set(SYSTEMS[hint].sets);xs = new Set(['body', 'lamps', 'wheels'].filter(k => !mine.has(k))); } }
    else if (view === 'full') on('body', 'lamps', 'wheels');
    else { on(...KEYS.filter(k => k !== 'clutch' && !(view === 'inside' && ['body', 'lamps', 'wheels', 'lining'].includes(k)) && !(view === 'apart' && k === 'lining'))); }
    Object.assign(show, {sets, xray: xs, detail: system, open: view === 'apart' && !hint && (!system || system === 'body') ? 1 : 0, spread: system && system !== 'engine' && system !== 'body' && view === 'apart' ? 1 : 0, explode: system === 'engine' && view === 'apart' ? 1 : 0,
      lines: !hint && view === 'inside' && (!system || system === 'body') ? 1 : 0, cut: view === 'cut' && !part && !hint && system !== 'clutch' ? 1 : 0, shell: view === 'cut' && !part && system === 'clutch' ? 1 : 0, dirty: true});
    const loose = piecewise(system) && (part || system !== 'body' && (view === 'apart' || view === 'inside')) ? Object.keys(sets).filter(k => !xs.has(k)) : [];
    show.split = new Set([...loose, ...now.spread > 0 ? show.split : []]);
    const jobs = system ? SYSTEMS[system].jobs : hint ? [...SYSTEMS.body.jobs, ...SYSTEMS[hint].jobs] : view === 'full' ? SYSTEMS.body.jobs : EVERY;
    solids.ask([...jobs, ...system === 'body' && view === 'apart' ? ['dash', 'seats'] : [], ...sets.lining ? ['lining'] : [], ...system === 'electric' && sets.body ? ['body'] : []]);
    if (sets.engine || sets.clutch) needSoon();
    // The section slides along one axis: across the car, or through whatever has been opened.
    const axis = !system ? [V(0, 0, -1), CYL[2].z + .5] : system === 'engine' ? [V(0, 0, -1), CYL[0].z + .5] : ['drive', 'cooling'].includes(system) ? [V(0, 0, 0), 0] : [V(0, 0, -1), -SIDE + ({steering: 370, suspension: 560, brakes: 560}[system] ?? 0)]; // through the column, or through the left strut
    if (axis[0].lengthSq() === 0) axis.splice(0, 2, system === 'drive' ? V(0, -1, 0) : V(0, 0, -1), system === 'drive' ? -26 : -SIDE);
    if (now.cut < .001 || !cut.normal.equals(axis[0])) { now.cut = show.cut && now.cut > .001 ? now.cut : Math.min(now.cut, .001);cut.normal.copy(axis[0]); }
    show.at = axis[1] / 1000;show.far = system === 'engine' ? .4 : 1.1;
  }
  let engineSoon = 0;
  function needSoon() { if (engine || engineSoon) return;engineSoon = setTimeout(() => { needEngine();show.dirty = true;paint();if (state.system === 'engine' || state.system === 'clutch') aim(false);wake(); }, 60); }

  /** swaps finishes: a chosen piece keeps its own, its neighbours turn to x-ray */
  function paint() {
    const {system, part} = state;thin.value = system === 'clutch' && part ? .42 : part ? .6 : 1; // many layers over each other, so each is fainter
    for (const m of meshes) {
      const k = m.userData.set;if (k === 'engine') continue;
      const clear = system === 'clutch' && part ? m.userData.piece !== part : show.xray.has(k);
      m.material = clear ? xray(rises[k]) : m.userData.own;m.castShadow = m.userData.shade && !clear;m.renderOrder = clear ? 5 : 0;
      const parted = m.userData.ranges && show.split.has(k);m.visible = !parted;if (parted) piecesOf(m);
      if (m.userData.far) { const close = system || k === 'body' || k === 'lamps' || k === 'wheels' && !phone;if (close) m.geometry.setDrawRange(0, m.userData.far[0]);else m.geometry.setDrawRange(...m.userData.far); }
    }
    const cover = state.view === 'inside' ? COVER[system] : null;
    for (const p of pieces) {
      const {set: k, piece: id, own, shade} = p.userData;p.visible = show.split.has(k) && !(show.spread && !part && OWNER[id] !== system);if (!p.visible) continue;
      const clear = part ? id !== part : cover ? cover.has(id) || system === 'brakes' && OWNER[id] !== 'brakes' || system === 'electric' && p.name === 'lens' : false;
      p.material = clear ? xray(rises[k]) : own;p.castShadow = shade && !clear;p.renderOrder = clear ? 5 : 0;
    }
    show.dirty = false;
  }

  // ---- camera
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, {enablePan: false, enableDamping: !still, dampingFactor: .1, minDistance: .25, maxDistance: 16, rotateSpeed: .7});
  let w = 1, h = 1, fly = null, frame = 0, last = 0;const measured = new Map(), tall = () => w / h < .9;
  /** box around some groups, standing still, in metres */
  function boxOf(id, groups, shift = [0, 0, 0]) {
    if (!measured.has(id)) { // taken back to its place first, in case it has been pulled away
      const b = new THREE.Box3(), away = id.startsWith('n:') ? spreadOf(id.slice(2)).map(x => -x * smooth(now.spread)) : id === 'corners' ? [0, 0, 0] : (LEAVE[id] ?? [0, 0, 0]).map(x => -x * smooth(now.open));
      for (const g of groups) { g.updateWorldMatrix(true, true);b.expandByObject(g); }if (b.isEmpty()) return null;measured.set(id, b.translate(V(...away).multiplyScalar(.001)));
    }
    return measured.get(id).clone().translate(V(...shift).multiplyScalar(.001));
  }
  const spreadOf = n => { const s = SPREAD[n] ?? [0, 0, 0], p = ['r34', 'r5', 'mainNear', 'mainFar'].includes(n) ? 'main' : ['r12', 'counterNear', 'counterFar'].includes(n) ? 'counter' : ['ringGear', 'diffCase', 'bevels', 'diffNear', 'diffFar'].includes(n) ? 'diff' : null, q = p ? SPREAD[p] : [0, 0, 0];return s.map((x, i) => x + q[i]); };
  /** box around the loose pieces a view is about: the open system, or the chosen piece on one side of the car */
  const corner = (b, i) => V(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z);
  let spots = []; // corners of every piece in view, for a closer fit than one box around them all
  const mark = m => { for (const [, , , ...r] of m.userData.ranges) { const b = new THREE.Box3(V(...r.slice(0, 3)), V(...r.slice(3)));for (let i = 0; i < 8; i++) spots.push(corner(b, i).applyMatrix4(m.matrixWorld)); } };
  function pieceBox(part) {
    const b = new THREE.Box3(), a = show.spread, groups = new Map();
    for (const k of show.split) if (show.sets[k]) for (const p of looseIn(k)) {
      const id = p.userData.piece;if (part ? id !== part : OWNER[id] !== state.system) continue;
      p.userData.from.updateWorldMatrix(true, false);box.copy(p.geometry.boundingBox).applyMatrix4(p.userData.from.matrixWorld).translate(wayOf(p).multiplyScalar(a));
      if (!part) { b.union(box);for (let i = 0; i < 8; i++) spots.push(corner(box, i)); } else { const key = p.userData.side + ' ' + p.parent.uuid, had = groups.get(key);if (had) had.union(box);else groups.set(key, box.clone()); }
    }
    if (!part) return b;
    const all = [...groups.values()], mid = x => x.min.z + x.max.z, first = all.reduce((x, y) => !x || mid(y) > mid(x) + .02 ? y : x, null);if (!first) return b;
    const reach = first.getSize(V(0, 0, 0)).length() * .6;b.copy(first);for (const x of all) if (x.clone().expandByScalar(reach).intersectsBox(first)) b.union(x);
    return b;
  }
  function frameOf() { // what to fit on screen
    spots = [];const {system, view, part, hint} = state, b = new THREE.Box3(), add = x => { if (x) b.union(x); };
    if (system === 'clutch') { const names = Object.keys(NODE).filter(n => nodes[n] && (part ? NODE[n] === part : !['master', 'clutchPipe', 'gearLever', 'cables'].includes(n)));for (const n of names) add(boxOf('n:' + n, [nodes[n]], show.spread ? spreadOf(n) : [0, 0, 0])); }
    else if (piecewise(system) && (part || show.spread)) add(pieceBox(part));
    else if (system && system !== 'body') { for (const k of SYSTEMS[system].sets) add(boxOf(k, groupsOf(k)));if (now.spread === 0) for (const m of meshes) if (SYSTEMS[system].sets.includes(m.userData.set)) { m.updateWorldMatrix(true, false);if (m.userData.ranges) mark(m); } }
    else if (hint && hint !== 'body') { for (const k of SYSTEMS[hint].sets) add(boxOf(k, groupsOf(k)));if (!b.isEmpty()) b.union(BODY_BOX); }
    return b.isEmpty() ? (view === 'apart' && !hint ? APART_BOX : BODY_BOX).clone() : b;
  }
  function goal(from) {
    const {system, view, part} = state;let target, dir, dist;
    const dirOf = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180;return V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); };
    if (system === 'engine' && engine) {
      const [t, az, el, d, need] = LOOK[view], aspect = w / h;target = V(...t);dir = dirOf(az, el);dist = d * (aspect < .9 ? Math.max(2, need / aspect) : Math.max(1, need * 1.7 / aspect));
      if (part) { engine.setExplode(view === 'apart' ? 1 : 0);target.lerp(engine.anchorOf(part), .45);dist *= .8; }
      return {target: target.multiplyScalar(.001), dir, dist};
    }
    const s = SYSTEMS[system ?? 'body'], sideways = view === 'cut' && system !== 'clutch';
    dir = system === 'clutch' ? view === 'cut' ? dirOf(-100, 16) : view === 'apart' ? dirOf(-66, 24) : dirOf(s.az, s.el) : sideways ? system === 'drive' ? dirOf(-62, 52) : dirOf(system ? -24 : -14, 12) : view === 'apart' && (!system || system === 'body') ? dirOf(-52, 20) : dirOf(system ? s.az - 180 : -56, system === 'cabin' && view !== 'full' ? 38 : s.el);
    if (from) dir = from;
    const b = frameOf(), c = b.getCenter(V(0, 0, 0)), right = V(0, 1, 0).cross(dir).normalize(), up = dir.clone().cross(right), ty = Math.tan(camera.fov * Math.PI / 360), free = tall() ? [.9, .3] : named() ? [.46, .74] : [.62, .78];
    const all = spots.length ? spots : Array.from({length: 8}, (_, i) => corner(b, i)), wide = ty * w / h * free[0], high = ty * free[1];
    for (let n = 0; n < 5; n++) { // back far enough to fit it all, then centre what is seen
      dist = 0;const seen = all.map(p => { const q = p.clone().sub(c), at = [q.dot(right), q.dot(up), q.dot(dir)];dist = Math.max(dist, at[2] + Math.abs(at[0]) / wide, at[2] + Math.abs(at[1]) / high);return at; });
      if (n === 4) break;const mid = i => { const u = seen.map(q => q[i] / (dist - q[2]));return (Math.min(...u) + Math.max(...u)) / 2 * dist; };c.addScaledVector(right, mid(0)).addScaledVector(up, mid(1));
    }
    return {target: c, dir, dist: Math.max(part ? system === 'clutch' ? 1.5 : .9 : .5, dist * (part ? 1.35 : 1))};
  }
  function aim(instant) {
    const offset = camera.position.clone().sub(controls.target);
    // Choosing a piece keeps the direction the person is looking from; a new view has its own.
    const g = goal(state.part && !instant && offset.lengthSq() > .01 ? offset.clone().normalize() : null);if (state.part && !instant && offset.lengthSq() > .01) g.dir = offset.clone().normalize();
    controls.maxDistance = Math.max(4, g.dist * 2);controls.minDistance = Math.min(.4, g.dist * .4);
    const to = {target: g.target, spot: new THREE.Spherical().setFromVector3(g.dir.multiplyScalar(g.dist))};
    if (instant || still) { fly = null;controls.target.copy(to.target);camera.position.setFromSpherical(to.spot).add(to.target);controls.update(); }
    else { const from = new THREE.Spherical().setFromVector3(offset);to.spot.theta = from.theta + Math.atan2(Math.sin(to.spot.theta - from.theta), Math.cos(to.spot.theta - from.theta));fly = {t: 0, from: {target: controls.target.clone(), spot: from}, to}; }
    wake();
  }
  let coarse = 9;
  function resize() {
    w = canvas.clientWidth;h = canvas.clientHeight;renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse, w < 800 ? 1.6 : 2));renderer.setSize(w, h, false);car.setSize(w, h);
    camera.aspect = w / h;camera.setViewOffset(w, h, tall() ? 0 : -.185 * w, tall() ? .225 * h : .01 * h, w, h);wake();
  }

  // ---- ground shadow under the whole car
  const shade = document.createElement('canvas');shade.width = shade.height = 128;
  { const g = shade.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);r.addColorStop(0, 'rgba(16,22,26,.62)');r.addColorStop(.55, 'rgba(16,22,26,.36)');r.addColorStop(1, 'rgba(16,22,26,0)');g.fillStyle = r;g.fillRect(0, 0, 128, 128); }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.7), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(shade), transparent: true, depthWrite: false, toneMapped: false}));
  floor.rotation.x = -Math.PI / 2;floor.position.set(1.55, ROAD_Y / 1000, -SIDE / 1000);scene.add(floor);

  // ---- one frame
  const now = {cut: 0, shell: 0, open: 0, spread: 0, explode: 0, lines: 0, floor: 1}, SPEED = {cut: 1.1, shell: 1.1, open: 1, spread: .9, explode: .9, lines: 1.6, floor: 1.6};
  let th = 0, road = 0, beat = 0, gearNow = 1, moving = false;const slot = {1: 1}, tmp = V(0, 0, 0), bump = i => state.running && state.system === 'suspension' ? 52 * Math.sin(beat * 3.2 + (i >> 1) * 1.4 + (i & 1) * 3.1) : 0;
  const step = (from, to, d) => still || Math.abs(to - from) <= d ? to : from + Math.sign(to - from) * d;
  function pose(dt) {
    moving = false;
    for (const k of KEYS) { const to = show.sets[k] && have(k) ? 1 : 0, was = level[k];level[k] = step(was, to, dt / (to ? .9 : .6));if (level[k] !== was) moving = true; }
    for (const k of Object.keys(now)) { const to = k === 'floor' ? (state.system || state.view === 'apart' && !state.hint ? 0 : 1) : show[k], was = now[k];now[k] = step(was, to, dt * SPEED[k]);if (now[k] !== was) { moving = true;if (k === 'open' && now[k] === to && state.part && !touched) settle = true; } }
    const run = state.running, sys = state.system, open = smooth(now.open);
    if (run) { th += dt * (sys === 'clutch' ? 80 : 120);beat += dt; }
    if (run && sys === 'clutch' && !state.gear) gearNow = Math.floor(beat / 3.2) % 5 + 1;else if (state.gear) gearNow = state.gear;
    for (let g = 1; g <= 5; g++) { const was = slot[g] ?? 0;slot[g] = step(was, g === gearNow ? 1 : 0, dt * 2.5);if (slot[g] !== was) moving = true; }
    if (run) road += dt * (sys === 'clutch' ? 80 / RATIOS[gearNow - 1] / FINAL : 150);
    const steer = run && sys === 'steering' ? Math.sin(beat * .9) * STEER.turns * Math.PI * .92 : 0, roll = road * Math.PI / 180, lit = run && [null, 'electric', 'cabin', 'body'].includes(sys) ? 1 : 0, revs = run ? .5 - .5 * Math.cos(beat * .8) : 0;
    const L = level;
    solids.update({shut: false, open: open * 1.5, plain: {body: L.body, lamps: L.lamps, fuel: L.fuel, cooling: L.cooling, electric: L.electric, cabin: L.cabin, lining: L.lining}, corners: L.corners, wheels: L.wheels, hydraulics: L.hydraulics, drive: L.drive, steering: L.steering, off: open * 3.4, bump, road: steer / STEER.ratio, roll, steer, lamps: lit, fans: beat * 9, gauges: {rpm: 800 + 3600 * revs, mph: 70 * revs},
      box: {made: Math.max(L.box, L.case, L.bell), closed: .999 - .0011, apart: 0, slot, input: th, wheel: road, glow: sys === 'clutch' ? .8 : 0, controls: L.lines > 0}});
    // The gearbox answers here piece by piece, so its four finishes rise on their own.
    const lift = (k, lo, hi) => { rises[k].value = L[k] >= 1 ? 9 : mix(lo, hi, L[k]); }, b = solids.box, a = smooth(now.spread);
    if (b.gears) { b.gears.group.visible = L.box > .001;if (b.release) b.release.group.visible = L.box > .001;lift('box', -.2, .3 + .2 * a); }
    if (b.bell) { b.bell.group.visible = L.bell > .001;lift('bell', -.2, .3); }if (b.case) { b.case.group.visible = L.case > .001;b.case.group.position.set(0, 0, 0);lift('case', -.2, .5); }
    if (b.lines) { b.lines.group.visible = L.lines > .001;lift('lines', -.2, .95); }
    if (clutch) { clutch.visible = L.clutch > .001;lift('clutch', -.2, .3);for (const id of CLUTCH) nodes[id].rotation.z = th * Math.PI / 180; }
    for (const [n, way] of Object.entries(SPREAD)) { const o = nodes[n];if (!o) continue;o.userData.home ??= o.position.clone();const z = /^s\d/.test(n) || /^f\d/.test(n) ? o.position.z : o.userData.home.z;o.position.set(o.userData.home.x + way[0] * a, o.userData.home.y + way[1] * a, z + way[2] * a); }
    if (show.split.size) { spreadPieces(a);if (now.spread === 0 && !show.spread) { const was = show.split.size;plan();if (show.split.size !== was) paint(); } }
    // The car taken apart: every system leaves its place.
    for (const [k, way] of Object.entries(LEAVE)) for (const [i, g] of groupsOf(k).entries()) { if (k === 'engine') { g.position.fromArray(way).multiplyScalar(open * .001);continue; }const home = g.userData.home ??= g.position.clone(), side = k === 'corners' ? Math.sign(g.scale.z) : 1;g.position.set(home.x + way[0] * open, home.y + way[1] * open, home.z + way[2] * open * side); }
    if (engine) {
      const e = smooth(now.explode), id = sys === 'engine' ? state.part : null;engine.root.visible = L.engine > .001;rises.engine.value = L.engine >= 1 ? 9 : mix(-.2, .5 + e, L.engine);
      if (engine.root.visible) {
        engine.setExplode(e);engine.update(th, {explode: e, charge: false, hidden: sys === 'engine' && !id ? HIDE[state.view] ?? none : phone && !sys && state.view !== 'cut' ? LOWER : none, ghost: id ? others[id] : none});
        for (const g of loose) g.visible = e < .02 && (!!id || sys !== 'engine' || state.view === 'full');
      }
    }
    cut.constant = now.cut > 0 ? cutAt(smooth(now.cut)) : 99;shellCut.constant = now.shell > 0 ? mix(.26, .004, smooth(now.shell)) : 99;section.value = now.cut > 0 || now.shell > 0 ? 1 : 0;
    car.set(now.lines * .85, 0);
    floor.material.opacity = now.floor * (now.lines > .5 ? .5 : 1);floor.visible = floor.material.opacity > .01;
    const deep = sys && sys !== 'body' ? 1 : 0;dusk = step(dusk, deep, dt * 1.6);if (dusk !== deep) moving = true;
    scene.environmentIntensity = mix(.95, .8, dusk);key.intensity = mix(2.1, 1.6, dusk);rim.intensity = dusk * 2.4;renderer.toneMappingExposure = 1.05;xrayInk.value.set('#22292d').lerp(PALE, dusk);
    { const wide = sys === 'engine' || sys === 'clutch' ? .95 : 2.9, c = key.shadow.camera;if (c.right !== wide) { c.left = c.bottom = -wide;c.right = c.top = wide;c.updateProjectionMatrix();key.target.position.set(wide > 1 ? 1.55 : 0, wide > 1 ? .2 : 0, wide > 1 ? -SIDE / 1000 : 0);key.position.set(-1.2, 3, 1.9).add(key.target.position);key.target.updateMatrixWorld(); } }
  }
  let settle = false, dusk = 0, slow = 0, waiting = false, touched = false;const PALE = new THREE.Color('#fbf3e9');
  const cutAt = k => { const s = cut.normal.z || cut.normal.y;return mix(show.far, -s * show.at, k); };
  function draw(time) {
    frame = 0;const gap = time - last, dt = Math.min(.05, Math.max(0, gap / 1000));last = time;slow = gap > 40 && gap < 400 ? slow + 1 : 0;
    if (slow > 24 && matchMedia('(pointer: coarse)').matches && renderer.getPixelRatio() > 1) { slow = 0;coarse = 1;resize(); } // a phone that cannot keep up draws fewer pixels
    if (show.dirty) paint();pose(dt);if (settle) { settle = false;aim(false); } // a chosen panel has just come home
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / 1.1);const k = smooth(fly.t), a = fly.from.spot, b = fly.to.spot;controls.target.lerpVectors(fly.from.target, fly.to.target, k);
      camera.position.setFromSpherical(new THREE.Spherical(Math.exp(mix(Math.log(a.radius), Math.log(b.radius), k)), mix(a.phi, b.phi, k), mix(a.theta, b.theta, k))).add(controls.target);if (fly.t === 1) fly = null;
    }
    const moved = controls.update();renderer.render(scene, camera);
    const busy = Object.keys(show.sets).some(k => !have(k)) && !solids.failed;onBusy(busy);
    if (waiting && !busy) { if (!touched) aim(false); } waiting = busy; // now that every part is here, the view can fit them
    onFrame({gear: gearNow, pins: pins()});
    if (state.running || fly || moved || moving) wake();
  }
  /** where each system's name goes on screen, for the views that show several */
  const named = () => !state.system && !state.hint && (state.view === 'inside' || state.view === 'apart') && !tall();
  function pins() {
    if (!named()) return null;
    return IDS.filter(id => id !== 'body' && id !== 'brakes').map(id => { const k = SYSTEMS[id].sets[0], g = groupsOf(k);if (level[k] < .99 || !g.length) return null;const way = (LEAVE[k] ?? [0, 0, 0]).map(x => x * smooth(now.open)), b = boxOf(k, g, way);if (!b) return null;b.getCenter(tmp);if (k === 'corners') tmp.set(.125, .35, -SIDE / 1000 + .74 + .33 * now.open);if (k === 'fuel') tmp.x = 2.6;if (k === 'electric') tmp.set(.1 + way[0] / 1000, .55 + way[1] / 1000, -.6);tmp.project(camera);return [id, (tmp.x * .5 + .5) * w, (-tmp.y * .5 + .5) * h]; }).filter(Boolean);
  }
  function wake() { if (!frame && !document.hidden) { if (performance.now() - last > 200) last = performance.now() - 16;frame = requestAnimationFrame(draw); } }
  document.addEventListener('visibilitychange', wake);controls.addEventListener('start', () => { fly = null;touched = true; });controls.addEventListener('change', wake);

  // ---- touching
  const ray = new THREE.Raycaster();let down = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const seen = m => { if (level[m.userData.set] < .5) return false;for (let o = m; o; o = o.parent) if (!o.visible) return false;return true; };
    const clear = m => m.material.isShaderMaterial, solid = [...meshes, ...pieces].filter(m => seen(m) && !(clear(m) && !state.part && !state.hint));
    const at = (x, y) => { ray.setFromCamera(new THREE.Vector2(x / w * 2 - 1, 1 - y / h * 2), camera);return ray.intersectObjects(solid, false).filter(x => cut.distanceToPoint(x.point) >= 0 && (!['bell', 'case'].includes(x.object.userData.set) || shellCut.distanceToPoint(x.point) >= 0)); };
    // A thumb is wider than a rod: when it lands beside a thin piece, the nearest one around it counts.
    let hits = at(e.offsetX, e.offsetY);if (e.pointerType !== 'mouse') for (const [d, n] of [[8, 6], [16, 8]]) for (let i = 0; i < n && !hits.length; i++) hits = at(e.offsetX + d * Math.cos(i / n * 2 * Math.PI), e.offsetY + d * Math.sin(i / n * 2 * Math.PI));
    const hit = hits.find(x => !clear(x.object)) ?? hits[0];
    if (!hit) return onPick(null, null);const {set, ranges} = hit.object.userData, face = hit.faceIndex * 3, piece = hit.object.userData.piece ?? ranges?.find(([, first, count]) => face >= first && face < first + count)?.[0];
    onPick(OWNER[piece] ?? SYSTEM_OF[set] ?? set, piece);
  });
  canvas.addEventListener('keydown', e => {
    const turn = {ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12]}[e.key], zoom = {'+': .87, '=': .87, '-': 1.15}[e.key];if (!turn && !zoom) return;
    e.preventDefault();fly = null;touched = true;const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    if (turn) { s.theta += turn[0];s.phi = Math.min(3, Math.max(.1, s.phi + turn[1])); } else s.radius = Math.min(controls.maxDistance, Math.max(controls.minDistance, s.radius * zoom));
    camera.position.setFromSpherical(s).add(controls.target);wake();
  });
  addEventListener('resize', () => { resize();aim(true); });
  resize();plan();aim(true);
  return {show(instant) { touched = false;plan();paint();aim(instant);wake(); }, wake, info: () => ({by: (() => { const c = {};for (const m of [...meshes, ...pieces]) { let on = true;for (let o = m; o; o = o.parent) on &&= o.visible;if (!on) continue;const e = c[m.userData.set] ??= [0, 0], n = m.geometry.index?.count ?? m.geometry.attributes.position.count, d = m.geometry.drawRange.count;e[0]++;e[1] += Math.min(n, d) / 3 * (m.isInstancedMesh ? m.count : 1) | 0; }return c; })(), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, idle: !frame, made: ready.size, level: {...level}}), lost: f => canvas.addEventListener('webglcontextlost', f)};
}
