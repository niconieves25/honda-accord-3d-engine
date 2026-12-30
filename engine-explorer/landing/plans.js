// Behind everything, the outline of the part itself, far larger than the screen.
export const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a)));return t * t * (3 - 2 * t); };
// [from, to] in sections, and how far it turns on a computer, in degrees.
export const PLANS = {car: [-.3, 1.86, 0], engine: [1.86, 4.96, 0], strokes: [4.96, 10.96, 0], box: [10.96, 11.98, 14], drive: [11.96, 12.98, 0], suspension: [12.96, 13.98, 0], steering: [13.96, 14.98, 10],
  brakes: [14.96, 15.98, 26], fuel: [15.96, 16.98, 0], cooling: [16.96, 17.98, 0], electric: [17.96, 18.98, 0], cabin: [18.96, 19.9, 0], whole: [19.9, 22, 0]};
export const planShow = ([from, to], t) => ease(from - .1, from + .14, t) * (1 - ease(to - .12, to + .06, t));
export const planInk = dark => .11 + .39 * dark;
// On a phone it stays still: [width, centre x, centre y], in the units of the picture (see BOX in film-steps.js).
export const PHONE_PLANS = {car: [600, 200, 232], engine: [760, 184, 232], strokes: [600, 200, 232], box: [800, 240, 232], drive: [2240, -160, 250], suspension: [1320, 168, 470], steering: [1200, 336, 340],
  brakes: [1680, 16, 0], fuel: [2240, -360, 232], cooling: [1040, 160, 232], electric: [2080, 1080, 296], cabin: [1440, 320, 325], whole: [1680, -160, 296]};
