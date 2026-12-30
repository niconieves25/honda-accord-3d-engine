// Workshop for the solid parts of the car: cast and forged shapes, turned parts, springs, bolts.
//
// Castings are described as rounded solids that melt into each other (a distance field) and are
// meshed in the browser, so arms and knuckles get the soft fillets of a real forging without
// shipping any geometry. Everything a lathe would make is a lathe. Units are millimetres.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries, mergeVertices, toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {castBump} from '../src/textures.js';
import {surface} from './surface.js';

export const P = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2, UP = P(0, 1, 0);

// ------------------------------------------------------------------ distance fields: (x, y, z) => mm
/** round bar from a to b, thicker or thinner at each end */
export const rod = (a, b, ra, rb = ra) => {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = dx * dx + dy * dy + dz * dz || 1;
  return (x, y, z) => { const px = x - a.x, py = y - a.y, pz = z - a.z, k = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / l));return Math.hypot(px - dx * k, py - dy * k, pz - dz * k) - ra - (rb - ra) * k; };
};
/** a bar of changing thickness along a smooth curve through [point, radius] stops */
export const limb = stops => {
  const n = stops.length > 2 ? (stops.length - 1) * 5 : 1, curve = new THREE.CatmullRomCurve3(stops.map(q => q[0]), false, 'centripetal'), thick = new THREE.CatmullRomCurve3(stops.map((q, i) => P(q[1], i, 0)), false, 'centripetal');
  const f = Array.from({length: n}, (_, i) => rod(curve.getPoint(i / n), curve.getPoint((i + 1) / n), thick.getPoint(i / n).x, thick.getPoint((i + 1) / n).x));
  return (x, y, z) => { let d = Infinity;for (let i = 0; i < n; i++) { const e = f[i](x, y, z);if (e < d) d = e; } return d; };
};
const frame = (a, b, up) => { const w = b.clone().sub(a), l = w.length();w.normalize();const u = up.clone().addScaledVector(w, -up.dot(w)).normalize();return {w, u, v: w.clone().cross(u), l, c: a.clone().add(b).multiplyScalar(.5)}; };
/** rectangular bar from a to b: `tall` along `up`, `wide` across, edges rounded by r */
export const bar = (a, b, wide, tall, r = 4, up = UP) => {
  const {w, u, v, l, c} = frame(a, b, up), hw = wide / 2 - r, ht = tall / 2 - r, hl = l / 2 - r;
  return (x, y, z) => { x -= c.x;y -= c.y;z -= c.z;const p = Math.abs(x * v.x + y * v.y + z * v.z) - hw, q = Math.abs(x * u.x + y * u.y + z * u.z) - ht, s = Math.abs(x * w.x + y * w.y + z * w.z) - hl;return Math.hypot(Math.max(p, 0), Math.max(q, 0), Math.max(s, 0)) + Math.min(Math.max(p, q, s), 0) - r; };
};
/** drum from a to b with rounded rims */
export const drum = (a, b, radius, r = 2) => {
  const {w, l, c} = frame(a, b, Math.abs(b.y - a.y) > .9 * a.distanceTo(b) ? P(1, 0, 0) : UP), hl = l / 2 - r;
  return (x, y, z) => { x -= c.x;y -= c.y;z -= c.z;const s = x * w.x + y * w.y + z * w.z, p = Math.sqrt(Math.max(0, x * x + y * y + z * z - s * s)) - radius + r, q = Math.abs(s) - hl;return Math.hypot(Math.max(p, 0), Math.max(q, 0)) + Math.min(Math.max(p, q), 0) - r; };
};
/** drum along one axis through a point, the usual boss */
export const boss = (at, axis, radius, length, r = 2) => { const h = axis.clone().normalize().multiplyScalar(length / 2);return drum(at.clone().sub(h), at.clone().add(h), radius, r); };
/** join with a fillet of about k */
export const fuse = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z);for (let i = 1; i < f.length; i++) { const e = f[i](x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k;d = Math.min(d, e) - h * h * k * .25; } return d; };
/** cut the rest out of the first, breaking the edge by k */
export const carve = (k, body, ...f) => (x, y, z) => { let d = body(x, y, z);for (const g of f) { const e = -g(x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k;d = Math.max(d, e) + h * h * k * .25; } return d; };
export const both = (f, g) => (x, y, z) => Math.max(f(x, y, z), g(x, y, z));

/** surface-net mesh of a field. `lo`, `hi` bound it; `step` is the grid in mm */
export function cast(field, lo, hi, step) {
  const B = 6, n = ['x', 'y', 'z'].map(k => Math.ceil((hi[k] - lo[k]) / step / B + .01) * B), [nx, ny, nz] = n, sx = nx + 1, sy = ny + 1;
  const vals = new Float32Array(sx * sy * (nz + 1)).fill(NaN), key = (i, j, k) => i + sx * (j + sy * k);
  const at = (i, j, k) => { const q = key(i, j, k), v = vals[q];return v === v ? v : vals[q] = field(lo.x + i * step, lo.y + j * step, lo.z + k * step); };
  const pos = [], cell = new Map(), cells = [], reach = B * step * .87 * 1.35 + step;
  for (let bk = 0; bk < nz; bk += B) for (let bj = 0; bj < ny; bj += B) for (let bi = 0; bi < nx; bi += B) {
    if (Math.abs(field(lo.x + (bi + B / 2) * step, lo.y + (bj + B / 2) * step, lo.z + (bk + B / 2) * step)) > reach) continue;
    for (let k = bk; k < bk + B; k++) for (let j = bj; j < bj + B; j++) for (let i = bi; i < bi + B; i++) {
      let mask = 0;const c = [];
      for (let q = 0; q < 8; q++) { const v = at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2));c.push(v);if (v < 0) mask |= 1 << q; }
      if (!mask || mask === 255) continue;
      let x = 0, y = 0, z = 0, m = 0;
      for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) {
        if (q & b) continue;const p = q | b, u = c[q], v = c[p];if (u < 0 === v < 0) continue;
        const t = u / (u - v);x += (q & 1) + (b === 1 ? t : 0);y += (q >> 1 & 1) + (b === 2 ? t : 0);z += (q >> 2) + (b === 4 ? t : 0);m++;
      }
      cell.set(key(i, j, k), pos.length / 3);cells.push(i, j, k);pos.push(lo.x + (i + x / m) * step, lo.y + (j + y / m) * step, lo.z + (k + z / m) * step);
    }
  }
  const idx = [], quad = (a, b, c, d, flip) => { if (a === undefined || b === undefined || c === undefined || d === undefined) return;flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let q = 0; q < cells.length; q += 3) {
    const i = cells[q], j = cells[q + 1], k = cells[q + 2], o = at(i, j, k) < 0, id = (a, b, c) => cell.get(key(a, b, c));
    if (o !== at(i + 1, j, k) < 0) quad(id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j, k), id(i, j - 1, k), !o);
    if (o !== at(i, j + 1, k) < 0) quad(id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k), id(i, j, k - 1), !o);
    if (o !== at(i, j, k + 1) < 0) quad(id(i - 1, j - 1, k), id(i, j - 1, k), id(i, j, k), id(i - 1, j, k), !o);
  }
  // Pull each point onto the surface and read the normal from the field itself.
  const nor = new Float32Array(pos.length), e = step * .3;
  for (let i = 0; i < pos.length; i += 3) for (let pass = 0; pass < 2; pass++) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]];let gx = field(x + e, y, z) - field(x - e, y, z), gy = field(x, y + e, z) - field(x, y - e, z), gz = field(x, y, z + e) - field(x, y, z - e);
    const l = Math.hypot(gx, gy, gz) || 1;gx /= l;gy /= l;gz /= l;
    if (!pass) { const d = Math.max(-step * .5, Math.min(step * .5, field(x, y, z)));pos[i] -= gx * d;pos[i + 1] -= gy * d;pos[i + 2] -= gz * d; }
    nor[i] = gx;nor[i + 1] = gy;nor[i + 2] = gz;
  }
  const g = new THREE.BufferGeometry();g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));g.setIndex(idx);
  return boxUv(g);
}
/** grain for cast surfaces: texture laid on from the side each face points to */
function boxUv(g) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i));uv[i * 2] = (x > y && x > z ? p.getZ(i) : p.getX(i)) / 90;uv[i * 2 + 1] = (y > x && y > z ? p.getZ(i) : p.getY(i)) / 90; }
  return g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

// ------------------------------------------------------------------ made on a lathe, a press or a bender
const point = (g, a, dir) => g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize())).translate(a.x, a.y, a.z);
/** turned part: [distance along a→b, radius]. Corners stay crisp because each step is doubled. */
export function turned(a, dir, profile, seg = 40) {
  const pts = [];
  profile.forEach(([d, r], i) => {
    const v = new THREE.Vector2(Math.max(r, .001), d), before = profile[i - 1], after = profile[i + 1];
    if (before && after) { // small chamfers read as machined edges
      const u = new THREE.Vector2(before[1], before[0]), w = new THREE.Vector2(after[1], after[0]), q = Math.min(.6, u.distanceTo(v) * .25, w.distanceTo(v) * .25);
      pts.push(v.clone().lerp(u, q / (u.distanceTo(v) || 1)), v.clone().lerp(w, q / (w.distanceTo(v) || 1)));
    } else pts.push(v);
  });
  const flat = [];for (let i = 0; i < pts.length - 1; i++) flat.push(pts[i], pts[i + 1]);
  // Each span is its own strip, so the lathe cannot smooth over an edge.
  const parts = [];for (let i = 0; i < flat.length; i += 2) if (flat[i].distanceTo(flat[i + 1]) > .01) parts.push(new THREE.LatheGeometry([flat[i], flat[i + 1]], seg));
  return point(mergeGeometries(parts), a, dir);
}
/** smooth turned part: rubber boots, bellows, balls */
export const spun = (a, dir, profile, seg = 36, smooth = 4) => {
  const c = new THREE.CatmullRomCurve3(profile.map(([d, r]) => P(Math.max(r, .001), d, 0)), false, 'centripetal').getPoints((profile.length - 1) * smooth);
  return point(new THREE.LatheGeometry(c.map(p => new THREE.Vector2(Math.max(p.x, .001), p.y)), seg), a, dir);
};
/** rubber bellows from r0 to r1 with n folds */
export const bellows = (a, dir, length, r0, r1, n, seg = 36) => { const pr = [[0, r0 - 3], [1, r0]];for (let i = 0; i < n; i++) { const u = (i + .25) / n, w = (i + .75) / n, r = u => r0 + (r1 - r0) * u;pr.push([length * u, r(u) + 3], [length * w, r(w) - 4]); }pr.push([length - 1, r1], [length, r1 - 3]);return spun(a, dir, pr, seg, 5); };
/** bent bar or pipe through points; r may vary along it */
export function bent(points, r, {seg = 12, n = points.length * 12, tension = .35, closed = false} = {}) {
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed, 'catmullrom', tension), n, r, seg, closed);
  const noted = q => { if (trace.seen) q.userData.path = new THREE.CatmullRomCurve3(points, closed, 'catmullrom', tension).getPoints(n);return q; };
  if (closed) return noted(g);
  const c = new THREE.CatmullRomCurve3(points, false, 'catmullrom', tension), cap = (u, s) => point(new THREE.CircleGeometry(r, seg).rotateX(-Math.PI / 2), c.getPoint(u), c.getTangent(u).multiplyScalar(s));
  return noted(mergeGeometries([g, cap(0, -1), cap(1, 1)]));
}
/** coil spring along -y from y0 to y1, wire radius w, ends ground flat and closed */
export function coil(r, w, y0, y1, turns, {seg = 12, per = 40} = {}) {
  const n = Math.round(turns * per), len = y1 - y0;
  // The last three quarters of a turn at each end lies flat; the rest climbs.
  const climb = u => { const t = u * turns, dead = .75, live = turns - 2 * dead, pitch = w * 2.05 * dead / Math.abs(len);return t < dead ? pitch * t / dead : t > turns - dead ? 1 - pitch * (turns - t) / dead : pitch + (1 - 2 * pitch) * (t - dead) / live; };
  const curve = new THREE.Curve();curve.getPoint = (u, o = P()) => o.set(r * Math.cos(u * turns * TAU), y0 + len * climb(u), r * Math.sin(u * turns * TAU));curve.getPointAt = curve.getPoint;curve.getTangentAt = curve.getTangent;
  const ends = [0, 1].map(u => point(new THREE.CircleGeometry(w, seg).rotateX(-Math.PI / 2), curve.getPoint(u), curve.getTangent(u).multiplyScalar(u ? 1 : -1)));
  return mergeGeometries([new THREE.TubeGeometry(curve, n, w, seg), ...ends]);
}
/** pressed or cut plate: outline [x, y] in the plane given by u, v; holes are [x, y, r] or outlines */
export function plate(outline, holes, thick, {at = P(0, 0, 0), u = P(1, 0, 0), v = UP, bevel = Math.min(1, thick * .2), curve = 24, smooth = false} = {}) {
  const trace = (path, pts) => { if (smooth) path.setFromPoints(new THREE.CatmullRomCurve3(pts.map(([x, y]) => P(x, y, 0)), true, 'centripetal').getPoints(pts.length * 8).map(p => new THREE.Vector2(p.x, p.y)));else path.setFromPoints(pts.map(([x, y]) => new THREE.Vector2(x, y)));return path; };
  const s = trace(new THREE.Shape(), outline);
  for (const h of holes) s.holes.push(typeof h[0] === 'number' ? new THREE.Path().absarc(h[0], h[1], h[2], 0, TAU, true) : trace(new THREE.Path(), h));
  const g = new THREE.ExtrudeGeometry(s, {depth: thick - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: curve});
  g.translate(0, 0, bevel - thick / 2);
  return g.applyMatrix4(new THREE.Matrix4().makeBasis(u, v, u.clone().cross(v))).translate(at.x, at.y, at.z);
}
/** pressed dish around the z axis at `at`: [z, radius] steps, between two angles (0 = +x, radians).
 *  With thick = 0 the steps are the whole closed section, a strap for instance. */
export function dish(at, steps, from = 0, to = TAU, thick = 1.6, seg = 56) {
  const loop = (thick ? [...steps, ...steps.slice().reverse().map(([z, r]) => [z + thick, r])] : steps).slice().reverse(), pos = [], idx = [], n = loop.length;
  for (let i = 0; i <= seg; i++) { const a = from + (to - from) * i / seg;for (const [z, r] of loop) pos.push(at.x + r * Math.cos(a), at.y + r * Math.sin(a), at.z + z); }
  for (let i = 0; i < seg; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n;idx.push(a, a + n, b, b, a + n, b + n); }
  for (const i of [0, seg]) for (let j = 0; j < n / 2 - 1; j++) { const o = i * n, q = [o + j, o + j + 1, o + n - 2 - j, o + n - 1 - j];!i ? idx.push(q[0], q[2], q[1], q[0], q[3], q[2]) : idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  const g = new THREE.BufferGeometry();g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));g.setIndex(idx);const f = g.toNonIndexed();f.computeVertexNormals();return toCreasedNormals(f, .6);
}
/** thin pressed sheet: f(u, v) with u, v in 0..1 gives its outer face, `thick` goes inwards */
export function sheet(f, nu, nv, thick = 1.5) {
  const pos = [], idx = [], e = 1e-3, at = (u, v) => f(Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v))), W = nv + 1, N = (nu + 1) * W;
  const back = [];for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, p = at(u, v), n = at(u + e, v).sub(at(u - e, v)).cross(at(u, v + e).sub(at(u, v - e))).normalize();pos.push(p.x, p.y, p.z);back.push(p.x - n.x * thick, p.y - n.y * thick, p.z - n.z * thick); }
  pos.push(...back);const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * W + j;quad(a, a + W, a + W + 1, a + 1);quad(N + a, N + a + 1, N + a + W + 1, N + a + W); }
  for (let i = 0; i < nu; i++) { const a = i * W, b = a + nv;quad(a, N + a, N + a + W, a + W);quad(b, b + W, N + b + W, N + b); }
  for (let j = 0; j < nv; j++) { const b = nu * W + j;quad(j, j + 1, N + j + 1, N + j);quad(b, N + b, N + b + 1, b + 1); }
  const g = new THREE.BufferGeometry();g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));g.setIndex(idx);const q = g.toNonIndexed();q.computeVertexNormals();return toCreasedNormals(q, .7);
}
/** flat strap bent through [x, y] points, `wide` along z */
export function strap(points, z, wide, thick = 2) {
  const n = points.length, off = points.map(([x, y], i) => { const [ax, ay] = points[Math.max(0, i - 1)], [bx, by] = points[Math.min(n - 1, i + 1)], l = Math.hypot(bx - ax, by - ay);return [x - (by - ay) / l * thick, y + (bx - ax) / l * thick]; });
  return plate([...points, ...off.reverse()], [], wide, {at: P(0, 0, z), bevel: 0});
}
export const block = (at, w, h, d, r = 2) => new RoundedBoxGeometry(w, h, d, 2, r).translate(at.x, at.y, at.z);
const hex = (af, h) => { const r = af / Math.sqrt(3);return new THREE.CylinderGeometry(r, r, h, 6, 1).translate(0, h / 2, 0); };
/** M-size hex flange bolt. `at` is the seat, `dir` points out of the head */
export function bolt(at, dir, m = 10, shank = 0) {
  const f = m * .5, parts = [turned(P(0, 0, 0), UP, [[0, 0], [0, m * 1.08], [m * .14, m * 1.08], [m * .3, m * .8], [m * .3, 0]], 24), hex(m * 1.45, m * .78).translate(0, m * .24, 0), turned(P(0, m * 1.02, 0), UP, [[0, m * .72], [m * .07, m * .6], [m * .03, 0]], 20)];
  if (shank) parts.push(thread(P(0, 0, 0), P(0, -1, 0), f, shank));
  return point(mergeGeometries(parts.map(plain)), at, dir);
}
/** threaded stud: fine rings, close enough to a helix at this size */
export function thread(at, dir, r, length, pitch = 1.5) {
  const pr = [[0, 0], [0, r]];for (let d = 0; d < length - 1; d += pitch) pr.push([d, r * .9], [d + pitch / 2, r]);pr.push([length, r * .8], [length, 0]);
  return point(new THREE.LatheGeometry(pr.map(([d, q]) => new THREE.Vector2(Math.max(q, .001), d)), 14), at, dir);
}
export function nut(at, dir, m = 10, {stud = 0, castle = false} = {}) {
  const parts = [turned(P(0, 0, 0), UP, [[0, 0], [0, m * 1.05], [m * .16, m * 1.05], [m * .3, m * .8], [m * .3, 0]], 24), hex(m * 1.45, m * .8).translate(0, m * .2, 0)];
  if (castle) { parts.push(...[0, 1, 2, 3, 4, 5].map(i => new THREE.BoxGeometry(m * .3, m * .4, m * .34).translate(m * .6, m * 1.15, 0).rotateY(i * TAU / 6)), bent([P(-m * 1.1, m * 1.15, 0), P(0, m * 1.15, 0), P(m * .9, m * 1.15, 0), P(m * 1.15, m * 1.5, 0)], m * .1, {seg: 6})); }
  if (stud) parts.push(thread(P(0, 0, 0), UP, m * .5, m + stud));
  return point(mergeGeometries(parts.map(plain)), at, dir);
}
/** pressed-in rubber bush: outer sleeve, rubber with a waist, inner sleeve. Returns [steel, rubber] */
export const bush = (at, axis, r, length, bore = r * .36) => {
  const a = at.clone().addScaledVector(axis, -length / 2), R = r - 2.2;
  return [mergeGeometries([turned(a, axis, [[0, R], [0, r], [length, r], [length, R], [0, R]], 36), turned(a.clone().addScaledVector(axis, -3), axis, [[0, bore], [0, bore + 3.4], [length + 6, bore + 3.4], [length + 6, bore], [0, bore]], 28)].map(plain)),
    spun(a, axis, [[1, bore + 3], [-1.5, bore + 6], [2.5, (bore + R) / 2 + 2], [.5, R], [length - .5, R], [length - 2.5, (bore + R) / 2 + 2], [length + 1.5, bore + 6], [length - 1, bore + 3]], 32, 3)];
};
const plain = g => { let q = g;const loose = !q.index;if (loose) q.setIndex(Array.from({length: q.attributes.position.count}, (_, i) => i));if (!q.attributes.uv) q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));if (loose) q = mergeVertices(q, 1e-3);return q; };

// ------------------------------------------------------------------ finishes and assembly
// A finished system steps back while a later one is shown: its colour goes part of the way to the background's.
export const backdrop = {value: new THREE.Color(0x17110d)}; // as shown on screen, so it is mixed in after the colour conversion
const NEAR = {value: 0};
export function stepBack(s, back) {
  s.uniforms.uBack = back;s.uniforms.uBackdrop = backdrop;
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uBack;uniform vec3 uBackdrop;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uBackdrop, uBack);');
}
/** cuts a material off at the build height, with a glowing edge */
export function rising(m, build, back = NEAR) {
  m.onBeforeCompile = s => {
    stepBack(s, back);
    s.uniforms.uRise = build;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;uniform float uRise;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat edge = uRise - vAt.y;if (edge < 0.) discard;')
      .replace('#include <opaque_fragment>', 'outgoingLight += vec3(1., .16, .1) * 1.6 * smoothstep(.03, 0., edge);\n#include <opaque_fragment>');
    surface(s);
  };
  m.customProgramCacheKey = () => 'rise';return m;
}
/** Shared finishes. `build.at` is the height in metres up to which the part has materialised. */
export function finishes(build, back) {
  const grain = castBump();grain.repeat.set(2, 2);
  const std = (color, roughness, metalness, more = {}) => new THREE.MeshStandardMaterial({color, roughness, metalness, ...more});
  const lacquered = (color, roughness, metalness, more = {}) => new THREE.MeshPhysicalMaterial({color, roughness, metalness, clearcoat: 1, clearcoatRoughness: .03, ...more}), close = (GRAIN, GRAIN_DEEP) => ({defines: {STANDARD: '', GRAIN: GRAIN.toFixed(2), GRAIN_DEEP: GRAIN_DEEP.toFixed(2)}}), does = (name, value = '') => ({STANDARD: '', [name]: value});
  const F = {
    iron: std('#a3a6a6', .62, .5, {bumpMap: grain, bumpScale: 1.6}), // cast and forged steel, bare
    enamel: std('#565b60', .38, .25, {bumpMap: grain, bumpScale: .25}), // black-painted arms and beams
    spring: std('#3a3e43', .28, .2),
    alloy: std('#d3d6d8', .52, .55, {bumpMap: grain, bumpScale: 1.6}),
    steel: std('#c6c9cd', .28, 1),
    gear: std('#c4c8cc', .34, .72), // ground and oiled gear steel
    brass: std('#c9a75a', .34, .9),
    chrome: std('#e6e8ea', .1, 1),
    disc: std('#d0d3d5', .34, .72),
    zinc: std('#c8bd9c', .34, .8), // yellow chromate on bolts and brackets
    tube: std('#b3afa8', .4, .78), // aluminised exhaust pipe
    shield: std('#cfd1d1', .42, .72, {bumpMap: grain, bumpScale: .5}), // pressed heat shields
    tank: std('#8b8f93', .44, .55, {bumpMap: grain, bumpScale: .3}), // painted sheet steel
    rubber: std('#34373a', .78, 0),
    plastic: std('#dcd6c4', .5, 0),
    leather: std('#27282b', .5, 0, close(1.0, .05)),
    tyre: std('#26272a', .92, 0, {defines: does('TREAD')}),
    resin: std('#6c7073', .56, .04), // moulded boxes and ducts
    black: std('#202225', .5, 0, {side: THREE.DoubleSide}),
    signal: std('#b5121f', .4, 0), amber: lacquered('#e0560a', .30, .25, {emissive: '#ff7a10', emissiveIntensity: 0, defines: {STANDARD: '', PHYSICAL: '', PRISMS: '7.0'}}), redLens: lacquered('#9c0a14', .30, .25, {emissive: '#ff1a10', emissiveIntensity: 0, defines: {STANDARD: '', PHYSICAL: '', PRISMS: '7.0'}}),
    yellow: std('#e2b526', .42, 0), blue: std('#2b63b8', .42, 0), green: std('#2f8f58', .42, 0),
    lens: std('#0b0d0e', .05, 0, {transparent: true, opacity: .10, depthWrite: false, premultipliedAlpha: true, defines: {STANDARD: '', CLEAR: '', FLUTES: '15.0'}}), milk: std('#dcdcd8', .42, 0), reflector: std('#dfe3e5', .1, 1, {side: THREE.DoubleSide, defines: does('FLUTES', '26.0')}), bulb: std('#fffdf4', .2, 0, {emissive: '#fff0cf', emissiveIntensity: 0}),
    lining: std('#4a4540', .95, .05),
    // Interior: moulded pad and panels, seat cloth, carpet, roof lining, and what lights up on the dashboard.
    trim: std('#414346', .66, 0, close(1.3, .07)), panel: std('#484a4e', .64, 0, close(1.3, .07)), lining2: std('#74767a', .8, 0, close(1.3, .05)),
    fabric: std('#7f8288', .97, 0, {defines: does('WEAVE', '1.5')}), weave: std('#8f9298', .97, 0, {defines: does('WEAVE', '1.5')}), carpet: std('#3b3d41', 1, 0, {defines: does('PILE')}), mat: std('#43454a', 1, 0, {defines: does('PILE')}), ceiling: std('#a9aaab', .95, 0, close(1.3, .05)),
    dark: std('#0c0d0e', .5, 0, {side: THREE.DoubleSide}), mirror: std('#c4cacc', .02, 1, {defines: does('OUTSIDE')}), glow: std('#efe6d4', .5, 0, {emissive: '#ffe2b0', emissiveIntensity: 0}), screen: std('#7be0c4', .5, 0, {emissive: '#55e8c0', emissiveIntensity: .4}), needle: std('#f3efe4', .5, 0, {emissive: '#fff3dc', emissiveIntensity: .3}),
    wheel: std('#c9c4ba', .34, .78),
    // Bodywork: flakes under clear lacquer, and lightly tinted glass that shows the cabin behind its reflections.
    paint: lacquered('#5a0a20', .36, .62, {side: THREE.DoubleSide, defines: {STANDARD: '', PHYSICAL: '', FLAKES: '', OUTSIDE: ''}}),
    glass: std('#06100d', .02, 0, {envMapIntensity: .7, transparent: true, opacity: .24, depthWrite: false, premultipliedAlpha: true, defines: {STANDARD: '', CLEAR: '', OUTSIDE: ''}}),
    sunroof: lacquered('#0b0d0e', .4, .1, {defines: {STANDARD: '', PHYSICAL: '', OUTSIDE: ''}}),
  };
  for (const m of Object.values(F)) rising(m, build, back);
  return F;
}
/** set to a function while the line drawing is being traced: it is shown every piece as it is added */
export const trace = {seen: null};
/** Collects geometry per finish; `into` joins it to one mesh per finish. `part` names what is added after it,
 *  so the explorer can tell the pieces inside a mesh apart; everywhere else they stay joined. */
export class Kit {
  constructor() { this.bins = new Map();this.name = ''; }
  part(name) { this.name = name;return this; }
  add(finish, ...geometry) { const list = this.bins.get(finish) ?? this.bins.set(finish, []).get(finish);for (const g of geometry.flat()) { list.push([this.name, g]);trace.seen?.(finish, g); }return this; }
  /** [steel, rubber] pairs from bush() */
  bush(...args) { const [s, r] = bush(...args);return this.add('steel', s).add('rubber', r); }
  /** `origin` is where the parent sits, so shapes can be written in the coordinates of the whole corner */
  into(parent, origin = parent.position) {
    for (const [finish, list] of this.bins) {
      const names = [...new Set(list.map(x => x[0]))], ready = names.flatMap(n => list.filter(x => x[0] === n).map(([, g]) => [n, plain(g)])), pieces = [];
      for (const [n, g] of ready) { let p = pieces.at(-1);if (p?.name !== n) pieces.push(p = {name: n, points: 0, corners: 0});p.points += g.attributes.position.count;p.corners += g.index.count; }
      const g = mergeGeometries(ready.map(x => x[1])).translate(-origin.x, -origin.y, -origin.z);for (const [, x] of list) x.dispose();
      const m = new THREE.Mesh(g);m.userData.finish = finish;m.userData.pieces = pieces;parent.add(m);
    }
    this.bins.clear();this.name = '';return parent;
  }
}
