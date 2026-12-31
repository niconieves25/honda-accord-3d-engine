// Interior as solid parts, in car space: dashboard, console, seats, doors, linings.
//
// Sources. Parts, order and shape: the 1993 EX 5-speed parts catalogue (instrument panel and garnish,
// Denso gauges, console, front and rear seats, door and pillar linings, headliner, visors, floor) and
// the 1991 and 1992 workshop manuals (dashboard, console, gauge location index). Seen from the driver
// the tachometer is on the left, the speedometer in the middle, fuel and temperature on the right.
// Colours, gauge scales, switches and heater controls were checked by eye against photographs of a 1993 EX
// 5-speed sedan with the grey interior.
// APPROXIMATE, because no public drawing gives them: every size and position, and the padding of the seats.
import * as THREE from 'three';
import {CRANK_H, CRANK_S, skin} from './car-lines.js';
import {bar, bent, block, bolt, carve, cast, drum, fuse, Kit, limb, P, plate, rod, sheet, turned} from './solid.js';

const X = P(1, 0, 0), Y = P(0, 1, 0), Z = P(0, 0, 1), O = P(0, 0, 0), TAU = Math.PI * 2;
const V = (s, h, z) => P(s - CRANK_S, h - CRANK_H, z), mix = (a, b, t) => a + (b - a) * t;
/** gauges: where the printed face sits, and each needle's pivot [z, height, length] */
export const CLUSTER = {s: 1752, z: 372, h: 948, wide: 400, tall: 176};
export const NEEDLES = {rpm: [500, 942, 44], mph: [372, 950, 50], fuel: [296, 942, 34], temp: [204, 942, 34]};

/** outline of the opening in the hood, [across, up] from its sill */
export const throat = a => { const c = Math.cos(a), s = Math.sin(a), f = (Math.abs(c) ** 2.6 + Math.abs(s) ** 2.6) ** (-1 / 2.6);return [214 * c * f, 166 * s * f]; };

/** outline [s, h] carried along z, with rounded edges; `shift(z)` bows it in plan */
function prism(points, z0, z1, r, shift = () => 0) {
  const p = points.map(([s, h]) => [s - CRANK_S, h - CRANK_H]), n = p.length, c = (z0 + z1) / 2, half = (z1 - z0) / 2 - r;
  return (x, y, z) => {
    x -= shift(z);let d = Infinity, inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [ax, ay] = p[i], [bx, by] = p[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, t = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey))), qx = wx - ex * t, qy = wy - ey * t;
      d = Math.min(d, qx * qx + qy * qy);if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
    }
    const q = Math.sqrt(d) * (inside ? -1 : 1), e = Math.abs(z - c) - half;return Math.hypot(Math.max(q, 0), Math.max(e, 0)) + Math.min(Math.max(q, e), 0) - r;
  };
}
const above = h => (x, y) => h - CRANK_H - y, below = h => (x, y) => y - h + CRANK_H, soft = (a, b, r) => Math.hypot(Math.max(a + r, 0), Math.max(b + r, 0)) + Math.min(Math.max(a + r, b + r), 0) - r, clip = (f, g, r = 4) => (x, y, z) => soft(f(x, y, z), g(x, y, z), r);
const bow = z => -52 * (z / 700) ** 2;

// The centre stack leans back a little: its own axes are z, up along the face, and out of it.
const LEAN = .14, stack = (z, h, out = 0) => V(1808, 760, z).add(P(-Math.sin(LEAN) * h + Math.cos(LEAN) * out, Math.cos(LEAN) * h + Math.sin(LEAN) * out, 0));
const chip = (z, h, w, tall, out, deep, r = 2) => block(O, deep, tall, w, r).rotateZ(LEAN).applyMatrix4(new THREE.Matrix4().setPosition(stack(z, h, out)));
/** seven-segment figures on a display; `w` is the width of one figure */
const SEG = {0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg'};
function figures(text, w, place) {
  const out = [], t = w * .16, l = w * .66, at = {a: [0, 1, 1], g: [0, 0, 1], d: [0, -1, 1], f: [-1, .5, 0], b: [1, .5, 0], e: [-1, -.5, 0], c: [1, -.5, 0]};let u = -[...text].reduce((n, c) => n + (c === ':' || c === '.' ? .7 : 1.4), 0) * w / 2;
  for (const c of text) {
    if (c === ':' || c === '.') { for (const y of c === ':' ? [.4, -.4] : [-.9]) out.push(place(u + w * .2, y * l, t, t));u += w * .7;continue; }
    for (const q of SEG[c]) { const [x, y, flat] = at[q];out.push(place(u + w * .5 + x * w * .38, y * l, flat ? w * .62 : t, flat ? t : l * .86)); }u += w * 1.4;
  }
  return out;
}

export function buildDash(Q) {
  const root = new THREE.Group(), k = new Kit(), step = Math.max(Q * 1.1, 3.4);
  // One moulding: pad, driver's hood and centre stack, cut in two along the break line.
  const face = [[1398, 900], [1480, 928], [1620, 944], [1700, 940], [1752, 922], [1782, 888], [1790, 850], [1784, 812], [1766, 776], [1730, 640], [1690, 612], [1600, 612], [1560, 760], [1420, 800]];
  const arch = (a, b, h0, s0, s1) => (x, y, z) => { const t = Math.min(1, Math.max(0, (x + CRANK_S - 1500) / 300)), up = y + CRANK_H - h0, tall = b * (s1 > 1900 ? 1 : .34 + .66 * t * t * (3 - 2 * t)), q = (Math.hypot(Math.abs((z - CLUSTER.z) / a) ** 1.3, Math.abs(up / tall) ** 1.3)) ** (1 / 1.3) - 1;return soft(q * Math.min(a, tall), Math.max(s0 - CRANK_S - x, x + CRANK_S - s1, -up - 16), 7); };
  const vents = [[640, 862, 104], [-640, 868, 104]];
  // the windscreen comes down over the pad, so the pad falls away in front of it
  const under = (x, y, z) => { const s = x + CRANK_S, k = Math.min(1, Math.abs(z) / 712) ** 2.2, s0 = 1236 + 234 * k, h0 = 889 - 32 * k;return (y + CRANK_H - h0 - (s - s0) * (439 - 14 * k) / (770 - 160 * k) + 20) * .87; };
  const whole = carve(4, fuse(12, fuse(46, prism(face, -704, 704, 30, bow), arch(232, 176, 872, 1480, 1812)), bar(stack(0, -160, -74), stack(0, 156, -74), 258, 146, 22, X)),
    arch(204, 156, 868, CLUSTER.s + 2, 2000), ...vents.map(([z, h, w]) => bar(V(1790 + bow(z), h, z - w / 2), V(1790 + bow(z), h, z + w / 2), 84, 66, 13)),
    ...[56, -56].map(z => bar(stack(z - 50, 118, 0), stack(z + 50, 118, 0), 70, 52, 7)), bar(stack(-92, -118, 0), stack(92, -118, 0), 90, 44, 6));
  const body = clip(whole, under, 10);
  const lo = V(1330, 590, -716), hi = V(1836, 1062, 716), line = 803;
  k.part('dash');k.add('trim', cast(clip(body, above(line)), P(lo.x, line - CRANK_H - 8, lo.z), hi, step));
  k.add('panel', cast(clip(body, below(line - 2.5)), lo, P(hi.x, line - CRANK_H + 6, hi.z), step));
  // Vents: slats that aim down, a thumb wheel and an upright vane.
  k.part('vents');for (const [z, h, w] of vents) { const s = 1782 + bow(z);k.add('dark', block(V(s - 24, h, z), 4, 64, w - 4, 1));k.add('black', ...[-24, -14.5, -5, 4.5, 14, 23.5].map(y => block(O, 22, 2.6, w - 8, 1).rotateZ(.3).translate(s - CRANK_S - 4, h + y - CRANK_H, z)), ...[-30, -10, 10, 30].map(q => block(V(s - 17, h, z + q), 9, 60, 2, .6))).add('resin', block(V(s + 3, h - 1, z + 6), 10, 9, 12, 2)); }
  for (const z of [56, -56]) k.add('black', chip(z, 118, 98, 50, -30, 4, 1), ...[-17, -6, 5, 16].map(y => chip(z, 118 + y, 92, 2.8, -8, 20, 1)), ...[-30, -10, 10, 30].map(q => chip(z + q, 118, 2, 44, -20, 9, .6))).add('resin', chip(z, 118, 13, 9, 3, 9, 2));
  k.part('dash');k.add('black', chip(0, -118, 180, 40, -44, 4, 1));
  // Hazard, rear defogger and blank switches under the vents.
  k.part('switches');for (const [z, finish] of [[70, 'signal'], [0, 'black'], [-70, 'black']]) k.add('black', chip(z, 76, 62, 22, 1, 8, 2)).add('panel', chip(z, 76, 40, 14, 5, 5, 1.5)).add(finish === 'signal' ? 'signal' : 'glow', ...z < 0 ? [] : [chip(z, 76, 8, 6, 7.8, .8, .3)]).add('glow', chip(z - 24, 76, 3, 3, 6, 2, .8));
  // Heater: fan and temperature knobs on the driver's side, keys for the air on the other.
  k.part('heaterControls');k.add('black', chip(0, 26, 214, 64, 0, 8, 4));
  const dial = (z, a, r, out) => stack(z - Math.sin(a) * r, 26 + Math.cos(a) * r, out), OUT = P(Math.cos(LEAN), Math.sin(LEAN), 0);
  for (const [z, turn] of [[76, -.9], [24, -1.2]]) {
    k.add('panel', turned(stack(z, 26, 4), OUT, [[0, 0], [0, 20.5], [4, 20.5], [6, 18.5], [15, 17.5], [17, 15.5], [17, 0]], 40), bent([dial(z, turn, 16, 21), dial(z, turn + Math.PI, 16, 21)], 5, {seg: 10, n: 4})).add('glow', bent([dial(z, turn, 15, 26), dial(z, turn, 5, 26)], .9, {seg: 6, n: 2}));
    for (let i = 0; i < 11; i++) { const a = -2.1 + i * .42;k.add(z > 50 ? 'glow' : i < 5 ? 'blue' : 'signal', bent([dial(z, a, 22.4, 4.6), dial(z, a, 24.6, 4.6)], z > 50 ? .5 + i * .09 : 1.3, {seg: 6, n: 2})); }
  }
  for (let i = 0; i < 5; i++) k.add('panel', chip(-14 - i * 19.5, 38, 17.5, 28, 5, 6, 1.5)).add('glow', chip(-14 - i * 19.5, 49, 8, 1.6, 8.2, .8, .3), chip(-14 - i * 19.5, 35, 7, 1.4, 8.2, .8, .3), chip(-12 - i * 19.5, 39, 1.4, 7, 8.2, .8, .3));
  for (const [z, w] of [[-17, 23], [-43, 23], [-84, 32]]) k.add('panel', chip(z, 10, w, 15, 5, 6, 1.5)).add('glow', chip(z, 9, w * .45, 2, 8.2, .8, .3));
  // Cassette radio: slot, display, keys and two knobs.
  k.part('radio');k.add('black', chip(0, -48, 198, 62, 1, 10, 3)).add('leather', chip(8, -34, 112, 15, 6, 2, 1)).add('screen', ...figures('98.5', 9, (u, y, w, h) => chip(-62 - u, -35 + y, w, h, 7.2, .8, .2))).add('dark', chip(-62, -35, 50, 20, 6, 1.6, .8));
  for (let i = 0; i < 6; i++) k.add('resin', chip(56 - i * 19, -66, 16, 9, 7, 5, 1)).add('glow', chip(56 - i * 19, -66, 2, 4, 9.8, .8, .3));
  for (const z of [84, -84]) k.add('resin', turned(stack(z, -64, 4), P(Math.cos(LEAN), Math.sin(LEAN), 0), [[0, 0], [0, 9.5], [13, 8.5], [14, 0]], 28));
  // Clock on top of the pad.
  k.part('clock');k.add('trim', cast(carve(4, fuse(16, bar(V(1690, 956, -58), V(1690, 956, 58), 96, 46, 16)), bar(V(1748, 967, -45), V(1748, 967, 45), 36, 24, 4)), V(1630, 924, -74), V(1750, 990, 74), 2.6)).add('dark', block(V(1732, 967, 0), 3, 26, 92, 1)).add('screen', ...figures('10:08', 11, (u, y, w, h) => block(V(1734, 967 + y, -u), .9, h, w, .2)));
  // Glove box, knee panel, coin box: separate doors standing just proud of the moulding.
  const lid = (z, h, w, tall) => { const edge = (x, y, q) => soft(Math.abs(q - z) - w / 2, Math.abs(y + CRANK_H - h) - tall / 2, 12);k.add('panel', cast(clip((x, y, q) => Math.max(body(x, y, q) - 6, 1690 - CRANK_S - x), edge, 4), V(1684, h - tall / 2 - 8, z - w / 2 - 8), V(1792, h + tall / 2 + 8, z + w / 2 + 8), step * .8)); };
  const door = (z, h, w, tall, thick, finish) => k.add(finish, block(O, thick, tall, w, 5).rotateZ(-.2).translate(1766 - (806 - h) * .205 + bow(z) - CRANK_S, h - CRANK_H, z));
  k.part('gloveBox');lid(-398, 726, 452, 138);door(-398, 768, 96, 34, 17, 'trim');door(-398, 764, 74, 15, 22, 'black');k.part('kneePanel');lid(372, 700, 330, 104);lid(608, 716, 98, 60);door(608, 730, 40, 10, 18, 'trim');for (const s of [1, -1]) k.add('panel', sheet((u, v) => V(mix(1300, 1600, s > 0 ? u : 1 - u), mix(262, 870, v), s * (706 - 10 * Math.sin(v * 3))), 10, 10, 4));
  k.part('switches');for (const [z, w] of [[628, 30], [590, 30]]) k.add('black', block(V(1772 + bow(608), 806, z), 9, 18, w, 2)).add('glow', block(V(1777 + bow(608), 806, z), .8, 2, 8, .3));
  // Demister slots along the windscreen.
  k.part('vents');for (let i = -42; i <= 42; i++) if (Math.abs(i) > 1) k.add('black', block(V(1500 + bow(i * 14) * .4, 930, i * 14), 40, 4, 8, 1));
  // Gauge housing: dark throat, needles on hubs.
  k.part('gauges');k.add('dark', plate(Array.from({length: 33}, (_, i) => throat(i / 32 * Math.PI)), [], 4, {at: V(CLUSTER.s - 4, 868, CLUSTER.z), u: P(0, 0, -1), v: Y}));
  // Pedals beside the brake: clutch on the left, accelerator on the right, and the footrest.
  k.part('pedals');k.add('enamel', cast(limb([[V(1452, 830, 492), 9], [V(1450, 670, 488), 8], [V(1490, 540, 480), 8], [V(1530, 434, 476), 8]]), V(1430, 415, 458), V(1550, 846, 506), 3.4), bent([V(1440, 700, 262), V(1462, 560, 258), V(1500, 470, 252)], 5)).add('rubber', block(O, 11, 54, 72, 4).rotateZ(.5).translate(1540 - CRANK_S, 434 - CRANK_H, 476), block(O, 11, 150, 48, 4).rotateZ(.42).translate(1520 - CRANK_S, 420 - CRANK_H, 250), ...[-1, 0, 1].map(i => block(O, 14, 4, 60, 1).rotateZ(.5).translate(1540 - CRANK_S - i * 8, 434 - CRANK_H + i * 15, 476)), block(O, 12, 190, 70, 4).rotateZ(.55).translate(1500 - CRANK_S, 380 - CRANK_H, 606));

  // Console: front half round the gear lever, rear half with tray, parking brake and ashtray.
  k.part('console');k.add('panel', cast(carve(4, fuse(26, prism([[1690, 330], [1690, 640], [1790, 600], [1880, 462], [2110, 446], [2130, 330]], -104, 104, 9), prism([[2090, 330], [2090, 448], [2250, 462], [2560, 470], [2600, 440], [2600, 320]], -92, 92, 10)),
    bar(V(1885, 470, 0), V(2066, 470, 0), 116, 70, 12), bar(V(2140, 480, 46), V(2360, 480, 46), 44, 76, 8), bar(V(2150, 480, -34), V(2300, 480, -34), 74, 70, 10), bar(V(2380, 492, 0), V(2540, 492, 0), 130, 60, 10)), V(1680, 316, -112), V(2612, 652, 112), step));
  k.add('black', block(V(1975, 432, 0), 180, 4, 116, 1), block(V(2250, 440, 46), 216, 3, 44, 1));
  const boot = (u, v) => { const a = u * TAU, q = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), w = 1 / mix(q, 1, v), env = Math.sin(v * Math.PI), fold = 1 + env * (.10 * Math.sin(v * 11 + 1.9 * Math.sin(a * 2 + .7) + a) + .05 * Math.sin(v * 23 - 2.3 * Math.sin(a * 3)));return V(mix(1975, 1953, v) + mix(82, 11, v ** .72) * Math.cos(a) * w * fold, mix(442, 596, v), -mix(54, 11, v ** .72) * Math.sin(a) * w * fold); };
  k.part('gearBoot');k.add('leather', sheet(boot, 96, 44, 1.6)).add('chrome', turned(V(1953, 594, 0), P(-.1, 1, 0), [[0, 7], [0, 13], [7, 13], [7, 7]], 28));
  k.part('handbrake');k.add('black', cast(fuse(8, limb([[V(2392, 446, 46), 13], [V(2280, 486, 46), 13], [V(2200, 512, 46), 15], [V(2110, 536, 46), 16]]), drum(V(2150, 524, 46), V(2094, 541, 46), 17, 7)), V(2070, 424, 24), V(2410, 566, 68), 3)).add('chrome', turned(V(2094, 541, 46), P(-.95, .3, 0), [[0, 0], [0, 8], [12, 7], [13, 0]], 24));
  k.part('console');k.add('resin', block(V(2602, 400, 0), 14, 76, 130, 5)).add('black', block(V(2610, 424, 0), 5, 8, 56, 2));
  k.into(root, O);
  for (const [name, [z, h, long]] of Object.entries(NEEDLES)) {
    const g = new THREE.Group();g.name = name;g.position.copy(V(CLUSTER.s + 14, h, z));root.add(g);
    const w = long > 40 ? 2.1 : 1.5;k.part('gauges').add('needle', new THREE.CylinderGeometry(w * .35, w, long * 1.2, 8).translate(0, long * .4, 0)).add('black', turned(P(-7, 0, 0), X, [[0, 0], [0, long * .16], [10, long * .14], [11, 0]], 28));k.into(g, O);
  }
  return root;
}

export function buildSeats(Q) {
  const root = new THREE.Group(), k = new Kit(), step = Math.max(Q * 1.4, 4.6), R = -740;
  const pair = (finish, ...g) => k.add(finish, ...g.flatMap(q => [q, q.clone().translate(0, 0, R)]));
  const at = (s, h, z = 0) => V(s, h, 370 + z);
  // Cushion and back: a dark shell with side bolsters, and a lighter woven centre with stitched panels.
  const top = s => mix(518, 500, (s - 2105) / 485), hip = at(2612, 470), neck = at(2766, 1050), lean = neck.clone().sub(hip).normalize(), front = P(-lean.y, lean.x, 0);
  const back = (u, z = 0, out = 0) => hip.clone().lerp(neck, u).addScaledVector(front, out).add(P(0, 0, z));
  k.part('seatCushion');pair('fabric', cast(fuse(26, bar(at(2095, 448), at(2612, 432), 486, 122, 42), ...[1, -1].flatMap(s => [limb([[at(2130, 492, s * 200), 36], [at(2330, 502, s * 208), 42], [at(2560, 512, s * 210), 46]])])), at(2080, 360, -266), at(2640, 572, 266), step));
  k.part('seatBack');pair('fabric', cast(fuse(26, bar(back(-.02), back(1.02), 450, 112, 46, X), ...[1, -1].map(s => limb([[back(.1, s * 206, 46), 40], [back(.45, s * 212, 58), 46], [back(.82, s * 186, 38), 36]]))), at(2490, 410, -272), at(2850, 1096, 272), step));
  const groove = (a, b, r = 4.5) => rod(a, b, r);
  k.part('seatCushion');pair('weave', cast(carve(6, bar(at(2100, 452), at(2590, 437), 292, 128, 30), ...[2190, 2330, 2470].map(s => groove(at(s, top(s) + 1, -160), at(s, top(s) - 1, 160)))), at(2084, 430, -156), at(2606, 536, 156), step));
  k.part('seatBack');pair('weave', cast(carve(6, bar(back(.02), back(.97), 284, 126, 34, X), ...[.28, .5, .72].map(u => groove(back(u, -160, 63), back(u, 160, 63)))), at(2480, 440, -156), at(2820, 1060, 156), step));
  k.part('headrest');pair('fabric', cast(fuse(12, bar(at(2786, 1128), at(2806, 1244), 262, 96, 40, X)), at(2720, 1104, -140), at(2880, 1262, 140), step));
  for (const z of [-62, 62]) pair('chrome', bent([at(2768, 1040, z), at(2788, 1140, z)], 6));
  // Hard parts: back shell, side trims, recliner lever, rails, driver's armrest.
  k.part('seatBack');pair('panel', block(O, 10, 440, 360, 5).rotateZ(-Math.atan2(154, 580)).translate(...back(.5, 0, -60).toArray()));
  k.part('seatRails');for (const s of [1, -1]) pair('panel', cast(fuse(10, limb([[at(2120, 404, s * 250), 17], [at(2400, 402, s * 254), 24], [at(2600, 440, s * 254), 34], [at(2640, 520, s * 248), 20]])), at(2094, 366, s * 250 - 24), at(2684, 550, s * 250 + 24), step * .8));
  for (const s of [1, -1]) pair('enamel', block(at(2370, 300, s * 200), 560, 18, 34, 3), ...[2130, 2590].map(q => block(at(q, 280, s * 200), 40, 44, 26, 3))).add('zinc', bolt(V(2100, 312, 370 + s * 200), Y, 10), bolt(V(2100, 312, -370 + s * 200), Y, 10));
  pair('steel', bent([at(2110, 330, -120), at(2070, 336, -110), at(2070, 336, 110), at(2110, 330, 120)], 6));
  k.add('black', cast(limb([[V(2590, 470, 642), 11], [V(2520, 500, 646), 9], [V(2470, 506, 646), 8]]), V(2452, 452, 624), V(2610, 522, 662), 3));
  k.part('armrest');k.add('fabric', cast(fuse(16, bar(V(2350, 690, 108), V(2640, 672, 108), 66, 62, 26)), V(2336, 650, 66), V(2654, 730, 150), step)).add('black', turned(V(2630, 672, 140), Z, [[0, 0], [0, 26], [10, 26], [12, 0]], 32));
  // Rear bench with two shaped places, fold-down armrest, side bolsters.
  const low = V(3440, 470, 0), high = V(3568, 968, 0), dir = high.clone().sub(low).normalize(), fr = P(-dir.y, dir.x, 0), rb = (u, z, out = 0) => low.clone().lerp(high, u).addScaledVector(fr, out).add(P(0, 0, z));
  k.part('rearCushion');k.add('fabric', cast(fuse(24, bar(V(3010, 424, 0), V(3440, 406, 0), 1300, 130, 46), ...[1, -1].map(s => limb([[V(3050, 474, s * 600), 32], [V(3380, 478, s * 606), 40]])), limb([[V(3060, 470, 0), 34], [V(3380, 466, 0), 34]])), V(2996, 336, -668), V(3462, 540, 668), step * 1.15)).part('rearBack').add('fabric', cast(fuse(24, bar(rb(0, 0), rb(1, 0), 1250, 116, 46, X), ...[1, -1].map(s => limb([[rb(.08, s * 590, 44), 40], [rb(.6, s * 590, 46), 38], [rb(.92, s * 560, 26), 30]]))), V(3340, 420, -650), V(3660, 1016, 650), step * 1.15));
  for (const s of [1, -1]) {
    k.part('rearCushion');k.add('weave', cast(carve(6, bar(V(3012, 430, s * 300), V(3420, 412, s * 300), 420, 134, 30), ...[3130, 3270].map(q => groove(V(q, 494 - (q - 3012) * .044, s * 80), V(q, 494 - (q - 3012) * .044, s * 520)))), V(3000, 410, s * 300 - 216), V(3440, 510, s * 300 + 216), step));
    k.part('rearBack');k.add('weave', cast(carve(6, bar(rb(.05, s * 318), rb(.95, s * 318), 400, 128, 34, X), ...[.32, .52, .72].map(u => groove(rb(u, s * 318 - 220, 64), rb(u, s * 318 + 220, 64)))), V(3360, 440, s * 318 - 206), V(3640, 990, s * 318 + 206), step));
  }
  k.part('rearArmrest');k.add('fabric', cast(bar(rb(.12, 0, 34), rb(.8, 0, 34), 180, 76, 26, X), V(3370, 480, -96), V(3600, 930, 96), step));
  // Seat belts, buckles and parcel shelf with its two speakers.
  k.part('belts');const belt = (pts, wide) => { const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');return sheet((u, v) => c.getPoint(u).add(P((v - .5) * wide, 0, 0)), 24, 1, 1.6); };
  for (const s of [1, -1]) { k.add('leather', belt([V(2490, 1070, s * 672), V(2500, 700, s * 700), V(2510, 330, s * 704)], 47)).add('black', block(V(2490, 1082, s * 668), 56, 34, 22, 6), block(V(2510, 350, s * 700), 70, 120, 34, 8));k.add('black', block(V(2590, 470, s * 98), 40, 88, 22, 5)).add('signal', block(V(2590, 510, s * 98), 26, 12, 15, 2)).add('steel', block(V(2592, 380, s * 98), 26, 110, 5, 1)); }
  k.part('shelf');k.add('carpet', sheet((u, v) => V(mix(3560, 3800, u), mix(968, 980, u), mix(620, -620, v)), 6, 10, 10));
  k.part('speakers');for (const s of [1, -1]) k.add('black', turned(V(3690, 974, s * 400), Y, [[0, 0], [0, 88], [7, 86], [9, 76], [9, 0]], 48), ...[14, 28, 42, 56, 70].map(r => new THREE.TorusGeometry(r, 1.8, 6, 40).rotateX(Math.PI / 2).translate(3690 - CRANK_S, 984 - CRANK_H, s * 400)));
  // Carpet: toe board, footwells, tunnel, step up to the rear seat; mats on top.
  k.part('carpet');const floor = (s, z) => { const toe = Math.max(0, 1580 - s), heel = Math.min(1, Math.max(0, (s - 2930) / 90)), side = Math.max(0, Math.abs(z) - 640) / 60;return 250 + toe * 1.7 + 104 * Math.exp(-((z / 150) ** 4)) * (1 - toe / 400) + 90 * heel * heel * (3 - 2 * heel) + 60 * side * side; };
  k.add('carpet', sheet((u, v) => { const s = mix(1400, 3060, u), z = mix(700, -700, v);return V(s, floor(s, z), z); }, 60, 48, 8));
  k.add('carpet', sheet((u, v) => V(1404, mix(520, 846, v), mix(690, -690, u)), 4, 2, 6)); // bulkhead
  for (const s of [1, -1]) k.add('panel', sheet((u, v) => V(mix(1400, 3060, s > 0 ? v : 1 - v), 300 + 24 * Math.sin(u * 2.4), s * mix(684, 768, u)), 6, 24, 4)); // sill covers
  k.part('mats');for (const s of [1, -1]) for (const [a, b] of [[1610, 2080], [2660, 2930]]) k.add('mat', sheet((u, v) => { const q = mix(a, b, u), z = s > 0 ? mix(590, 180, v) : mix(-180, -590, v);return V(q, floor(q, z) + 8, z); }, 8, 8, 6));
  k.into(root, O);return root;
}

export function buildLining(Q) {
  const root = new THREE.Group(), k = new Kit(), step = Math.max(Q * 1.4, 4.6);
  for (const s of [1, -1]) {
    const W = (q, h, z) => V(q, h, s * z), box = (a, b) => [P(a.x, a.y, Math.min(a.z, b.z)), P(b.x, b.y, Math.max(a.z, b.z))];
    // Door linings: moulded panel, sunken insert, armrest with pull and switches, map pocket.
    for (const [edge, arm, inset, pocket, grille] of [
      [[[1500, 610], [1530, 886], [2440, 906], [2440, 300], [1580, 300]], [1800, 2300], [[1700, 660], [1760, 812], [2380, 830], [2380, 660]], [1840, 2400], 1706],
      [[[2490, 906], [3290, 932], [3230, 760], [3060, 560], [2990, 300], [2490, 300]], [2570, 2960], [[2540, 660], [2560, 836], [3150, 846], [3080, 680]], null, null]]) {
      k.part('doorTrim' + (s > 0 ? 'L' : 'R'));const z0 = s > 0 ? 726 : -754, body = prism(edge, z0, z0 + 28, 8), hole = prism(inset, s > 0 ? 700 : -742, s > 0 ? 742 : -700, 8), y = 640, mid = (arm[0] + arm[1]) / 2;
      const pull = arm[0] + (grille ? -20 : 10), shape = carve(5, fuse(16, body, limb([[W(arm[0] - 40, y + 56, 728), 20], [W(arm[0] + 30, y - 4, 704), 24], [W(mid, y, 700), 28], [W(arm[1], y + 8, 704), 26]]), ...pocket ? [bar(W(pocket[0], 390, 716), W(pocket[1], 390, 716), 34, 116, 12)] : []), hole, bar(W(pull - 60, 776, 724), W(pull + 60, 776, 724), 44, 48, 6), bar(W(arm[0] + 70, y + 26, 690), W(arm[0] + 160, y + 26, 690), 30, 40, 6), ...pocket ? [bar(W(pocket[0] + 20, 440, 712), W(pocket[1] - 20, 440, 712), 14, 90, 5)] : []);
      k.add('panel', cast(shape, ...box(W(edge[0][0] - 20, 288, 762), W(edge[2][0] > 3000 ? 3306 : 2456, 944, 664)), step));
      k.add('weave', plate(inset.map(([q, h]) => [q - CRANK_S, h - CRANK_H]), [], 6, {at: P(0, 0, s * 743)}));
      // The handle: a soft-edged surround with two wells, the lock slider in one and the bright lever in the other.
      k.add('black', cast(carve(3, bar(W(pull - 66, 776, 731), W(pull + 66, 776, 731), 24, 58, 9), bar(W(pull - 22, 776, 714), W(pull + 54, 776, 714), 44, 40, 9), bar(W(pull - 55, 776, 714), W(pull - 34, 776, 714), 44, 40, 5)), ...box(W(pull - 74, 742, 750), W(pull + 74, 810, 712)), 1.6));
      k.add('chrome', plate([[-20, -17], [42, -19], [48, -14], [49, 12], [45, 18], [33, 13], [18, 0], [2, -5], [-18, -5], [-22, -10]], [], 7, {at: W(pull, 776, 721), u: X, v: Y, bevel: 2.6, smooth: true}), block(W(pull - 44, 779, 726), 15, 8, 12, 2.5)).add('resin', block(W(pull - 44, 762, 731), 15, 5, 6, 1));
      k.add('black', block(W(arm[0] + 210, y + 27, 702), grille && s > 0 ? 130 : 48, 8, 38, 3), ...(grille && s > 0 ? [-42, -14, 14, 42] : [0]).map(q => block(W(arm[0] + 210 + q, y + 33, 702), 18, 9, 26, 2))).add('resin', turned(W(edge[2][0] - 70, edge[2][1] - 12, 738), Y, [[0, 0], [0, 7], [26, 6], [28, 0]], 20));
      if (grille) k.add('black', turned(W(grille, 420, 730), P(0, 0, -s), [[0, 0], [0, 84], [10, 80], [12, 72], [12, 0]], 48), ...[12, 24, 36, 48, 60, 70].map(r => new THREE.TorusGeometry(r, 2, 6, 40).translate(grille - CRANK_S, 420 - CRANK_H, s * 718)));
    }
    // Pillar covers follow the inside of the body.
    k.part('pillars');const inner = (q, n, d) => { const [z, h] = skin(q, n), [z1, h1] = skin(q, Math.min(.99, n + .01)), l = Math.hypot(z1 - z, h1 - h) || 1;return V(q, h - Math.abs(z1 - z) / l * d, s * (z - Math.abs(h1 - h) / l * d)); };
    const cover = (f, nu = 24, nv = 6) => sheet(s > 0 ? f : (u, v) => f(u, 1 - v), nu, nv, 5), glass = q => q < 1560 ? .62 : mix(.6, .455, Math.min(1, (q - 1560) / 515));
    k.add('lining2', cover((u, v) => { const q = mix(1500, 3060, u);return inner(q, mix(.395, glass(q) + .004, v), mix(4, 14, v) + 16 * Math.sin(v * Math.PI) ** .6); }, 150, 18), cover((u, v) => inner(mix(2404, 2500, u) + 14 * v, mix(.455, .65, v), 34 + 14 * Math.sin(u * Math.PI)), 8, 12), cover((u, v) => { const q = mix(3040, 3700, u), g = q < 3390 ? mix(.455, .56, (q - 3040) / 350) : Math.min(.655, mix(.56, .655, (q - 3390) / 90));return inner(q, mix(.428, g, v), 34 + 8 * Math.sin(v * Math.PI)); }, 24, 8));
    k.add('panel', block(V(2452, 580, s * 742), 92, 620, 22, 8));
    // Sun visors, grab handles.
    k.part('visors');k.add('ceiling', cast(bar(V(2108, 1304, s * 205), V(2108, 1282, s * 505), 158, 16, 7, P(-.12, 1, 0)), V(2016, 1258, Math.min(s * 195, s * 515)), V(2200, 1326, Math.max(s * 195, s * 515)), 3.4)).add('chrome', bent([V(2040, 1296, s * 196), V(2040, 1274, s * 518), V(2030, 1278, s * 536)], 4));
    k.part('handles');for (const q of s > 0 ? [2860] : [2200, 2860]) { const a = inner(q - 85, .452, 40), b = inner(q + 85, .452, 40), m = P(0, -34, -s * 20);k.add('ceiling', bent([a, a.clone().add(P(14, 0, 0)).add(m), b.clone().add(P(-14, 0, 0)).add(m), b], 9, {tension: .2})); }
  }
  // Headliner with the sunroof shade in its frame, map light and mirror.
  k.part('headliner');const roof = (q, z, d) => { let a = 0, b = .45;for (let i = 0; i < 16; i++) { const m = (a + b) / 2;if (skin(q, m)[0] < Math.abs(z)) a = m;else b = m; }return V(q, skin(q, a)[1] - d, z); };
  k.add('ceiling', sheet((u, v) => { const q = mix(1996, 3480, u);const e = Math.abs(v * 2 - 1);return roof(q, mix(-1, 1, v) * (skin(q, .43)[0] - 8), 6 + 34 * Math.min(1, (1 - e) * 9, u * 14, (1 - u) * 14) ** .5); }, 60, 48, 8));
  k.add('ceiling', sheet((u, v) => roof(mix(2150, 2500, u), mix(-380, 380, v), 50), 10, 14, 5)).add('black', bent([[2140, -390], [2510, -390], [2510, 390], [2140, 390]].map(([q, z]) => roof(q, z, 50)), 6, {closed: true, tension: .08, n: 120, seg: 8}));
  k.part('mapLight');k.add('ceiling', block(roof(2050, 0, 50), 104, 20, 150, 9)).add('milk', block(roof(2056, 0, 60), 50, 5, 104, 2)).add('black', block(roof(2012, 0, 60), 12, 6, 40, 2));
  k.part('mirrorIn');k.add('black', cast(fuse(8, bar(V(2018, 1226, -112), V(1942, 1226, 112), 34, 66, 14, P(.08, .997, .024)), limb([[V(1966, 1234, 0), 11], [V(1954, 1262, 0), 9], [V(1996, 1304, 0), 16]])), V(1914, 1186, -128), V(2050, 1326, 128), 2.4)).add('mirror', plate([[-106, -24], [106, -24], [112, -14], [112, 14], [106, 24], [-106, 24], [-112, 14], [-112, -14]], [], 2, {at: V(1997.6, 1226, 6), u: P(.326, 0, -.945), v: P(.08, .997, .024)}));
  k.into(root, O);return root;
}
