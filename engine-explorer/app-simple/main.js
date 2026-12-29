// The engine page: turn it, tap a piece, read or hear one sentence about it.
// The earlier explorer, with every control, is still built as completo.html.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {buildEngine} from '../src/engine.js';
import {CYL} from '../src/kin.js';
import {configureStudioRenderer} from '../src/studio.js';
import {VIEWS} from '../src/views.js';
import {PART, PARTS, SYSTEMS} from '../src/parts.js';
import ES from '../src/i18n/es.js';
import EN from '../src/i18n/en.js';
import {getLanguage, setLanguage} from '../src/i18n/locale.js';
import {lighten} from '../landing/lighten.js';
import {softboxes} from '../landing/softboxes.js';

const COPY = {
  es: {title: 'Motor F22A6 en 3D', skip: 'Ir a la lista de piezas', back: 'Accord 1993', size: 'Cambiar el tamaño del texto', canvas: 'Motor en 3D. Usa las flechas para girarlo y los signos más y menos para acercarlo.', name: 'Motor F22A6', does: 'Arrástralo para girarlo. Toca una pieza para saber qué hace.', listen: 'Escuchar', whole: 'Ver todo el motor', find: 'O elige una pieza', none: 'Todas', views: 'Cómo ver el motor', full: 'Completo', cut: 'Cortado', crank: 'Por dentro', apart: 'Desarmado', on: 'Encender', off: 'Apagar', flat: 'Este navegador no puede mostrar el modelo en 3D. Elige una pieza para saber qué hace.', complete: 'Explorador completo'},
  en: {title: 'F22A6 engine in 3D', skip: 'Go to the list of parts', back: 'Accord 1993', size: 'Change text size', canvas: '3D engine. Use the arrow keys to turn it and plus and minus to zoom.', name: 'F22A6 engine', does: 'Drag to turn it. Tap a part to learn what it does.', listen: 'Listen', whole: 'See the whole engine', find: 'Or choose a part', none: 'All', views: 'How to look at the engine', full: 'Whole', cut: 'Cut open', crank: 'Inside', apart: 'Taken apart', on: 'Start', off: 'Stop', flat: 'This browser cannot show the 3D model. Choose a part to learn what it does.', complete: 'Full explorer'},
};
const params = new URLSearchParams(location.search);
if (params.get('view') === 'assembly') location.replace('completo.html' + location.search); // old links to the assembly film

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], html = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = {view: 'full', part: null, running: !still, th: -200, explode: 0};
let T, L, stage = null;

function card() {
  const p = state.part && L.parts[state.part];
  $('#name').textContent = p ? p.name : T.name;$('#does').textContent = p ? p.does : html.classList.contains('no-3d') ? T.flat : T.does;
  $('.card-tools').hidden = !p;$('#piece').value = state.part ?? '';
  $('#run').textContent = state.running ? T.off : T.on;
  for (const b of $$('[data-view]')) b.setAttribute('aria-pressed', String(b.dataset.view === state.view));
}
function translate() {
  const lang = getLanguage();T = COPY[lang];L = lang === 'en' ? EN : ES;
  html.lang = lang;document.title = T.title;window.speechSynthesis?.cancel();
  for (const n of $$('[data-i18n]')) n.textContent = T[n.dataset.i18n];
  for (const n of $$('[data-i18n-aria]')) n.setAttribute('aria-label', T[n.dataset.i18nAria]);
  for (const b of $$('[data-language]')) b.setAttribute('aria-pressed', String(b.dataset.language === lang));
  $('#piece').replaceChildren(new Option(T.none, ''), ...SYSTEMS.map(s => { const g = document.createElement('optgroup');g.label = L.systems[s];g.append(...PARTS.filter(p => p.system === s).map(p => new Option(L.parts[p.id].name, p.id)));return g; }));
  card();
}
function choose(id) { state.part = id && PART[id] ? id : null;window.speechSynthesis?.cancel();card();stage?.show(); }

function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true, powerPreference: 'high-performance'});
  configureStudioRenderer(renderer);renderer.setClearColor(0, 0);renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .04, 30);
  softboxes(renderer, scene);scene.environmentIntensity = .95;
  const engine = buildEngine({consolidate: true}), {G} = engine;lighten(engine);scene.add(engine.root);
  const cut = new THREE.Plane(new THREE.Vector3(0, 0, -1), 9);renderer.clippingPlanes = [cut];
  const pick = [], ghosts = [...engine.GHOST.values()];
  engine.root.traverse(m => { if (!m.isMesh) return;(m.userData.mat0 ?? m.material).side = THREE.DoubleSide;if (m.userData.part && !m.userData.fx) pick.push(m); });
  for (const m of ghosts) m.opacity = .13;
  const loose = engine.root.children.filter(g => !g.userData.part);

  const LOWER = new Set(['crankshaft', 'crankFlange', 'pistons', 'rings', 'wristPins', 'rods', 'balancerFront', 'balancerRear', 'flywheel']), none = new Set(), ids = PARTS.map(p => p.id);
  // target (mm), azimuth, elevation, distance (m), width it needs as an aspect ratio
  const LOOK = {full: [[0, 130, 0], -50, 20, 1.95, 1.05], cut: [[0, 172, CYL[0].z], 8, 9, 1.55, .9], crank: [[0, 85, 0], 42, 15, 1.4, 1.05], apart: [[0, 130, 0], 48, 20, 3.4, 1.05]};
  const HIDE = {cut: new Set(VIEWS.cutaway.hidden), crank: new Set(ids.filter(id => !LOWER.has(id)))};
  const others = Object.fromEntries(ids.map(id => [id, new Set(ids.filter(x => x !== id))]));

  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, {enablePan: false, enableDamping: !still, dampingFactor: .1, minDistance: .4, maxDistance: 7, rotateSpeed: .7});
  let w = 1, h = 1, fly = null, frame = 0, last = 0;
  const goal = () => {
    const [t, az, el, d, need] = LOOK[state.view], a = az * Math.PI / 180, e = el * Math.PI / 180, aspect = w / h;
    const target = new THREE.Vector3(...t), dir = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    let dist = d * (aspect < .9 ? Math.max(2, need / aspect) : Math.max(1, need * 1.7 / aspect));
    if (state.part) { engine.setExplode(state.view === 'apart' ? 1 : 0);target.lerp(engine.anchorOf(state.part), .45);dist *= .8; }
    return {target: target.multiplyScalar(.001), dir, dist};
  };
  function show(instant) {
    const g = goal(), offset = camera.position.clone().sub(controls.target);
    // Choosing a piece keeps the direction the person is looking from; a new view has its own.
    if (state.part && offset.lengthSq() > .01) g.dir = offset.clone().normalize();
    const to = {target: g.target, spot: new THREE.Spherical().setFromVector3(g.dir.multiplyScalar(g.dist))};
    if (instant || still) { controls.target.copy(to.target);camera.position.setFromSpherical(to.spot).add(to.target);controls.update(); }
    else { const from = new THREE.Spherical().setFromVector3(offset);to.spot.theta = from.theta + Math.atan2(Math.sin(to.spot.theta - from.theta), Math.cos(to.spot.theta - from.theta));fly = {t: 0, from: {target: controls.target.clone(), spot: from}, to}; }
    wake();
  }
  function resize() {
    w = canvas.clientWidth;h = canvas.clientHeight;renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 800 ? 1.6 : 2));renderer.setSize(w, h, false);
    camera.aspect = w / h;const tall = w / h < .9;camera.setViewOffset(w, h, tall ? 0 : -.15 * w, tall ? .2 * h : .02 * h, w, h);wake();
  }
  function draw(now) {
    frame = 0;const dt = Math.min(.05, (now - last) / 1000);last = now;
    const apart = state.view === 'apart' ? 1 : 0, before = state.explode;
    state.explode = still || Math.abs(apart - before) < .002 ? apart : before + (apart - before) * (1 - Math.exp(-dt * 5));
    if (state.running) state.th += dt * 120;
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / .9);const k = fly.t * fly.t * (3 - 2 * fly.t), a = fly.from.spot, b = fly.to.spot;
      controls.target.lerpVectors(fly.from.target, fly.to.target, k);
      camera.position.setFromSpherical(new THREE.Spherical(a.radius + (b.radius - a.radius) * k, a.phi + (b.phi - a.phi) * k, a.theta + (b.theta - a.theta) * k)).add(controls.target);
      if (fly.t === 1) fly = null;
    }
    const moved = controls.update(), id = state.part;
    engine.setExplode(state.explode);
    engine.update(state.th, {explode: state.explode, charge: false, hidden: id ? none : HIDE[state.view] ?? none, ghost: id ? others[id] : none});
    for (const g of loose) g.visible = state.explode < .02 && (id || state.view === 'full');
    cut.constant = state.view === 'cut' && !id ? (CYL[0].z + .5) / 1000 : 9;
    renderer.render(scene, camera);
    if (state.running || fly || moved || state.explode !== apart) wake();
  }
  function wake() { if (!frame && !document.hidden) { if (performance.now() - last > 200) last = performance.now() - 16;frame = requestAnimationFrame(draw); } }
  document.addEventListener('visibilitychange', wake);
  controls.addEventListener('start', () => { fly = null; });controls.addEventListener('change', wake);
  const ray = new THREE.Raycaster();let down = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    ray.setFromCamera(new THREE.Vector2(e.offsetX / w * 2 - 1, 1 - e.offsetY / h * 2), camera);
    const seen = m => { for (let o = m; o; o = o.parent) if (!o.visible) return false;return true; };
    const hit = ray.intersectObjects(pick.filter(seen), false).find(x => cut.distanceToPoint(x.point) >= 0);
    choose(hit ? hit.object.userData.part : null);
  });
  canvas.addEventListener('keydown', e => {
    const turn = {ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12]}[e.key], zoom = {'+': .87, '=': .87, '-': 1.15}[e.key];
    if (!turn && !zoom) return;
    e.preventDefault();fly = null;const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    if (turn) { s.theta += turn[0];s.phi = Math.min(3, Math.max(.1, s.phi + turn[1])); } else s.radius = Math.min(7, Math.max(.4, s.radius * zoom));
    camera.position.setFromSpherical(s).add(controls.target);wake();
  });
  addEventListener('resize', () => { resize();show(true); });
  canvas.addEventListener('webglcontextlost', () => { stage = null;html.classList.add('no-3d');card(); });
  resize();show(true);
  return {show, wake, info: () => ({calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, idle: !frame})};
}

for (const b of $$('[data-language]')) b.addEventListener('click', () => { setLanguage(b.dataset.language);translate(); });
addEventListener('f22:language', translate);
for (const b of $$('[data-view]')) b.addEventListener('click', () => { state.view = b.dataset.view;choose(null); });
$('#piece').addEventListener('change', e => choose(e.target.value));
$('#whole').addEventListener('click', () => { choose(null);$('#piece').focus(); });
$('#run').addEventListener('click', () => { state.running = !state.running;card();stage?.wake(); });
$('#listen').addEventListener('click', () => {
  const s = window.speechSynthesis, p = L.parts[state.part];if (!s || !p) return;
  if (s.speaking) return s.cancel();
  const u = new SpeechSynthesisUtterance(`${p.name}. ${p.does}`);u.lang = L.lang === 'es' ? 'es-ES' : 'en-US';u.rate = .92;s.speak(u);
});
addEventListener('keydown', e => { if (e.key === 'Escape' && state.part) choose(null); });
let size = 0;try { size = Number(localStorage.getItem('f22.simpleSize')) || 0; } catch {}
const resizeText = () => { html.dataset.size = size; };resizeText();
$('#size').addEventListener('click', () => { size = (size + 1) % 3;resizeText();try { localStorage.setItem('f22.simpleSize', size); } catch {} });

if (params.get('view') in {full: 1, cut: 1, crank: 1, apart: 1}) state.view = params.get('view');
if (PART[params.get('part')]) state.part = params.get('part');
translate();
requestAnimationFrame(() => setTimeout(() => {
  try { stage = createStage($('#stage'));html.classList.add('ready'); }
  catch (error) { console.warn('3D is unavailable; showing the still picture.', error);html.classList.add('no-3d');card(); }
}, 30));
window.__engine = {state, info: () => stage?.info()}; // for visual checks
