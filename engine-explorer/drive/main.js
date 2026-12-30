// Hands and feet: turns keys, mouse and buttons into the car's controls, and runs machine, scene and sound together.
import {getLanguage, setLanguage} from '../src/i18n/locale.js';
import {createCabin, FIRST} from './cabin.js';
import {COPY} from './copy.js';
import {GATE, guide, near} from './gate.js';
import {bite, createMachine, RPM} from './machine.js';
import {createSound} from './sound.js';

const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], html = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), toward = (a, b, d) => Math.abs(b - a) <= d ? b : a + Math.sign(b - a) * d;
let T, lang;const machine = createMachine(), s = machine.s, sound = createSound(), ui = {glass: 0, lamps: 0, lever: null, grind: 0}, c = {key: 0, clutch: 0, gas: 0, brake: 0, steer: 0};
const held = new Set(), foot = {clutch: false, gas: false, brake: false};let latch = false, auto = false, wheel = null, started = false, seenGlass = false, wanted = null, bad = null, badFor = 0, mute = false;

// ---- words
const rich = text => text.split(/(\[[^\]]+\])/).filter(Boolean).map(x => { if (x[0] !== '[') return x;const k = document.createElement('kbd');k.textContent = x.slice(1, -1);return k; });
let shownHint = '';
function hint() {
  const H = T.hint, rpm = s.engine * RPM;let t = '';
  if (bad) t = T.bad[bad];
  else if (!s.running) t = s.cranking ? '' : !auto && s.clutch < .85 ? H.clutch : H.key;
  else if (s.gear === 0 && Math.abs(s.v) < 1) t = auto || s.clutch > .85 ? H.first : H.firstClutch;
  else if (s.gear && Math.abs(s.v) < 1.2 && !s.brake) t = auto ? H.goAuto : H.go;
  else if (s.gear > 0 && s.gear < 5 && rpm > 4300) t = auto ? H.upAuto(`[${s.gear + 1}]`) : H.up(`[${s.gear + 1}]`);
  else if (!seenGlass && s.distance > 60) t = H.glass;
  const key = lang + t;if (key === shownHint) return;shownHint = key;$('#hint').replaceChildren(...t ? rich(t) : []);$('#hint').classList.toggle('bad', !!bad);
}
function translate() {
  lang = getLanguage();T = COPY[lang];html.lang = lang;document.title = T.doc;
  for (const e of $$('[data-i18n]')) e.textContent = T[e.dataset.i18n];for (const e of $$('[data-i18n-aria]')) e.setAttribute('aria-label', T[e.dataset.i18nAria]);
  for (const b of $$('[data-language]')) b.setAttribute('aria-pressed', String(b.dataset.language === lang));shownHint = '';progress();hint();
}
let made = 0, open = false, lost = false;
function progress() { $('#wait').textContent = lost ? T.broken : open ? T.ready : T.waiting(Math.round(made / FIRST.length * 100)); }
for (const b of $$('[data-language]')) b.addEventListener('click', () => { setLanguage(b.dataset.language);translate(); });
addEventListener('f22:language', translate);
let size = 0;try { size = Number(localStorage.getItem('f22.simpleSize')) || 0; } catch {}
const resizeText = () => { html.dataset.size = size; };resizeText();$('#size').addEventListener('click', () => { size = (size + 1) % 3;resizeText();try { localStorage.setItem('f22.simpleSize', size); } catch {} });

// ---- switches
const press = (id, v) => $(id).setAttribute('aria-pressed', String(!!v));
const act = {
  glass() { ui.glass = ui.glass ? 0 : 1;seenGlass = true;press('#glass', ui.glass); },
  view() { cabin.view(!cabin.outside);press('#view', cabin.outside); },
  lights() { ui.lamps = ui.lamps ? 0 : 1;press('#lights', ui.lamps); },
  auto() { auto = !auto;latch = false;press('#auto', auto); },
  sound() { press('#sound', sound.toggle()); },
  full() { if (document.fullscreenElement) document.exitFullscreen();else html.requestFullscreen?.().catch(() => {}); },
};
for (const id of Object.keys(act)) $('#' + id).addEventListener('click', () => { act[id]();$('#stage').focus({preventScroll: true}); });
let turning = false;
function key(down) { // hold to crank, let go and it stays on; once running, a turn switches it off
  if (down === turning) return;turning = down;if (down) { if (s.running) { c.key = 0;turning = false; } else c.key = 2;sound.event('key'); } else if (c.key === 2) c.key = 1;
}
function gear(g) {
  if (auto && g !== s.gear) { wanted = g;return; }
  shift(g);
}
function shift(g) { if (machine.shift(g)) return true;ui.grind = .42;return false; }

// ---- keys
const KEYS = {KeyW: 'gas', ArrowUp: 'gas', KeyS: 'brake', ArrowDown: 'brake', Space: 'clutch', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyE: 'key'}, TAPS = {KeyG: 'glass', KeyV: 'view', KeyL: 'lights', KeyC: 'auto', KeyM: 'sound', KeyF: 'full'}, GEARS = {Digit1: 1, Digit2: 2, Digit3: 3, Digit4: 4, Digit5: 5, Numpad1: 1, Numpad2: 2, Numpad3: 3, Numpad4: 4, Numpad5: 5, KeyR: -1, KeyN: 0, Digit0: 0, Numpad0: 0};
addEventListener('keydown', e => {
  if (!started || e.metaKey || e.ctrlKey || e.altKey) return;const on = document.activeElement, button = on && on !== document.body && on.id !== 'stage';
  if (button && (e.code === 'Space' || e.code === 'Enter')) return; // a focused button keeps its own keys
  if (KEYS[e.code]) { e.preventDefault();if (e.repeat) return;held.add(KEYS[e.code]);if (KEYS[e.code] === 'key') key(true);if (KEYS[e.code] === 'clutch') latch = false; }
  else if (e.repeat) return;else if (TAPS[e.code]) act[TAPS[e.code]]();else if (e.code in GEARS) gear(GEARS[e.code]);
});
addEventListener('keydown', e => { if (e.key === 'Tab') document.body.classList.add('tabbing'); }, true);addEventListener('pointerdown', () => document.body.classList.remove('tabbing'), true);
addEventListener('keyup', e => { const k = KEYS[e.code];if (!k) return;held.delete(k);if (k === 'key') key(false); });
addEventListener('blur', () => { held.clear();for (const k in foot) foot[k] = false;key(false); });

// ---- buttons on screen
{ const b = $('#key');b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId);key(true); });for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => key(false));
  b.addEventListener('keydown', e => { if (!e.repeat && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault();key(true); } });b.addEventListener('keyup', e => { if (e.code === 'Space' || e.code === 'Enter') key(false); }); }
const pushPedal = id => { if (id === 'clutch') latch = !latch;else foot[id] = true; };
for (const b of $$('[data-pedal]')) { const id = b.dataset.pedal;
  b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId);pushPedal(id); });for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { if (id !== 'clutch') foot[id] = false; });
  b.addEventListener('keydown', e => { if (e.repeat || e.code !== 'Space' && e.code !== 'Enter') return;e.preventDefault();pushPedal(id); });b.addEventListener('keyup', () => { if (id !== 'clutch') foot[id] = false; }); }
for (const b of $$('[data-gear]')) b.addEventListener('click', () => { const g = +b.dataset.gear;gear(g === s.gear ? 0 : g); });

// ---- mouse on the car: take hold of the lever, the wheel, the key or a pedal; anywhere else, look around
const canvas = $('#stage');let grip = null;
function start3D() {
  canvas.addEventListener('pointerdown', e => {
    if (!started || cabin.outside) return;canvas.setPointerCapture(e.pointerId);canvas.classList.add('held');const what = cabin.under(e.offsetX, e.offsetY);grip = {what, x: e.clientX, y: e.clientY};
    if (what === 'lever') { grip.from = [...GATE[s.gear]];grip.at = [...grip.from];ui.lever = grip.at; }
    if (what === 'key') key(true);if (what === 'clutch') latch = !latch;if (what === 'gas' || what === 'brake') foot[what] = true;if (what === 'wheel') wheel = c.steer;
  });
  canvas.addEventListener('pointermove', e => {
    if (!grip) { if (e.pointerType === 'mouse' && started && !cabin.outside) { const u = cabin.under(e.offsetX, e.offsetY);if (u) canvas.dataset.over = u;else delete canvas.dataset.over; }return; }
    const dx = e.clientX - grip.x, dy = e.clientY - grip.y;grip.x = e.clientX;grip.y = e.clientY;
    if (!grip.what) return cabin.look.turn(-dx * .0032, dy * .0032 * -1);
    if (grip.what === 'wheel') { wheel = clamp(wheel - dx * .013, -9.8, 9.8);return; }
    if (grip.what === 'lever') {
      grip.raw ??= [...grip.at];grip.raw = [clamp(grip.raw[0] + dx / 60, -1.1, 1.1), clamp(grip.raw[1] - dy / 55, -1.1, 1.1)];const next = guide(...grip.raw, grip.at), g = near([next[0], Math.abs(next[1]) > .72 ? next[1] : 0]);
      if (g !== s.gear) { if (auto) wanted = g;else if (!shift(g)) { next[1] = Math.sign(next[1]) * .45;grip.raw[1] = next[1]; } }
      grip.at = next;ui.lever = next;
    }
  });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { if (!grip) return;canvas.classList.remove('held');if (grip.what === 'key') key(false);foot.gas = foot.brake = false;ui.lever = null;wheel = null;grip = null; });
  canvas.addEventListener('wheel', e => { if (cabin.outside) return;e.preventDefault();cabin.look.zoom(Math.exp(e.deltaY * .001)); }, {passive: false});
}

// ---- feet: a key is on or off, a foot is not
function controls(dt) {
  const gas = held.has('gas') || foot.gas, brake = held.has('brake') || foot.brake, rpm = s.engine * RPM;
  c.gas = toward(c.gas, gas ? 1 : 0, dt * (gas ? 1.5 : 5));c.brake = toward(c.brake, brake ? 1 : 0, dt * (brake ? 2.6 : 6));
  let want = held.has('clutch') || latch ? 1 : 0, pace = want ? 9 : c.clutch > .7 ? 5 : c.clutch > .2 ? .62 : 3; // off the floor quickly, slowly through the bite
  if (auto) {
    pace = 9;const wheels = Math.abs(s.input) * RPM;
    if (wanted !== null) { want = 1;if (c.clutch > .95) { shift(wanted);wanted = null; } }
    else if (!s.running || c.key === 2) want = 1;
    else if (!s.gear) want = 0;
    else if (wheels < 1050) { want = gas ? clamp(.66 - (rpm - 1000) / 2600, .3, .66) : 1;pace = 2.5; }
    else { want = 0;pace = c.clutch > .7 ? 9 : 2.2; }
  }
  c.clutch = toward(c.clutch, want, dt * pace);
  if (wheel !== null) c.steer = toward(c.steer, wheel, dt * 14);
  else { const side = (held.has('left') ? 1 : 0) - (held.has('right') ? 1 : 0), most = 9.8 / (1 + (Math.abs(s.v) / 6.5) ** 1.7);c.steer = side ? toward(c.steer, side * most, dt * (2.2 + most * .7)) : toward(c.steer, 0, dt * (1.5 + Math.min(9, Math.abs(s.v)))); }
}
let last = 0, cabin = null;const pedalEls = Object.fromEntries($$('[data-pedal]').map(b => [b.dataset.pedal, b]));
function frame(t) {
  requestAnimationFrame(frame);const dt = Math.min(.1, (t - last) / 1000 || .016);last = t;if (!started) { cabin.draw(s, ui, dt);return; }
  tick(dt);cabin.draw(s, ui, dt);
}
function tick(dt) {
  controls(dt);ui.grind = Math.max(0, ui.grind - dt);
  for (const e of machine.step(dt, c)) { sound.event(e.type);if (T.bad[e.type]) { bad = e.type;badFor = 1.9; } if (e.type === 'stall') { c.key = 1;latch = false; } if (e.type === 'start') key(false); }
  if (bad && (badFor -= dt) <= 0) bad = null;if (!mute) sound.update(s, s.engine * RPM, cabin.outside);
  for (const id of ['clutch', 'brake', 'gas']) { pedalEls[id].style.setProperty('--down', c[id].toFixed(2)); }pedalEls.clutch.setAttribute('aria-pressed', String(c.clutch > .85));
  const [a, b] = ui.lever ?? GATE[s.gear];$('#knob').setAttribute('cx', 55 + a * 40);$('#knob').setAttribute('cy', 40 - b * 28);for (const g of $$('[data-gear]')) g.setAttribute('aria-pressed', String(+g.dataset.gear === s.gear));
  $('#key').dataset.at = ['off', 'on', 'start'][c.key];hint();
}
translate();
if (phone) document.body.classList.add('phone');
else try {
  cabin = createCabin(canvas, {still, onReady(what) { if (what === 'seat') { open = true;$('#enter').disabled = false;progress();$('#enter').focus({preventScroll: true}); } }, onFail() { lost = true;progress(); }});
  const poll = setInterval(() => { made = FIRST.filter(id => cabin.solids.ready[id]).length;progress();if (open || lost) clearInterval(poll); }, 200);
  start3D();requestAnimationFrame(frame);
  $('#enter').addEventListener('click', () => { started = true;document.body.classList.remove('waiting');document.body.classList.add('in');canvas.focus({preventScroll: true});try { sound.wake(); } catch (e) { console.warn('No sound here.', e);mute = true; } });
  document.addEventListener('visibilitychange', () => sound.hush(document.hidden));
  window.accord = {machine, ui, c, cabin, tick, held}; // for the tests
} catch (e) { console.error(e);lost = true;progress(); }
