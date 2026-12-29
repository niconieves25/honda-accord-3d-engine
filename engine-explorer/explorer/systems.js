// The eleven systems: which solid parts each one is made of, its ground colour and what it can do so far.
import {copy} from '../landing/copy.js';
import {LIST} from './gearbox-pieces.js';
import {PARTS, SYSTEMS as ENGINE_GROUPS} from '../src/parts.js';

/** sets: what is drawn; jobs: what the worker has to make; cut: the axis the section slides along; az, el: where to look from */
export const SYSTEMS = {
  body: {copy: 'body', sets: ['body', 'lamps', 'wheels'], jobs: ['body', 'lamps', 'wheel'], ground: null, az: 128, el: 14},
  engine: {copy: 'engine', sets: ['engine'], jobs: [], ground: '#372e28', az: -50, el: 20, full: true},
  clutch: {copy: 'clutch', sets: ['box', 'bell', 'case', 'lines', 'clutch'], jobs: ['gears', 'bell', 'case', 'release', 'lines'], ground: '#343d45', az: -118, el: 20, full: true},
  drive: {copy: 'drive', sets: ['drive'], jobs: ['drive'], ground: '#373b28', az: 200, el: 22},
  suspension: {copy: 'suspension', sets: ['corners'], jobs: ['front', 'rear'], ground: '#1f413b', az: 128, el: 22},
  steering: {copy: 'steering', sets: ['steering'], jobs: ['steering'], ground: '#253757', az: 128, el: 22},
  brakes: {copy: 'brakes', sets: ['corners', 'hydraulics'], jobs: ['front', 'rear', 'hydraulics'], ground: '#4a1c1f', az: 128, el: 24},
  fuel: {copy: 'fuel', sets: ['fuel'], jobs: ['exhaust', 'fuel'], ground: '#4a381a', az: 128, el: 26, still: true},
  cooling: {copy: 'cooling', sets: ['cooling'], jobs: ['cooling', 'climate'], ground: '#1a4452', az: 236, el: 18},
  electric: {copy: 'electric', sets: ['electric', 'lamps'], jobs: ['electric', 'lamps'], ground: '#2a2449', az: 128, el: 24},
  cabin: {copy: 'cabin', sets: ['cabin'], jobs: ['dash', 'seats'], ground: '#38353b', az: 128, el: 26},
};
export const IDS = Object.keys(SYSTEMS);
/** ways to look that a system already has; the rest are being made */
export const ways = id => !id || id === 'body' || SYSTEMS[id].full ? ['full', 'cut', 'inside', 'apart'] : ['full', 'cut'];
export const nameOf = (id, lang) => copy[lang]['nav_' + id];
const OWN = {engine: {es: 'Cuatro cilindros en línea, montados de lado a lado entre las ruedas delanteras. Queman gasolina para hacer girar el cigüeñal.', en: 'Four cylinders in a row, mounted sideways between the front wheels. They burn petrol to turn the crankshaft.'}};
export const textOf = (id, lang) => OWN[id]?.[lang] ?? copy[lang][id + 'Text'];

const NUMBER = {rings: 4, wristPins: 4, rods: 4, pistons: 4, intakeValves: 8, exhaustValves: 8, exhaustRockers: 8, intakeRockers: 4, rockerShafts: 2, injectors: 4, plugLeads: 4, sparkPlugs: 4, iabButterflies: 4, crankFlange: null, psHose: null, distributor: 1, thermostat: 1, crankPulley: 1, engineMount: null};
const ALLOY = ['block', 'head', 'pistons', 'bearingBridge', 'throttleBody', 'plenum', 'runners'], STEEL = ['crankshaft', 'rods', 'wristPins', 'camshaft', 'intakeValves', 'exhaustValves', 'rockerShafts', 'balancerFront', 'balancerRear', 'flywheel', 'heatShield', 'oilPan'];
const KIND = id => ALLOY.includes(id) ? {es: 'Aluminio', en: 'Aluminium'} : STEEL.includes(id) ? {es: 'Acero', en: 'Steel'} : ['timingBelt', 'balancerBelt', 'accessoryBelts'].includes(id) ? {es: 'Goma reforzada', en: 'Reinforced rubber'} : null;
const SIZE = {pistons: ['Cilindro: 85 mm. Recorrido: 95 mm', 'Bore: 85 mm. Stroke: 95 mm'], block: ['Cilindros: 85 mm de ancho. Cilindrada: 2156 cc', 'Bores: 85 mm. Displacement: 2156 cc'], crankshaft: ['Recorrido: 95 mm', 'Stroke: 95 mm'], timingBelt: ['113 dientes, 24 mm de ancho', '113 teeth, 24 mm wide']};
const BOOK = {es: 'Catálogo de piezas Honda, Accord EX 1993 de 5 marchas', en: 'Honda parts catalogue, 1993 Accord EX 5-speed'}, OWNER = {es: 'Manual del propietario Honda 1993', en: 'Honda owner’s manual 1993'};

/** the same sheet for a piece of any system; null means the sources do not give it */
export function sheetOf(system, id, lang, L) {
  if (system === 'clutch') { const p = LIST.find(p => p.id === id);return {...p[lang], qty: p.qty, kind: p.kind?.[lang], size: p.size?.[lang], limit: p.limit?.[lang], pn: p.pn, source: p.source.map(s => s[lang])}; }
  const p = PARTS.find(p => p.id === id), t = L.parts[id], s = SIZE[id];
  return {...t, qty: id in NUMBER ? NUMBER[id] && String(NUMBER[id]) : '1', kind: KIND(id)?.[lang], size: s && s[lang === 'es' ? 0 : 1], limit: null, pn: p.oem.map(o => o.pn).join(', ') || null, source: [BOOK, ...s && id !== 'timingBelt' ? [OWNER] : []].map(x => x[lang])};
}
export const engineGroups = (L) => ENGINE_GROUPS.map(s => [L.systems[s], PARTS.filter(p => p.system === s).map(p => [p.id, L.parts[p.id].name])]);
