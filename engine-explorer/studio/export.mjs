// Writes the finished car as car.glb for studio/render.py.   node studio/export.mjs car.glb [step in mm]
import fs from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {project} from '../scripts/presentation.mjs';
import {solidWorker} from '../scripts/solid-worker.mjs';
const {chromium} = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright-core');
const [out = 'car.glb', detail = '1.6'] = process.argv.slice(2), page = path.resolve(out) + '.html';
const {outputFiles: [{text}]} = await build({plugins: [solidWorker], entryPoints: [path.join(project, 'studio/export-page.js')], bundle: true, format: 'iife', write: false, target: 'es2022', logLevel: 'error'});
fs.writeFileSync(page, '<!doctype html><body><script>' + text.replace(/<\/script/gi, '<\\/script') + '</script>');
const browser = await chromium.launch({channel: 'chrome'});
try {
  const p = await browser.newPage();await p.goto(pathToFileURL(page) + '?detail=' + detail);await p.waitForFunction(() => window.ready?.(), null, {timeout: 240000});
  const [file, made] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => window.dump())]);await file.saveAs(out);console.log(`${out}: ${made.n} meshes, ${made.mb.toFixed(1)} MB`);
} finally { await browser.close();fs.rmSync(page); }
