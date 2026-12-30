// The four corners of the car as solid parts: double wishbones, springs, dampers, hubs and discs.
//
// Sources. Body mounting points come from the factory frame repair chart (1991, 2WS manual gearbox,
// p. 3-21), taken from its vertical line and base line: front damper centres 247 mm ahead of the line
// and 918 mm apart, upper arm points at 333 and 152 mm, rear damper centres 2392 mm behind and 998 mm
// apart. Which parts there are, their shape and how they join: the 1993 EX 5-speed parts catalogue
// (front lower arm, knuckle, shock absorber, rear lower arm, cross beam, front and rear brake).
// Disc thickness 23 mm front and 10 mm rear, pads 12 and 9 mm: Honda 1993 brake specifications.
// APPROXIMATE, because no drawing gives them: the base line taken as 110 mm above the road, the front
// axle placed under the damper centres, arm lengths and sections, ball joint heights, wire and bar
// diameters, disc diameters, caliper sizes and the beams between the two sides.
//
// Everything is written for the car's left side in corner coordinates: x back from the axle, y up from
// the wheel centre, z out from the middle of the car. The right side is the same geometry mirrored.
import * as THREE from 'three';
import {bar, bellows, bent, block, bolt, boss, carve, cast, coil, dish, drum, fuse, Kit, limb, nut, P, plate, rod, spun, thread, turned} from './solid.js';

const X = P(1, 0, 0), Y = P(0, 1, 0), Z = P(0, 0, 1), DOWN = P(0, -1, 0), IN = P(0, 0, -1), TAU = Math.PI * 2;
const polar = (r, a, z = 0) => P(r * Math.cos(a), r * Math.sin(a), z);
export const KING_Z = 650; // the front wheels steer about this upright line through the ball joints
export const WHEEL_Z = 738, FACE = 783; // tyre centre from half the 1476 mm track; wheel mounting face estimated

/** rubber washers, collars and long bolt of a stabiliser link, from top to bottom */
function link(k, top, bottom) {
  const d = bottom.clone().sub(top), l = d.length();d.normalize();const u = d.clone().negate();
  k.add('steel', turned(top.clone().addScaledVector(u, 26), d, [[0, 4], [l + 52, 4]], 14), turned(top.clone().addScaledVector(d, 16), d, [[0, 7], [l - 32, 7]], 18));
  for (const [at, s] of [[top, u], [top, d], [bottom, u], [bottom, d]]) { k.add('rubber', spun(at.clone().addScaledVector(s, 4), s, [[0, 9], [1, 14], [6, 12.5], [11, 13], [12, 9]], 24, 3));k.add('zinc', turned(at.clone().addScaledVector(s, 16), s, [[0, 5], [0, 14], [2, 14], [2, 5]], 24)); }
  k.add('zinc', nut(top.clone().addScaledVector(u, 18), u, 8, {stud: 3}), bolt(bottom.clone().addScaledVector(d, 18), d, 8));
}
const ball = (k, at, dir, r = 19, reach = 34) => { // boot, pin and castle nut below a ball joint housing
  k.add('rubber', spun(at, dir, [[0, r - 2], [2, r], [8, r + 1], [14, r - 3], [20, r - 8], [23, 9]], 32, 5));
  k.add('steel', turned(at.clone().addScaledVector(dir, 18), dir, [[0, 8], [reach, 6.4], [reach + 14, 6.4]], 20));
  k.add('zinc', nut(at.clone().addScaledVector(dir, 18 + reach - 2), dir, 11, {castle: true}));
};
const cap = (k, at, dir, r = 19) => k.add('steel', turned(at, dir, [[0, r], [2.5, r], [3.5, r - 3], [3, r - 6], [1.5, 0]], 32));

/** top mount, spring and sliding half of a damper; the axis runs along -y from the body */
function damper({top, lower2, sprung}, {tube, seat, body, studs, turns, wire = 6.1, r = 52, end = 'front'}) {
  const k = top.kit.part(end + 'Mount'), s = lower2.kit.part(end + 'Damper');sprung.kit.part(end + 'Spring');
  k.add('enamel', turned(P(0, 4, 0), DOWN, [[-16, 23], [-16, 28], [0, 30], [2, 62], [5, 64], [22, 66], [26, 62], [8, 58], [6, 30], [20, 26], [20, 20]], 56));
  k.add('rubber', spun(P(0, 21, 0), Y, [[0, 24], [3, 24], [9, 21], [14, 13], [15, 7]], 32), spun(P(0, -10, 0), DOWN, [[0, 24], [5, 23], [11, 14], [13, 8]], 32), turned(P(0, -19, 0), DOWN, [[0, 44], [0, 62], [9, 62], [9, 44], [0, 44]], 48));
  k.add('zinc', turned(P(0, 36, 0), Y, [[0, 6], [0, 19], [3, 19], [3, 6]], 32), nut(P(0, 39, 0), Y, 10, {stud: 5}));
  for (const a of studs) { const q = polar(1, a), at = P(q.x * 43.5, 4, q.y * 43.5);k.add('zinc', thread(at, Y, 5, 24), nut(at.clone().setY(9), Y, 10)); }
  k.part(end + 'Damper').add('chrome', turned(P(0, 30, 0), DOWN, [[0, 6], [30, 6], [30, 6.3], [body + 60, 6.3]], 24));
  k.part(end + 'Stop').add('rubber', spun(P(0, -34, 0), DOWN, [[0, 14], [3, 19], [12, 20], [17, 15], [22, 19], [32, 19], [37, 13], [42, 16], [50, 13], [54, 8]], 28));
  k.add('black', turned(P(0, -30, 0), DOWN, [[0, 8], [0, 27.5], [3, 28.5], [112, 28.5], [114, 30.5], [124, 30.5], [124, 27], [3, 27]], 36));
  sprung.kit.add('spring', coil(r, wire, 0, -(seat - 30) + wire, turns));
  s.add('enamel', turned(P(0, -body, 0), DOWN, [[0, 7], [0, 22], [4, 25], [tube, 25], [tube, 0]], 40), turned(P(0, -seat, 0), DOWN, [[-3, 25], [-3, 34], [2, 44], [2, 60], [-7, 63], [-7, 65], [4, 65], [6, 44], [20, 27], [26, 25]], 56));
  s.part(end + 'Spring').add('rubber', turned(P(0, -seat + 1, 0), Y, [[0, 44], [0, 59], [3, 59], [3, 44]], 48));
}

function frontCorner(n, Q) {
  // ---- knuckle: tall gooseneck, hub carrier, caliper ears, steering arm
  let k = n.knuckle.kit;const hub = P(0, 0, 712);
  const ring = fuse(10, boss(hub, Z, 52, 46, 4), ...[45, 135, 225, 315].map(a => boss(polar(57, a * TAU / 360, 716), Z, 13, 38, 3)));
  const knuckle = carve(3, fuse(22, ring,
    limb([[P(8, 42, 700), 24], [P(15, 92, 664), 21], [P(15, 150, 630), 18], [P(11, 215, 609), 16], [P(4, 285, 604), 15], [P(0, 322, 606), 16]], 14),
    boss(P(0, 324, 606), Y, 19, 26, 3),
    fuse(16, bar(P(0, -30, 704), P(0, -98, 670), 62, 34, 9, X), boss(P(0, -96, 664), Y, 26, 36, 3)),
    ...[60, -58].map(y => fuse(12, rod(P(-46, y * .55, 706), P(-86, y, 708), 15, 13), boss(P(-88, y, 708), Z, 15, 26, 2))),
    fuse(12, rod(P(44, -14, 700), P(104, -14, 662), 17, 13), rod(P(104, -14, 662), P(136, -12, 636), 13, 13), boss(P(138, -12, 634), Y, 17, 24, 2))),
  boss(hub, Z, 36, 80, 1), boss(P(0, 324, 606), Y, 8, 60, 1), boss(P(138, -12, 634), Y, 7, 60, 1), ...[60, -58].map(y => boss(P(-88, y, 708), Z, 6.5, 60, 1)),
  limb([[P(34, 60, 676), 7], [P(33, 150, 622), 6], [P(29, 215, 604), 5]], 4), limb([[P(-12, 74, 668), 5], [P(-5, 150, 624), 5], [P(-7, 215, 604), 4]], 4));
  k.part('knuckle');k.add('iron', cast(knuckle, P(-112, -124, 580), P(162, 346, 748), Q));
  for (const a of [45, 135, 225, 315]) k.add('zinc', bolt(polar(57, a * TAU / 360, 697), IN, 10));
  for (const y of [60, -58]) k.add('zinc', bolt(P(-88, y, 695), IN, 12));
  k.add('steel', turned(P(0, 0, 690), Z, [[0, 25], [0, 35.5], [6, 35.5], [6, 25]], 40)); // inner bearing race
  k.part('lowerBall');k.add('steel', spun(P(0, -112, 664), DOWN, [[-4, 22], [4, 23], [8, 22]], 32));ball(k, P(0, -114, 664), DOWN, 21, 30);
  k.part('splash');k.add('iron', dish(P(0, 0, 0), [[727, 50], [729, 60], [729, 88], [733, 94], [733, 126], [737, 135], [748, 139]], -2.05, 2.05));
  k.add('zinc', bolt(polar(72, .35, 730), Z, 6), bolt(polar(72, 1.7, 730), Z, 6), bolt(polar(72, -1.7, 730), Z, 6));
  // wheel speed sensor and its lead, clipped up the neck
  k.part('absSensor');k.add('black', block(P(56, 34, 690), 20, 14, 26, 3), bent([P(58, 38, 678), P(56, 70, 660), P(44, 130, 628), P(38, 210, 606), P(30, 290, 584), P(20, 340, 560)], 3.2, {seg: 8}));
  k.add('zinc', plate([[-9, -7], [9, -7], [9, 7], [-9, 7]], [], 2, {at: P(36, 172, 616), u: X, v: Y}), bolt(P(36, 172, 618), Z, 6));

  // ---- hub, ventilated disc, wheel studs
  k = n.spin.kit;
  k.part('hub');k.add('steel', turned(P(0, 0, 748), Z, [[0, 24], [0, 40], [18, 44], [22, 44], [22, 70], [35, 70], [35, 33], [44, 32], [46, 30], [46, 22], [38, 20], [38, 0]], 64));
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + TAU / 8;k.add('zinc', thread(polar(57.15, a, FACE - 1), Z, 6, 31), turned(polar(57.15, a, FACE), Z, [[0, 6], [0, 8], [3, 8], [3, 6]], 20), bolt(polar(56, a + TAU / 8, FACE - 13), IN, 10)); }
  k.add('zinc', nut(P(0, 0, FACE + 3), Z, 22, {stud: 3}));
  k.part('disc');const discZ = 753.5, slots = 36;
  for (const [z, s] of [[discZ - 7.8, -1], [discZ + 7.8, 1]]) k.add('disc', turned(P(0, 0, z - s * 3.7), P(0, 0, s), [[0, 80], [0, 131], [7.4, 131], [7.4, 80], [0, 80]], 96));
  const vane = [];for (let i = 0; i < slots; i++) { const a = i / slots * TAU, g = new THREE.BoxGeometry(48, 4.6, 8.4);g.applyMatrix4(new THREE.Matrix4().makeRotationZ(a).setPosition(polar(105, a, discZ)));vane.push(g); }k.add('iron', vane);
  const star = [];for (let i = 0; i < 4; i++) for (const [da, r] of [[-.3, 47], [.3, 47], [.44, 66], [TAU / 4 - .44, 66]]) star.push([r * Math.cos(i * TAU / 4 + da), r * Math.sin(i * TAU / 4 + da)]);
  k.add('iron', plate(Array.from({length: 72}, (_, i) => [84 * Math.cos(i / 72 * TAU), 84 * Math.sin(i / 72 * TAU)]), [star.reverse()], 9, {at: P(0, 0, 765.5)}));

  // ---- sliding caliper, ahead of the axle
  k = n.knuckle.kit;
  const bracket = carve(2, fuse(9, ...[68, -68].map(y => bar(P(-130, y, 698), P(-130, y, 796), 19, 21, 4)), limb([[P(-128, 68, 706), 10], [P(-92, 60, 712), 12], [P(-86, 0, 712), 9], [P(-92, -58, 712), 12], [P(-128, -68, 706), 10]], 6), limb([[P(-130, 66, 790), 8], [P(-112, 56, 791), 8], [P(-92, 30, 791), 7], [P(-88, 0, 791), 7], [P(-92, -30, 791), 7], [P(-112, -56, 791), 8], [P(-130, -66, 790), 8]], 5), ...[68, -68].map(y => boss(P(-132, y, 694), Z, 13, 26, 2))), ...[60, -58].map(y => boss(P(-88, y, 712), Z, 6, 60, 1)));
  k.part('caliperBracket');k.add('iron', cast(bracket, P(-150, -90, 676), P(-66, 90, 806), Q * .85));
  const body = carve(3, fuse(9,
    boss(P(-102, 0, 698), Z, 36, 56, 5), // cylinder
    bar(P(-146, 0, 690), P(-146, 0, 800), 96, 17, 6, X), // bridge over the disc
    bar(P(-134, 0, 700), P(-134, 0, 722), 92, 40, 6, X), bar(P(-122, 0, 783), P(-122, 0, 801), 92, 62, 6, X),
    ...[27, 0, -27].map(y => bar(P(-155, y, 698), P(-155, y, 772), 9, 8, 3, X)),
    ...[76, -76].map(y => fuse(6, rod(P(-116, y * .5, 684), P(-130, y, 681), 11, 10), boss(P(-131, y, 681), Z, 12, 13, 2))),
    boss(P(-92, 34, 674), P(-.3, .5, -1), 8, 26, 2), boss(P(-112, -22, 670), Z, 11, 14, 2)),
  bar(P(-104, 0, 770), P(-104, 0, 810), 34, 40, 10, X), bar(P(-150, 0, 744), P(-150, 0, 764), 34, 44, 5, X), boss(P(-102, 0, 730), Z, 29, 32, 1));
  k.part('caliper');k.add('alloy', cast(body, P(-168, -94, 658), P(-62, 94, 806), Q * .85));
  k.part('piston');k.add('chrome', turned(P(-102, 0, 712), Z, [[0, 28], [11, 28], [13, 26.5], [14.5, 28], [15, 28], [15, 20], [4, 19]], 44));k.add('rubber', spun(P(-102, 0, 717), Z, [[0, 33], [3, 34], [6, 30], [8, 31]], 36));
  const pad = [[-42, 56], [38, 58], [46, 40], [46, -40], [38, -58], [-42, -56], [-52, -30], [-52, 30]].map(([a, b]) => [-(a * .52 + 104), b]);
  k.part('pads');for (const [z, s] of [[742, -1], [765, 1]]) {
    k.add('lining', ...[1, -1].map(h => plate(half(pad, h), [], 11, {at: P(0, 0, z + s * 6)})));
    k.add('enamel', plate(pad.map(([x, y]) => [x, y * 1.07]), [], 5, {at: P(0, 0, z + s * 14)}));k.add('steel', plate(pad.map(([x, y]) => [x * 1.01, y * .98]), [], .8, {at: P(0, 0, z + s * 17), bevel: 0}));
  }
  k.part('caliper');for (const y of [76, -76]) { k.add('zinc', bolt(P(-131, y, 674), IN, 10));k.add('rubber', bellows(P(-131, y * .96, 688), Z, 14, 11, 10, 3, 24)); }
  k.add('zinc', bolt(P(-112, -22, 662), IN, 10), turned(P(-97, 43, 660), P(-.3, .5, -1), [[0, 4], [0, 5.5], [8, 5.5], [8, 3], [16, 3.5], [18, 2]], 16));
  k.add('steel', turned(P(-112, -22, 667), IN, [[0, 7], [0, 11], [7, 11], [7, 7]], 24));

  // ---- upper arm, above the spring: two legs round the damper
  k = n.upper.kit;const e1 = P(-86, 352, 449), e2 = P(95, 352, 473), tip = P(0, 350, 606);
  const arm = carve(4, fuse(12, bar(e1, P(-46, 350, 540), 24, 19, 5), bar(P(-50, 350, 532), tip, 25, 19, 5), bar(e2, P(52, 350, 545), 24, 19, 5), bar(P(56, 350, 537), tip, 25, 19, 5), bar(P(-32, 350, 566), P(32, 350, 566), 18, 13, 4), boss(tip, Y, 25, 27, 3), boss(e1, X, 19, 36, 2), boss(e2, X, 19, 36, 2)),
    boss(e1, X, 15, 60, 1), boss(e2, X, 15, 60, 1), ...[[e1.clone().lerp(tip, .22), P(-34, 350, 562)], [e2.clone().lerp(tip, .22), P(36, 350, 562)]].map(([a, b]) => bar(a.clone().setY(361), b.clone().setY(361), 11, 14, 5)));
  k.part('upperArm');k.add('enamel', cast(arm, P(-116, 326, 420), P(124, 376, 642), Q * .8));k.bush(e1, X, 15, 36).bush(e2, X, 15, 36);
  cap(k, P(0, 363, 606), Y, 20);ball(k, P(0, 337, 606), DOWN, 19, 22);
  for (const e of [e1, e2]) { // anchor bolts hang from the body
    const b = n.body.kit;b.part('upperArm').add('iron', plate([[-15, -22], [15, -22], [15, 16], [8, 30], [-8, 30], [-15, 16]], [], 6, {at: e.clone().add(P(24, 6, 0)), u: Z, v: Y}), plate([[-15, -22], [15, -22], [15, 16], [8, 30], [-8, 30], [-15, 16]], [], 6, {at: e.clone().add(P(-24, 6, 0)), u: Z, v: Y}), block(e.clone().add(P(0, 33, 0)), 54, 9, 26, 3));
    b.add('zinc', bolt(e.clone().add(P(27, 0, 0)), X, 10), nut(e.clone().add(P(-27, 0, 0)), P(-1, 0, 0), 10, {stud: 3}), thread(e.clone().add(P(0, 36, 0)), Y, 6, 44), turned(e.clone().add(P(0, 54, 0)), Y, [[0, 6], [0, 17], [3, 17], [3, 6]], 28), nut(e.clone().add(P(0, 57, 0)), Y, 12));
  }

  // ---- lower arm: one slim forged beam, with the damper bush through the middle
  k = n.lower.kit;const i0 = P(10, -89, 345), mid = P(6, -110, 505), out = P(0, -146, 664);
  const low = carve(5, fuse(16, bar(i0, mid, 30, 38, 7), bar(mid, P(2, -132, 610), 40, 32, 7), bar(P(2, -130, 600), out, 38, 24, 7), boss(i0, X, 23, 44, 2), boss(mid, X, 25, 44, 2), boss(out, Y, 22, 25, 3), bar(P(-6, -126, 586), P(-62, -116, 578), 44, 17, 5), fuse(8, rod(P(14, -118, 548), P(36, -121, 548), 13, 12), boss(P(38, -121, 548), Y, 17, 13, 2))),
    boss(i0, X, 18.5, 70, 1), boss(mid, X, 20, 70, 1), boss(P(38, -121, 548), Y, 6, 40, 1),
    ...[1, -1].flatMap(s => [bar(P(10 + s * 17, -93, 376), P(8 + s * 17, -106, 476), 15, 19, 6), bar(P(3 + s * 21, -118, 540), P(3 + s * 21, -131, 622), 13, 13, 5)]));
  k.part('lowerArm');k.add('enamel', cast(low, P(-90, -172, 316), P(66, -58, 696), Q));k.bush(i0, X, 18.5, 44).bush(mid, X, 20, 44);
  k.add('zinc', bolt(P(39, -110, 505), X, 12), nut(P(-27, -110, 505), P(-1, 0, 0), 12, {stud: 4}));
  k.part('stabLink');link(k, P(38, -62, 548), P(38, -121, 548));

  // ---- radius rod, forward to its two-piece rubber bush in the front beam
  k = n.radius.kit;
  k.part('radiusRod');k.add('enamel', cast(fuse(10, limb([[P(-300, -76, 517), 9.5], [P(-160, -90, 548), 10], [P(-100, -98, 566), 11]], 8), bar(P(-108, -98, 565), P(-24, -109, 586), 34, 13, 5)), P(-316, -124, 500), P(-8, -58, 612), Q * .8));
  k.add('steel', turned(P(-300, -76, 517), P(-85, 7, -17), [[0, 9], [20, 9], [22, 7.5], [70, 7.5]], 20), thread(P(-366, -70.6, 503.8), P(-85, 7, -17), 7, 46));
  k.add('zinc', bolt(P(-72, -96, 575), Y, 10, 26), bolt(P(-38, -100, 583), Y, 10, 26), nut(P(-406, -67.3, 495.8), P(-85, 7, -17), 12));
  k.part('radiusBush');for (const [x, s] of [[-372, 1], [-399, -1]]) { const at = P(x, -70.6 + (x + 366) * -.082, 503.8 + (x + 366) * .2), d = P(85 * s, -7 * s, 17 * s);k.add('rubber', spun(at, d, [[-9, 12], [-8, 27], [0, 31], [6, 28], [11, 20], [12, 9]], 36));k.add('zinc', turned(at.clone().addScaledVector(d.normalize(), 12), d, [[0, 7], [0, 24], [3, 24], [3, 7]], 32)); }

  // ---- stabiliser: this side's half of the bar turns in its rubber
  n.stab.kit.part('stabBar').add('enamel', bent([P(215, -4, 0), P(215, -4, 120), P(215, -4, 380), P(214, -5, 440), P(196, -16, 498), P(140, -36, 530), P(74, -58, 546), P(54, -62, 548)], 12, {seg: 18, n: 90}), plate([[-24, -13], [14, -13], [24, 0], [14, 13], [-24, 13]], [[4, 0, 6]], 9, {at: P(44, -62, 548), u: P(-1, 0, 0), v: Z}));
  k = n.body.kit;k.part('stabBar').add('rubber', cast(carve(1, fuse(4, boss(P(215, -4, 330), Z, 23, 32, 4), bar(P(215, -20, 314), P(215, -20, 346), 44, 14, 3)), boss(P(215, -4, 330), Z, 11.5, 60, 1)), P(186, -34, 308), P(244, 24, 352), Q * .8));
  k.add('zinc', dish(P(215, -4, 0), [[318, 23], [342, 23], [342, 25], [318, 25]], 0, Math.PI, 0), plate([[-40, -3], [40, -3], [40, 0], [-40, 0]], [], 28, {at: P(215, -27, 330)}), bolt(P(181, -26, 330), Y, 8), bolt(P(249, -26, 330), Y, 8));

  // ---- damper fork, straddling the driveshaft
  damper(n, {tube: n.length - 168 + 32 - 178, seat: 236, body: 178, studs: [Math.PI / 2, Math.PI / 2 + TAU / 3, Math.PI / 2 - TAU / 3], turns: 9.5});
  k = n.lower2.kit;const L = n.length, clamp = -L + 168;
  const fork = carve(3, fuse(14, drum(P(0, clamp - 26, 0), P(0, clamp + 26, 0), 34, 3), boss(P(0, clamp + 6, -36), X, 13, 40, 2), ...[1, -1].flatMap(s => [limb([[P(s * 24, clamp - 16, 0), 13], [P(s * 41, clamp - 60, 0), 11], [P(s * 39, -L + 40, 0), 10], [P(s * 32, -L, 0), 11]], 8), boss(P(s * 32, -L, 0), X, 19, 15, 2)])),
    drum(P(0, clamp - 40, 0), P(0, clamp + 40, 0), 25, 1), bar(P(0, clamp + 40, -44), P(0, clamp - 40, -44), 6, 40, 1, Z), boss(P(0, clamp + 6, -38), X, 5.5, 60, 1), boss(P(0, -L, 0), X, 7, 90, 1), bar(P(0, -L - 30, 0), P(0, -L + 60, 0), 47, 60, 4, Z));
  k.part('fork');k.add('iron', cast(fork, P(-58, -L - 24, -54), P(58, clamp + 32, 40), Q * .85));k.add('zinc', bolt(P(20, clamp + 6, -38), X, 10), nut(P(-20, clamp + 6, -38), P(-1, 0, 0), 10, {stud: 3}));
  k.add('zinc', plate([[-14, -9], [14, -9], [14, 9], [-14, 9]], [[0, 0, 4]], 2.5, {at: P(0, clamp + 60, 32), u: X, v: Y}));
}

function rearCorner(n, Q) {
  // ---- knuckle: tall curved horn, spindle, yoke for the two lateral arms
  let k = n.knuckle.kit;
  const horn = carve(3, fuse(18, boss(P(0, 0, 668), Z, 36, 64, 4),
    limb([[P(6, 30, 664), 25], [P(14, 90, 646), 20], [P(16, 165, 618), 17], [P(14, 240, 597), 15], [P(10, 300, 594), 15]], 14), boss(P(10, 318, 600), Y, 19, 26, 3),
    fuse(16, bar(P(2, -10, 654), P(4, -74, 630), 78, 40, 10, X), drum(P(-34, -78, 622), P(44, -78, 622), 23, 3)),
    fuse(12, rod(P(-14, -8, 648), P(-34, -14, 616), 18, 19), boss(P(-38, -20, 606), X, 21, 34, 3)),
    ...[34, -44].map(y => fuse(10, rod(P(-20, y * .6, 660), P(-50, y, 658), 15, 12), boss(P(-54, y, 658), Z, 14, 24, 2))),
    ...[44, -44].map(y => fuse(10, rod(P(24, y * .6, 680), P(70, y, 690), 14, 11), boss(P(74, y, 692), Z, 13, 18, 2)))),
  drum(P(-60, -78, 622), P(70, -78, 622), 8, 1), boss(P(-38, -20, 606), X, 16, 60, 1), boss(P(10, 318, 600), Y, 8, 60, 1), limb([[P(38, 66, 650), 6], [P(35, 165, 614), 6], [P(30, 240, 594), 5]], 4));
  k.part('rearKnuckle');k.add('iron', cast(horn, P(-76, -108, 568), P(94, 338, 708), Q));k.bush(P(-38, -20, 606), X, 16, 34);
  k.add('steel', turned(P(0, 0, 696), Z, [[0, 26], [16, 24], [18, 18], [70, 17], [72, 12], [84, 12]], 32));
  k.part('splash');k.add('iron', dish(P(0, 0, 0), [[700, 30], [702, 42], [702, 78], [706, 84], [706, 112], [710, 122], [724, 126]], .75, TAU - .75));
  k.part('rearKnuckle');for (const a of [1.9, 3.4, 4.6]) k.add('zinc', bolt(polar(56, a, 704), Z, 8));
  k.add('zinc', turned(P(-74, -78, 622), P(-1, 0, 0), [[0, 6], [0, 18], [3, 18], [3, 6]], 28), bolt(P(-77, -78, 622), P(-1, 0, 0), 14), turned(P(92, -78, 622), X, [[0, 6], [0, 18], [3, 18], [3, 6]], 28), nut(P(95, -78, 622), X, 14, {stud: 4}), turned(P(-74, -78, 622), X, [[0, 6.5], [166, 6.5]], 20));
  k.add('zinc', bolt(P(-7, -20, 606), X, 10), nut(P(-69, -20, 606), P(-1, 0, 0), 10, {stud: 3}));

  // ---- hub and solid disc
  k = n.spin.kit;
  k.part('rearHub');k.add('steel', turned(P(0, 0, 716), Z, [[0, 24], [0, 38], [30, 40], [52, 42], [54, 68], [62, 68], [62, 40], [60, 32]], 64));
  k.part('rearDisc');k.add('disc', turned(P(0, 0, 730), Z, [[0, 72], [0, 120], [10, 120], [10, 79], [46, 77], [53, 74], [53, 34], [47, 34], [47, 70], [10, 72], [0, 72]], 96));k.part('rearHub');
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + TAU / 8;k.add('zinc', thread(polar(57.15, a, FACE - 1), Z, 6, 31), turned(polar(57.15, a, FACE), Z, [[0, 6], [0, 8], [2, 8], [2, 6]], 20)); }
  for (const a of [0, Math.PI]) k.add('zinc', turned(polar(55, a, FACE), Z, [[0, 6], [1, 5.5], [1, 0]], 20));
  k.add('zinc', turned(P(0, 0, 764), Z, [[0, 31], [20, 31.5], [36, 30], [40, 26], [41, 0]], 40)); // hub cap

  // ---- caliper behind the axle, with the parking brake lever
  k = n.knuckle.kit;
  k.part('rearCaliper');k.add('iron', cast(carve(2, fuse(8, ...[56, -56].map(y => bar(P(122, y, 690), P(122, y, 764), 16, 18, 4)), limb([[P(120, 56, 696), 9], [P(86, 46, 699), 11], [P(78, 0, 700), 8], [P(86, -46, 699), 11], [P(120, -56, 696), 9]], 6), limb([[P(122, 54, 760), 6], [P(96, 40, 761), 6], [P(90, 0, 761), 6], [P(96, -40, 761), 6], [P(122, -54, 760), 6]], 4)), boss(P(74, 44, 700), Z, 5, 60, 1)), P(58, -76, 676), P(142, 76, 776), Q * .8));
  k.add('alloy', cast(carve(3, fuse(9, boss(P(98, 0, 676), Z, 27, 66, 5), bar(P(132, 0, 688), P(132, 0, 772), 76, 14, 5, X), bar(P(124, 0, 692), P(124, 0, 706), 74, 28, 5, X), bar(P(112, 0, 756), P(112, 0, 771), 72, 48, 5, X), ...[1, -1].map(s => fuse(5, rod(P(108, s * 30, 684), P(120, s * 60, 680), 9), boss(P(121, s * 62, 680), Z, 10, 12, 2))), boss(P(98, 22, 650), Y, 14, 44, 2), boss(P(118, -12, 646), Z, 9, 16, 2)), bar(P(98, 0, 750), P(98, 0, 780), 26, 34, 8, X)), P(58, -80, 632), P(148, 80, 780), Q * .8));
  k.part('parkLever');k.add('enamel', plate([[-10, -9], [10, -10], [46, -6], [52, 0], [46, 7], [8, 11], [-10, 9]], [[43, 0, 4]], 5, {at: P(98, 48, 650), u: P(-.5, 0, -.86).normalize(), v: P(.86, 0, -.5).normalize()}));
  k.add('spring', coil(15, 2, 45, 28, 4, {seg: 8, per: 24}).translate(98, 0, 650));k.add('zinc', nut(P(98, 51, 650), Y, 8, {stud: 3}));
  k.part('rearCaliper');for (const y of [62, -62]) { k.add('zinc', bolt(P(121, y, 673), IN, 8));k.add('rubber', bellows(P(121, y * .95, 686), Z, 10, 9, 8, 2, 24)); }
  const pad = [[92, -36], [122, -42], [122, 42], [92, 36], [84, 18], [84, -18]];
  k.part('rearPads');for (const [z, s] of [[730, -1], [740, 1]]) k.add('lining', plate(pad, [], 8, {at: P(0, 0, z + s * 4.5)})).add('enamel', plate(pad.map(([x, y]) => [x, y * 1.06]), [], 4.5, {at: P(0, 0, z + s * 11)}));

  // ---- upper arm, a single curved bar with a crossbar bush at the body
  k = n.upper.kit;const u0 = P(50, 377, 466), tip = P(10, 344, 600), ax = P(69, 48, 0).normalize();
  k.part('rearUpperArm');k.add('enamel', cast(carve(4, fuse(12, boss(u0, ax, 22, 40, 2), bar(u0, P(52, 384, 520), 34, 22, 6), bar(P(53, 384, 512), P(36, 366, 568), 34, 21, 6), bar(P(38, 368, 562), tip, 34, 20, 6), boss(tip, Y, 25, 27, 3)), boss(u0, ax, 17, 70, 1), limb([[P(52, 396, 494), 7], [P(50, 394, 528), 7], [P(36, 378, 566), 7]], 4)), P(-24, 316, 424), P(104, 420, 640), Q * .8));
  k.bush(u0, ax, 17, 40);cap(k, P(10, 357, 600), Y, 20);ball(k, P(10, 331, 600), DOWN, 19, 22);
  n.body.kit.part('rearUpperArm');for (const s of [1, -1]) n.body.kit.add('iron', cast(carve(1, fuse(4, rod(u0.clone().addScaledVector(ax, s * 18), u0.clone().addScaledVector(ax, s * 32), 9), bar(u0.clone().addScaledVector(ax, s * 30), u0.clone().addScaledVector(ax, s * 60), 26, 11, 3, IN)), boss(u0.clone().addScaledVector(ax, s * 47), Z, 6, 60, 1)), u0.clone().addScaledVector(ax, s * 40).addScalar(-34), u0.clone().addScaledVector(ax, s * 40).addScalar(34), Q * .7)).add('zinc', bolt(u0.clone().addScaledVector(ax, s * 47).add(P(0, 0, 5)), Z, 11));

  // ---- two lateral arms: A short and curved, with the toe cam; B longer, almost straight
  const lateral = (node, a, m, b) => {
    const w = 23, t = 40;
    node.kit.part(node === n.armA ? 'armA' : 'armB').add('enamel', cast(carve(5, fuse(14, bar(a, m, w, t, 6), bar(m, b, w, t, 6), boss(a, X, 24, 34, 2), boss(b, X, 24, 34, 2)), boss(a, X, 19, 60, 1), boss(b, X, 19, 60, 1), ...[1, -1].map(s => { const o = P(s * 14, 0, 0), q = (p, r, f) => p.clone().lerp(r, f).add(o);return limb([[q(a, m, .3), 8], [q(m, a, .02), 9], [q(m, b, .62), 8]], 4); })), P(Math.min(a.x, b.x) - 24, Math.min(a.y, m.y, b.y) - 32, a.z - 30), P(Math.max(a.x, b.x) + 24, Math.max(a.y, m.y, b.y) + 32, b.z + 30), Q));
    node.kit.bush(a, X, 19, 34).bush(b, X, 19, 34);
  };
  lateral(n.armA, P(-54, -46, 320), P(-54, -84, 440), P(-54, -78, 622));lateral(n.armB, P(70, -58, 205), P(70, -76, 420), P(70, -78, 622));
  n.body.kit.part('toeCam').add('zinc', turned(P(-76, -42, 320), P(-1, 0, 0), [[0, 6], [0, 21], [4, 21], [4, 6]], 32), bolt(P(-80, -46, 320), P(-1, 0, 0), 12), nut(P(-32, -46, 320), X, 12, {stud: 3}), bolt(P(92, -58, 205), X, 12), nut(P(48, -58, 205), P(-1, 0, 0), 12, {stud: 3}));

  // ---- trailing arm: a windowed beam forward to a large rubber bush
  k = n.trailing.kit;const f0 = P(-595, -45, 540), t1 = P(-54, 34, 640), t2 = P(-54, -44, 640), taper = (x, y) => P(x, y, 540 + (x + 595) * .185);
  const web = taper(0, 0).sub(f0).setY(0).normalize(), side = web.clone().cross(Y);
  const win = (x0, x1, y0, y1) => bar(taper(x0, (y0 + y1) / 2), taper(x1, (y0 + y1) / 2), 60, y1 - y0, 6);
  k.part('trailingArm');k.add('enamel', cast(carve(4, fuse(12, boss(f0, side, 42, 48, 3), limb([[taper(-570, -28), 14], [taper(-300, 2), 12], [taper(-130, 28), 12], [t1, 13]], 8), limb([[taper(-570, -62), 14], [taper(-300, -58), 12], [taper(-130, -52), 12], [t2, 13]], 8), bar(taper(-560, -45), taper(-330, -34), 15, 40, 4), bar(taper(-350, -30), taper(-110, -14), 15, 66, 4), boss(t1, Z, 17, 22, 2), boss(t2, Z, 17, 22, 2)),
    boss(f0, side, 36, 80, 1), win(-520, -462, -56, -34), win(-430, -362, -52, -20), win(-326, -246, -48, -12), win(-210, -140, -42, 12)), P(-645, -96, 492), P(-30, 60, 668), Q * 1.15));
  k.bush(f0, side, 36, 48, 9);k.add('zinc', bolt(t1.clone().add(P(0, 0, -11)), IN, 12), bolt(t2.clone().add(P(0, 0, -11)), IN, 12));
  k = n.body.kit;k.part('trailingArm');const l = P(-695, -66, 492), r = P(-515, -1, 578);
  k.add('iron', cast(carve(3, fuse(14, bar(l, P(-640, 12, 516), 58, 11, 4), bar(P(-645, 12, 514), P(-560, 14, 556), 60, 11, 4), bar(P(-565, 14, 554), r, 54, 11, 4), ...[1, -1].map(s => bar(f0.clone().addScaledVector(side, s * 31).add(P(0, -10, 0)), f0.clone().addScaledVector(side, s * 31).add(P(0, 58, 0)), 40, 7, 3, side))), boss(P(-604, 12, 534), Y, 13, 60, 1)), P(-735, -92, 452), P(-480, 34, 616), Q));
  k.add('zinc', bolt(f0.clone().addScaledVector(side, 35), side, 13), nut(f0.clone().addScaledVector(side, -35), side.clone().negate(), 13, {stud: 4}), bolt(l.clone().add(P(0, -7, 0)), DOWN, 12), bolt(r.clone().add(P(0, -7, 0)), DOWN, 12));

  // ---- stabiliser and its link to arm B
  n.stab.kit.part('rearStab').add('enamel', bent([P(168, 6, 0), P(168, 6, 200), P(168, 6, 420), P(164, 5, 470), P(140, 0, 506), P(112, -6, 516), P(104, -8, 517)], 8, {seg: 16, n: 80}), turned(P(96, -8, 505), Z, [[0, 9], [0, 15], [24, 15], [24, 9]], 28));
  k = n.armB.kit;k.part('rearLink').add('enamel', cast(carve(2, fuse(8, bar(P(96, -8, 536), P(96, -84, 536), 20, 11, 4, Z), boss(P(96, -8, 536), Z, 15, 16, 2), boss(P(96, -84, 536), Z, 15, 16, 2))), P(74, -106, 520), P(118, 14, 552), Q * .7));
  for (const y of [-8, -84]) k.add('rubber', spun(P(96, y, 528), IN, [[0, 7], [1, 13], [6, 12], [11, 13], [12, 7]], 24, 3)).add('zinc', nut(P(96, y, 545), Z, 8, {stud: 2}));
  k.add('enamel', block(P(86, -84, 524), 24, 22, 10, 3));
  k = n.body.kit;k.part('rearStab').add('rubber', turned(P(168, 6, 402), Z, [[0, 7.5], [0, 18], [26, 18], [26, 7.5]], 28));k.add('zinc', dish(P(168, 6, 0), [[404, 18], [426, 18], [426, 20], [404, 20]], Math.PI / 2, Math.PI * 1.5, 0), plate([[-34, -3], [34, -3], [34, 0], [-34, 0]], [], 22, {at: P(148, 6, 415), u: Y, v: X}));

  // ---- damper: its forked foot bolts to the knuckle bush
  damper(n, {tube: n.length - 36 - 150, seat: 206, body: 150, studs: [Math.PI / 4, Math.PI * 5 / 4], turns: 8.5, wire: 5.6, end: 'rear'});
  const L = n.length;k = n.lower2.kit;
  k.part('rearDamper');k.add('enamel', cast(carve(2, fuse(8, drum(P(0, -L + 34, 0), P(0, -L + 62, 0), 27, 3), ...[1, -1].map(s => fuse(4, bar(P(s * 25, -L + 44, 0), P(s * 25, -L, 0), 36, 8, 2, X), boss(P(s * 25, -L, 0), X, 18, 8, 2)))), boss(P(0, -L, 0), X, 5.5, 80, 1)), P(-40, -L - 24, -34), P(40, -L + 70, 34), Q * .7));
}

/** beams that carry the inner ends of the arms: one half each, mirrored with its corner */
function beams(front, k, Q) {
  if (front) {
    k.part('beam');k.add('enamel', cast(carve(6, fuse(20, bar(P(165, -72, -10), P(165, -72, 330), 112, 48, 10), bar(P(165, -72, 300), P(247, -44, 397), 84, 34, 9), bar(P(130, -72, 300), P(60, -89, 345), 40, 40, 8), boss(P(38, -89, 345), X, 25, 10, 2), boss(P(-18, -89, 345), X, 25, 10, 2), bar(P(44, -116, 345), P(-22, -116, 345), 40, 10, 3), bar(P(70, -112, 330), P(10, -116, 345), 44, 14, 4)),
      ...[60, 190].map(z => boss(P(165, -72, z), Y, 24, 90, 2)), bar(P(165, -108, -30), P(165, -108, 280), 78, 50, 8), boss(P(247, -44, 397), Y, 8, 80, 1)), P(-30, -124, 0), P(300, 82, 452), Q * 1.3));
    k.add('zinc', bolt(P(247, -62, 397), DOWN, 12), bolt(P(44, -89, 345), X, 12), nut(P(-24, -89, 345), P(-1, 0, 0), 12, {stud: 4}));
    const eye = P(-385.5, -69, 500), ax = P(-85, 7, -17).normalize();
    k.part('frontBeam');k.add('enamel', cast(carve(5, fuse(18, bar(P(-440, -62, -10), P(-440, -62, 440), 92, 44, 9), bar(P(-450, -60, 420), P(-452, -54, 540), 104, 20, 7), boss(eye, ax, 36, 13, 3), bar(P(-420, -64, 440), P(-386, -66, 470), 26, 40, 6)), boss(eye, ax, 25, 60, 1), ...[70, 200, 330].map(z => boss(P(-440, -62, z), Y, 21, 90, 2)), bar(P(-440, -94, -30), P(-440, -94, 400), 62, 44, 8), ...[-417, -487].map(x => boss(P(x, -54, 510), Y, 8, 60, 1))), P(-512, -108, 0), P(-340, -20, 552), Q * 1.3));
    for (const x of [-417, -487]) k.add('zinc', bolt(P(x, -64, 510), DOWN, 12));
  } else {
    k.part('rearBeam');k.add('enamel', cast(carve(6, fuse(20, bar(P(8, -36, -10), P(8, -36, 190), 130, 46, 9), bar(P(0, -34, 170), P(-46, -4, 300), 96, 40, 9), bar(P(-72, -30, 318), P(-36, -30, 318), 40, 70, 4), bar(P(50, -44, 205), P(90, -44, 205), 40, 60, 4)), boss(P(-54, -56, 320), X, 27, 35, 2), boss(P(70, -66, 205), X, 27, 35, 2), ...[50, 130].map(z => boss(P(8, -36, z), Y, 24, 90, 2)), bar(P(8, -66, -30), P(8, -66, 160), 92, 44, 8)), P(-104, -84, 0), P(102, 32, 352), Q * 1.2));
    k.add('zinc', bolt(P(-46, 18, 296), Y, 12), bolt(P(66, -10, 150), Y, 12));
  }
}
/** upper or lower half of a pad: the friction block has a groove across the middle */
const half = (outline, s) => { const o = [], n = outline.length;for (let i = 0; i < n; i++) { const a = outline[i], b = outline[(i + 1) % n], ia = a[1] * s > 1.5, ib = b[1] * s > 1.5;if (ia) o.push(a);if (ia !== ib) { const t = (1.5 * s - a[1]) / (b[1] - a[1]);o.push([a[0] + (b[0] - a[0]) * t, 1.5 * s]); } }return o; };

/** damper from the body to the lower arm or knuckle, rear and front */
const MOUNT = [{T: P(-81, 362, 499), B: P(-38, -20, 606)}, {T: P(0, 422, 459), B: P(6, -110, 505)}];
/** Builds the left corner of one axle. `Q` is the casting grid in mm. */
export function buildAxle(front, Q) {
  const group = new THREE.Group(), n = {}, node = (at, parent = group) => { const g = new THREE.Group();g.position.copy(at);g.kit = new Kit();g.origin = at;parent.add(g);return g; };
  const {T, B} = MOUNT[+front];n.length = T.distanceTo(B);
  n.body = node(P(0, 0, 0));n.knuckle = node(P(0, 0, WHEEL_Z));n.spin = node(P(0, 0, 0), n.knuckle);n.spin.origin = n.knuckle.origin;
  n.upper = node(front ? P(0, 352, 461) : P(50, 377, 466));n.stab = node(front ? P(215, -4, 0) : P(168, 6, 0));
  if (front) { n.lower = node(P(10, -89, 345));n.radius = node(P(-385, -69, 500)); } else { n.armA = node(P(-54, -46, 320));n.armB = node(P(70, -58, 205));n.trailing = node(P(-595, -45, 540)); }
  n.top = node(T);n.sprung = node(P(0, -30, 0), n.top);n.lower2 = node(P(0, 0, 0), n.top);for (const g of [n.top, n.sprung, n.lower2]) g.origin = P(0, 0, 0);
  (front ? frontCorner : rearCorner)(n, Q);beams(front, n.body.kit, Q);
  for (const [name, g] of Object.entries(n)) if (g.isObject3D) g.name = name;
  group.traverse(g => { if (g.kit) { g.kit.into(g, g.origin);delete g.kit; } });
  return group;
}

const low = P(), q = new THREE.Quaternion(), swing = (z0, z1, y) => -Math.asin(y / (z1 - z0));
/** Moves the parts of one corner: wheel up by `lift` mm, road-wheel angle and roll in radians. */
export function poseAxle(front, n, lift, steer, roll) {
  const {T, B} = MOUNT[+front], length = T.distanceTo(B);
  n.knuckle.position.set((WHEEL_Z - KING_Z) * Math.sin(steer), lift, KING_Z + (WHEEL_Z - KING_Z) * Math.cos(steer));n.knuckle.rotation.y = steer;n.spin.rotation.z = roll;
  n.upper.rotation.x = swing(front ? 461 : 466, 604, lift);n.stab.rotation.z = -Math.asin(lift * (front ? .62 : .8) / (front ? 172 : 85));
  if (front) { n.lower.rotation.x = swing(345, 664, lift);n.radius.rotation.z = Math.asin(lift * .72 / 330);low.copy(B).setY(B.y + lift * .5); }
  else { n.armA.rotation.x = swing(320, 622, lift);n.armB.rotation.x = swing(205, 622, lift);n.trailing.rotation.z = Math.asin(lift / 541);low.copy(B).setY(B.y + lift); }
  low.sub(T);const l = low.length(), short = length - l, seat = (front ? 236 : 206) - 30;
  n.top.quaternion.copy(q.setFromUnitVectors(DOWN, low.normalize()));n.lower2.position.y = short;n.sprung.scale.y = (seat - short) / seat;
}
