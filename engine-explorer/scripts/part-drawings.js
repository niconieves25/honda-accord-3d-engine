// Runs in a browser for scripts/trace-parts.mjs: draws the outline of a part of our own 3D model as ink on nothing.
import * as THREE from 'three';
import {JOBS} from '../landing/solid-jobs.js';
import {AXLES, CRANK_H, CRANK_S, WHEEL_H} from '../landing/car-lines.js';
import {KING_Z} from '../landing/solid-drive.js';
import {buildEngine} from '../src/engine.js';

const Q = 2.4;
const mm = (...ids) => { const g = new THREE.Group();for (const id of ids) g.add(JOBS[id](Q));return g; };
const only = keep => { const e = buildEngine({});e.setExplode(0);e.update(40, {hidden: new Set(Object.keys(e.G).filter(id => !keep(id))), ghost: null, explode: 0, charge: false});for (const g of e.root.children) if (!g.userData.part) g.visible = false;return e.root; };
const MOVING = new Set(['crankshaft', 'crankFlange', 'pistons', 'rings', 'wristPins', 'rods', 'flywheel', 'intakeValves', 'exhaustValves', 'camshaft', 'intakeRockers', 'exhaustRockers', 'rockerShafts', 'timingBelt', 'camPulley', 'crankTimingPulley']);
/** what is drawn, and where the reader stands: azimuth 0 faces the timing end, -90 the car's nose */
const wholeCar = () => { const g = mm('body', 'lamps');for (let i = 0; i < 4; i++) { const w = JOBS.wheel(Q), p = new THREE.Group(), side = i & 1 ? -1 : 1;p.position.set(AXLES[i >> 1] - CRANK_S, WHEEL_H - CRANK_H, side * (KING_Z + 88));p.scale.z = side;p.add(w);g.add(p); } return g; };
const DRAWINGS = {
  car: {make: wholeCar, az: -90, el: 0},
  engine: {make: () => only(() => true), az: 0, el: 0},
  strokes: {make: () => only(id => MOVING.has(id)), az: 0, el: 0},
  box: {make: () => mm('gears'), az: 180, el: 0},
  drive: {make: () => mm('drive'), az: -90, el: 0, from: .58, to: 1},
  suspension: {make: () => mm('front'), az: -90, el: 0},
  steering: {make: () => mm('steering'), az: 90, el: 22},
  brakes: {make: () => mm('front'), az: 0, el: 0},
  fuel: {make: () => mm('exhaust', 'fuel'), az: 0, el: 89.9},
  cooling: {make: () => mm('cooling', 'climate'), az: -90, el: 0},
  electric: {make: () => mm('electric', 'lamps'), az: 0, el: 89.9},
  cabin: {make: () => mm('dash'), az: 90, el: 0},
  whole: {make: wholeCar, az: 0, el: 0},
};
window.partNames = Object.keys(DRAWINGS);
const INK = `varying vec2 at;uniform sampler2D seen;uniform vec2 px;uniform float deep;
  void main(){vec4 c=texture2D(seen,at);float e=0.;
    for(int i=0;i<8;i++){float a=float(i)*.7853982;vec4 q=texture2D(seen,at+vec2(cos(a),sin(a))*px);
      e=max(e,smoothstep(.35,.7,length(c.xyz-q.xyz)));e=max(e,smoothstep(.012,.03,abs(c.w-q.w)/deep));}
    gl_FragColor=vec4(0.,0.,0.,e);}`;
window.drawPart = async (name, size) => {
  const d = DRAWINGS[name], root = d.make(), scene = new THREE.Scene();scene.add(root);root.updateMatrixWorld(true);
  const box = new THREE.Box3();root.traverseVisible(m => { if (m.isMesh) { m.geometry.computeBoundingBox();if (!m.geometry.boundingBox.isEmpty()) box.expandByObject(m); } });
  const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), R = s.length() / 2, az = d.az * Math.PI / 180, el = d.el * Math.PI / 180;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, R * 4);cam.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(R * 2).add(c);cam.lookAt(c);cam.updateMatrixWorld();
  // tight frame around what is seen
  let w = 0, h = 0;const v = new THREE.Vector3();for (let i = 0; i < 8; i++) { v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(cam.matrixWorldInverse);w = Math.max(w, Math.abs(v.x));h = Math.max(h, Math.abs(v.y)); }
  w *= 1.02;h *= 1.02;const mid = ((d.from ?? 0) + (d.to ?? 1) - 1) * w;w *= (d.to ?? 1) - (d.from ?? 0); // a long part can be shown in close-up
  Object.assign(cam, {left: mid - w, right: mid + w, top: h, bottom: -h});cam.updateProjectionMatrix();
  const W = Math.round(w > h ? size : size * w / h), H = Math.round(w > h ? size * h / w : size), k = 2;
  const canvas = document.createElement('canvas');canvas.width = W;canvas.height = H;
  const gl = new THREE.WebGLRenderer({alpha: true, antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: false});gl.setSize(W * k, H * k, false);gl.setClearColor(0, 0);
  const seen = new THREE.WebGLRenderTarget(W * k, H * k, {type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter});
  const look = new THREE.ShaderMaterial({side: THREE.DoubleSide, vertexShader: 'varying vec3 n;varying float z;void main(){n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);z=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n;varying float z;void main(){vec3 q=normalize(n);gl_FragColor=vec4(gl_FrontFacing?q:-q,z);}'});
  scene.overrideMaterial = look;gl.setRenderTarget(seen);gl.clear();gl.render(scene, cam);gl.setRenderTarget(null);
  const ink = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({uniforms: {seen: {value: seen.texture}, px: {value: new THREE.Vector2(1.5 / (W * k), 1.5 / (H * k))}, deep: {value: R}}, vertexShader: 'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: INK, depthTest: false}));
  const flat = new THREE.Scene();flat.add(ink);gl.render(flat, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));
  const g = canvas.getContext('2d');g.imageSmoothingQuality = 'high';g.drawImage(gl.domElement, 0, 0, W, H);gl.dispose();
  return {W, H, url: canvas.toDataURL('image/webp', .5)};
};
