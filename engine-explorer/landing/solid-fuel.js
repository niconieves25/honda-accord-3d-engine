// Fuel system, air intake box and exhaust, as solid parts, in car space.
//
// Sources. Parts, order and shape: the 1993 EX 5-speed parts catalogue (fuel tank, fuel pipe, exhaust
// system, air cleaner) and the exhaust and fuel-pump pages of the 1991 workshop manual: twin front pipe
// with a wrapped flexible section, catalytic converter between two shields, flexible joint, resonator,
// the bend across the car, oval silencer with two tips; steel tank on two straps, filler on the left.
// APPROXIMATE, because no drawing gives them: every diameter and length, tank outline and depth, the
// exact run of pipes and lines, and where the filter, canister and air box sit.
import * as THREE from 'three';
import {CRANK_H, CRANK_S} from './car-lines.js';
import {bar, bellows, bent, block, bolt, boss, carve, cast, drum, fuse, Kit, nut, P, plate, rod, sheet, spun, strap, turned} from './solid.js';

const TAU = Math.PI * 2, X = P(1, 0, 0), Y = P(0, 1, 0), Z = P(0, 0, 1), O = P(0, 0, 0);
const V = (s, h, z) => P(s - CRANK_S, h - CRANK_H, z);
const FRONT_PIPE = [V(624, 300, 108), V(625, 246, 107), V(642, 192, 104), V(692, 163, 96), V(800, 158, 88), V(960, 162, 80)];
const MID = [V(1580, 200, 40), V(1900, 206, 14), V(2160, 210, 4)], BEND = [V(2640, 214, 0), V(2720, 216, -4), V(2806, 222, -46), V(2850, 228, -170), V(2878, 234, -310), V(2944, 240, -404), V(3060, 246, -430)];
const LAST = [V(3076, 246, -430), V(3320, 250, -434), V(3470, 300, -424), V(3645, 356, -392), V(3800, 330, -350), V(3925, 306, -330)];
/** the way the gases go, and the petrol, for the moving dots */
export const GAS = [...FRONT_PIPE, V(1270, 184, 64), V(1430, 194, 52), ...MID, V(2400, 214, 0), ...BEND, ...LAST, V(4440, 306, -330), V(4650, 288, -318)];
export const PETROL = [V(3330, 455, 330), V(3130, 446, 372), V(2944, 330, 398), V(2880, 226, 372), V(2700, 206, 352), V(1560, 206, 352), V(1390, 260, 340), V(1300, 420, 300), V(1262, 560, 236), V(1212, 590, 215), V(1190, 700, 215), V(1130, 716, 262), V(1010, 690, 340), V(962, 641, 360)];

/** a round turned part flattened to an oval, along x from `a` */
const oval = (a, profile, k, seg = 64) => turned(O, X, profile, seg).applyMatrix4(new THREE.Matrix4().makeScale(1, k, 1)).translate(a.x, a.y, a.z);
/** gasket faces and nuts of a flanged joint; `n` = 2 or 3 bolts, facing along x */
function flange(k, at, r, n, turn = 0, tilt = 0) {
  const pts = [], R = r + 26;for (let i = 0; i < n; i++) { const a = turn + i / n * TAU;for (const d of [-.32, 0, .32]) pts.push([(R + 11 - Math.abs(d) * 22) * Math.cos(a + d), (R + 11 - Math.abs(d) * 22) * Math.sin(a + d)]);const m = a + Math.PI / n;pts.push([(r + 9) * Math.cos(m), (r + 9) * Math.sin(m)]); }
  const holes = [[0, 0, r]], u = P(-Math.sin(tilt), Math.cos(tilt), 0);
  for (const d of [-7, 7]) k.add('iron', plate(pts, holes, 9, {at: at.clone().add(P(d, 0, 0)), u, v: Z, smooth: true, bevel: 1.2}));
  k.add('steel', turned(at.clone().add(P(-2.4, 0, 0)), X, [[0, r], [0, r + 7], [4.8, r + 7], [4.8, r]], 40));
  for (let i = 0; i < n; i++) { const a = turn + i / n * TAU, c = at.clone().addScaledVector(u, R * Math.cos(a)).addScaledVector(Z, R * Math.sin(a));k.add('zinc', bolt(c.clone().add(P(-11.5, 0, 0)), P(-1, 0, 0), 9, 40), nut(c.clone().add(P(11.5, 0, 0)), X, 9)); }
}
/** rubber hanging ring with its two holes, hook below and hook above */
function hanger(k, at, from, low = 34) {
  k.add('rubber', cast(carve(2, drum(at.clone().add(P(-10, 0, 0)), at.clone().add(P(10, 0, 0)), 30, 4), rod(at.clone().add(P(-20, 14, 0)), at.clone().add(P(20, 14, 0)), 6.5), rod(at.clone().add(P(-20, -14, 0)), at.clone().add(P(20, -14, 0)), 6.5), bar(at.clone().add(P(-20, 0, 0)), at.clone().add(P(20, 0, 0)), 22, 7, 3)), at.clone().add(P(-16, -36, -36)), at.clone().add(P(16, 36, 36)), 2.4));
  k.add('enamel', bent([at.clone().add(P(18, -14, 0)), at.clone().add(P(-14, -14, 0)), at.clone().add(P(-26, -low, 0)), from], 5, {seg: 10}), bent([at.clone().add(P(-18, 14, 0)), at.clone().add(P(14, 14, 0)), at.clone().add(P(26, 34, 0)), at.clone().add(P(26, 58, 0))], 5, {seg: 10}));
}
const clip = (k, at, dir, r) => k.add('zinc', turned(at.clone().addScaledVector(dir, -5), dir, [[0, r], [0, r + 1.6], [10, r + 1.6], [10, r]], 32), block(at.clone().add(P(0, r + 5, 0)), 9, 9, 12, 1.5));

export function buildExhaust(Q) {
  const root = new THREE.Group(), k = new Kit().part('frontPipe'), step = Math.min(Q, 3);
  // Front pipe: a two-bore flange under the manifold, two pipes joining, then the wrapped flexible section.
  k.add('iron', plate([[-62, -8], [-50, -24], [50, -24], [62, -8], [62, 8], [50, 24], [-50, 24], [-62, 8]], [[-22, 0, 17], [22, 0, 17]], 11, {at: V(624, 303, 108), u: Z, v: X}));
  for (const [x, z] of [[0, 52], [0, -52], [-16, 0]]) k.add('zinc', nut(V(624 + x, 297, 108 + z), P(0, -1, 0), 10, {stud: 8}));
  for (const d of [-1, 1]) k.add('tube', bent(FRONT_PIPE.map((p, i) => p.clone().add(P(0, 0, d * [22, 22, 22, 21, 20, 14][i]))), 19.5, {seg: 22, n: 90}));
  k.add('tube', cast(fuse(10, ...[-1, 1].map(d => rod(V(930, 161, 81 + d * 16), V(985, 163, 79 + d * 8), 21, 22)), rod(V(985, 163, 79), V(1040, 166, 77), 29, 26)), V(900, 120, 30), V(1072, 210, 130), step));
  k.add('shield', oval(V(1040, 168, 76), [[0, 26], [4, 33], [18, 38], [170, 38], [184, 33], [188, 26]], 1, 48));
  for (let i = 0; i < 9; i++) k.add('shield', turned(V(1062 + i * 18, 168, 76), X, [[0, 37], [2, 40.5], [7, 40.5], [9, 37]], 48));
  clip(k, V(1050, 168, 76), X, 35);clip(k, V(1218, 168, 76), X, 34);
  k.add('tube', bent([V(1216, 168, 76), V(1250, 172, 72), V(1290, 184, 66), V(1322, 192, 60)], 25, {seg: 24}));
  k.add('zinc', strap([[930 - CRANK_S, 186 - CRANK_H], [960 - CRANK_S, 200 - CRANK_H], [1000 - CRANK_S, 206 - CRANK_H], [1010 - CRANK_S, 244 - CRANK_H]], 80, 46, 3));
  // Oxygen sensor.
  k.part('oxygen');k.add('steel', turned(V(902, 180, 94), P(-.2, 1, .25), [[0, 0], [0, 12], [6, 12], [6, 10], [16, 10], [16, 8], [44, 8], [46, 5], [46, 0]], 6)).add('black', bent([V(893, 224, 105), V(884, 262, 118), V(900, 300, 150), V(940, 330, 170)], 3.6, {seg: 8}));
  // Catalytic converter between its two pressed shields.
  k.part('catalyst');flange(k, V(1330, 194, 58), 25, 3, .5);
  k.add('tube', oval(V(1338, 195, 57), [[0, 26], [26, 30], [62, 62], [182, 62], [218, 30], [240, 26]], .82));
  k.part('catShield');const half = sign => sheet((u, v) => { const a = (.06 + v * .88) * Math.PI, wave = Math.max(0, Math.sin(u * TAU * 5)) ** 2 * 5 * Math.min(1, u * 12, (1 - u) * 12), r = 74 + wave - 10 * Math.max(0, .12 - u) / .12 - 10 * Math.max(0, u - .88) / .12;return P(1378 - CRANK_S + u * 160, 195 - CRANK_H + sign * (8 + (r - 12) * Math.sin(a)), 57 - r * 1.06 * Math.cos(a) * sign); }, 60, 26, 1.6);
  k.add('shield', half(1), half(-1));
  for (const s of [1392, 1524]) for (const d of [-1, 1]) k.add('shield', block(V(s, 195, 57 + d * 84), 34, 15, 20, 2)).add('zinc', bolt(V(s, 188, 57 + d * 87), P(0, -1, 0), 6));
  k.part('middlePipe');flange(k, V(1584, 201, 40), 25, 3, .5);
  // Pipe B: bracket, flexible joint, resonator, then across the car in front of the tank.
  k.add('tube', bent([V(1592, 201, 39), ...MID.slice(1)], 25, {seg: 24, n: 60}));
  k.add('steel', bellows(V(2160, 210, 4), X, 92, 29, 29, 9, 44));for (const s of [2152, 2246]) k.add('tube', turned(V(s, 210, 4), X, [[0, 25], [0, 31], [12, 31], [12, 25]], 44));
  k.add('tube', turned(V(2256, 212, 2), X, [[0, 25], [40, 25], [54, 30], [74, 56], [80, 58], [330, 58], [336, 56], [356, 30], [370, 25], [400, 25]], 64));
  for (const s of [2336, 2584]) k.add('tube', turned(V(s, 212, 2), X, [[0, 57], [1.5, 60.5], [6.5, 60.5], [8, 57]], 64));
  k.add('tube', bent(BEND, 25, {seg: 24, n: 110}));flange(k, V(3068, 246, -430), 25, 2, .4);
  k.add('zinc', plate([[-38, -16], [38, -16], [46, 0], [38, 16], [-38, 16], [-46, 0]], [[-30, 0, 5], [30, 0, 5]], 3.5, {at: V(1880, 236, 14), u: Z, v: X}));k.add('enamel', bent([V(1880, 230, -26), V(1880, 206, -22), V(1880, 180, 14), V(1880, 206, 50), V(1880, 230, 54)], 5, {seg: 10}));
  k.part('hangers');hanger(k, V(1920, 262, 74), V(1890, 228, 44), 26);hanger(k, V(1920, 262, -46), V(1890, 228, -16), 26);
  // Silencer: rolled oval drum with folded ends, two tail pipes with polished tips.
  k.part('silencer');k.add('tube', bent(LAST, 25, {seg: 24, n: 100}));
  const c = V(3926, 306, -330);k.add('tube', oval(c, [[-14, 25], [0, 27], [8, 60], [14, 106], [22, 114], [470, 114], [478, 106], [484, 60], [488, 0]], .66, 84));
  for (const d of [10, 462]) k.add('tube', oval(c.clone().add(P(d, 0, 0)), [[0, 113], [2, 119], [18, 119], [20, 113]], .67, 84));
  for (const d of [150, 320]) k.add('tube', oval(c.clone().add(P(d, 0, 0)), [[0, 113], [4, 116], [10, 116], [14, 113]], .665, 84));
  k.add('tube', block(c.clone().add(P(245, 0, 114.5)), 430, 22, 3, 1));
  for (const z of [-292, -362]) k.part('silencer').add('tube', bent([V(4404, 300, z), V(4470, 300, z), V(4520, 292, z), V(4600, 288, z)], 18, {seg: 20})).part('tips').add('chrome', turned(V(4556, 290, z), P(1, -.03, 0), [[0, 19], [0, 22], [100, 22], [100, 20], [30, 19.5]], 44)).add('zinc', bolt(V(4572, 266, z), P(0, -1, 0), 6));
  k.part('hangers');hanger(k, V(3560, 400, -340), V(3540, 336, -396), 40);hanger(k, V(4430, 398, -230), V(4400, 340, -262), 40);
  // Pressed baffles between the hot parts and the floor.
  const arch = (s0, s1, z0, z1, h0, h1, wide, tall, ribs) => sheet((u, v) => { const a = v * 2 - 1, r = Math.max(0, Math.sin(u * TAU * ribs)) ** 4 * 5 * (1 - a * a);return P(s0 + (s1 - s0) * u - CRANK_S, h0 + (h1 - h0) * u - CRANK_H + tall * (1 - Math.abs(a) ** 3.2) + r, z0 + (z1 - z0) * u + a * wide); }, ribs * 10, 24, 1.4);
  k.part('floorShields');k.add('shield', arch(1640, 2650, 42, 0, 236, 250, 96, 52, 16), arch(3930, 4400, -330, -330, 330, 330, 150, 78, 7));
  k.add('shield', sheet((u, v) => { const r = Math.max(0, Math.sin(v * TAU * 6)) ** 4 * 4;return P(2912 - CRANK_S + r + 6 * Math.sin(u * Math.PI), 200 - CRANK_H + u * 150, 20 - v * 330); }, 16, 60, 1.4));
  k.into(root, O);return root;
}

export function buildFuel(Q) {
  const root = new THREE.Group(), k = new Kit(), step = Math.max(Q, 4);
  // Tank: two pressed shells welded round the edge. Deep channels stiffen the top; straps sit in the bottom ones.
  const box = (s, h, z0, z1, wide, tall, r) => bar(V(s, h, z0), V(s, h, z1), wide, tall, r);
  const shell = carve(16, fuse(26, box(3190, 268, -362, 452, 424, 86, 34), box(3196, 342, -350, 440, 408, 112, 34), box(3290, 392, -330, 420, 224, 96, 30), box(3120, 392, 190, 420, 180, 44, 18)),
    rod(V(2900, 430, 70), V(3240, 452, 20), 40, 34), rod(V(3200, 470, 180), V(3460, 470, 130), 34), rod(V(2900, 414, -190), V(3300, 470, -240), 26), rod(V(2900, 220, 300), V(3500, 220, 300), 20), rod(V(2900, 220, -210), V(3500, 220, -210), 20));
  const pads = [[3080, 396, -110, 110, 74], [3080, 396, -290, 120, 70], [3320, 437, -230, 110, 90], [3060, 412, 300, 120, 66]].map(([s, h, z, w, d]) => box(s, h, z - w / 2, z + w / 2, d, 30, 8));
  k.part('tank');k.add('tank', cast(fuse(9, shell, ...pads), V(2950, 205, -384), V(3430, 462, 474), step));
  const rim = (r, g) => { const a = [];for (const [cz, cs, t0] of [[452 - r, 3402 - r, 0], [-362 + r, 3402 - r, 1], [-362 + r, 2978 + r, 2], [452 - r, 2978 + r, 3]]) for (let i = 0; i <= 5; i++) { const t = (t0 + i / 5) * Math.PI / 2;a.push([cz + (r + g) * Math.cos(t), cs - CRANK_S + (r + g) * Math.sin(t)]); } return a; };
  k.add('tank', plate(rim(46, 17), [rim(46, -22)], 5, {at: P(0, 306 - CRANK_H, 0), u: Z, v: X, bevel: .8}));
  // Straps with their bolts.
  k.part('tankStraps');for (const z of [300, -210]) {
    const line = [[2930, 330], [2952, 326], [2972, 262], [2992, 234], [3020, 226], [3360, 226], [3392, 236], [3412, 268], [3424, 340], [3452, 346]].map(([s, h]) => [s - CRANK_S, h - CRANK_H - 3]);
    k.add('zinc', strap(line, z, 36, 3));for (const [s, h] of [[2938, 326], [3442, 342]]) k.add('zinc', bolt(V(s, h, z), P(0, -1, 0), 10, 24));
  }
  k.add('zinc', bolt(V(3190, 223, 60), P(0, -1, 0), 12));
  // Pump bracket with its eight nuts, banjo and wiring; level sender with locking ring; two-way valve.
  k.part('fuelPump');let c = V(3320, 440, 330);k.add('zinc', turned(c, Y, [[0, 0], [0, 62], [4, 62], [6, 58], [6, 34], [10, 30], [10, 0]], 56));for (let i = 0; i < 8; i++) k.add('zinc', nut(c.clone().add(P(50 * Math.cos(i * TAU / 8), 5, 50 * Math.sin(i * TAU / 8))), Y, 6, {stud: 4}));
  k.add('steel', turned(c.clone().add(P(10, 9, 10)), Y, [[0, 9], [10, 9], [10, 0]], 24)).add('zinc', bolt(c.clone().add(P(10, 21, 10)), Y, 10)).add('steel', turned(c.clone().add(P(10, 13, 10)), Y, [[0, 5], [0, 11], [8, 11], [8, 5]], 28));
  k.add('black', block(c.clone().add(P(-20, 18, -14)), 24, 18, 18, 3), bent([c.clone().add(P(-20, 26, -14)), c.clone().add(P(-50, 40, -40)), c.clone().add(P(-40, 40, -120)), c.clone().add(P(0, 40, -180))], 5, {seg: 10}));
  k.part('fuelSender');c = V(3330, 440, -40);k.add('zinc', turned(c, Y, [[0, 0], [0, 48], [5, 48], [5, 40], [9, 38], [9, 0]], 48)).add('black', turned(c.clone().add(P(0, 8, 0)), Y, [[0, 0], [0, 30], [6, 29], [8, 12], [20, 12], [20, 0]], 40), block(c.clone().add(P(0, 26, 0)), 20, 14, 26, 2));for (let i = 0; i < 3; i++) k.add('zinc', block(P(44, 0, 0), 14, 8, 12, 1.5).rotateY(i * TAU / 3).translate(c.x, c.y + 7, c.z));
  k.part('tankValve');c = V(3240, 440, 90);k.add('black', turned(c, Y, [[0, 0], [0, 22], [14, 22], [16, 18], [26, 16], [26, 0]], 36)).add('rubber', bent([c.clone().add(P(0, 20, 12)), c.clone().add(P(-10, 24, 60)), c.clone().add(P(-20, 20, 130))], 6, {seg: 12}));
  // Filler: ribbed hose, neck and breather up to the lid on the left rear wing.
  const neck = [V(3500, 356, 470), V(3560, 420, 456), V(3590, 560, 452), V(3640, 690, 480), V(3750, 770, 610), V(3830, 802, 742)];
  k.part('filler');k.add('rubber', bent([V(3386, 330, 440), V(3440, 334, 470), V(3506, 362, 470)], 27, {seg: 24}));for (const u of [0, 1, 2, 3, 4, 5]) k.add('rubber', turned(V(3420 + u * 11, 333 + u * 3.4, 462 + u * 2), P(1, .28, .2), [[0, 26], [2, 31], [5, 31], [7, 26]], 32));
  k.add('enamel', bent(neck, 24, {seg: 22, n: 70}), bent(neck.map((p, i) => p.clone().add(P(i > 3 ? -10 : -26, i > 3 ? -32 : -12, i > 3 ? 8 : 22))), 8, {seg: 12, n: 60}));clip(k, V(3512, 366, 470), P(.8, .5, 0), 27);
  const lid = P(.52, .2, .83).normalize(), top = neck[5];k.add('rubber', turned(top.clone().addScaledVector(lid, -10), lid, [[0, 25], [0, 40], [6, 46], [16, 46], [16, 25]], 44)).add('zinc', turned(top.clone().addScaledVector(lid, 2), lid, [[0, 22], [0, 30], [16, 30], [16, 22]], 40)).add('black', turned(top.clone().addScaledVector(lid, 14), lid, [[0, 0], [0, 33], [4, 36], [16, 35], [18, 30], [18, 0]], 44), block(P(0, 0, 0), 12, 58, 14, 4).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Z, lid)).translate(...top.clone().addScaledVector(lid, 36).toArray()));

  // Feed, return and vapour pipes under the floor, in plastic clips, to the engine bay.
  const run = (dz, dh, end) => [V(3130, 440 + dh, 372 - dz), V(2946, 330, 398 - dz), V(2880, 226 + dh, 372 - dz), V(2700, 206 + dh, 352 - dz), V(2100, 206 + dh, 352 - dz), V(1560, 206 + dh, 352 - dz), V(1390, 260 + dh, 340 - dz), V(1300, 420, 300 - dz), ...end];
  k.part('fuelPipes');k.add('zinc', bent(PETROL.slice(0, 10), 5, {seg: 12, n: 190}), bent(run(16, 0, [V(1268, 560, 218), V(1262, 640, 180)]), 4, {seg: 10, n: 170}), bent(run(30, 0, [V(1266, 540, 120), V(1250, 600, -140), V(1200, 640, -400), V(1164, 660, -440)]), 4, {seg: 10, n: 190}));
  for (const s of [2560, 2260, 1960, 1660]) k.add('black', block(V(s, 208, 337), 26, 18, 56, 3)).add('zinc', plate([[-14, -40], [14, -40], [14, 40], [-14, 40]], [[0, -34, 3]], 2.5, {at: V(s, 218, 337), u: X, v: Z}), bolt(V(s, 200, 300), P(0, -1, 0), 6));
  // Filter on the bulkhead, hose with banjo fittings to the rail.
  k.part('fuelFilter');c = V(1190, 596, 215);k.add('steel', turned(c, Y, [[0, 0], [0, 26], [4, 32], [40, 34], [44, 37], [50, 37], [54, 34], [82, 32], [88, 24], [88, 0]], 52), turned(c.clone().add(P(0, 86, 0)), Y, [[0, 10], [14, 10], [14, 0]], 24)).add('zinc', bolt(c.clone().add(P(0, 110, 0)), Y, 12), turned(c.clone().add(P(0, 99, 0)), Y, [[0, 6], [0, 14], [10, 14], [10, 6]], 28), turned(c.clone().add(P(0, 56, 0)), Y, [[0, 34], [0, 36.5], [18, 36.5], [18, 34]], 44), plate([[-30, -40], [30, -40], [30, 40], [-30, 40]], [[0, 26, 5]], 3, {at: c.clone().add(P(50, 60, 0)), u: Z, v: Y}), bolt(c.clone().add(P(48, 86, 0)), P(-1, 0, 0), 8));
  k.part('feedHose');k.add('rubber', bent([V(1176, 700, 222), V(1130, 716, 262), V(1040, 704, 326), V(980, 676, 352)], 8, {seg: 14, n: 40}));k.add('steel', bent([V(1190, 700, 215), V(1172, 701, 224)], 5), bent([V(984, 678, 351), V(966, 660, 358), V(962, 641, 360)], 5, {seg: 12}), turned(V(962, 634, 360), Y, [[0, 0], [0, 12], [12, 12], [12, 0]], 28));
  // Vapour canister.
  k.part('canister');c = V(1160, 500, -450);k.add('black', turned(c, Y, [[0, 0], [0, 46], [8, 52], [120, 52], [126, 55], [134, 55], [138, 50], [150, 44], [152, 0]], 56), ...[[20, 20], [-22, 12], [4, -26]].map(([x, z]) => turned(c.clone().add(P(x, 148, z)), Y, [[0, 7], [16, 7], [17, 5], [17, 0]], 20))).add('zinc', turned(c.clone().add(P(0, 60, 0)), Y, [[0, 52], [0, 54.5], [22, 54.5], [22, 52]], 48));
  k.add('rubber', bent([V(1164, 664, -462), V(1150, 700, -452), V(1100, 716, -400), V(1050, 690, -300)], 5, {seg: 10}));

  // Air box: lower tray, filter seam, ribbed lid with clips, snorkel and the resonator inside the wing.
  c = V(772, 640, -384);const at = (x, y, z) => c.clone().add(P(x, y, z));
  k.part('airBox');k.add('resin', cast(carve(3, fuse(7, bar(at(0, -34, -88), at(0, -34, 88), 180, 74, 16), bar(at(0, -2, -96), at(0, -2, 96), 200, 10, 4), rod(at(60, -30, 40), at(62, -20, 108), 30)), ...[-60, -30, 0, 30, 60].map(z => bar(at(-96, -40, z), at(-96, -80, z), 7, 10, 2, X))), at(-108, -78, -104), at(108, 12, 122), Math.max(3, step * .8)));
  k.part('airCover');k.add('resin', cast(fuse(7, bar(at(0, 30, -84), at(0, 30, 84), 176, 56, 18), bar(at(0, 7, -96), at(0, 7, 96), 200, 8, 3), ...[-60, -36, -12, 12, 36, 60].map(z => bar(at(-70, 58, z), at(70, 58, z), 8, 9, 3)), rod(at(56, 24, 60), at(58, 25, 118), 36)), at(-108, 1, -104), at(108, 68, 134), Math.max(3, step * .8)));
  k.part('airFilter');k.add('rubber', block(at(0, 2.6, 0), 194, 5, 186, 2));
  k.part('airCover');for (const [x, z, a] of [[-102, -50, 0], [-102, 50, 0], [102, -50, 0], [-50, -98, 1], [50, -98, 1]]) k.add('steel', block(at(x, 2, z), a ? 22 : 4, 34, a ? 4 : 22, 1.4));
  k.add('steel', turned(at(58, 25, 92), Z, [[0, 41], [0, 43], [11, 43], [11, 41]], 44));
  k.part('resonator');k.add('resin', bent([at(-60, -44, -70), at(-120, -50, -84), at(-172, -80, -120), at(-216, -150, -196), at(-240, -200, -272)], 30, {seg: 24, n: 60}));
  k.add('resin', cast(carve(4, fuse(26, bar(V(470, 300, -700), V(470, 460, -690), 90, 170, 26, X), rod(V(520, 440, -668), V(536, 452, -652), 34)), ...[340, 380, 420].map(h => bar(V(376, h, -700), V(566, h, -700), 200, 5, 2)).map(f => (x, y, z) => Math.max(f(x, y, z), 40 - Math.abs(z + 698)))), V(370, 280, -760), V(570, 500, -600), step));
  k.into(root, O);return root;
}
