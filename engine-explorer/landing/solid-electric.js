// Electrical system as solid parts, in car space: battery, boxes, looms, lamps, horns, wipers, starter.
//
// Sources. Parts, order and shape: the 1993 EX 5-speed parts catalogue (battery, fuse box and relays,
// headlight, front turn light, taillight, windshield wiper, washer, starter motor, wire harness) and the
// location pages of the 1991 and 1992 workshop manuals: battery behind the right headlamp, relay box on
// the bulkhead, fuse box at the driver's left foot, looms along both wings and the left sill to the tail.
// APPROXIMATE, because no drawing gives them: all sizes, the exact run and thickness of each loom, the
// number of plugs, and the outline of the lamps, which follows the drawn bodywork.
import * as THREE from 'three';
import {CRANK_H, CRANK_S, nose, over, SIDE, tail} from './car-lines.js';
import {lampTop} from './body-shape.js';
import {bar, bent, block, bolt, boss, carve, cast, drum, fuse, Kit, limb, nut, P, plate, rod, sheet, spun, trace, turned} from './solid.js';

const TAU = Math.PI * 2, X = P(1, 0, 0), Y = P(0, 1, 0), Z = P(0, 0, 1), FRONT = P(-1, 0, 0), IN = P(0, 0, -1), DOWN = P(0, -1, 0), O = P(0, 0, 0);
const V = (s, h, z) => P(s - CRANK_S, h - CRANK_H, z);
const PLUS = V(556, 656, -520), RELAY = V(1214, 742, -300), FUSE = V(1486, 600, 712);
/** the looms, thickest first: [path, radius, dots]. The page sends its moving dots along the same paths. */
export const LOOMS = {
  main: [[PLUS, V(620, 690, -640), V(800, 724, -672), V(1000, 742, -668), V(1160, 748, -560), V(1214, 742, -380), RELAY], 9, 15],
  cowl: [[RELAY, V(1290, 760, -180), V(1330, 800, 60), V(1340, 800, 380), V(1360, 760, 600), V(1420, 690, 700), FUSE], 10, 22],
  right: [[PLUS, V(470, 670, -610), V(330, 660, -640), V(250, 640, -560)], 6, 8],
  nose: [[V(330, 660, -640), V(300, 560, -520), V(232, 520, -330), V(226, 516, 0), V(232, 520, 330), V(300, 560, 520), V(330, 640, 600), V(250, 640, 560)], 6.5, 28],
  left: [[FUSE, V(1380, 720, 700), V(1150, 742, 684), V(860, 740, 690), V(560, 700, 672), V(330, 640, 600)], 7, 24],
  sill: [[FUSE, V(1540, 330, 726), V(1700, 232, 730), V(2400, 226, 734), V(3040, 236, 728), V(3230, 420, 690), V(3420, 700, 668), V(3760, 760, 676), V(4200, 800, 690), V(4440, 820, 640)], 9, 52],
  tail: [[V(4200, 800, 690), V(4360, 700, 560), V(4470, 660, 200), V(4470, 660, -200), V(4440, 760, -520), V(4440, 820, -640)], 6, 26],
  dash: [[FUSE, V(1540, 760, 600), V(1600, 840, 420), V(1600, 846, 160), V(1600, 850, -240), V(1520, 740, -640), V(1480, 520, -700)], 9, 24],
  coil: [[PLUS, V(640, 690, -440), V(740, 712, -300), V(820, 650, -170)], 6, 8],
};
const plug = (k, at, dir = X, wide = 22) => { const q = new THREE.Quaternion().setFromUnitVectors(X, dir.clone().normalize());for (const g of [block(O, 26, 15, wide, 2.5), block(P(18, 0, 0), 14, 11, wide - 6, 1.5), block(P(-2, 9, 0), 14, 4, 8, 1)]) k.add('black', g.applyQuaternion(q).translate(at.x, at.y, at.z)); };
/** a relay: small can on its plug-in base */
const relay = (k, at, w = 24, h = 30, d = 24, finish = 'black') => k.add(finish, block(at.clone().add(P(0, h / 2, 0)), w, h, d, 2)).add('resin', block(at.clone().add(P(0, 1, 0)), w + 3, 5, d + 3, 1));

export function buildElectric(Q) {
  const root = new THREE.Group(), k = new Kit(), step = Math.min(Q, 3.4);
  // Battery: ribbed case, lid with six plugs, posts, clamps, tray, hold-down bar with its two hooks.
  const c = V(596, 530, -562), at = (x, y, z) => c.clone().add(P(x, y, z));
  k.part('battery');k.add('plastic', cast(carve(2, fuse(3, bar(at(0, -14, -112), at(0, -14, 112), 166, 148, 6), ...[-90, -60, -30, 0, 30, 60, 90].map(z => bar(at(-84, -70, z), at(-84, 40, z), 5, 6, 1.5, Z)), ...[-90, -60, -30, 0, 30, 60, 90].map(z => bar(at(84, -70, z), at(84, 40, z), 5, 6, 1.5, Z)))), at(-92, -94, -120), at(92, 66, 120), step));
  k.add('black', block(at(0, 66, 0), 172, 22, 228, 4), block(at(-8, 79, 0), 40, 8, 196, 3));
  for (let i = 0; i < 6; i++) k.add('resin', turned(at(-8, 82, -80 + i * 32), Y, [[0, 0], [0, 11], [5, 11], [6, 9], [6, 0]], 24));
  for (const [z, finish] of [[42, 'signal'], [-88, 'black']]) { const p = at(-44, 76, z);k.add('steel', turned(p, Y, [[0, 11], [6, 9.5], [22, 8.5], [22, 0]], 28), turned(p.clone().add(P(0, 7, 0)), Y, [[0, 9], [0, 15], [12, 15], [12, 9]], 28), block(p.clone().add(P(-22, 13, 0)), 22, 11, 18, 2)).add('zinc', bolt(p.clone().add(P(-24, 12, 9)), Z, 6, 24));if (finish === 'signal') k.add('signal', cast(carve(2, bar(p.clone().add(P(-30, 22, 0)), p.clone().add(P(20, 22, 0)), 36, 24, 7), bar(p.clone().add(P(-34, 10, 0)), p.clone().add(P(14, 10, 0)), 28, 26, 4)), p.clone().add(P(-34, 4, -22)), p.clone().add(P(24, 38, 22)), 2.6)); }
  k.part('batteryTray');k.add('enamel', cast(fuse(5, bar(at(0, 82, -140), at(0, 82, 140), 26, 6, 2), bar(at(0, 86, -130), at(0, 86, 130), 8, 10, 2)), at(-18, 74, -146), at(18, 96, 146), step));
  for (const z of [-132, 132]) k.add('zinc', bent([at(0, 104, z), at(0, 0, z), at(0, -84, z), at(-8, -96, z), at(-16, -92, z)], 3.4, {seg: 10}), nut(at(0, 85, z), Y, 6));
  k.add('black', cast(carve(3, bar(at(0, -92, -128), at(0, -92, 128), 200, 34, 8), bar(at(0, -76, -119), at(0, -76, 119), 180, 34, 5)), at(-106, -114, -134), at(106, -70, 134), step));
  for (const z of [-90, 90]) k.add('enamel', block(at(0, -118, z), 150, 18, 34, 3)).add('zinc', bolt(at(-62, -108, z), Y, 8), bolt(at(62, -108, z), Y, 8));
  k.part('batteryCables');k.add('black', bent([at(-66, 90, -88), at(-104, 74, -100), at(-112, 0, -130), at(-70, -110, -150)], 7, {seg: 14}), bent([PLUS, V(520, 676, -470), V(560, 640, -400), V(620, 540, -330), V(660, 454, -300), V(672, 436, -262)], 7.5, {seg: 14, n: 60}));

  // Starter on the bell housing, solenoid riding on top.
  k.part('starter');const e = P(-154, 76, -350 + SIDE), st = (x, y, z) => e.clone().add(P(x, y, z));
  k.add('alloy', cast(carve(2, fuse(9, drum(st(0, 0, -6), st(0, 0, -62), 39, 5), drum(st(-6, 46, -10), st(-6, 46, -58), 27, 4), bar(st(0, 48, -6), st(0, -58, -6), 40, 14, 4, Z)), rod(st(0, 42, 30), st(0, 42, -40), 5), rod(st(0, -48, 30), st(0, -48, -40), 5.5)), st(-46, -68, -70), st(46, 80, 6), step));
  k.add('enamel', turned(st(0, 0, -60), IN, [[0, 38], [0, 41], [108, 41], [110, 39]], 56)).add('steel', turned(st(0, 0, -168), IN, [[0, 41], [2, 42.5], [26, 42.5], [31, 36], [33, 16], [36, 14], [36, 0]], 56), turned(st(-6, 46, -56), IN, [[0, 26], [72, 26], [74, 22]], 44)).add('black', turned(st(-6, 46, -130), IN, [[0, 24], [14, 22], [16, 0]], 36));
  for (const [x, y] of [[12, 12], [-16, -4]]) k.add('zinc', nut(st(-6 + x, 46 + y, -144), IN, 8, {stud: 7}));for (const x of [-30, 30]) k.add('zinc', bolt(st(x, 26, -198), IN, 5));k.add('zinc', bolt(st(0, -48, -14), IN, 10));

  // Relay box on the bulkhead: tub, open lid tilted behind it, rows of fuses and relays inside.
  k.part('relayBox');const r = (x, y, z) => RELAY.clone().add(P(x, y, z));
  k.add('black', cast(carve(2, bar(r(0, -20, -96), r(0, -20, 96), 128, 60, 9), bar(r(0, 0, -89), r(0, 0, 89), 114, 60, 5)), r(-68, -54, -102), r(68, 12, 102), step), block(r(0, -14, 0), 112, 10, 176, 2));
  [[-34, -66], [-34, -32], [-34, 2], [0, -66], [0, -30]].forEach(([x, z], i) => relay(k, r(x, -8, z), 26, 32 + i % 2 * 6, 26, i % 3 ? 'black' : 'resin'));
  ['yellow', 'blue', 'signal', 'green', 'yellow', 'signal', 'blue', 'yellow', 'green', 'signal'].forEach((f, i) => k.add(f, block(r(32 + (i % 2) * 18, -2, -74 + (i >> 1) * 17), 13, 14, 6, 1)));
  for (const [z, f] of [[36, 'blue'], [58, 'signal'], [78, 'yellow']]) k.add(f, block(r(-10, 2, z), 30, 22, 15, 2));
  k.add('zinc', plate([[-26, -14], [26, -14], [26, 14], [-26, 14]], [[14, 0, 4]], 3, {at: r(74, -30, 40), u: Y, v: Z}), plate([[-26, -14], [26, -14], [26, 14], [-26, 14]], [[14, 0, 4]], 3, {at: r(74, -30, -40), u: Y, v: Z}));

  // Fuse box beside the driver's left foot, facing the cabin.
  k.part('fuseBox');const f = (x, y, z) => FUSE.clone().add(P(x, y, z));
  k.add('resin', cast(carve(2, fuse(5, bar(f(0, -120, 6), f(0, 120, 6), 112, 34, 6, Z), bar(f(-6, 126, 4), f(-6, 150, 4), 70, 26, 5, Z)), ...[60, 34, 8].map(y => bar(f(-44, y, -14), f(44, y, -14), 14, 19, 2))), f(-62, -128, -18), f(62, 158, 30), step));
  ['yellow', 'blue', 'signal', 'yellow', 'green', 'blue', 'signal', 'yellow'].forEach((n, i) => [60, 34, 8].forEach((y, j) => k.add(['yellow', 'blue', 'signal', 'green'][(i * 3 + j * 5) % 4], block(f(-38 + i * 11, y, -13), 6, 14, 13, 1))));
  for (const [x, y] of [[-30, 96], [2, 96], [34, 96]]) k.add('black', block(f(x, y, -24), 26, 30, 32, 2));k.add('black', block(f(0, -44, -22), 86, 62, 26, 3), block(f(0, -98, -18), 80, 24, 24, 2));
  for (const x of [-30, 0, 30]) plug(k, f(x, -122, 0), DOWN, 24);
  // Engine computer under the passenger's feet, airbag unit in the tunnel, main relay behind the dash.
  k.part('ecu');k.add('alloy', cast(carve(1.5, fuse(3, bar(V(1470, 306, -560), V(1470, 306, -360), 160, 30, 4), ...[-530, -500, -470, -440, -410, -380].map(z => bar(V(1400, 322, z), V(1540, 322, z), 5, 5, 1)))), V(1384, 286, -566), V(1556, 330, -354), step)).add('black', block(V(1560, 306, -510), 22, 22, 70, 3), block(V(1560, 306, -420), 22, 22, 56, 3));
  k.part('srsUnit');k.add('alloy', block(V(1760, 306, 0), 124, 44, 96, 5)).add('yellow', block(V(1690, 306, 0), 24, 24, 60, 3));k.part('mainRelay');k.add('black', block(V(1560, 720, 470), 34, 52, 60, 4), block(V(1540, 660, -620), 60, 46, 34, 4));

  // Looms with tape bands and side plugs.
  for (const [name, [path, rad]] of Object.entries(LOOMS)) {
    k.part(['sill', 'tail'].includes(name) ? 'loomFloor' : ['cowl', 'dash'].includes(name) ? 'loomDash' : 'loomEngine');
    k.add('black', bent(path, rad, {seg: 14, n: path.length * 14}));const curve = new THREE.CatmullRomCurve3(path, false, 'catmullrom', .35), l = curve.getLength(), n = Math.floor(l / 190);
    for (let i = 1; i <= n; i++) { const u = i / (n + 1), p = curve.getPointAt(u), d = curve.getTangentAt(u);k.add('resin', turned(p.clone().addScaledVector(d, -7), d, [[0, rad], [1, rad + 2], [13, rad + 2], [14, rad]], 20));if (i % 2) { const side = d.clone().cross(Y).normalize().multiplyScalar(i % 4 > 2 ? 1 : -1), e = p.clone().addScaledVector(side, 46).add(P(0, i % 3 ? -34 : -52, 0)).addScaledVector(d, 26);k.add('black', bent([p, p.clone().addScaledVector(side, 24).addScaledVector(d, 12).add(P(0, -6, 0)), e], 3.4, {seg: 8, n: 12}));plug(k, e, side.clone().add(P(0, -1, 0)), 18); } }
  }
  // Two horns behind the bumper.
  k.part('horns');for (const s of [1, -1]) { const h = V(196, 430, s * 250);k.add('black', spun(h, FRONT, [[0, 0], [0, 26], [8, 40], [20, 46], [26, 46], [30, 40], [34, 24], [36, 0]], 48, 4)).add('steel', turned(h.clone().add(P(-20, 0, 0)), FRONT, [[0, 46], [0, 50], [5, 50], [5, 46]], 48)).add('zinc', nut(h.clone().add(P(-35, 0, 0)), FRONT, 7), plate([[-14, -8], [14, -8], [14, 74], [-14, 74]], [[0, 60, 5]], 3, {at: h.clone().add(P(4, 0, 0)), u: Z, v: Y}));plug(k, h.clone().add(P(14, -20, 0)), X, 16); }

  // Washer bottle ahead of the left wheel, with its pump and filler neck.
  k.part('washer');k.add('plastic', cast(fuse(20, bar(V(480, 300, 690), V(480, 420, 690), 120, 100, 24, Z), bar(V(500, 420, 680), V(520, 480, 672), 70, 64, 20, Z)), V(400, 280, 630), V(600, 516, 760), step)).add('resin', turned(V(520, 470, 672), P(.12, 1, -.06), [[0, 22], [150, 22], [152, 26], [170, 26], [170, 22]], 32), turned(V(538, 640, 662), P(.12, 1, -.06), [[0, 28], [8, 28], [10, 24], [10, 0]], 32)).add('black', turned(V(452, 330, 632), Y, [[0, 0], [0, 15], [50, 15], [54, 10], [54, 0]], 28));
  k.into(root, O);return root;
}

/** what sits on the outside of the body: lamps and wipers. Named halves, so they can leave with the bumpers. */
export function buildLamps(Q) {
  const root = new THREE.Group(), front = new THREE.Group(), rear = new THREE.Group(), blades = new THREE.Group();front.name = 'lampsF';rear.name = 'lampsR';blades.name = 'wipers';root.add(front, rear, blades);
  let k = new Kit();const back = new Kit(), step = Math.min(Q, 3.4);
  // Wipers: frame, motor, links, arms and blades resting on the glass.
  const w = z => V(1262, 846, z), piv = [430, -190];
  k.part('wiperMotor');k.add('alloy', cast(fuse(9, limb([[w(470), 9], [w(300), 11], [w(100), 11], [w(-230), 9]]), ...piv.map(z => boss(w(z), Y, 17, 46, 3)), bar(w(400), w(230), 74, 8, 3)), V(1210, 812, -260), V(1310, 878, 500), step));
  k.add('steel', turned(w(320).add(P(12, -14, 0)), P(.5, 0, -.86), [[0, 0], [0, 30], [96, 30], [100, 26], [100, 0]], 40)).add('alloy', turned(w(330).add(P(0, -6, 0)), DOWN, [[0, 0], [0, 42], [28, 42], [32, 36], [32, 0]], 44)).add('zinc', bent([w(330).add(P(0, -44, 0)), w(420).add(P(30, -46, 0))], 5), bent([w(330).add(P(-24, -44, 0)), w(-180).add(P(30, -46, 0))], 5));
  k.part('wiperArms');const glass = (s, z) => V(s, over(s, z), z), pane = (s, z) => { const a = glass(s - 8, z), b = glass(s + 8, z);return P(-(b.y - a.y), b.x - a.x, 0).normalize(); };
  for (const [z0, len] of [[430, 540], [-190, 480]]) {
    const stem = w(z0), base = glass(1300, z0).addScaledVector(pane(1300, z0), 20);k.add('enamel', turned(stem.clone().add(P(0, 16, 0)), Y, [[0, 0], [0, 7], [80, 7], [80, 0]], 20)).add('black', turned(stem.clone().add(P(0, 78, 0)), Y, [[0, 0], [0, 12], [10, 11], [13, 6], [14, 0]], 24));
    const line = u => { const z = z0 - len * u * .96, s = 1306 + 26 * u + 16 * Math.sin(u * Math.PI);return glass(s, z).addScaledVector(pane(s, z), 1); }, lift = (u, h) => { const z = z0 - len * u, p = line(u);return p.addScaledVector(pane(1330, z), h); };
    k.add('enamel', cast(limb([[stem.clone().add(P(0, 88, 0)), 12], [lift(.12, 24), 9], [lift(.35, 24), 7], [lift(.52, 22), 5]]), P(440, 520, z0 - len * .6), P(620, 690, z0 + 30), 2.6));
    const blade = [0, .2, .4, .6, .8, 1].map(u => lift(u * .98 + .02, 5));k.add('rubber', bent(blade, 4, {seg: 8, n: 40}));k.add('enamel', bent([.08, .28, .52, .76, .97].map((u, i) => lift(u, [10, 15, 19, 15, 10][i])), 3.6, {seg: 8, n: 40}));for (const u of [.1, .3, .72, .94]) k.add('enamel', bent([lift(u, 4), lift(u, 16)], 3, {seg: 6, n: 2}));
  }
  k.into(blades, O);

  // Lamps. Each lens is a piece of the bodywork; behind it sit the reflector, the bulb and the housing.
  const level = (h, z) => typeof h === 'function' ? h(z) : h;
  const face = (on, z0, z1, h0, h1, s, deep = 0) => (u, v) => { const z = z0 + (z1 - z0) * u, p = on(s * z, level(h0, z) + (level(h1, z) - level(h0, z)) * v);p.x += deep;return p; };
  const pane3 = (finish, on, s, z0, z1, h0, h1, deep, thick = 3) => {
    const f = s > 0 === (on === nose) ? face(on, z0, z1, h1, h0, s, deep) : face(on, z0, z1, h0, h1, s, deep), g = sheet(f, 22, 6, thick);
    if (trace.seen) { const n = 16, round = Array.from({length: 4 * n + 1}, (_, i) => { const e = i >> 4 & 3, q = i % n / n;return f(...[[q, 0], [1, q], [1 - q, 1], [0, 1 - q]][e]); });g.userData.rim = round.slice(1).flatMap((p, i) => [round[i], p]); }
    return k.add(finish, g);
  };
  /** closed tub behind a lens: walls round its edge and a back wall, `depth` along the car */
  const tub = (finish, on, s, z0, z1, h0, h1, depth, thick = 2.5) => {
    const at = (a, b, d) => { const z = (z0 + z1) / 2 + a * (z1 - z0) / 2 * (1 - .07 * d), top = level(h1, z), p = on(s * z, (h0 + top) / 2 + b * (top - h0) / 2 * (1 - .1 * d));p.x += (on === nose ? 1 : -1) * depth * d;return p; };
    const edge = u => { const q = (u % 1) * 4, i = Math.floor(q) % 4, f = (q - Math.floor(q)) * 2 - 1;return [[f, -1], [1, f], [-f, 1], [-1, -f]][i]; }, turn = s > 0 === (on === nose);
    k.add(finish, sheet((u, v) => at(...edge(turn ? 1 - u : u), v), 64, 4, thick), sheet((u, v) => at((turn ? -1 : 1) * (u * 2 - 1), v * 2 - 1, 1), 14, 4, thick));
  };
  const ahead = k;
  for (const s of [1, -1]) {
    k = ahead.part('headlamp');
    // Headlamp: two bowls in one housing under a fluted lens; the corner lamp wraps round the wing.
    pane3('lens', nose, s, 342, 690, 582, lampTop, -1);tub('steel', nose, s, 338, 694, 579, z => lampTop(z) + 3, 116);
    for (const [z, rad] of [[428, 41], [590, 41]]) { const b = nose(s * z, 621);b.x += 96;k.add('bulb', turned(b.clone().add(P(-2, 0, 0)), FRONT, [[0, 5], [30, 5], [33, 3], [33, 0]], 16)).add('chrome', turned(b.clone().add(P(-34, 0, 0)), FRONT, [[0, 0], [0, 9], [9, 9], [11, 0]], 28)).add('black', turned(b.clone().add(P(28, 0, 0)), FRONT, [[0, 0], [0, 17], [10, 17], [12, 26], [22, 26], [24, 12]], 32));plug(k, b.clone().add(P(44, 0, 0)), X, 24); }
    // one mirror pressed into two bowls
    { const z0 = s > 0 ? 343 : 689, z1 = s > 0 ? 689 : 343, flat = face(nose, z0, z1, z => lampTop(z) - 1, 583, s);k.add('reflector', sheet((u, v) => { const p = flat(u, v), z = z0 + (z1 - z0) * u, near = z < 509 ? 428 : 590, r = Math.hypot((z - near) / 86, (p.y + CRANK_H - 621) / 78), wall = Math.max(0, 1 - Math.abs(z - 509) / 7);p.x += Math.max(8, 16 + 78 * Math.sqrt(Math.max(0, 1 - r * r)) - 70 * wall * wall);return p; }, 120, 20, 2)); }
    k.part('cornerLamp');pane3('lens', nose, s, 696, 804, 582, lampTop, 0);tub('steel', nose, s, 694, 800, 579, z => lampTop(z) + 2, 40);pane3('amber', nose, s, 706, 794, 588, z => lampTop(z) - 6, 13);
    // Turn signal in the bumper.
    k.part('turnLamp');pane3('amber', nose, s, 448, 682, 395, 439, 3);tub('black', nose, s, 445, 685, 392, 442, 40);{ const back = face(nose, s > 0 ? 450 : 680, s > 0 ? 680 : 450, 438, 396, s, 26);k.add('reflector', sheet(back, 40, 8, 2)); }k.add('black', turned(nose(s * 565, 417).add(P(44, 0, 0)), X, [[0, 0], [0, 17], [16, 17], [20, 12], [20, 0]], 28));plug(k, nose(s * 565, 417).add(P(72, 0, 0)), X, 20);
    k = back.part('tailLamp');
    // Tail lamps: one on the wing, one on the lid, ribbed, red over amber, with a clear square for reverse.
    pane3('redLens', tail, s, 566, 794, 738, 844, 1, 4);pane3('amber', tail, s, 566, 794, 686, 735, 1, 4);pane3('redLens', tail, s, 310, 554, 738, 844, 1, 4);pane3('amber', tail, s, 436, 554, 686, 735, 1, 4);pane3('lens', tail, s, 310, 432, 686, 735, 1, 4);
    tub('black', tail, s, 563, 797, 683, 847, 58);tub('black', tail, s, 306, 557, 683, 847, 50);pane3('reflector', tail, s, 572, 786, 689, 841, -26, 2);pane3('steel', tail, s, 314, 548, 689, 841, -26, 2);
    for (const [z0, z1] of [[569, 791], [313, 551]]) k.add('black', bent([0, .25, .5, .75, 1].map(u => tail(s * (z0 + (z1 - z0) * u), 736.5).add(P(1, 0, 0))), 1.3, {seg: 5, n: 24}));
    for (const [z, h] of [[650, 804], [650, 712], [430, 804], [372, 712]]) { const b = tail(s * z, h).add(P(-24, 0, 0));k.add('bulb', new THREE.SphereGeometry(9, 16, 12).translate(b.x, b.y, b.z)).add('black', turned(b.clone().add(P(-34, 0, 0)), FRONT, [[-26, 8], [0, 18], [14, 18], [16, 12], [16, 0]], 24)); }
  }
  // Third brake lamp on the rear shelf.
  k.part('stopLamp');k.add('black', cast(carve(2, bar(V(3930, 1050, -84), V(3930, 1050, 84), 70, 44, 12), bar(V(3966, 1050, -74), V(3966, 1050, 74), 30, 30, 4)), V(3890, 1022, -92), V(3972, 1078, 92), step)).add('redLens', block(V(3958, 1050, 0), 6, 30, 148, 1.5));
  ahead.into(front, O);back.into(rear, O);return root;
}
