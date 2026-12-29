// The explorer keeps every piece separate so it can be picked. The scroll story never picks,
// so pieces that do not move against their parent are joined, which cuts draw calls roughly
// tenfold. Moving meshes are found by posing the engine and watching what changes.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function lighten(engine) {
  const meshes = [];
  engine.root.traverse(m => { if (m.isMesh) meshes.push(m); });
  const pose = m => { m.updateMatrix();return m.matrix.elements.map(x => x.toFixed(5)).join() + m.visible + m.geometry.uuid + m.geometry.attributes.position.version; };
  engine.update(0, {charge: false});
  const rest = meshes.map(pose), moving = new Set();
  for (const th of [61, 200, 415, 655]) {
    engine.update(th, {charge: false, iab: th > 300 ? 1 : 0});
    meshes.forEach((m, i) => { if (pose(m) !== rest[i]) moving.add(m); });
  }
  engine.update(0, {charge: false});
  const batches = new Map();
  for (const m of meshes) {
    if (moving.has(m) || m.children.length || m.userData.fx || m.isInstancedMesh || !m.visible || Array.isArray(m.material) || m.material.transparent) continue;
    const key = `${m.parent.uuid}|${m.material.uuid}|${m.castShadow}`;
    (batches.get(key) ?? batches.set(key, []).get(key)).push(m);
  }
  for (const list of batches.values()) {
    if (list.length < 2) continue;
    const parts = list.map(m => {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
      g.morphAttributes = {};
      return g.applyMatrix4(m.matrix);
    });
    const geometry = mergeGeometries(parts);
    if (!geometry) continue;
    const joined = new THREE.Mesh(geometry, list[0].material);
    Object.assign(joined.userData, {part: list[0].userData.part, mat0: list[0].userData.mat0});
    joined.castShadow = list[0].castShadow;joined.receiveShadow = true;
    list[0].parent.add(joined);
    for (const m of list) m.removeFromParent();
  }
}
