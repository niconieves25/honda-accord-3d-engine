// Visual check for the simple engine page. Needs playwright-core and Chrome, like landing-shots.mjs.
//   PLAYWRIGHT_FROM=/path/with/node_modules/package.json node tests/engine-shots.mjs OUT 1440x900 [en] [reduce]
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const {chromium} = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright-core');
const [out = '.', size = '1440x900', ...flags] = process.argv.slice(2), [width, height] = size.split('x').map(Number);
const browser = await chromium.launch({channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu']});
const page = await browser.newPage({viewport: {width, height}, reducedMotion: flags.includes('reduce') ? 'reduce' : 'no-preference'});
const errors = [], seen = {};let n = 0;
page.on('pageerror', e => errors.push(e.message));page.on('console', m => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); });
await page.goto(pathToFileURL(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../index.html')).href);
await page.waitForSelector('html.ready', {timeout: 20000});await page.waitForTimeout(900);
if (flags.includes('en')) await page.click('[data-language=en]');
const shot = async name => { await page.waitForTimeout(1500);await page.screenshot({path: path.join(out, `${size}-${String(n++).padStart(2, '0')}-${name}.png`)});seen[name] = await page.evaluate(() => ({part: __engine.state.part, ...__engine.info()})); };
await shot('full');
for (const v of ['cut', 'crank', 'apart']) { await page.click(`[data-view=${v}]`);await shot(v); }
await page.click('[data-view=full]');await page.waitForTimeout(1500);
await page.mouse.click(...(width / height < .9 ? [width * .5, height * .3] : [width * .65, height * .5]));await shot('tapped');
await page.selectOption('#piece', 'camshaft');await shot('chosen');
await page.click('#run');await page.click('#size');await page.click('#size');await shot('largest-text');
console.log(JSON.stringify({size, overflow: await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), errors, seen}));
await browser.close();
