// How a sheet is written: one line per language, "name | what it does | where | what it joins | how it moves".
// Part numbers and quantities come from the 1993 Accord EX 4-door 5-speed parts catalogue, measurements from Honda's
// books. The material is the usual one for such a piece, so the page always calls it approximate. What no source
// gives stays null, and the page says it is not available.
const CAT = {es: 'Catálogo de piezas Honda, Accord EX 1993 de 4 puertas y 5 marchas', en: 'Honda parts catalogue, 1993 Accord EX 4-door 5-speed'};
export const M93 = {es: 'Tabla de medidas Honda 1993, mercado fuera de EE. UU.', en: 'Honda measurement table 1993, market outside the USA'};
export const M91 = {es: 'Manual de taller Honda 1991, mercado fuera de EE. UU.', en: 'Honda workshop manual 1991, market outside the USA'};
export const OWN = {es: 'Manual del propietario Honda 1993', en: 'Honda owner’s manual 1993'};
const KIND = {alloy: ['Aluminio', 'Aluminium'], steel: ['Acero', 'Steel'], iron: ['Hierro fundido', 'Cast iron'], rubber: ['Goma', 'Rubber'], bush: ['Acero y goma', 'Steel and rubber'], plastic: ['Plástico', 'Plastic'], glass: ['Vidrio', 'Glass'], copper: ['Cobre con funda de plástico', 'Copper with a plastic sheath'], mixed: ['Metal y plástico', 'Metal and plastic'], lens: ['Plástico transparente', 'Clear plastic'], lining: ['Acero con forro de fricción', 'Steel with friction lining'], cloth: ['Tela y espuma sobre acero', 'Cloth and foam over steel'], web: ['Fibra tejida', 'Woven fibre'], carpet: ['Alfombra', 'Carpet'], paper: ['Papel filtrante', 'Filter paper'], ceramic: ['Acero con núcleo cerámico', 'Steel with a ceramic core'], belt: ['Goma reforzada', 'Reinforced rubber'], leather: ['Material flexible tipo cuero', 'Soft leather-like material']};
const FIXED = ['No se mueve.', 'It does not move.'], KEYS = ['name', 'does', 'where', 'connects', 'moves'];
const read = (line, i) => { const a = line.split('|').map(x => x.trim());a[4] ??= FIXED[i];return Object.fromEntries(KEYS.map((k, j) => [k, a[j]])); }, pair = x => x && {es: x[0], en: x[1]};
/** away: where it goes when the system is taken apart, in mm: back, up, and out from the middle of the car.
 *  more: {size, limit: [es, en], from: the book they come from, nodes: names it has in the model when they are not its id} */
export const P = (id, away, kind, qty, pn, es, en, {size, limit, from, nodes = [id]} = {}) => ({id, away, nodes, kind: pair(KIND[kind]), qty, pn, es: read(es, 0), en: read(en, 1), size: pair(size), limit: pair(limit), source: [...pn ? [CAT] : [], ...from ? [from].flat() : []]});
