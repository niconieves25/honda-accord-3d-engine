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
/** a group as plain arrays: nodes in order, each with its parent, place and meshes */
export function pack(root, error) {
  const nodes = [], buffers = [], walk = (g, parent) => {
    const id = nodes.push({name: g.name, parent, at: g.position.toArray(), turn: g.quaternion.toArray(), size: g.scale.toArray(), meshes: []}) - 1;
    for (const c of g.children) {
      if (!c.isMesh) { walk(c, id);continue; }
      const a = c.geometry.attributes, m = {finish: c.userData.finish, ...slim({position: a.position.array, normal: a.normal.array, uv: a.uv.array, index: c.geometry.index.array}, error)};m.near = m.index.length;m.index = lighter(m, error * 8);
      buffers.push(m.position.buffer, m.normal.buffer, m.uv.buffer, m.index.buffer);nodes[id].meshes.push(m);
    }
  };
  walk(root, -1);return {nodes, buffers};
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = async ({data: {id, Q}}) => { await Simplifier.ready;const {nodes, buffers} = pack(JOBS[id](Q), Q * .05);self.postMessage({id, nodes}, buffers); };
