// Browser side of export-readme-animation.mjs: the landing's own car, opening
// and closing. Bundled on the fly, never published.
import {createStoryStage} from '../landing/story-stage.js';

const st = createStoryStage(document.getElementById('gl'), () => {});
st.resize(innerWidth, innerHeight);
st.prepare();
// Story time: 1.42 is the finished car, 1.67 is the car with its panels apart.
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
window.drawFrame = u => st.pose(1.42 + .25 * ease((u - .1) / .35) * (1 - ease((u - .6) / .35)));
window.drawFrame(0);
const wait = () => st.solidsReady() ? window.ready = true : setTimeout(wait, 100);
wait();
