// Writes assets/landing/film/*.bin and landing/film-data.json: the pictures a phone shows while it scrolls,
// made from the landing's own 3D scene. Run it again after changing the models, the camera or landing/film-steps.js.
// The word `sketch` instead of section ids only makes the small sketches again.
//   PLAYWRIGHT_FROM=/path/with/node_modules/package.json node scripts/film.mjs [section ids]
// STORY=drive makes the pictures of the first drive (drive/) instead.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {project} from './presentation.mjs';
import {solidWorker} from './solid-worker.mjs';
import {ease, PHONE_PLANS, planInk, planShow} from '../landing/plans.js';
const DRIVE = process.env.STORY === 'drive', {BOX, FILM, START} = await import(DRIVE ? '../drive/film-steps.js' : '../landing/film-steps.js'), {PLANS} = await import(DRIVE ? '../drive/story.js' : '../landing/plans.js');
const {chromium} = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright-core');
const FOLDER = DRIVE ? 'film-drive' : 'film', out = path.join(project, 'assets/landing', FOLDER), dataFile = path.join(project, DRIVE ? 'drive' : 'landing', 'film-data.json'), asked = process.argv.slice(2);
const code = (await build({plugins: [solidWorker], stdin: {contents: DRIVE ? "export * from './drive/stage.js'" : "export * from './landing/story-stage.js'", resolveDir: project}, bundle: true, format: 'iife', globalName: 'Accord', write: false, target: 'es2022'})).outputFiles[0].text;
const browser = await chromium.launch({channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu']}), page = await browser.newPage({viewport: {width: BOX.w, height: BOX.h}, deviceScaleFactor: 2});
page.on('pageerror', e => console.error(e.message));
await page.setContent('<!doctype html><style>body{margin:0}</style><canvas></canvas>');await page.addScriptTag({content: code});
const names = Object.keys(PHONE_PLANS), art = names.map(n => 'data:image/webp;base64,' + fs.readFileSync(path.join(project, `assets/landing/plans/${n}.webp`)).toString('base64'));
await page.evaluate(async ([BOX, art, places]) => {
  const plans = await Promise.all(art.map(async src => { const i = new Image();i.src = src;await i.decode();return i; }));
  const canvas = document.querySelector('canvas'), stage = window.stage = Accord.createStoryStage(canvas, () => {}, {still: true});
  stage.resize(BOX.w, BOX.h);stage.setFrames(Array(21).fill(BOX.free));stage.prepare();
  for (const t of Accord.WARM ?? [4.5, 7.1, 9.2, 10.5, 11.7, 16.5, 18.5, 19.8, 20.6]) stage.pose(t);
  await new Promise(done => { const wait = () => stage.solidsReady() ? done() : setTimeout(wait, 100);wait(); });
  stage.renderer.setPixelRatio(3);stage.renderer.setSize(BOX.w, BOX.h, false);
  const flat = document.createElement('canvas'), g = flat.getContext('2d', {willReadFrequently: true});
  window.picture = (t, w) => { // the scene at t, w pixels wide, its lines fading out above and below
    const s = stage.pose(t), k = w / BOX.w, h = Math.round(BOX.h * k);flat.width = w;flat.height = h;
    g.imageSmoothingQuality = 'high';g.drawImage(canvas, 0, 0, w, h);
    const fade = g.createLinearGradient(0, 0, 0, h), at = (y, a) => fade.addColorStop(y / BOX.h, `rgba(0,0,0,${a})`);
    at(0, 0);at(44, 1);at(BOX.free[1] + 6, 1);at(BOX.h, 0);g.globalCompositeOperation = 'destination-in';g.fillStyle = fade;g.fillRect(0, 0, w, h);g.globalCompositeOperation = 'source-over';
    return {s, h};
  };
  window.look = t => { const {h} = picture(t, 80);return g.getImageData(0, 0, 80, h).data; };
  // Moments between a and b, spaced so that every picture changes about as much as the one before.
  window.moments = (a, b, n, even) => {
    const N = 90, sum = [0];let was = look(a);
    for (let i = 1; i <= N; i++) { const now = look(a + (b - a) * i / N);let d = 0;for (let j = 0; j < now.length; j++) d += Math.abs(now[j] - was[j]);sum.push(sum[i - 1] + d);was = now; }
    const total = sum[N] || 1, list = [];
    for (let i = 1; i <= n; i++) {
      const x = i / n, soft = even ? x : .55 * x + .45 * x * x * (3 - 2 * x), at = y => .72 * sum[y] / total + .28 * y / N;
      let j = 1;while (j < N && at(j) < soft) j++;
      const k = (soft - at(j - 1)) / (at(j) - at(j - 1) || 1);list.push(a + (b - a) * (j - 1 + Math.min(1, Math.max(0, k))) / N);
    }
    list[n - 1] = b;return list;
  };
  // Pictures are opaque: the flat ground and the giant outline are painted in, which makes them a third of the size.
  window.save = async (t, w, q, color, ink, light) => {
    const {s, h} = picture(t, w), k = w / BOX.w;g.globalCompositeOperation = 'destination-over';
    for (const [i, a] of ink) { const [pw, x, y] = places[i], ph = pw * plans[i].height / plans[i].width;g.globalAlpha = a;g.drawImage(plans[i], (x - pw / 2) * k, (y - ph / 2) * k, pw * k, ph * k); }
    if (light > 0) { // the light behind the car at the opening; it ends inside the picture, so its edges stay flat
      g.save();g.globalAlpha = light;g.translate(200 * k, 226 * k);g.scale(1, .86);const r = g.createRadialGradient(0, 0, 0, 0, 0, 200 * k);r.addColorStop(0, '#fffdf8');r.addColorStop(.46, '#fffdf8b0');r.addColorStop(1, '#fffdf800');g.fillStyle = r;g.fillRect(-w, -h, 2 * w, 2 * h);g.restore();
    }
    g.globalAlpha = 1;g.fillStyle = color;g.fillRect(0, 0, w, h);g.globalCompositeOperation = 'source-over';
    const blob = await new Promise(r => flat.toBlob(r, 'image/webp', q)), bytes = new Uint8Array(await blob.arrayBuffer());
    let text = '';for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(text);
  };
  window.state = t => { const s = stage.pose(t);return {dark: s.dark, ground: s.ground[0], crank: s.crank, gear: s.gear, firing: s.firing, flash: s.flash}; };
}, [BOX, art, names.map(n => PHONE_PLANS[n])]);
fs.mkdirSync(out, {recursive: true});
const data = fs.existsSync(dataFile) ? JSON.parse(fs.readFileSync(dataFile, 'utf8')) : {}, SILVER = [233, 235, 233], rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
let from = START.t, bytes = 0, pictures = 0;
for (const {id, steps, talk} of FILM) {
  const list = id === 'car' ? [[START.t, 1]] : steps, made = [], files = [];
  for (const [to, count, , , labels = []] of list) {
    const a = from;from = to;if (asked.length && !asked.includes(id)) continue;
    const ts = count === 1 ? [to] : await page.evaluate(x => moments(...x), [a, to, count, !!talk && to - a > .5]);
    for (const [i, t] of ts.entries()) {
      const rest = i === ts.length - 1, p = await page.evaluate(t => state(t), t);
      const mix = rgb(p.ground).map((c, j) => Math.round((SILVER[j] + (c - SILVER[j]) * p.dark) * (1 - p.flash * .8) + [143, 60, 22][j] * p.flash * .8)), color = mix.map(c => c.toString(16).padStart(2, '0')).join('');
      const ink = names.map((n, i) => [i, +(PLANS[n] ? planShow(PLANS[n], t) * planInk(p.dark) : 0).toFixed(3)]).filter(x => x[1] > .004);
      const file = Buffer.from(await page.evaluate(x => save(...x), [t, rest ? 960 : 576, rest ? .78 : .42, '#' + color, ink, 1 - ease(.5, 1, t)]), 'base64');files.push(file);
      // size, ground colour, outlines behind it, crank angle, gear, cylinder firing, and where the names point on a picture that rests
      made.push([file.length, color, ink, Math.round(p.crank), p.gear, p.firing, ...(rest && labels.length ? [await page.evaluate(ns => Object.fromEntries(ns.map(n => [n, stage.anchor(n).map(Math.round)])), labels)] : [])]);
    }
  }
  if (made.length) { data[id] = made;fs.writeFileSync(path.join(out, id + '.bin'), Buffer.concat(files)); }
  const size = (data[id] ?? []).reduce((s, f) => s + f[0], 0);bytes += size;pictures += data[id]?.length ?? 0;console.log(`${id}: ${data[id]?.length} pictures, ${(size / 1024).toFixed(0)} KB`);
}
// Sketches: every fifth picture very small and all in one file. They stand in when a flick outruns the real pictures.
{ const all = FILM.flatMap(({id}) => { const pack = fs.readFileSync(path.join(out, id + '.bin'));let at = 0;return data[id].map(f => pack.subarray(at, at += f[0])); }), files = [];data.sketch = [];
  for (let n = 0; n < all.length; n = n === all.length - 1 ? n + 1 : Math.min(n + 5, all.length - 1)) {
    const file = Buffer.from(await page.evaluate(async src => { const i = new Image();i.src = 'data:image/webp;base64,' + src;await i.decode();const c = document.createElement('canvas');c.width = 240;c.height = 288;const g = c.getContext('2d');g.imageSmoothingQuality = 'high';g.drawImage(i, 0, 0, 240, 288);return c.toDataURL('image/webp', .4).split(',')[1]; }, all[n].toString('base64')), 'base64');
    files.push(file);data.sketch.push([n, file.length]);
  }
  const sketch = Buffer.concat(files);fs.writeFileSync(path.join(out, 'sketch.bin'), sketch);console.log(`sketches: ${files.length}, ${(sketch.length / 1024).toFixed(0)} KB`); }
if (DRIVE) data.folder = FOLDER;fs.writeFileSync(dataFile, JSON.stringify(data));console.log(`${pictures} pictures, ${(bytes / 1048576).toFixed(1)} MB`);
await browser.close();
