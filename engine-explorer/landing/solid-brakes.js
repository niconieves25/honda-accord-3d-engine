// Road wheel and the hydraulic half of the brakes, as solid parts.
//
// Sources: 1993 EX 5-speed catalogue plates for the wheel disk (15 x 5 1/2 JJ alloy, reference 6: smooth
// face, a ring of slots, sunken centre), master cylinder and booster, brake lines, ABS modulator; tyre
// 195/60 R15 from Honda's 1993 brochure. APPROXIMATE: slot count, depth of the face, tread pattern,
// booster and modulator size, where the modulator sits and the exact route of the pipes.
import * as THREE from 'three';
import {strokes} from './lettering.js';
import {bar, bellows, bent, block, bolt, boss, carve, cast, drum, fuse, Kit, nut, P, plate, rod, spun, thread, turned} from './solid.js';
import {AXLES, CRANK_H, CRANK_S, WHEEL_H} from './car-lines.js';

const X = P(1, 0, 0), Y = P(0, 1, 0), Z = P(0, 0, 1), DOWN = P(0, -1, 0), FRONT = P(-1, 0, 0), TAU = Math.PI * 2;
const V = (s, h, z) => P(s - CRANK_S, h - CRANK_H, z);

/** wheel with its tyre, turning about z, outside towards +z, tyre centre at 0 */
export function buildWheel(Q) {
  const g = new THREE.Group(), k = new Kit();g.name = 'wheel';
  const SLOTS = 12;
  // The face: a shallow dome, slots cut through near the rim, and a flat cap with the H over the nuts.
  const dome = r => 57 + 20 * Math.cos(r / 183 * Math.PI / 2);
  const disc = (x, y, z) => { const r = Math.hypot(x, y), q = Math.min(1, Math.max(0, (r - 72) / 16)), m = 53 + (dome(r) - 53) * q, e = Math.min(1, Math.max(0, (r - 106) / 18)), deep = 24 * e * e * (3 - 2 * e), d = Math.max(z - m - 7, m - 7 - deep - z) * .72;return Math.max(d, r - 183); };
  const cuts = (x, y, z) => { const a = Math.atan2(y, x), s = TAU / SLOTS, b = a - Math.round(a / s) * s, r = Math.hypot(x, y), u = r * Math.cos(b) - 149, v = Math.abs(r * Math.sin(b)) - 24 - u * .2, q = Math.abs(u) - 18.5;return Math.hypot(Math.max(v + 10, 0), Math.max(q + 10, 0)) + Math.min(Math.max(v, q) + 10, 0) - 10; };
  k.part('wheel');k.add('wheel', cast(carve(13, fuse(5, disc, (x, y, z) => Math.hypot(Math.max(0, Math.abs(z - 50) - 6), Math.max(0, Math.abs(Math.hypot(x, y) - 178) - 5)) - 3), cuts, boss(P(0, 0, 50), Z, 32, 60, 1), ...[0, 1, 2, 3].map(i => { const a = i * TAU / 4 + TAU / 8;return boss(P(57.15 * Math.cos(a), 57.15 * Math.sin(a), 50), Z, 6.8, 60, 1); })), P(-188, -188, 12), P(188, 188, 82), Q));
  k.add('wheel', turned(P(0, 0, 0), Z, [[-76, 192], [-78, 200], [-74, 203], [-71, 200], [-69, 190], [-40, 188], [-30, 176], [20, 174], [34, 187], [69, 190], [71, 200], [74, 203], [78, 200], [76, 192], [66, 183], [44, 181], [30, 169], [-32, 170], [-44, 182], [-66, 185], [-76, 192]], 96));
  k.add('wheel', turned(P(0, 0, 0), Z, [[dome(84) + 3, 84], [dome(84) + 7.6, 84], ...[82, 70, 55, 40, 25, 12, 0].map(r => [dome(r) + 8.2, r])], 80));
  k.add('dark', new THREE.TorusGeometry(85.4, 1.1, 6, 90).translate(0, 0, dome(85) + 7.2));
  const mark = (x, y) => P(x, y, dome(Math.hypot(x, y)) + 8);k.add('dark', ...[-1, 1].map(s => bent([mark(s * 15, 18), mark(s * 9.5, 0), mark(s * 12, -18)], 2.6, {seg: 8, n: 10})), bent([mark(-9, 0), mark(9, 0)], 2.6, {seg: 8, n: 3}));
  k.part('wheelNuts');for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + TAU / 8, at = P(57.15 * Math.cos(a), 57.15 * Math.sin(a), 57);k.add('chrome', turned(at, Z, [[-2, 6], [-2, 7], [4, 10.5], [5, 10.5]], 24), new THREE.CylinderGeometry(10.9, 10.9, 11, 6).rotateX(Math.PI / 2).translate(at.x, at.y, at.z + 9), spun(at.clone().add(P(0, 0, 14)), Z, [[0, 9.4], [3, 8.4], [5.5, 4], [6, 0]], 18, 3)); }
  k.part('wheel');k.add('black', turned(P(178 * Math.cos(.4), 178 * Math.sin(.4), 66), P(-.3, -.12, 1), [[0, 5.5], [10, 5], [12, 3.6], [34, 3.6], [36, 4], [44, 4], [45, 0]], 14));
  // Tyre: 195 wide, 60 per cent section on a 15 inch rim.
  k.part('tyre');k.add('tyre', spun(P(0, 0, 0), Z, [[-66, 192], [-74, 196], [-84, 208], [-94, 228], [-97.5, 248], [-95, 268], [-88, 284], [-80, 294], [-68, 299], [-30, 301], [30, 301], [68, 299], [80, 294], [88, 284], [95, 268], [97.5, 248], [94, 228], [84, 208], [74, 196], [66, 192]], 120, 4));
  for (const z of [1, -1]) for (const [r, w] of [[214, 1.4], [272, 1.2], [277, 1.2]]) k.add('tyre', new THREE.TorusGeometry(r, w, 6, 100).translate(0, 0, z * (r < 220 ? 87.6 : r < 274 ? 94 : 92)));
  const blocks = [], ribs = [[-66, 26, 1.7], [-33, 25, 1.1], [0, 24, 0], [33, 25, -1.1], [66, 26, -1.7]], N = Q > 4 ? 48 : 68;
  for (let i = 0; i < N; i++) for (const [z, w, lean] of ribs) { const a = (i + (z ? .25 * Math.sign(z) : 0)) / N * TAU, b = new THREE.BoxGeometry(7.2, TAU * 304 / N - (z ? 4.4 : 2), w);const p = b.attributes.position;for (let j = 0; j < p.count; j++) { p.setY(j, p.getY(j) + p.getZ(j) * lean * .22);if (Math.abs(z) > 60 && p.getZ(j) * z > 0) p.setX(j, p.getX(j) - 3.4); }b.computeVertexNormals();blocks.push(b.translate(303.9 - (Math.abs(z) > 60 ? .8 : 0), 0, z).rotateZ(a)); }
  k.add('tyre', blocks);
  // Raised lettering on the outer wall, following the curve of the rubber.
  const wall = r => 97.2 - ((r - 248) / 20) ** 2 * 2.4, arc = (text, mid, r0, size, thick) => { const s = strokes(text);return s.map(line => bent(line.map(([x, y]) => { const r = r0 + y * size, a = mid - (x - s.wide / 2) * size / (r0 + size / 2);return P(r * Math.cos(a), r * Math.sin(a), wall(r)); }), thick, {seg: 5, n: 1})); };
  k.add('tyre', ...arc('195/60R15 88H', Math.PI / 2, 233, 13, 1), ...arc('STEEL BELTED RADIAL', -Math.PI / 2, 236, 9, .8), ...arc('TUBELESS', 0, 251, 9, .8), ...arc('M+S', Math.PI, 247, 13, 1), ...arc('TREADED 4 PLIES', Math.PI * .72, 221, 6, .6), ...arc('MAX LOAD 560 L', -Math.PI * .2, 221, 6, .6));
  k.into(g);return g;
}

const MC = {h: 770, z: 400}, MOD = V(1115, 690, -520);
/** pipe routes shared by the solid pipes and the pressure pulses */
export const BRAKE_PATHS = {
  feed: [V(1072, 764, 352), V(1074, 752, 334), V(1100, 690, 322), V(1160, 660, 316), V(1262, 655, 296), V(1286, 655, 200), V(1286, 655, -380), V(1240, 655, -470), V(1165, 660, -500), V(1140, 672, -510)],
  FL: [V(1130, 660, -480), V(1180, 610, -430), V(1296, 600, -370), V(1296, 600, 380), V(1250, 590, 470), V(1030, 560, 520), V(925, 505, 530)],
  FR: [V(1110, 655, -540), V(1070, 590, -545), V(1000, 540, -535), V(925, 505, -530)],
  RL: [V(1140, 660, -515), V(1200, 600, -470), V(1306, 580, -420), V(1330, 420, -400), V(1420, 245, -380), V(1560, 215, -360), V(2900, 215, -360), V(3060, 300, -350), V(3260, 400, -200), V(3440, 410, 200), V(3520, 405, 470), V(3560, 420, 520)],
  RR: [V(1140, 660, -530), V(1200, 590, -490), V(1318, 570, -440), V(1342, 420, -418), V(1430, 245, -396), V(1560, 215, -374), V(2900, 215, -374), V(3080, 300, -390), V(3400, 380, -470), V(3560, 420, -520)],
};
const HOSE = {front: [P(0, 201, 530), P(-14, 178, 548), P(-52, 160, 580), P(-92, 110, 610), P(-104, 40, 634), P(-112, -10, 652), P(-112, -22, 664)], rear: [P(-85, 116, 520), P(-40, 104, 545), P(30, 90, 580), P(84, 70, 612), P(108, 24, 632), P(118, -12, 638)]};

/** booster, master cylinder, modulator, pipes and pedal, in car space */
export function buildHydraulics(Q) {
  const g = new THREE.Group(), k = new Kit();g.name = 'hydraulics';
  const at = (s, y = 0, z = 0) => V(s, MC.h + y, MC.z + z);
  // Vacuum booster: a stepped steel drum, its two halves crimped together.
  k.part('booster');k.add('enamel', turned(at(1326), FRONT, [[0, 20], [0, 74], [16, 82], [22, 104], [40, 112], [52, 114]], 72), spun(at(1274), FRONT, [[0, 114], [14, 114], [20, 109], [30, 109], [36, 104], [48, 103], [56, 98], [70, 92], [80, 72], [84, 66], [88, 40], [88, 0]], 72, 3));
  k.add('steel', turned(at(1282), FRONT, [[0, 113], [0, 121], [3, 122], [9, 122], [12, 119], [12, 113]], 96));
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU;k.add('enamel', block(P(0, 0, 0), 11, 5, 16, 1.5).translate(0, 121.5, 0).rotateX(a).translate(...at(1276).toArray())); }
  k.add('zinc', plate([[-62, -50], [62, -50], [78, 0], [62, 50], [-62, 50], [-78, 0]], [[0, 0, 34]], 4, {at: at(1329), u: Z, v: Y}));
  for (const [y, z] of [[36, 46], [36, -46], [-36, 46], [-36, -46]]) k.add('zinc', thread(at(1322, y, z), X, 4, 34), nut(at(1334, y, z), X, 8));
  k.add('steel', turned(at(1330), X, [[0, 9], [30, 9], [32, 6], [104, 6]], 20));k.add('rubber', bellows(at(1326), X, 46, 30, 15, 4, 32));
  k.add('zinc', cast(carve(1.5, bar(at(1428), at(1460), 24, 24, 3), bar(at(1440), at(1470), 13, 40, 1), boss(at(1450), Z, 4, 60, .5)), at(1424, -16, -16), at(1464, 16, 16), Math.min(Q, 3) * .5));
  // Vacuum hose with its check valve, to the intake plenum.
  k.part('vacuumHose');k.add('black', bent([at(1204, 70, -40), at(1180, 74, -46), at(1150, 82, -80), at(1120, 84, -120), at(1090, 80, -140)], 8.5, {seg: 14}), turned(at(1090, 80, -140), P(-.8, -.05, -.55), [[0, 6], [2, 14], [8, 14], [10, 7], [22, 7]], 24), bent([at(1072, 79, -152), at(1040, 74, -176), at(1000, 60, -240), at(960, 40, -300)], 8.5, {seg: 14}));
  // Master cylinder: cast body, flange, round reservoir with a ribbed cap.
  k.part('master');k.add('alloy', cast(carve(2, fuse(7, drum(at(1186), at(1040), 21, 4), bar(at(1186, 0, -34), at(1186, 0, 34), 46, 12, 5, X), boss(at(1186, 0, 36), X, 15, 12, 3), boss(at(1186, 0, -36), X, 15, 12, 3), boss(at(1118, 28), Y, 25, 34, 3), ...[1072, 1122].map(s => boss(at(s, -6, -20), Z, 11, 24, 2)), bar(at(1165, 18), at(1080, 18), 14, 14, 4)), boss(at(1186, 0, 37), X, 5, 40, .5), boss(at(1186, 0, -37), X, 5, 40, .5)), at(1028, -40, -58), at(1200, 52, 58), Math.min(Q, 4) * .7));
  for (const z of [37, -37]) k.add('zinc', nut(at(1180, 0, z), FRONT, 8, {stud: 4}));
  for (const s of [1072, 1122]) k.add('zinc', new THREE.CylinderGeometry(7, 7, 12, 6).rotateX(Math.PI / 2).translate(...at(s, -6, -38).toArray()));
  k.part('brakeTank');k.add('plastic', turned(at(1118, 34), Y, [[0, 20], [4, 22], [7, 36], [10, 38], [26, 38], [26, 40], [31, 40], [31, 38], [34, 38]], 56));
  k.add('zinc', turned(at(1118, 44), Y, [[0, 25], [0, 27], [7, 27], [7, 25]], 36), block(at(1118, 48, -30), 8, 8, 12, 1));
  k.add('black', turned(at(1118, 66), Y, [[0, 36], [0, 42], [2, 44], [12, 44], [14, 41], [15, 18], [17, 17], [17, 0]], 56));
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU;k.add('black', block(P(0, 0, 0), 3.4, 9, 4, 1).translate(44, 0, 0).rotateY(a).translate(...at(1118, 73).toArray())); }
  k.add('black', bent([at(1150, 78, 20), at(1172, 76, 34), at(1190, 66, 50), at(1204, 40, 66)], 2.6, {seg: 8}), bent([at(1148, 76, 24), at(1170, 70, 42), at(1186, 60, 56), at(1200, 36, 72)], 2.6, {seg: 8}));

  // Anti-lock modulator: cast block, four solenoid towers, its own reservoir.
  const m = (x, y, z) => MOD.clone().add(P(x, y, z));
  k.part('abs');k.add('alloy', cast(carve(3, fuse(8, bar(m(0, -20, -62), m(0, -20, 62), 88, 74, 9), ...[-45, -15, 15, 45].flatMap(z => [boss(m(-24, 26, z), Y, 13, 34, 3), boss(m(46, -14, z), X, 11, 30, 3), boss(m(46, 10, z), X, 8, 26, 2)])), ...[-30, 0, 30].map(z => bar(m(-52, -20, z), m(-36, -20, z), 5, 54, 2))), m(-62, -66, -78), m(72, 54, 78), Math.min(Q, 5)));
  for (const z of [-45, -15, 15, 45]) k.add('zinc', bolt(m(61, -14, z), X, 11), nut(m(59, 10, z), X, 8)).add('enamel', turned(m(-24, 42, z), Y, [[0, 0], [0, 12], [30, 12], [32, 10], [32, 0]], 28));
  k.add('plastic', cast(fuse(12, bar(m(18, 62, -58), m(18, 62, 58), 46, 44, 9), bar(m(16, 84, -34), m(16, 84, 58), 40, 26, 9), boss(m(16, 98, 34), Y, 24, 22, 3)), m(-18, 34, -74), m(54, 116, 78), Math.min(Q, 5)));
  k.add('black', turned(m(16, 108, 34), Y, [[0, 24], [0, 29], [14, 29], [17, 26], [18, 0]], 40));
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU;k.add('black', block(P(0, 0, 0), 3, 10, 4, 1).translate(29, 0, 0).rotateY(a).translate(...m(16, 115, 34).toArray())); }
  k.add('zinc', plate([[-60, -70], [60, -70], [60, 70], [-60, 70]], [[0, 0, 26]], 4, {at: m(0, -60, 0), u: X, v: Z}), ...[[-50, -60], [50, -60], [-50, 60], [50, 60]].map(([x, z]) => bolt(m(x, -58, z), Y, 8)));

  // Steel pipes in plastic clips, then a rubber hose at each wheel.
  const pipe = (pts, r = 3) => bent(pts, r, {seg: 10, n: pts.length * 14, tension: .25});
  k.part('brakePipes');for (const d of [0, 9]) k.add('zinc', pipe(BRAKE_PATHS.feed.map((p, i) => p.clone().add(i < 2 ? P(d && 50, 0, 0) : P(i === 2 ? d * 5 : i > 6 ? d * .6 : d, -d, 0)))));
  for (const id of ['FL', 'FR', 'RL', 'RR']) k.add('zinc', pipe(BRAKE_PATHS[id]));
  for (const s of [1700, 2150, 2600]) k.add('black', block(V(s, 215, -367), 16, 12, 34, 3)).add('zinc', bolt(V(s, 221, -367), Y, 6));
  for (const z of [300, 0, -300]) k.add('black', block(V(1292, 628, z), 12, 74, 14, 3));
  k.part('brakeHoses');for (const [i, axle] of AXLES.entries()) for (const side of [1, -1]) {
    const pts = HOSE[i ? 'rear' : 'front'].map(p => V(axle + p.x, WHEEL_H + p.y, p.z * side)), dir = pts[1].clone().sub(pts[0]).normalize(), end = pts.at(-1).clone().sub(pts.at(-2)).normalize();
    k.add('rubber', bent(pts, 5.4, {seg: 14, n: 70}));
    k.add('zinc', turned(pts[0].clone().addScaledVector(dir, -8), dir, [[0, 4], [0, 8], [9, 8], [9, 7], [28, 7], [28, 5]], 20), turned(pts.at(-1), end.clone().negate(), [[0, 5], [0, 7], [22, 7], [22, 5]], 18), plate([[-14, -12], [14, -12], [14, 26], [-14, 26]], [[0, 16, 4]], 3, {at: pts[0], u: X, v: dir.clone().cross(X).normalize()}));
  }

  // Pedal, hung from its bracket.
  const hinge = V(1462, 838, 396), pin = V(1450, 770, 398), foot = V(1536, 432, 366);
  k.part('brakePedal');k.add('enamel', cast(fuse(8, bar(hinge, pin, 9, 34, 3, X), bar(pin, V(1452, 660, 394), 9, 34, 3, X), bar(V(1451, 672, 394), V(1500, 520, 378), 9, 32, 3, X), bar(V(1497, 530, 379), foot, 10, 28, 3, X), boss(hinge, Z, 18, 34, 2)), V(1424, 410, 340), V(1566, 868, 424), Q));
  k.add('zinc', bolt(hinge.clone().add(P(0, 0, 20)), Z, 10), nut(hinge.clone().add(P(0, 0, -20)), P(0, 0, -1), 10, {stud: 3}), turned(pin.clone().add(P(0, 0, -18)), Z, [[0, 7], [3, 7], [3, 4], [36, 4]], 18));
  const n = P(.86, .5, 0).normalize(), up = P(-.5, .86, 0).normalize(), pad = foot.clone().addScaledVector(n, 9);
  k.add('steel', plate([[-34, -26], [34, -26], [34, 26], [-34, 26]], [], 4, {at: pad.clone().addScaledVector(n, -6), u: Z.clone().negate(), v: up}));
  k.add('rubber', plate([[-37, -29], [37, -29], [37, 29], [-37, 29]], [], 9, {at: pad, u: Z.clone().negate(), v: up, bevel: 2.5}), ...[-21, -10.5, 0, 10.5, 21].map(y => plate([[-31, y - 2.6], [31, y - 2.6], [31, y + 2.6], [-31, y + 2.6]], [], 4, {at: pad.clone().addScaledVector(n, 5.5), u: Z.clone().negate(), v: up, bevel: 1})));
  k.into(g);return g;
}
