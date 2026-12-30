// A 1993 Accord sedan drawn as ink lines around the reconstructed engine.
// The lines are traced from the solid body (scripts/trace-car.mjs), so the drawing and the painted car are the
// same car. The body also hides the lines behind it, as in a technical drawing, and gives the outer contour.
import * as THREE from 'three';
import {noseAt, skin, tailAt} from './body-shape.js';
import * as drawing from './car-drawing.js';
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
export const INK = new THREE.Color(0x15191c), PALE = new THREE.Color(0xe9dccd), DAY = new THREE.Color(0xe9ebe9), DEEP = new THREE.Color(0x221913); // DEEP follows the background of the part being shown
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

const SKIN = new Set(['paint', 'glass', 'black', 'lens', 'amber', 'redLens']), UNDER = /^(floor|core|liner|cowl|wipers)/;
export function buildCar() {
  const V = (s, h, z) => new THREE.Vector3(s - CRANK_S, h - CRANK_H, z);
  const stroke = (into, points) => { for (let i = 0; i < points.length - 1; i++) into.push(...points[i].toArray(), ...points[i + 1].toArray()); };
  const run = (f, a, b, n = 60) => Array.from({length: n + 1}, (_, i) => f(mix(a, b, i / n)));
  /** the traced lines as pairs of points */
  const read = text => { const d = new Int16Array(Uint8Array.from(atob(text), c => c.charCodeAt(0)).buffer), out = [];for (let i = 0; i < d.length;) { const n = d[i++];for (let k = 0; k < n - 1; k++) for (let j = 0; j < 6; j++) out.push(d[i + k * 3 + j] / 8);i += n * 3; } return out; };
  const heavy = read(drawing.heavy), fine = read(drawing.fine);

  const root = new THREE.Group(), materials = [];
  const ink = (list, into) => {
    for (const [segments, linewidth, opacity] of list) {
      const material = new LineMaterial({color: INK, linewidth, transparent: true, opacity, depthWrite: false});
      material.uniforms.shy = shy;material.uniforms.shyEdge = shyEdge;material.fragmentShader = SHY + material.fragmentShader.replace('gl_FragColor = vec4( diffuseColor.rgb, alpha );', 'gl_FragColor = vec4( diffuseColor.rgb, alpha * clearOfText() );');material.userData.opacity = opacity;material.userData.width = linewidth;materials.push(material);
      into(new LineSegmentsGeometry().setPositions(segments), material);
    }
  };
  const lines = (geometry, material, parent) => { const m = new LineSegments2(geometry, material);m.frustumCulled = false;m.renderOrder = 23.6;parent.add(m); };
  ink([[heavy, 1.5, .9], [fine, 1, .55]], (g, m) => lines(g, m, root));
  // The body itself, unseen. Two passes over the same metal: one only marks where it is, so it hides the lines
  // behind; the other is a hair wider and drawn only outside that mark. What is left is the contour of the car.
  const shell = new THREE.Group();root.add(shell);
  const pass = (width, push, more) => new THREE.ShaderMaterial({transparent: true, side: THREE.DoubleSide, uniforms: {ink: {value: new THREE.Color(INK)}, alpha: {value: 1}, wide: {value: width}, push: {value: push}, size: {value: new THREE.Vector2(1, 1)}, shy, shyEdge},
    vertexShader: `uniform float wide, push;uniform vec2 size;
      void main() {
        vec4 at = modelViewMatrix * vec4(position, 1.);at.xyz += normalize(at.xyz) * push;gl_Position = projectionMatrix * at;
        vec2 d = normalize(normalMatrix * normal).xy;float l = length(d);if (l > .0001) gl_Position.xy += d / l * wide * 2. / size * gl_Position.w;
      }`,
    fragmentShader: SHY + `uniform vec3 ink;uniform float alpha;void main() { gl_FragColor = vec4(ink, alpha * clearOfText());\n#include <colorspace_fragment>\n}`, ...more});
  const ours = {stencilWrite: true, stencilRef: 2, stencilFuncMask: 2, stencilWriteMask: 2};
  const mask = pass(0, .014, {...ours, colorWrite: false, stencilZPass: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp}), contour = pass(1.7, .02, {...ours, depthWrite: false, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp});
  // The door mirrors stand in front of the car, where the mark above would swallow their contour: they get their own.
  const mirror = pass(1.5, 0, {depthWrite: false, side: THREE.BackSide});mirror.uniforms = contour.uniforms;
  Object.assign(contour, {color: contour.uniforms.ink.value});contour.userData = {opacity: .95, width: 1.7};
  /** takes over the shape of finished body parts */
  const wear = group => group.traverse(m => {
    if (!m.isMesh || !SKIN.has(m.name) || UNDER.test(m.parent.name)) return;
    const {position, normal} = m.geometry.attributes, g = new THREE.BufferGeometry().setAttribute('position', position).setAttribute('normal', normal), all = m.geometry.index.array;g.setIndex(new THREE.BufferAttribute(all.subarray(m.geometry.userData.near), 1));
    [mask, contour].forEach((material, i) => { const q = new THREE.Mesh(g, material);q.renderOrder = 23.4 + i * .1;shell.add(q); });
    if (m.name === 'paint' && m.parent.name.startsWith('doorF')) { const q = new THREE.Mesh(g, mirror);q.renderOrder = 23.6;shell.add(q); }
  });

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
  ink([[tyre, 1.6, .92], [rim, 1, .55]], (g, m) => { for (const w of wheels) lines(g, m, w.face); });
  // A near wheel hides the far one, and its tread has a contour too.
  const drum = new THREE.CylinderGeometry(303, 303, 172, 72).rotateX(Math.PI / 2).translate(0, 0, -8);
  for (const w of wheels) [mask, contour].forEach((material, i) => { const q = new THREE.Mesh(drum, material);q.renderOrder = 23.4 + i * .1;w.face.add(q); });
  root.scale.setScalar(.001);root.position.z = -SIDE / 1000;
  return {
    root, wheels, wear,
    /** k: opacity, night: 0 ink on silver, 1 pale lines on the dark ground */
    set(k, night) { root.visible = k > .004;for (const m of materials) { fade(m, m.userData.opacity * k, night); }fade(contour, contour.userData.opacity * k, night);contour.uniforms.alpha.value = contour.opacity; },
    keepClear(w, h, ratio, strength, beside) { shy.value.set(w * ratio, h * ratio, strength, beside);shyEdge.value = 64 * ratio; },
    setSize(w, h) { for (const m of materials) { m.resolution.set(w, h);m.linewidth = m.userData.width * Math.min(1, Math.max(.55, w / 1100)); }contour.uniforms.size.value.set(w, h);contour.uniforms.wide.value = contour.userData.width * Math.min(1, Math.max(.6, w / 1100)); },
  };
}
