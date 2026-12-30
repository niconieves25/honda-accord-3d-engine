// The first drive: see the car, get in, turn the key, first gear, go. The picture tells it; the words only name the moment.
// Sections, each a whole number of t: 0 car, 1 meet, 2 inside, 3 key, 4 engine, 5 first, 6 go.
export const SECTIONS = ['car', 'meet', 'inside', 'key', 'engine', 'first', 'go'];
export const END = SECTIONS.length;
// The moments the reader can do by hand: turning the key and moving the lever. Scrolling does the same.
// The hand moves it from `from` to `by`; letting go plays on to `to`.
export const HANDS = {key: {part: 3, from: 3.3, by: 3.6, to: 3.86}, first: {part: 5, from: 5.2, by: 5.42, to: 5.6}};
export const copy = {
  es: {title: 'Honda Accord 1993, la primera vuelta', skip: 'Ir directo al auto en 3D', explorer: 'Explorar en 3D',
    car: 'Vamos a dar una vuelta.', meet: 'Accord EX, 1993', inside: 'Súbete.', key: 'Gira la llave.', engine: 'Despertó.', first: 'Mete primera.', go: 'Y se va.',
    doKey: 'Girar la llave', doFirst: 'Meter primera', next: 'Muestra: aquí siguen la curva, el freno y la noche.', enter: 'Explorar el auto en 3D'},
  en: {title: 'Honda Accord 1993, the first drive', skip: 'Go straight to the 3D car', explorer: 'Explore in 3D',
    car: 'Let’s go for a drive.', meet: 'Accord EX, 1993', inside: 'Get in.', key: 'Turn the key.', engine: 'It’s awake.', first: 'Into first.', go: 'And away.',
    doKey: 'Turn the key', doFirst: 'Shift into first', next: 'Sample: the corner, the brakes and the night come next.', enter: 'Explore the car in 3D'},
};
// Giant outlines behind each moment: [from, to, degrees it turns on a computer].
export const PLANS = {car: [-.3, 1.95, 0], cabin: [1.95, 3.9, 0], engine: [3.9, 4.95, 0], box: [4.95, 5.95, 14], whole: [5.95, 9, 0]};
