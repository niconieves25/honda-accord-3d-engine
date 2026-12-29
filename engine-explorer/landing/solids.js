// Solid parts on the page: asks the worker for them, puts them in place and moves them.
import * as THREE from 'three';
import workerCode from 'worker:solid-jobs';
import {AXLES, CRANK_H, CRANK_S, WHEEL_H} from './car-lines.js';
import {poseAxle} from './solid-corners.js';
import {finishes} from './solid.js';

const LOW = -.36, HIGH = .5; // metres: from the road to above the damper tops

export function buildSolids(onReady) {
  const root = new THREE.Group(), rise = {value: -9}, rollOff = {value: -9}, F = finishes(rise), W = finishes(rollOff);
  root.scale.setScalar(.001);root.visible = false;
  const corners = [], wheels = [], ready = {}, small = Math.min(innerWidth, innerHeight) < 700, Q = small ? 5 : 3.2;
  let hydraulics = null;
  const unpack = (nodes, set) => {
    const made = [], named = {};
    for (const n of nodes) {
      const g = new THREE.Group();g.position.fromArray(n.at);made.push(g);if (n.name) named[n.name] = g;if (n.parent >= 0) made[n.parent].add(g);
      for (const m of n.meshes) {
        const geo = new THREE.BufferGeometry();for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) geo.setAttribute(k, new THREE.BufferAttribute(m[k], s));geo.setIndex(new THREE.BufferAttribute(m.index, 1));
        const mesh = new THREE.Mesh(geo, set[m.finish]);mesh.name = m.finish;mesh.castShadow = mesh.receiveShadow = true;g.add(mesh);
      }
    }
    return {group: made[0], named};
  };
  const twin = src => { // same geometry, seen in the mirror
    const group = src.group.clone(true), named = {}, walk = (a, b) => { for (const [k, v] of Object.entries(src.named)) if (v === a) named[k] = b;a.children.forEach((c, i) => walk(c, b.children[i])); };walk(src.group, group);return {group, named};
  };
  const place = (part, axle, side) => { const g = new THREE.Group();g.position.set(axle - CRANK_S, WHEEL_H - CRANK_H, 0);g.scale.z = side;g.add(part.group);root.add(g);return part.named; };
  function arrive(id, nodes) {
    if (id === 'front' || id === 'rear') { const i = id === 'front' ? 0 : 1, a = unpack(nodes, F), b = twin(a);corners[i * 2] = place(a, AXLES[i], 1);corners[i * 2 + 1] = place(b, AXLES[i], -1); }
    if (id === 'wheel') { const a = unpack(nodes, W);for (let i = 0; i < 4; i++) wheels.push(place(i ? twin(a) : a, AXLES[i >> 1], i & 1 ? -1 : 1).wheel); }
    if (id === 'hydraulics') { hydraulics = unpack(nodes, F).group;root.add(hydraulics); }
    ready[id] = true;onReady?.(root);
  }
  let asked = false, failed = false;
  /** call early: the parts take a second or two to make */
  function ask() {
    if (asked) return;asked = true;
    const url = URL.createObjectURL(new Blob([workerCode], {type: 'text/javascript'})), w = new Worker(url), list = ['front', 'rear', 'wheel', 'hydraulics'];let left = list.length;
    w.onmessage = ({data}) => { arrive(data.id, data.nodes);if (!--left) { w.terminate();URL.revokeObjectURL(url); } };
    w.onerror = e => { failed = true;onReady?.(root);console.warn('Solid parts unavailable, keeping the drawing.', e.message);w.terminate(); };
    for (const id of list) w.postMessage({id, Q});
  }
  const lerp = (a, b, k) => a + (b - a) * k;
  /** s: {corners, wheels, hydraulics: 0..1 made; off: 0..1 wheel pulled away; bump(i), steer, roll} */
  function update(s) {
    const c = ready.front && ready.rear ? s.corners : 0, h = ready.hydraulics ? s.hydraulics : 0;
    root.visible = Math.max(c, s.wheels) > .001;if (!root.visible) return {corners: c, hydraulics: h};
    rise.value = c >= 1 ? 9 : lerp(LOW, HIGH, c);rollOff.value = s.wheels >= 1 ? 9 : lerp(LOW, .02, s.wheels);
    if (hydraulics) hydraulics.visible = h > .001;
    corners.forEach((n, i) => { const g = n.body.parent.parent;g.visible = c > .001;if (g.visible) poseAxle(i < 2, n, s.bump(i), s.steer * (i & 1 ? -1 : 1), s.roll); });
    wheels.forEach((w, i) => { w.visible = s.wheels > .001;w.position.z = 738 + s.off * 230;w.position.y = s.bump(i);w.rotation.z = s.roll; });
    return {corners: c, hydraulics: h};
  }
  return {root, ask, settled: () => !asked || failed || Object.keys(ready).length === 4, update, ready};
}
