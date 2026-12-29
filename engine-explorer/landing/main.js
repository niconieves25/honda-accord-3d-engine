import {getLanguage, setLanguage} from '../src/i18n/locale.js';
import {copy} from './copy.js';
import {createStoryStage, ease} from './story-stage.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const html = document.documentElement, film = $('.film'), sections = $$('main>section'), panels = sections.map(s => $('.panel', s));
const pinIds = Object.keys(copy.es.pins);
// Which section each label of the car belongs to; engine labels appear with the exploded view instead.
const PIN_AT = {wheelbase: 1, length: 1, gears: 11, diff: 11, shiftFork: 11, synchro: 11, flywheelPin: 11, discPin: 11, platePin: 11, release: 11, joint: 12, midshaft: 12, upperArm: 13, lowerArm: 13, spring: 13, knuckle: 13, radiusRod: 13, trailingArm: 13, rearArms: 13, rack: 14, column: 14, tieRod: 14, disc: 15, caliper: 15, hub: 15, booster: 15, master: 15, modulator: 15, tank: 16, catalyst: 16, muffler: 16, radiator: 17, fan: 17, heater: 17, battery: 18, fuses: 18, relays: 18, starter: 18};
// Labels that only make sense for part of their section.
const PIN_SPAN = {battery: [.12, .92], fuses: [.12, .5], relays: [.6, .92], starter: [.6, .92], tank: [.76, .97], muffler: [.76, .97], catalyst: [.5, .74], radiator: [.16, .52], heater: [.16, .52], fan: [.6, .9], wheelbase: [.06, .28], length: [.06, .28], rack: [.56, .86], tieRod: [.56, .86], column: [.2, .42], gears: [.5, .86], diff: [.5, .86], shiftFork: [.5, .86], synchro: [.5, .86], flywheelPin: [.16, .35], discPin: [.16, .35], platePin: [.16, .35], release: [.16, .35], upperArm: [.2, .46], lowerArm: [.2, .46], spring: [.2, .46], knuckle: [.2, .46], radiusRod: [.2, .46], trailingArm: [.6, .78], rearArms: [.6, .78], disc: [.32, .46], caliper: [.32, .46], hub: [.32, .46], booster: [.6, .78], master: [.6, .78], modulator: [.6, .78]};
// Labels that hang to the left when there is room, so they do not cover a neighbour.
const PIN_LEFT = new Set(['tank', 'spring', 'radiusRod', 'trailingArm', 'caliper', 'master', 'flywheelPin', 'platePin', 'gears']);
const pins = Object.fromEntries(pinIds.map(id => { const p = document.createElement('span');p.className = 'pin';p.dataset.part = id;p.append(document.createElement('b'));$('.pins').append(p);return [id, p]; }));

let words = copy.es;
function translate(language) {
  const text = copy[language] || copy.es;
  words = text;html.lang = language;document.title = text.title;
  for (const n of $$('[data-i18n]')) n.textContent = text[n.dataset.i18n];
  for (const n of $$('[data-i18n-aria]')) n.setAttribute('aria-label', text[n.dataset.i18nAria]);
  for (const b of $$('[data-language]')) b.setAttribute('aria-pressed', String(b.dataset.language === language));
  for (const id of pinIds) pins[id].firstChild.textContent = text.pins[id];
}
for (const b of $$('[data-language]')) b.addEventListener('click', () => { setLanguage(b.dataset.language);translate(b.dataset.language);measure();wake(); });
for (const e of ['pageshow', 'storage']) addEventListener(e, () => translate(getLanguage()));

const calm = matchMedia('(prefers-reduced-motion: reduce)');
// With reduced motion each section shows one still picture instead of a moving camera.
const STILLS = [0, 1.44, 2.3, 3.4, 4.5, 5.55, 6.6, 7.12, 8.5, 9.5, 10.5, 11.7, 12.5, 13.36, 14.36, 15.4, 16.62, 17.36, 18.5, 20, 21];
const layers = $('.layers'), links = $$('.layers a'), linkAt = links.map(a => sections.findIndex(s => '#' + s.id === a.hash));
const slide = $('.slide-type'), slideText = $('span', slide), plate = $('.nameplate'), depth = $('.depth'), scrim = $('.scrim'), ember = $('.ember'), cycle = $('.cycle'), cycleName = $('span', cycle), degrees = $('b', cycle), fill = $('i', cycle), firing = $$('.firing li'), gears = $$('.gears li'), ratio = $('.ratio'), menuButton = $('.menu-button');
const wide = matchMedia('(min-width:1101px) and (min-aspect-ratio:9/10) and (min-height:621px)');
const TURNS_PER_WHEEL_TURN = [13, 7, 5, 4, 3];

const canvas = $('#stage'), pinWidth = {};
/** Names sit up and to the right of their point; near the edge they slide back along the leader line, and flip only if they must. */
function placePin(id, px, call) {
  const vw = innerWidth, p = pins[id], room = vw - (wide.matches ? 190 : 8) - px - pinWidth[id];
  const left = call ? PIN_LEFT.has(id) && px > pinWidth[id] + 45 || px + 45 > vw - (wide.matches ? 190 : 8) : px > vw - (vw > 900 ? 360 : 190);
  p.classList.toggle('left', left);p.firstChild.style.left = call && !left ? `${Math.min(37, Math.max(room, 8 - px)).toFixed(1)}px` : '';
}
let painted = '', boxes = [], vh = 1, vw = 1, slideWidth = 0, stage = null, shown = -1, last = 0, frame = 0, cost = 0, info = {};
function measure() {
  vh = innerHeight;vw = html.clientWidth;
  boxes = sections.map(s => ({top: s.offsetTop, height: s.offsetHeight}));
  slideWidth = slideText.offsetWidth;
  for (const id of pinIds) pinWidth[id] = pins[id].firstChild.offsetWidth;
  // The canvas covers the tallest viewport, so a collapsing phone toolbar never rescales it.
  if (stage) { const c = $('#stage');stage.resize(c.clientWidth, c.clientHeight); }
  shown = -1;
}
function scrollT() {
  const y = scrollY;let i = boxes.length - 1;while (i > 0 && y < boxes[i].top) i--;
  const b = boxes[i], length = i === boxes.length - 1 ? b.height - vh : b.height;
  return {i, t: i + Math.min(1, Math.max(0, (y - b.top) / length))};
}
function text() {
  // Copy scrolls normally; it only fades as it enters and leaves, so it never crosses the next heading.
  boxes.forEach((b, i) => {
    const enter = (scrollY - (b.top - vh)) / vh, leave = (scrollY - (b.top + b.height - vh)) / vh;
    const on = (i === 0 ? 1 : ease(.8, 1, enter)) * (i === boxes.length - 1 ? 1 : 1 - (i === 0 ? ease(-.7, -.3, leave) : ease(.02, .4, leave)));
    panels[i].style.opacity = on.toFixed(3);
    panels[i].style.visibility = on < .01 && !panels[i].contains(document.activeElement) ? 'hidden' : '';
  });
}
function draw(t) {
  const s = stage?.pose(t) ?? {dark: 0, flash: 0, crank: 0, firing: 1, explode: 0, focus: [vw / 2, vh / 2]};
  info = s;
  const [x, y] = s.focus, reach = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y)) + 20;
  const opening = t < 15;depth.style.opacity = opening ? 1 : s.dark.toFixed(3); // the dark opens as a circle, and lifts like a morning at the end
  depth.style.clipPath = !opening ? 'none' : `circle(${(reach * s.dark).toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
  scrim.style.opacity = (s.dark * (1 - ease(20.05, 20.25, t))).toFixed(3);
  html.dataset.ground = s.dark > .5 ? 'deep' : 'day';
  ember.style.opacity = s.flash.toFixed(3);ember.style.setProperty('--x', x + 'px');ember.style.setProperty('--y', y + 'px');
  // Car lines run right across the screen: clear them from behind the words.
  canvas.style.setProperty('--m', (1 - .93 * (s.sketch ?? 0)).toFixed(3));
  html.classList.toggle('seated', t > 19.1 && t < 20.1);
  if (s.ground && s.ground[0] !== painted) { painted = s.ground[0];s.ground.forEach((c, i) => film.style.setProperty('--g' + i, c));film.style.setProperty('--oil', s.ground[1]); }
  const out = ease(.3, .8, t);
  plate.style.opacity = (1 - out).toFixed(3);plate.style.transform = `translate3d(0,${(-out * 12).toFixed(2)}vh,0)`;
  const menu = !wide.matches ? 1 : ease(.75, .95, t) * (1 - ease(2.7, 2.85, t) * (1 - ease(3.8, 3.95, t)));
  layers.style.opacity = menu.toFixed(3);layers.style.visibility = menu < .01 ? 'hidden' : '';
  const k = (t - 2.8) / 1;
  slide.style.visibility = k > 0 && k < 1 ? 'visible' : 'hidden';
  if (!calm.matches) slideText.style.transform = `translate3d(${(vw - k * (vw + slideWidth)).toFixed(1)}px,0,0)`;
  const inCycle = ease(4.92, 5.02, t) * (1 - ease(8.82, 8.95, t)), inTurn = ease(14.04, 14.12, t) * (1 - ease(14.88, 14.96, t)), turn = Math.min(720, Math.max(0, s.crank - 360));
  cycle.style.opacity = Math.max(inCycle, inTurn).toFixed(3);cycle.classList.toggle('plain', t > 12);
  cycleName.textContent = t > 12 ? words.steer : words.cycle;degrees.textContent = (t > 12 ? Math.round(Math.abs(s.steer ?? 0)) : Math.round(turn)) + '°';
  fill.style.transform = t > 12 ? `translateX(50%) scaleX(${(-(s.steer ?? 0) / 1127).toFixed(4)})` : `scaleX(${turn / 720})`;
  const gear = s.gear ?? 1;gears.forEach((li, j) => li.classList.toggle('on', j + 1 === gear));
  if (ratio.dataset.key !== gear + html.lang) { ratio.dataset.key = gear + html.lang;ratio.textContent = words.ratio(TURNS_PER_WHEEL_TURN[gear - 1]); }
  firing.forEach(li => li.classList.toggle('on', +li.textContent === s.firing));
  const label = ease(.9, 1, s.explode);
  for (const id of pinIds) {
    const n = PIN_AT[id], span = PIN_SPAN[id] ?? [.12, .9], show = n === undefined ? label : stage ? ease(n + span[0], n + span[0] + .06, t) * (1 - ease(n + span[1] - .06, n + span[1], t)) : 0;
    pins[id].classList.toggle('call', n !== undefined);
    pins[id].style.opacity = show.toFixed(3);
    if (show > 0) { const [px, py] = stage.anchor(id);pins[id].style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;placePin(id, px, n !== undefined); }
  }
  let current = 0;linkAt.forEach((n, j) => { if (t >= n - .08) current = j; });
  links.forEach((a, j) => { if (j === current) a.setAttribute('aria-current', 'step');else a.removeAttribute('aria-current'); });
}
function tick(now) {
  frame = 0;
  const {t} = scrollT(), goal = calm.matches ? STILLS[Math.min(STILLS.length - 1, Math.floor(t + .15))] : t;
  const dt = Math.min(.05, (now - last) / 1000 || .016);last = now;
  // Follow the scroll with a little weight. Long jumps (menu links, End key) cut straight there.
  if (shown < 0 || calm.matches || Math.abs(goal - shown) > 1.6) shown = goal;
  else shown += (goal - shown) * (1 - Math.exp(-dt * 9));
  if (Math.abs(goal - shown) < .0004) shown = goal;
  text();const before = performance.now();draw(shown);cost = performance.now() - before;
  if (shown !== goal) frame = requestAnimationFrame(tick);
}
function wake() { if (!frame) { last = performance.now();frame = requestAnimationFrame(tick); } }

function openMenu(open, focus) { html.classList.toggle('menu-open', open);menuButton.setAttribute('aria-expanded', String(open));if (focus) (open ? links[0] : menuButton).focus(); }
menuButton.addEventListener('click', () => openMenu(!html.classList.contains('menu-open'), true));
layers.addEventListener('click', e => { if (e.target.closest('a')) openMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && html.classList.contains('menu-open')) openMenu(false, true); });
wide.addEventListener('change', () => { openMenu(false);wake(); });

translate(getLanguage());measure();wake();
addEventListener('scroll', wake, {passive: true});
let lastWidth = innerWidth;
addEventListener('resize', () => { if (innerWidth === lastWidth && matchMedia('(pointer:coarse)').matches) { vh = innerHeight;wake();return; } lastWidth = innerWidth;measure();wake(); });
calm.addEventListener('change', () => { slideText.style.transform = '';measure();wake(); });
document.fonts?.ready.then(() => { measure();wake(); });

// Let the page paint its title first; building the engine takes a moment.
requestAnimationFrame(() => setTimeout(() => {
  try {
    stage = createStoryStage($('#stage'), wake);
    $('#stage').addEventListener('webglcontextlost', () => { stage = null;html.classList.add('no-3d');wake(); });
    measure();
    stage.prepare(); // the body is the first thing the reader meets
    for (const t of [4.5, 7.1, 9.2, 10.5, 11.7, 16.5, 18.5, 19.8, 20.6]) stage.pose(t); // compile every material before the first scroll
    // The body hides the far side of the drawing, so the car waits for it, but never for long.
    const began = performance.now(), show = () => { if (stage && !stage.bodyReady() && performance.now() - began < 2500) return setTimeout(show, 50);wake();html.classList.add('ready'); };show();
  } catch (error) { console.warn('3D is unavailable; showing the still picture.', error);html.classList.add('no-3d'); }
}, 30));
// Used by tests/landing-shots.mjs to wait for a settled picture.
window.__story = {settled: () => stage && !frame && stage.solidsReady(), at: () => shown, info: () => ({cost, calls: info.calls, triangles: info.triangles})};
