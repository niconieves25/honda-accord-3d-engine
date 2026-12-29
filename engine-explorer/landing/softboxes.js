// Studio shared by the landing and the simple engine page: long softboxes against a dim room,
// so machined edges catch a line of light.
import * as THREE from 'three';

export function softboxes(renderer, scene) {
  const room = new THREE.Scene();room.background = new THREE.Color('#4c5156');
  const box = (w, h, at, power) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color().setScalar(power), side: THREE.DoubleSide}));m.position.set(...at);m.lookAt(0, 0, 0);room.add(m); };
  box(9, 5, [0, 9, 0], 5);box(1.4, 10, [-9, 3, 5], 8);box(1.2, 10, [9, 2, 4], 7);box(12, 1, [0, 1.5, 10], 3);box(5, 5, [6, 4, -9], 2.5);box(5, 5, [-7, 3, -8], 2.5);
  const pm = new THREE.PMREMGenerator(renderer);scene.environment = pm.fromScene(room, .015).texture;pm.dispose();
  const key = new THREE.DirectionalLight('#fff', 2.1);key.position.set(-1.2, 3, 1.9);key.castShadow = true;
  Object.assign(key.shadow.camera, {left: -.75, right: .75, top: .75, bottom: -.75, near: .5, far: 8});
  key.shadow.mapSize.set(2048, 2048);key.shadow.bias = -.0002;key.shadow.normalBias = .001;
  scene.add(key, key.target);
  return key;
}
