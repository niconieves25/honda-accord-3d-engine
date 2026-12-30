import {grain} from '../landing/grain.js';
import {playFilm} from '../landing/phone-film.js';
import {ease, planInk, planShow} from '../landing/plans.js';
import {getLanguage, setLanguage} from '../src/i18n/locale.js';
import {copy, HANDS, PLANS} from './story.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const html = document.documentElement, film = $('.film'), canvas = $('#stage'), plate = $('.nameplate'), depth = $('.depth'), glow = $('.glow'), theme = $('meta[name=theme-color]');
const sections = $$('main>section'), panels = sections.map(s => $('.panel', s)), hands = Object.fromEntries($$('.hand').map(b => [b.dataset.hand, b]));
const calm = matchMedia('(prefers-reduced-motion: reduce)'), tall = matchMedia('(max-aspect-ratio:9/10)'), coarse = matchMedia('(pointer:coarse)');
const phone = matchMedia('(pointer:coarse) and (max-width:600px),(pointer:coarse) and (max-height:500px)').matches;
const STILLS = [0, 1.02, 2, 3.3, 4.7, 5.2, 7]; // with reduced motion, one picture for each moment
let stage = null, film3d = null, boxes = [], vh = 1, vw = 1, frames = null, shown = -1, last = 0, frame = 0, slow = 0, info = {}, tint = '', painted = '';
if (phone) html.classList.add('filmed');

function translate(language) {
  const text = copy[language] || copy.es;html.lang = language;document.title = text.title;
  for (const n of $$('[data-i18n]')) n.textContent = text[n.dataset.i18n];
  for (const n of $$('[data-i18n-aria]')) n.setAttribute('aria-label', text[n.dataset.i18nAria]);
  for (const b of $$('[data-language]')) b.setAttribute('aria-pressed', String(b.dataset.language === language));
}
for (const b of $$('[data-language]')) b.addEventListener('click', () => { setLanguage(b.dataset.language);translate(b.dataset.language);measure();wake(); });
for (const e of ['pageshow', 'storage']) addEventListener(e, () => translate(getLanguage()));
grain($('.grain'));

const plans = Object.entries(PLANS).map(([id, [from, to, turn]]) => ({el: $(`[data-plan=${id}]`), id, from, to, turn}));
function drawPlans(t, dark) {
  for (const p of plans) {
    const show = planShow([p.from, p.to], t), k = (t - p.from) / (p.to - p.from) - .5;
    if (!p.el.src && t > p.from - 1.6) p.el.src = `engine-explorer/assets/landing/plans/${p.id}.webp`;
    p.el.style.display = show > .004 ? 'block' : 'none';if (show <= .004) continue;
    p.el.style.opacity = (show * planInk(dark)).toFixed(3);p.el.style.transform = `translate3d(-50%,calc(-50% - ${(k * 16).toFixed(2)}vh),0) rotate(${(k * p.turn).toFixed(2)}deg)`;
  }
}
function measure() {
  vh = innerHeight;vw = html.clientWidth;boxes = sections.map(s => ({top: s.offsetTop, height: s.offsetHeight}));
  if (phone) return film3d?.measure();
  if (stage) stage.resize(canvas.clientWidth, canvas.clientHeight);
  const bar = $('.bar').offsetHeight;frames = tall.matches ? panels.map(p => [bar + 4, p.firstElementChild.offsetTop - 14]) : null;stage?.setFrames(frames);shown = -1;
}
const lengthOf = i => boxes[i].height - (i === boxes.length - 1 ? vh : 0);
const yOf = t => { const i = Math.min(boxes.length - 1, Math.floor(t));return boxes[i].top + lengthOf(i) * (t - i); };
function scrollT() { const y = scrollY;let i = boxes.length - 1;while (i > 0 && y < boxes[i].top) i--;return i + Math.min(1, Math.max(0, (y - boxes[i].top) / lengthOf(i))); }
function words(t) {
  panels.forEach((p, i) => { const on = (i ? ease(i + .02, i + .16, t) : 1) * (i === panels.length - 1 ? 1 : 1 - ease(i ? i + .84 : .3, i ? i + .97 : .6, t));p.style.opacity = on.toFixed(3);p.style.visibility = on < .01 ? 'hidden' : ''; });
}
const show = (el, on, x, y) => { el.style.opacity = on.toFixed(3);el.style.visibility = on < .02 ? 'hidden' : 'visible';if (on > 0) el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; };
function draw(t) {
  const s = info = stage?.pose(t) ?? {dark: t > 2 ? 1 : 0, focus: [vw / 2, vh / 2]}, [x, y] = s.focus, reach = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y)) + 20;
  depth.style.clipPath = s.dark >= 1 ? 'none' : `circle(${(reach * s.dark).toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;drawPlans(t, s.dark);
  const c = s.dark > .5 && s.ground ? s.ground[0] : '#e9ebe9';if (c !== tint) theme.content = html.style.backgroundColor = tint = c;
  html.dataset.ground = s.dark > .5 ? 'deep' : 'day';
  if (s.ground && s.ground[0] !== painted) { painted = s.ground[0];film.style.setProperty('--g0', painted); }
  const lit = 1 - ease(.5, 1, t);glow.style.opacity = lit.toFixed(3);glow.style.display = lit ? '' : 'none';
  const out = ease(.3, .8, t);plate.style.opacity = (1 - out).toFixed(3);plate.style.transform = `translate3d(0,${(-out * 12).toFixed(2)}vh,0)`;
  if (stage) for (const [id, h] of Object.entries(HANDS)) show(hands[id], ease(h.from - .1, h.from - .02, t) * (held === id ? 1 : 1 - ease(h.from + .1, h.from + .2, t)), ...stage.anchor(id));
}
function tick(now) {
  frame = 0;const t = scrollT(), goal = calm.matches ? STILLS[Math.min(STILLS.length - 1, Math.floor(t + .15))] : t, gap = now - last, dt = Math.min(.05, gap / 1000 || .016);last = now;
  if (coarse.matches && gap > 40 && gap < 250) { if (++slow > 24 && stage?.relax()) slow = -40; } else if (slow > 0) slow -= .25;
  if (shown < 0 || calm.matches || Math.abs(goal - shown) > 1.6) shown = goal;else shown += (goal - shown) * (1 - Math.exp(-dt * 9));
  if (Math.abs(goal - shown) < .0004) shown = goal;
  words(t);draw(shown);if (shown !== goal) frame = requestAnimationFrame(tick);
}
function wake() { if (phone) film3d?.wake();else if (!frame) { last = performance.now();frame = requestAnimationFrame(tick); } }

// --- by hand. Turning the key and moving the lever only move the story along, so scrolling always does the same.
let held = null, glide = 0;
/** moves the page to y; on a phone the picture plays its own move once the page is there */
function travel(y, ms) {
  cancelAnimationFrame(glide);if (calm.matches || phone) return scrollTo(0, y);
  const from = scrollY, began = performance.now(), step = now => { const k = Math.min(1, (now - began) / ms);scrollTo(0, from + (y - from) * (k * k * (3 - 2 * k)));if (k < 1) glide = requestAnimationFrame(step); };glide = requestAnimationFrame(step);
}
for (const e of ['wheel', 'touchstart']) addEventListener(e, () => cancelAnimationFrame(glide), {passive: true});
for (const [id, b] of Object.entries(hands)) {
  const h = HANDS[id];let from = null, k = 0, far = 0, leg = null, late = 0;
  const legOf = () => { const {legs} = film3d.story, i = legs.findIndex(l => l.names?.[id]);return legs[i + 1]; };
  const set = v => { k = v;if (phone) film3d.drag(k, leg);else scrollTo(0, yOf(h.from + (h.to - h.from) * k)); };
  const finish = go => {
    held = null;b.classList.remove('held');if (!phone) return travel(yOf(go ? h.to : h.from), go ? 1500 * (1 - k) + 300 : 350);
    if (go) film3d.story.goTo(leg.y1 + .08);film3d.drag(null);wake();
  };
  b.addEventListener('pointerdown', e => {
    if (e.button) return;cancelAnimationFrame(glide);b.setPointerCapture(e.pointerId);const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    from = {x: e.clientX, y: e.clientY, a: Math.atan2(e.clientY - y, e.clientX - x), cx: x, cy: y};k = far = 0;held = id;if (phone) leg = legOf();b.classList.add('held');e.preventDefault();
  });
  b.addEventListener('pointermove', e => {
    if (!from) return;const dx = e.clientX - from.x, dy = e.clientY - from.y;far = Math.max(far, Math.hypot(dx, dy));if (far < 6) return;
    // The key follows the finger round its lock; a plain drag to the right or down turns it too. The lever goes up.
    let way;if (id === 'key') { let a = Math.atan2(e.clientY - from.cy, e.clientX - from.cx) - from.a;a = Math.atan2(Math.sin(a), Math.cos(a));way = Math.max(Math.hypot(from.x - from.cx, from.y - from.cy) > 24 ? a / 1.5 : 0, (dx + Math.max(0, dy)) / 150); } else way = -dy / 110;
    set(Math.min(1, Math.max(0, way)));
  });
  const up = e => { if (!from) return;from = null;late = performance.now();finish(far < 6 && e.type === 'pointerup' || k > .45); };
  b.addEventListener('pointerup', up);b.addEventListener('pointercancel', up);
  b.addEventListener('click', () => { if (performance.now() - late < 500) return;k = 0;if (phone) leg = legOf();finish(true); }); // keyboard and screen readers
}

translate(getLanguage());measure();wake();
if (!phone) addEventListener('scroll', wake, {passive: true});
let lastWidth = innerWidth;
addEventListener('resize', () => { if (innerWidth === lastWidth && coarse.matches) { vh = innerHeight;return wake(); } lastWidth = innerWidth;measure();wake(); });
calm.addEventListener('change', () => { measure();wake(); });document.fonts?.ready.then(() => { measure();wake(); });

if (phone) {
  film3d = playFilm({canvas, film, sections, panels, pins: hands, calm, onPart: () => {}, showState: () => {}, ready: () => html.classList.add('ready'),
    placeNames: list => { for (const p of list) hands[p.id].style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`; }});
  window.__story = film3d.story;measure();
} else requestAnimationFrame(() => setTimeout(async () => {
  try {
    await new Promise((done, fail) => { const s = document.createElement('script');s.src = 'engine-explorer/assets/landing/stage-drive.js';s.onload = done;s.onerror = fail;document.head.append(s); });
    stage = AccordStage.createStoryStage(canvas, wake);canvas.addEventListener('webglcontextlost', () => { stage = null;html.classList.add('no-3d');wake(); });
    measure();stage.prepare();for (const t of AccordStage.WARM) stage.pose(t);
    const began = performance.now(), start = () => { if (stage && !stage.bodyReady() && performance.now() - began < 2500) return setTimeout(start, 50);wake();html.classList.add('ready'); };start();
  } catch (error) { console.warn('3D is unavailable.', error);html.classList.add('no-3d'); }
}, 30));
if (!phone) window.__story = {settled: () => stage && !frame && stage.solidsReady(), at: () => shown, yOf, info: () => info};
