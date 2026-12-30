// The ignition lock on the right of the steering column, and its key. Honda gives no dimensions: sizes are approximate.
import * as THREE from 'three';
const HUB = new THREE.Vector3(1945 - 800, 905 - 330, 370), LOW = new THREE.Vector3(1300 - 800, 520 - 330, 345);
export function buildKey() {
  const root = new THREE.Group(), spin = new THREE.Group(), up = HUB.clone().sub(LOW).normalize();
  const at = HUB.clone().addScaledVector(up, -92).add(new THREE.Vector3(0, -6, -66));
  const metal = (color, metalness, roughness) => new THREE.MeshStandardMaterial({color, metalness, roughness}), steel = metal('#c9ced2', 1, .28), black = metal('#17191b', 0, .55), ring = metal('#8d9499', 1, .35);
  const part = (g, m, into) => { const q = new THREE.Mesh(g, m);q.castShadow = q.receiveShadow = true;into.add(q);return q; };
  const turned = (list, n = 48) => new THREE.LatheGeometry(list.map(([r, y]) => new THREE.Vector2(r, y)), n).rotateX(Math.PI / 2);
  part(turned([[0, -46], [21, -46], [21, 0], [19, 3], [15, 3]]), black, root);part(turned([[15, 0], [15, 5], [11, 5], [11, 1], [0, 1]]), ring, root);
  part(new THREE.BoxGeometry(2.4, 9, 20).translate(0, 0, 9), steel, spin);
  // The head: a rounded plate in black plastic with a hole for the ring.
  const s = new THREE.Shape();s.moveTo(-8, 16);s.lineTo(8, 16);s.bezierCurveTo(22, 20, 21, 47, 0, 48);s.bezierCurveTo(-21, 47, -22, 20, -8, 16);const hole = new THREE.Path();hole.absarc(0, 40, 4, 0, Math.PI * 2);s.holes.push(hole);
  part(new THREE.ExtrudeGeometry(s, {depth: 5, bevelEnabled: true, bevelSize: 1.4, bevelThickness: 1.4, bevelSegments: 3, curveSegments: 24}).translate(0, 0, -2.5).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), steel, spin);
  for (const m of spin.children) m.material.side = THREE.DoubleSide;
  const loop = part(new THREE.TorusGeometry(13, 1.1, 10, 48), steel, spin);loop.position.set(0, -10, 41);loop.rotation.set(0, Math.PI / 2, 0);
  // a small tag in the car's own colour, hanging from the ring whichever way the key is turned
  const tag = new THREE.Shape();tag.moveTo(-6, 0);tag.lineTo(6, 0);tag.quadraticCurveTo(9, -14, 8, -30);tag.quadraticCurveTo(0, -37, -8, -30);tag.quadraticCurveTo(-9, -14, -6, 0);
  const leather = new THREE.MeshStandardMaterial({color: '#7a1026', roughness: .62, metalness: 0, side: THREE.DoubleSide}), fob = part(new THREE.ExtrudeGeometry(tag, {depth: 2.6, bevelEnabled: true, bevelSize: .9, bevelThickness: .9, bevelSegments: 2, curveSegments: 16}).translate(0, 2, -1.3), leather, root);
  const tip = new THREE.Vector3(), lean = new THREE.Quaternion();
  spin.position.z = 1;root.add(spin);root.position.copy(at).add(new THREE.Vector3(0, 0, -SIDE_Z));
  root.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), up.clone().add(new THREE.Vector3(0, .1, -.35)).normalize());
  return {root, at: at.clone().addScaledVector(up, 34), /** 0 off, .45 dash on, 1 starting */ set(k) {
    spin.rotation.z = -k * 1.9;tip.set(0, -23, 44).applyAxisAngle(AXLE, spin.rotation.z);tip.z += 1;fob.position.copy(tip);
    fob.quaternion.copy(lean.copy(root.quaternion).invert());fob.rotateY(.5 - k * .3);
  }};
}
const AXLE = new THREE.Vector3(0, 0, 1);
const SIDE_Z = 130;
