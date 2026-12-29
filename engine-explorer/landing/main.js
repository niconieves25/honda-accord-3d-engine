import {getLanguage, setLanguage} from '../src/i18n/locale.js';
import {copy} from './copy.js';
import {createStoryStage, ease} from './story-stage.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const html = document.documentElement, film = $('.film'), sections = $$('main>section'), panels = sections.map(s => $('.panel', s));
const pinIds = Object.keys(copy.es.pins);
const pins = Object.fromEntries(pinIds.map(id => { const p = document.createElement('span');p.className = 'pin';p.dataset.part = id;p.append(document.createElement('b'));$('.pins').append(p);return [id, p]; }));

function translate(language) {
  const text = copy[language] || copy.es;
  html.lang = language;document.title = text.title;
  for (const n of $$('[data-i18n]')) n.textContent = text[n.dataset.i18n];
  for (const n of $$('[data-i18n-aria]')) n.setAttribute('aria-label', text[n.dataset.i18nAria]);
  for (const b of $$('[data-language]')) b.setAttribute('aria-pressed', String(b.dataset.language === language));
  for (const id of pinIds) pins[id].firstChild.textContent = text.pins[id];
}
for (const b of $$('[data-language]')) b.addEventListener('click', () => { setLanguage(b.dataset.language);translate(b.dataset.language);measure();wake(); });
for (const e of ['pageshow', 'storage']) addEventListener(e, () => translate(getLanguage()));

const calm = matchMedia('(prefers-reduced-motion: reduce)');
// With reduced motion each section shows one still picture instead of a moving camera.
const STILLS = [0, 1.3, 2.4, 3.5, 4.55, 5.6, 6.12, 7.5, 8.5, 9.5, 11];
const layers = $('.layers'), links = $$('.layers a'), linkAt = links.map(a => sections.findIndex(s => '#' + s.id === a.hash));
const slide = $('.slide-type'), slideText = $('span', slide), plate = $('.nameplate'), depth = $('.depth'), scrim = $('.scrim'), ember = $('.ember'), cycle = $('.cycle'), degrees = $('b', cycle), fill = $('i', cycle), firing = $$('.firing li');

let boxes = [], vh = 1, vw = 1, slideWidth = 0, stage = null, shown = -1, last = 0, frame = 0, cost = 0, info = {};
function measure() {
  vh = innerHeight;vw = html.clientWidth;
  boxes = sections.map(s => ({top: s.offsetTop, height: s.offsetHeight}));
  slideWidth = slideText.offsetWidth;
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
    const on = (i === 0 ? 1 : ease(.8, 1, enter)) * (i === boxes.length - 1 ? 1 : 1 - (i === 0 ? ease(-.5, -.12, leave) : ease(.02, .4, leave)));
    panels[i].style.opacity = on.toFixed(3);
    panels[i].style.visibility = on < .01 && !panels[i].contains(document.activeElement) ? 'hidden' : '';
  });
}
function draw(t) {
  const s = stage?.pose(t) ?? {dark: 0, flash: 0, crank: 0, firing: 1, explode: 0, focus: [vw / 2, vh / 2]};
  info = s;
  const [x, y] = s.focus, reach = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y)) + 20;
  depth.style.clipPath = `circle(${(reach * s.dark).toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
  scrim.style.opacity = s.dark.toFixed(3);
  html.dataset.ground = s.dark > .5 ? 'deep' : 'day';
  ember.style.opacity = s.flash.toFixed(3);ember.style.setProperty('--x', x + 'px');ember.style.setProperty('--y', y + 'px');
  const out = ease(.3, .8, t);
  plate.style.opacity = (1 - out).toFixed(3);plate.style.transform = `translate3d(0,${(-out * 12).toFixed(2)}vh,0)`;
  const menu = ease(.75, .95, t) * (1 - ease(10.05, 10.2, t)) * (1 - ease(1.7, 1.85, t) * (1 - ease(2.8, 2.95, t)));layers.style.opacity = menu.toFixed(3);layers.style.visibility = menu < .01 ? 'hidden' : '';
  const k = (t - 1.8) / 1;
  slide.style.visibility = k > 0 && k < 1 ? 'visible' : 'hidden';
  if (!calm.matches) slideText.style.transform = `translate3d(${(vw - k * (vw + slideWidth)).toFixed(1)}px,0,0)`;
  const inCycle = ease(3.92, 4.02, t) * (1 - ease(7.82, 7.95, t)), turn = Math.min(720, Math.max(0, s.crank - 360));
  cycle.style.opacity = inCycle.toFixed(3);degrees.textContent = Math.round(turn) + '°';fill.style.transform = `scaleX(${turn / 720})`;
  firing.forEach(li => li.classList.toggle('on', +li.textContent === s.firing));
  const label = ease(.9, 1, s.explode);
  for (const id of pinIds) {
    pins[id].style.opacity = label.toFixed(3);
    if (label > 0) { const [px, py] = stage.anchor(id);pins[id].style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;pins[id].classList.toggle('left', px > vw - (vw > 900 ? 360 : 190)); }
  }
  let current = 0;linkAt.forEach((n, j) => { if (t >= n - .15) current = j; });
  links.forEach((a, j) => { if (j === current) a.setAttribute('aria-current', 'step');else a.removeAttribute('aria-current'); });
}
function tick(now) {
  frame = 0;
  const {t} = scrollT(), goal = calm.matches ? STILLS[Math.min(10, Math.floor(t + .15))] : t;
  const dt = Math.min(.05, (now - last) / 1000 || .016);last = now;
  // Follow the scroll with a little weight. Long jumps (menu links, End key) cut straight there.
  if (shown < 0 || calm.matches || Math.abs(goal - shown) > 1.6) shown = goal;
  else shown += (goal - shown) * (1 - Math.exp(-dt * 9));
  if (Math.abs(goal - shown) < .0004) shown = goal;
  text();const before = performance.now();draw(shown);cost = performance.now() - before;
  if (shown !== goal) frame = requestAnimationFrame(tick);
}
function wake() { if (!frame) { last = performance.now();frame = requestAnimationFrame(tick); } }

translate(getLanguage());measure();wake();
addEventListener('scroll', wake, {passive: true});
let lastWidth = innerWidth;
addEventListener('resize', () => { if (innerWidth === lastWidth && matchMedia('(pointer:coarse)').matches) { vh = innerHeight;wake();return; } lastWidth = innerWidth;measure();wake(); });
calm.addEventListener('change', () => { slideText.style.transform = '';measure();wake(); });
document.fonts?.ready.then(() => { measure();wake(); });

// Let the page paint its title first; building the engine takes a moment.
requestAnimationFrame(() => setTimeout(() => {
  try {
    stage = createStoryStage($('#stage'));
    $('#stage').addEventListener('webglcontextlost', () => { stage = null;html.classList.add('no-3d');wake(); });
    measure();
    for (const t of [3.5, 6.1, 8.2, 9.5]) stage.pose(t); // compile every material before the first scroll
    wake();html.classList.add('ready');
  } catch (error) { console.warn('3D is unavailable; showing the still picture.', error);html.classList.add('no-3d'); }
}, 30));
// Used by tests/landing-shots.mjs to wait for a settled picture.
window.__story = {settled: () => stage && !frame, at: () => shown, info: () => ({cost, calls: info.calls, triangles: info.triangles})};
