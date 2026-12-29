// Writes landing/car-drawing.js: the car's line drawing, traced from the solid body so both have the same shape.
// Every line is the outline of a panel, window, lamp or moulding that landing/solid-body.js and solid-electric.js build.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as THREE from 'three';
import {trace} from '../landing/solid.js';
import {buildBody} from '../landing/solid-body.js';
import {buildLamps} from '../landing/solid-electric.js';

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../landing/car-drawing.js');
const lines = {heavy: [], fine: []}, count = {};
/** which pieces are worth a line, by panel group and finish; n is the piece's place among its kind */
function weight(group, finish, n) {
  if (group === 'lamps') return ['lens', 'amber', 'redLens'].includes(finish) ? 'heavy' : null;
  if (/^(floor|core|liner|cowl|wipers)/.test(group)) return null;
  if (finish === 'glass') return group === 'roof' ? null : 'heavy';
  if (finish === 'paint') return /^door/.test(group) && n > 0 || /^fender/.test(group) && n > 0 || group === 'boot' && n === 1 || /^side/.test(group) && n > 1 ? 'fine' : 'heavy';
  if (finish === 'black') return /^bumper/.test(group) && n === 0 || group === 'grille' && n === 0 ? 'fine' : null;
  return null;
}
/** joins loose segments into long lines and drops points that lie on a straight run */
function chain(rim, tolerance, shortest = 24) {
  const key = p => p.toArray().map(x => Math.round(x * 20)).join(), at = new Map(), used = new Set(), found = [];
  const ends = [];for (let i = 0; i < rim.length; i += 2) { if (rim[i].distanceTo(rim[i + 1]) < .05) continue;const e = [rim[i], rim[i + 1]];ends.push(e);for (const p of e) (at.get(key(p)) ?? at.set(key(p), []).get(key(p))).push(e); }
  for (const e of ends) {
    if (used.has(e)) continue;used.add(e);const l = [...e];
    for (const forward of [true, false]) for (;;) { const p = forward ? l.at(-1) : l[0], next = at.get(key(p)).find(q => !used.has(q));if (!next) break;used.add(next);const q = key(next[0]) === key(p) ? next[1] : next[0];forward ? l.push(q) : l.unshift(q); }
    found.push(l);
  }
  const thin = l => { if (l.length < 3) return l;const a = l[0], b = l.at(-1), line = new THREE.Line3(a, b), c = new THREE.Vector3();let far = 0, k = 0;l.forEach((p, i) => { const d = a.distanceTo(b) < 1 ? p.distanceTo(a) : line.closestPointToPoint(p, true, c).distanceTo(p);if (d > far) { far = d;k = i; } });return far < tolerance ? [a, b] : [...thin(l.slice(0, k + 1)), ...thin(l.slice(k)).slice(1)]; };
  return found.map(thin).filter(l => l.reduce((s, p, i) => i ? s + p.distanceTo(l[i - 1]) : 0, 0) > shortest);
}
trace.seen = (finish, g) => {
  const {rim, path: curve} = g.userData;if (!rim && !curve) return;
  if (curve) { if (finish === 'chrome' && ['boot', 'grille', 'tailpanel'].includes(trace.group)) lines.fine.push(...chain(curve.slice(1).flatMap((p, i) => [curve[i], p]), .3, 4));return; }
  const id = trace.group + finish, n = count[id] = (count[id] ?? -1) + 1, w = weight(trace.group, finish, n);
  if (w) lines[w].push(...chain(rim, .8));
};
buildBody(3.2);trace.group = 'lamps';buildLamps(3.2);trace.seen = null;
// the aerial on the left wing, a turned part with no outline of its own
{ const z = 706 - 16, s = 4025 - 800, h = 938 - 330;lines.fine.push([new THREE.Vector3(s, h, z), new THREE.Vector3(s, h + 770, z)]); }
const pack = list => { const data = new Int16Array(list.reduce((s, l) => s + 1 + l.length * 3, 0));let i = 0;for (const l of list) { data[i++] = l.length;for (const p of l) for (const x of p.toArray()) data[i++] = Math.round(x * 8); } return Buffer.from(data.buffer).toString('base64'); };
fs.writeFileSync(out, `// Made by scripts/trace-car.mjs from the solid body. Do not edit: change the body and trace it again.\n// Lines one after another: number of points, then x y z in eighths of a millimetre, as 16-bit integers.\nexport const heavy = '${pack(lines.heavy)}';\nexport const fine = '${pack(lines.fine)}';\n`);
console.log(`Traced the car · ${lines.heavy.length + lines.fine.length} lines, ${[...lines.heavy, ...lines.fine].reduce((s, l) => s + l.length, 0)} points · ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
