// Radiator, fans and hoses, then heating and air conditioning, as solid parts, in car space.
//
// Sources. Parts, order and shape: the 1993 EX 5-speed parts catalogue (Denso radiator, radiator hose,
// water valve, heater unit and blower, condenser, compressor, cooling unit, A/C hoses) and the cooling
// and heater pages of the 1991 workshop manual: upper hose from the middle of the top tank to the end of
// the cylinder head, lower hose to the thermostat housing, radiator fan on the right and condenser fan
// on the left, blower, evaporator and heater side by side behind the dashboard.
// APPROXIMATE, because no drawing gives them: all sizes, hose and pipe runs, compressor position, and
// its belt, which on the car also turns the alternator. The fins are fewer and coarser than the real ones.
import * as THREE from 'three';
import {CRANK_H, CRANK_S, SIDE} from './car-lines.js';
import {bar, bent, block, bolt, boss, both, carve, cast, drum, fuse, Kit, nut, P, plate, rod, sheet, spun, turned} from './solid.js';

const TAU = Math.PI * 2, X = P(1, 0, 0), Y = P(0, 1, 0), Z = P(0, 0, 1), IN = P(0, 0, -1), O = P(0, 0, 0);
const V = (s, h, z) => P(s - CRANK_S, h - CRANK_H, z);
const node = (parent, name, at = O) => { const g = new THREE.Group();g.name = name;g.position.copy(at);parent.add(g);return g; };
export const FANS = {R: V(398, 455, -172), C: V(398, 455, 172)};
/** where the water goes, for the moving dots */
export const HOT = [V(588, 582, -120), V(548, 600, -104), V(500, 634, -58), V(452, 634, -8), V(408, 622, 8)];
export const COLD = [V(362, 300, -250), V(420, 298, -252), V(482, 312, -262), V(528, 390, -258), V(566, 500, -226), V(640, 548, -196), V(800, 556, -190), V(950, 546, -212), V(1030, 512, -212), V(1052, 456, -178), V(1026, 440, -146), V(1000, 440, -132)];
export const HEAT_OUT = [V(960, 596, -140), V(1040, 640, -170), V(1160, 690, -110), V(1270, 706, -58)], HEAT_IN = [V(1322, 706, -58), V(1380, 706, -52), V(1452, 700, -40)];
export const HEAT_BACK = [V(1452, 652, 6), V(1370, 650, 0), V(1240, 600, -40), V(1120, 510, -110), V(1056, 480, -140), V(1016, 462, -136)];

const beam = (a, b, w, t, up = X) => { const d = b.clone().sub(a), l = d.length(), g = new THREE.BoxGeometry(w, l, t), y = d.normalize(), z = up.clone().addScaledVector(y, -up.dot(y)).normalize();return g.applyMatrix4(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)).translate(...a.clone().add(b).multiplyScalar(.5).toArray()); };
/** spring clamp with its two ears */
const clamp = (k, at, dir, r, ear = Y) => { const d = dir.clone().normalize(), u = ear.clone().addScaledVector(d, -ear.dot(d)).normalize();k.add('zinc', turned(at.clone().addScaledVector(d, -6), d, [[0, r], [0, r + 1.8], [12, r + 1.8], [12, r]], 36), beam(at.clone().addScaledVector(u, r).addScaledVector(d, 3), at.clone().addScaledVector(u, r + 11).addScaledVector(d, 4), 9, 2, d), beam(at.clone().addScaledVector(u, r).addScaledVector(d, -3), at.clone().addScaledVector(u, r + 11).addScaledVector(d, -4), 9, 2, d)); };
const hose = (k, path, r, r1 = r) => { k.add('rubber', bent(path, r, {seg: 20, n: path.length * 12}));const n = path.length;clamp(k, path[0].clone().lerp(path[1], 10 / path[0].distanceTo(path[1])), path[1].clone().sub(path[0]), r);clamp(k, path[n - 1].clone().lerp(path[n - 2], 10 / path[n - 1].distanceTo(path[n - 2])), path[n - 2].clone().sub(path[n - 1]), r); };
/** plug with its loom */
const plug = (k, path, r = 3.6) => { const e = path.at(-1);k.add('black', bent(path, r, {seg: 8}), block(e, 16, 26, 20, 2.5), block(e.clone().add(P(0, -15, 0)), 13, 10, 16, 1.5)); };

export function buildCooling(Q) {
  const root = new THREE.Group(), k = new Kit(), step = Math.min(Q, 3.4), W = 344;
  // Core: flat tubes with rows of fins across, side plates.
  k.part('radiator');for (let z = -W + 10; z <= W - 10; z += 10.5) k.add('alloy', new THREE.BoxGeometry(26, 286, 2.2).translate(...V(338, 459, z).toArray()));
  for (let h = 320; h < 600; h += 5.6) k.add('alloy', new THREE.BoxGeometry(23, .9, 2 * W - 14).translate(...V(338, h, 0).toArray()));
  k.add('black', new THREE.BoxGeometry(3, 284, 2 * W - 16).translate(...V(338, 459, 0).toArray()));
  for (const s of [-1, 1]) k.add('alloy', plate([[-19, 0], [-19, 7], [-15, 7], [-15, 3], [15, 3], [15, 7], [19, 7], [19, 0]].map(([x, y]) => [x, y * s]), [], 300, {at: V(338, 459, s * (W - 4)), u: X, v: Z, bevel: 0}));
  // Moulded tanks with their crimped joints, necks, filler, mounting pins and drain.
  const top = fuse(14, bar(V(338, 620, -W + 6), V(338, 620, W - 6), 40, 34, 11), bar(V(338, 630, -190), V(338, 630, 60), 40, 32, 11), rod(V(338, 622, 8), V(398, 622, 8), 24, 18.5), boss(V(338, 640, -150), Y, 25, 26, 3));
  k.add('resin', cast(carve(2, top, rod(V(376, 622, 8), V(420, 622, 8), 14)), V(312, 598, -W - 8), V(406, 660, W + 8), step));
  const low = fuse(12, bar(V(338, 298, -W + 6), V(338, 298, W - 6), 40, 32, 11), rod(V(338, 300, -250), V(392, 300, -250), 24, 18.5), rod(V(346, 288, -10), V(374, 284, -10), 11));
  k.add('resin', cast(carve(2, low, rod(V(372, 300, -250), V(410, 300, -250), 14)), V(312, 266, -W - 8), V(400, 326, W + 8), step));
  for (const h of [602, 317]) { k.add('alloy', block(V(338, h, 0), 48, 7, 2 * W + 4, 2));for (const s of [-1, 1]) for (let z = -W + 8; z < W; z += 16) k.add('alloy', new THREE.BoxGeometry(2.4, 11, 9).translate(...V(338 + s * 24.6, h + (h > 400 ? 3 : -3), z).toArray())); }
  k.add('black', turned(V(378, 283, -10), X, [[0, 0], [0, 10], [10, 10], [12, 14], [22, 14], [22, 0]], 20), block(V(396, 283, -10), 14, 26, 5, 2));
  for (const s of [-1, 1]) {
    k.add('resin', turned(V(338, 634, s * 316), Y, [[0, 14], [6, 10], [30, 9], [32, 0]], 24), turned(V(338, 284, s * 300), P(0, -1, 0), [[0, 14], [10, 11], [26, 10], [26, 0]], 24));
    k.add('rubber', turned(V(338, 646, s * 316), Y, [[0, 9], [0, 22], [6, 25], [12, 25], [14, 19], [20, 19], [20, 9]], 32), turned(V(338, 252, s * 300), Y, [[0, 10], [0, 20], [8, 20], [10, 27], [18, 27], [18, 10]], 32));
    k.add('enamel', plate([[-26, -32], [20, -32], [44, -14], [44, 16], [20, 32], [-26, 30]], [[0, 0, 20], [32, 0, 4.5]], 3, {at: V(338, 660, s * 316), u: P(-1, 0, 0), v: Z}));k.add('zinc', bolt(V(306, 662, s * 316), Y, 6));
  }
  k.part('radiatorCap');k.add('brass', turned(V(338, 650, -150), Y, [[0, 22], [6, 22], [6, 26], [9, 26], [9, 20]], 40)).add('steel', turned(V(338, 660, -150), Y, [[0, 26], [0, 31], [7, 31], [10, 27], [11, 12], [13, 10], [13, 0]], 44));for (const s of [-1, 1]) k.add('steel', block(V(338, 664, -150 + s * 32), 20, 6, 16, 2));
  k.part('radiator');k.add('resin', turned(V(338, 652, -172), P(.3, .1, -1), [[0, 6], [14, 5], [16, 6.5], [18, 5], [22, 5], [22, 0]], 18));
  // Shrouds: a plate with a ring, struts to the motor in the middle.
  for (const [id, z, n] of [['R', -172, 6], ['C', 172, 4]]) {
    const c = FANS[id], wide = 168, tall = 152, own = n === 6 ? 'rad' : 'cond';k.part(own + 'Shroud');
    k.add('resin', plate([[-wide, -tall], [wide, -tall], [wide, tall], [-wide, tall]], [[0, 0, 142]], 3.5, {at: V(366, 455, z), u: Z, v: Y, curve: 60}), turned(V(364, 455, z), X, [[0, 142], [0, 147], [44, 147], [48, 151], [51, 151], [51, 142], [0, 142]], 90));
    for (const s of [-1, 1]) k.add('resin', new THREE.BoxGeometry(24, 2 * tall, 4).translate(...V(376, 455, z + s * (wide - 2)).toArray()), new THREE.BoxGeometry(24, 4, 2 * wide).translate(...V(376, 455 + s * (tall - 2), z).toArray()));
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, R = Math.min(Math.abs((wide - 4) / Math.cos(a)), Math.abs((tall - 4) / Math.sin(a)));if (R > 154) k.add('resin', beam(V(377, 455 + 146 * Math.sin(a), z + 146 * Math.cos(a)), V(374, 455 + R * Math.sin(a), z + R * Math.cos(a)), 3, 20)); }
    k.add('resin', turned(V(414, 455, z), X, [[0, 36], [0, 52], [9, 52], [9, 36], [0, 36]], 48));
    for (let i = 0; i < n; i++) { const a = (i + (n === 6 ? .25 : .5)) / n * TAU, p = r => V(418, 455 + r * Math.sin(a), z + r * Math.cos(a));k.add('resin', beam(p(48), p(150), 15, 5), beam(p(48).add(P(-5, 0, 0)), p(150).add(P(-5, 0, 0)), 4, 12)); }
    for (const [dy, dz] of [[tall + 8, -110], [tall + 8, 110], [-tall - 8, -110], [-tall - 8, 110]]) k.add('resin', block(V(368, 455 + dy, z + dz), 7, 26, 26, 3)).add('zinc', bolt(V(372, 455 + dy, z + dz), X, 6));
    // Motor: drawn steel can, ribbed end cap, three ears, loom.
    k.part(own + 'Motor');k.add('enamel', turned(V(410, 455, z), X, [[0, 0], [0, 28], [6, 40], [44, 40], [48, 38], [48, 0]], 56)).add('black', turned(V(456, 455, z), X, [[0, 0], [0, 43], [10, 43], [14, 38], [14, 18], [20, 16], [20, 0]], 56));
    for (let i = 0; i < 10; i++) k.add('black', new THREE.BoxGeometry(4, 18, 3).translate(0, 28, 0).rotateX(i / 10 * TAU).translate(...V(471, 455, z).toArray()));
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5;k.add('enamel', new THREE.BoxGeometry(4, 20, 16).translate(0, 42, 0).rotateX(a).translate(...V(425, 455, z).toArray())).add('zinc', bolt(V(427, 455 + 46 * Math.cos(a), z + 46 * Math.sin(a)), X, 5)); }
    plug(k, [V(466, 424, z + 10), V(470, 390, z + 20), V(446, 350, z + 36), V(430, 330, z + 40), V(428, 312, z + 40)]);
    k.into(root, O);
    // Fan: hub with cooling slots, swept twisted blades.
    const g = node(root, 'fan' + id, c), blades = n === 6 ? 5 : 4;
    k.part(own + 'Fan').add('resin', turned(P(-16, 0, 0), X, [[0, 0], [0, 38], [6, 43], [24, 43], [24, 38], [4, 34], [4, 0]], 52)).add('zinc', nut(P(-16, 0, 0), P(-1, 0, 0), 8));
    for (let i = 0; i < blades; i++) k.add('resin', sheet((u, v) => { const r = 40 + u * 97, wide = 46 + 36 * Math.sin(u * 2), a = i / blades * TAU + (v - .5) * wide / r + .34 * u * u, x = (v - .5) * (34 - 14 * u) + 5 * Math.sin(v * Math.PI) - 4;return P(x, r * Math.cos(a), r * Math.sin(a)); }, 14, 9, 2.4));
    k.into(g, O);
  }
  // Hoses with their clamps and the coolant bottle.
  k.part('upperHose');hose(k, HOT, 20);k.part('lowerHose');hose(k, COLD, 20);k.add('rubber', turned(COLD[4].clone().lerp(COLD[3], .5), COLD[3].clone().sub(COLD[4]), [[-34, 20], [-32, 23], [30, 23], [32, 20]], 32));
  k.part('overflow');const b = V(442, 470, -432), t = V(442, 612, -432);
  k.add('plastic', cast(carve(3, fuse(8, bar(V(442, 390, -432), V(442, 598, -432), 116, 62, 14, Z), bar(V(428, 330, -432), V(428, 420, -432), 82, 56, 14, Z), rod(V(442, 590, -432), V(442, 612, -432), 23)), bar(V(382, 420, -400), V(382, 420, -464), 16, 8, 2), bar(V(500, 462, -400), V(500, 462, -464), 16, 60, 4)), V(368, 312, -474), V(512, 616, -390), step));
  k.add('black', turned(t, Y, [[-4, 23], [-4, 31], [6, 32], [12, 30], [14, 12], [20, 11], [22, 0]], 44), ...[...Array(12).keys()].map(i => new THREE.BoxGeometry(3, 9, 5).translate(32, 1, 0).rotateY(i / 12 * TAU).translate(t.x, t.y, t.z)));
  k.add('resin', bent([V(442, 630, -432), V(442, 646, -432), V(430, 652, -424), V(410, 652, -410)], 5)).add('rubber', bent([V(420, 652, -416), V(388, 654, -390), V(362, 656, -300), V(354, 656, -230), V(344, 655, -192)], 6.5, {seg: 14, n: 50}));
  k.add('enamel', plate([[-16, -46], [16, -46], [16, 46], [-16, 46]], [[0, 32, 4], [0, -32, 4]], 3, {at: V(442, 500, -468), u: X, v: Y})).add('zinc', bolt(V(442, 532, -470), IN, 6));
  // Heater water valve on the bulkhead, with its cable lever.
  k.part('heaterHoses');hose(k, HEAT_OUT, 11);hose(k, HEAT_IN, 11);hose(k, HEAT_BACK, 11);
  k.part('waterValve');k.add('resin', cast(fuse(6, drum(V(1280, 706, -58), V(1312, 706, -58), 21, 4), rod(V(1264, 706, -58), V(1330, 706, -58), 10.5), drum(V(1296, 706, -58), V(1296, 744, -58), 13, 3)), V(1254, 676, -86), V(1340, 752, -30), 2.4));
  k.add('zinc', beam(V(1296, 746, -58), V(1296, 748, -16), 11, 3, Y), bolt(V(1296, 747, -58), Y, 6), plate([[-34, -30], [34, -30], [34, 30], [-34, 30]], [[0, 18, 4]], 2.5, {at: V(1296, 700, -84), u: X, v: Y})).add('black', bent([V(1296, 752, -18), V(1340, 760, -14), V(1420, 768, 30), V(1470, 740, 110)], 3, {seg: 8}));
  k.into(root, O);return root;
}

export function buildClimate(Q) {
  const root = new THREE.Group(), k = new Kit(), step = Math.max(Q, 3.6);
  // Condenser in front of the radiator.
  k.part('condenser');for (let h = 322; h <= 610; h += 9.6) k.add('alloy', new THREE.BoxGeometry(17, 2.4, 640).translate(...V(276, h, 0).toArray()));
  for (let z = -316; z <= 316; z += 7.2) k.add('alloy', new THREE.BoxGeometry(14, 288, .9).translate(...V(276, 466, z).toArray()));
  k.add('black', new THREE.BoxGeometry(2, 288, 636).translate(...V(276, 466, 0).toArray()));
  for (const s of [-1, 1]) k.add('alloy', turned(V(276, 308, s * 326), Y, [[0, 0], [0, 11], [316, 11], [316, 0]], 28), block(V(276, 340, s * 340), 30, 46, 3, 1)).add('rubber', turned(V(276, 286, s * 316), Y, [[0, 6], [0, 13], [12, 15], [20, 11], [20, 6]], 24));
  k.add('alloy', block(V(276, 624, 0), 24, 6, 650, 2), block(V(276, 312, 0), 24, 6, 650, 2), block(V(292, 590, 326), 26, 26, 22, 3), block(V(292, 352, 326), 26, 26, 22, 3));

  // Compressor on its bracket, magnetic clutch, belt from an extra groove on the crank pulley.
  const c = V(590, 345, 0), at = (x, y, z) => P(c.x + x, c.y + y, z + SIDE), ears = [[52, 46], [52, -46], [-52, 46], [-52, -46]];
  k.part('compressor');k.add('alloy', cast(carve(2, fuse(8, drum(at(0, 0, 128), at(0, 0, 244), 57, 7), drum(at(0, 0, 238), at(0, 0, 262), 38, 4), ...ears.flatMap(([x, y]) => [128, 208].map(z => boss(at(x, y, z + 14), Z, 12, 30, 2))), ...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * TAU + .6;return rod(at(58 * Math.cos(a), 58 * Math.sin(a), 142), at(58 * Math.cos(a), 58 * Math.sin(a), 236), 7); }), bar(at(-6, 58, 152), at(-6, 58, 196), 40, 26, 5)), ...ears.map(([x, y]) => rod(at(x, y, 110), at(x, y, 260), 5))), at(-76, -72, 118), at(76, 84, 270), Math.min(step, 3.4)));
  for (const [x, y] of ears) k.add('zinc', bolt(at(x, y, 128), IN, 9), nut(at(x, y, 238), Z, 9));
  for (const z of [186, 202]) k.add('alloy', turned(at(0, 0, z), Z, [[0, 56], [0, 60.5], [5, 60.5], [5, 56]], 64));
  k.part('compBracket');k.add('enamel', cast(carve(3, fuse(9, bar(at(62, 60, 214), at(62, -60, 214), 14, 40, 3, X), bar(at(62, 46, 214), at(104, 66, 214), 14, 30, 3), bar(at(62, -46, 214), at(104, -30, 214), 14, 30, 3)), boss(at(62, 0, 214), Z, 13, 40, 1)), at(38, -72, 200), at(112, 86, 228), Math.min(step, 3)));
  k.part('compClutch');k.add('enamel', turned(at(0, 0, 262), Z, [[0, 40], [0, 50], [18, 50], [18, 40]], 60)).add('steel', turned(at(0, 0, 286), Z, [[-2, 46], [-2, 62], [2, 62], [3, 58], [6, 58], [7, 61], [9, 58], [11, 61], [13, 58], [15, 61], [17, 58], [19, 58], [21, 62], [24, 62], [24, 46]], 80));
  k.add('enamel', turned(at(0, 0, 311), Z, [[0, 0], [0, 54], [5, 54], [5, 22], [10, 20], [10, 0]], 64)).add('zinc', bolt(at(0, 0, 321), Z, 7), ...[0, 1, 2].map(i => turned(at(34 * Math.cos(i * TAU / 3), 34 * Math.sin(i * TAU / 3), 316), Z, [[0, 7], [4, 6], [4, 0]], 18)));
  k.part('acBelt');const crank = P(0, 0, SIDE);k.add('steel', turned(crank.clone().setZ(SIDE + 294), Z, [[0, 0], [0, 62], [3, 58], [15, 58], [18, 62], [18, 30], [14, 28], [14, 0]], 80));
  const loop = r => { const a = P(c.x, c.y, 0), d = P(0, 0, 0).sub(a), n = Math.atan2(d.y, d.x), pts = [];for (let i = 0; i <= 26; i++) { const q = n - Math.PI / 2 + i / 26 * Math.PI;pts.push([r * Math.cos(q), r * Math.sin(q)]); }for (let i = 0; i <= 26; i++) { const q = n + Math.PI / 2 + i / 26 * Math.PI;pts.push([a.x + r * Math.cos(q), a.y + r * Math.sin(q)]); }return pts; };
  k.add('rubber', plate(loop(64), [loop(59.6)], 12, {at: P(0, 0, SIDE + 302), u: X, v: Y, bevel: 0}));

  // Receiver, high and low pressure lines with their fittings.
  k.part('receiver');const r = V(352, 420, 424);k.add('alloy', turned(r, Y, [[0, 0], [0, 26], [6, 31], [164, 31], [170, 27], [178, 27], [178, 0]], 48), block(r.clone().add(P(0, 186, 0)), 52, 18, 34, 4)).add('steel', turned(r.clone().add(P(8, 194, 0)), Y, [[0, 0], [0, 11], [4, 11], [4, 9], [6, 9], [6, 0]], 28)).add('zinc', turned(r.clone().add(P(0, 90, 0)), Y, [[0, 31], [0, 33.5], [20, 33.5], [20, 31]], 44), plate([[-20, -50], [20, -50], [20, 50], [-20, 50]], [[0, 36, 4]], 3, {at: r.clone().add(P(-20, 100, -26)), u: X, v: Y}));
  k.part('acPipes');const pipe = (r, pts, finish = 'alloy') => k.add(finish, bent(pts, r, {seg: 14, n: pts.length * 11})), fit = (p, d, r) => k.add('alloy', turned(p, d, [[0, 0], [0, r + 5], [14, r + 5], [14, r + 2], [18, r + 1], [18, 0]], 6));
  pipe(5, [V(292, 352, 337), V(300, 352, 372), V(318, 380, 396), V(326, 560, 400), V(334, 606, 418)]);
  const liquid = [V(372, 606, 424), V(392, 640, 410), V(362, 676, 330), V(352, 680, 150), V(352, 680, -240), V(392, 676, -420), V(520, 694, -540), V(700, 716, -590), V(900, 716, -612), V(1150, 700, -612), V(1290, 690, -520), V(1360, 668, -330), V(1416, 660, -262)];
  pipe(4.5, liquid);fit(V(1398, 662, -276), P(.86, -.06, .5), 5);
  k.part('suctionHose');const suction = [V(620, 440, 292), V(616, 478, 290), V(560, 560, 270), V(480, 640, 240), V(400, 684, 190), V(376, 694, 60), V(376, 694, -240), V(416, 690, -400), V(540, 712, -512), V(700, 736, -562), V(900, 740, -590), V(1150, 720, -592), V(1270, 716, -490), V(1340, 700, -300), V(1416, 692, -232)];
  pipe(9, suction.slice(0, 2));pipe(12, suction.slice(1, 7), 'rubber');pipe(8.5, suction.slice(6));fit(suction[1], P(-.3, .9, 0), 11);fit(V(376, 694, -230), IN, 11);fit(V(1396, 694, -244), P(.86, -.06, .5), 9);
  k.part('dischargeHose');const press = [V(560, 440, 292), V(552, 476, 294), V(500, 560, 320), V(420, 610, 362), V(330, 604, 352), V(300, 590, 338)];pipe(7, press.slice(0, 2));pipe(10, press.slice(1, 5), 'rubber');pipe(7, press.slice(4));fit(press[1], P(-.3, .9, .1), 9);
  k.part('compressor');k.add('alloy', block(at(22, 78, 164), 30, 16, 26, 3), block(at(-28, 78, 164), 30, 16, 26, 3)).add('zinc', bolt(at(22, 86, 154), Y, 6), bolt(at(-28, 86, 154), Y, 6));
  k.part('acPipes');for (const [s, h, z] of [[352, 676, 40], [352, 676, -160], [700, 722, -578], [1000, 720, -606]]) k.add('black', block(V(s + (s < 400 ? 12 : 0), h + (s < 400 ? 10 : 6), z), s < 400 ? 52 : 22, 12, s < 400 ? 18 : 56, 4));

  // Behind the dashboard: heater in the middle, evaporator, blower towards the passenger.
  const hull = (s0, s1, h0, h1, z0, z1, r) => bar(V((s0 + s1) / 2, (h0 + h1) / 2, z0), V((s0 + s1) / 2, (h0 + h1) / 2, z1), s1 - s0, h1 - h0, r);
  const lattice = (s, h0, h1, z0, z1, nh, nz, out) => [...Array(nh)].map((_, i) => bar(V(s, h0 + (h1 - h0) * (i + .5) / nh, z0), V(s, h0 + (h1 - h0) * (i + .5) / nh, z1), out, 5, 1.5)).concat([...Array(nz)].map((_, i) => bar(V(s, h0, z0 + (z1 - z0) * (i + .5) / nz), V(s, h1, z0 + (z1 - z0) * (i + .5) / nz), out, 5, 1.5, Z)));
  const slope = f => (x, y, z) => Math.max(f(x, y, z), ((x - V(1690, 0, 0).x) + (y - V(0, 742, 0).y)) * .7071); // cut-back face with the vents
  k.part('heaterUnit');k.add('resin', cast(carve(4, fuse(6, slope(hull(1450, 1690, 505, 800, -104, 156, 18)), ...lattice(1690, 520, 690, -90, 142, 5, 7, 12), hull(1500, 1610, 796, 812, -70, 120, 6)), ...[[-88, -22], [-8, 60], [74, 140]].map(([a, b]) => { const n = P(.7071, .7071, 0), m = V(1650, 782, 0);return bar(m.clone().setZ(a), m.clone().setZ(b), 70, 62, 6, n); }), hull(1514, 1596, 790, 830, -56, 106, 8)), V(1440, 495, -114), V(1702, 818, 166), step));
  k.add('zinc', ...[-100, 152].flatMap(z => [560, 660, 760].map(h => block(V(1570, h, z), 16, 12, 6, 1.5))));
  k.add('black', block(V(1600, 640, 168), 80, 96, 26, 4), turned(V(1600, 650, 180), Z, [[0, 0], [0, 16], [6, 16], [6, 0]], 24)).add('zinc', beam(V(1560, 700, 162), V(1530, 750, 162), 14, 3, Z), beam(V(1600, 650, 186), V(1540, 720, 178), 9, 3, Z));
  k.add('alloy', bent([V(1452, 700, -40), V(1480, 700, -40)], 10), bent([V(1452, 652, 6), V(1480, 652, 6)], 10));
  k.part('evaporator');k.add('resin', cast(carve(4, fuse(6, hull(1440, 1650, 500, 760, -330, -112, 16), ...[540, 630, 715].map(h => hull(1434, 1656, h - 3, h + 3, -334, -110, 2)), hull(1440, 1650, 540, 720, -112, -100, 6), hull(1440, 1650, 540, 720, -342, -328, 6)), bar(V(1520, 755, -230), V(1570, 755, -230), 90, 20, 5)), V(1428, 490, -348), V(1662, 770, -96), step));
  k.add('rubber', bent([V(1560, 504, -220), V(1540, 470, -220), V(1470, 440, -224), V(1420, 420, -226)], 9)).add('zinc', ...[[1660, 590, -160], [1660, 590, -280], [1660, 680, -160], [1660, 680, -280]].map(([s, h, z]) => block(V(s, h, z), 5, 20, 12, 1)));
  k.part('blower');const f = V(1550, 0, 0).x, scroll = (x, y, z) => { const dx = x - f, dy = y - V(0, 610, 0).y, a = (Math.atan2(dy, dx) + TAU * 1.25) % TAU;const q = Math.hypot(dx, dy) - 88 - a * 6.5, s = Math.abs(z + 475) - 105, r = 12;return Math.hypot(Math.max(q + r, 0), Math.max(s + r, 0)) + Math.min(Math.max(q, s) + r, 0) - r; };
  k.add('resin', cast(carve(4, fuse(8, scroll, hull(1452, 1648, 700, 836, -584, -366, 14), hull(1470, 1630, 560, 700, -372, -328, 8), ...[-560, -520, -430, -390].map(z => bar(V(1450, 768, z), V(1650, 768, z), 6, 148, 2))), hull(1476, 1624, 815, 860, -570, -482, 8), hull(1476, 1624, 815, 860, -468, -380, 8), boss(V(1550, 610, -584), Z, 60, 40, 3)), V(1420, 484, -596), V(1690, 846, -320), step));
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU;k.add('black', new THREE.BoxGeometry(3, 11, 60).rotateZ(a - .5).translate(f + 54 * Math.cos(a + Math.PI / 2), V(0, 610, 0).y + 54 * Math.sin(a + Math.PI / 2), -556)); }
  k.add('steel', turned(V(1550, 610, -590), Z, [[0, 0], [0, 30], [60, 30], [60, 0]], 40)).add('black', block(V(1650, 640, -475), 22, 44, 62, 3));plug(k, [V(1660, 640, -475), V(1690, 620, -470), V(1700, 570, -450)]);
  k.into(root, O);return root;
}
