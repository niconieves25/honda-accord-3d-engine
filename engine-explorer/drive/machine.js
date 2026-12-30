// The whole car as one machine. The controls go in, a single state comes out, and every part, needle and
// sound is posed from that state. Nothing here draws anything.
//
// Sources. Gear ratios and final drive: Honda's 1993 figures. Reverse ratio, steering ratio, wheelbase, weight and drag
// coefficient: Honda's 1990 Accord release. Power and torque peaks (140 hp at 5,600, 142 lb-ft at 4,500): 1993 brochure.
// The starter only turns with the clutch pedal down, and fifth to reverse is locked out: 1993 owner's manual.
// APPROXIMATE: the shape of the torque curve between those peaks, engine friction and inertia, how much the clutch can
// carry, frontal area, tyre grip and brake force. They are set so the car behaves like one, not measured from it.
import {FINAL, RATIOS, STEER} from './ratios.js';

export const RPM = 30 / Math.PI, WHEEL_R = .304, BASE = 2.72, MASS = 1326 + 75;
export const REVERSE = 3, IDLE = 760, STALL = 380, CUT = 6700;
const CURVE = [[0, 0], [400, 70], [800, 118], [1500, 150], [2500, 172], [3500, 186], [4500, 192.5], [5600, 178], [6300, 152], [7200, 100]];
const INERTIA = .17, CARRIES = 330, CDA = .33 * 2.02, ROLLING = .012 * MASS * 9.81, GRIP = .82 * 9.81;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), toward = (a, b, d) => Math.abs(b - a) <= d ? b : a + Math.sign(b - a) * d;
const smooth = x => { x = clamp(x);return x * x * (3 - 2 * x); };
export const fullTorque = rpm => { for (let i = 1; i < CURVE.length; i++) if (rpm <= CURVE[i][0]) { const [a, p] = CURVE[i - 1], [b, q] = CURVE[i];return p + (q - p) * (rpm - a) / (b - a); } return 0; };
/** torque the engine eats by itself: friction, pumping, belts */
export const dragTorque = rpm => 16 + rpm * .0052;
/** share of full torque for a pedal position: a little gas nearly fills the engine at low revs */
export const fill = (gas, rpm) => { const k = 1.2 + 4500 / (rpm + 500);return (1 - Math.exp(-gas * k)) / (1 - Math.exp(-k)); };
/** how much of the clutch has hold, from pedal travel (1 = on the floor) */
export const bite = pedal => 1 - smooth((pedal - .22) / .46);
/** total reduction in a gear; reverse is negative and neutral is 0 */
export const reduction = gear => gear > 0 ? RATIOS[gear - 1] * FINAL : gear < 0 ? -REVERSE * FINAL : 0;

export function createMachine() {
  const s = {
    key: 0, running: false, cranking: false, engine: 0, input: 0, v: 0, gear: 0, clutch: 0, gas: 0, brake: 0, steer: 0,
    crankAngle: 0, inputAngle: 0, wheelAngle: 0, x: 0, z: 0, heading: 0, slot: {1: 0, 2: 0, 3: 0, 4: 0, 5: 0, [-1]: 0},
    push: 0, side: 0, slip: 0, load: 0, temp: .12, distance: 0,
  };
  let crank = 0, idle = .1, grace = 0, events = [];
  const say = (type, more) => events.push({type, ...more});

  /** asks the lever for a gear: true if it goes in */
  function shift(gear) {
    if (gear === s.gear) return true;
    if (gear === 0) { s.gear = 0;say('shift', {gear});return true; }
    if (gear < 0 && (s.gear === 5 || s.v > 1.2)) { say('locked');return false; }
    if (gear > 0 && s.v < -1.2) { say('locked');return false; }
    // With the clutch holding, the gears only mesh if both sides already turn at the same speed.
    const wants = s.v / WHEEL_R * reduction(gear);
    if (bite(s.clutch) > .25 && s.engine * RPM > 60 && Math.abs(wants - s.engine) * RPM > 260) { say('grind');return false; }
    if (gear < 0 && s.gear > 0 && Math.abs(s.v) > .6) { say('grind');return false; }
    s.gear = gear;say('shift', {gear});return true;
  }

  function sub(dt, c) {
    const rpm = s.engine * RPM, hold = bite(s.clutch), G = reduction(s.gear);
    // ---- engine: starter, combustion, its own drag
    let torque = 0;const ready = s.clutch > .85;
    s.cranking = c.key === 2 && !s.running && ready;
    if (s.cranking) { torque += clamp((235 - rpm) * 1.6, 0, 110);crank += dt;if (crank > .75 && rpm > 150) { s.running = true;idle = .16;grace = .9;say('start'); } } else crank = 0;
    if (s.running) {
      if (c.key === 0) { s.running = false;say('off'); }
      else if (rpm < STALL && (grace -= dt) < 0) { s.running = false;say('stall'); }
    }
    if (s.running) {
      if (rpm > IDLE) grace = Math.min(grace, 0);
      idle = clamp(idle + (IDLE + 260 * (1 - s.temp) ** 3 - rpm) * dt * .0011, .02, .3); // idle valve, a little higher while cold
      const open = Math.max(grace > 0 ? .45 : clamp(idle + (IDLE - rpm) * .0009, 0, .34), fill(s.gas, rpm)), cut = rpm > CUT ? 0 : 1;
      s.load = open * cut;torque += s.load * (fullTorque(rpm) + dragTorque(rpm));
    } else s.load = 0;
    const eats = dragTorque(rpm) * (s.running ? 1 : 1.5), still = Math.abs(s.engine) < 1;

    // ---- clutch: friction that carries what it can, and slips above that
    let through = 0;
    if (G) { s.input = s.v / WHEEL_R * G;s.slip = s.engine - s.input;const cap = CARRIES * hold;through = clamp(s.slip * 130, -cap, cap); }
    else { s.input += (s.engine - s.input) * Math.min(1, dt * (hold * 60)) - s.input * dt * (1 - hold) * .9;s.slip = s.engine - s.input; }
    let turn = torque - through;
    if (still && Math.abs(turn) <= eats) s.engine = 0;
    else { const w = s.engine + turn / INERTIA * dt, d = eats / INERTIA * dt;s.engine = w > 0 ? Math.max(0, w - d) : Math.min(0, w + d); }

    // ---- road: what the wheels push, minus air, rolling and brakes
    const drive = clamp(through * G * .9 / WHEEL_R, -MASS * GRIP * .62, MASS * GRIP * .62), air = .5 * 1.2 * CDA * s.v * Math.abs(s.v);
    const free = s.v + (drive - air) / MASS * dt, hard = (ROLLING * (Math.abs(s.v) > .02 || drive ? 1 : 2) + s.brake * MASS * GRIP) / MASS * dt, was = s.v;
    s.v = free > 0 ? Math.max(0, free - hard) : Math.min(0, free + hard);
    s.push += ((s.v - was) / dt - s.push) * Math.min(1, dt * 9);
    // ---- angles, kept as running totals so nothing jumps
    s.crankAngle += s.engine * dt;s.inputAngle += s.input * dt;s.wheelAngle += s.v / WHEEL_R * dt;
    const road = s.steer / STEER.ratio, rate = s.v * Math.tan(road) / BASE, limit = GRIP * .9 / Math.max(2, Math.abs(s.v)), yaw = clamp(rate, -limit, limit);
    s.side += (yaw * s.v - s.side) * Math.min(1, dt * 7);s.heading += yaw * dt;
    s.x -= Math.cos(s.heading) * s.v * dt;s.z += Math.sin(s.heading) * s.v * dt;s.distance += Math.abs(s.v) * dt;
  }

  /** c: {key 0 off, 1 on, 2 start; clutch, gas, brake 0..1; steer in radians at the steering wheel} */
  function step(dt, c) {
    events = pending;pending = [];const list = events;
    dt = Math.min(dt, .1);s.key = c.key;s.clutch = c.clutch;s.gas = c.gas;s.brake = c.brake;s.steer = clamp(c.steer, -STEER.turns * Math.PI, STEER.turns * Math.PI);
    if (c.key === 2 && !s.running && c.clutch < .85 && !asked) say('needClutch');asked = c.key === 2;
    const n = Math.max(1, Math.ceil(dt / .001));for (let i = 0; i < n; i++) sub(dt / n, c);
    s.temp = clamp(s.temp + (s.running ? dt / 110 : -dt / 600), .1, 1);
    for (const g of [1, 2, 3, 4, 5, -1]) s.slot[g] = toward(s.slot[g], g === s.gear ? 1 : 0, dt * 7);
    return list;
  }
  let pending = [], asked = false;
  return {s, step, shift: g => { const mine = events;events = pending;const ok = shift(g);pending = events;events = mine;return ok; }};
}
export const mph = v => Math.abs(v) * 2.23694;
