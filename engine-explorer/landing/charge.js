// What happens inside cylinder 1: air drifts in, is squeezed, burns, and is pushed out.
// The particles are a drawing of the four strokes, not a flow simulation.
import * as THREE from 'three';
import {ASSUMED, CYL, DECK, phase, piston, SPEC} from '../src/kin.js';

const COUNT = 520, Z = CYL[0].z;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a)));return t * t * (3 - 2 * t); };
// Light added over a transparent canvas must leave its alpha alone, or it prints as dark specks.
const ADD = {blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false, toneMapped: false};
const dot = (inner, outer) => {
  const c = document.createElement('canvas');c.width = c.height = 128;
  const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, inner);r.addColorStop(.35, outer);r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r;g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);t.colorSpace = THREE.SRGBColorSpace;return t;
};

export function buildCharge() {
  const root = new THREE.Group();root.scale.setScalar(.001);
  let seed = 7;const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bits = Array.from({length: COUNT}, () => ({r: Math.sqrt(rnd()) * (SPEC.bore / 2 - 4), a: rnd() * Math.PI * 2, u: rnd(), born: rnd(), side: rnd() < .5 ? -17 : 17, j: rnd() - .5, k: rnd() - .5}));
  const position = new Float32Array(COUNT * 3), color = new Float32Array(COUNT * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({size: .015, map: dot('rgba(255,255,255,.85)', 'rgba(255,255,255,.28)'), vertexColors: true, ...ADD}));
  points.frustumCulled = false;points.renderOrder = 6;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({map: dot('#fff3d0', 'rgba(255,120,30,.55)'), depthTest: false, ...ADD}));
  glow.renderOrder = 7;
  root.add(points, glow);
  // A port runs from the manifold face, past the valve head, into the bore.
  const port = side => new THREE.CatmullRomCurve3([[128, DECK + 46], [70, DECK + 38], [34, DECK + 24], [20, DECK + 4]].map(([x, y]) => new THREE.Vector3(side * x, y, 0)));
  const inlet = port(1), outlet = port(-1), v = new THREE.Vector3();
  const cool = new THREE.Color('#7cc0ff'), warm = new THREE.Color('#ffd9a0'), fire = new THREE.Color('#ff7a1c'), smoke = new THREE.Color('#b08a72'), tint = new THREE.Color();
  const light = new THREE.PointLight('#ff8a3a', 0, .7, 1.6);
  light.position.set(0, (DECK - 8) / 1000, (Z - 14) / 1000);

  /** th: crank degrees; on: 0..1 presence. Returns the strength of the flash. */
  function update(th, on) {
    root.visible = on > .01;
    if (!root.visible) { light.intensity = 0;return 0; }
    const ps = phase(1, th), crown = piston(0, th).s + ASSUMED.pistonCompressionHeight, height = DECK + 9 - crown;
    const intake = ps >= 360 && ps < 540, squeeze = smooth(560, 715, ps), burning = ps < 180, leaving = ps >= 180 && ps < 360;
    const flash = burning ? smooth(0, 9, ps) * (1 - smooth(20, 165, ps)) : 0;
    const q = intake ? (ps - 360) / 165 : leaving ? (ps - 185) / 165 : 0;
    for (let i = 0; i < COUNT; i++) {
      const b = bits[i], spin = b.a + th * .012 * (1 - b.r / 60);
      v.set(Math.cos(spin) * b.r, crown + 3 + b.u * Math.max(2, height - 5), Z - Math.abs(Math.sin(spin)) * b.r);
      let bright = 1;
      const path = intake ? inlet : leaving ? outlet : null;
      if (path) {
        const w = (q - b.born * .82) / .18; // <0 before its turn, 0..1 in the port, >1 after
        const along = intake ? w : 1 - w;
        if (intake ? w < 1 : w > 0) {
          const inPort = Math.min(1, Math.max(0, along));
          bright = along <= 0 ? 0 : Math.min(1, along * 5);
          const cx = v.x, cy = v.y, cz = v.z;
          path.getPoint(inPort, v);
          v.x += b.j * 16;v.y += b.k * 16;v.z = Z - 6 - Math.abs(b.j) * 18 + (b.side < 0 ? -8 : 0);
          const blend = smooth(.72, 1, inPort);
          v.set(v.x + (cx - v.x) * blend, v.y + (cy - v.y) * blend, v.z + (cz - v.z) * blend);
        }
      }
      v.toArray(position, i * 3);
      if (burning) tint.copy(smoke).lerp(fire, 1 - smooth(60, 175, ps)).multiplyScalar(.35 + 1.5 * flash);
      else if (leaving) tint.copy(smoke).multiplyScalar(.95);
      else tint.copy(cool).lerp(warm, squeeze).multiplyScalar(.9 + .5 * squeeze);
      tint.multiplyScalar(bright * on).toArray(color, i * 3);
    }
    geometry.attributes.position.needsUpdate = geometry.attributes.color.needsUpdate = true;
    glow.position.set(0, crown + height * .55, Z - 10);
    glow.scale.set(150 + 60 * flash, Math.max(46, height * 1.9), 1);
    glow.material.opacity = flash * on;
    light.intensity = flash * on * .34;
    return flash * on;
  }
  return {root, light, update};
}
