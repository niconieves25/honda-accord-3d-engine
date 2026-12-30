// The gear lever: rocks the 'gearLever' mesh of the car's solids (solids.box.lines.named.gearLever) about its ball.
// Works in the space of that mesh: millimetres, x to the rear, y up, z to the driver's side (left).
import * as THREE from 'three';
import {SIDE} from '../landing/car-lines.js';
const PIVOT = new THREE.Vector3(1985 - 800, 380 - 330, -SIDE), swing = new THREE.Quaternion(), arm = new THREE.Vector3(), pose = new THREE.Euler();
export const THROW = {fore: .17, side: .085}; // radians to each end; approximate, Honda gives no angles
/** the five-speed gate as [side, fore]: side 1 is towards the driver, fore 1 is towards the engine */
export const GATE = {n: [0, 0], 1: [1, 1], 2: [1, -1], 3: [0, 1], 4: [0, -1], 5: [-1, 1], r: [-1, -1]};
/** side and fore go from -1 to 1 */
export function setLever(mesh, side, fore) {
  mesh.quaternion.copy(swing.setFromEuler(pose.set(side * THROW.side, 0, fore * THROW.fore)));
  mesh.position.copy(PIVOT).sub(arm.copy(PIVOT).applyQuaternion(swing));
}
