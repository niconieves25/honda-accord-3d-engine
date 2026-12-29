// Everything around the engine, sketched as lines inside the car drawing.
//
// These are PLACE HOLDERS for position, connection and movement, not reconstructions. Shapes and
// mounting points are drawn by eye until the factory drawings for each system are in the project.
// What does follow a source: 2720 mm wheelbase, 1476/1481 mm track, 195/60 R15 tyres, 4.06 final
// drive, discs on four wheels (Honda 1993 brochure); 16.1:1 steering and 3.13 turns lock to lock
// (Honda 1990 release). Gear ratios are used to one whole number, where Honda's sources agree.
import * as THREE from 'three';
import {LineSegments2} from 'three/addons/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/addons/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';
import {BRAKE_PATHS} from './solid-brakes.js';
import {AXLES, CRANK_H, CRANK_S, DAY, DEEP, fade, INK, PALE, SIDE, TRACK, WHEEL_H} from './car-lines.js';

export const RATIOS = [3.307, 1.809, 1.185, .87, .685], FINAL = 4.06;
export const STEER = {turns: 3.13, ratio: 16.1};
const TAU = Math.PI * 2, D2R = Math.PI / 180, [F, R] = AXLES;
const V = (s, h, z) => new THREE.Vector3(s - CRANK_S, h - CRANK_H, z);
const RED = new THREE.Color('#c1102d'), RED_NIGHT = new THREE.Color('#ff6a5c');

/** collects strokes; every helper takes plain points in the current space */
class Sketch {
  constructor() { this.out = []; }
  path(points, closed = false) { const n = points.length;for (let i = 0; i < (closed ? n : n - 1); i++) this.out.push(...points[i].toArray(), ...points[(i + 1) % n].toArray());return this; }
  curve(points, n = 60, closed = false) { return this.path(new THREE.CatmullRomCurve3(points, closed, 'catmullrom', .4).getPoints(n)); }
  ring(c, axis, r, n = 48) {
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis.clone().normalize());
    return this.path(Array.from({length: n}, (_, i) => new THREE.Vector3(r * Math.cos(i / n * TAU), r * Math.sin(i / n * TAU), 0).applyQuaternion(q).add(c)), true);
  }
  /** a turned part: rings of [distance along a→b in mm, radius] joined by long lines */
  turned(a, b, profile, sides = 6) {
    const axis = b.clone().sub(a).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis);
    for (const [d, r] of profile) this.ring(a.clone().addScaledVector(axis, d), axis, r, 36);
    for (let i = 0; i < sides; i++) this.path(profile.map(([d, r]) => new THREE.Vector3(r * Math.cos(i / sides * TAU), r * Math.sin(i / sides * TAU), d).applyQuaternion(q).add(a)));
    return this;
  }
  rod(a, b, r, sides = 4) { return this.turned(a, b, [[0, r], [a.distanceTo(b), r]], sides); }
  /** a bent tube seen as two edges and a few rings */
  tube(points, r, rings = 10) {
    const c = new THREE.CatmullRomCurve3(points, false, 'catmullrom', .35), n = 70, frames = c.computeFrenetFrames(n), pts = c.getSpacedPoints(n);
    for (let k = 0; k < 4; k++) this.path(pts.map((p, i) => p.clone().addScaledVector(frames.normals[i], r * Math.cos(k * TAU / 4)).addScaledVector(frames.binormals[i], r * Math.sin(k * TAU / 4))));
    for (let k = 0; rings && k <= rings; k++) { const i = Math.round(k / rings * n);this.ring(pts[i], frames.tangents[i], r, 20); }
    return this;
  }
  box(a, b) {
    const p = (i, j, k) => new THREE.Vector3(i ? b.x : a.x, j ? b.y : a.y, k ? b.z : a.z);
    for (const k of [0, 1]) this.path([p(0, 0, k), p(1, 0, k), p(1, 1, k), p(0, 1, k)], true);
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) this.path([p(i, j, 0), p(i, j, 1)]);
    return this;
  }
  /** a rounded outline pushed sideways: seats, tanks, consoles */
  slab(outline, z0, z1, ribs = 0) {
    const c = new THREE.CatmullRomCurve3(outline, true, 'catmullrom', .5).getPoints(outline.length * 7);
    for (let i = 0; i <= ribs + 1; i++) { const z = z0 + (z1 - z0) * i / (ribs + 1);this.path(c.map(p => p.clone().setZ(z))); }
    for (const p of outline) this.path([p.clone().setZ(z0), p.clone().setZ(z1)]);
    return this;
  }
  helix(r, y0, y1, turns) { return this.path(Array.from({length: turns * 28 + 1}, (_, i) => new THREE.Vector3(r * Math.cos(i / 28 * TAU), y0 + (y1 - y0) * i / (turns * 28), r * Math.sin(i / 28 * TAU)))); }
}

const dot = (() => { let t;return () => { if (t) return t;const c = document.createElement('canvas');c.width = c.height = 64;const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);r.addColorStop(0, '#fff');r.addColorStop(.45, '#fff');r.addColorStop(1, 'rgba(255,255,255,0)');g.fillStyle = r;g.fillRect(0, 0, 64, 64);return t = new THREE.CanvasTexture(c); }; })();

export function buildSystems() {
  const root = new THREE.Group(), size = {w: 1, h: 1}, systems = {};
  root.scale.setScalar(.001);root.position.z = -SIDE / 1000;
  const system = id => {
    const group = new THREE.Group(), heavy = new LineMaterial({linewidth: 2.3, transparent: true, depthWrite: false}), fine = new LineMaterial({linewidth: 1.1, transparent: true, depthWrite: false});
    root.add(group);
    const s = systems[id] = {group, materials: [heavy, fine], flows: [], drawn: []};
    s.draw = (make, parent = group, thin = false) => {
      const k = new Sketch();make(k);
      const m = new LineSegments2(new LineSegmentsGeometry().setPositions(k.out), thin ? fine : heavy);
      m.frustumCulled = false;m.renderOrder = 21;m.userData.count = m.geometry.instanceCount;s.drawn.push(m);parent.add(m);return m;
    };
    s.part = (at, parent = group) => { const g = new THREE.Group();g.position.copy(at);parent.add(g);return g; };
    /** dots that travel along a path; colours run from the first to the last */
    s.flow = (points, count, colors, px = 11) => {
      const c = new THREE.CatmullRomCurve3(points, false, 'catmullrom', .35), g = new THREE.BufferGeometry(), ramp = colors.map(x => new THREE.Color(x));
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      const p = new THREE.Points(g, new THREE.PointsMaterial({size: px, sizeAttenuation: false, map: dot(), vertexColors: true, transparent: true, depthWrite: false, depthTest: false, toneMapped: false}));
      p.frustumCulled = false;p.renderOrder = 23;p.userData.px = px;group.add(p);
      const at = new THREE.Vector3(), col = new THREE.Color(), length = c.getLength(), table = c.getSpacedPoints(160);
      s.flows.push({points: p, length, run(phase) {
        for (let i = 0; i < count; i++) {
          const u = ((i / count + phase) % 1 + 1) % 1, x = u * 160, j = Math.min(159, Math.floor(x)), y = u * (ramp.length - 1), n = Math.min(ramp.length - 2, Math.floor(y));
          at.lerpVectors(table[j], table[j + 1], x - j).toArray(g.attributes.position.array, i * 3);
          (ramp.length > 1 ? col.lerpColors(ramp[n], ramp[n + 1], y - n) : col.copy(ramp[0])).toArray(g.attributes.color.array, i * 3);
        }
        g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
      }});
    };
    return s;
  };
  const Z = new THREE.Vector3(0, 0, 1);

  // ---------------------------------------------------------------- overall size
  const dims = system('dims');
  dims.draw(k => { for (const [a, b, h] of [[0, 4704, -70], [F, R, 40]]) { k.path([V(a, h, 900), V(b, h, 900)]);for (const x of [a, b]) k.path([V(x, h - 34, 900), V(x, h + 34, 900)]); } });

  // ---------------------------------------------------------------- clutch and gearbox
  const box = system('gearbox');box.group.position.z = SIDE; // drawn on the engine
  const MAIN = new THREE.Vector3(0, 0, 0), COUNTER = new THREE.Vector3(55, 68, 0), DIFF = new THREE.Vector3(F - CRANK_S, WHEEL_H - CRANK_H, 0);
  const at = (p, z) => p.clone().setZ(z);
  box.draw(k => { k.turned(at(MAIN, -352), at(MAIN, -650), [[0, 172], [28, 172], [88, 128], [298, 118]], 8).turned(at(DIFF, -352), at(DIFF, -470), [[0, 118], [90, 112], [118, 60]], 6); }, box.group, true);
  const spinMain = box.part(at(MAIN, 0)), spinCounter = box.part(at(COUNTER, 0)), spinDiff = box.part(at(DIFF, 0));
  const toothed = (k, z, r, teeth) => { const n = Math.round(teeth) * 4;for (const dz of [-11, 11]) k.path(Array.from({length: n}, (_, i) => { const q = i % 4 < 2 ? r + 3 : r - 3;return new THREE.Vector3(q * Math.cos(i / n * TAU), q * Math.sin(i / n * TAU), z + dz); }), true);k.ring(new THREE.Vector3(0, 0, z), Z, r * .62, 30); };
  const gap = Math.hypot(COUNTER.x, COUNTER.y);
  box.draw(k => k.rod(at(MAIN, -330), at(MAIN, -640), 13), spinMain, true);box.draw(k => k.rod(at(MAIN, -385), at(MAIN, -640), 15), spinCounter, true);
  const pairs = RATIOS.map((q, i) => {
    const z = -445 - i * 42, a = gap / (1 + q), pairGroup = [box.part(new THREE.Vector3(), spinMain), box.part(new THREE.Vector3(), spinCounter)];
    const lit = new LineMaterial({linewidth: 2.6, transparent: true, depthWrite: false}), dim = new LineMaterial({linewidth: 1.1, transparent: true, depthWrite: false});
    const draw = (parent, r) => { const k = new Sketch();toothed(k, z, r, r / 3);const m = new LineSegments2(new LineSegmentsGeometry().setPositions(k.out), dim);m.frustumCulled = false;m.renderOrder = 22;parent.add(m);return m; };
    return {meshes: [draw(pairGroup[0], a), draw(pairGroup[1], a * q)], lit, dim};
  });
  const drop = COUNTER.distanceTo(DIFF), pinion = drop / (1 + FINAL);
  box.draw(k => toothed(k, -400, pinion, pinion / 3), spinCounter);box.draw(k => toothed(k, -400, pinion * FINAL, pinion * FINAL / 3), spinDiff);

  // ---------------------------------------------------------------- front-wheel drive
  const drive = system('drive'), halves = [];
  for (const side of [1, -1]) {
    const g = drive.part(at(DIFF, 0)), a = side > 0 ? -330 : -470, b = side * (TRACK - 70);halves.push(g);
    const boot = [[0, 48], [18, 48], [30, 42], [38, 46], [50, 36], [60, 40], [74, 27], [84, 30], [100, 14]];
    drive.draw(k => {
      k.rod(at(MAIN, side > 0 ? 330 : a - 90), at(MAIN, b - side * 90), 14);
      k.turned(at(MAIN, side > 0 ? 235 : a), at(MAIN, b), boot);k.turned(at(MAIN, b), at(MAIN, 0), boot);
      k.turned(at(MAIN, b), at(MAIN, b + side * 62), [[0, 30], [24, 30], [26, 58], [36, 58], [38, 22], [62, 22]]);
      if (side > 0) k.rod(at(MAIN, a), at(MAIN, 240), 16);
    }, g);
  }

  // ---------------------------------------------------------------- double wishbones, four corners
  const susp = system('suspension'), corners = [];
  for (const [axle, tower] of [[F, 760], [R, 800]]) for (const side of [1, -1]) {
    const z = n => side * n, low = {z: 360, y: 232}, up = {z: 500, y: 505};
    const lower = susp.part(V(axle, low.y, z(low.z))), upper = susp.part(V(axle, up.y, z(up.z))), P = (s, h, n) => new THREE.Vector3(s, h, z(n));
    susp.draw(k => { for (const s of [-150, 150]) { k.rod(P(s, 0, 0), P(s * .12, -14, 290), 13);k.rod(P(s - 24, 0, 0), P(s + 24, 0, 0), 22); } k.ring(P(0, -14, 296), new THREE.Vector3(0, 1, 0), 24); }, lower);
    susp.draw(k => { for (const s of [-95, 95]) { k.rod(P(s, 0, 0), P(s * .12, -6, 150), 10);k.rod(P(s - 18, 0, 0), P(s + 18, 0, 0), 16); } k.ring(P(0, -6, 154), new THREE.Vector3(0, 1, 0), 18); }, upper);
    const knuckle = susp.part(V(axle, WHEEL_H, z(656)));
    susp.draw(k => { k.curve([P(0, -86, 0), P(4, -30, 22), P(4, 40, 18), P(0, 195, -2)], 30);k.curve([P(-34, -80, 0), P(-44, -20, 20), P(-26, 60, 16), P(-14, 190, -2)], 30);k.curve([P(34, -80, 0), P(44, -20, 20), P(26, 60, 16), P(14, 190, -2)], 30);k.ring(P(0, 0, 22), Z, 52); }, knuckle);
    const strut = susp.part(V(axle + 4, tower, z(560))), coil = susp.part(new THREE.Vector3(), strut), length = tower - 268;
    susp.draw(k => { k.ring(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), 74);k.rod(new THREE.Vector3(0, 12, 0), new THREE.Vector3(0, -210, 0), 10); }, strut);
    susp.draw(k => { k.helix(58, -14, -length * .56, 7);k.ring(new THREE.Vector3(0, -length * .56, 0), new THREE.Vector3(0, 1, 0), 66); }, coil);
    const foot = susp.part(new THREE.Vector3(), strut);
    susp.draw(k => k.rod(new THREE.Vector3(0, -length * .5, 0), new THREE.Vector3(0, -length, 0), 26), foot);
    corners.push({side, lower, upper, knuckle, coil, foot, length});
  }

  // ---------------------------------------------------------------- steering
  const steer = system('steering'), RACK = {s: F + 120, h: 318};
  const rack = steer.part(V(RACK.s, RACK.h, 0));
  steer.draw(k => k.turned(V(RACK.s, RACK.h, -330), V(RACK.s, RACK.h, 330), [[0, 26], [20, 30], [640, 30], [660, 26]]));
  steer.draw(k => { const P = (s, h, z) => new THREE.Vector3(s, h, z);k.rod(P(0, 0, -400), P(0, 0, 400), 13);for (const s of [1, -1]) { k.turned(P(0, 0, s * 330), P(0, 0, s * 440), [[0, 28], [18, 32], [30, 25], [44, 29], [58, 22], [74, 25], [110, 13]]);k.rod(P(0, 0, s * 400), P(-6, 4, s * 612), 9);k.ring(P(-6, 4, s * 618), new THREE.Vector3(0, 1, 0), 17); } }, rack);
  const HUB = V(1945, 905, 370), LOW = V(1300, 520, 345), PIN = V(RACK.s, RACK.h + 26, 300), shaft = HUB.clone().sub(LOW).normalize();
  const column = steer.part(LOW);{ const up = new THREE.Vector3(0, 1, 0), x = up.clone().cross(shaft).normalize();column.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, shaft.clone().cross(x), shaft)); }
  const spinColumn = steer.part(new THREE.Vector3(), column), reach = HUB.distanceTo(LOW);
  steer.draw(k => { const P = (x, y, z) => new THREE.Vector3(x, y, z);k.rod(P(0, 0, 0), P(0, 0, reach - 20), 13);k.ring(P(0, 0, reach), Z, 192, 72);k.ring(P(0, 0, reach + 4), Z, 172, 72);
    k.path([P(-60, 44, reach - 14), P(60, 44, reach - 14), P(74, -8, reach - 14), P(48, -52, reach - 14), P(-48, -52, reach - 14), P(-74, -8, reach - 14)], true);
    for (const [a, w] of [[.12, 58], [Math.PI - .12, 58], [-.95, 50], [Math.PI + .95, 50]]) for (const e of [-.09, .09]) k.path([P(w * Math.cos(a + e * 2.4), w * Math.sin(a + e * 2.4), reach - 12), P(172 * Math.cos(a + e), 172 * Math.sin(a + e), reach + 2)]); }, spinColumn);
  steer.draw(k => { k.rod(PIN, LOW, 10);for (const p of [PIN, LOW]) k.box(p.clone().addScalar(-20), p.clone().addScalar(20)); });

  // ---------------------------------------------------------------- brakes
  const brake = system('brakes'), discs = [];
  for (const axle of AXLES) for (const side of [1, -1]) {
    const g = brake.part(V(axle, WHEEL_H, side * 690)), r = axle === F ? 131 : 120, spin = brake.part(new THREE.Vector3(), g);
    brake.draw(k => { for (const z of [-9, 9]) { k.ring(new THREE.Vector3(0, 0, z), Z, r, 60);k.ring(new THREE.Vector3(0, 0, z), Z, r * .62, 40); } for (let i = 0; i < 24; i++) { const a = i / 24 * TAU;k.path([new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), -9), new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), 9)]); } }, spin);
    brake.draw(k => { const c = [];for (let i = 0; i <= 8; i++) { const a = -.42 + i * .105;c.push([a, r + 16]); } for (let i = 8; i >= 0; i--) c.push([-.42 + i * .105, r * .66]);for (const z of [-34, 34]) k.path(c.map(([a, q]) => new THREE.Vector3(q * Math.cos(a), q * Math.sin(a), z)), true);for (const i of [0, 8, 9, 17]) { const [a, q] = c[i];k.path([new THREE.Vector3(q * Math.cos(a), q * Math.sin(a), -34), new THREE.Vector3(q * Math.cos(a), q * Math.sin(a), 34)]); } }, g);
    discs.push({g, spin, side, front: axle === F});
  }
  const MC = V(1190, 770, 400);
  brake.draw(k => { k.turned(V(1290, 770, 400), V(1190, 770, 400), [[0, 105], [46, 118], [70, 100]]);k.rod(MC, V(1040, 770, 400), 22);k.box(V(1060, 796, 372), V(1170, 846, 428));k.path([V(1300, 770, 400), V(1470, 740, 400), V(1560, 420, 400)]);k.box(V(1548, 385, 365), V(1570, 450, 435)); });
  for (const [id, n] of [['feed', 14], ['FL', 14], ['FR', 7], ['RL', 34], ['RR', 32]]) { brake.draw(k => k.curve(BRAKE_PATHS[id], 80));brake.flow(BRAKE_PATHS[id], n, ['#ff5a4a', '#ff5a4a'], 9); }

  // ---------------------------------------------------------------- fuel and exhaust
  const fuel = system('fuel'), pipe = [V(610, 500, 0), V(590, 330, -10), V(660, 196, -40), V(1000, 186, -70), V(1500, 200, -60), V(2300, 205, -40), V(3000, 210, -80), V(3420, 250, -240), V(3900, 300, -330)];
  fuel.draw(k => { k.tube(pipe, 27, 16);k.turned(V(1480, 200, -60), V(1840, 203, -50), [[0, 28], [40, 72], [320, 72], [360, 28]], 8);k.turned(V(3900, 300, -330), V(4460, 300, -330), [[0, 30], [20, 104], [500, 104], [520, 28], [560, 28]], 8);k.rod(V(4460, 300, -330), V(4640, 290, -330), 26); });
  fuel.draw(k => { k.slab([V(3010, 250, 0), V(3030, 400, 0), V(3200, 440, 0), V(3390, 420, 0), V(3410, 260, 0), V(3200, 225, 0)], -430, 430, 2);k.curve([V(3330, 420, -400), V(3480, 560, -640), V(3620, 800, -770)], 30); });
  const feed = [V(3080, 330, 380), V(2700, 232, 360), V(1500, 232, 360), V(1330, 420, 330), V(1200, 640, 200), V(1050, 640, 60)];
  fuel.draw(k => k.curve(feed, 70), fuel.group);
  fuel.flow(feed, 26, ['#ffb000', '#ffb000'], 11);fuel.flow(pipe.concat([V(4640, 290, -330)]), 44, ['#ff6a1f', '#d98a5a', '#8b8f93', '#8b8f93'], 13);

  // ---------------------------------------------------------------- cooling
  const cool = system('cooling'), fans = [];
  cool.draw(k => { k.box(V(330, 260, -350), V(372, 640, 350));for (const h of [292, 608]) k.path([V(330, h, -350), V(330, h, 350)]); });
  cool.draw(k => { for (let z = -330; z <= 330; z += 20) k.path([V(330, 292, z), V(330, 608, z)]); }, cool.group, true);
  for (const z of [175, -175]) {
    const g = cool.part(V(404, 450, z)), X = new THREE.Vector3(1, 0, 0);fans.push(g);
    cool.draw(k => k.ring(V(404, 450, z), X, 158, 60));
    cool.draw(k => { k.ring(new THREE.Vector3(), X, 34);for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, P = (r, b, x) => new THREE.Vector3(x, r * Math.cos(a + b), r * Math.sin(a + b));k.curve([P(34, -.3, -8), P(100, -.32, -14), P(148, -.2, -16), P(150, .22, 12), P(96, .2, 12), P(34, .3, 8)], 26); } }, g);
  }
  const hot = [V(630, 655, -205), V(520, 700, -215), V(430, 640, -190), V(352, 610, -170)], cold = [V(352, 300, 230), V(450, 262, 180), V(610, 262, -120), V(840, 330, -270), V(925, 452, -246)], core = [V(352, 610, -170), V(345, 450, -160), V(348, 330, 120), V(352, 300, 230)];
  cool.draw(k => { k.tube(hot, 19, 7);k.tube(cold, 19, 10); });
  const heatOut = [V(960, 600, -210), V(1180, 690, -120), V(1420, 700, -40)], heatBack = [V(1420, 640, 10), V(1180, 620, -60), V(930, 480, -230)];
  cool.draw(k => { k.tube(heatOut, 9, 0);k.tube(heatBack, 9, 0);k.box(V(1420, 590, -90), V(1500, 760, 90)); });
  cool.flow(hot, 9, ['#ff3b2f', '#ff3b2f'], 14);cool.flow(core, 12, ['#ff3b2f', '#7d58c9', '#1f8fe0'], 14);cool.flow(cold, 18, ['#1f8fe0', '#1f8fe0'], 14);

  // ---------------------------------------------------------------- electrical
  const elec = system('electric'), glows = [];
  const PLUS = V(560, 640, -560), FUSE = V(1480, 620, 690);
  elec.draw(k => { k.box(V(500, 440, -640), V(690, 620, -480));for (const z of [-600, -520]) k.rod(V(560, 620, z), V(560, 645, z), 11);k.box(V(1440, 540, 690), V(1540, 700, 730)); });
  const wires = [
    [[PLUS, V(700, 740, -600), V(1200, 760, -560), V(1290, 760, 0), V(1310, 740, 560), FUSE], 34], [[PLUS, V(430, 660, -600), V(240, 640, -590)], 8], [[PLUS, V(400, 560, -420), V(300, 540, 0), V(320, 560, 420), V(240, 640, 590)], 24],
    [[FUSE, V(1560, 260, 740), V(2500, 240, 760), V(3300, 300, 740), V(3900, 600, 720), V(4560, 820, 580)], 44], [[V(3900, 600, 720), V(4300, 700, 300), V(4300, 700, -300), V(4560, 820, -580)], 22], [[FUSE, V(1600, 800, 560), V(1640, 860, 360)], 8], [[PLUS, V(760, 720, -420), V(800, 690, -330)], 7],
  ];
  for (const [path, n] of wires) { elec.draw(k => k.curve(path, 60));elec.flow(path, n, ['#ffd44d', '#ffd44d'], 8); }
  const glowMap = (() => { const c = document.createElement('canvas');c.width = c.height = 128;const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);r.addColorStop(0, 'rgba(255,255,255,1)');r.addColorStop(.12, 'rgba(255,255,255,.75)');r.addColorStop(.35, 'rgba(255,255,255,.2)');r.addColorStop(1, 'rgba(255,255,255,0)');g.fillStyle = r;g.fillRect(0, 0, 128, 128);return new THREE.CanvasTexture(c); })();
  const glow = (p, color, w, h) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: glowMap, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, toneMapped: false}));s.position.copy(p);s.scale.set(w, h, 1);s.renderOrder = 24;elec.group.add(s);glows.push(s); };
  for (const s of [1, -1]) { glow(V(150, 634, s * 600), '#fff1cf', 1250, 900);glow(V(205, 634, s * 690), '#ff9a2e', 420, 330);glow(V(4600, 825, s * 580), '#ff2a1c', 760, 520); }

  // ---------------------------------------------------------------- cabin
  const cabin = system('cabin'), needles = [];
  cabin.draw(k => {
    const edge = [[1500, 905], [1640, 935], [1760, 915], [1800, 850], [1770, 760], [1700, 620]];
    for (const z of [-690, 690]) k.curve(edge.map(([s, h]) => V(s, h, z)), 40);
    for (const [s, h] of edge) k.curve([V(s - 40, h - 12, -690), V(s, h, -350), V(s, h, 350), V(s - 40, h - 12, 690)], 40);
    k.curve([V(1690, 935, 600), V(1700, 1000, 540), V(1705, 1018, 370), V(1700, 1000, 200), V(1690, 935, 140)], 40);k.curve([V(1800, 920, 590), V(1810, 985, 535), V(1815, 1000, 370), V(1810, 985, 205), V(1800, 920, 150)], 40);
    for (const z of [600, 140]) k.path([V(1690, 935, z), V(1800, 920, z)]);
    k.slab([V(1740, 660, 0), V(1800, 720, 0), V(1960, 600, 0), V(2250, 470, 0), V(2700, 480, 0), V(2720, 330, 0), V(1740, 330, 0)], -110, 110);
  });
  const G0 = 1808;
  cabin.draw(k => {
    const X = new THREE.Vector3(1, 0, 0);
    for (const [z, r] of [[448, 66], [292, 66], [554, 34], [186, 34]]) { k.ring(V(G0, 912, z), X, r, 50);const n = r > 50 ? 9 : 5;for (let i = 0; i < n; i++) { const a = (-130 + 260 * i / (n - 1)) * D2R;k.path([r * .8, r * .96].map(q => V(G0, 912 + q * Math.cos(a), z - q * Math.sin(a)))); } }
    for (const [h0, h1] of [[850, 905], [760, 835], [680, 745]]) k.box(V(1808, h0, -95), V(1816, h1, 95));
    for (const z of [-620, 640]) k.box(V(1808, 850, z - 55), V(1816, 905, z + 55));
    k.box(V(1806, 640, -610), V(1812, 780, -200));
  }, cabin.group, true);
  for (const [z, r] of [[448, 54], [292, 54]]) { const g = cabin.part(V(G0 + 4, 912, z));cabin.draw(k => { k.path([new THREE.Vector3(0, -12, 0), new THREE.Vector3(0, r, 0)]);k.ring(new THREE.Vector3(), new THREE.Vector3(1, 0, 0), 7, 16); }, g);needles.push(g); }
  cabin.draw(k => { k.path([V(2080, 560, 0), V(2110, 760, 6)]);k.ring(V(2111, 785, 6), Z, 25, 30);k.ring(V(2111, 785, 6), new THREE.Vector3(1, 0, 0), 25, 30);k.curve([V(2020, 582, -45), V(2150, 530, -45), V(2150, 530, 45), V(2020, 582, 45)], 30); });
  cabin.draw(k => {
    for (const z of [370, -370]) {
      k.slab([V(2080, 470, 0), V(2110, 540, 0), V(2350, 510, 0), V(2600, 500, 0), V(2610, 400, 0), V(2130, 400, 0)], z - 245, z + 245, 1);
      k.slab([V(2560, 480, 0), V(2600, 760, 0), V(2720, 1090, 0), V(2790, 1080, 0), V(2720, 760, 0), V(2680, 480, 0)], z - 235, z + 235, 1);
      k.slab([V(2730, 1130, 0), V(2750, 1260, 0), V(2820, 1260, 0), V(2820, 1130, 0)], z - 130, z + 130);
    }
    k.slab([V(3010, 480, 0), V(3040, 560, 0), V(3400, 520, 0), V(3410, 430, 0), V(3030, 420, 0)], -640, 640, 2);k.slab([V(3390, 500, 0), V(3520, 980, 0), V(3600, 980, 0), V(3500, 500, 0)], -630, 630, 2);
  });
  // Dark panels behind the dashboard lines, so the driver sees a dashboard and not the whole car through it.
  const panel = new THREE.MeshBasicMaterial({color: '#1c140f', side: THREE.DoubleSide, transparent: true, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2}), veil = new THREE.Group();
  const sheet = rows => { const g = new THREE.PlaneGeometry(1, 1, rows[0].length - 1, rows.length - 1), p = g.attributes.position;rows.flat().forEach((v, i) => p.setXYZ(i, v.x, v.y, v.z));const m = new THREE.Mesh(g, panel);m.frustumCulled = false;m.renderOrder = 10;veil.add(m); };
  sheet([[1500, 905], [1640, 935], [1760, 915], [1800, 850], [1770, 760], [1700, 620], [1690, 100]].map(([s, h]) => [-900, -690, -350, 350, 690, 900].map(z => V(s - (Math.abs(z) > 600 ? 40 : 0), h - (Math.abs(z) > 600 ? 12 : 0), z))));
  sheet([[1690, 0], [1800, -15], [1800, -80]].map(([s, d]) => [[140, 935], [200, 1000], [370, 1018], [540, 1000], [600, 935]].map(([z, h]) => V(s, h + d, z))));
  cabin.group.add(veil);
  const dials = [448, 292].map(z => { const m = new THREE.Sprite(new THREE.SpriteMaterial({map: glowMap, color: '#ff9b3d', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false}));m.position.copy(V(G0 + 2, 912, z));m.scale.set(230, 230, 1);m.renderOrder = 19;cabin.group.add(m);return m; });

  // Named places the page can label, in engine millimetres.
  const E = (s, h, z) => V(s, h, z + SIDE); // on the engine, not on the car
  const anchors = {
    wheelbase: V((F + R) / 2, 40, 900), length: V(420, -70, 900),
    clutch: E(800, 440, -400), gears: E(855, 398 + 47, -490), diff: E(F + 66, 304, -440), shiftFork: E(766, 406, -536), synchro: E(800, 330 - 40, -536),
    flywheelPin: E(800, 330 + 128, -290), discPin: E(800, 330 + 104, -402), platePin: E(800, 330 - 96, -533), release: E(800, 330 + 34, -650),
    joint: V(F, WHEEL_H + 40, 640), halfshaft: V(F, WHEEL_H, -545), midshaft: V(F, WHEEL_H, -40),
    tieRod: V(1076, 280, 480), upperArm: V(F - 50, 656, 530), lowerArm: V(F, 186, 600), spring: V(F - 40, 560, 510), knuckle: V(F + 12, 480, 630), radiusRod: V(F - 200, 218, 540), trailingArm: V(R - 420, 262, 585), rearArms: V(R + 70, 226, 330),
    rack: V(RACK.s, RACK.h, 0), column: V(1640, 720, 357), disc: V(F + 40, WHEEL_H + 98, 765), caliper: V(F - 145, WHEEL_H + 20, 780), hub: V(F, WHEEL_H - 40, 785), booster: V(1260, 884, 400), master: V(1060, 770, 418), modulator: V(1115, 815, -486),
    tank: V(3200, 330, 0), catalyst: V(1660, 200, -55), muffler: V(4180, 300, -330), radiator: V(330, 330, 300), fan: V(404, 450, -175), heater: V(1460, 680, 0),
    battery: V(595, 600, -560), fuses: V(1490, 620, 700),
  };

  const LOCK = STEER.turns * 180, tint = new THREE.Color();
  /** s: {on: {id: 0..1 highlight}, seen: {id: 0..1 drawn}, night, wheel (deg), steer (deg at the steering wheel), gear, bump, run, lamps, speed} */
  function update(s, car) {
    for (const [id, sys] of Object.entries(systems)) {
      const on = s.on[id] ?? 0, seen = Math.max(on, s.seen[id] ?? 0);sys.group.visible = seen > .01;
      if (!sys.group.visible) continue;
      const lit = id === 'cabin' || id === 'steering' && s.seat > 0, k = Math.max(on, lit && id === 'steering' ? s.seat : 0);
      const line = 1 - (s.solid?.[id] ?? 0);
      sys.materials.forEach((m, i) => { fade(m, line * seen * (.34 * (1 - s.seat) + (i ? .3 : .62) * k + .04), s.night);if (!lit) m.color.lerp(tint.copy(RED).lerp(RED_NIGHT, s.night), on * (i ? .7 : 1)); });
      // Each system draws itself, stroke by stroke, as its section arrives.
      const drawn = s.seen[id] ? 1 : s.reveal[id] ?? 1;for (const m of sys.drawn) m.geometry.instanceCount = Math.ceil(m.userData.count * drawn);
      for (const f of sys.flows) { f.points.visible = on > .02;if (f.points.visible) { f.points.material.opacity = on;f.points.material.size = f.points.userData.px * size.scale;f.run(s.run * 900 / f.length); } }
    }
    const road = s.steer / STEER.ratio, rackShift = -115 * Math.sin(road * D2R);
    car.wheels.forEach((w, i) => {
      const y = s.bump(i);
      const arc = w.front ? road * D2R : 0;w.hub.position.set(F - CRANK_S + (w.front ? 0 : R - F) + w.side * 88 * Math.sin(arc), w.y + y, w.side * TRACK - w.side * 88 * (1 - Math.cos(arc)));w.hub.rotation.y = w.front ? road * D2R : 0;w.spin.rotation.z = s.wheel * D2R;
      const c = corners[i], d = discs[i];
      c.lower.rotation.x = -c.side * Math.asin(y / 296);c.upper.rotation.x = -c.side * Math.asin(y / 156) * .98;c.knuckle.position.y = WHEEL_H - CRANK_H + y;c.knuckle.rotation.y = w.front ? road * D2R : 0;
      c.coil.scale.y = 1 - y / (c.length * .56);c.foot.position.y = y;
      d.g.position.y = WHEEL_H - CRANK_H + y;d.g.rotation.y = w.front ? road * D2R : 0;d.spin.rotation.z = s.wheel * D2R;
    });
    rack.position.z = rackShift;spinColumn.rotation.z = s.steer * D2R;
    const q = RATIOS[s.gear - 1], input = s.crank * D2R;
    spinMain.rotation.z = input;spinCounter.rotation.z = -input / q;spinDiff.rotation.z = input / q / FINAL;
    for (const h of halves) h.rotation.z = s.wheel * D2R;
    const box0 = 1 - (s.solid?.gearbox ?? 0);pairs.forEach((p, i) => { const on = (s.on.gearbox ?? 0) * box0, mine = i === s.gear - 1 && on > .3;p.lit.color.copy(RED);p.lit.opacity = on;fade(p.dim, Math.max(on, (s.seen.gearbox ?? 0) * (1 - s.seat) * box0) * .42, s.night);for (const m of p.meshes) m.material = mine ? p.lit : p.dim; });
    for (const f of fans) f.rotation.x = s.run * 26;
    for (const g of glows) g.material.opacity = s.lamps;
    panel.opacity = s.seat;veil.visible = s.seat > .01;for (const d of dials) d.material.opacity = s.seat * .55;
    needles[0].rotation.x = (130 - 200 * s.speed) * D2R;needles[1].rotation.x = (130 - 120 * s.speed) * D2R;
  }
  const mats = () => [...Object.values(systems).flatMap(s => s.materials), ...pairs.flatMap(p => [p.lit, p.dim])], widths = mats().map(m => m.linewidth);
  return {
    root, update, anchors, LOCK, RATIO: STEER.ratio,
    setSize(w, h) { size.scale = Math.min(1, Math.max(.6, w / 1100));mats().forEach((m, i) => { m.resolution.set(w, h);m.linewidth = widths[i] * size.scale; }); },
  };
}
