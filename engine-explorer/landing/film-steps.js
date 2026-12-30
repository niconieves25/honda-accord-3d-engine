// The story as phones see it. A phone never draws the 3D model: it shows pictures of it, made in advance by
// scripts/film.mjs from the same scene the computer draws live. One thing happens at a time: the picture moves,
// it stops, the words and names appear, and it rests there for a while before the next move.
//
// Each section is a list of steps [t it ends at, pictures, screens of scroll to move, screens to rest, names].
// `talk` keeps the section's words up while the picture moves, for the parts where the movement is the lesson.
export const BOX = {w: 400, h: 480, free: [62, 402]}; // the picture, and the part of it the subject fills
export const START = {t: 0, rest: .3};
export const FILM = [
  {id: 'car', steps: []},
  {id: 'body', steps: [[1.15, 26, 1.3, .9, ['wheelbase', 'length']], [1.44, 14, .7, .7]]},
  {id: 'engine', steps: [[2.3, 38, 1.8, .9]]},
  {id: 'size', steps: [[3.4, 28, 1.2, .9]]},
  {id: 'valves', steps: [[4.5, 24, 1.1, 1]]},
  {id: 'intake', steps: [[5.02, 18, .9, .4], [5.97, 20, 1.1, .5]], talk: true},
  {id: 'compression', steps: [[6.97, 20, 1.1, .5]], talk: true},
  {id: 'combustion', steps: [[7.97, 24, 1.2, .5]], talk: true},
  {id: 'exhaust', steps: [[8.86, 20, 1.1, .5]], talk: true},
  {id: 'crank', steps: [[9.24, 14, .7, .4], [9.72, 32, 1.4, .6]], talk: true},
  {id: 'parts', steps: [[10.5, 26, 1.2, 1.1, ['valveCover', 'head', 'crankshaft', 'oilPan', 'plenum']]]},
  {id: 'clutch', steps: [[11.28, 26, 1.2, 1, ['flywheelPin', 'discPin', 'platePin', 'release']], [11.5, 16, .8, .3], [11.885, 26, 1.5, .9, ['gears', 'shiftFork', 'synchro']]]},
  {id: 'drive', steps: [[12.5, 26, 1.2, 1, ['joint', 'midshaft']]]},
  {id: 'suspension', steps: [[13.36, 26, 1.2, 1, ['upperArm', 'spring', 'knuckle', 'radiusRod']], [13.7, 20, .9, .9, ['trailingArm']]]},
  {id: 'steering', steps: [[14.3, 26, 1.2, .8, ['column']], [14.72, 26, 1.1, 1, ['rack', 'tieRod']]]},
  {id: 'brakes', steps: [[15.4, 26, 1.2, 1, ['disc', 'hub']], [15.7, 20, .9, .9, ['booster', 'master', 'modulator']]]},
  {id: 'fuel', steps: [[16.34, 26, 1.2, .8], [16.63, 18, .9, .8, ['catalyst']], [16.88, 20, .9, .9, ['tank', 'muffler']]]},
  {id: 'cooling', steps: [[17.36, 26, 1.2, 1, ['radiator', 'heater']], [17.75, 18, .9, .8, ['fan']]]},
  {id: 'electric', steps: [[18.4, 24, 1.2, .9], [18.75, 20, .9, .9, ['battery', 'relays', 'starter']]]},
  {id: 'cabin', steps: [[19.58, 34, 1.5, .6], [19.97, 18, .9, .7]]},
  {id: 'whole', steps: [[20.5, 32, 1.4, .6], [21, 28, 1.3, .6]]},
];
