// Printed face of the gauges: drawn once on a canvas, lit from behind at night.
// Scales as on a US 1993 EX: 0 to 8 x1000 r/min, 0 to 130 mph with km/h inside, fuel and temperature in one dial.
import * as THREE from 'three';
import {CRANK_H, CRANK_S} from './car-lines.js';
import {FINAL, RATIOS} from './car-systems.js';
import {CLUSTER, NEEDLES, throat} from './solid-cabin.js';
import {rising} from './solid.js';

const D2R = Math.PI / 180, SWEEP = 135, REDLINE = 6.3;
export const MAX = {rpm: 8000, mph: 130};
/** needle angle in radians: 0 points up, positive to the left */
export const dialAngle = (id, value) => (SWEEP - 2 * SWEEP * Math.min(1, Math.max(0, value / MAX[id]))) * D2R;
/** road speed in third gear, from the gearing and a 304 mm wheel radius */
export const mphAt = (rpm, gear = 3) => rpm / RATIOS[gear - 1] / FINAL * 2 * Math.PI * .304 * 60 / 1609.34;

export function buildDials(rise) {
  const S = 5, c = document.createElement('canvas');c.width = CLUSTER.wide * S;c.height = CLUSTER.tall * S;
  const g = c.getContext('2d');g.scale(S, S);g.fillStyle = '#0b0c0d';g.fillRect(0, 0, CLUSTER.wide, CLUSTER.tall);
  const at = ([z, h]) => [CLUSTER.wide / 2 + CLUSTER.z - z, CLUSTER.tall / 2 + CLUSTER.h - h], font = (n, w = 600) => { g.font = `${w} ${n}px "IBM Plex Sans", "Helvetica Neue", Arial, sans-serif`;g.textAlign = 'center';g.textBaseline = 'middle'; };
  const tick = (x, y, a, r0, r1, w, color = '#f6efe2') => { g.strokeStyle = color;g.lineWidth = w;g.beginPath();g.moveTo(x - r0 * Math.sin(a), y - r0 * Math.cos(a));g.lineTo(x - r1 * Math.sin(a), y - r1 * Math.cos(a));g.stroke(); };
  const text = (s, x, y, n, color = '#f6efe2', w = 600) => { font(n, w);g.fillStyle = color;g.fillText(s, x, y); };
  const ring = (x, y, r) => { g.strokeStyle = '#34373a';g.lineWidth = 1.4;g.beginPath();g.arc(x, y, r, 0, 7);g.stroke(); };
  { const [x, y] = at(NEEDLES.rpm), r = 54;ring(x, y, r + 3);g.strokeStyle = '#e2202c';g.lineWidth = 3;g.beginPath();g.arc(x, y, r - 2, -Math.PI / 2 - dialAngle('rpm', REDLINE * 1000), -Math.PI / 2 - dialAngle('rpm', 8000));g.stroke();
    for (let i = 0; i <= 32; i++) { const a = dialAngle('rpm', i * 250), big = i % 4 === 0;tick(x, y, a, big ? r - 8 : r - 4.5, r, big ? 1.6 : .7, i * .25 > REDLINE ? '#ff4a50' : undefined);if (big) text(i / 4, x - (r - 16) * Math.sin(a), y - (r - 16) * Math.cos(a), 11, i / 4 > REDLINE ? '#ff5c60' : undefined); }text('x1000r/min', x, y + 30, 5.4, '#cfc7b8', 500);text('MAINTENANCE', x, y + 42, 3.6, '#8f8a80', 500);text('REQUIRED', x, y + 46.5, 3.6, '#8f8a80', 500); }
  { const [x, y] = at(NEEDLES.mph), r = 62;ring(x, y, r + 3);
    for (let i = 0; i <= 65; i++) { const a = dialAngle('mph', i * 2), big = i % 5 === 0;tick(x, y, a, big ? r - 7 : r - 4, r, big ? 1.6 : .6);if (big) text(i * 2, x - (r - 15) * Math.sin(a), y - (r - 14) * Math.cos(a), 9); }
    for (let i = 0; i <= 10; i++) { const a = dialAngle('mph', i * 20 / 1.609);text(i * 20, x - (r - 31) * Math.sin(a), y - (r - 31) * Math.cos(a), 4.6, '#b9b2a4', 500); }
    text('km/h', x, y + 31, 4.6, '#b9b2a4', 500);text('mph', x, y + 40, 7);text('UNLEADED FUEL ONLY', x, y + 51, 4, '#b9b2a4', 500);
    for (const [q, n, s] of [[-64, 40, '0 1 9 9 3 0'], [63, 26, '1 2 8']]) { g.fillStyle = '#e9e2d3';g.fillRect(x + q - n / 2, y + 55, n, 9);text(s, x + q, y + 59.8, 7, '#141516'); } }
  { const [xf, y] = at(NEEDLES.fuel), [xt] = at(NEEDLES.temp), mid = (xf + xt) / 2;ring(mid, y, 56);
    // two needles that point at each other, each on its own short arc
    for (const [x, q, low, high] of [[xf, -1, 'E', 'F'], [xt, 1, 'C', 'H']]) { for (let i = 0; i <= 4; i++) tick(x, y, q * (125 - 17.5 * i) * D2R, i % 2 ? 33 : 31, 37, i % 2 ? .8 : 1.6, low === 'C' && i === 4 || low === 'E' && i === 0 ? '#ff4a50' : undefined);text(high, x - q * 21, y - 27, 8);text(low, x - q * 21, y + 27, 8); }
    g.fillStyle = '#8f8a80';g.beginPath();g.moveTo(mid - 14, y + 31);g.lineTo(mid + 14, y + 31);g.lineTo(mid + 21, y + 48);g.quadraticCurveTo(mid, y + 57, mid - 21, y + 48);g.fill();g.strokeStyle = '#1a1b1c';g.lineWidth = 1;g.strokeRect(mid - 5, y + 34, 10, 16);g.strokeRect(mid - 3.4, y + 38, 6.8, 7); }
  g.fillStyle = '#1c3a2a';for (const s of [1, -1]) { const x = CLUSTER.wide / 2 + s * 62, y = 27;g.beginPath();g.moveTo(x + s * 7, y);g.lineTo(x, y - 5);g.lineTo(x, y - 2);g.lineTo(x - s * 6, y - 2);g.lineTo(x - s * 6, y + 2);g.lineTo(x, y + 2);g.lineTo(x, y + 5);g.fill(); }
  const map = new THREE.CanvasTexture(c);map.colorSpace = THREE.SRGBColorSpace;map.anisotropy = 8;
  // Trimmed to the opening of the hood, so no corner shows outside it.
  const lip = CLUSTER.h - 868, shape = new THREE.Shape(Array.from({length: 65}, (_, i) => { const [x, y] = throat(i / 64 * Math.PI);return new THREE.Vector2(Math.min(CLUSTER.wide / 2, Math.max(-CLUSTER.wide / 2, x)), Math.min(CLUSTER.tall / 2, y - lip)); }).concat(new THREE.Vector2(-CLUSTER.wide / 2, -CLUSTER.tall / 2), new THREE.Vector2(CLUSTER.wide / 2, -CLUSTER.tall / 2)));
  const face = new THREE.ShapeGeometry(shape), p = face.attributes.position, uv = face.attributes.uv;for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / CLUSTER.wide + .5, p.getY(i) / CLUSTER.tall + .5);
  const m = new THREE.Mesh(face.rotateY(Math.PI / 2), rising(new THREE.MeshStandardMaterial({map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: .1, roughness: .8, defines: {STANDARD: '', RECESS: ''}}), rise));
  m.position.set(CLUSTER.s + 6 - CRANK_S, CLUSTER.h - CRANK_H, CLUSTER.z);return m;
}
