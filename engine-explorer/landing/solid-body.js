// The bodywork as separate panels, in car space, each in its own named group so the car can come apart.
//
// Sources. Outline: body-shape.js, read off Honda's dimensioned four-view drawing of the 1993 4-door.
// Which panels there are, where they meet, and the trim on them: the 1993 EX parts catalogue (hood, front
// fenders, doors, rear panel, trunk lid, roof with sunroof, bumpers, front grille, windshield, mouldings,
// door mirrors, side protectors, emblems).
// APPROXIMATE, because no drawing gives them: how full each panel is between the drawn lines, the width of
// the gaps, the paint colour, the lettering, and the depth of recesses.
// Front, lamps, mouldings, badges and aerial were checked by eye against photographs of 1993 EX sedans.
import * as THREE from 'three';
import {CRANK_H, CRANK_S} from './car-lines.js';
import {along, ARCH, AXLE_H, bonnetFront, bonnetRear, crease, curve, edgeH, edgeZ, flank, FRONT_AXLE, glassTop, HOUSE, lampTop, lid, rail, REAR_AXLE, roof, screen, wrap} from './body-shape.js';
import {bar, bent, block, bolt, carve, cast, fuse, Kit, limb, P, rod, trace, turned} from './solid.js';

const V = (s, h, z) => P(s - CRANK_S, h - CRANK_H, z), O = P(0, 0, 0), UP = P(0, 1, 0);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, step01 = x => { const t = clamp(x);return t * t * (3 - 2 * t); };

// ---- outlines on a panel: negative inside, in mm
const max = Math.max, min = Math.min;
const box = (x, y, x0, x1, y0, y1, r = 0) => { const a = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + r, b = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r;return Math.hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - r; };
const outline = pts => (x, y) => {
  let d = Infinity, inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1));d = min(d, Math.hypot(wx - ex * t, wy - ey * t));if (ay > y !== by > y && x < ex * (y - ay) / ey + ax) inside = !inside; }
  return inside ? -d : d;
};
const round = (pts, n = 12) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => P(x, y, 0)), true, 'catmullrom', .3).getPoints(pts.length * n).slice(0, -1).map(p => [p.x, p.y]);

/** A panel cut from a surface. f(x, y) gives a point, d(x, y, point) is negative where there is metal,
 *  `out` is roughly the outward direction. The rim is folded back by `thick`, as a pressed panel is. */
export function panel(f, d, [x0, x1, nx], [y0, y1, ny], out, thick = 7) {
  const pos = [], nor = [], idx = [], X = i => x0 + (x1 - x0) * i / nx, Y = j => y0 + (y1 - y0) * j / ny, ex = (x1 - x0) / nx * .1, ey = (y1 - y0) / ny * .1, W = nx + 1;
  const a = P(), D = new Float32Array(W * (ny + 1)), id = new Map(), rims = new Map();
  const sample = (x, y) => { const p = f(x, y), u = f(x + ex, y).sub(f(x - ex, y)), v = f(x, y + ey).sub(f(x, y - ey));return {p, u, v, n: u.clone().cross(v).normalize()}; };
  const mid = sample((x0 + x1) / 2, (y0 + y1) / 2), flip = mid.n.dot(out) < 0 ? -1 : 1;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = X(i), y = Y(j), edge = min(i, nx - i, j, ny - j) === 0;let q = d(x, y, f(x, y));if (edge) q = max(q, .01);D[j * W + i] = Math.abs(q) < .01 ? .01 : q; }
  const push = (p, n) => { pos.push(p.x, p.y, p.z);nor.push(n.x, n.y, n.z);return pos.length / 3 - 1; };
  const inner = (i, j) => { const k = j * W + i;if (!id.has(k)) { const s = sample(X(i), Y(j));id.set(k, push(s.p, s.n.multiplyScalar(flip))); } return id.get(k); };
  const rim = (i, j, i2, j2) => { // where the outline crosses a grid line
    const p = j * W + i, q = j2 * W + i2, k = p < q ? `${p},${q}` : `${q},${p}`;if (rims.has(k)) return rims.get(k);
    let lo = D[p] < 0 ? [X(i), Y(j)] : [X(i2), Y(j2)], hi = D[p] < 0 ? [X(i2), Y(j2)] : [X(i), Y(j)];
    for (let n = 0; n < 12; n++) { const m = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];if (d(m[0], m[1], f(m[0], m[1])) < 0) lo = m;else hi = m; }
    const [x, y] = lo, s = sample(x, y), n = s.n.multiplyScalar(flip), g = (dx, dy) => d(x + dx, y + dy, f(x + dx, y + dy)), gx = (g(ex, 0) - g(-ex, 0)) / (s.u.lengthSq() || 1), gy = (g(0, ey) - g(0, -ey)) / (s.v.lengthSq() || 1);
    const o = a.copy(s.u).multiplyScalar(gx).addScaledVector(s.v, gy).normalize().clone();o.addScaledVector(n, -o.dot(n)).normalize();
    const h = thick >= 7 ? 2.6 : min(1.3, thick * .3), bend = a => push(s.p.clone().addScaledVector(o, h * Math.sin(a)).addScaledVector(n, -h * (1 - Math.cos(a))), n.clone().multiplyScalar(Math.cos(a)).addScaledVector(o, Math.sin(a))), r = {top: push(s.p, n), a: bend(.55), b: bend(1.05), wall: bend(Math.PI / 2), foot: push(s.p.clone().addScaledVector(o, h).addScaledVector(n, -thick), o)};rims.set(k, r);return r; // the metal is folded round a small radius
  };
  const line = []; // the outline as it lies on the surface, for the drawing
  const tri = (p, q, r) => flip > 0 ? idx.push(p, q, r) : idx.push(p, r, q);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = c.map(([q, r]) => D[r * W + q]);if (v.every(q => q > 0)) continue;
    const poly = [], cross = [];
    for (let n = 0; n < 4; n++) { const m = (n + 1) % 4;if (v[n] < 0) poly.push(inner(...c[n]));if (v[n] < 0 !== v[m] < 0) { const r = rim(...c[n], ...c[m]);poly.push(r.top);cross.push([r, v[n] < 0]); } }
    for (let n = 1; n < poly.length - 1; n++) tri(poly[0], poly[n], poly[n + 1]);
    for (let n = 0; n < cross.length; n++) { const [p, leaving] = cross[n];if (!leaving) continue;const q = cross[(n + 1) % cross.length][0];if (trace.seen) line.push(p.top, q.top);for (const [m, w] of [['top', 'a'], ['a', 'b'], ['b', 'wall'], ['wall', 'foot']]) { tri(p[m], p[w], q[w]);tri(p[m], q[w], q[m]); } }
  }
  const g = new THREE.BufferGeometry();g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));g.setIndex(idx);if (trace.seen) g.userData.rim = line.map(i => P().fromArray(pos, i * 3));return g;
}

// ---- where panels meet, seen from the side: s for a given height
const doorF = curve([[277, 1458], [590, 1432], [757, 1440], [856, 1470]]), doorB = curve([[277, 2530], [600, 2534], [820, 2556], [882, 2568]]);
const doorR = curve([[277, 3246], [350, 3249], [508, 3300], [620, 3400], [690, 3480], [730, 3497], [910, 3497]]);
const WINDOW = outline(round([[1556, 878], [1640, 938], [1800, 1046], [2000, 1178], [2150, 1268], [2210, 1296], [2330, 1316], [2671, 1328], [3000, 1328], [3236, 1322], [3300, 1296], [3420, 1176], [3530, 1066], [3552, 1010], [3548, 950], [3510, 922], [3200, 911], [2550, 893], [2000, 879]], 5));
const strip = (x0, x1) => (s, h) => { const k = (h - 890) / 436, a = mix(x0[0], x0[1], k), b = mix(x1[0], x1[1], k);return max(a - s, s - b); };
const PILLAR = strip([2502, 2606], [2631, 2696]), BAR = strip([3186, 3186], [3204, 3204]);
const wheelGap = (axle, r) => (s, h) => r - Math.hypot(s - axle, h - AXLE_H);

const GAP = 4.7;
/** the flank with its pressed line; rows of the grid follow that line so it stays crisp */
const flankAt = (side, lift = 0) => (s, y) => {
  const tent = clamp(y > 800 ? (1000 - y) / 200 : (y - 500) / 300), h = y + (crease(s) - 800) * tent, c = crease(s), press = h < c ? 5 * Math.exp((h - c) / 34) * step01((c - h) / 9) : 0;
  return V(s, h, side * (flank(s, h) - press + lift));
};
const onFlank = (side, d, [s0, s1], [h0, h1], {lift = 0, thick = 7, ds = 14, dh = 10} = {}) => panel(flankAt(side, lift), (s, y, p) => d(p.x + CRANK_S, p.y + CRANK_H), [s0, s1, Math.ceil((s1 - s0) / ds)], [h0, h0 + Math.ceil((h1 - h0) / dh) * dh, Math.ceil((h1 - h0) / dh)], P(0, 0, side), thick);
/** panels on the nose and the tail: `i` runs along the outline from the middle, d gets z as drawn from above */
const onEnd = (name, d, [i0, i1], [h0, h1], {lift = 0, thick = 7, n = 120, dh = 8} = {}) => {
  const f = (i, h) => { const p = V(...wrap(name, i, h));if (lift) { const e = .004, u = V(...wrap(name, i + e, h)).sub(V(...wrap(name, i - e, h))).normalize();p.addScaledVector(P(u.z, 0, -u.x), name === 'tail' || name === 'bumperR' ? lift : -lift); } return p; }, ahead = name === 'lamps' || name === 'bumperF';
  return panel(f, (i, h, p) => d(p.z, h, p.x + CRANK_S, i), [i0, i1, n], [h0, h1, Math.ceil((h1 - h0) / dh)], P(ahead ? -1 : 1, 0, 0), thick);
};

/** narrow piece bridging two edges: a(x) and b(x) are points, x from x0 to x1 */
const bridge = (a, b, [x0, x1, n], out = UP, thick = 3) => panel((x, v) => a(x).lerp(b(x), v), () => -1, [x0, x1, n], [0, 1, 4], out, thick);

// ---- raised lettering, drawn as strokes in a 1 x 1 box
const LETTERS = {A: [[[0, 0], [.5, 1], [1, 0]], [[.2, .36], [.8, .36]]], C: [[[1, .82], [.78, 1], [.22, 1], [0, .78], [0, .22], [.22, 0], [.78, 0], [1, .18]]], O: [[[.22, 0], [0, .22], [0, .78], [.22, 1], [.78, 1], [1, .78], [1, .22], [.78, 0], [.22, 0]]], R: [[[0, 0], [0, 1], [.75, 1], [1, .84], [1, .62], [.75, .48], [0, .48]], [[.55, .48], [1, 0]]], D: [[[0, 0], [0, 1], [.65, 1], [1, .7], [1, .3], [.65, 0], [0, 0]]], E: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, .52], [.8, .52]]], X: [[[0, 0], [1, 1]], [[0, 1], [1, 0]]], H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, .5], [1, .5]]], N: [[[0, 0], [0, 1], [1, 0], [1, 1]]]};
const word = (text, at, size, thick) => { const out = [];[...text].forEach((c, n) => { for (const line of LETTERS[c]) for (let i = 0; i < line.length - 1; i++) { const p = line[i], q = line[i + 1];out.push(bent([at((n * 1.35 + p[0] * .95) * size, p[1] * size), at((n * 1.35 + q[0] * .95) * size, q[1] * size)], thick, {seg: 6, n: 1})); } });return out; };
/** the H badge: chrome surround and tapered H, `at(x, y)` is a point on the panel, w its width */
const badge = (at, w, r) => [bent(Array.from({length: 24}, (_, i) => { const a = i / 24 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** -.2;return at(c * q * w * (.5 + .05 * s), s * q * w * .42); }), r, {seg: 8, n: 72, closed: true}), ...[-1, 1].map(s => bent([at(s * w * .32, w * .3), at(s * w * .2, 0), at(s * w * .24, -w * .3)], r * 1.5, {seg: 8, n: 8})), bent([at(-w * .2, 0), at(w * .2, 0)], r * 1.5, {seg: 8, n: 2})];

export function buildBody(Q) {
  const root = new THREE.Group(), rough = Q > 4 ? 1.5 : 1, group = (name, fill) => { const g = new THREE.Group(), k = new Kit();g.name = name;trace.group = name;fill(k);k.into(g, O);root.add(g); };
  const fine = {ds: 14 * rough, dh: rough > 1 ? 20 : 10};

  // ---- hood: two folds that close in towards the nose
  const hood = (x, s) => { const e = edgeZ(s), fold = mix(390, 596, (s - 178) / 1062), a = Math.abs(x), z = a < 500 ? fold * a / 500 : fold + (e - fold) * (a - 500) / 200;return V(s, lid(s, z), Math.sign(x) * z); };
  group('bonnet', k => {
    k.add('paint', panel(hood, (x, s, p) => max(bonnetFront(p.z) + 1 - s, s - bonnetRear(p.z) + GAP, Math.abs(p.z) - edgeZ(s) + 3), [-706, 706, rough > 1 ? 70 : 140], [110, 1356, Math.round(80 / rough)], UP, 12));
    // washer jets
    for (const z of [330, -330]) k.add('black', block(V(1096, lid(1096, z) + 4, z), 22, 9, 16, 3));
  });
  // ---- cowl: the black grille between hood and glass
  group('cowl', k => {
    const base = z => { const u = min(1, Math.abs(z) / 744);return 1236 + 234 * u ** 2.2; };
    k.add('black', panel((z, s) => { const a = bonnetRear(z), foot = screen('front', z / 744, .01), q = clamp((s - a) / (foot[0] - a));return V(s, mix(lid(min(a, 1250), z) - 10, foot[1] - 7, q) - 5 * Math.abs(Math.sin(s * .16)) * clamp((690 - Math.abs(z)) / 60), z); }, (z, s) => max(bonnetRear(z) - 10 - s, s - base(z) - 14, Math.abs(z) - 704), [-716, 716, 90], [1150, 1480, 66], UP, 10), bridge(z => V(base(z) - 6, screen('front', z / 744, .01)[1] - 14, z), z => V(...screen('front', z / 744, .01)).add(P(4, -6, 0)), [-700, 700, 60]));
  });
  // ---- windscreen and rear window: glass, black border, bright moulding
  for (const which of ['front', 'rear']) group('glass' + which, k => {
    const L = which === 'front' ? 880 : 710, f = (x, y) => V(...screen(which, x / 640, y / L)), rect = (x, y) => box(x, y, -632, 632, 8, L - 6, 14), out = P(which === 'front' ? -.5 : .5, .8, 0), nx = 64 / rough, ny = 28;
    k.add('glass', panel(f, rect, [-642, 642, nx | 0], [-2, L + 2, ny], out, 4));
    const ring = (x, y) => max(rect(x, y) + 1, -(rect(x, y) + (which === 'front' ? 26 + 40 * Math.min(1, Math.max(0, (y - L + 110) / 60)) : 30)));k.add('dark', panel((x, y) => f(x, y).add(P(out.x * 1.2, 1, 0)), ring, [-642, 642, 128], [-2, L + 2, 80], out, 2));
    const edge = Array.from({length: 96}, (_, i) => { const a = i / 96 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = (Math.abs(c) ** 14 + Math.abs(s) ** 14) ** (-1 / 14);return f(c * q * 636, L / 2 + s * q * (L / 2 - 4)); });k.add('steel', bent(edge, 3.2, {seg: 8, n: 220, closed: true}));
    if (which === 'rear') for (let i = 0; i < 11; i++) k.add('zinc', bent(Array.from({length: 13}, (_, j) => f(-590 + j * 98.3, 90 + i * 50).add(P(0, .8, 0))), .9, {seg: 4, n: 24}));
    else k.add('dark', panel((x, y) => f(x, y).add(P(-1, 1.6, 0)), (x, y) => box(x, y, -90, 90, L - 90, L - 20, 14), [-100, 100, 20], [L - 100, L, 10], out, 2));
  });
  // ---- roof with its sliding glass panel
  group('roof', k => {
    const f = (x, y) => V(...roof(x / 640, y / 1000)), hole = (z, s) => box(z, s, -392, 392, 2170, 2600, 46), n = 80 / rough | 0, out = UP;
    k.add('paint', panel(f, (x, y, p) => max(Math.abs(x) - 634, 6 - y, y - 994, -hole(p.z, p.x + CRANK_S)), [-642, 642, rough > 1 ? 64 : 100], [-2, 1002, rough > 1 ? 64 : 96], out, 9));
    k.add('sunroof', panel((x, y) => f(x, y).add(P(0, -1.5, 0)), (x, y, p) => hole(p.z, p.x + CRANK_S) + 9, [-500, 500, 50], [80, 480, 28], out, 6));
    k.add('black', panel((x, y) => f(x, y).add(P(0, -1, 0)), (x, y, p) => { const q = hole(p.z, p.x + CRANK_S);return max(q + 1, -(q + 9)); }, [-500, 500, 140], [80, 480, 80], out, 14));
    for (const s of [1, -1]) k.add('black', bent(Array.from({length: 16}, (_, i) => f(s * 638, 4 + i * 66).add(P(0, 1, 0))), 5, {seg: 8, n: 60}));
  });
  // ---- trunk lid: top, upright rear face with the plate recess, lettering
  const rearFace = (z, h) => V(...wrap('tail', along('tail', z), h));
  group('boot', k => {
    const base = z => { const u = min(1, Math.abs(z) / 706);return 4132 - 329 * u ** 2.3; }, i0 = along('tail', 740);
    k.add('paint', panel((q, s) => { const z = q * edgeZ(s);return V(s, lid(s, z), z); }, (q, s, p) => max(base(p.z) + 14 - s, s - rearFace(p.z / .86, 940).x - CRANK_S, (Math.abs(q) - 1) * edgeZ(s) + GAP + 1), [-1, 1, 90 / rough | 0], [3800, 4596, 64 / rough | 0], UP, 10));
    k.add('paint', bridge(z => V(base(z) + 12, lid(base(z) + 12, z) - 3, z), z => V(...screen('rear', z / 706, .012)).add(P(-2, -5, 0)), [-704, 704, 60]));
    const lip = z => lid(4576, z) - 3;
    const plateHole = (z, h) => box(z, h, -186, 186, 700, 838, 16);
    k.add('paint', onEnd('tail', (z, h) => max(min(max(850 - h, h - lip(z), Math.abs(z) - 640), box(z, h, -300, 300, 688, 900, 14)), -plateHole(z, h)), [-i0, i0], [684, 972], {n: 140, dh: 6}));
    const well = V(4578, 769, 0);k.add('paint', cast(carve(3, bar(well.clone().add(P(0, 0, -192)), well.clone().add(P(0, 0, 192)), 44, 152, 6), bar(well.clone().add(P(12, 0, -183)), well.clone().add(P(12, 0, 183)), 60, 134, 10)), well.clone().add(P(-26, -80, -196)), well.clone().add(P(26, 80, 196)), 4));
    k.add('milk', block(V(4590, 766, 0), 3, 150, 304, 4)).add('blue', ...word('ACCORD', (x, y) => V(4592.5, 736 + y, 112 - x), 29, 3)).add('chrome', ...[-105, 105].flatMap(z => [bolt(V(4592, 806, z), P(1, 0, 0), 6)]));
    for (const z of [-60, 60]) k.add('bulb', block(V(4588, 832, z), 14, 7, 34, 2));
    const on = (z0, h0) => (x, y) => rearFace(z0 - x, h0 + y).add(P(3, 0, 0));k.add('chrome', ...badge(on(0, 892), 62, 2.2));
    // the lock sits in the corner of the right-hand lamp
    k.add('black', turned(rearFace(-334, 820).add(P(-2, 0, 0)), P(1, 0, 0), [[0, 14], [9, 14], [10, 12], [10, 0]], 32)).add('chrome', turned(rearFace(-334, 820).add(P(3, 0, 0)), P(1, 0, 0), [[0, 9], [6, 9], [6, 2], [4, 0]], 28));
  });
  const plinth = (z0, h0) => (x, y) => rearFace(z0 - x, h0 + y).add(P(3, 0, 0));
  group('tailpanel', k => k.add('chrome', ...word('ACCORD', plinth(-366, 640), 22, 2.7), ...word('EX', plinth(-580, 640), 22, 2.7)).add('paint', onEnd('tail', (z, h) => max(617 - h, h - 682), [-1, 1], [610, 690], {n: 130, dh: 6}),
    ...[1, -1].map(q => onEnd('tail', (z, h, s, i) => max(850 - h, h - 942, 4445 - s, 646 - q * z / .86 * 1), q > 0 ? [.55, 1.002] : [-1.002, -.55], [846, 944], {n: 70, dh: 6}))));

  // ---- bumpers: skin, rubbing strip, openings
  group('bumperF', k => {
    const upper = (z, h) => box(z, h, -440, 440, 390, 440, 7), lower = (z, h) => box(z, h, -506 + (378 - h) * .5, 506 - (378 - h) * .5, 300, 378, 12), mouth = (z, h) => min(upper(z, h), lower(z, h)), lamp = (z, h) => box(Math.abs(z), h, 444, 686, 391, 443, 8), arch = wheelGap(FRONT_AXLE, ARCH + 5), n = rough > 1 ? 150 : 240;
    k.add('paint', onEnd('bumperF', (z, h, s) => max(284 - h, h - 571, -mouth(z, h), -lamp(z, h), arch(s, h)), [-1, 1], [276, 576], {n, dh: rough > 1 ? 10 : 6, thick: 14}));
    k.add('black', onEnd('bumperF', (z, h, s) => max(501 - h, h - 533, s - 590), [-1, 1], [490, 548], {n: 150, dh: 2.5, lift: 7, thick: 12}));
    k.add('black', onEnd('bumperF', (z, h, s) => max(238 - h, h - 283, s - 560), [-.92, .92], [230, 290], {n: 130, dh: 4, lift: 7, thick: 30}));
    const shelf = z => V(...wrap('bumperF', along('bumperF', z), 570));k.add('paint', bridge(shelf, z => V(...wrap('lamps', along('lamps', z), 577)).add(P(14, 0, 0)), [-800, 800, 120]));
    // slats behind the opening, plate holder above it
    const lip = (z, h, d) => V(...wrap('bumperF', along('bumperF', z), h)).add(P(d, 0, 0));for (const h of [326, 352, 415]) k.add('black', bent([-500, -400, -200, 0, 200, 400, 500].map(z => lip(z, h, 46)), 5, {seg: 8, n: 30}));for (let z = -480; z <= 480; z += 80) k.add('black', bent([lip(z, 296, 54), lip(z, 382, 54)], 4, {seg: 6, n: 2}));
    k.add('dark', onEnd('bumperF', (z, h) => mouth(z, h) - 26, [-.85, .85], [280, 480], {n: 60, dh: 12, lift: -70, thick: 2}));
    k.add('black', block(V(2, 402, 0), 16, 120, 300, 4));k.add('milk', block(V(-10, 402, 0), 3, 150, 304, 4));k.add('blue', ...word('ACCORD', (x, y) => V(-12.4, 372 + y, x - 112), 29, 3));for (const z of [-90, 90]) k.add('steel', bolt(V(-11, 462, z), P(-1, 0, 0), 5));
  });
  group('bumperR', k => {
    k.add('paint', bridge(z => V(...wrap('bumperR', along('bumperR', z), 612)), z => V(...wrap('tail', along('tail', z), 619)).add(P(-12, 0, 0)), [-798, 798, 120]));k.add('dark', block(V(4560, 300, -380), 60, 130, 240, 6));
    const arch = wheelGap(REAR_AXLE, ARCH + 5), n = rough > 1 ? 150 : 240, pipe = (z, h) => box(z, h, -470, -290, 240, 326, 30);
    k.add('paint', onEnd('bumperR', (z, h, s) => max(284 - h, h - 613, arch(s, h), -pipe(z, h)), [-1, 1], [276, 620], {n, dh: rough > 1 ? 10 : 6, thick: 14}));
    k.add('black', onEnd('bumperR', (z, h, s) => max(533 - h, h - 567, 3940 - s), [-1, 1], [520, 580], {n: 150, dh: 2.5, lift: 7, thick: 12}));
    k.add('black', onEnd('bumperR', (z, h, s) => max(236 - h, h - 288, 4120 - s, -pipe(z, h)), [-.8, .8], [230, 294], {n: 90, dh: 8, lift: -22, thick: 4}));
  });
  // ---- grille between the lamps, and the narrow piece of nose over the lamps
  group('grille', k => {
    const at = (z, h, d = 0) => V(...wrap('lamps', along('lamps', z), h)).add(P(d, 0, 0)), frame = (z, h) => box(z, h, -328, 328, 580, 654, 9);
    k.add('chrome', onEnd('lamps', (z, h) => max(frame(z, h), -box(z, h, -321, 321, 587, 647, 7)), [-.45, .45], [572, 662], {n: 150, dh: 3, lift: 3, thick: 14}));k.add('black', onEnd('lamps', (z, h) => max(frame(z, h) + 6, -box(z, h, -312, 312, 594, 640, 6)), [-.45, .45], [574, 660], {n: 150, dh: 4, thick: 40}));
    k.add('dark', onEnd('lamps', frame, [-.45, .45], [574, 660], {n: 40, dh: 10, lift: -30, thick: 2}));
    // one slim bright bar carries the H, with dark slats well behind it
    for (const h of [602, 617, 632]) k.add('trim', bent([-312, -160, 0, 160, 312].map(z => at(z, h, 10)), 3.4, {seg: 8, n: 30}));
    k.add('chrome', ...badge((x, y) => at(-x, 616 + y, -4), 58, 2.6));
    k.add('paint', bridge(z => V(...wrap('lamps', along('lamps', z), Math.abs(z) < 332 ? 657 : lampTop(z) + 3)).add(P(3, 0, 0)), z => { const a = Math.abs(z);if (a < 712) return V(bonnetFront(z) + 12, lid(bonnetFront(z) + 12, z) - 3, z);let lo = 660, hi = edgeH(300) - 2;for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2;if (flank(300, m) > a) lo = m;else hi = m; }return V(300, lo - 2, z); }, [-764, 764, 240]));
  });

  for (const side of [1, -1]) {
    const T = side > 0 ? 'L' : 'R', on = (s, h, lift = 0) => V(s, h, side * (flank(s, h) + lift)), run = (f, a, b, n) => Array.from({length: n + 1}, (_, i) => f(mix(a, b, i / n)));
    // ---- front fender
    group('fender' + T, k => {
      const arch = wheelGap(FRONT_AXLE, ARCH);
      k.add('paint', onFlank(side, (s, h) => max(h - edgeH(s) + 1.4, s - doorF(h) + GAP, arch(s, h), s < FRONT_AXLE ? 576 - h : 281 - h, h < lampTop(800) + 4 ? 424 - s : 296 - s), [286, 1480], [270, 860], fine));
      k.add('paint', bent(run(a => on(FRONT_AXLE - 381 * Math.cos(a), AXLE_H + 381 * Math.sin(a), -1), .79, Math.PI + .06, 40), 5.5, {seg: 8, n: 90}));
      { const pad = (s, h) => max(box(s, h, 1262, 1500, 500, 566, 8), s - doorF(h) + 6);k.add('paint', onFlank(side, pad, [1250, 1510], [470, 600], {ds: 8, dh: 6, lift: 8, thick: 10})).add('black', onFlank(side, (s, h) => max(box(s, h, 1262, 1500, 517, 555, 5), pad(s, h) + 4), [1250, 1510], [495, 570], {ds: 8, dh: 2.5, lift: 14, thick: 8})); }
      k.add('black', bent(run(a => on(FRONT_AXLE - 372 * Math.cos(a), AXLE_H + 372 * Math.sin(a), -12), -.02, Math.PI + .06, 40), 7, {seg: 8, n: 80}));
    });
    // ---- body side: roof rail, pillars and rear quarter in one piece, as the factory pressed it
    group('side' + T, k => {
      const arch = wheelGap(REAR_AXLE, ARCH), filler = (s, h) => side > 0 ? box(s, h, 3828, 3978, 741, 884, 26) : 99, roofline = s => s < HOUSE[1] ? rail(s) : edgeH(s);
      k.add('paint', onFlank(side, (s, h) => max(h - roofline(s) + 2, 8 - WINDOW(s, h), -max(h - edgeH(s) - 3, s - doorR(h) - GAP), 1484 - s, s - 4440, s > REAR_AXLE ? 618 - h : 281 - h, arch(s, h), -filler(s, h)), [1476, 4450], [270, 1370], fine));
      if (side > 0) k.part('fuelLid').add('paint', onFlank(side, (s, h) => filler(s, h) + 2.6, [3820, 3986], [700, 900], {ds: 5, dh: 5})).add('dark', onFlank(side, (s, h) => filler(s, h) - 4, [3816, 3990], [690, 910], {ds: 12, dh: 12, lift: -8, thick: 1}));
      k.part('');k.add('paint', bent(run(a => on(REAR_AXLE - 381 * Math.cos(a), AXLE_H + 381 * Math.sin(a), -1), -.02, 2.16, 40), 5.5, {seg: 8, n: 90}));
      k.add('black', bent(run(a => on(REAR_AXLE - 372 * Math.cos(a), AXLE_H + 372 * Math.sin(a), -12), -.02, Math.PI + .06, 40), 7, {seg: 8, n: 80}));
      // bright moulding over the side windows, from the front pillar to the rear one
      k.add('steel', onFlank(side, (s, h) => max(WINDOW(s, h) - 17, 9 - WINDOW(s, h), edgeH(s) + 6 - h), [1476, 3620], [850, 1370], {ds: 5 * rough, dh: 5, lift: 2.5, thick: 6}));
      // aerial on the left wing
      if (side > 0) { const foot = on(4025, edgeH(4025) + 2, -16);k.part('antenna');k.add('black', turned(foot.clone().add(P(0, -6, 0)), UP, [[0, 14], [8, 14], [13, 9], [16, 5], [16, 0]], 28)).add('steel', turned(foot, UP, [[8, 3.4], [270, 3.4], [271, 2.6], [520, 2.6], [521, 1.8], [760, 1.8], [761, 3.4], [768, 3.4], [770, 0]], 12)); }
      // sill
      k.part('');k.add('black', panel((s, h) => V(s, h, side * (flank(s, max(h, 277)) - 5 - 26 * clamp((277 - h) / 81) ** 2)), (s, h) => box(s, h, 1306, 3262, 197, 274, 10), [1296, 3272, 100], [190, 280, 15], P(0, 0, side), 12));
      // black cover on the centre pillar, division bar of the rear glass
      k.add('black', onFlank(side, (s, h) => max(PILLAR(s, h), WINDOW(s, h) - 4, edgeH(s) + 2 - h), [2490, 2710], [870, 1350], {ds: 8, dh: 10, lift: 1, thick: 9}));
    });
    // ---- doors: skin, frame seal, glass, handle, protector
    for (const [name, a, b, s0, s1, grip, m0, m1] of [['doorF', doorF, doorB, 1420, 2580, 2282, 1452, 2530], ['doorR', doorB, doorR, 2520, 3510, 3236, 2540, 3300]]) group(name + T, k => {
      const front = name === 'doorF', own = (s, h) => front ? max(WINDOW(s, h), s - mix(2502, 2606, (h - 890) / 436)) : max(WINDOW(s, h), mix(2631, 2696, (h - 890) / 436) - s), cup = (s, h) => box(s, h, grip, grip + 166, 724, 790, 14);
      k.add('paint', onFlank(side, (s, h) => max(a(h) + GAP - s, s - b(h) + GAP, 279 - h, h - edgeH(s) + 2, -cup(s, h)), [s0, s1], [270, 930], fine));
      k.add('black', onFlank(side, (s, h) => { const q = own(s, h);return max(q - 9, -(q + 7)); }, [s0 + 90, s1 + 90], [850, 1350], {ds: 6 * rough, dh: 6, lift: 2, thick: 10}));
      k.add('glass', onFlank(side, (s, h) => max(own(s, h) + 5, front ? -1e3 : -BAR(s, h)), [s0 + 90, s1 + 90], [850, 1350], {ds: 22, dh: 18, lift: -5, thick: 4}));
      if (!front) k.add('black', onFlank(side, (s, h) => max(BAR(s, h), own(s, h)), [3176, 3214], [890, 1340], {ds: 4, dh: 12, lift: 0, thick: 8}));
      // handle: cup, flap and lock
      k.add('dark', onFlank(side, (s, h) => cup(s, h) - 3, [grip - 10, grip + 176], [690, 810], {ds: 12, dh: 12, lift: -20, thick: 1}));
      k.add('black', onFlank(side, (s, h) => { const q = cup(s, h);return max(q, -(q + 5)); }, [grip - 4, grip + 170], [690, 810], {ds: 4, dh: 4, lift: 1, thick: 22}));
      k.add('paint', onFlank(side, (s, h) => box(s, h, grip + 7, grip + (front ? 128 : 159), 750, 784, 8), [grip, grip + 166], [710, 800], {ds: 6, dh: 5, lift: 3, thick: 12}));
      if (front) k.add('chrome', turned(on(grip + 146, 757, -8), P(0, 0, side), [[0, 11], [9, 11], [10, 9], [9, 3], [7, 0]], 28));
      // belt moulding and side protector
      k.add('black', bent(run(s => on(s, edgeH(s) + 1, 2), a(870) + 6 + (front ? 60 : 0), b(880) - 5, 24), 6, {seg: 8, n: 48}));
      const pad = (s, h) => max(box(s, h, m0, m1, 500, 566, 8), a(h) + 4 - s, s - b(h) + (front ? 4 : 10));
      k.add('paint', onFlank(side, pad, [m0 - 20, m1 + 20], [470, 600], {ds: 12, dh: 6, lift: 8, thick: 10})).add('black', onFlank(side, (s, h) => max(box(s, h, m0, m1, 517, 555, 5), pad(s, h) + 4), [m0 - 20, m1 + 20], [495, 570], {ds: 12, dh: 2.5, lift: 14, thick: 8}));
      if (!front) return;
      // mirror: painted shell on a black foot, glass facing back
      k.part('mirror' + T);const z = side * 1, c = (s, h, d) => V(s, h, z * d), shell = fuse(34, bar(c(1722, 942, 800), c(1728, 938, 972), 76, 122, 36), bar(c(1702, 938, 806), c(1706, 935, 958), 94, 94, 45)), lo = c(1610, 860, 756), hi = c(1800, 1020, 1000);
      k.add('paint', cast(carve(5, shell, bar(c(1802, 941, 812), c(1802, 938, 962), 164, 98, 26)), P(lo.x, lo.y, min(lo.z, hi.z)), P(hi.x, hi.y, max(lo.z, hi.z)), min(3, Q)));
      k.add('mirror', panel((q, h) => c(1741 + (q - 887) * .2 - (h - 938) * .13 + ((q - 887) / 75) ** 2 * 1.2, h, q), (q, h) => box(q, h, 811, 963, 891, 988, 27), [806, 968, 24], [886, 994, 16], P(1, 0, 0), 1)).add('dark', panel((q, h) => c(1739.6 + (q - 887) * .2 - (h - 938) * .13, h, q), (q, h) => box(q, h, 809, 965, 889, 990, 28), [806, 968, 12], [886, 994, 8], P(1, 0, 0), 1));
      k.add('black', cast(fuse(14, limb([[c(1640, 890, 756), 16], [c(1690, 896, 772), 22], [c(1716, 904, 812), 24]]), limb([[c(1606, 884, 750), 9], [c(1700, 940, 742), 9], [c(1720, 890, 756), 10]])), P(1590 - CRANK_S, 860 - CRANK_H, min(z * 720, z * 850)), P(1760 - CRANK_S, 966 - CRANK_H, max(z * 720, z * 850)), Q));
    });
    // ---- mud flaps behind the wheels
    group('flaps' + T, k => { for (const [axle, a, w] of [[FRONT_AXLE, 26, 172], [REAR_AXLE, 26, 160]]) k.add('black', panel((x, h) => V(axle + 377 + a * clamp((330 - h) / 150) - 40 * clamp((h - 380) / 130) ** 2, h, side * (828 - x)), (x, h) => box(x, h, 0, w, 172, 505, 26), [-6, w + 6, 26], [166, 512, 40], P(1, 0, 0), 6)); });
    // ---- black liners over the wheels
    group('liner' + T, k => { for (const axle of [FRONT_AXLE, REAR_AXLE]) { const zs = [470, 560, 700, 806];k.add('dark', panel((a, z) => V(axle - 375 * Math.cos(a), AXLE_H + 375 * Math.sin(a), side * z), () => -1, [-.05, Math.PI + .05, 40], [zs[0], zs[3], 4], P(0, 0, 0), 2), panel((x, h) => V(axle + x, h, side * 470), (x, h) => max(Math.hypot(x, h - AXLE_H) - 377, 240 - h), [-381, 381, 30], [236, 680, 24], P(0, 0, side), 2)); } });
  }
  // ---- floor and the dark inside, so nothing shows through the arches or the glass
  group('floor', k => k.add('dark', block(V(312, 268, 0), 270, 8, 1060, 3), block(V(425, 266, 0), 270, 8, 1480, 3), block(V(2300, 226, 0), 1960, 14, 1580, 5), block(V(4290, 300, 0), 380, 8, 1360, 3), block(V(4540, 300, 0), 160, 8, 1040, 3)));
  group('core', k => k.add('dark', ...[1, -1].map(q => onFlank(q, (s, h) => max(1310 - s, s - 3500, 281 - h, h - edgeH(s) + 14, wheelGap(REAR_AXLE, ARCH - 4)(s, h), wheelGap(FRONT_AXLE, ARCH - 4)(s, h)), [1300, 3510], [270, 900], {ds: 40, dh: 24, lift: -24, thick: 1})), block(V(2330, 560, 0), 1780, 12, 1380, 5), block(V(3960, 420, 0), 900, 330, 900, 30), block(V(1300, 500, 0), 20, 480, 1380, 5), block(V(330, 440, 0), 30, 330, 1000, 5)));
  return root;
}
