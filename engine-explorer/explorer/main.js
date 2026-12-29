// The car explorer. Two levels that work the same way: the whole Accord, and any of its eleven systems.
// At both you can turn it, see it complete, cut, inside or taken apart, and touch a part to read or hear about it.
// The earlier engine explorer, with every control, is still built as completo.html.
import {PART} from '../src/parts.js';
import ES from '../src/i18n/es.js';
import EN from '../src/i18n/en.js';
import {getLanguage, setLanguage} from '../src/i18n/locale.js';
import {GROUPS, LIST, PIECES} from './gearbox-pieces.js';
import {grain} from '../landing/grain.js';
import {createStage} from './stage.js';
import {engineGroups, IDS, nameOf, sheetOf, SYSTEMS, textOf, ways} from './systems.js';

const COPY = {
  es: {title: 'Accord 1993 en 3D', skip: 'Ir a la lista de partes', back: 'Accord 1993', size: 'Cambiar el tamaño del texto', canvas: 'Modelo en 3D. Usa las flechas para girarlo y los signos más y menos para acercarlo.', name: 'Accord EX 1993', does: 'Arrástralo para girarlo. Toca una parte para saber qué hace y entrar en ella.', inSystem: 'Toca una pieza para saber qué hace.', listen: 'Escuchar', enter: n => `Entrar: ${n}`, out: 'Volver al auto completo', whole: 'Ver todo', find: 'O elige una parte', findPiece: 'O elige una pieza', none: 'Todas', views: 'Cómo verlo', full: 'Completo', cut: 'Cortado', inside: 'Por dentro', apart: 'Desarmado', gears: 'Elegir la marcha', gear: n => `Marcha ${n}`, on: 'Ver en marcha', off: 'Detener', busy: 'Armando las piezas…', flat: 'Este navegador no puede mostrar el modelo en 3D. Elige una parte para saber qué hace.', soon: 'Las piezas sueltas de esta parte todavía no están listas. Por ahora puedes verla completa o cortada.', sheet: 'Ficha de la pieza', na: 'No disponible', approx: 'aproximado', shape: 'La forma sigue los planos de Honda. Lo que ellos no miden es aproximado.', facts: {where: 'Dónde está', connects: 'Con qué se une', moves: 'Cómo se mueve', qty: 'Cantidad', kind: 'Material', size: 'Medidas', limit: 'Límite de desgaste', pn: 'Número Honda', shape: 'Modelo 3D', source: 'Fuente'}},
  en: {title: '1993 Accord in 3D', skip: 'Go to the list of parts', back: 'Accord 1993', size: 'Change text size', canvas: '3D model. Use the arrow keys to turn it and plus and minus to zoom.', name: '1993 Accord EX', does: 'Drag to turn it. Tap a part to learn what it does and go inside.', inSystem: 'Tap a piece to learn what it does.', listen: 'Listen', enter: n => `Enter: ${n}`, out: 'Back to the whole car', whole: 'See it all', find: 'Or choose a part', findPiece: 'Or choose a piece', none: 'All', views: 'How to look at it', full: 'Whole', cut: 'Cut open', inside: 'Inside', apart: 'Taken apart', gears: 'Choose the gear', gear: n => `Gear ${n}`, on: 'See it move', off: 'Stop', busy: 'Putting the parts together…', flat: 'This browser cannot show the 3D model. Choose a part to learn what it does.', soon: 'The separate pieces of this part are not ready yet. For now you can see it whole or cut open.', sheet: 'Piece details', na: 'Not available', approx: 'approximate', shape: 'The shape follows Honda’s drawings. What they do not measure is approximate.', facts: {where: 'Where it is', connects: 'What it joins', moves: 'How it moves', qty: 'Quantity', kind: 'Material', size: 'Measurements', limit: 'Wear limit', pn: 'Honda number', shape: '3D model', source: 'Source'}},
};
const params = new URLSearchParams(location.search);
if (params.get('view') === 'assembly') location.replace('completo.html' + location.search); // old links to the assembly film

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], html = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** system: null is the whole car; hint: a system chosen but not entered; part: a piece of the open system */
const state = {system: null, view: 'full', part: null, hint: null, running: false, gear: 0};
let T, L, lang, stage = null;

const pieces = () => state.system === 'engine' ? engineGroups(L) : state.system === 'clutch' ? GROUPS.map(([g, name]) => [name[lang], PIECES[g].map(p => [p.id, p[lang].name])]) : null;
const known = (system, id) => system === 'engine' ? !!PART[id] : system === 'clutch' && LIST.some(p => p.id === id);
function subject() { // what the card is about
  if (state.part) { const s = sheetOf(state.system, state.part, lang, L);return {name: s.name, does: s.does, sheet: s}; }
  const id = state.system ?? state.hint;
  if (id) return {name: nameOf(id, lang), does: textOf(id, lang) + (SYSTEMS[id].full && state.system ? ' ' + T.inSystem : '')};
  return {name: T.name, does: html.classList.contains('no-3d') ? T.flat : T.does};
}
function facts(s) {
  const rows = {where: s.where, connects: s.connects, moves: s.moves, qty: s.qty, kind: s.kind && `${s.kind} (${T.approx})`, size: s.size, limit: s.limit, pn: s.pn, shape: T.shape, source: s.source.join('. ')};
  $('#facts').replaceChildren(...Object.entries(rows).map(([k, v]) => { const d = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd');a.textContent = T.facts[k];b.textContent = v || T.na;if (!v) b.className = 'na';d.append(a, b);return d; }));
}
function card() {
  const it = subject(), open = ways(state.system);
  $('#name').textContent = it.name;$('#does').textContent = it.does;$('#sheet').hidden = !it.sheet;if (it.sheet) facts(it.sheet);
  $('#out').hidden = !state.system;$('#enter').hidden = !state.hint;if (state.hint) $('#enter').textContent = T.enter(nameOf(state.hint, lang));
  $('#whole').hidden = !state.part && !state.hint;$('#soon').hidden = open.length === 4;$('#soon').textContent = T.soon;
  $('.find').hidden = open.length < 4 || state.system === 'body';$('#piece').value = state.part ?? state.hint ?? '';
  $('#run').textContent = state.running ? T.off : T.on;$('#run').hidden = !!SYSTEMS[state.system]?.still;$('.gears').hidden = state.system !== 'clutch';
  for (const b of $$('[data-view]')) { b.setAttribute('aria-pressed', String(b.dataset.view === state.view));b.disabled = !open.includes(b.dataset.view); }
  const ground = SYSTEMS[state.system]?.ground;html.dataset.ground = ground ? 'deep' : 'day';if (ground) html.style.setProperty('--ground', ground);drawing(state.system);
  document.querySelector('meta[name=theme-color]').content = ground ?? '#cdd3d5';
}
// The giant outline of what is open, behind the model, as on the landing.
const PLAN = {body: 'car', clutch: 'box'}, plans = new Map();
function drawing(system) {
  const id = PLAN[system] ?? system ?? 'whole';
  if (!plans.has(id)) { const i = new Image();i.className = 'plan';i.alt = '';i.dataset.plan = id;i.src = `assets/landing/plans/${id}.webp`;$('.plans').append(i);plans.set(id, i);i.offsetWidth; }
  for (const [k, i] of plans) i.classList.toggle('on', k === id);
}
function options() {
  const groups = pieces();$('#find').textContent = groups ? T.findPiece : T.find;
  $('#piece').replaceChildren(new Option(T.none, ''), ...groups ? groups.map(([name, list]) => { const g = document.createElement('optgroup');g.label = name;g.append(...list.map(([id, n]) => new Option(n, id)));return g; }) : IDS.map(id => new Option(nameOf(id, lang), id)));
}
function translate() {
  lang = getLanguage();T = COPY[lang];L = lang === 'en' ? EN : ES;html.lang = lang;document.title = T.title;window.speechSynthesis?.cancel();
  for (const n of $$('[data-i18n]')) n.textContent = T[n.dataset.i18n];
  for (const n of $$('[data-i18n-aria]')) n.setAttribute('aria-label', T[n.dataset.i18nAria]);
  for (const b of $$('[data-language]')) b.setAttribute('aria-pressed', String(b.dataset.language === lang));
  for (const b of $$('[data-gear]')) b.setAttribute('aria-label', T.gear(b.dataset.gear));
  for (const b of $$('#pins button')) b.textContent = nameOf(b.dataset.system, lang);
  options();card();
}
function change(next, instant) {
  const system = state.system;Object.assign(state, next);if (!ways(state.system).includes(state.view)) state.view = 'full';
  window.speechSynthesis?.cancel();if (system !== state.system) { state.gear = 0;options(); }card();$('main').scrollTop = 0;stage?.show(instant);
}
const link = system => { const u = new URL(location.href);u.search = system ? '?system=' + system : '';return u; };
function go(system) { // the browser's own back button also returns to the car
  if (system) history.pushState({system}, '', link(system));else history.replaceState({}, '', link(null));
  change({system, view: 'full', part: null, hint: null, running: !!system && !still && !SYSTEMS[system].still});
  if (system) $('#out').focus({preventScroll: true});scrollTo({top: 0, behavior: still ? 'auto' : 'smooth'});
}
/** a tap on the model, a name on it, or a choice in the list */
function choose(system, piece) {
  if (state.system) return change({part: piece && known(state.system, piece) ? piece : null});
  change({hint: system && IDS.includes(system) ? system : null});
}

for (const b of $$('[data-language]')) b.addEventListener('click', () => { setLanguage(b.dataset.language);translate(); });
addEventListener('f22:language', translate);
for (const b of $$('[data-view]')) b.addEventListener('click', () => change({view: b.dataset.view, part: null, hint: null}));
for (const b of $$('[data-gear]')) b.addEventListener('click', () => { state.gear = +b.dataset.gear === state.gear ? 0 : +b.dataset.gear;state.running = true;card();stage?.wake(); });
$('#piece').addEventListener('change', e => state.system ? choose(null, e.target.value) : choose(e.target.value));
$('#whole').addEventListener('click', () => { change({part: null, hint: null});$('#piece').focus({preventScroll: true}); });
$('#enter').addEventListener('click', () => go(state.hint));$('#out').addEventListener('click', () => go(null));
$('#run').addEventListener('click', () => { state.running = !state.running;card();stage?.wake(); });
$('#listen').addEventListener('click', () => {
  const s = window.speechSynthesis, p = subject();if (!s) return;if (s.speaking) return s.cancel();
  const u = new SpeechSynthesisUtterance(`${p.name}. ${p.does}`);u.lang = lang === 'es' ? 'es-ES' : 'en-US';u.rate = .92;s.speak(u);
});
addEventListener('keydown', e => { if (e.key !== 'Escape') return;if (state.part || state.hint) change({part: null, hint: null});else if (state.system) go(null); });
addEventListener('popstate', () => { const s = new URLSearchParams(location.search).get('system');change({system: IDS.includes(s) ? s : null, view: 'full', part: null, hint: null, running: false}); });
let size = 0;try { size = Number(localStorage.getItem('f22.simpleSize')) || 0; } catch {}
const resizeText = () => { html.dataset.size = size; };resizeText();
$('#size').addEventListener('click', () => { size = (size + 1) % 3;resizeText();try { localStorage.setItem('f22.simpleSize', size); } catch {} });

// Names standing on the model
for (const id of IDS) { const b = document.createElement('button');b.type = 'button';b.dataset.system = id;b.tabIndex = -1;b.hidden = true;b.addEventListener('click', () => choose(id));$('#pins').append(b); }
/** names stand in a column on each side of the model, with a line to what they name */
function placePins(list) {
  const lines = $('#leads'), all = [...$('#pins').querySelectorAll('button')], at = (list ?? []).sort((a, b) => a[1] - b[1]);
  for (const b of all) b.hidden = !at.some(p => p[0] === b.dataset.system);
  if (!at.length) { if (lines.childElementCount) lines.replaceChildren();return; }
  const w = innerWidth, h = innerHeight, half = Math.ceil(at.length / 2), left = $('.card').getBoundingClientRect().right + 20, right = w - $('.back').getBoundingClientRect().left;let d = '', dots = '';
  for (const [side, column] of [[0, at.slice(0, half)], [1, at.slice(half)]]) {
    column.sort((a, b) => a[2] - b[2]).forEach(([id, x, y], i) => {
      const b = all.find(b => b.dataset.system === id), bw = b.offsetWidth, top = h * (.17 + .62 * (i + .5) / column.length), bx = side ? right - bw : left;
      b.style.transform = `translate(${bx.toFixed(1)}px,${(top - b.offsetHeight / 2).toFixed(1)}px)`;d += `M${(side ? bx : bx + bw).toFixed(1)} ${top.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`;dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5"/>`;
    });
  }
  lines.innerHTML = `<path d="${d}"/>${dots}`;
}
grain($('.grain'));

{ // where the address says to start; links from the earlier engine page still work
  const s = params.get('system'), p = params.get('part'), v = params.get('view') === 'crank' ? 'inside' : params.get('view');
  if (IDS.includes(s)) state.system = s;else if (p && known('engine', p) || params.get('view') === 'crank') state.system = 'engine';
  if (ways(state.system).includes(v)) state.view = v;if (known(state.system, p)) state.part = p;
}
translate();
requestAnimationFrame(() => setTimeout(() => {
  try {
    stage = createStage($('#stage'), state, {still, onPick: choose, onBusy: b => { const t = b ? T.busy : '';if ($('#busy').textContent !== t) $('#busy').textContent = t; }, onFrame: ({gear, pins}) => { placePins(pins);if (state.system === 'clutch') for (const b of $$('[data-gear]')) b.setAttribute('aria-pressed', String(+b.dataset.gear === gear)); }});
    stage.lost(() => { stage = null;html.classList.add('no-3d');card(); });html.classList.add('ready');
  } catch (error) { console.warn('3D is unavailable; the texts still work.', error);html.classList.add('no-3d');card(); }
}, 30));
window.__engine = {state, info: () => stage?.info()}; // for visual checks
