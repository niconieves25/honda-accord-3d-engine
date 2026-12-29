// Visual check for the landing story. Not part of `npm test`: it needs playwright-core and Chrome.
//   PLAYWRIGHT_FROM=/path/with/node_modules/package.json node tests/landing-shots.mjs OUT 1440x900 0,1.3,2.3 [en] [reduce]
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const {chromium} = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright-core');
const [out = '.', size = '1440x900', times = '0,1.3,2.3,3.5,4.5,5.6,6.1,7.5,8.5,9.5,11', ...flags] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const page0 = pathToFileURL(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../index.html')).href;
const browser = await chromium.launch({channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu']});
const page = await browser.newPage({viewport: {width, height}, reducedMotion: flags.includes('reduce') ? 'reduce' : 'no-preference'});
const errors = [];
page.on('pageerror', e => errors.push(e.message));page.on('console', m => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); });
await page.goto(page0);
await page.waitForFunction(() => window.__story?.settled(), null, {timeout: 20000});
await page.waitForTimeout(1000); // the picture fades in once
if (flags.includes('en')) await page.click('[data-language=en]');
for (const t of times.split(',').map(Number)) {
  await page.evaluate(t => {
    const s = [...document.querySelectorAll('main>section')], i = Math.min(s.length - 1, Math.floor(t)), last = i === s.length - 1;
    scrollTo(0, s[i].offsetTop + (last ? s[i].offsetHeight - innerHeight : s[i].offsetHeight) * (t - i));
  }, t);
  await page.waitForTimeout(80);
  await page.waitForFunction(() => window.__story.settled(), null, {timeout: 15000});
  await page.screenshot({path: path.join(out, `${size}-${String(t.toFixed(2)).padStart(5, '0')}.png`)});
}
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
console.log(JSON.stringify({size, overflow, errors}));
await browser.close();
