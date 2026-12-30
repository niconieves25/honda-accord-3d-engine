// The story as phones see it. A phone never draws the 3D model: it shows pictures of it, made in advance by
// scripts/film.mjs from the same scene the computer draws live. One thing happens at a time: the picture moves,
// it stops, the words and names appear, and it rests there for a while before the next move. The scroll only says
// which move comes next; the move itself plays on its own, so it never stops halfway with the car half built.
//
// Each section is a list of steps [t it ends at, pictures, screens of scroll in which it starts, screens to rest, names].
// PACE is pictures per second. `talk` plays slower and keeps the section's words up while the picture moves, for the parts where the movement is the lesson.
export const BOX = {w: 400, h: 480, free: [62, 402]}; // the picture, and the part of it the subject fills
export const START = {t: 0, rest: .3};
export const PACE = {move: 50, talk: 34};
export const FILM = [
  {id: 'car', steps: []},
  {id: 'body', steps: [[1.15, 42, .55, .9, ['wheelbase', 'length']], [1.44, 22, .55, .7]]},
  {id: 'engine', steps: [[2.3, 60, .55, .9]]},
  {id: 'size', steps: [[3.4, 44, .55, .9]]},
  {id: 'valves', steps: [[4.5, 38, .55, 1]]},
  {id: 'intake', steps: [[5.02, 28, .55, .4], [5.97, 32, .55, .5]], talk: true},
  {id: 'compression', steps: [[6.97, 32, .55, .5]], talk: true},
  {id: 'combustion', steps: [[7.97, 38, .55, .5]], talk: true},
  {id: 'exhaust', steps: [[8.86, 32, .55, .5]], talk: true},
  {id: 'crank', steps: [[9.24, 22, .55, .4], [9.72, 52, .55, .6]], talk: true},
  {id: 'parts', steps: [[10.5, 42, .55, 1.1, ['valveCover', 'head', 'crankshaft', 'oilPan', 'plenum']]]},
  {id: 'clutch', steps: [[11.28, 42, .55, 1, ['flywheelPin', 'discPin', 'platePin', 'release']], [11.5, 26, .55, .3], [11.885, 42, .55, .9, ['gears', 'shiftFork', 'synchro']]]},
  {id: 'drive', steps: [[12.5, 42, .55, 1, ['joint', 'midshaft']]]},
  {id: 'suspension', steps: [[13.36, 42, .55, 1, ['upperArm', 'spring', 'knuckle', 'radiusRod']], [13.7, 32, .55, .9, ['trailingArm']]]},
  {id: 'steering', steps: [[14.3, 42, .55, .8, ['column']], [14.72, 42, .55, 1, ['rack', 'tieRod']]]},
  {id: 'brakes', steps: [[15.4, 42, .55, 1, ['disc', 'hub']], [15.7, 32, .55, .9, ['booster', 'master', 'modulator']]]},
  {id: 'fuel', steps: [[16.34, 42, .55, .8], [16.63, 28, .55, .8, ['catalyst']], [16.88, 32, .55, .9, ['tank', 'muffler']]]},
  {id: 'cooling', steps: [[17.36, 42, .55, 1, ['radiator', 'heater']], [17.75, 28, .55, .8, ['fan']]]},
  {id: 'electric', steps: [[18.4, 38, .55, .9], [18.75, 32, .55, .9, ['battery', 'relays', 'starter']]]},
  {id: 'cabin', steps: [[19.58, 54, .55, .6], [19.97, 28, .55, .7]]},
  {id: 'whole', steps: [[20.5, 52, .55, .6], [21, 44, .55, .6]]},
];
