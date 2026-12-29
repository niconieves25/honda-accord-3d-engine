// Renders the looping engine animations in the repository README.
//   node scripts/export-readme-animation.mjs            full loops
//   node scripts/export-readme-animation.mjs --stills   a few PNG frames for review
// Needs Playwright with Chromium, and ffmpeg. Neither is a project dependency.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import {project} from './presentation.mjs';

const {chromium} = createRequire(import.meta.url)('playwright');
const FPS = 15, WORKERS = 3;
const SCENES = {
  engine: {script: 'readme-animation', width: 880, height: 520, seconds: 12, backdrop: '#d9dbde'},
  cutaway: {script: 'readme-animation', width: 520, height: 520, seconds: 6, backdrop: '#d9dbde'},
  // The landing leaves room for its copy, so the car is cropped out of a wider frame.
  car: {script: 'readme-car', width: 1000, height: 480, output: 880, seconds: 8, clip: {x: 220, y: 60, width: 640, height: 350}, backdrop: 'linear-gradient(#dfe4e5,#cbd2d5 62%,#bcc5c9)'},
};
// Name scenes to render only those, for example: car --stills
const wanted = process.argv.slice(2).filter(a => a in SCENES);
// Same worker packaging as build-landing.mjs.
const solidWorker = {name: 'solid-worker', setup(b) {
  b.onResolve({filter: /^worker:/}, a => ({path: path.join(project, 'landing', a.path.slice(7) + '.js'), namespace: 'worker'}));
  b.onLoad({filter: /.*/, namespace: 'worker'}, async a => ({loader: 'text', contents: await bundle(a.path)}));
}};
const bundle = async file => (await build({plugins: [solidWorker], entryPoints: [file], bundle: true, minify: true, format: 'iife', write: false, target: 'es2022'})).outputFiles[0].text;
const stills = process.argv.includes('--stills');
const browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
for (const [scene, {script, width, height, seconds, backdrop, output: outputWidth = width, clip = {x: 0, y: 0, width, height}}] of Object.entries(SCENES)) {
  if (wanted.length && !wanted.includes(scene)) continue;
  const code = await bundle(path.join(project, `scripts/${script}.js`));
  const total = FPS * seconds;
  const frames = Array.from({length: stills ? 6 : total}, (_, i) => stills ? Math.round(i * total / 6) : i);
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), `readme-${scene}-`));
  await Promise.all(Array.from({length: WORKERS}, async (_, worker) => {
    const page = await browser.newPage({viewport: {width, height}, deviceScaleFactor: 2});
    page.on('pageerror', error => console.error(error));
    await page.setContent(`<!doctype html><style>html,body{margin:0;background:${backdrop} fixed;overflow:hidden}canvas{display:block;width:100vw;height:100vh}</style><canvas id="gl"></canvas>`);
    await page.addScriptTag({content: code});
    await page.waitForFunction(() => window.ready, null, {timeout: 120000});
    for (const frame of frames.filter((_, i) => i % WORKERS === worker)) {
      await page.evaluate(([u, name]) => window.drawFrame(u, name), [frame / total, scene]);
      await page.screenshot({path: path.join(temp, `${String(frame).padStart(4, '0')}.png`), clip, timeout: 120000});
    }
    await page.close();
  }));
  console.log(`${scene}: ${frames.length} frames in ${temp}`);
  if (stills) continue;
  const output = path.join(project, `docs/readme/${scene}.webp`);
  fs.mkdirSync(path.dirname(output), {recursive: true});
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(temp, '%04d.png'),
    '-vf', `scale=${outputWidth}:-2:flags=lanczos`, '-c:v', 'libwebp_anim', '-quality', '72', '-loop', '0', output]);
  console.log(`${output} · ${(fs.statSync(output).size / 1048576).toFixed(1)} MB`);
}
await browser.close();
