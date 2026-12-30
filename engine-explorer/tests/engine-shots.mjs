// Visual check for the car explorer. Needs playwright-core and Chrome, like landing-shots.mjs.
//   PLAYWRIGHT_FROM=/path/with/node_modules/package.json node tests/engine-shots.mjs OUT 1440x900 [en] [reduce] [only=car,clutch,engine,rest or drive,brakes,…]
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const {chromium} = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright-core');
const [out = '.', size = '1440x900', ...flags] = process.argv.slice(2), [width, height] = size.split('x').map(Number), only = flags.find(f => f.startsWith('only='))?.slice(5).split(',') ?? ['car', 'clutch', 'engine', 'rest'];
const browser = await chromium.launch({channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu']});
const page = await browser.newPage({viewport: {width, height}, reducedMotion: flags.includes('reduce') ? 'reduce' : 'no-preference'});
const errors = [], seen = {}, tall = width / height < .9;let n = 0;
page.on('pageerror', e => errors.push(e.message));page.on('console', m => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); });
const file = pathToFileURL(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../index.html')).href;
const open = async (query = '') => { await page.goto(file + query);await page.waitForSelector('html.ready', {timeout: 30000});if (flags.includes('en')) await page.click('[data-language=en]'); };
const shot = async (name, wait = 2400) => {
  await page.waitForTimeout(700);await page.waitForFunction(() => !document.querySelector('#busy').textContent, null, {timeout: 40000});await page.waitForTimeout(wait);
  await page.screenshot({path: path.join(out, `${size}-${String(n++).padStart(2, '0')}-${name}.png`)});
  seen[name] = await page.evaluate(() => { const {level, ...i} = __engine.info(), s = __engine.state;return {at: [s.system, s.view, s.part ?? s.hint].join(' '), ...i, over: document.documentElement.scrollWidth - document.documentElement.clientWidth}; });
};
const views = async (name, list = ['cut', 'inside', 'apart']) => { for (const v of list) { await page.click(`[data-view=${v}]`);await shot(name + '-' + v); } };
if (only.includes('car')) {
  await open();await shot('car');await views('car');await page.click('[data-view=full]');
  await page.selectOption('#piece', 'brakes');await shot('car-brakes');await page.selectOption('#piece', 'clutch');await shot('car-clutch');await page.click('#enter');await shot('entered');await page.click('#out');await shot('returned');
  await page.mouse.click(...(tall ? [width * .5, height * .3] : [width * .68, height * .5]));await shot('tapped');
}
if (only.includes('clutch')) {
  await open('?system=clutch');await shot('clutch');await views('clutch');await page.click('[data-view=inside]');await page.click('[data-gear="4"]');await shot('fourth');
  await page.selectOption('#piece', 'clutchDisc');await page.click('#sheet summary');await shot('disc');await page.selectOption('#piece', 'gear3');await shot('third-gears');
  await page.click('[data-view=apart]');await page.selectOption('#piece', 'bevels');await shot('bevels');
}
if (only.includes('engine')) { await open('?system=engine');await shot('engine');await views('engine');await page.selectOption('#piece', 'camshaft');await shot('camshaft'); }
const PICK = {body: 'doorF', drive: 'bootOut', suspension: 'frontSpring', steering: 'tieEnd', brakes: 'caliper', fuel: 'fuelPump', cooling: 'compressor', electric: 'starter', cabin: 'doorTrim'};
for (const [s, piece] of Object.entries(PICK)) if (only.includes('rest') || only.includes(s)) { await open('?system=' + s);await shot(s);await views(s);await page.click('[data-view=full]');await page.selectOption('#piece', piece);await shot(s + '-' + piece); }
console.log(JSON.stringify({size, errors: [...new Set(errors)], seen}, null, 1));
await browser.close();
