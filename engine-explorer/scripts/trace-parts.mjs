// Writes assets/landing/plans/*.webp: the big outlines behind the landing's sections, drawn from our own 3D model.
// Needs playwright-core and Chrome:  PLAYWRIGHT_FROM=/path/with/node_modules/package.json node scripts/trace-parts.mjs [names]
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {project} from './presentation.mjs';
const {chromium} = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright-core');
const out = path.join(project, 'assets/landing/plans'), names = process.argv.length > 2 ? process.argv.slice(2) : ['car', 'engine', 'strokes', 'brakes'];
const code = (await build({entryPoints: [path.join(project, 'scripts/part-drawings.js')], bundle: true, format: 'iife', write: false, target: 'es2022'})).outputFiles[0].text;
const browser = await chromium.launch({channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu']}), page = await browser.newPage();
page.on('pageerror', e => console.error(e.message));
await page.setContent('<!doctype html>');await page.addScriptTag({content: code});fs.mkdirSync(out, {recursive: true});
for (const name of names) {
  const {W, H, url} = await page.evaluate(n => window.drawPart(n, 1600), name), data = Buffer.from(url.split(',')[1], 'base64');
  fs.writeFileSync(path.join(out, name + '.webp'), data);console.log(`${name} ${W}x${H} ${(data.length / 1024).toFixed(0)} KB`);
}
await browser.close();
