// A 1993 Accord sedan drawn as ink lines around the reconstructed engine.
// Overall length, width, height and wheelbase follow the published CB7 sedan envelope
// (4704 x 1704 x 1389 mm, 2720 mm wheelbase). Every contour between those figures is an
// illustration, drawn by eye. It is a silhouette for orientation, not a body reconstruction.
import * as THREE from 'three';
import {LineSegments2} from 'three/addons/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/addons/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';

// Car space: s runs from the front bumper to the rear, h is height above the road, z is
// the car's left. The transverse engine keeps its own axes: crank on z, exhaust side forward.
export const CRANK_S = 800, CRANK_H = 330;
export const AXLES = [925, 3645], WHEEL_H = 304, TRACK = 738;
/** the engine sits this far to the left of the car's centre, so the gearbox clears the right wheel (estimated) */
export const SIDE = 130;
export const ROAD_Y = -CRANK_H;
export const INK = new THREE.Color(0x15191c), PALE = new THREE.Color(0xe9dccd), DAY = new THREE.Color(0xd0d7d9), DEEP = new THREE.Color(0x221913);
/** Lines fade by colour, not transparency: where segments overlap, transparency would show beads. */
export function fade(m, k, night) { const ink = m.userData.ink ??= new THREE.Color();ink.copy(INK).lerp(PALE, night);m.color.copy(DAY).lerp(DEEP, night).lerp(ink, k);m.opacity = Math.min(1, k * 6); }
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => a + (b - a) * k;

/** monotone cubic through [x, y] points: no overshoot between the drawn stations */
function curve(points) {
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
const top = curve([[70, 690], [240, 762], [650, 868], [1240, 958], [1330, 992], [1700, 1215], [2020, 1348], [2480, 1389], [2960, 1362], [3260, 1285], [3700, 1078], [3830, 1046], [4300, 1030], [4600, 1008], [4660, 975]]);
const shoulder = curve([[70, 660], [240, 722], [650, 800], [1250, 872], [2400, 912], [3600, 948], [4300, 946], [4660, 925]]);
const width = curve([[0, 560], [70, 640], [200, 755], [450, 822], [1000, 846], [2400, 852], [3700, 846], [4300, 812], [4600, 735], [4704, 610]]);

/** the body skin: k = 0 centreline, .42 roof rail, .66 shoulder, 1 sill */
export function skin(s, k) {
  const ht = top(s), hs = shoulder(s), w = width(s), cabin = clamp((ht - hs - 90) / 330);
  const rail = mix(w * .84, 585, cabin), drop = mix(16, 42, cabin);
  const P = [[0, ht], [rail * .62, ht - drop * .22], [rail, ht - drop], [w * .985, hs], [w, hs - 175], [w * .985, 430], [w * .93, 225]];
  const K = [0, .24, .42, .66, .78, .9, 1];
  let i = 0;
  while (i < K.length - 2 && k > K[i + 1]) i++;
  const t = (k - K[i]) / (K[i + 1] - K[i]);
  return [mix(P[i][0], P[i + 1][0], t), mix(P[i][1], P[i + 1][1], t)];
}
const planFront = z => 235 * Math.pow(Math.abs(z) / 800, 3);
const noseAt = curve([[215, 70], [300, 28], [430, 4], [545, 0], [575, 34], [640, 46], [700, 74]]);
const tailAt = curve([[230, 90], [330, 30], [450, 4], [590, 0], [625, 40], [900, 62], [980, 88]]);

/** points on the nose and the tail, at height h and z from the centre */
export const nose = (z, h) => new THREE.Vector3(noseAt(h) + planFront(z) - CRANK_S, h - CRANK_H, z), tail = (z, h) => new THREE.Vector3(4704 - tailAt(h) - planFront(z) * .62 - CRANK_S, h - CRANK_H, z);
/** height of the bodywork seen from above at station s, z from the centre */
export function over(s, z) { let a = 0, b = .66;for (let i = 0; i < 24; i++) { const m = (a + b) / 2;if (skin(s, m)[0] < Math.abs(z)) a = m;else b = m; } return skin(s, a)[1]; }

export function buildCar() {
  const heavy = [], fine = [];
  const V = (s, h, z) => new THREE.Vector3(s - CRANK_S, h - CRANK_H, z);
  const stroke = (into, points) => { for (let i = 0; i < points.length - 1; i++) into.push(...points[i].toArray(), ...points[i + 1].toArray()); };
  const run = (f, a, b, n = 60) => Array.from({length: n + 1}, (_, i) => f(mix(a, b, i / n)));
  /** smooth line through [s, k] stations on the skin, mirrored to both sides */
  const onSkin = (into, stations, closed = false, n = 90) => {
    const c = new THREE.CatmullRomCurve3(stations.map(([s, k]) => new THREE.Vector3(s / 1000, k, 0)), closed, 'catmullrom', .35);
    const pts = c.getPoints(n);
    for (const side of [1, -1]) stroke(into, pts.map(p => { const [z, h] = skin(p.x * 1000, p.y); return V(p.x * 1000, h, z * side); }));
  };
  const both = (into, f, a, b, n) => { for (const side of [1, -1]) stroke(into, run(u => f(u, side), a, b, n)); };

  // silhouette and long lines
  stroke(heavy, run(s => V(s, top(s), 0), 74, 4650, 160));
  onSkin(heavy, [[1255, .43], [1500, .42], [2000, .42], [2600, .42], [3150, .42], [3500, .42], [3790, .43]]);
  onSkin(heavy, [[250, .66], [900, .66], [2000, .66], [3200, .66], [4560, .66]]);
  onSkin(fine, [[300, .8], [560, .8]]);onSkin(fine, [[1330, .8], [2300, .8], [3270, .8]]);onSkin(fine, [[4040, .8], [4520, .8]]);
  onSkin(heavy, [[1330, 1], [2300, 1], [3270, 1]]);
  // hood shut line, cowl, screens, deck lid
  onSkin(fine, [[210, .4], [600, .4], [1235, .42]]);
  for (const [s, into] of [[1250, heavy], [2015, heavy], [3235, fine], [3790, heavy], [2090, fine]]) {
    stroke(into, run(u => { const [z, h] = skin(s, Math.abs(u)); return V(s + (s < 2000 ? 1 : s > 3000 ? -1 : 0) * 40 * (u / .42) ** 2, h, Math.sign(u) * z); }, -.42, .42, 40));
  }
  stroke(fine, run(u => { const [z, h] = skin(4570, Math.abs(u)); return V(4570 - 30 * (u / .5) ** 2, h, Math.sign(u) * z); }, -.5, .5, 40));
  // side glass, pillars and doors
  onSkin(heavy, [[1500, .645], [1560, .6], [2075, .455], [2500, .45], [3010, .455], [3390, .56], [3480, .645], [3000, .645], [2300, .645], [1700, .645]], true, 200);
  onSkin(heavy, [[2405, .455], [2425, .645]], false, 10);onSkin(fine, [[2465, .455], [2485, .645]], false, 10);
  onSkin(fine, [[3150, .5], [3160, .645]], false, 10);
  onSkin(fine, [[1395, .66], [1370, .78], [1385, .97]], false, 24);
  onSkin(fine, [[2445, .66], [2450, .78], [2440, .97]], false, 24);
  onSkin(fine, [[3420, .66], [3370, .76], [3250, .86], [3190, .97]], false, 24);
  for (const s of [2300, 3260]) onSkin(fine, [[s, .69], [s + 120, .69], [s + 120, .712], [s, .712]], true, 30);
  // wheel arches
  for (const axle of AXLES) {
    both(heavy, (a, side) => V(axle + 356 * Math.cos(a), 300 + 356 * Math.sin(a), side * width(axle) * .992), -.16, Math.PI + .16, 60);
  }
  // nose: bumper, grille, lamps
  for (const [h, z, into] of [[560, 800, heavy], [700, 742, heavy], [470, 800, fine], [225, 740, heavy]]) stroke(into, run(u => nose(u, h), -z, z, 70));
  const plate = (into, f, z0, z1, h0, h1) => { stroke(into, run(z => f(z, h0), z0, z1, 20));stroke(into, run(z => f(z, h1), z0, z1, 20));for (const z of [z0, z1]) stroke(into, run(h => f(z, h), h0, h1, 6)); };
  plate(heavy, nose, -345, 345, 588, 676);for (const h of [617, 647]) stroke(fine, run(z => nose(z, h), -345, 345, 20));
  for (const s of [1, -1]) { plate(heavy, nose, s * 385, s * 735, 584, 684);plate(fine, nose, s * 520, s * 520, 584, 684);plate(fine, nose, s * 470, s * 700, 325, 400); }
  plate(fine, nose, -390, 390, 300, 400);
  both(heavy, (h, side) => nose(side * 800, h), 225, 560, 16);
  // tail
  for (const [h, z, into] of [[610, 790, heavy], [975, 640, heavy], [500, 790, fine], [235, 740, heavy]]) stroke(into, run(u => tail(u, h), -z, z, 70));
  for (const s of [1, -1]) { plate(heavy, tail, s * 370, s * 770, 745, 905);plate(fine, tail, s * 560, s * 560, 745, 905); }
  plate(fine, tail, -260, 260, 700, 860);
  both(heavy, (h, side) => tail(side * 790, h), 235, 610, 16);

  const root = new THREE.Group(), materials = [];
  const ink = (list, into) => {
    for (const [segments, linewidth, opacity] of list) {
      const material = new LineMaterial({color: INK, linewidth, transparent: true, opacity, depthWrite: false});
      material.userData.opacity = opacity;material.userData.width = linewidth;materials.push(material);
      into(new LineSegmentsGeometry().setPositions(segments), material);
    }
  };
  const lines = (geometry, material, parent) => { const m = new LineSegments2(geometry, material);m.frustumCulled = false;m.renderOrder = 20;parent.add(m); };
  ink([[heavy, 1.9, .95], [fine, 1.1, .6]], (g, m) => lines(g, m, root));

  // The four wheels are separate: they roll, steer and ride over bumps. Outside faces +z.
  const tyre = [], rim = [], at = (r, a, z) => new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), z);
  const ring = (into, r, z) => stroke(into, run(a => at(r, a, z), 0, Math.PI * 2, 72));
  // Smooth 15 inch alloy with a ring of slots and a sunken centre: 1993 EX catalogue, wheel disk, reference 6.
  ring(tyre, 304, 88);ring(rim, 304, -98);ring(rim, 203, 77);ring(rim, 190, 72);ring(rim, 70, 65);ring(rim, 33, 60);
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, c = [[142, -.1], [142, .1], [147, .14], [163, .14], [169, .11], [169, -.11], [163, -.14], [147, -.14]].map(([r, b]) => at(r, a + b, 68));stroke(rim, [...c, c[0]]); }
  for (let k = 0; k < 4; k++) stroke(rim, run(a => at(57.15, (k + .5) * Math.PI / 2, 66).add(at(10, a, 0)), 0, Math.PI * 2, 14));
  const wheels = [];
  for (const axle of AXLES) for (const side of [1, -1]) {
    const hub = new THREE.Group(), spin = new THREE.Group(), face = new THREE.Group();
    hub.position.copy(V(axle, WHEEL_H, side * TRACK));face.rotation.y = side < 0 ? Math.PI : 0;
    hub.add(spin);spin.add(face);root.add(hub);wheels.push({hub, spin, face, side, front: axle === AXLES[0], y: hub.position.y});
  }
  ink([[tyre, 1.9, .95], [rim, 1.1, .6]], (g, m) => { for (const w of wheels) lines(g, m, w.face); });
  root.scale.setScalar(.001);root.position.z = -SIDE / 1000;
  return {
    root, wheels,
    /** k: opacity, night: 0 ink on silver, 1 pale lines on the dark ground */
    set(k, night) { root.visible = k > .004;for (const m of materials) { fade(m, m.userData.opacity * k, night); } },
    setSize(w, h) { for (const m of materials) { m.resolution.set(w, h);m.linewidth = m.userData.width * Math.min(1, Math.max(.55, w / 1100)); } },
  };
}
