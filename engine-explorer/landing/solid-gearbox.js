// The five-speed gearbox and what works the clutch, as solid parts.
//
// Sources. Which parts there are, their order on each shaft, their shape and how they join: the 1993
// EX 5-speed parts catalogue (clutch housing, transmission housing, mainshaft, countershaft,
// differential, shift forks, shift arm, clutch hydraulics) and the shaft index pages of the 1991 and
// 1992 workshop supplements. Bores, collars and groove widths: the supplement's measurement table
// (4th/5th collar 38 mm outside, 2nd gear collar 42 mm, reverse idler shaft 20 mm, sleeve groove 6.8 mm).
// Gear ratios: Honda's 1993 figures. Teeth are the smallest sensible whole numbers that give them.
// APPROXIMATE, because no drawing gives them: the distances between the three shafts, gear widths and
// diameters, tooth angle, the outline and depth of both housings, and the run of the pipes and cables.
//
// Written in engine coordinates: x back, y up, z along the crankshaft; the gearbox is on the -z side.
import * as THREE from 'three';
import {strokes} from './lettering.js';
import {CRANK_H, CRANK_S, SIDE} from './car-lines.js';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {bar, bellows, bent, block, bolt, boss, both, carve, cast, drum, fuse, Kit, limb, nut, P, plate, rod, spun, thread, turned} from './solid.js';

const TAU = Math.PI * 2, X = P(1, 0, 0), Y = P(0, 1, 0), Z = P(0, 0, 1), OUT = P(0, 0, -1);
const V = (s, h, z) => P(s - CRANK_S, h - CRANK_H, z - SIDE); // places fixed to the car
export const MAIN = P(0, 0, 0), COUNTER = P(55, 68, 0), DIFF = P(125, -26, 0), IDLER = P(-44, 54, 0);
/** main and countershaft teeth, first to fifth; then pinion and ring gear */
export const TEETH = [[13, 43], [21, 38], [27, 32], [31, 27], [35, 24]], FINAL_TEETH = [16, 65];
const Z_OF = [-442, -490, -513, -559, -583], WIDE = 17, HUB = {a: -466, b: -536, c: -606}, RING_Z = -414, JOINT = -392, END = -648;
const heading = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);

/** helical gear on the z axis: n teeth of module m, true involute flanks; `lean` is the helix angle */
function gear({n, m, z = 0, w = WIDE, lean = 0, turn = 0, core = 0, tip = 1, taper = 1}) {
  const rp = n * m / 2, ra = rp + m * tip, rf = rp - 1.2 * m, a0 = 20 / 57.3, rb = rp * Math.cos(a0), inv = a => Math.tan(a) - a;
  const half = r => Math.PI / 2 / n - .012 + inv(a0) - (r > rb ? inv(Math.acos(rb / r)) : 0), flank = [rf, Math.max(rf + .3, Math.min(rb, rp - .3)), rp, (rp + ra) / 2, ra];
  const line = [...flank.map(r => [r, -Math.max(half(r), .1 / r)]), ...flank.slice().reverse().map(r => [r, Math.max(half(r), .1 / r)])], K = line.length;
  const slices = lean ? 4 : 1, at = (i, s) => { const [r, a] = line[i % K], u = s / slices, k = 1 + (taper - 1) * u, q = turn + (Math.floor(i / K) + (0)) * TAU / n + a + (u - .5) * w * Math.tan(lean) / rp;return [r * k * Math.cos(q), r * k * Math.sin(q), z + (u - .5) * w]; };
  const pos = [], quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d), N = n * K;
  for (let i = 0; i < N; i++) for (let s = 0; s < slices; s++) quad(at(i, s), at(i + 1, s), at(i + 1, s + 1), at(i, s + 1));
  const inner = core || rf * .8, hub = (i, s) => { const [x, y, h] = at(i, s), l = Math.hypot(x, y);return [x / l * inner, y / l * inner, h]; };
  for (let i = 0; i < N; i++) { quad(at(i + 1, 0), at(i, 0), hub(i, 0), hub(i + 1, 0));quad(at(i, slices), at(i + 1, slices), hub(i + 1, slices), hub(i, slices)); }
  const g = new THREE.BufferGeometry();g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));return toCreasedNormals(g, .5);
}
const ring = (z0, z1, inner, outer, seg = 56) => turned(P(0, 0, z0), Z, [[0, inner], [0, outer], [z1 - z0, outer], [z1 - z0, inner], [0, inner]], seg);
const moved = (g, p) => g.translate(p.x, p.y, 0);

/** deep-groove ball bearing, or a tapered roller one */
function bearing(k, z, bore, outer, w, tapered) {
  const mid = (bore + outer) / 2, ball = (outer - bore) * .24, a = z - w / 2, b = z + w / 2;
  k.add('steel', ring(a, b, bore, mid - ball * .55), ring(a, b, mid + ball * .55, outer));
  const n = Math.floor(TAU * mid / ball / 2 * .82);
  for (let i = 0; i < n; i++) { const q = i / n * TAU;k.add('chrome', (tapered ? new THREE.CylinderGeometry(ball * .8, ball, w * .8, 14).rotateX(Math.PI / 2) : new THREE.SphereGeometry(ball, 16, 12)).translate(mid * Math.cos(q), mid * Math.sin(q), z)); }
  k.add('brass', ring(z - w * .16, z + w * .16, mid - ball * .25, mid + ball * .25, 48));
}
/** the clutch-teeth and polished cone on the side of a gear, and the brass ring that slows it; s = side */
function dogs(k, z, s, r = 33) {
  k.add('gear', gear({n: 36, m: 2 * r / 36, z: z + s * (WIDE / 2 + 2), w: 4, core: 18}), turned(P(0, 0, z + s * (WIDE / 2 + 4)), P(0, 0, s), [[0, r - 3], [7, r - 5], [7, 18]], 48));
}
const baulk = (k, z, s, r = 33) => k.add('brass', gear({n: 36, m: 2 * r / 36, z: z + s * 9.5, w: 3.4, core: r - 4}), turned(P(0, 0, z + s * 11), P(0, 0, s), [[0, r - 4], [0, r - 1.4], [4.5, r - 2], [4.5, r - 4]], 48));
/** gear wheel: teeth, turned faces with a shallow recess, bore */
function wheel(k, {n, m, z, turn, lean, bore, boss: b = 0}) {
  const rf = n * m / 2 - 1.2 * m, h = WIDE / 2;
  k.add('gear', gear({n, m, z, turn, lean, core: rf - 4}));
  if (rf - bore > 16) for (const s of [1, -1]) k.add('gear', turned(P(0, 0, z), P(0, 0, s), [[h, rf - 4], [h - 2.6, rf - 6], [h - 2.6, bore + 8], [h + b, bore + 7], [h + b, bore], [0, bore]], 56));
  else k.add('gear', turned(P(0, 0, z - h - b), Z, [[0, bore], [0, rf - 3], [WIDE + 2 * b, rf - 3], [WIDE + 2 * b, bore]], 56));
}
const node = (parent, name, at = P(0, 0, 0)) => { const g = new THREE.Group();g.name = name;g.position.copy(at);parent.add(g);return g; };
const centre = P(0, 0, 0);

/** shafts, gears, synchronisers, forks and differential */
export function buildGears(Q) {
  const root = new THREE.Group(), k = new Kit(), gap = MAIN.distanceTo(COUNTER), toC = heading(MAIN, COUNTER), LEAN = .48;
  const main = node(root, 'main', MAIN), counter = node(root, 'counter', COUNTER), diff = node(root, 'diff', DIFF);

  // Mainshaft: splined nose for the clutch disc, first, reverse and second cut on it, the rest run on collars.
  k.add('steel', turned(P(0, 0, -300), OUT, [[0, 0], [0, 8], [16, 8], [16, 11.5], [52, 11.5], [52, 14], [84, 14], [84, 16.5], [156, 16.5], [156, 19], [205, 19], [205, 15.5], [330, 15.5], [330, 12.5], [342, 12.5], [342, 0]], 48));
  k.add('gear', gear({n: 22, m: 1.08, z: -332, w: 30, core: 9}), gear({n: 14, m: 3, z: HUB.a, w: 13, core: 14}));
  k.add('steel', ring(-568, -513 + 9, 15.5, 19), ring(-571 - 2, -571 + 2, 15.5, 23));
  for (const [z, w] of [[HUB.b, 19], [HUB.c, 17]]) k.add('iron', gear({n: 36, m: 1.9, z, w, core: 26}), turned(P(0, 0, z - 6), Z, [[0, 15], [0, 28], [12, 28], [12, 15]], 48), ring(z - w / 2, z + w / 2, 14, 21));
  k.into(main, centre);
  const own = (parent, name) => k.into(node(parent, name), centre); // pieces that can be picked and pulled off on their own
  baulk(k, HUB.b, 1);baulk(k, HUB.b, -1);own(main, 'r34');baulk(k, HUB.c, 1);own(main, 'r5');
  bearing(k, -374, 14, 31, 15);own(main, 'mainNear');bearing(k, -630, 12.5, 36, 19);own(main, 'mainFar');
  // Countershaft: pinion cut on it, third to fifth pressed on, staked nut at the far end.
  const mF = 2 * COUNTER.distanceTo(DIFF) / (FINAL_TEETH[0] + FINAL_TEETH[1]), toD = heading(COUNTER, DIFF);
  k.add('steel', turned(P(0, 0, -364), OUT, [[0, 0], [0, 15], [30, 15], [30, 20], [68, 20], [68, 18], [260, 18], [260, 12.5], [274, 12.5], [274, 0]], 48));
  k.add('gear', gear({n: FINAL_TEETH[0], m: mF, z: RING_Z, w: 36, lean: -.42, turn: toD, core: 14}), gear({n: 30, m: 1.2, z: -540, w: 170, core: 14}));
  k.add('iron', gear({n: 36, m: 2.3, z: HUB.a, w: 20, core: 32}), turned(P(0, 0, HUB.a - 6), Z, [[0, 18], [0, 34], [12, 34], [12, 18]], 48));
  k.add('steel', ring(-611, -595, 18, 26), ring(-533, -524, 18, 30), ring(-548, -533, 18, 25));
  k.add('zinc', nut(P(0, 0, -632), OUT, 20));
  k.into(counter, centre);
  baulk(k, HUB.a, 1, 40);baulk(k, HUB.a, -1, 40);own(counter, 'r12');
  bearing(k, -374, 15, 29, 17);own(counter, 'counterNear');bearing(k, -622, 12.5, 33, 17);own(counter, 'counterFar');

  // Five pairs in mesh all the time. A tooth of one points at a gap of the other when both stand at zero.
  TEETH.forEach(([a, b], i) => {
    const m = 2 * gap / (a + b), z = Z_OF[i], onMain = i > 1, gm = node(root, 'm' + (i + 1), MAIN), gc = node(root, 'c' + (i + 1), COUNTER);
    wheel(k, {n: a, m, z, turn: toC, lean: LEAN, bore: onMain ? 21 : 14});
    if (onMain) { const s = i === 2 ? -1 : i === 3 ? 1 : -1;dogs(k, z, s);bearingRow(k, z, 19, 21); }
    k.into(gm, centre);
    wheel(k, {n: b, m, z, turn: toC + Math.PI + Math.PI / b, lean: -LEAN, bore: onMain ? 18 : 23});
    if (!onMain) { dogs(k, z, i ? 1 : -1, 40);bearingRow(k, z, 18, 23); }
    k.into(gc, centre);
  });

  // Sleeves slide along their hubs; the groove takes the fork. The first one carries reverse on its rim.
  const sleeve = (name, at, z, inner, outer) => { const g = node(root, name, at);k.add('gear', turned(P(0, 0, z - 11), Z, [[0, inner], [0, outer - 2], [2, outer], [7.6, outer], [7.6, outer - 6], [14.4, outer - 6], [14.4, outer], [20, outer], [22, outer - 2], [22, inner], [0, inner]], 72));return g; };
  { const g = sleeve('s12', COUNTER, HUB.a, 43, 49);k.add('gear', gear({n: 34, m: 3, z: HUB.a + 7, w: 8, core: 46}));k.into(g, centre); }
  k.into(sleeve('s34', MAIN, HUB.b, 36, 44), centre);k.into(sleeve('s5', MAIN, HUB.c, 36, 44), centre);

  // Forks on their rails.
  const fork = (name, at, rail, z, r, z0, z1) => {
    const g = node(root, name), d = rail.clone().sub(at).setZ(0).normalize(), a = Math.atan2(d.y, d.x), w = (u, h = 0) => P(at.x + u * Math.cos(h + a), at.y + u * Math.sin(h + a), z);
    const claw = (x, y, h) => { const px = x - at.x, py = y - at.y, l = Math.hypot(px, py), q = Math.atan2(py * Math.cos(a) - px * Math.sin(a), px * Math.cos(a) + py * Math.sin(a)), e = Math.max(0, Math.abs(q) - 1.42) * l;return Math.hypot(Math.max(Math.abs(l - r - 4) - 5 + 1.4 * Math.abs(q), 0), Math.max(Math.abs(h - z) - 1.7, 0), e) - 1.3; };
    const lo = P(at.x - r - 22, at.y - r - 22, z - 26), hi = P(at.x + r + 22, at.y + r + 22, z + 26);lo.min(P(rail.x - 18, rail.y - 18, z - 26));hi.max(P(rail.x + 18, rail.y + 18, z + 26));
    k.add('iron', cast(carve(1, fuse(7, claw, bar(w(r + 5), P(rail.x, rail.y, z), 24, 7, 2.5, Z), boss(P(rail.x, rail.y, z - 4), Z, 12, 32, 2)), (x, y, h) => Math.hypot(x - rail.x, y - rail.y) - 6.5), lo, hi, Math.min(Q, 2.6)));
    k.add('steel', turned(P(rail.x, rail.y, z1), Z, [[0, 0], [0, 6.5], [z0 - z1, 6.5], [z0 - z1, 0]], 24));
    for (const n of [0, 1, 2]) k.add('black', turned(P(rail.x, rail.y, z1 + 14 + n * 9), Z, [[0, 6.6], [0, 6.8], [3, 6.8], [3, 6.6]], 24));
    return [g, rail];
  };
  k.into(fork('f12', COUNTER, P(4, 132, 0), HUB.a, 43, -384, -600)[0], centre);
  k.into(fork('f34', MAIN, P(-34, 76, 0), HUB.b, 38, -384, -620)[0], centre);
  k.into(fork('f5', MAIN, P(-60, 58, 0), HUB.c, 38, -384, -628)[0], centre);

  // Reverse idler, parked clear of its neighbours.
  { const g = node(root, 'idler', IDLER);k.add('gear', gear({n: 21, m: 3, z: -410, w: 15, core: 20}), turned(P(0, 0, -418), Z, [[0, 10], [0, 22], [30, 22], [30, 10]], 40), turned(P(0, 0, -384), OUT, [[0, 0], [0, 10], [96, 10], [96, 0]], 32));k.into(g, centre); }

  // Differential: ring gear bolted to a windowed case, four bevel gears inside, taper bearings each side.
  k.add('gear', gear({n: FINAL_TEETH[1], m: mF, z: RING_Z, w: 32, lean: .42, turn: toD + Math.PI + Math.PI / FINAL_TEETH[1], core: 82}));
  k.add('gear', turned(P(0, 0, RING_Z), Z, [[-16, 83], [-16, 80], [-6, 78], [-6, 52], [6, 52], [6, 78], [16, 80], [16, 83]], 96));
  own(diff, 'ringGear');
  const window_ = s => (x, y, z) => Math.hypot(Math.max(Math.abs(y) - 19, 0), Math.max(Math.abs(z + 443) - 15, 0)) - 5 + (s * x < 0 ? 99 : 0);
  k.add('iron', cast(carve(2, fuse(8, drum(P(0, 0, -420), P(0, 0, -434), 74, 3), drum(P(0, 0, -424), P(0, 0, -468), 45, 9), drum(P(0, 0, -384), P(0, 0, -492), 24, 2), ...Array.from({length: 10}, (_, i) => { const q = (i + .5) / 10 * TAU, r = P(Math.cos(q), Math.sin(q), 0);return bar(r.clone().multiplyScalar(26).setZ(-434), r.clone().multiplyScalar(68).setZ(-432), 7, 12, 2, Z); })),
    (x, y, z) => Math.hypot(x, y, (z + 443) * 1.35) - 37, window_(1), window_(-1), rod(P(0, 0, -370), P(0, 0, -500), 14)), P(-78, -78, -498), P(78, 78, -380), Math.min(Q, 3)));
  for (let i = 0; i < 10; i++) { const q = i / 10 * TAU;k.add('zinc', bolt(P(66 * Math.cos(q), 66 * Math.sin(q), -434), OUT, 9)); }
  own(diff, 'diffCase');
  const bevel = (dir, at, n, r) => { const g = gear({n, m: 2 * r / n, w: 12, taper: .62, core: 9}), q = new THREE.Quaternion().setFromUnitVectors(Z, dir);return g.applyQuaternion(q).translate(at.x, at.y, at.z); };
  k.add('gear', bevel(Z, P(0, 0, -459), 16, 27), bevel(OUT, P(0, 0, -427), 16, 27), bevel(Y, P(0, -22, -443), 10, 17), bevel(P(0, -1, 0), P(0, 22, -443), 10, 17), turned(P(0, -46, -443), Y, [[0, 0], [0, 9], [92, 9], [92, 0]], 28));
  own(diff, 'bevels');
  bearing(k, -386, 24, 41, 20, true);own(diff, 'diffNear');bearing(k, -484, 24, 41, 20, true);own(diff, 'diffFar');
  return root;
}
function bearingRow(k, z, inner, outer) { const r = (inner + outer) / 2, n = 22;for (let i = 0; i < n; i++) { const q = i / n * TAU;k.add('chrome', new THREE.CylinderGeometry(1, 1, WIDE + 1, 6).rotateX(Math.PI / 2).translate(r * Math.cos(q), r * Math.sin(q), z)); } }

// ------------------------------------------------------------------ housings
const round = (c, r) => (x, y) => Math.hypot(x - c.x, y - c.y) - r;
const blend = (k, ...f) => (x, y) => { let d = f[0](x, y);for (let i = 1; i < f.length; i++) { const e = f[i](x, y), h = Math.max(k - Math.abs(d - e), 0) / k;d = Math.min(d, e) - h * h * k * .25; } return d; };
const RAILS = P(-22, 92, 0);
const joint = blend(46, round(MAIN, 62), round(COUNTER, 80), round(DIFF, 107), round(RAILS, 52)); // outline where the two housings meet
const tail = blend(40, round(MAIN, 62), round(COUNTER, 66), round(P(110, -8, 0), 44), round(RAILS, 50));
const hull = blend(30, round(MAIN, 146), (x, y) => { const q = Math.abs(x) - (128 - Math.max(0, y - 40) * .2), t = Math.max(q, y - 196, -y - 60);return t - 18; });
const wall = (d, a, b, r) => { const q = Math.max(a, b);return Math.hypot(Math.max(d + r, 0), Math.max(q + r, 0)) + Math.min(Math.max(d, q) + r, 0) - r; };
/** points spaced along an outline, a little outside it */
const along = (f, n, off, c = P(38, 18, 0)) => Array.from({length: n}, (_, i) => { const a = (i + .35) / n * TAU;let lo = 0, hi = 320;for (let j = 0; j < 30; j++) { const m = (lo + hi) / 2;if (f(c.x + m * Math.cos(a), c.y + m * Math.sin(a)) < off) lo = m;else hi = m; } return P(c.x + lo * Math.cos(a), c.y + lo * Math.sin(a), 0); });
const EARS = along(joint, 14, 5), TOP = [[-148, 40], [-118, 140], [-98, 214], [98, 214], [118, 140], [148, 40], [138, -48], [-138, -48]].map(([x, y]) => P(x, y, 0));
const at = (p, z) => P(p.x, p.y, z);

/** clutch housing: bolts to the engine, carries one end of every shaft */
export function buildBell(Q) {
  const root = new THREE.Group(), k = new Kit(), step = Math.min(Q + .4, 4.4);
  const shell = (x, y, z) => { const u = Math.min(1, Math.max(0, (z + 300) / (JOINT + 300))), s = u * u * (3 - 2 * u);return wall(hull(x, y) * (1 - s) + joint(x, y) * s, z + 254, JOINT - z, 4); };
  const inside = (x, y, z) => { const u = Math.min(1, Math.max(0, (z - 14 + 300) / (JOINT + 300))), s = u * u * (3 - 2 * u);return Math.max(hull(x, y) * (1 - s) + joint(x, y) * s + 9, -z - 352); }, pocket = (x, y, z) => Math.max(joint(x, y) + 8, z + 368);
  const seats = [[MAIN, 38], [COUNTER, 37], [DIFF, 49]];
  const ribs = [[MAIN, .9], [MAIN, 3.9], [MAIN, 4.9], [COUNTER, 1.6], [COUNTER, .6], [DIFF, 5.6], [DIFF, 4.7], [DIFF, 3.7]].map(([c, a]) => bar(at(c, -372), P(c.x + 74 * Math.cos(a), c.y + 74 * Math.sin(a), -372), 6, 18, 2, Z));
  const body = fuse(8, shell, (x, y, z) => wall(joint(x, y) - 5, z - JOINT - 14, JOINT - z, 2), (x, y, z) => wall(hull(x, y) - 4, z + 254, -268 - z, 2), ...EARS.map(p => drum(at(p, JOINT), at(p, JOINT + 26), 11, 2)), ...TOP.map(p => drum(at(p, -254), at(p, -286), 13, 2)),
    bar(P(-120, 128, -276), P(-96, 60, -384), 10, 30, 3, Z), bar(P(30, 206, -276), P(-10, 150, -384), 10, 34, 3, Z), bar(P(96, 200, -276), P(84, 146, -386), 10, 30, 3, Z));
  const arms = [bar(P(-60, 92, -362), P(-140, 124, -362), 22, 16, 4, Z), bar(P(-60, 80, -362), P(-140, 60, -362), 22, 16, 4, Z)];
  const field = fuse(4, carve(3, fuse(8, body, ...arms), inside, pocket, rod(P(-128, 92, -240), P(-128, 92, -330), 36), bar(P(-92, 90, -332), P(-190, 90, -332), 46, 44, 8, Y)), both((x, y, z) => Math.max(joint(x, y) + 4, z + 360), fuse(5, ...seats.map(([c, r]) => drum(at(c, -360), at(c, -388), r, 2)), ...ribs)));
  k.add('alloy', cast(carve(1.5, field, ...seats.map(([c, r]) => rod(at(c, -371), at(c, -430), r - 7)), rod(P(0, 0, -300), P(0, 0, -420), 17), rod(at(DIFF, -200), at(DIFF, -420), 18), rod(P(-140, 124, -420), P(-140, 124, -340), 4), rod(P(-140, 60, -420), P(-140, 60, -340), 4), ...EARS.map(p => rod(at(p, -380), at(p, -420), 4.4))), P(-196, -178, -404), P(262, 238, -246), step));
  for (const p of TOP) k.add('zinc', bolt(at(p, -287), OUT, 11));
  k.into(node(root, 'bellBody'), centre);
  // Slave cylinder pushing the clutch fork, with its rubber boot, bleeder and bracket.
  const a = P(-206, 96, -390), b = P(-150, 92, -346), d = b.clone().sub(a).normalize();
  k.add('alloy', cast(carve(1, fuse(6, drum(a, b, 16, 3), boss(a.clone().addScaledVector(d, 8).add(P(-4, 18, 0)), Y, 8, 22, 2), bar(b.clone().addScaledVector(d, -20), P(-138, 124, -372), 16, 12, 3), bar(b.clone().addScaledVector(d, -20), P(-138, 60, -372), 16, 12, 3)), rod(P(-138, 124, -420), P(-138, 124, -330), 4.4), rod(P(-138, 60, -420), P(-138, 60, -330), 4.4)), P(-232, 40, -418), P(-116, 142, -322), 2.6));
  k.add('zinc', bolt(P(-138, 124, -379), OUT, 8, 26), bolt(P(-138, 60, -379), OUT, 8, 26), turned(a.clone().add(P(2, 30, 4)), Y, [[0, 4], [0, 6], [8, 6], [8, 3], [18, 3], [18, 0]], 16));
  k.add('rubber', bellows(b, d, 16, 9, 22, 4), turned(a.clone().add(P(2, 46, 4)), Y, [[0, 4], [0, 5], [8, 5], [10, 0]], 14));
  k.into(node(root, 'slave'), centre);return root;
}

/** gearbox housing, shift cover, plugs, switch and cable stay */
export function buildCase(Q) {
  const root = new THREE.Group(), k = new Kit(), step = Math.min(Q + .4, 4.4);
  const shell = (x, y, z) => { const u = Math.min(1, Math.max(0, (-z - 424) / 62)), s = u * u * (3 - 2 * u), draft = Math.max(0, -z - 470) * .03;return wall(joint(x, y) * (1 - s) + tail(x, y) * s + draft, z - JOINT, END - z, 9); };
  const body = fuse(9, shell, (x, y, z) => wall(joint(x, y) - 5, z - JOINT, JOINT - 13 - z, 2),
    ...EARS.map(p => drum(at(p, JOINT), at(p, JOINT - 24), 11, 2)), ...EARS.map(p => { const c = p.clone().lerp(P(38, 18, 0), .2);return bar(at(p, JOINT - 14), at(c, JOINT - 74), 5, 14, 1.5, p.clone().sub(P(38, 18, 0)).normalize()); }),
    drum(at(MAIN, -640), at(MAIN, -664), 46, 5), drum(at(COUNTER, -640), at(COUNTER, -658), 42, 5), drum(at(DIFF, -440), at(DIFF, -506), 54, 5),
    bar(P(-12, 116, -500), P(-12, 116, -582), 104, 74, 10), bar(P(-70, 60, -540), P(-70, 60, -600), 34, 46, 9), // tower for the shift cover; pads for the detents
    boss(P(58, 144, -470), Y, 15, 44, 3), boss(P(70, 134, -590), Y, 15, 52, 3), boss(P(-64, 112, -604), Y, 13, 40, 3), bar(P(118, 60, -560), P(150, 74, -560), 44, 18, 6), // mount studs and lug
    ...[-476, -516, -556, -596].map(z => bar(P(96, 96, z), P(122, 30, z), 6, 12, 2, X)), ...[-452, -500, -548, -596].map(z => bar(P(-66, -20, z), P(20, -66, z), 6, 9, 2)));
  k.add('alloy', cast(carve(1.5, body, rod(at(DIFF, -480), at(DIFF, -530), 32), (x, y, z) => Math.max(joint(x, y) + 13, -z - 422), drum(at(MAIN, -660), at(MAIN, -680), 34, 2), drum(at(COUNTER, -655), at(COUNTER, -675), 20, 2)), P(-140, -148, -672), P(252, 176, -386), step));
  k.add('steel', turned(at(MAIN, -661), OUT, [[-1, 0], [-1, 33], [1.5, 33], [1.5, 12], [3, 11], [3, 0]], 48));k.add('black', turned(at(COUNTER, -650), OUT, [[0, 0], [0, 19.5], [5, 19.5], [6, 13], [3, 12], [3, 0]], 36));
  k.add('rubber', turned(at(DIFF, -500), OUT, [[0, 33], [0, 20], [6, 20], [8, 24], [6, 28], [7, 33]], 48));
  EARS.forEach(p => k.add('zinc', bolt(at(p, JOINT - 25), OUT, 9)));
  k.into(node(root, 'caseBody'), centre);
  // Shift cover on top, with the select lever's shaft and the breather.
  k.add('alloy', cast(carve(1.5, fuse(6, bar(P(-12, 158, -500), P(-12, 158, -582), 104, 11, 4), bar(P(-16, 170, -520), P(-16, 170, -574), 66, 26, 8), boss(P(-2, 178, -532), Y, 14, 34, 2), boss(P(-34, 182, -566), Y, 8, 40, 2)), (x, y, z) => rod(P(-12, 158, -541), P(-12, 158, -541), 1)(x, y, z)), P(-72, 146, -590), P(48, 210, -492), 2.8));
  for (const [x, z] of [[-56, -508], [32, -508], [-56, -574], [32, -574]]) k.add('zinc', bolt(P(x, 164, z), Y, 7));
  k.add('steel', turned(P(-2, 190, -532), Y, [[0, 0], [0, 7.8], [22, 7.8], [22, 0]], 24));k.add('zinc', plate([[-13, -13], [13, -13], [9, 48], [-9, 48]], [[0, 40, 4]], 5, {at: P(-2, 208, -532), u: Z, v: P(-1, 0, 0)}), turned(P(-42, 204, -532), Y, [[0, 0], [0, 4], [22, 4], [22, 6], [25, 6], [25, 0]], 16));
  k.add('black', turned(P(-34, 200, -566), Y, [[0, 9], [0, 11], [14, 11], [16, 8], [16, 0]], 24));
  k.into(node(root, 'shiftCover'), centre);
  // Shift arm lever with its dust boot, counterweighted at both ends.
  k.add('alloy', cast(boss(P(-68, 120, -541), X, 18, 26, 3), P(-90, 96, -566), P(-50, 144, -516), 3));
  k.add('rubber', bellows(P(-80, 120, -541), P(-1, 0, 0), 15, 10, 38, 6));k.add('steel', turned(P(-70, 120, -541), P(-1, 0, 0), [[0, 7.9], [78, 7.9], [78, 0]], 24));
  k.add('iron', cast(fuse(7, bar(P(-146, 72, -541), P(-146, 168, -541), 22, 10, 4, X), boss(P(-146, 120, -541), X, 14, 24, 2), boss(P(-146, 70, -541), Z, 15, 44, 5), boss(P(-146, 170, -541), Z, 13, 34, 4)), P(-172, 48, -572), P(-126, 192, -510), 2.8));
  k.add('zinc', turned(P(-146, 170, -556), OUT, [[0, 0], [0, 5], [24, 5], [24, 0]], 18));
  k.into(node(root, 'shiftLever'), centre);
  // Detent screws, back-up lamp switch, oil plugs, mount studs, cable stay.
  for (const z of [-552, -576, -596]) k.add('zinc', bolt(P(-90, 62, z), P(-1, 0, 0), 9));
  k.add('zinc', bolt(P(-60, -34, -470), P(-.8, -.6, 0).normalize(), 15), bolt(P(-62, 20, -626), P(-1, 0, 0), 18), turned(P(-62, 98, -488), P(-1, .3, 0).normalize(), [[0, 0], [0, 12], [10, 12], [10, 0]], 6));
  k.add('black', turned(P(-71, 100.5, -488), P(-1, .3, 0).normalize(), [[0, 8], [20, 9], [26, 6], [40, 4], [40, 0]], 24), bent([P(-108, 112, -488), P(-128, 124, -480), P(-120, 158, -452), P(-84, 188, -420)], 3));
  for (const [x, y, z, l] of [[58, 166, -470, 52], [70, 160, -590, 62], [-64, 132, -604, 40]]) k.add('zinc', thread(P(x, y, z), Y, 5, l), nut(P(x, y, z), Y, 10));
  k.add('enamel', plate([[-40, 0], [40, 0], [40, 30], [22, 30], [18, 58], [2, 58], [-2, 30], [-14, 30], [-18, 58], [-34, 58], [-40, 30]], [[-28, 10, 4.5], [28, 10, 4.5]], 4, {at: P(-74, 168, -470), u: Z, v: Y}), plate([[-40, 0], [40, 0], [40, 44], [-40, 44]], [], 4, {at: P(-74, 167, -470), u: Z, v: X}));
  k.into(node(root, 'caseFittings'), centre);return root;
}

/** release bearing and fork: they press the clutch open */
export function buildRelease() {
  const root = new THREE.Group(), k = new Kit(), z = -352;
  k.add('steel', turned(P(0, 0, z), Z, [[-10, 18], [-10, 34], [2, 34], [5, 31], [9, 30], [10, 24], [10, 19]], 56));k.add('iron', turned(P(0, 0, z - 8), OUT, [[0, 34], [0, 26], [6, 25], [6, 21], [16, 21], [16, 17.5], [-4, 17.5]], 48));
  k.into(node(root, 'releaseBearing'), centre);
  const arm = fuse(5, limb([[P(20, -34, z - 14), 6], [P(27, 0, z - 16), 7], [P(8, 34, z - 18), 8], [P(-40, 58, z - 20), 10], [P(-100, 82, z - 16), 9], [P(-150, 94, z - 8), 9]]), limb([[P(-22, -30, z - 14), 6], [P(-28, 0, z - 16), 7], [P(-26, 34, z - 18), 8], [P(-52, 62, z - 20), 9]]));
  k.add('iron', cast(carve(2, both(arm, (x, y, h) => Math.abs(h - z + 15) - 8), rod(P(-60, 66, z - 40), P(-128, 88, z - 40), 0)), P(-166, -46, z - 34), P(40, 110, z + 4), 2.4));
  k.add('zinc', turned(P(-46, 60, z - 34), Z, [[0, 0], [0, 8], [6, 8], [6, 5], [14, 5], [17, 0]], 6));
  k.into(node(root, 'releaseFork'), centre);return root;
}

/** pedal side of the clutch, pipe across the bay, gear lever and its two cables */
export function buildClutchLines() {
  const root = new THREE.Group(), k = new Kit(), m = (x, y = 0, z = 0) => V(1300, 812, 300).add(P(x, y, z));
  k.add('alloy', cast(fuse(5, drum(m(40), m(-44), 15, 3), bar(m(30, -26), m(30, 26), 40, 8, 3, X), boss(m(-20, 14), Y, 9, 20, 2)), m(-60, -44, -34), m(52, 44, 34), 2.6));
  for (const s of [-18, 18]) k.add('zinc', nut(m(25, s, 0), P(-1, 0, 0), 8, {stud: 3}));
  const r = m(-66, 6, 44);k.add('plastic', turned(r, Y, [[0, 0], [0, 14], [6, 20], [28, 20], [28, 0]], 40));k.add('black', turned(r.clone().add(P(0, 28, 0)), Y, [[0, 20], [0, 24], [9, 24], [11, 20], [11, 0]], 40), bent([r.clone().add(P(0, 2, 0)), r.clone().add(P(8, -14, -8)), m(-40, 6, 20), m(-22, 14, 4)], 5));
  k.add('steel', turned(m(40), X, [[0, 0], [0, 4], [70, 4], [70, 0]], 16));
  k.into(node(root, 'master'), centre);
  const pipe = pts => bent(pts, 3, {seg: 10, n: pts.length * 14, tension: .25});
  k.add('zinc', pipe([m(-46), m(-62, 0, -10), V(1210, 806, 200), V(1210, 806, -150), V(1190, 790, -220), V(1060, 700, -270)]), turned(m(-54), X, [[0, 0], [0, 7], [12, 7], [12, 0]], 6));
  k.add('rubber', bent([V(1060, 700, -270), V(980, 640, -290), V(820, 560, -306), V(680, 500, -290), P(-200, 128, -392), P(-206, 122, -386)], 6.5, {seg: 14}));
  k.into(node(root, 'clutchPipe'), centre);
  // Gear lever on its seat in the tunnel, and the two cables to the gearbox.
  const l = (x, y, z = 0) => V(1985, 360, 0).add(P(x, y, z));
  k.add('enamel', plate([[-120, -62], [120, -62], [120, 62], [-120, 62]], [[-100, -46, 4], [100, -46, 4], [-100, 46, 4], [100, 46, 4]], 3, {at: l(0, 0), u: X, v: Z}), bar && cast(fuse(6, boss(l(0, 14), Y, 30, 30, 4), bar(l(-60, 8, 40), l(60, 8, 40), 10, 16, 3)), l(-72, -6, -36), l(72, 36, 52), 3.4));
  k.add('chrome', bent([l(0, 20), l(0, 110), l(-26, 190), l(-34, 268)], 5.5));k.add('leather', cast(carve(5, fuse(10, limb([[l(-31, 226), 12.5], [l(-34, 254), 16], [l(-37, 284), 25], [l(-39, 300), 26.5]]), bar(l(-38, 290), l(-40, 318), 47, 47, 20, X)), bar(l(-41, 322), l(-42, 350), 70, 70, 3, X)), l(-76, 208, -34), l(-4, 334, 34), 1.8)).add('steel', turned(l(-31, 222), P(-.08, 1, 0), [[0, 9], [0, 14.5], [6, 14.5], [6, 9]], 32));
  { // the pattern, let into the flat top: 1 3 5 over 2 4 R as the driver reads it
    const on = (x, z) => l(-41 + x, 322.2 + x * .036, z), pen = (...p) => k.add('steel', bent(p, .55, {seg: 5, n: Math.max(1, p.length - 1), tension: 0}));
    for (const z of [-8, 0, 8]) pen(on(-5, z), on(5, z));pen(on(0, -8), on(0, 8));
    for (const [c, x, z] of [['1', -7, 8], ['3', -7, 0], ['5', -7, -8], ['2', 11.5, 8], ['4', 11.5, 0], ['R', 11.5, -8]]) for (const line of strokes(c, .62)) pen(...line.map(([u, v]) => on(x - v * 4.6, z - (u - .31) * 4.6)));
    k.add('steel', bent([on(-15, -14), on(-15, 14), on(15, 14), on(15, -14)], .6, {closed: true, tension: .15, n: 48, seg: 5})); }
  k.add('rubber', spun(l(0, 26), Y, [[0, 40], [8, 36], [18, 38], [26, 28], [36, 30], [46, 20], [56, 21], [66, 9]], 40, 5));
  k.into(node(root, 'gearLever'), centre);
  for (const [z, end] of [[24, P(-62, 206, -470)], [-24, P(-78, 206, -494)]]) {
    k.add('black', bent([l(-60, 12, z), l(-240, 0, z), V(1500, 480, z * 1.4), V(1340, 640, -100 + z), V(1130, 660, -250 + z * .5), end.clone().add(P(90, 10, 6)), end], 6.5, {seg: 12, n: 110}));
    k.add('zinc', turned(end, P(-1, 0, 0), [[0, 9], [14, 9], [14, 4], [40, 4], [40, 0]], 18));
  }
  k.into(node(root, 'cables'), centre);return root;
}
