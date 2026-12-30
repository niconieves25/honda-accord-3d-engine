// The first drive as phones see it; the format is explained in landing/film-steps.js.
export {BOX, START, PACE} from '../landing/film-steps.js';
export const FILM = [
  {id: 'car', steps: []},
  {id: 'meet', steps: [[1.02, 44, .55, .5], [1.5, 30, .55, .5]]},
  {id: 'inside', steps: [[2, 44, .55, .35], [3, 74, .55, .6]]},
  {id: 'key', steps: [[3.3, 28, .55, .9, ['key']], [3.6, 30, .3, 0], [3.9, 40, .4, .7]]},
  {id: 'engine', steps: [[4.24, 36, .55, .25], [4.92, 76, .55, .7]]},
  {id: 'first', steps: [[5.2, 44, .55, .9, ['first']], [5.42, 28, .3, 0], [5.92, 36, .4, .7]]},
  {id: 'go', steps: [[6.4, 54, .55, .1], [7, 60, .55, .6]]},
];
