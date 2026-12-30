// Every sheet of the car, by system: {drive: [[{es, en}, [piece, …]], …], …}. The engine keeps its own in src/parts.js.
import {GROUPS, PIECES} from '../gearbox-pieces.js';
import body from './body.js';
import brakes from './brakes.js';
import cabin from './cabin.js';
import cooling from './cooling.js';
import drive from './drive.js';
import electric from './electric.js';
import fuel from './fuel.js';
import steering from './steering.js';
import suspension from './suspension.js';

export const SHEETS = {body, clutch: GROUPS.map(([g, name]) => [name, PIECES[g]]), drive, suspension, steering, brakes, fuel, cooling, electric, cabin};
/** piece id: its sheet, and the system it belongs to */
export const SHEET = {}, OWNER = {};
/** name in the model: piece id */
export const ID = {};
for (const [system, groups] of Object.entries(SHEETS)) for (const [, list] of groups) for (const p of list) { SHEET[p.id] = p;OWNER[p.id] = system;if (system !== 'clutch') for (const n of p.nodes) ID[n] = p.id; }
/** what turns to x-ray in the inside view, so what it covers can be seen */
export const COVER = {
  drive: ['cup', 'bootIn', 'bootOut', 'support', 'outerJoint'],
  suspension: ['frontSpring', 'rearSpring', 'frontStop', 'rearStop', 'fork', 'knuckle', 'rearKnuckle', 'caliper', 'caliperBracket', 'rearCaliper', 'disc', 'rearDisc', 'splash', 'pads', 'rearPads'],
  steering: ['rackHousing', 'cylinder', 'rackBoot', 'columnTube', 'columnCover', 'steerWheel', 'airbag'],
  brakes: ['caliper', 'rearCaliper'],
  fuel: ['tank', 'catShield', 'floorShields', 'airCover', 'airBox', 'filler'],
  cooling: ['radShroud', 'condShroud', 'heaterUnit', 'evaporator', 'blower', 'radiator'],
  electric: [],
  cabin: ['dash', 'console', 'seatCushion', 'seatBack', 'headrest', 'rearCushion', 'rearBack', 'kneePanel', 'gloveBox'],
};
for (const k in COVER) COVER[k] = new Set(COVER[k]);
