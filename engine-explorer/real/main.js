// The finished Accord on a sunny day, from outside and from the driver's seat: the page where its look is judged.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {CRANK_H, CRANK_S, SIDE} from '../landing/car-lines.js';
import {daylight} from '../landing/daylight.js';
import {buildSolids} from '../landing/solids.js';
import {configureStudioRenderer} from '../src/studio.js';
import {mirrors} from './mirrors.js';
import crosswalk from './place/crosswalk.webp'; // Poly Haven, CC0: https://polyhaven.com/a/crosswalk

const COPY = {
  es: {title: 'Accord 1993 a la luz del día', wait: 'Preparando el carro…', failed: 'Este navegador no puede mostrar el carro en 3D.', canvas: 'Honda Accord 1993 en 3D. Arrastra o usa las flechas para mirar, y más o menos para acercarte.', views: 'Vistas', front: 'Frente', back: 'Atrás', seat: 'Al volante'},
  en: {title: '1993 Accord in daylight', wait: 'Getting the car ready…', failed: 'This browser cannot show the car in 3D.', canvas: '1993 Honda Accord in 3D. Drag or use the arrow keys to look, plus and minus to get closer.', views: 'Views', front: 'Front', back: 'Back', seat: 'Driver’s seat'},
};
const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];let failed = false;
function speak(lang) {
  const t = COPY[lang];document.documentElement.lang = lang;document.title = t.title;for (const e of all('[data-i18n]')) e.textContent = t[e.dataset.i18n];for (const e of all('[data-i18n-aria]')) e.setAttribute('aria-label', t[e.dataset.i18nAria]);
  if (failed) $('#wait').textContent = t.failed;for (const b of all('[data-language]')) b.setAttribute('aria-pressed', b.dataset.language === lang);try { localStorage.setItem('accord-language', lang); } catch {}
}
{ let saved;try { saved = localStorage.getItem('accord-language'); } catch {}speak(saved === 'en' || saved === 'es' ? saved : navigator.language?.startsWith('en') ? 'en' : 'es'); }
for (const b of all('[data-language]')) b.onclick = () => speak(b.dataset.language);

const at = (s, h, z) => new THREE.Vector3((s - CRANK_S) / 1000, (h - CRANK_H) / 1000, (z - SIDE) / 1000), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const EYE = at(2470, 1168, 370), PARTS = ['body', 'lamps', 'wheel', 'dash', 'seats', 'lining', 'steering', 'lines', 'hydraulics', 'exhaust', 'fuel'];
/** how the road lies around the car: across it for the outside views, straight ahead from the driver's seat */
const TURN = {out: -.265, seat: .13}, LIGHT = {out: 1.75, seat: 3.0};
async function start() {
  const canvas = $('#stage'), picture = await new THREE.TextureLoader().loadAsync(crosswalk), renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});configureStudioRenderer(renderer);
  const small = Math.min(innerWidth, innerHeight) < 700, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .04, 1200), day = daylight(renderer, scene, {place: {picture, turn: TURN.out}, shadow: small ? 2048 : 4096});day.lamp.shadow.autoUpdate = false;
  let dirty = 3, ratio = small ? 2 : 1.75, seat = false, move = null, opened = false;const look = {yaw: 0, pitch: -.2}, orbit = new OrbitControls(camera, canvas);
  Object.assign(orbit, {enablePan: false, enableDamping: !still, minDistance: 2.4, maxDistance: 14, maxPolarAngle: 1.60, rotateSpeed: .6});orbit.target.copy(at(2250, 560, 0));orbit.addEventListener('change', () => { dirty = 3; });
  const solids = buildSolids((_, id) => { if (!id) { failed = true;document.body.classList.add('failed');speak(document.documentElement.lang);return; }day.lamp.shadow.needsUpdate = true;dirty = 3; }, null, {split: true});scene.add(solids.root);solids.ask(PARTS);
  const pose = () => {
    solids.update({shut: false, open: 0, plain: {body: 1, lamps: 1, fuel: 1, cooling: 0, electric: 0, cabin: 1, lining: 1}, corners: 0, wheels: 1, hydraulics: 1, drive: 0, steering: 1, off: 0, bump: () => 0, road: 0, roll: .3, steer: 0, lamps: 0, fans: 0, gauges: {rpm: 0, mph: 0}, box: {made: 0, closed: 0, apart: 0, slot: [0, 0, 0, 0, 0, 0], input: 0, wheel: 0, glow: 0, controls: true}});
    if (solids.plain.body.named.core) solids.plain.body.named.core.visible = false;if (solids.box.lines) solids.box.lines.group.visible = true;
  };
  const VIEWS = {front: [at(-3000, 1080, 3300), 27], back: [at(7600, 1050, 3600), 28]};
  /** on a narrow screen the camera stands further back, so the whole car stays in view */
  const frame = id => { const [p, fov] = VIEWS[id], far = Math.max(1, 1.45 / camera.aspect);return {p: orbit.target.clone().add(p.clone().sub(orbit.target).multiplyScalar(Math.min(far, 3.4))), fov}; };
  function show(id, now = still) {
    for (const b of all('[data-view]')) b.setAttribute('aria-pressed', b.dataset.view === id);
    const from = {p: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov, ex: renderer.toneMappingExposure};seat = id === 'seat';orbit.enabled = false;const to = seat ? {p: EYE.clone(), fov: camera.aspect < 1 ? 78 : 64, ex: LIGHT.seat, turn: TURN.seat} : {...frame(id), ex: LIGHT.out, turn: TURN.out}, c = camera.clone();
    if (seat) { look.yaw = 0;look.pitch = camera.aspect < 1 ? -.32 : -.22; }c.position.copy(to.p);c.lookAt(seat ? aim(to.p) : orbit.target);to.q = c.quaternion.clone();orbit.maxDistance = Math.max(14, to.p.distanceTo(orbit.target) * 1.1);
    move = {t: now ? 1 : 0, from, to, cut: !now && (seat || from.p.distanceTo(EYE) < .2)};dirty = 3;
  }
  let faced = TURN.out, glass = null;const sunlight = day.lamp.intensity;
  /** the place for a view; the driver also gets a softer sun and live mirrors */
  const face = v => { if (v === faced) return;faced = v;const inside = v === TURN.seat;day.turn(v);day.seenFrom(inside ? EYE : null);day.lamp.intensity = sunlight * (inside ? .6 : 1);if (opened) { glass ??= mirrors(renderer, scene, solids, EYE);if (inside) glass.draw(LIGHT.seat);glass.wear(inside); } };
  const aim = p => new THREE.Vector3(-Math.cos(look.yaw) * Math.cos(look.pitch), Math.sin(look.pitch), Math.sin(look.yaw) * Math.cos(look.pitch)).add(p);
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight;renderer.setPixelRatio(Math.min(devicePixelRatio || 1, ratio));renderer.setSize(w, h, false);camera.aspect = w / h;camera.updateProjectionMatrix();dirty = 3; }
  addEventListener('resize', resize);resize();show('front', true);
  for (const b of all('[data-view]')) b.onclick = () => show(b.dataset.view);
  let held = null;canvas.addEventListener('pointerdown', e => { if (seat) { held = [e.clientX, e.clientY];canvas.setPointerCapture(e.pointerId); } });canvas.addEventListener('pointerup', () => { held = null; });canvas.addEventListener('pointercancel', () => { held = null; });
  const turn = (x, y) => { look.yaw = clamp(look.yaw + x, -2.6, 2.6);look.pitch = clamp(look.pitch + y, -1.1, .7);dirty = 3; };
  canvas.addEventListener('pointermove', e => { if (!held || !seat || move) return;const k = camera.fov * Math.PI / 180 / canvas.clientHeight;turn((e.clientX - held[0]) * k, (e.clientY - held[1]) * k);held = [e.clientX, e.clientY]; });
  const closer = k => { if (seat) { camera.fov = clamp(camera.fov * k, 30, 82);camera.updateProjectionMatrix(); } else { const d = camera.position.clone().sub(orbit.target);camera.position.copy(orbit.target).add(d.setLength(clamp(d.length() * k, orbit.minDistance, orbit.maxDistance))); }dirty = 3; };
  canvas.addEventListener('wheel', e => { if (seat && !move) { e.preventDefault();closer(Math.exp(e.deltaY * .001)); } }, {passive: false});
  canvas.addEventListener('keydown', e => { const k = {ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}[e.key];if (move) return;if (k) { e.preventDefault();if (seat) turn(k[0] * .08, k[1] * .06);else { const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));s.theta += k[0] * .1;s.phi = clamp(s.phi - k[1] * .06, .2, orbit.maxPolarAngle);camera.position.setFromSpherical(s).add(orbit.target);dirty = 3; } } else if (e.key === '+' || e.key === '=') closer(.92);else if (e.key === '-') closer(1.08); });
  let last = 0, slow = 0;const smooth = k => k * k * (3 - 2 * k), times = [];
  function draw(now) {
    requestAnimationFrame(draw);const dt = Math.min(.1, (now - last) / 1000);last = now;if (failed) return;if (!opened) { if (!PARTS.every(p => solids.ready[p])) return;opened = true;pose();{ const now = faced;faced = null;face(now); }day.lamp.shadow.needsUpdate = true;document.body.classList.remove('waiting');window.carReady = true; }
    if (move) { // into and out of the car the view fades through the doors instead of flying through them
      move.t = Math.min(1, move.t + dt / 1.2);const k = smooth(move.t), {from, to} = move;
      if (move.cut) { const second = move.t >= .4, a = second ? to : from;canvas.style.opacity = second ? Math.min(1, (move.t - .4) / .4) : 1 - move.t / .4;camera.position.copy(a.p);camera.quaternion.copy(a.q);camera.fov = a.fov;renderer.toneMappingExposure = a.ex;if (second || move.t === 1) face(to.turn); }
      else { const a = new THREE.Spherical().setFromVector3(from.p.clone().sub(orbit.target)), b = new THREE.Spherical().setFromVector3(to.p.clone().sub(orbit.target));let d = b.theta - a.theta;if (Math.abs(d) > Math.PI) d -= Math.sign(d) * 2 * Math.PI;if (seat || from.p.distanceTo(EYE) < .2) camera.position.copy(to.p);else camera.position.setFromSpherical(new THREE.Spherical(a.radius + (b.radius - a.radius) * k, a.phi + (b.phi - a.phi) * k, a.theta + d * k)).add(orbit.target);camera.lookAt(seat ? aim(EYE) : orbit.target);camera.fov = from.fov + (to.fov - from.fov) * k;renderer.toneMappingExposure = from.ex + (to.ex - from.ex) * k;face(to.turn); }
      camera.updateProjectionMatrix();dirty = 3;if (move.t === 1) { move = null;canvas.style.opacity = '';orbit.enabled = !seat; }
    } else if (seat) { camera.position.copy(EYE);camera.lookAt(aim(EYE)); } else orbit.update();
    if (dirty <= 0) { slow = 0;return; }dirty--;renderer.render(scene, camera);times.push(dt);if (times.length > 240) times.shift();
    if (dt > .03) slow += dt;else slow = Math.max(0, slow - dt);if (slow > .8 && ratio > 1) { ratio = Math.max(1, Math.min(ratio, devicePixelRatio || 1) - .25);slow = 0;resize(); }
  }
  requestAnimationFrame(draw);
  window.realCar = {show, times, turn, renderer, camera, orbit, wake: () => { dirty = 3; }, get ratio() { return ratio; }};
}
start().catch(e => { console.error(e);failed = true;document.body.classList.add('failed');speak(document.documentElement.lang); });
