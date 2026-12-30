// Builds solid parts away from the page, so scrolling never waits for them.
import {MeshoptSimplifier as Simplifier} from 'meshoptimizer/simplifier';
import {buildAxle} from './solid-corners.js';
import {buildHydraulics, buildWheel} from './solid-brakes.js';
import {buildDrive, buildSteering} from './solid-drive.js';
import {buildDash, buildLining, buildSeats} from './solid-cabin.js';
import {buildBody} from './solid-body.js';
import {buildElectric, buildLamps} from './solid-electric.js';
import {buildExhaust, buildFuel} from './solid-fuel.js';
import {buildCooling, buildClimate} from './solid-cooling.js';
import {buildBell, buildCase, buildClutchLines, buildGears, buildRelease} from './solid-gearbox.js';

export const JOBS = {body: buildBody, lamps: buildLamps, gears: buildGears, bell: buildBell, case: buildCase, release: buildRelease, lines: buildClutchLines, drive: buildDrive, steering: buildSteering, front: Q => buildAxle(true, Q), rear: Q => buildAxle(false, Q), wheel: buildWheel, hydraulics: buildHydraulics, exhaust: buildExhaust, fuel: buildFuel, cooling: buildCooling, climate: buildClimate, electric: buildElectric, dash: buildDash, seats: buildSeats, lining: buildLining};

/** the same surface with fewer triangles: flat faces lose most of theirs, curves and edges keep them */
export function slim({position, normal, uv, index}, error) {
  const n = position.length / 3, extra = new Float32Array(n * 5);
  for (let i = 0; i < n; i++) { extra.set(normal.subarray(i * 3, i * 3 + 3), i * 5);extra.set(uv.subarray(i * 2, i * 2 + 2), i * 5 + 3); }
  const [kept] = Simplifier.simplifyWithAttributes(Uint32Array.from(index), position, 3, extra, 5, [.35, .35, .35, .15, .15], null, 0, error, ['ErrorAbsolute']);
  const [remap, count] = Simplifier.compactMesh(kept);
  const move = (from, size) => { const to = new Float32Array(count * size);for (let i = 0; i < n; i++) if (remap[i] !== 0xffffffff) for (let k = 0; k < size; k++) to[remap[i] * size + k] = from[i * size + k];return to; };
  return {position: move(position, 3), normal: move(normal, 3), uv: move(uv, 2), index: kept};
}
/** a second, much lighter set of triangles over the same points, for systems that have stepped back */
function lighter({position, normal, uv, index}, error) {
  const n = position.length / 3, extra = new Float32Array(n * 5);
  for (let i = 0; i < n; i++) { extra.set(normal.subarray(i * 3, i * 3 + 3), i * 5);extra.set(uv.subarray(i * 2, i * 2 + 2), i * 5 + 3); }
  const [far] = Simplifier.simplifyWithAttributes(index, position, 3, extra, 5, [.2, .2, .2, 0, 0], null, 0, error, ['ErrorAbsolute']);
  const both = new Uint32Array(index.length + far.length);both.set(index);both.set(far, index.length);return both;
}
/** Slims each named piece of a mesh on its own and joins them again: first every close-up triangle, then
 *  every light one. `pieces`: [name, first index, count, box corners] of the close-up triangles. */
function slimPieces(mesh, error) {
  const a = mesh.geometry.attributes, all = mesh.geometry.index.array, done = [];let v = 0, i = 0;
  for (const {name, points, corners} of mesh.userData.pieces ?? [{name: '', points: a.position.count, corners: all.length}]) {
    const cut = (from, size) => from.array.slice(v * size, (v + points) * size), base = v, index = Uint32Array.from(all.subarray(i, i + corners), q => q - base);
    const m = slim({position: cut(a.position, 3), normal: cut(a.normal, 3), uv: cut(a.uv, 2), index}, error);v += points;i += corners;if (!m.index.length) continue;
    const both = lighter(m, error * 8), box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let q = 0; q < m.position.length; q++) { const x = q % 3;box[x] = Math.min(box[x], m.position[q]);box[x + 3] = Math.max(box[x + 3], m.position[q]); }
    done.push({name, m, near: m.index, far: both.subarray(m.index.length), box});
  }
  const join = k => { const o = new Float32Array(done.reduce((s, d) => s + d.m[k].length, 0));let q = 0;for (const d of done) { o.set(d.m[k], q);q += d.m[k].length; }return o; };
  const near = done.reduce((s, d) => s + d.near.length, 0), index = new Uint32Array(near + done.reduce((s, d) => s + d.far.length, 0)), pieces = [];let n = 0, f = near, base = 0;
  for (const d of done) { pieces.push([d.name, n, d.near.length, ...d.box]);for (const q of d.near) index[n++] = q + base;for (const q of d.far) index[f++] = q + base;base += d.m.position.length / 3; }
  return {position: join('position'), normal: join('normal'), uv: join('uv'), index, near, pieces};
}
/** a group as plain arrays: nodes in order, each with its parent, place and meshes */
export function pack(root, error) {
  const nodes = [], buffers = [], walk = (g, parent) => {
    const id = nodes.push({name: g.name, parent, at: g.position.toArray(), turn: g.quaternion.toArray(), size: g.scale.toArray(), meshes: []}) - 1;
    for (const c of g.children) {
      if (!c.isMesh) { walk(c, id);continue; }
      const m = {finish: c.userData.finish, ...slimPieces(c, error)};
      buffers.push(m.position.buffer, m.normal.buffer, m.uv.buffer, m.index.buffer);nodes[id].meshes.push(m);
    }
  };
  walk(root, -1);return {nodes, buffers};
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = async ({data: {id, Q}}) => { await Simplifier.ready;const {nodes, buffers} = pack(JOBS[id](Q), Q * .05);self.postMessage({id, nodes}, buffers); };
