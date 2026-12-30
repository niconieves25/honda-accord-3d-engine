// The landing on a phone. No 3D runs here: one canvas shows the pictures made by scripts/film.mjs. The scroll says
// which move comes next, and the move plays by itself at an even pace, forwards or backwards. Pictures are decoded in a worker, a few ahead of the reader, so scrolling only ever copies them.
// Between two pictures the canvas mixes both, so movement has no steps. A small sketch of every
// few pictures is always in memory, so a hard flick never meets an empty screen.
import {BOX, FILM, PACE, START} from './film-steps.js';
import data from './film-data.json';
import {ease, PHONE_PLANS} from './plans.js';

const BASE = 'engine-explorer/assets/landing/', FOLDER = data.folder ?? 'film', PLAN_IDS = Object.keys(PHONE_PLANS);
const VERSION = data.sketch.reduce((n, [, bytes]) => n + bytes, 0); // new pictures never meet an old file kept by the browser
const AHEAD = 22, BEHIND = 12, KEEP = 30, BUSY = 3;

/** every picture in order, and where in the scroll each one belongs, in screens */
export function plot() {
  const shots = [], legs = [], parts = [];let y = 0;
  FILM.forEach(({id, steps, talk}, part) => {
    let at = 0;const from = y, first = shots.length;
    for (const [bytes, color, ink, crank, gear, firing, names] of data[id]) { shots.push({part, at, bytes, color, ink, crank, gear, firing, names});at += bytes; }
    let shot = first;if (!steps.length) { legs.push({y0: y, y1: y, a: first, b: first, end: y + START.rest});y += START.rest; }
    steps.forEach(([, count, run, rest]) => { const a = Math.max(0, shot - 1), b = shot + count - 1;legs.push({y0: y, y1: y + run, a, b, part, end: y + run + rest, names: shots[b].names});y += run + rest;shot += count; });
    const run = steps[0]?.[2] ?? 0, words = !steps.length ? -9 : from + .05;
    parts.push({id, from, talk: !!talk, move: steps[0]?.[1] ?? 0, to: y, size: y - from, first, count: shots.length - first, words, lands: steps.length ? run + .12 : 0});
  });
  return {shots, legs, parts};
}

/** decodes off the main thread where the browser allows it */
function decoder() {
  const code = 'onmessage=async e=>{const{n,blob}=e.data;try{const p=await createImageBitmap(blob);postMessage({n,p},[p])}catch(x){postMessage({n})}}', waiting = new Map();
  const here = async (n, blob) => {
    if (self.createImageBitmap) return createImageBitmap(blob);
    const i = new Image(), url = URL.createObjectURL(blob);i.src = url;await i.decode();URL.revokeObjectURL(url);return i;
  };
  let worker = null;
  try {
    worker = new Worker(URL.createObjectURL(new Blob([code], {type: 'text/javascript'})));
    const giveUp = () => { worker = null;for (const [n, w] of waiting) here(n, w.blob).then(w.done, () => w.done(null));waiting.clear(); };
    worker.onerror = giveUp;
    worker.onmessage = ({data: {n, p}}) => { const w = waiting.get(n);if (!w) return;if (!p) return giveUp();waiting.delete(n);w.done(p); };
  } catch { worker = null; }
  return (n, blob) => worker ? new Promise(done => { waiting.set(n, {done, blob});worker.postMessage({n, blob}); }) : here(n, blob).catch(() => null);
}

export function playFilm({canvas, film, sections, panels, pins, calm, placeNames, showState, onPart, ready}) {
  const {shots, legs, parts} = plot(), g = canvas.getContext('2d', {alpha: false}), decode = decoder(), html = document.documentElement, theme = document.querySelector('meta[name=theme-color]');
  const packs = {}, plans = {}, cache = new Map(), sketches = new Map(), busy = new Set();
  let boxes = [], frame = 0, last = 0, shown = -1, goal = 0, way = 1, drawn = '', views = [], view = {k: 1, x: 0, y: 0, room: [0, 1]}, size = {w: 1, h: 1, dpr: 1}, started = false, worst = 0, pace = 0, cost = 12, turn = {leg: null, on: false, far: 0}, waited = 0, held = -1, hand = null;
  sections.forEach((s, i) => { s.style.setProperty('--h', (parts[i].size * 100 + (i === parts.length - 1 ? 100 : 0)).toFixed(1));s.style.scrollMarginTop = `${-parts[i].lands * 100}svh`; });

  // --- loading
  async function pack(i, tries = 0) {
    const p = parts[i];if (!p || packs[i] && !tries) return;packs[i] = 'loading';
    try { const r = await fetch(`${BASE}${FOLDER}/${p.id}.bin?v=${VERSION}`);if (!r.ok) throw Error(r.status);packs[i] = await r.blob();wake(); }
    catch { if (tries < 6) setTimeout(() => pack(i, tries + 1), 600 * 2 ** tries);else delete packs[i]; }
  }
  async function sketch(tries = 0) {
    try {
      const r = await fetch(`${BASE}${FOLDER}/sketch.bin?v=${VERSION}`);if (!r.ok) throw Error(r.status);const all = await r.blob();let at = 0;
      for (const [n, bytes] of data.sketch) { const p = await decode(-1 - n, all.slice(at, at += bytes, 'image/webp'));if (p) sketches.set(n, p);if (!cache.has(goal)) wake(); }
    } catch { if (tries < 6) setTimeout(() => sketch(tries + 1), 600 * 2 ** tries); }
  }
  function plan(i) {
    const id = PLAN_IDS[i];if (plans[id]) return plans[id].ready ? plans[id].img : null;
    const p = plans[id] = {img: new Image()};p.img.src = `${BASE}plans/${id}.webp`;p.img.decode().then(() => { p.ready = true;drawn = '';wake(); }, () => {});return null;
  }
  function fetchAhead() {
    const now = shots[goal].part;for (const i of [now, now + way, now + 1, now + 2]) pack(i);
    // On a fast flick there is no time to decode them all: take every second, third… picture on the way.
    const f = Math.round(shown), want = [goal], skip = Math.min(6, Math.max(1, Math.ceil(Math.abs(pace) * cost / 1000))), on = n => Math.round(n / skip) * skip;
    if (skip === 1) want.push(Math.floor(shown), Math.ceil(shown));
    for (let d = 0; d <= AHEAD && d * skip < KEEP - 3; d++) { want.push(on(f + d * skip * way));if (d <= BEHIND && skip === 1) want.push(f - d * way); }
    for (const n of want) {
      if (busy.size >= BUSY) break;const s = shots[n];
      if (!s || cache.has(n) || busy.has(n) || !(packs[s.part] instanceof Blob)) continue;
      busy.add(n);const began = performance.now(), queue = busy.size;decode(n, packs[s.part].slice(s.at, s.at + s.bytes, 'image/webp')).then(p => { busy.delete(n);cost += ((performance.now() - began) / queue - cost) * .15;if (p) { cache.set(n, p);wake(); } });
    }
    for (const [n, p] of cache) if (n !== held && Math.abs(n - f) > KEEP && Math.abs(n - goal) > KEEP) { p.close?.();cache.delete(n); }
  }

  // --- drawing
  /** the closest picture ready to show, or the closest sketch when that one is much nearer */
  function nearest(n) {
    let best = -1, off = 1e9;for (const m of cache.keys()) { const d = Math.abs(m - n) + (Math.sign(m - n) === way ? .1 : 0);if (d < off) { off = d;best = m; } }
    if (off > 3) for (const m of sketches.keys()) { const d = Math.abs(m - n) + 1.5;if (d < off) { off = d;best = m; } }
    return best;
  }
  const mixed = (a, b, k) => '#' + [0, 2, 4].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  function draw(at) {
    const n = Math.round(at), low = Math.floor(at), both = low !== at && cache.has(low) && cache.has(low + 1), pic = both ? low : nearest(n), k2 = both ? Math.round((at - low) * 32) / 32 : 0, s = shots[n];
    const key = `${n}:${pic}:${view.y.toFixed(1)}:${k2}:${cache.has(pic)}`;if (key === drawn) return;drawn = key;
    if (cache.has(pic)) held = pic; // never let go of the picture on screen
    const from = shots[pic < 0 ? n : pic], next = both ? shots[low + 1] : from, ground = mixed(from.color, next.color, k2), {k, x, y} = view, {w, h, dpr} = size;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);g.globalAlpha = 1;g.fillStyle = ground;g.fillRect(0, 0, w, h);
    const inks = new Map(from.ink.map(([i, a]) => [i, a * (1 - k2)]));if (k2) for (const [i, a] of next.ink) inks.set(i, (inks.get(i) ?? 0) + a * k2);
    for (const [i, a] of inks) { const img = plan(i);if (!img) continue;const [pw, px, py] = PHONE_PLANS[PLAN_IDS[i]], W = pw * k, H = W * img.naturalHeight / img.naturalWidth;g.globalAlpha = a;g.drawImage(img, x + px * k - W / 2, y + py * k - H / 2, W, H); }
    g.globalAlpha = 1;if (pic >= 0) g.drawImage(cache.get(pic) ?? sketches.get(pic), x, y, BOX.w * k, BOX.h * k);
    if (k2) { g.globalAlpha = k2;g.drawImage(cache.get(low + 1), x, y, BOX.w * k, BOX.h * k);g.globalAlpha = 1; }
    if (pic >= 0 && x > 1) for (const [a, b] of [[x - 1, x + 34], [x + BOX.w * k + 1, x + BOX.w * k - 34]]) { // a picture narrower than the screen melts into the ground
      const f = g.createLinearGradient(a, 0, b, 0);f.addColorStop(0, ground);f.addColorStop(1, ground + '00');g.fillStyle = f;g.fillRect(Math.min(a, b), y, 35, BOX.h * k);
    }
    if (pic >= 0 && !started) { started = true;ready();sketch(); }
    if (shots[n + 1]?.color === s.color || shots[n - 1]?.color === s.color || n === shots.length - 1) paint(s.color);
    const c = [0, 2, 4].reduce((t, i) => t + parseInt(from.color.slice(i, i + 2), 16), 0);set(html.dataset, 'ground', c < 400 ? 'deep' : 'day');
    showState(s);
  }
  let tint = '';const paint = c => { if (c !== tint) { tint = c;theme.content = html.style.backgroundColor = film.style.backgroundColor = '#' + c; } };
  const set = (o, key, v) => { if (o[key] !== v) o[key] = v; };
  const fade = (el, v) => { v = v.toFixed(2);if (el.fade === v) return;el.fade = v;el.style.opacity = v;el.style.visibility = v === '0.00' ? 'hidden' : 'visible'; };

  // Between two parts the picture glides from one place to the other while it moves.
  function aim() {
    const part = Math.max(0, parts.findLastIndex(p => shown > p.first - 1)), p = parts[part], a = views[Math.max(0, part - 1)], b = views[part], q = p.move ? ease(0, 1, (shown - p.first + 1) / p.move) : 1, mix = key => a[key] + (b[key] - a[key]) * q;
    view = {k: mix('k'), x: mix('x'), y: mix('y'), room: b.room};
  }

  // --- scroll
  function screens() {
    const y = scrollY;let i = boxes.length - 1;while (i > 0 && y < boxes[i].top) i--;
    const b = boxes[i], unit = b.height / (parts[i].size + (i === boxes.length - 1 ? 1 : 0));
    return Math.max(0, parts[i].from + (y - b.top) / unit);
  }
  const plate = film.querySelector('.nameplate');let named = null;
  function words(y) {
    parts.forEach((p, i) => fade(panels[i], (y < p.words || y > p.to ? 0 : p.talk ? ease(p.words, p.words + .18, y) : p.move ? ease(.62, .95, (shown - p.first + 1) / p.move) : 1) * (i === parts.length - 1 ? 1 : i ? 1 - ease(p.to - .24, p.to - .06, y) : 1 - ease(.05, .4, y))));
    fade(plate, 1 - ease(.1, .55, y));
    const leg = legs.findLast(l => y >= l.y0) ?? legs[0], on = leg.names && shown <= leg.b ? ease(9, 1, leg.b - shown) * (1 - ease(leg.end - .26, leg.end - .1, y)) : 0;
    if (on > 0 && named !== leg) { hide();named = leg;placeNames(Object.entries(leg.names).map(([id, [px, py]]) => ({id, x: view.x + px * view.k, y: view.y + py * view.k})), view.room); }
    if (named) { for (const id in named.names) fade(pins[id], named === leg ? on : 0);if (named !== leg || !on) named = null; }
    onPart(parts.findLastIndex(p => y >= p.from + (p.lands ? p.lands * .5 : 0)));
    return leg;
  }
  const hide = () => { if (named) for (const id in named.names) fade(pins[id], 0); };
  /** the picture the scroll asks for: always the end of a move, never the middle of one */
  function aimed(y) {
    const leg = legs.findLast(l => y >= l.y0) ?? legs[0], k = leg.y1 > leg.y0 ? (y - leg.y0) / (leg.y1 - leg.y0) : 1;
    if (turn.leg !== leg) turn = {leg, on: k > .5, far: k};
    turn.far = turn.on ? Math.max(turn.far, k) : Math.min(turn.far, k);
    // It starts as soon as the thumb means it, and a trembling thumb does not turn it around.
    if (turn.on ? k < .7 && k < turn.far - .2 : k > .3 && k > turn.far + .2 || k >= 1) turn = {leg, on: !turn.on, far: k};
    return turn.on ? leg.b : leg.a;
  }
  /** one step of the move: it speeds up, keeps an even pace and brakes; it hurries when the reader is far ahead */
  function play(to, dt, now) {
    const gap = to - shown, off = Math.abs(gap), dir = Math.sign(gap), leg = legs.find(l => shown < l.b) ?? legs.at(-1), base = parts[leg.part]?.talk ? PACE.talk : PACE.move;
    const next = dir > 0 ? Math.floor(shown) + 1 : Math.ceil(shown) - 1; // wait a moment for a picture that is about to be ready
    const loaded = packs[shots[next].part] instanceof Blob; // or longer, on a slow connection, for the file it is in
    if (off < 70 && !cache.has(next)) { waited ||= now;if (now - waited < (loaded ? 160 : 4000)) { pace = 0;return; } } else waited = 0;
    const top = Math.max(base, off * 2.4), push = Math.max(base, top * .6) * 5, wish = dir * Math.min(top, Math.sqrt(2 * push * off) * .8 + 2);
    pace += Math.max(-push * dt, Math.min(push * dt, wish - pace));if (pace * dir > Math.abs(wish)) pace = wish;
    const move = pace * dt;if (Math.abs(move) >= off && move * dir > 0) { shown = to;pace = 0; } else shown = Math.max(0, Math.min(shots.length - 1, shown + move));
  }
  function tick(now) {
    frame = 0;const gap = now - last, dt = Math.min(.05, Math.max(.004, gap / 1000));last = now;if (gap < 500) worst = Math.max(worst, gap);
    const y = screens(), to = hand ?? aimed(y), near = Math.round(to);
    if (near !== goal) { way = to >= shown ? 1 : -1;goal = near; }
    if (shown < 0 || calm.matches || Math.abs(to - shown) > 170) { shown = to;pace = 0; } // the menu
    else if (shown !== to) play(to, dt, now);
    aim();draw(shown);words(y);fetchAhead();
    if (shown !== to) frame = requestAnimationFrame(tick);
  }
  function wake() { if (!frame) { last = performance.now();frame = requestAnimationFrame(tick); } }
  function measure() {
    const w = html.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2), wide = w > innerHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr);canvas.height = Math.round(h * dpr); }
    boxes = sections.map(s => ({top: s.offsetTop, height: s.offsetHeight}));
    // Each part's picture fills the space above its own words, or beside them on a phone lying down.
    const bar = document.querySelector('.bar').offsetHeight, free = BOX.free[1] - BOX.free[0];size = {w, h, dpr};
    views = panels.map(p => {
      const room = [bar + 2, wide ? innerHeight - 12 : Math.max(bar + 150, p.firstElementChild.offsetTop - 14)], k = Math.min(wide ? w * .56 / BOX.w : w / BOX.w, (room[1] - room[0]) / free);
      // Short words leave a lot of space: the picture then stays near the others instead of sinking to the middle.
      const mid = Math.min((room[0] + room[1]) / 2, room[0] + free * k / 2 + 44);
      return {k, room, x: (wide ? w * .72 : w / 2) - BOX.w * k / 2, y: mid - (BOX.free[0] + BOX.free[1]) / 2 * k};
    });
    film.style.setProperty('--name', `${Math.max(bar + film.querySelector('.nameplate').offsetHeight * .5, views[0].y + 112 * views[0].k).toFixed(0)}px`);
    hide();named = null;drawn = '';wake();
  }
  addEventListener('scroll', wake, {passive: true});
  /** a hand on the picture: k is how far, 0..1, through the move after the one resting now; null lets go and the scroll takes over again */
  function drag(k, leg) { hand = k === null ? null : leg.a + (leg.b - leg.a) * k;wake(); }
  return {measure, wake, drag, resting: () => legs.findIndex(l => l === (legs.findLast(l => screens() >= l.y0) ?? legs[0])), story: {settled: () => started && !frame && shown === goal && cache.has(goal) && !busy.size, at: () => goal, seen: () => [shown, drawn ? +drawn.split(':')[1] + (+drawn.split(':')[3]) : -1, drawn], info: () => { const r = {worst, kept: cache.size};worst = 0;return r; }, legs, parts, goTo: y => { let i = parts.length - 1;while (i > 0 && y < parts[i].from) i--;scrollTo(0, boxes[i].top + (y - parts[i].from) * boxes[i].height / (parts[i].size + (i === parts.length - 1 ? 1 : 0))); }}};
}
