// Solid parts on the page: asks the worker for them, puts them in place and moves them.
import * as THREE from 'three';
import workerCode from 'worker:solid-jobs';
import {AXLES, CRANK_H, CRANK_S, SIDE, WHEEL_H} from './car-lines.js';
import {poseAxle} from './solid-corners.js';
import {buildDials, dialAngle} from './dials.js';
import {finishes, rising} from './solid.js';
import {KING_Z, poseDrive, poseSteering} from './solid-drive.js';
import {FINAL_TEETH, TEETH} from './solid-gearbox.js';

const OUTSIDE = ['body', 'lamps', 'wheel']; // what the first section needs, made before anything else
const PARTS = ['gears', 'bell', 'case', 'release', 'lines', 'drive', 'steering', 'front', 'rear', 'hydraulics', 'exhaust', 'fuel', 'cooling', 'climate', 'electric', 'dash', 'seats', 'lining'];
// Systems that simply rise from the road: which parts belong to each, and the heights they rise between.
const PLAIN = {body: {parts: ['body'], low: -.38, high: 1.12}, lamps: {parts: ['lamps'], low: -.12, high: .74}, fuel: {parts: ['exhaust', 'fuel'], low: -.24, high: .56}, cooling: {parts: ['cooling', 'climate'], low: -.12, high: .56}, electric: {parts: ['electric'], low: -.12, high: .74}, cabin: {parts: ['dash', 'seats'], low: -.12, high: .95}, lining: {parts: ['lining'], low: -.06, high: 1.02}};
// How the body comes apart: each panel's way out, in mm (back, up, left).
const AWAY = {bonnet: [-260, 620, 0], cowl: [0, 420, 0], glassfront: [-120, 820, 0], roof: [0, 980, 0], glassrear: [260, 800, 0], boot: [520, 480, 0], tailpanel: [560, 0, 0], bumperF: [-760, 0, 0], grille: [-560, 120, 0], bumperR: [880, 0, 0], lampsF: [-440, 60, 0], lampsR: [700, 60, 0], wipers: [-60, 600, 0], floor: [0, 0, 0], core: [0, 0, 0]};
for (const [q, z] of [['L', 1], ['R', -1]]) Object.assign(AWAY, {['fender' + q]: [-260, 60, 520 * z], ['side' + q]: [160, 80, 420 * z], ['doorF' + q]: [-60, 60, 880 * z], ['doorR' + q]: [100, 60, 880 * z], ['liner' + q]: [0, 0, 240 * z], ['flaps' + q]: [0, 0, 240 * z]});
const LOW = -.36, HIGH = .5; // metres: from the road to above the damper tops

/** 'front': the system being shown, drawn first and marking its pixels; 'back': an earlier one, which never covers those pixels; 'free': no order */
export function stand(mesh, material, place) {
  mesh.userData.casts ??= mesh.castShadow;mesh.castShadow = mesh.userData.casts && place !== 'back';mesh.renderOrder = place === 'front' ? -1 : 0;
  material.stencilWrite = place !== 'free';material.stencilRef = 1;
  material.stencilFunc = place === 'back' ? THREE.NotEqualStencilFunc : THREE.AlwaysStencilFunc;material.stencilZPass = place === 'front' ? THREE.ReplaceStencilOp : THREE.KeepStencilOp;
}
/** split: the explorer's gearbox, whose clutch housing and controls answer on their own; detail: a finer step in mm, for still images */
export function buildSolids(onReady, car, {split = false, detail = 0} = {}) {
  const root = new THREE.Group(), rise = {value: -9}, rollOff = {value: -9}, back = Object.fromEntries(['box', 'corners', 'wheels', 'drive', 'steering', ...Object.keys(PLAIN)].map(id => [id, {value: 0}])), F = finishes(rise, back.corners), W = finishes(rollOff, back.wheels);
  const boxRise = {value: 9}, caseRise = {value: 9}, B = finishes(boxRise, back.box), C = finishes(caseRise, back.box), box = {}, pairs = [];
  const driveRise = {value: 9}, steerRise = {value: 9}, D = finishes(driveRise, back.drive), S = finishes(steerRise, back.steering), chassis = new THREE.Group();chassis.position.z = -SIDE;root.add(chassis);
  const bellRise = split ? {value: 9} : boxRise, lineRise = split ? {value: 9} : steerRise, E = split ? finishes(bellRise, back.box) : B, N = split ? finishes(lineRise, back.box) : S;
  root.scale.setScalar(.001);root.visible = false;
  const corners = [], wheels = [], ready = {}, small = Math.min(innerWidth, innerHeight) < 700, Q = detail || (small ? 5 : 3.2);
  const plain = Object.fromEntries(Object.entries(PLAIN).map(([id, p]) => { const at = {value: 9};return [id, {...p, at, set: finishes(at, back[id]), groups: [], named: {}}]; }));
  let dials = null, hydraulics = null, drive = null, steering = null;
  const unpack = (nodes, set) => {
    const made = [], named = {};
    for (const n of nodes) {
      const g = new THREE.Group();g.name = n.name;g.position.fromArray(n.at);g.quaternion.fromArray(n.turn);g.scale.fromArray(n.size);made.push(g);if (n.name) named[n.name] = g;if (n.parent >= 0) made[n.parent].add(g);
      for (const m of n.meshes) {
        const geo = new THREE.BufferGeometry();for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) geo.setAttribute(k, new THREE.BufferAttribute(m[k], s));geo.setIndex(new THREE.BufferAttribute(m.index, 1));geo.userData.near = m.near;geo.userData.pieces = m.pieces;geo.setDrawRange(0, m.near);
        const mesh = new THREE.Mesh(geo, set[m.finish]);mesh.name = m.finish;mesh.receiveShadow = m.finish !== 'lens';mesh.castShadow = m.finish !== 'lens' && m.finish !== 'glass';g.add(mesh);
      }
    }
    return {group: made[0], named};
  };
  const twin = src => { // same geometry, seen in the mirror
    const group = src.group.clone(true), named = {}, walk = (a, b) => { for (const [k, v] of Object.entries(src.named)) if (v === a) named[k] = b;a.children.forEach((c, i) => walk(c, b.children[i])); };walk(src.group, group);return {group, named};
  };
  const place = (part, axle, side) => { const g = new THREE.Group();g.position.set(axle - CRANK_S, WHEEL_H - CRANK_H, 0);g.scale.z = side;g.add(part.group);chassis.add(g);return part.named; };
  function arrive(id, nodes) {
    if (id === 'front' || id === 'rear') { const i = id === 'front' ? 0 : 1, a = unpack(nodes, F), b = twin(a);corners[i * 2] = place(a, AXLES[i], 1);corners[i * 2 + 1] = place(b, AXLES[i], -1); }
    if (id === 'wheel') { const a = unpack(nodes, W);for (let i = 0; i < 4; i++) { const w = place(i ? twin(a) : a, AXLES[i >> 1], i & 1 ? -1 : 1).wheel;w.scale.x = i & 1 ? -1 : 1;wheels.push(w); } }
    if (id === 'hydraulics') { hydraulics = unpack(nodes, F).group;chassis.add(hydraulics); }
    if (id === 'drive') { const g = new THREE.Group();g.position.set(AXLES[0] - CRANK_S, WHEEL_H - CRANK_H, 0);drive = unpack(nodes, D);g.add(drive.group);chassis.add(g); }
    if (id === 'steering') { steering = unpack(nodes, S);chassis.add(steering.group); }
    if (['gears', 'bell', 'case', 'release', 'lines'].includes(id)) {
      const a = unpack(nodes, id === 'case' ? C : id === 'lines' ? N : id === 'bell' ? E : B);box[id] = a;a.group.visible = false;root.add(a.group);
      if (id === 'gears') for (let i = 1; i <= 5; i++) { const lit = {steel: rising(B.steel.clone(), boxRise, back.box), gear: rising(B.gear.clone(), boxRise, back.box)};pairs.push(Object.values(lit));for (const n of ['m' + i, 'c' + i]) for (const m of a.named[n].children) if (lit[m.name]) m.material = lit[m.name]; }
    }
    for (const p of Object.values(plain)) if (p.parts.includes(id)) { const a = unpack(nodes, p.set);if (small && p !== plain.cabin && p !== plain.body) a.group.traverse(m => { m.castShadow = false; }); // half the work on a phone
      p.groups.push(a.group);Object.assign(p.named, a.named);if (id === 'body' || id === 'lamps') car?.wear(a.group);chassis.add(a.group);if (id === 'dash') a.group.add(dials = buildDials(p.at)); }
    ready[id] = true;places.clear();onReady?.(root, id);
  }
  const asked = new Set();const queue = [], workers = new Set();let failed = false, url = null;
  /** call early: the parts take a second or two to make. `outside`: only the bodywork, or a list of parts */
  function ask(outside = false) {
    const list = (Array.isArray(outside) ? outside : [...OUTSIDE, ...outside ? [] : PARTS]).filter(id => !asked.has(id));if (!list.length || failed) return;
    for (const id of list) asked.add(id);queue.push(...list);
    url ??= URL.createObjectURL(new Blob([workerCode], {type: 'text/javascript'}));
    // Two or three workers share the list, so a phone has each part ready before the reader reaches it.
    const most = Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 2) - 1), workers.size + queue.length);
    while (workers.size < most) {
      const w = new Worker(url), next = () => { const id = queue.shift();if (id) w.postMessage({id, Q});else { w.terminate();workers.delete(w); } };
      workers.add(w);
      w.onmessage = ({data}) => { next();arrive(data.id, data.nodes); };
      w.onerror = e => { failed = true;queue.length = 0;for (const x of workers) x.terminate();workers.clear();onReady?.(root);console.warn('Solid parts unavailable, keeping the drawing.', e.message); };
      next();
    }
  }
  const rootsOf = {box: () => ['gears', 'bell', 'case', 'release'].map(id => box[id]?.group), corners: () => [...corners.map(n => n.body.parent.parent), hydraulics], wheels: () => wheels, drive: () => [drive?.group], steering: () => [steering?.group, box.lines?.group]};
  const places = new Map();
  /** where each system stands: {id: [place, how far back 0..1]}; see `stand` for the places */
  function arrange(s) {
    for (const [id, [place, k]] of Object.entries(s)) {
      back[id].value = k;if (places.get(id) === place) continue;places.set(id, place);
      for (const g of plain[id]?.groups ?? rootsOf[id]()) g?.traverse(m => {
        if (!m.isMesh) return;stand(m, m.material, place);
        const near = m.geometry.userData.near;if (near) { const all = m.geometry.index.count;if (place === 'back') m.geometry.setDrawRange(near, all - near);else m.geometry.setDrawRange(0, near); }
      });
    }
  }
  const lerp = (a, b, k) => a + (b - a) * k;
  /** s: {drive, steering, corners, wheels, hydraulics: 0..1 made; off: 0..1 wheel pulled away; bump(i), steer (steering wheel), road and roll in radians} */
  /** gearbox: made 0..1, closed 0..1 (outer housing on), apart 0..1 (clutch pulled open), slot[g] 0..1 gear engaged, input and wheel in degrees */
  function gearbox(s) {
    const all = ['gears', 'bell', 'case', 'release', 'lines'].every(id => ready[id]), made = all ? s.made : 0;
    if (!all) return 0;
    const open = s.closed < .999;
    box.gears.group.visible = made > .001 && open;box.bell.group.visible = made > .001;box.case.group.visible = s.closed > .001;box.lines.group.visible = s.controls;
    box.release.group.visible = s.apart > .01 || s.made > .001 && open;box.release.group.position.z = -300 * s.apart;
    boxRise.value = s.apart > .01 || made >= 1 ? 9 : lerp(-.2, .26, made);caseRise.value = s.closed >= 1 ? 9 : lerp(-.2, .6, Math.min(1, s.closed * 1.6));
    box.case.group.position.z = -230 * (1 - s.closed) ** 2;
    if (box.gears.group.visible) {
      const n = box.gears.named, input = s.input * Math.PI / 180, counter = -s.wheel * Math.PI / 180 * FINAL_TEETH[1] / FINAL_TEETH[0];
      n.main.rotation.z = input;n.counter.rotation.z = counter;n.diff.rotation.z = -counter * FINAL_TEETH[0] / FINAL_TEETH[1];
      TEETH.forEach(([a, b], i) => { const loose = i < 2, on = s.slot[i + 1] * s.glow;n['m' + (i + 1)].rotation.z = loose ? input : -counter * b / a;n['c' + (i + 1)].rotation.z = loose ? -input * a / b : counter;for (const m of pairs[i]) { m.emissive.setRGB(.62, .01, .02);m.emissiveIntensity = on; } });
      const go = (sleeve, fork, z) => { n[sleeve].position.z = n[fork].position.z = z; };
      go('s12', 'f12', 7 * (s.slot[1] - s.slot[2]));go('s34', 'f34', 7 * (s.slot[3] - s.slot[4]));go('s5', 'f5', 7 * s.slot[5]);
      n.s12.rotation.z = counter;n.s34.rotation.z = n.s5.rotation.z = input;
    }
    return made;
  }
  function update(s) {
    const c = ready.front && ready.rear ? s.corners : 0, h = ready.hydraulics ? s.hydraulics : 0;
    const d = drive ? s.drive : 0, st = steering ? s.steering : 0;
    const rest = {};for (const [id, p] of Object.entries(plain)) { const k = rest[id] = p.parts.every(x => ready[x]) ? s.plain[id] ?? 0 : 0;p.at.value = k >= 1 ? 9 : lerp(p.low, p.high, k);for (const q of p.groups) q.visible = k > .001; }
    for (const f of ['fanR', 'fanC']) if (plain.cooling.named[f]) plain.cooling.named[f].rotation.x = s.fans;
    { const L = plain.lamps.set;L.bulb.emissiveIntensity = 3 * s.lamps;L.redLens.emissiveIntensity = 1.5 * s.lamps;L.amber.emissiveIntensity = .9 * s.lamps; }
    if (rest.body) for (const p of [plain.body, plain.lamps]) for (const [id, way] of Object.entries(AWAY)) p.named[id]?.position.fromArray(way).multiplyScalar(s.open);
    else if (rest.lamps) for (const g of Object.values(plain.lamps.named)) g.position.setScalar(0);
    if (rest.body && plain.body.named.core) plain.body.named.core.visible = !(rest.cabin && s.open > 0); // stand-in for the cabin until the real one shows
    if (dials && rest.cabin) { // gauges and their lighting
      const n = plain.cabin.named, L = plain.cabin.set;n.rpm.rotation.x = dialAngle('rpm', s.gauges.rpm);n.mph.rotation.x = dialAngle('mph', s.gauges.mph);n.fuel.rotation.x = -1.2;n.temp.rotation.x = 1.7;
      dials.material.emissiveIntensity = .12 + .75 * s.lamps;L.glow.emissiveIntensity = 1.1 * s.lamps;L.screen.emissiveIntensity = .4 + .8 * s.lamps;L.needle.emissiveIntensity = .3 + .9 * s.lamps;
    }
    const g = gearbox(s.box);
    // Behind the closed bodywork there is nothing to see, so it is not drawn.
    if (s.shut) { for (const x of ['gears', 'bell', 'case', 'release', 'lines']) if (box[x]) box[x].group.visible = false;for (const id of ['fuel', 'cooling', 'electric', 'cabin']) for (const q of plain[id].groups) q.visible = false; }
    root.visible = Math.max(...Object.values(rest), c, s.wheels, g, s.box.apart, d, st) > .001;if (!root.visible) return {corners: c, hydraulics: h, gearbox: g, drive: d, steering: st, ...rest};
    rise.value = c >= 1 ? 9 : lerp(LOW, HIGH, c);rollOff.value = s.wheels >= 1 ? 9 : lerp(LOW, .02, s.wheels);
    if (drive && (drive.group.visible = d > .001 && !s.shut)) { driveRise.value = d >= 1 ? 9 : lerp(-.12, .1, d);poseDrive(drive.named, s.bump, s.road, s.roll); }
    if (steering && (steering.group.visible = st > .001 && !s.shut)) { steerRise.value = st >= 1 ? 9 : lerp(-.12, .82, st);poseSteering(steering.named, s.steer, s.road, s.bump); }
    if (hydraulics) hydraulics.visible = h > .001 && !s.shut;
    corners.forEach((n, i) => { const g = n.body.parent.parent;g.visible = c > .001;if (g.visible) poseAxle(i < 2, n, s.bump(i), (i < 2 ? s.road : 0) * (i & 1 ? -1 : 1), s.roll); });
    wheels.forEach((w, i) => { w.visible = s.wheels > .001;const a = i < 2 ? s.road * (i & 1 ? -1 : 1) : 0;w.position.z = KING_Z + 88 * Math.cos(a) + s.off * 230;w.position.x = 88 * Math.sin(a);w.rotation.y = a;w.rotation.order = 'YXZ';w.position.y = s.bump(i);w.rotation.z = s.roll; });
    return {corners: c, hydraulics: h, gearbox: g, drive: d, steering: st, ...rest};
  }
  const sets = {box: B, bell: E, case: C, lines: N, corners: F, wheels: W, drive: D, steering: S}, rises = {box: boxRise, bell: bellRise, case: caseRise, lines: lineRise, corners: rise, wheels: rollOff, drive: driveRise, steering: steerRise};
  for (const [id, p] of Object.entries(plain)) { sets[id] = p.set;rises[id] = p.at; }
  return {sets, rises, box, corners, wheels, plain, get drive() { return drive; }, get steering() { return steering; }, get hydraulics() { return hydraulics; }, get failed() { return failed; }, root, ask, arrange, bodyReady: () => failed || !!(ready.body && ready.lamps), settled: () => failed || [...asked].every(id => ready[id]), update, ready};
}
