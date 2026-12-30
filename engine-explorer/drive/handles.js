// What the driver touches, taken out of the finished parts so it can move: pedals, gear lever and its boot.
// The parts arrive as whole meshes; each control is cut from its mesh by piece name and place, and hung on its own hinge.
// The ignition key and its lock are the only things made here.
import * as THREE from 'three';
import {CRANK_H, CRANK_S} from '../landing/car-lines.js';

const V = (s, h, z) => new THREE.Vector3(s - CRANK_S, h - CRANK_H, z);

/** moves the triangles that `want(centre, piece)` picks out of `mesh` into a new mesh with the given finish */
export function take(mesh, want, material = mesh.material) {
  const g = mesh.geometry, index = g.index.array, at = g.attributes.position, near = g.userData.near ?? index.length, pieces = g.userData.pieces ?? [['', 0, near]], out = [], kept = [], c = new THREE.Vector3(), p = new THREE.Vector3(), spans = [];
  for (const [name, first, count, ...box] of pieces) {
    const from = kept.length;
    for (let i = first; i < first + count; i += 3) {
      c.set(0, 0, 0);for (let j = 0; j < 3; j++) c.add(p.fromBufferAttribute(at, index[i + j]));
      (want(c.divideScalar(3), name) ? out : kept).push(index[i], index[i + 1], index[i + 2]);
    }
    spans.push([name, from, kept.length - from, ...box]);
  }
  if (!out.length) return null;
  const used = new Map(), order = [], idx = out.map(i => { if (!used.has(i)) { used.set(i, order.length);order.push(i); }return used.get(i); }), ng = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) { const v = new Float32Array(order.length * a.itemSize);order.forEach((o, n) => { for (let q = 0; q < a.itemSize; q++) v[n * a.itemSize + q] = a.array[o * a.itemSize + q]; });ng.setAttribute(k, new THREE.BufferAttribute(v, a.itemSize)); }
  ng.setIndex(idx);
  g.setIndex(new THREE.BufferAttribute(Uint32Array.from(kept), 1));g.userData.near = kept.length;g.userData.pieces = spans;g.setDrawRange(0, kept.length);mesh.visible = kept.length > 0;
  const m = new THREE.Mesh(ng, material);m.name = mesh.name;m.castShadow = mesh.castShadow;m.receiveShadow = true;mesh.parent.add(m);return m;
}
/** hangs meshes that share a parent on a hinge at `at` (parent coordinates) */
export function hinge(name, at, meshes) {
  const list = meshes.filter(Boolean), g = new THREE.Group();g.name = name;g.position.copy(at);if (list.length) list[0].parent.add(g);
  for (const m of list) { m.geometry.translate(-at.x, -at.y, -at.z);g.add(m); }return g;
}
const meshesOf = group => { const l = [];group.traverse(m => { if (m.isMesh) l.push(m); });return l; };

/** clutch and gas from the dashboard, brake from the hydraulics; `mine` gives the finish a control keeps while the car is glass */
export function pedalsFrom(dash, mine) {
  const own = meshesOf(dash).filter(m => m.geometry.userData.pieces?.some(p => p[0] === 'pedals'));
  const cut = (lo, hi) => own.map(m => take(m, (c, n) => n === 'pedals' && c.z > lo && c.z < hi && !(c.z > 560), mine(m.name)));
  return {clutch: hinge('clutchPedal', V(1452, 830, 492), cut(400, 560)), gas: hinge('gasPedal', V(1440, 700, 262), cut(150, 330))};
}
export function brakeFrom(hydraulics, mine) {
  const list = meshesOf(hydraulics).filter(m => m.geometry.userData.pieces?.some(p => p[0] === 'brakePedal')).map(m => take(m, (c, n) => n === 'brakePedal', mine(m.name)));
  return hinge('brakePedal', V(1445, 845, 394), list);
}
/** gear lever on its ball, and the leather boot that follows it */
export const LEVER = V(1985, 380, 0);
export function leverFrom(lines, mine) { return hinge('lever', LEVER, meshesOf(lines.gearLever).filter(m => m.name === 'chrome' || m.name === 'black').map(m => take(m, () => true, mine(m.name)))); }
export function bootFrom(dash, mine) {
  const boot = meshesOf(dash).filter(m => m.geometry.userData.pieces?.some(p => p[0] === 'gearBoot')).map(m => take(m, (c, n) => n === 'gearBoot', mine(m.name))).filter(Boolean);
  for (const m of boot) m.userData.rest = m.geometry.attributes.position.array.slice();
  const lo = 442 - CRANK_H, hi = 596 - CRANK_H;let was = '';
  return (dx, dz) => {
    const key = dx.toFixed(1) + dz.toFixed(1);if (key === was) return;was = key;
    for (const m of boot) { const a = m.geometry.attributes.position, r = m.userData.rest;for (let i = 0; i < a.count; i++) { const t = Math.min(1.1, Math.max(0, (r[i * 3 + 1] - lo) / (hi - lo))) ** 1.5;a.array[i * 3] = r[i * 3] + dx * t;a.array[i * 3 + 2] = r[i * 3 + 2] + dz * t; }a.needsUpdate = true; }
  };
}

/** ignition lock on the right of the column cover, with the key in it. Local axes: x right, y up, z towards the driver */
export function buildKey(column, reach, finish) {
  const root = new THREE.Group(), key = new THREE.Group(), add = (to, g, m) => { const q = new THREE.Mesh(g, m);q.castShadow = q.receiveShadow = true;to.add(q);return q; };
  root.position.set(66, -8, reach - 104);root.rotation.y = .62; // turned towards the driver
  add(root, new THREE.CylinderGeometry(19, 23, 40, 40).rotateX(Math.PI / 2).translate(0, 0, -4), finish('black'));
  add(root, new THREE.TorusGeometry(15.5, 2.2, 12, 40).translate(0, 0, 16), finish('chrome'));
  add(key, new THREE.CylinderGeometry(13.5, 13.5, 5, 40).rotateX(Math.PI / 2).translate(0, 0, 15), finish('steel'));
  add(key, new THREE.BoxGeometry(2.6, 9, 22).translate(0, 0, 25), finish('chrome'));
  const head = new THREE.Shape();head.moveTo(-11, 0);head.bezierCurveTo(-17, 8, -15, 27, 0, 28);head.bezierCurveTo(15, 27, 17, 8, 11, 0);head.closePath();
  const eye = new THREE.Path();eye.absarc(0, 20, 3.6, 0, Math.PI * 2, true);head.holes.push(eye);
  add(key, new THREE.ExtrudeGeometry(head, {depth: 5, bevelEnabled: true, bevelSize: 1.4, bevelThickness: 1.4, bevelSegments: 3, curveSegments: 20}).translate(0, 0, -2.5).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, 0, 34), finish('black'));
  root.add(key);column.add(root);return {root, key};
}
