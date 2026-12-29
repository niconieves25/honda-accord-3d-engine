// Browser side of export-readme-animation.mjs: poses the real explorer model
// for a loop position u in [0,1). Bundled on the fly, never published.
import * as THREE from 'three';
import {createStage} from '../src/stage.js';
import {VIEWS} from '../src/views.js';

const D2R = Math.PI / 180;
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
// 0 → 1 between a and b, holds, then 1 → 0 between c and d
const plateau = (u, a, b, c, d) => ease((u - a) / (b - a)) * (1 - ease((u - c) / (d - c)));
const canvas = document.getElementById('gl');
const st = createStage(canvas);
st.controls.enableDamping = false;
st.controls.enabled = false;
st.setTheme('light');
st.resize(innerWidth, innerHeight, devicePixelRatio, 'exterior');

window.drawFrame = (u, scene) => scene === 'cutaway' ? drawCutaway(u) : drawLoop(u);
function drawLoop(u) {
  // Whole 720° four-stroke cycles, so the last frame meets the first.
  const th = u * 720 * 3;
  const explode = plateau(u, .12, .38, .58, .86);
  const near = VIEWS.exterior.cam, far = VIEWS.exploded.cam;
  const mix = (a, b) => a + (b - a) * explode;
  const target = near.t.map((v, i) => mix(v, far.t[i]) * .001);
  const az = (near.az + u * 360) * D2R, el = mix(20, 20) * D2R, d = mix(1.38, 2.12);
  st.eng.setExplode(explode);
  st.eng.update(th, {iab: 0, explode, hidden: new Set(), ghost: new Set(), keepSystems: null, selected: null});
  st.camera.position.set(
    target[0] + d * Math.cos(el) * Math.sin(az),
    target[1] + d * Math.sin(el),
    target[2] + d * Math.cos(el) * Math.cos(az));
  st.camera.lookAt(new THREE.Vector3(...target));
  st.render();
}

// The explorer's own cutaway through cylinder 1, turning one four-stroke cycle.
function drawCutaway(u) {
  const {cam, cut, hidden} = VIEWS.cutaway;
  const az = (cam.az + 14 * Math.sin(u * 2 * Math.PI)) * D2R, el = cam.el * D2R, d = cam.d * .7;
  const target = [cam.t[0] * .001, .135, cam.t[2] * .001];
  st.setCut(cut * .001);
  st.eng.setExplode(0);
  st.eng.update(u * 720, {iab: 0, explode: 0, hidden: new Set(hidden), ghost: new Set(), keepSystems: null, selected: null});
  st.camera.position.set(
    target[0] + d * Math.cos(el) * Math.sin(az),
    target[1] + d * Math.sin(el),
    target[2] + d * Math.cos(el) * Math.cos(az));
  st.camera.lookAt(new THREE.Vector3(...target));
  st.render();
}
window.ready = true;
