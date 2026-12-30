// Drives the machine with no screen: does it start, stall, pull away, shift, hold a speed and stop like a car?
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createMachine, fullTorque, mph, reduction, RPM, WHEEL_R} from '../drive/machine.js';
import {FINAL, RATIOS, STEER} from '../drive/ratios.js';

const landing = fs.readFileSync(new URL('../landing/car-systems.js', import.meta.url), 'utf8');
assert.ok(landing.includes(`RATIOS = [${RATIOS.map(x => String(x).replace(/^0/, '')).join(', ')}], FINAL = ${FINAL}`), 'same gear ratios as the landing');
assert.ok(landing.includes(`STEER = {turns: ${STEER.turns}, ratio: ${STEER.ratio}}`), 'same steering as the landing');

const rig = () => {
  const m = createMachine(), c = {key: 1, clutch: 0, gas: 0, brake: 0, steer: 0}, seen = [];
  const run = (t, f) => { for (let i = 0; i < t * 60; i++) { f?.(i / 60 / t);seen.push(...m.step(1 / 60, c).map(e => e.type)); } };
  return {m, s: m.s, c, seen, run, start() { c.clutch = 1;c.key = 2;run(2);c.key = 1;run(3); }};
};
{ const r = rig();r.c.key = 2;r.run(2);assert.equal(r.s.running, false);assert.ok(r.seen.includes('needClutch'), 'the starter waits for the clutch pedal'); }
{ const r = rig();r.start();assert.ok(r.s.running, 'starts');const rpm = r.s.engine * RPM;assert.ok(rpm > 700 && rpm < 1100, 'idles, ' + rpm);
  r.run(20);r.c.key = 0;r.run(3);assert.equal(r.s.running, false);assert.equal(r.s.engine, 0, 'key off stops it'); }
{ const r = rig();r.start();assert.ok(r.m.shift(1));r.run(.5);r.c.clutch = 0;r.run(1);assert.ok(r.seen.includes('stall'), 'dropping the clutch with no gas stalls it');r.run(3);assert.ok(Math.abs(r.s.v) < .1); }
{ const r = rig();r.start();r.c.clutch = 0;r.run(.3);assert.equal(r.m.shift(1), false);r.run(.1);assert.ok(r.seen.includes('grind'), 'no clutch, no gear'); }
{ const r = rig();r.start();r.c.gas = 1;r.run(4);assert.ok(r.s.engine * RPM < 6900 && r.s.engine * RPM > 6000, 'the limiter holds free revs ' + r.s.engine * RPM); }
{ // pull away and go through the gears
  const r = rig();r.start();r.m.shift(1);r.c.gas = .35;r.run(1, k => { r.c.clutch = 1 - k; });r.run(1);assert.ok(r.s.running && r.s.v > 1.5, 'pulls away');
  let t = 2, sixty = 0;r.c.gas = 1;
  for (let g = 1; g <= 5; g++) {
    r.m.shift(g);r.c.clutch = 0;r.c.gas = 1;
    for (let i = 0; i < 1200 && r.s.engine * RPM < 6200; i++) { r.run(1 / 60);t += 1 / 60;if (!sixty && mph(r.s.v) > 60) sixty = t; }
    const want = r.s.engine / reduction(g) * WHEEL_R;assert.ok(Math.abs(want - r.s.v) < .35, 'road speed follows the ratio in gear ' + g);
    if (g < 5) { r.c.gas = 0;r.c.clutch = 1;r.run(.25);t += .25;assert.ok(r.m.shift(g + 1), 'takes ' + (g + 1)); }
  }
  assert.ok(sixty > 7 && sixty < 12, '0-60 mph in ' + sixty.toFixed(1));r.run(40);assert.ok(mph(r.s.v) > 110 && mph(r.s.v) < 140, 'top speed ' + mph(r.s.v).toFixed(0));
  assert.equal(r.m.shift(-1), false, 'fifth to reverse is locked out');
  r.c.gas = 0;r.c.clutch = 1;r.c.brake = 1;const x = r.s.distance;r.run(12);assert.equal(r.s.v, 0, 'brakes to a stop');assert.ok(r.s.running, 'still running with the clutch in');
  console.log(`0-60 mph ${sixty.toFixed(1)} s, stops in ${(r.s.distance - x).toFixed(0)} m from top speed`);
}
{ const r = rig();r.start();r.m.shift(-1);r.c.gas = .3;r.run(1, k => { r.c.clutch = 1 - k; });r.run(1);assert.ok(r.s.v < -1, 'reverses'); }
{ const r = rig();r.start();r.m.shift(1);r.c.gas = .3;r.run(1, k => { r.c.clutch = 1 - k; });r.c.steer = 3;r.run(3);assert.ok(r.s.heading > .1 && r.s.z > 0, 'steers left'); }
for (const [rpm, nm] of [[4500, 192.5], [5600, 178]]) assert.equal(fullTorque(rpm), nm);
console.log('drive: ok');
