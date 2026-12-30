// Half-shafts with their joints, the intermediate shaft, and the whole steering, as solid parts.
//
// Sources. Parts, order and shape: the 1993 EX 5-speed parts catalogue (driveshaft, power steering gear
// box, tie rod, steering column, steering wheel, hoses). The manual car has two half-shafts of equal
// length and an intermediate shaft on the left with its own bearing (1991 workshop supplement: 478.7 to
// 483.7 mm between the joint faces, 58 mm bearing seat, 38 mm shaft at the bearing).
// APPROXIMATE, because no drawing gives them: joint and shaft diameters, rack stroke, tie-rod length, the
// run of the pipes and hoses, reservoir position. The right shaft is drawn shorter than Honda's, because
// the depth of the gearbox housings is itself estimated.
//
// Half-shafts are written in the frame of the front axle (x back, y up, z outwards); steering in the car's.
import * as THREE from 'three';
import {CRANK_H, CRANK_S} from './car-lines.js';
import {KING_Z} from './solid-corners.js';
import {bar, bellows, bent, block, bolt, boss, both, carve, cast, coil, dish, drum, fuse, Kit, limb, nut, P, plate, rod, spun, thread, turned} from './solid.js';

const TAU = Math.PI * 2, D = Math.PI / 180, X = P(1, 0, 0), Y = P(0, 1, 0), Z = P(0, 0, 1), IN = P(0, 0, -1);
const V = (s, h, z) => P(s - CRANK_S, h - CRANK_H, z), O = P(0, 0, 0);
/** the wheel steers about this line, through both ball joints and the centre of the outer joint */
export {KING_Z};
const INNER = {L: 262, R: 432}, AXLE = V(925, 304, 0);
const node = (parent, name, at = O) => { const g = new THREE.Group();g.name = name;g.position.copy(at);parent.add(g);return g; };
const splines = (r, z0, z1, n = 24, r0 = 0) => { // teeth along z
  const s = new THREE.Shape(), N = n * 4;for (let i = 0; i <= N; i++) { const a = i / N * TAU, q = i % 4 < 2 ? r : r - 1.5;i ? s.lineTo(q * Math.cos(a), q * Math.sin(a)) : s.moveTo(q, 0); }
  if (r0) s.holes.push(new THREE.Path().absarc(0, 0, r0, 0, TAU, true));
  return new THREE.ExtrudeGeometry(s, {depth: z1 - z0, bevelEnabled: false}).translate(0, 0, z0);
};
/** boot clamp with its folded-over tab */
const band = (k, z, r, w = 8) => k.add('steel', turned(P(0, 0, z), Z, [[0, r], [0, r + 1.4], [w, r + 1.4], [w, r]], 48), block(P(0, r + 3, z + w / 2), 14, 4, w, 1));
/** ribbed boot between two radii along z, folds shrinking towards the shaft */
const boot = (z0, z1, r0, r1, n) => { const l = z1 - z0, s = Math.sign(l), L = Math.abs(l), pr = [[0, r0 - 1], [2, r0 + 1], [12, r0 + 1]];for (let i = 0; i < n; i++) { const u = (i + .2) / n, w = (i + .7) / n, r = u => r0 + 5 + (r1 + 3 - r0) * u;pr.push([12 + (L - 26) * u, r(u) - 7], [12 + (L - 26) * w, r(w) + 2]); }pr.push([L - 12, r1 + 1], [L, r1 + 1], [L, r1 - 1]);return spun(P(0, 0, z0), P(0, 0, s), pr, 44, 4); };

/** both half-shafts and the intermediate shaft; `inX`, `shaftX`, `outX` for X = L, R */
export function buildDrive(Q) {
  const root = new THREE.Group(), k = new Kit(), step = Math.min(Q, 2.8);
  for (const s of ['L', 'R']) {
    const side = node(root, 'side' + s);side.scale.z = s === 'L' ? 1 : -1;const zi = INNER[s], face = zi - 53;
    // Inner joint: a tulip with three tracks, tripod and rollers inside, splined end into the gearbox.
    let g = node(node(side, 'in' + s), 'inSpin' + s);const cup = (x, y, z) => { const r = Math.hypot(x, y), a = Math.atan2(y, x);return 43 + 2.6 * Math.cos(3 * a) - r; };
    k.part('cup');k.add('iron', cast(carve(1.5, (x, y, z) => { const u = 3 - cup(x, y, z), v = 3 + Math.max(face - z, z - zi - 32);return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - 3; }, (x, y, z) => Math.max(Math.hypot(x, y) - 21, zi - 30 - z), ...[0, 1, 2].map(i => rod(P(27 * Math.cos(i * TAU / 3), 27 * Math.sin(i * TAU / 3), zi - 20), P(27 * Math.cos(i * TAU / 3), 27 * Math.sin(i * TAU / 3), zi + 60), 13.5))), P(-50, -50, face - 3), P(50, 50, zi + 36), step));
    k.add('steel', turned(P(0, 0, face), IN, [[-1, 30], [2, 30], [6, 20], [16, 20], [16, 14]], 48));if (s === 'R') k.add('steel', splines(14, face - 60, face - 16));else k.add('steel', splines(13, face - 40, face - 14));
    k.part('tripod');k.add('steel', turned(P(0, 0, zi - 10), Z, [[0, 11], [0, 19], [20, 19], [20, 11]], 32));
    for (let i = 0; i < 3; i++) { const d = P(Math.cos(i * TAU / 3), Math.sin(i * TAU / 3), 0);k.add('steel', turned(P(0, 0, zi).addScaledVector(d, 14), d, [[0, 9], [22, 9], [22, 0]], 20)).add('chrome', turned(P(0, 0, zi).addScaledVector(d, 19), d, [[0, 9], [0, 13], [14, 13], [14, 9]], 28)); }
    k.into(g, O);
    // The bar between the joints, with both boots, clamps and, on the left, the rubber-mounted damper.
    g = node(node(side, 'shaft' + s, P(0, 0, zi)), 'shaftSpin' + s);
    const long = s === 'L', zb = zi + (long ? 116 : 96), zo = long ? 566 : 562;
    k.part('halfShaft');k.add('enamel', turned(P(0, 0, zi - 6), Z, [[0, 0], [0, 12], [30, 12], [30, 13.5], [KING_Z - zi - 24, 13.5], [KING_Z - zi - 24, 12], [KING_Z - zi - 4, 12]], 32));
    k.part('bootIn').add('rubber', boot(zi + 22, zb, 44, 15, long ? 5 : 4)).part('bootOut').add('rubber', boot(KING_Z - 8, zo, 43, 15, 4)).part('bands');band(k, zi + 26, 45);band(k, zb - 10, 16, 6);band(k, KING_Z - 18, 44);band(k, zo + 4, 16, 6);
    if (long) { k.part('shaftDamper');k.add('rubber', spun(P(0, 0, 408), Z, [[0, 14], [2, 17], [14, 17], [18, 27], [22, 29], [54, 29], [58, 27], [60, 14]], 40));k.add('steel', turned(P(0, 0, 428), Z, [[0, 29], [0, 33], [32, 33], [32, 29]], 44));band(k, 411, 17, 6); }
    k.into(g, P(0, 0, zi));
    // Outer joint: bell, dust ring, splined stub, thread and staked nut.
    g = node(node(side, 'out' + s, P(0, 0, KING_Z)), 'outSpin' + s);
    k.part('outerJoint');k.add('iron', turned(P(0, 0, KING_Z - 22), Z, [[0, 34], [0, 42], [14, 43], [30, 43], [42, 38], [52, 29], [55, 27], [58, 27], [58, 14]], 60)).add('chrome', new THREE.SphereGeometry(28, 32, 20).translate(0, 0, KING_Z));
    k.add('zinc', turned(P(0, 0, KING_Z + 22), Z, [[0, 36], [0, 45], [5, 45], [5, 36]], 48));
    k.add('steel', splines(13, KING_Z + 36, 776, 26), turned(P(0, 0, 770), Z, [[0, 0], [0, 11.4], [28, 11.4], [29, 10], [29, 0]], 28), turned(P(0, 0, 772), Z, [[0, 11], [0, 23], [3, 23], [3, 11]], 40));
    k.part('axleNut');k.add('zinc', nut(P(0, 0, 775), Z, 22));k.into(g, P(0, 0, KING_Z));
  }
  // Left: intermediate shaft from the differential, past the engine, to its bearing.
  const L = root.getObjectByName('sideL');let g = node(L, 'mid');
  k.part('midShaft');k.add('steel', splines(14, -300, -256), turned(P(0, 0, -256), Z, [[0, 0], [0, 19], [22, 19], [30, 14], [36, 14]], 40)).add('enamel', turned(P(0, 0, -222), Z, [[0, 0], [0, 14.5], [352, 14.5], [366, 19], [430, 19], [430, 13]], 40));
  k.add('zinc', dish(O, [[-226, 15], [-224, 30], [-214, 34], [-212, 33], [-222, 28], [-224, 15]], -Math.PI, Math.PI, 0), dish(O, [[150, 19], [148, 30], [150, 40], [158, 42], [158, 40], [151, 38], [150, 19]], -Math.PI, Math.PI, 0));k.into(g, O);
  g = node(L, 'support'); // bearing carrier bolted to the back of the block
  const c = P(0, 0, 178), feet = [P(-14, 74, 170), P(-14, 62, 214), P(-12, -52, 176)];
  k.part('support');k.add('alloy', cast(carve(2, fuse(12, drum(P(0, 0, 160), P(0, 0, 200), 38, 3), ...feet.map(f => fuse(8, boss(f, X, 13, 16, 2), bar(f.clone().add(P(0, 0, 0)), f.clone().setZ(180).multiplyScalar(.45).setZ(180), 13, 26, 4, Z)))), rod(P(0, 0, 100), P(0, 0, 260), 29), ...feet.map(f => rod(f.clone().add(P(-40, 0, 0)), f.clone().add(P(40, 0, 0)), 5.5))), P(-46, -72, 150), P(44, 94, 234), step));
  k.part('midBearing');k.add('steel', turned(P(0, 0, 170), Z, [[0, 19], [0, 23], [15, 23], [15, 19]], 40), turned(P(0, 0, 170), Z, [[0, 25.5], [0, 29], [15, 29], [15, 25.5]], 40)).add('rubber', turned(P(0, 0, 172), Z, [[0, 23], [0, 25.5], [11, 25.5], [11, 23]], 40), turned(P(0, 0, 197), Z, [[0, 21], [0, 30], [4, 31], [6, 27], [6, 21]], 40));
  k.part('support');for (const f of feet) k.add('zinc', bolt(f.clone().add(P(8, 0, 0)), X, 10, 34));
  k.into(g, O);return root;
}
const a = P(), b = P(), q = new THREE.Quaternion();
/** lift(i) in mm for left and right, road angle and roll in radians */
export function poseDrive(n, lift, road, roll) {
  ['L', 'R'].forEach((s, i) => {
    const side = i ? -1 : 1, y = lift(i);b.set(0, y, KING_Z - INNER[s]);
    n['shaft' + s].quaternion.copy(q.setFromUnitVectors(Z, a.copy(b).normalize()));n['shaftSpin' + s].rotation.z = n['inSpin' + s].rotation.z = roll;
    n['out' + s].position.y = y;n['out' + s].rotation.y = road * side;n['outSpin' + s].rotation.z = roll;
  });
  n.mid.rotation.z = roll;
}

// ------------------------------------------------------------------ steering
const RACK = V(1090, 300, 0), PIN = V(1102, 372, 304), LOW = V(1300, 520, 345), HUB = V(1945, 905, 370);
const BALL_Z = 392, UP = HUB.clone().sub(LOW).normalize(), MID = LOW.clone().sub(PIN).normalize();
const R = (x, y, z) => RACK.clone().add(P(x, y, z));
/** where the steering arm of one wheel is, for a road angle and lift */
const arm = (side, road, lift, o) => { const t = road * side, c = Math.cos(t), s = Math.sin(t);return o.set(AXLE.x + 138 * c - 16 * s, AXLE.y - 52 + lift, side * (KING_Z - 16 * c - 138 * s)); };
const LONG = arm(1, 0, 0, P()).distanceTo(R(0, 0, BALL_Z));
const frame = (at, dir, up = Y) => { const x = up.clone().cross(dir).normalize();return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, dir.clone().cross(x), dir)); };
/** universal joint yoke pair around a cross */
const uj = (k, at, w) => { const x = Math.abs(w.y) > .9 ? X : Y.clone().cross(w).normalize(), y = w.clone().cross(x);for (const [s, u] of [[1, x], [-1, y]]) { for (const e of [1, -1]) k.add('steel', block(O, 5, 20, 34, 2).applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, w.clone().cross(u), w))).translate(...at.clone().addScaledVector(u, e * 16).addScaledVector(w, s * 9).toArray()));k.add('steel', turned(at.clone().addScaledVector(u, -21), u, [[0, 0], [0, 7], [42, 7], [42, 0]], 24), turned(at.clone().addScaledVector(w, s * 22), w.clone().multiplyScalar(s), [[0, 0], [0, 17], [6, 17], [10, 14], [30, 14], [30, 0]], 32)); } };

const CRUISE = 1; // the side of the wheel with the cruise control keys: the driver's right
const soften = (at, r, deep) => { const f = boss(at, Z, r, deep, 12);return f; };
export function buildSteering(Q) {
  const root = new THREE.Group(), k = new Kit(), step = Math.min(Q, 2.8);
  // Rack housing with pinion tower, valve body and mounting ears; long steel cylinder to the right.
  let g = node(root, 'rackBody');const top = R(9, 46, 304), foot = R(-6, -34, 298);
  k.part('rackHousing');k.add('alloy', cast(carve(2, fuse(9, drum(R(0, 0, 214), R(0, 0, 352), 30, 4), drum(foot, top, 27, 4), drum(R(6, 34, 303), top, 33, 3), bar(R(-34, -8, 268), R(-34, -8, 330), 34, 52, 7), boss(R(28, -4, 300), X, 21, 34, 3), ...[250, 332].flatMap(z => [bar(R(-24, -14, z), R(-58, -20, z), 30, 16, 5), boss(R(-60, -20, z), Y, 18, 34, 3)]), drum(R(0, 0, 212), R(0, 0, 224), 38, 2)), ...[250, 332].map(z => rod(R(-60, -60, z), R(-60, 60, z), 11)), rod(R(0, 0, 200), R(0, 0, 380), 17)), R(-84, -72, 206), R(52, 60, 358), step));
  k.part('rackMounts');for (const z of [250, 332]) k.add('rubber', turned(R(-60, -39, z), Y, [[0, 6], [0, 16], [4, 16], [5, 11], [34, 11], [35, 16], [39, 16], [39, 6]], 32)).add('zinc', bolt(R(-60, 2, z), Y, 10, 60));
  k.part('rackHousing');k.add('zinc', turned(R(44, -4, 300), X, [[0, 0], [0, 17], [8, 17], [8, 0]], 6), turned(R(40, -4, 300), X, [[0, 0], [0, 22], [5, 22], [5, 0]], 6));
  k.part('valveBody');for (const [y, z] of [[10, 278], [10, 320], [-26, 278], [-26, 320]]) k.add('zinc', bolt(R(-51, y, z), P(-1, 0, 0), 6));
  for (let i = 0; i < 3; i++) { const t = i / 3 * TAU + .5;k.add('zinc', bolt(top.clone().add(P(27 * Math.cos(t), 1, 27 * Math.sin(t))), Y, 6)); }
  k.part('cylinder');k.add('enamel', turned(R(0, 0, 214), IN, [[0, 20], [0, 24], [536, 24], [536, 27], [556, 27], [556, 17]], 56));
  k.add('zinc', ...[0, 1, 2, 3].map(i => bolt(R(31 * Math.cos(i * TAU / 4 + .78), 31 * Math.sin(i * TAU / 4 + .78), 212), IN, 6)));
  // Rubber cushion and clamp at the far end.
  k.part('rackMounts');k.add('rubber', turned(R(0, 0, -270), Z, [[0, 24], [0, 31], [46, 31], [46, 24]], 48));
  k.add('zinc', cast(carve(1, fuse(5, both((x, y, z) => Math.abs(Math.hypot(x - RACK.x, y - RACK.y) - 33.5) - 2, (x, y, z) => Math.max(Math.abs(z + 247) - 17, RACK.y - 22 - y)), ...[1, -1].map(s => bar(R(s * 33, -22, -247), R(s * 62, -22, -247), 34, 5, 1.5))), ...[1, -1].map(s => rod(R(s * 52, -60, -247), R(s * 52, 60, -247), 5))), R(-68, -30, -268), R(68, 40, -226), 2.4), ...[1, -1].map(s => bolt(R(s * 52, -19, -247), Y, 10)));
  // Oil pipes along the cylinder, feed and return.
  k.part('steerPipes');const pipe = (r, ...p) => bent(p, r, {seg: 10, n: p.length * 12, tension: .3});
  k.add('zinc', pipe(3.4, R(-52, 4, 290), R(-66, 26, 270), R(-46, 40, 200), R(-30, 34, 120), R(-20, 26, 60), R(-6, 25, 40)), pipe(3.4, R(-52, -10, 306), R(-74, 34, 290), R(-50, 52, 200), R(-36, 42, 60), R(-34, 38, -200), R(-18, 30, -300), R(-4, 26, -318)));
  k.add('zinc', pipe(4, R(-52, 12, 316), R(-80, 40, 330), V(990, 420, 400), V(900, 430, 446), V(780, 470, 452)), pipe(5, R(-52, -20, 280), R(-86, 20, 300), V(960, 380, 430), V(840, 400, 462), V(700, 470, 470)));
  k.add('rubber', pipe(8, V(780, 470, 452), V(700, 540, 440), V(690, 590, 412)), pipe(9, V(700, 470, 470), V(640, 500, 478), V(616, 560, 486), V(612, 592, 488)));
  // Reservoir.
  k.part('reservoir');const t = V(612, 592, 488);k.add('plastic', turned(t, Y, [[0, 0], [0, 34], [4, 38], [96, 38], [96, 41], [102, 41], [102, 0]], 48)).add('black', turned(t.clone().add(P(0, 102, 0)), Y, [[0, 30], [0, 33], [14, 33], [17, 29], [18, 0]], 40), bent([t.clone().add(P(0, 106, 0)), t.clone().add(P(-2, 126, 2))], 5)).add('zinc', turned(t.clone().add(P(0, 46, 0)), Y, [[0, 38], [0, 40], [16, 40], [16, 38]], 40), plate([[-22, -30], [22, -30], [22, 30], [-22, 30]], [], 3, {at: t.clone().add(P(0, 52, 42)), u: X, v: Y}));
  k.into(g, O);

  // The rack itself: round bar, toothed near the pinion, with a ball socket at each end.
  g = node(root, 'rack');k.part('rackBar');k.add('chrome', turned(R(0, 0, -BALL_Z + 24), Z, [[0, 0], [0, 12.5], [2 * BALL_Z - 48, 12.5], [2 * BALL_Z - 48, 0]], 32));
  k.part('rackEnds');for (const s of [1, -1]) k.add('steel', turned(R(0, 0, s * (BALL_Z - 30)), P(0, 0, s), [[0, 12], [0, 19], [26, 19], [40, 15], [40, 9]], 32));k.into(g, O);
  // Tie rods, drawn along z from the outer ball back to the rack.
  for (const s of ['L', 'R']) {
    g = node(root, 'tie' + s);
    k.part('rackEnds');k.add('chrome', new THREE.SphereGeometry(13, 24, 16).translate(0, 0, -LONG));k.add('steel', turned(P(0, 0, -LONG), Z, [[8, 7.5], [LONG - 118, 7.5]], 24), thread(P(0, 0, -138), Z, 7.5, 34));
    k.part('tieEnd').add('zinc', nut(P(0, 0, -116), Z, 14)).add('enamel', cast(fuse(8, limb([[P(0, 0, -112), 11.5], [P(0, -1, -70), 10], [P(0, -2, -30), 11], [P(0, 0, 0), 12]]), boss(O, Y, 17, 24, 4)), P(-22, -18, -128), P(22, 18, 22), 2.2));
    k.into(g, O);
    g = node(root, 'stud' + s);k.part('tieEnd').add('rubber', spun(P(0, 11, 0), Y, [[0, 15], [2, 17], [8, 16], [14, 10], [16, 8]], 28)).add('steel', turned(P(0, 10, 0), Y, [[0, 7], [44, 6], [56, 6], [56, 0]], 20)).add('zinc', nut(P(0, 53, 0), Y, 11, {castle: true}));k.into(g, O);
    g = node(root, 'boot' + s);k.part('rackBoot').add('rubber', bellows(O, Z, 104, 29, 16, 8, 40));band(k, 0, 28);k.into(g, O);
  }

  // Lower joint shaft with two universal joints, column tube, brackets, then the wheel.
  g = node(root, 'lower', PIN);const reach = LOW.distanceTo(PIN);k.part('steerJoint').add('steel', turned(P(0, 0, -30), Z, [[0, 0], [0, 8.5], [30, 8.5]], 24), turned(P(0, 0, 24), Z, [[0, 11], [reach - 50, 11]], 28));uj(k, O, Z);uj(k, P(0, 0, reach), Z);k.into(g, O);
  const h = HUB.distanceTo(LOW), col = node(root, 'column', LOW);col.quaternion.copy(frame(LOW, UP));
  k.part('columnTube');k.add('enamel', turned(P(0, 0, 150), Z, [[0, 14], [0, 24], [220, 24], [220, 29], [h - 270, 29], [h - 270, 16]], 48));
  k.part('columnBracket');k.add('zinc', cast(carve(2, fuse(6, bar(P(0, 34, 300), P(0, 34, 420), 150, 8, 2, Y), bar(P(-36, 0, 330), P(-36, 0, 410), 8, 64, 2, Y), bar(P(36, 0, 330), P(36, 0, 410), 8, 64, 2, Y), bar(P(0, -30, 336), P(0, -30, 404), 76, 8, 2, Y)), ...[-60, 60].flatMap(x => [rod(P(x, 0, 330), P(x, 80, 330), 6), rod(P(x, 0, 392), P(x, 80, 392), 6)])), P(-80, -38, 294), P(80, 42, 426), 3));
  for (const x of [-60, 60]) for (const z of [330, 392]) k.add('zinc', bolt(P(x, 29, z), P(0, -1, 0), 8));
  k.part('tiltLever');k.add('enamel', cast(fuse(6, boss(P(48, -20, 372), X, 11, 20, 2), limb([[P(58, -20, 372), 7], [P(66, -50, 400), 6], [P(66, -74, 440), 8]])), P(34, -88, 356), P(82, 2, 454), 2.6)).add('spring', coil(6, 1.4, 0, 46, 11, {seg: 6, per: 14}).rotateZ(.2).translate(46, -44, 344), coil(6, 1.4, 0, 46, 11, {seg: 6, per: 14}).translate(-46, -44, 344));
  // column covers and the two stalks
  k.part('columnCover');k.add('black', cast(carve(2, fuse(12, bar(P(0, 0, h - 170), P(0, 0, h - 62), 92, 100, 22, Y), bar(P(0, -20, h - 190), P(0, -20, h - 70), 70, 74, 18, Y)), rod(P(0, 0, h - 90), P(0, 0, h), 26)), P(-52, -66, h - 200), P(52, 58, h - 58), 3.2));
  k.part('stalks');for (const s of [1, -1]) k.add('black', cast(limb([[P(s * 40, 14, h - 96), 9], [P(s * 100, 24, h - 92), 6.5], [P(s * 150, 30, h - 86), 9], [P(s * 178, 33, h - 82), 9]]), P(s > 0 ? 28 : -192, 0, h - 112), P(s > 0 ? 192 : -28, 48, h - 68), 2.6));
  k.into(col, O);

  const wheel = node(col, 'wheel');k.part('steerShaft').add('steel', turned(O, Z, [[0, 0], [0, 9], [h - 40, 9]], 24), splines(9, h - 40, h - 6, 30));
  const w = z => h + z;
  // One moulding: the rim, and a web cut by four openings, so the pad runs into four broad spokes. In the wheel's own
  // plane x is across and y up. Openings, pad outline and buttons were judged by eye from photographs of a 1993 EX.
  const soft = (a, b, r) => Math.hypot(Math.max(a + r, 0), Math.max(b + r, 0)) + Math.min(Math.max(a + r, b + r), 0) - r;
  const outline = pts => { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => P(x, y, 0)), true, 'centripetal').getPoints(pts.length * 6).slice(0, -1);return (x, y) => { let d = Infinity, inside = false;for (let i = 0, j = c.length - 1; i < c.length; j = i++) { const a = c[i], b = c[j], ex = b.x - a.x, ey = b.y - a.y, wx = x - a.x, wy = y - a.y, q = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1)));d = Math.min(d, Math.hypot(wx - ex * q, wy - ey * q));if (a.y > y !== b.y > y && x < ex * (y - a.y) / ey + a.x) inside = !inside; }return inside ? -d : d; }; };
  const ring = (x, y, z) => { const r = Math.hypot(x, y), t = Math.atan2(y, x);return Math.hypot(r - 184, (z - w(0)) * .94) - 14.5 - 1.6 * Math.max(0, Math.cos(2 * t - .35)) ** 4; };
  const above = (x, y) => 58 - 26 * (Math.abs(x) / 170) ** 1.7 - y, side = outline([[190, -20], [128, -19], [98, -22], [84, -40], [77, -70], [85, -100], [112, -132], [150, -140], [190, -90]]), low = outline([[-84, -190], [-66, -146], [-40, -120], [0, -110], [40, -120], [66, -146], [84, -190], [0, -215]]);
  const inRim = (x, y) => Math.hypot(x, y) - 171, web = (x, y) => Math.max(Math.hypot(x, y) - 178, -soft(inRim(x, y), above(x, y), 16), -soft(inRim(x, y), side(Math.abs(x), y), 10), -soft(inRim(x, y), low(x, y), 8));
  const rise = r => { const q = Math.min(1, Math.max(0, (r - 66) / 104));return 7 - 9 * q * q * (3 - 2 * q); }; // the web dishes away from the driver towards the rim
  k.part('steerWheel');k.add('leather', cast(fuse(12, ring, (x, y, z) => soft(web(x, y), Math.abs(z - w(rise(Math.hypot(x, y)) - 9)) - 13, 8)), P(-206, -206, w(-40)), P(206, 206, w(22)), Math.min(Q, 2.6)));
  k.add('black', cast(soften(P(0, -20, w(-34)), 78, 34), P(-86, -106, w(-56)), P(86, 66, w(-10)), 4));
  const pad = outline([[-84, 34], [-72, 53], [-40, 60], [0, 62], [40, 60], [72, 53], [84, 34], [83, -10], [74, -58], [62, -88], [36, -99], [0, -102], [-36, -99], [-62, -88], [-74, -58], [-83, -10]]), face = (x, y) => w(24 - .0013 * x * x - .0009 * (y + 14) ** 2);
  k.part('airbag');k.add('leather', cast((x, y, z) => Math.max(soft(pad(x, y), z - face(x, y), 9), w(-8) - z), P(-94, -112, w(-12)), P(94, 72, w(32)), 2.4));
  k.add('dark', cast((x, y, z) => Math.max(Math.abs(pad(x, y) - 1.2) - 1.3, Math.abs(z - w(4)) - 7), P(-94, -112, w(-6)), P(94, 72, w(14)), 1.8)); // the gap round the pad
  const on = (x, y, up = 0) => P(x, y, face(x, y) + up);
  k.add('steel', ...[-1, 1].map(s => bent([on(s * 13, 26, .6), on(s * 8.5, 11, .8), on(s * 10.5, -5, .6)], 2.9, {seg: 8, n: 10})), bent([on(-8, 11, .8), on(8, 11, .8)], 2.9, {seg: 8, n: 3}));
  k.add('resin', bent([on(-20, 29, 0), on(20, 29, 0), on(17, -9, 0), on(-17, -9, 0)], 1.8, {closed: true, tension: .12, n: 60, seg: 8}));
  k.part('hornButtons');const press = (x, y, a, b, tilt = 0) => block(P(0, 0, 0), a, b, 7, 3).rotateZ(tilt).translate(x, y, w(rise(Math.hypot(x, y)) + 4.6));
  for (const s of [1, -1]) k.add('dark', press(s * 116, 15, 19, 27).translate(0, 0, -1.4)).add('trim', press(s * 116, 15, 16, 24)).add('glow', bent([P(s * 116 - 3, 15, w(rise(117) + 8.2)), P(s * 116 + 3, 18, w(rise(117) + 8.2)), P(s * 116 + 3, 12, w(rise(117) + 8.2))], .5, {closed: true, tension: 0, n: 18, seg: 5}));
  for (const [x, y] of [[100, -30], [95, -56]]) k.add('trim', press(CRUISE * x, y, 21, 22, -.12 * CRUISE)).add('glow', block(P(CRUISE * x, y + 3, w(rise(104) + 8.4)), 10, 1.4, .6, .2), block(P(CRUISE * x, y - 2, w(rise(104) + 8.4)), 8, 1.2, .6, .2));
  k.into(wheel, O);return root;
}
const p1 = P(), p2 = P(), d = P();
/** steer = angle of the steering wheel, road = angle of the front wheels, both in radians; lift(i) in mm */
export function poseSteering(n, steer, road, lift) {
  arm(1, road, lift(0), p1);arm(-1, road, lift(1), p2);
  const run = o => { const dx = o.x - RACK.x, dy = o.y - RACK.y;return Math.sqrt(LONG * LONG - dx * dx - dy * dy); }, shift = (p1.z - run(p1) + p2.z + run(p2)) / 2;
  n.rack.position.z = shift;
  for (const [s, o, e] of [['L', p1, 1], ['R', p2, -1]]) {
    d.set(o.x - RACK.x, o.y - RACK.y, o.z - (e * BALL_Z + shift)).normalize();n['tie' + s].position.copy(o);n['tie' + s].quaternion.setFromUnitVectors(Z, d);n['stud' + s].position.copy(o);
    const b = n['boot' + s], z0 = e > 0 ? 350 : -340, end = e * BALL_Z + shift + d.z * 34;b.position.set(RACK.x, RACK.y, z0);
    d.set(RACK.x + d.x * 34, RACK.y + d.y * 34, end).sub(b.position);b.scale.set(1, 1, d.length() / 104);b.quaternion.setFromUnitVectors(Z, d.normalize());
  }
  n.lower.quaternion.setFromUnitVectors(Z, MID);n.lower.quaternion.multiply(q.setFromAxisAngle(Z, steer));n.wheel.rotation.z = steer;
}
