// The shift pattern: where the lever stands for each gear, and which gear a dragged lever would fall into.
// `a` runs across (-1 towards the driver, 1 away), `b` along the car (1 forward, -1 back).
export const GATE = {1: [-1, 1], 2: [-1, -1], 3: [0, 1], 4: [0, -1], 5: [1, 1], [-1]: [1, -1], 0: [0, 0]};
export const near = ([a, b]) => { if (Math.abs(b) < .5) return 0;const col = Math.round(Math.max(-1, Math.min(1, a)));return +Object.keys(GATE).find(g => g !== '0' && GATE[g][0] === col && GATE[g][1] === Math.sign(b)); };
/** keeps a dragged lever inside the slots */
export function guide(a, b, from) {
  a = Math.max(-1, Math.min(1, a));b = Math.max(-1, Math.min(1, b));
  const col = Math.round(a);if (Math.abs(from[1]) > .3) return [Math.round(from[0]), b]; // in a slot: only along it
  return Math.abs(b) > .3 && Math.abs(a - col) < .38 ? [col, b] : [a, Math.max(-.28, Math.min(.28, b))];
}
