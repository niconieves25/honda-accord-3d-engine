// A 1993 Accord sedan drawn as ink lines around the reconstructed engine.
// The contours come from body-shape.js, which follows Honda's dimensioned four-view drawing.
import * as THREE from 'three';
import {bonnetFront, bonnetRear, crease, edgeH, flank, lid, noseAt, roof, screen, sideZ, skin, tailAt, top} from './body-shape.js';
export {skin};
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
// The drawing stays clear of the words: it fades out beside the copy, under the header and behind the list
// of parts, while the metal stays whole. shy: screen size in device pixels, strength, how far the copy is
// to the side (0 centred, 1 beside, -1 below on tall screens). shyEdge: header height in device pixels.
const shy = {value: new THREE.Vector4(1, 1, 0, 0)}, shyEdge = {value: 64};
const SHY = `uniform vec4 shy;uniform float shyEdge;
float clearOfText() {
  vec2 q = gl_FragCoord.xy / shy.xy;float top = shy.y - gl_FragCoord.y, k = smoothstep(shyEdge, shyEdge * 1.9, top);
  if (shy.w < 0.) k *= smoothstep(.4, .5, q.y);
  else k *= mix(smoothstep(.12, .24, q.y), smoothstep(.33, .45, q.x) * (1. - smoothstep(.82, .89, q.x)), shy.w);
  return mix(1., k, shy.z);
}
`;
/** Lines fade by colour, not transparency: where segments overlap, transparency would show beads. */
export function fade(m, k, night) { const ink = m.userData.ink ??= new THREE.Color();ink.copy(INK).lerp(PALE, night);m.color.copy(DAY).lerp(DEEP, night).lerp(ink, k);m.opacity = Math.min(1, k * 6); }
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, k) => a + (b - a) * k;

/** points on the nose and the tail, at height h and z from the centre */
const place = ([s, h, z]) => new THREE.Vector3(s - CRANK_S, h - CRANK_H, z);
export const nose = (z, h) => place(noseAt(z, h)), tail = (z, h) => place(tailAt(z, h));
/** height of the bodywork seen from above at station s, z from the centre */
export function over(s, z) { let a = 0, b = .66;for (let i = 0; i < 24; i++) { const m = (a + b) / 2;if (skin(s, m)[0] < Math.abs(z)) a = m;else b = m; } return skin(s, a)[1]; }

export function buildCar() {
  const heavy = [], fine = [];
  const V = (s, h, z) => new THREE.Vector3(s - CRANK_S, h - CRANK_H, z);
  const stroke = (into, points) => { for (let i = 0; i < points.length - 1; i++) into.push(...points[i].toArray(), ...points[i + 1].toArray()); };
  const run = (f, a, b, n = 60) => Array.from({length: n + 1}, (_, i) => f(mix(a, b, i / n)));
  const both = (into, f, a, b, n) => { for (const side of [1, -1]) stroke(into, run(x => f(x, side), a, b, n)); };
  const sides = (into, points) => { for (const side of [1, -1]) stroke(into, points.map(([s, h, z]) => V(s, h, z * side))); };
  /** smooth line through [s, h] stations on the flank, mirrored to both sides */
  const onSide = (into, stations, closed = false, n = 90) => { const c = new THREE.CatmullRomCurve3(stations.map(([s, h]) => new THREE.Vector3(s, h, 0)), closed, 'catmullrom', .35);sides(into, c.getPoints(n).map(p => [p.x, p.y, flank(p.x, p.y)])); };
  const along = (into, h, a, b, n = 90) => sides(into, run(s => [s, h(s), flank(s, h(s))], a, b, n));

  // silhouette, belt, pressed line and sill
  stroke(heavy, run(s => V(s, top(s), 0), 108, 4612, 170));
  along(heavy, s => edgeH(s) - .1, 262, 4540, 140);along(fine, crease, 400, 4440, 120);along(heavy, () => 277, 1303, 3267, 40);along(fine, () => 196, 1310, 3262, 40);
  for (const h of [500, 578]) along(fine, () => h, 1300, 3300, 50);
  // bonnet, screens, roof, boot lid
  stroke(fine, run(z => V(bonnetFront(z), lid(bonnetFront(z), z), z), -712, 712, 50));stroke(fine, run(z => V(bonnetRear(z), lid(bonnetRear(z), z), z), -722, 722, 50));
  sides(fine, run(s => { const z = mix(390, 596, (s - 178) / 1062);return [s, lid(s, z), z]; }, 200, 1180, 40));
  for (const w of ['front', 'rear']) { for (const v of [0, 1]) stroke(heavy, run(u => V(...screen(w, u, v)), -1, 1, 50));sides(heavy, run(v => screen(w, 1, v), 0, 1, 30)); }
  sides(heavy, run(v => roof(1, v), 0, 1, 40));
  stroke(fine, run(z => V(tailAt(z, 940)[0], 940, z * .86), -760, 760, 50));
  // side windows, pillars and doors
  onSide(heavy, [[1548, 868], [1800, 1038], [2195, 1296], [2671, 1328], [3244, 1322], [3530, 1066], [3556, 990], [3516, 920], [2550, 892]], true, 220);
  for (const [a, b] of [[[2502, 888], [2606, 1326]], [[2631, 890], [2696, 1328]], [[3192, 906], [3192, 1322]]]) onSide(fine, [a, b], false, 16);
  onSide(fine, [[1470, 856], [1440, 757], [1432, 590], [1458, 277]], false, 40);onSide(fine, [[2568, 882], [2556, 820], [2534, 600], [2530, 277]], false, 40);onSide(fine, [[3497, 910], [3497, 700], [3400, 620], [3300, 508], [3249, 350], [3246, 277]], false, 40);
  for (const s of [2282, 3236]) onSide(fine, [[s, 726], [s + 165, 726], [s + 165, 790], [s, 790]], true, 40);
  // wheel arches
  for (const axle of AXLES) both(heavy, (a, side) => { const s = axle + 378 * Math.cos(a), h = 304 + 378 * Math.sin(a);return V(s, h, side * sideZ(s, h)); }, -.08, Math.PI + .08, 60);
  // nose: bumper, grille, lamps
  for (const [h, z, into] of [[571, 835, heavy], [520, 832, fine], [283, 829, heavy]]) stroke(into, run(u => nose(u, h), -z, z, 90));
  const plate = (into, f, z0, z1, h0, h1) => { stroke(into, run(z => f(z, h0), z0, z1, 20));stroke(into, run(z => f(z, h1), z0, z1, 20));for (const z of [z0, z1]) stroke(into, run(h => f(z, h), h0, h1, 6)); };
  plate(heavy, nose, -322, 322, 580, 644);for (const h of [602, 622]) stroke(fine, run(z => nose(z, h), -300, 300, 20));
  for (const s of [1, -1]) { plate(heavy, nose, s * 334, s * 790, 578, 662);plate(fine, nose, s * 690, s * 690, 578, 662);plate(fine, nose, s * 490, s * 700, 322, 432); }
  plate(fine, nose, -480, 480, 322, 432);
  // tail
  for (const [h, z, into] of [[614, 843, heavy], [520, 841, fine], [283, 838, heavy], [940, 790, heavy]]) stroke(into, run(u => tail(u, h), -z, z, 90));
  for (const s of [1, -1]) { plate(heavy, tail, s * 306, s * 786, 684, 846);plate(fine, tail, s * 560, s * 560, 684, 846); }
  plate(fine, tail, -260, 260, 700, 840);

  const root = new THREE.Group(), materials = [];
  const ink = (list, into) => {
    for (const [segments, linewidth, opacity] of list) {
      const material = new LineMaterial({color: INK, linewidth, transparent: true, opacity, depthWrite: false});
      material.uniforms.shy = shy;material.uniforms.shyEdge = shyEdge;material.fragmentShader = SHY + material.fragmentShader.replace('gl_FragColor = vec4( diffuseColor.rgb, alpha );', 'gl_FragColor = vec4( diffuseColor.rgb, alpha * clearOfText() );');material.userData.opacity = opacity;material.userData.width = linewidth;materials.push(material);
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
    keepClear(w, h, ratio, strength, beside) { shy.value.set(w * ratio, h * ratio, strength, beside);shyEdge.value = 64 * ratio; },
    setSize(w, h) { for (const m of materials) { m.resolution.set(w, h);m.linewidth = m.userData.width * Math.min(1, Math.max(.55, w / 1100)); } },
  };
}
