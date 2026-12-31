// The outside shape of the car as functions, shared by the drawing and the solid body.
//
// Every station below was read off the dimensioned four-view drawing of the 4-door sedan in the 1993
// workshop supplement (4700 x 1695 x 1390 mm, 2720 mm wheelbase), scaled axle to axle. The drawing is
// small, so a station can be off by about 10 mm. What it does not show, such as how full the surface is
// between two of its lines, is drawn by eye.
// s runs back from the front bumper, h is height above the road, z is distance from the centre line.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;

/** monotone cubic through [x, y] points: no overshoot between the stations */
export function curve(points) {
  const n = points.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => {
    if (x <= points[0][0]) return points[0][1];
    if (x >= points[n - 1][0]) return points[n - 1][1];
    let i = 0;
    while (x > points[i + 1][0]) i++;
    const w = points[i + 1][0] - points[i][0], t = (x - points[i][0]) / w, t2 = t * t, t3 = t2 * t;
    return points[i][1] * (2 * t3 - 3 * t2 + 1) + m[i] * w * (t3 - 2 * t2 + t) + points[i + 1][1] * (3 * t2 - 2 * t3) + m[i + 1] * w * (t3 - t2);
  };
}

/** the same curve with its bends spread over 2r, so a reflection runs across it without a break */
const soften = (f, a, b, r, step = 10) => curve(Array.from({length: Math.round((b - a) / step) + 1}, (_, i) => { const x = a + i * step;let sum = 0;for (let j = -8; j <= 8; j++) sum += f(Math.min(b, Math.max(a, x + j / 8 * r))) * (9 - Math.abs(j));return [x, sum / 81]; }));

/** stations drawn through with one fair line: the bends are spread over `r` mm either side, less near the ends, so that
 *  both the slope and its rate of change run on without a step. Paint shows every such step as a kink in its reflections. */
const fair = (points, r, least = 14, step = 8) => {
  const f = curve(points), a = points[0][0], b = points.at(-1)[0], sa = (f(a + 1) - f(a)), sb = f(b) - f(b - 1), g = x => x < a ? f(a) + (x - a) * sa : x > b ? f(b) + (x - b) * sb : f(x), n = Math.ceil((b - a) / step), h = (b - a) / n, v = [];
  for (let i = -1; i <= n + 1; i++) { const x = a + i * h, q = Math.max(least, Math.min(r, (x - a) * .45 + least, (b - x) * .45 + least));let sum = 0, w = 0;for (let j = -12; j <= 12; j++) { const k = (1 + Math.cos(j / 13 * Math.PI)) ** 1.5;sum += g(x + j / 12 * q) * k;w += k; }v.push(sum / w); }
  const end = [v[1] - points[0][1], v[n + 1] - points.at(-1)[1]];
  return x => { if (x <= a) return points[0][1];if (x >= b) return points.at(-1)[1];const q = (x - a) / h, i = Math.min(n - 1, Math.floor(q)), t = q - i, p0 = v[i], p1 = v[i + 1], p2 = v[i + 2], p3 = v[i + 3], t2 = t * t, t3 = t2 * t, u = (x - a) / (b - a);
    return (p0 * (1 - 3 * t + 3 * t2 - t3) + p1 * (4 - 6 * t2 + 3 * t3) + p2 * (1 + 3 * t + 3 * t2 - 3 * t3) + p3 * t3) / 6 - end[0] * Math.max(0, 1 - u * 20) ** 2 - end[1] * Math.max(0, 1 - (1 - u) * 20) ** 2; };
};

export const FRONT_AXLE = 925, REAR_AXLE = 3645, AXLE_H = 304, ARCH = 378;
/** silhouette along the centre line: bonnet, windscreen, roof, rear window, boot */
export const top = curve([[106, 654], [135, 689], [200, 714], [384, 767], [670, 814], [955, 846], [1173, 877], [1236, 889], [1262, 902], [1985, 1317], [2010, 1329], [2127, 1350], [2318, 1374], [2808, 1391], [3135, 1386], [3462, 1363], [3515, 1342], [3540, 1328], [4105, 1016], [4135, 1002], [4580, 968], [4606, 950], [4615, 915]]);
/** upper edge of the lower body: bonnet shut line, belt line, boot shut line, with its distance from the centre */
export const edgeH = fair([[150, 657], [255, 683], [384, 731], [700, 791], [1100, 838], [1500, 858], [2550, 884], [3490, 913], [3800, 940], [4560, 946], [4612, 940]], 170);
export const edgeZ = fair([[106, 330], [150, 560], [206, 676], [262, 712], [400, 722], [1300, 722], [1490, 764], [3490, 768], [3800, 706], [4540, 668], [4612, 640]], 90);
const creaseAt = fair([[270, 640], [400, 690], [955, 746], [1480, 772], [2550, 813], [3490, 831], [3820, 844], [4610, 849]], 260);
/** the pressed line along the flank */
export const crease = s => Math.min(creaseAt(s), edgeH(s) - 14);
// Seen from above the sides bow gently all the way along, widest at the front of the rear door.
const width = fair([[0, 330], [33, 420], [75, 560], [134, 690], [206, 783], [300, 808], [430, 824], [900, 841], [1500, 846], [2500, 847.5], [3300, 844], [3750, 837], [4100, 824], [4466, 802], [4560, 783], [4631, 745], [4704, 560]], 240);
/** how the flank tucks in above and below its widest line */
export const tuck = soften(curve([[190, .915], [290, .958], [400, .988], [560, 1], [640, 1], [760, .965], [850, .94]]), 190, 850, 70);
/** half width of the lower body */
export function sideZ(s, h) {
  const c = crease(s), e = edgeH(s);if (h <= c) return width(s) * tuck(h);
  const t = clamp((e - h) / (e - c)), out = width(s) * tuck(c), z = edgeZ(s);return z + (out - z) * (1 - (1 - t) ** 1.8);
}
/** where screens and roof meet the side windows, seen from the side */
export const HOUSE = [1470, 3885];
export const rail = curve([[1470, 857], [1600, 956], [2080, 1282], [2208, 1324], [2400, 1347], [2680, 1357], [3271, 1347], [3408, 1308], [3500, 1240], [3803, 1000], [3885, 944]]);
/** half width of the glasshouse */
export function houseZ(s, h) { const e = edgeH(s), t = clamp((h - e) / (1357 - e));return mix(edgeZ(s), 510, t) + 20 * Math.sin(Math.PI * t); }
/** top edge of the side windows */
export const glassTop = curve([[1533, 866], [2195, 1298], [2330, 1318], [2671, 1331], [3244, 1326], [3300, 1300], [3530, 1066], [3560, 1020], [3566, 960]]);
/** half width of the car at any point of the flank, windows included */
export const flank = (s, h) => {
  if (s <= HOUSE[0] || s >= HOUSE[1]) return sideZ(s, h);
  // the rear pillar runs into the wing in one soft curve, there is no fold at its foot
  const e = edgeH(s), r = s > 3500 ? Math.min(34, (rail(s) - e) * .7) * Math.min(1, (s - 3500) / 70) : 0;if (r < 1 || Math.abs(h - e) >= r) return h > e ? houseZ(s, h) : sideZ(s, h);
  const a = sideZ(s, e - r), b = houseZ(s, e + r), da = (a - sideZ(s, e - r - 1)) * 2 * r, db = (houseZ(s, e + r + 1) - b) * 2 * r, t = (h - e + r) / (2 * r), t2 = t * t, t3 = t2 * t;
  return a * (2 * t3 - 3 * t2 + 1) + da * (t3 - 2 * t2 + t) + b * (3 * t2 - 2 * t3) + db * (t3 - t2);
};

// Screens: u = -1..1 across, v = 0 at the base and 1 at the roof. Returned as [s, h, z].
const SCREENS = {front: {base: [1236, 889], roof: [2006, 1328], edge: [1470, 2080], bow: 2.2}, rear: {base: [4132, 1002], roof: [3512, 1343], edge: [3803, 3408], bow: 2.3}};
export function screen(which, u, v) {
  const q = SCREENS[which], a = Math.abs(u), k = a ** q.bow, s1 = mix(q.edge[0], q.edge[1], v), h1 = rail(s1), z1 = houseZ(s1, h1), swell = 9 * Math.sin(Math.PI * v) * (1 - a * a);
  return [mix(mix(q.base[0], q.roof[0], v), s1, k) - (which === 'front' ? swell * .5 : -swell * .5), mix(mix(q.base[1], q.roof[1], v), h1, k) + swell, u * z1];
}
/** roof panel: v = 0 at the windscreen, 1 at the rear window */
export function roof(u, v) {
  const a = screen('front', u, 1), b = screen('rear', u, 1), s = mix(a[0], b[0], v), edge = mix(2080, 3408, v), h1 = rail(edge);
  return [s, h1 + (top(s) - h1) * (1 - Math.abs(u) ** 2.6), u * houseZ(edge, h1)];
}
/** height of bonnet or boot lid */
export function lid(s, z) {
  const k = Math.min(1, Math.abs(z) / edgeZ(s)), e = edgeH(s), centre = s > 3000 ? mix(1024, 968, clamp((s - 3790) / 790)) - 18 * clamp((s - 4580) / 26) : top(Math.min(s, 1236));
  const fold = mix(390, 596, (s - 178) / 1062), rise = s < 1500 ? 6 * (1 - clamp((Math.abs(z) - fold + 24) / 48) ** 2 * (3 - 2 * clamp((Math.abs(z) - fold + 24) / 48))) * clamp((s - 150) / 200) : 0;
  return e + (centre - e) * (1 - k ** 2.4) + rise * (1 - k ** 8);
}
export const bonnetFront = z => 118 + 150 * (Math.abs(z) / 712) ** 2.6, bonnetRear = z => 1165 + 180 * (Math.abs(z) / 722) ** 2;

/** the skin by station: k = 0 centreline, .42 roof edge or shut line, .66 belt, 1 sill */
export function skin(s, k) {
  const ht = top(s), e = edgeH(s);let rz, rh;
  if (s > 1470 && s < 3803) { rh = rail(s);rz = houseZ(s, rh); } else {
    const f = s >= 1236 && s <= 1470 ? ((s - 1236) / 234) ** (1 / 2.2) : s >= 3803 && s <= 4132 ? ((4132 - s) / 329) ** (1 / 2.3) : 0;
    rz = f ? edgeZ(s) * Math.max(.3, f) * .97 : edgeZ(s) * .97;rh = f ? mix(ht, e, f * f) + 2 : e + 3;
  }
  if (k < .42) { const q = k / .42;return [rz * q, rh + (ht - rh) * (1 - q ** 2.4)]; }
  if (k < .66) { const q = (k - .42) / .24, h = mix(rh, e, q);return [s > 1470 && s < 3803 ? houseZ(s, h) : mix(rz, edgeZ(s), q), h]; }
  const h = k < .78 ? mix(e, 700, (k - .66) / .12) : k < .9 ? mix(700, 430, (k - .78) / .12) : mix(430, 225, (k - .9) / .1);
  return [sideZ(s, Math.min(h, e)), Math.min(h, e)];
}

// Ends of the car, seen from above: half outlines as [s, z], front to back.
/** one spline through the points by the length along them: level where it crosses the centre line, straight at its far end */
function spline(x, y) {
  const n = x.length, h = i => x[i + 1] - x[i], a = [], c = [], r = [];
  for (let i = 1; i < n - 1; i++) { a[i] = 2 * (h(i - 1) + h(i));r[i] = 6 * ((y[i + 1] - y[i]) / h(i) - (y[i] - y[i - 1]) / h(i - 1)); }
  for (let i = 2; i < n - 1; i++) { const q = h(i - 1) / a[i - 1];a[i] -= q * h(i - 1);r[i] -= q * r[i - 1]; }
  const m = Array(n).fill(0);for (let i = n - 2; i > 0; i--) m[i] = (r[i] - h(i) * m[i + 1]) / a[i];
  return q => { let i = 0;while (i < n - 2 && q > x[i + 1]) i++;const w = h(i), u = (x[i + 1] - q) / w, v = (q - x[i]) / w;return u * y[i] + v * y[i + 1] + ((u ** 3 - u) * m[i] + (v ** 3 - v) * m[i + 1]) * w * w / 6; };
}
const smooth = pts => { // mirrored about the centre line, so the two halves meet without a crease
  const d = [0];for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));const L = d.at(-1), rest = pts.slice(1), x = [...d.slice(1).reverse().map(q => -q / L), 0, ...d.slice(1).map(q => q / L)];
  const s = spline(x, [...rest.map(p => p[0]).reverse(), pts[0][0], ...rest.map(p => p[0])]), z = spline(x, [...rest.map(p => -p[1]).reverse(), 0, ...rest.map(p => p[1])]), table = Array.from({length: 1601}, (_, i) => [s(i / 1600), z(i / 1600)]);return Object.assign(table, {s, z}); };
export const PLAN = {
  bumperF: smooth([[0, 0], [8, 160], [22, 290], [50, 430], [95, 580], [150, 694], [212, 764], [300, 803], [430, 822], [640, 836]]),
  lamps: smooth([[106, 0], [112, 180], [124, 334], [156, 520], [202, 650], [262, 738], [330, 784], [417, 808]]),
  tail: smooth([[4613, 0], [4607, 260], [4592, 460], [4568, 620], [4540, 714], [4498, 772], [4440, 800]]),
  bumperR: smooth([[4704, 0], [4701, 230], [4690, 420], [4666, 596], [4628, 714], [4566, 786], [4466, 812], [4250, 834], [3870, 844]]),
};
/** how far each height sits back from the outline */
export const FACE = {
  bumperF: curve([[283, 62], [312, 46], [334, 22], [440, 4], [545, 0], [562, 3], [572, 12]]), lamps: () => 0,
  tail: curve([[615, 0], [850, 5], [915, 16], [946, 34]]), bumperR: curve([[283, 64], [320, 48], [430, 22], [462, 4], [560, 0], [600, 3], [614, 12]]),
};
/** how far each height tucks in towards the centre, so the ends meet the flanks */
const PINCH = {bumperF: h => .4 + .6 * tuck(h), bumperR: h => .4 + .6 * tuck(h), lamps: h => sideZ(417, h) / 808, tail: h => sideZ(4440, h) / 800};
/** a point of an end outline: `i` runs along it (0..1), h is the height. Returns [s, h, z] */
export function wrap(name, i, h) {
  const p = PLAN[name], x = clamp(Math.abs(i)), e = 2e-3, ds = p.s(x + e) - p.s(x - e), dz = p.z(x + e) - p.z(x - e), face = dz / Math.hypot(ds, dz);
  return [p.s(x) + (p[0][0] < 2000 ? 1 : -1) * FACE[name](h) * face, h, p.z(x) * PINCH[name](h) * (i < 0 ? -1 : 1)];
}
/** the same, found by distance from the centre as drawn from above */
const along = (name, z) => { const p = PLAN[name], q = Math.abs(z);let n = 0;while (n < p.length - 2 && p[n + 1][1] < q) n++;let i = clamp((n + clamp((q - p[n][1]) / (p[n + 1][1] - p[n][1]))) / (p.length - 1));for (let k = 0; k < 2; k++) i = clamp(i - (p.z(i) - q) / ((p.z(i + 1e-3) - p.z(i - 1e-3)) / 2e-3));return (z < 0 ? -1 : 1) * i; };
export const noseAt = (z, h) => { const n = h > 575 ? 'lamps' : 'bumperF';return wrap(n, along(n, z), h); };
export const tailAt = (z, h) => { const n = h > 616 ? 'tail' : 'bumperR';return wrap(n, along(n, z), h); };
export {along};
/** top edge of the headlamps: it drops towards the grille */
export const lampTop = z => 677 - 21 * (1 - clamp((Math.abs(z) - 342) / 190)) ** 2 - 5 * clamp((Math.abs(z) - 690) / 110);
