// Every piece of the clutch and gearbox that can be touched, with one sheet each.
//
// Part numbers and quantities: the 1993 Accord EX 4-door 5-speed parts catalogue. Measurements: Honda's
// workshop measurement tables, which are for markets outside the USA. `kind` is the usual material for such
// a piece: no drawing states it, so the page always calls it approximate. null means the sources do not say.
import {TEETH} from '../landing/solid-gearbox.js';

const CAT = {es: 'Catálogo de piezas Honda, Accord EX 1993 de 4 puertas y 5 marchas', en: 'Honda parts catalogue, 1993 Accord EX 4-door 5-speed'};
const M93 = {es: 'Tabla de medidas Honda 1993, mercado fuera de EE. UU.', en: 'Honda measurement table 1993, market outside the USA'};
const M91 = {es: 'Manual de taller Honda 1991, mercado fuera de EE. UU.', en: 'Honda workshop manual 1991, market outside the USA'};
const RATIO = ['3,307', '1,809', '1,185', '0,870', '0,685'];
const KIND = {alloy: ['Aluminio fundido', 'Cast aluminium'], gear: ['Acero de engranajes', 'Gear steel'], steel: ['Acero', 'Steel'], iron: ['Hierro fundido', 'Cast iron'], brass: ['Latón', 'Brass'], lining: ['Acero con forro de fricción', 'Steel with friction lining'], rubber: ['Goma y tubo de acero', 'Rubber and steel pipe'], plastic: ['Acero, con pomo de plástico', 'Steel, with a plastic knob'], cable: ['Cable de acero con funda', 'Sheathed steel cable']};

/** id, the named groups it is made of, how far it moves when taken apart (mm: back, up, left), then the sheet */
const P = (id, nodes, away, kind, qty, pn, es, en, size, limit, more) => ({id, nodes, away, kind: KIND[kind] && {es: KIND[kind][0], en: KIND[kind][1]}, qty, pn, es: Object.fromEntries(['name', 'does', 'where', 'connects', 'moves'].map((k, i) => [k, es[i]])), en: Object.fromEntries(['name', 'does', 'where', 'connects', 'moves'].map((k, i) => [k, en[i]])), size: size && {es: size[0], en: size[1]}, limit: limit && {es: limit[0], en: limit[1]}, source: [CAT, ...more ? [more] : []]});
const gear = (n, away, pn, size, limit, extra) => {
  const [a, b] = TEETH[n - 1], names = [['primera', 'first'], ['segunda', 'second'], ['tercera', 'third'], ['cuarta', 'fourth'], ['quinta', 'fifth']][n - 1], cut = n < 3, over = n > 3, r = RATIO[n - 1];
  return P('gear' + n, ['m' + n, 'c' + n], away, 'gear', '2', pn,
    [`Engranajes de ${names[0]}`, over ? `El eje de salida gira más rápido que el motor: por cada vuelta de salida, el motor da ${r}. ${n === 5 ? 'Es la marcha para carretera.' : ''}`.trim() : `El motor da ${r} vueltas por cada vuelta del eje de salida. ${['Da la mayor fuerza para arrancar.', 'Gana velocidad con mucha fuerza.', 'Equilibra fuerza y velocidad.'][n - 1]}`,
      'Una rueda en el eje principal y otra en el contraeje.', 'Siempre están engranadas entre sí. El sincronizador decide si transmiten fuerza.', cut ? 'La rueda chica es parte del eje principal. La grande gira libre en el contraeje hasta que se elige esta marcha.' : 'La rueda del eje principal gira libre hasta que se elige esta marcha. La otra va fija al contraeje.'],
    [`${names[1][0].toUpperCase() + names[1].slice(1)} gears`, over ? `The output shaft turns faster than the engine, which makes ${r.replace(',', '.')} turns for each one. ${n === 5 ? 'This is the motorway gear.' : ''}`.trim() : `The engine makes ${r.replace(',', '.')} turns for each turn of the output shaft. ${['It gives the most force for setting off.', 'It gains speed with plenty of force.', 'It balances force and speed.'][n - 1]}`,
      'One wheel on the mainshaft and one on the countershaft.', 'They are always in mesh. The synchronizer decides whether they carry force.', cut ? 'The small wheel is part of the mainshaft. The large one spins freely on the countershaft until this gear is chosen.' : 'The mainshaft wheel spins freely until this gear is chosen. The other is fixed to the countershaft.'],
    [`Relación ${r}. ${size[0]}Dientes del modelo, aproximados: ${a} y ${b}`, `Ratio ${r.replace(',', '.')}. ${size[1]}Teeth in the model, approximate: ${a} and ${b}`], limit, extra);
};

export const GROUPS = [
  ['clutch', {es: 'Clutch', en: 'Clutch'}], ['shafts', {es: 'Ejes y rodamientos', en: 'Shafts and bearings'}], ['gears', {es: 'Engranajes', en: 'Gears'}],
  ['shift', {es: 'Cambio de marchas', en: 'Gear change'}], ['diff', {es: 'Diferencial', en: 'Differential'}], ['cases', {es: 'Carcasas', en: 'Housings'}], ['controls', {es: 'Pedal, palanca y cables', en: 'Pedal, lever and cables'}],
];
export const PIECES = {
  clutch: [
    P('flywheel', ['flywheel'], [0, 0, 720], 'iron', '1', '22100-PT7-013',
      ['Volante de inercia', 'Guarda energía al girar y suaviza los golpes de los cilindros. Su cara lisa es donde se apoya el disco.', 'Al final del cigüeñal, entre el motor y la caja.', 'Se atornilla al cigüeñal con ocho tornillos. El plato de presión se atornilla a él.', 'Gira siempre con el motor.'],
      ['Flywheel', 'It stores energy as it turns and smooths out the cylinders. The disc rests on its flat face.', 'At the end of the crankshaft, between engine and gearbox.', 'Eight bolts hold it to the crankshaft. The pressure plate bolts onto it.', 'Always turns with the engine.']),
    P('clutchDisc', ['clutchDisc'], [0, 0, 620], 'lining', '1', '22200-PT1-020',
      ['Disco de clutch', 'Pasa la fuerza del motor a la caja cuando queda apretado. Sus resortes suavizan el tirón.', 'Entre el volante y el plato de presión.', 'Sus estrías entran en la punta del eje principal de la caja.', 'Gira con la caja. Al pisar el pedal queda suelto.'],
      ['Clutch disc', 'It passes the engine’s force to the gearbox when it is squeezed. Its springs soften the jolt.', 'Between the flywheel and the pressure plate.', 'Its splines slide onto the nose of the gearbox mainshaft.', 'Turns with the gearbox. Pressing the pedal sets it free.'],
      ['Espesor nuevo: 8,5 a 9,2 mm. Remaches: 1,3 mm bajo la superficie', 'New thickness: 8.5 to 9.2 mm. Rivets: 1.3 mm below the surface'], ['Espesor mínimo: 6,1 mm. Remaches: 0,2 mm', 'Minimum thickness: 6.1 mm. Rivets: 0.2 mm'], M91),
    P('clutchPressurePlate', ['clutchPressurePlate'], [0, 0, 500], 'iron', '1', '22300-PT7-023',
      ['Plato de presión', 'Aprieta el disco contra el volante con un resorte en forma de estrella.', 'Atornillado al volante, por encima del disco.', 'Seis tornillos lo unen al volante. El collarín empuja el centro de su resorte.', 'Gira con el motor. Al pisar el pedal, su resorte se dobla y suelta el disco.'],
      ['Pressure plate', 'It squeezes the disc against the flywheel with a star-shaped spring.', 'Bolted to the flywheel, over the disc.', 'Six bolts hold it to the flywheel. The release bearing pushes the centre of its spring.', 'Turns with the engine. Pressing the pedal bends its spring and frees the disc.'],
      null, ['Deformación máxima: 0,15 mm. Diferencia entre puntas del resorte: 0,8 mm', 'Maximum warp: 0.15 mm. Difference between spring fingers: 0.8 mm'], M91),
    P('releaseBearing', ['releaseBearing'], [0, 0, 420], 'steel', '1', '22810-P21-003',
      ['Collarín', 'Empuja el resorte del plato mientras este gira. Así el pedal puede soltar el clutch.', 'Sobre la punta del eje principal, dentro de la carcasa del clutch.', 'La horquilla lo mueve y él toca el resorte del plato de presión.', 'Se desliza unos milímetros hacia el motor cuando pisas el pedal.'],
      ['Release bearing', 'It pushes the pressure plate’s spring while that spring is turning, so the pedal can free the clutch.', 'On the nose of the mainshaft, inside the clutch housing.', 'The fork moves it and it touches the pressure plate’s spring.', 'Slides a few millimetres towards the engine when you press the pedal.']),
    P('releaseFork', ['releaseFork'], [-60, 120, 360], 'steel', '1', '22821-PX5-000',
      ['Horquilla del clutch', 'Es una palanca: convierte el empuje del cilindro en movimiento del collarín.', 'Cruza la carcasa del clutch y sale por un lado.', 'Se apoya en un perno. Un extremo recibe el cilindro y el otro abraza el collarín.', 'Se inclina sobre su perno al pisar el pedal.'],
      ['Clutch fork', 'It is a lever: it turns the cylinder’s push into movement of the release bearing.', 'It crosses the clutch housing and comes out at one side.', 'It rests on a ball bolt. One end takes the cylinder and the other holds the bearing.', 'Tilts on its bolt when you press the pedal.']),
    P('slave', ['slave'], [-240, 40, 200], 'alloy', '1', '46930-SM4-003',
      ['Cilindro esclavo', 'Recibe la presión del líquido y empuja la horquilla del clutch.', 'Por fuera de la carcasa del clutch, hacia el frente del auto.', 'La tubería del clutch llega a él. Su varilla toca la horquilla.', 'Su pistón sale cuando pisas el pedal.'],
      ['Slave cylinder', 'It takes the fluid pressure and pushes the clutch fork.', 'Outside the clutch housing, towards the front of the car.', 'The clutch pipe reaches it. Its push rod touches the fork.', 'Its piston comes out when you press the pedal.']),
  ],
  shafts: [
    P('main', ['main'], [0, 0, 0], 'gear', '1', '23210-PX5-J41',
      ['Eje principal', 'Recibe la fuerza del disco de clutch y la reparte a los cinco pares de engranajes.', 'En el centro de la caja, alineado con el cigüeñal.', 'Entra en las estrías del disco. Lleva talladas la primera, la reversa y la segunda.', 'Gira con el motor cuando el clutch está apretado.'],
      ['Mainshaft', 'It takes the force from the clutch disc and shares it among the five pairs of gears.', 'In the middle of the gearbox, in line with the crankshaft.', 'It fits the splines of the disc. First, reverse and second are cut into it.', 'Turns with the engine when the clutch is engaged.'],
      ['Collar de 4ª y 5ª: 38 mm de diámetro y 56,5 mm de largo', '4th and 5th collar: 38 mm across and 56.5 mm long'], ['Diámetro mínimo del collar: 37,94 mm', 'Minimum collar diameter: 37.94 mm'], M93),
    P('counter', ['counter'], [90, 190, 0], 'gear', '1', '23220-PX5-A51',
      ['Contraeje', 'Lleva la fuerza de la marcha elegida hasta el diferencial.', 'Paralelo al eje principal, más arriba y más atrás.', 'Sus engranajes tocan los del eje principal. Su piñón mueve la corona del diferencial.', 'Gira siempre que se mueven las ruedas.'],
      ['Countershaft', 'It carries the force of the chosen gear to the differential.', 'Parallel to the mainshaft, higher and further back.', 'Its gears touch those of the mainshaft. Its pinion drives the ring gear of the differential.', 'Turns whenever the wheels are moving.'],
      ['Collar de 2ª: 42 mm de diámetro', '2nd gear collar: 42 mm across'], ['Diámetro mínimo del collar: 41,94 mm', 'Minimum collar diameter: 41.94 mm'], M93),
    P('bearings', ['mainNear', 'mainFar', 'counterNear', 'counterFar', 'diffNear', 'diffFar'], null, 'steel', '6', '91002-PG1-018, 91004-PX5-008, 91103-P6J-004, 91003-PG2-008, 91005-PG2-004, 91006-PX5-008',
      ['Rodamientos', 'Sostienen los ejes y el diferencial para que giren casi sin roce.', 'En las dos puntas de cada eje.', 'Por fuera encajan en las carcasas y por dentro en los ejes.', 'Sus bolas o rodillos ruedan al girar el eje.'],
      ['Bearings', 'They hold the shafts and the differential so they turn with almost no friction.', 'At both ends of each shaft.', 'They fit the housings on the outside and the shafts on the inside.', 'Their balls or rollers roll as the shaft turns.'],
      ['Eje principal: 28 x 78 x 20 mm. Contraeje: 38 x 65 x 22 mm. Diferencial: 40 x 75 x 21 y 40 x 68 x 22 mm', 'Mainshaft: 28 x 78 x 20 mm. Countershaft: 38 x 65 x 22 mm. Differential: 40 x 75 x 21 and 40 x 68 x 22 mm']),
  ],
  gears: [
    gear(1, [90, 190, -270], '23421-PX5-J41', ['Interior de la rueda grande: 46,01 a 46,03 mm. ', 'Bore of the large wheel: 46.01 to 46.03 mm. '], ['Interior máximo: 46,08 mm', 'Maximum bore: 46.08 mm'], M93),
    gear(2, [90, 190, -350], '23431-PX5-J41', ['Interior de la rueda grande: 47,01 a 47,03 mm. Espesor: 34,62 a 34,67 mm. ', 'Bore of the large wheel: 47.01 to 47.03 mm. Thickness: 34.62 to 34.67 mm. '], ['Interior máximo: 47,08 mm. Espesor mínimo: 33,5 mm', 'Maximum bore: 47.08 mm. Minimum thickness: 33.5 mm'], M93),
    gear(3, [90, 190, -380], '23441-PX5-E01, 23471-PX5-E01', ['', '']),
    gear(4, [90, 190, -410], '23451-PX5-U41, 23481-PX5-U41', ['', '']),
    gear(5, [90, 190, -440], '23581-PX5-U41, 23461-PX5-U41', ['', '']),
    P('idler', ['idler'], [-190, 40, -60], 'gear', '1', '23540-P16-000, 23261-PX5-000',
      ['Engranaje de reversa', 'Se mete entre los dos ejes e invierte el giro. Por eso el auto retrocede.', 'En un eje corto, por delante de los otros dos.', 'Solo toca los otros engranajes cuando eliges reversa.', 'Se desliza sobre su eje. En las marchas de avance queda apartado.'],
      ['Reverse gear', 'It slips in between the two shafts and reverses the rotation. That is how the car backs up.', 'On a short shaft, in front of the other two.', 'It only touches the other gears when you choose reverse.', 'Slides along its shaft. In the forward gears it stays out of the way.'],
      ['Interior: 20,02 a 20,04 mm', 'Bore: 20.02 to 20.04 mm'], ['Interior máximo: 20,09 mm', 'Maximum bore: 20.09 mm'], M93),
  ],
  shift: [
    P('sleeves', ['s12', 's34', 's5'], null, 'gear', '3', '23623-PX5-306, 23626-P16-316',
      ['Collares sincronizadores', 'Unen un engranaje con su eje. Al mover uno, entra una marcha y sale la otra.', 'Entre los engranajes: uno para 1ª y 2ª, otro para 3ª y 4ª, otro para 5ª.', 'Una horquilla entra en la ranura de cada uno.', 'Giran con su eje y se deslizan hacia el engranaje elegido.'],
      ['Synchronizer sleeves', 'They lock a gear to its shaft. Moving one brings a gear in and takes another out.', 'Between the gears: one for 1st and 2nd, one for 3rd and 4th, one for 5th.', 'A fork fits into the groove of each.', 'They turn with their shaft and slide towards the chosen gear.'],
      ['Ancho de la ranura: 6,75 a 6,85 mm', 'Groove width: 6.75 to 6.85 mm'], null, M93),
    P('rings', ['r12', 'r34', 'r5'], null, 'brass', '5', '23645-PX5-010',
      ['Anillos sincronizadores', 'Frenan el engranaje hasta que gira igual que su eje. Así la marcha entra sin ruido.', 'A cada lado de los collares.', 'Rozan el cono del engranaje y dejan pasar el collar cuando las velocidades coinciden.', 'Se mueven muy poco, solo durante el cambio.'],
      ['Synchronizer rings', 'They slow a gear until it matches its shaft, so the gear goes in quietly.', 'On each side of the sleeves.', 'They rub on the gear’s cone and let the sleeve through once the speeds match.', 'They move very little, only during a change.'],
      ['Separación con el engranaje: 0,85 a 1,10 mm', 'Gap to the gear: 0.85 to 1.10 mm'], ['Separación mínima: 0,40 mm', 'Minimum gap: 0.40 mm'], M93),
    P('forks', ['f12', 'f34', 'f5'], null, 'steel', '3', '24220-PX5-J00, 24210-PX5-J00, 24200-P16-J01',
      ['Horquillas de cambio', 'Empujan los collares cuando mueves la palanca.', 'Encima de los ejes, cada una con su propia barra.', 'Abrazan la ranura del collar. El brazo de cambio mueve sus barras.', 'Se deslizan a lo largo de la caja.'],
      ['Shift forks', 'They push the sleeves when you move the lever.', 'Above the shafts, each on its own rail.', 'They hold the groove of the sleeve. The shift arm moves their rails.', 'They slide along the gearbox.'],
      ['Holgura con el collar: 0,35 a 0,65 mm', 'Clearance to the sleeve: 0.35 to 0.65 mm'], ['Holgura máxima: 1,0 mm', 'Maximum clearance: 1.0 mm'], M93),
    P('shiftLever', ['shiftLever'], [-230, 60, -720], 'steel', '1', '24470-PX5-000',
      ['Brazo de cambio', 'Recibe el cable de la palanca y mueve las horquillas por dentro.', 'Por fuera de la caja, hacia el frente del auto.', 'Un cable llega a él. Su eje entra en la carcasa.', 'Gira hacia un lado u otro en cada cambio.'],
      ['Shift arm', 'It takes the cable from the lever and moves the forks inside.', 'Outside the gearbox, towards the front of the car.', 'A cable reaches it. Its shaft enters the housing.', 'Turns one way or the other at every change.'],
      ['Diámetro del eje: 15,94 a 15,97 mm', 'Shaft diameter: 15.94 to 15.97 mm'], null, M93),
  ],
  diff: [
    P('ringGear', ['ringGear'], [150, -190, 40], 'gear', '1', '41233-PX5-A51',
      ['Corona', 'Es la última reducción: el contraeje da 4,06 vueltas por cada vuelta de las ruedas.', 'Abajo y atrás en la caja, alrededor del diferencial.', 'La mueve el piñón del contraeje. Va atornillada a la caja del diferencial.', 'Gira a la velocidad de las ruedas.'],
      ['Ring gear', 'It is the last reduction: the countershaft turns 4.06 times for each turn of the wheels.', 'Low and at the back of the gearbox, around the differential.', 'The countershaft pinion drives it. It is bolted to the differential case.', 'Turns at the speed of the wheels.'],
      ['Relación 4,06. Juego entre dientes: 0,085 a 0,142 mm', 'Ratio 4.06. Backlash: 0.085 to 0.142 mm'], ['Juego máximo: 0,200 mm', 'Maximum backlash: 0.200 mm'], M93),
    P('diffCase', ['diffCase'], [150, -190, -110], 'iron', '1', '41310-PX5-E41',
      ['Caja del diferencial', 'Lleva adentro cuatro engranajes que reparten la fuerza entre las dos ruedas.', 'Dentro de la corona.', 'Diez tornillos la unen a la corona. De sus lados salen los ejes de las ruedas.', 'Gira junto con la corona.'],
      ['Differential case', 'It holds the four gears that share the force between the two wheels.', 'Inside the ring gear.', 'Ten bolts join it to the ring gear. The driveshafts leave from its sides.', 'Turns with the ring gear.'],
      ['Paso del eje de rueda: 28,01 a 28,03 mm', 'Driveshaft bore: 28.01 to 28.03 mm'], null, M93),
    P('bevels', ['bevels'], [150, -190, -240], 'gear', '4', '41030-PW5-Z02',
      ['Satélites y planetarios', 'Dejan que una rueda gire más rápido que la otra en las curvas.', 'Dentro de la caja del diferencial.', 'Dos se montan sobre un eje corto. Los otros dos se unen a los ejes de las ruedas.', 'En recta giran como un bloque. En curva ruedan entre ellos.'],
      ['Differential gears', 'They let one wheel turn faster than the other in corners.', 'Inside the differential case.', 'Two ride on a short shaft. The other two join the driveshafts.', 'On a straight road they turn as one. In a corner they roll over each other.'],
      ['Juego entre dientes: 0,05 a 0,15 mm', 'Backlash: 0.05 to 0.15 mm'], null, M91),
  ],
  cases: [
    P('bell', ['bellBody'], [0, 0, 270], 'alloy', '1', '21000-P16-J00',
      ['Carcasa del clutch', 'Cubre el clutch y une la caja con el motor. También sostiene una punta de cada eje.', 'Entre el motor y la caja.', 'Se atornilla al motor por un lado y a la carcasa de la caja por el otro.', 'No se mueve.'],
      ['Clutch housing', 'It covers the clutch and joins the gearbox to the engine. It also holds one end of every shaft.', 'Between the engine and the gearbox.', 'It bolts to the engine on one side and to the gearbox housing on the other.', 'Does not move.']),
    P('case', ['caseBody'], [0, 0, -760], 'alloy', '1', '21200-PX5-010',
      ['Carcasa de la caja', 'Encierra los engranajes y guarda el aceite que los baña.', 'En el extremo de la caja, del lado del pasajero.', 'Se atornilla a la carcasa del clutch y al soporte de la caja.', 'No se mueve.'],
      ['Gearbox housing', 'It encloses the gears and holds the oil that bathes them.', 'At the end of the gearbox, on the passenger’s side.', 'It bolts to the clutch housing and to the gearbox mount.', 'Does not move.']),
    P('shiftCover', ['shiftCover'], [0, 190, -760], 'alloy', '1', '21520-P0S-010',
      ['Tapa del mecanismo de cambio', 'Cierra la caja por arriba y sostiene la palanca que elige la fila de marchas.', 'Encima de la carcasa de la caja.', 'Cuatro tornillos la sujetan. Un cable llega a su palanca.', 'La tapa no se mueve. Su palanca gira al elegir la fila.'],
      ['Shift arm cover', 'It closes the gearbox on top and holds the lever that selects the row of gears.', 'On top of the gearbox housing.', 'Four bolts hold it. A cable reaches its lever.', 'The cover does not move. Its lever turns as you select a row.']),
    P('caseFittings', ['caseFittings'], [-90, 90, -760], 'steel', null, '35600-PK5-003, 90081-PB6-000, 92800-20000',
      ['Tapones, sensor de reversa y soportes', 'Los tapones sirven para cambiar el aceite. El sensor enciende la luz de reversa.', 'Repartidos por fuera de la carcasa.', 'Se enroscan en la carcasa. El soporte sostiene los cables.', 'No se mueven.'],
      ['Plugs, reverse switch and brackets', 'The plugs are for changing the oil. The switch turns on the reversing light.', 'Around the outside of the housing.', 'They screw into the housing. The bracket holds the cables.', 'They do not move.']),
  ],
  controls: [
    P('master', ['master'], [0, 120, 0], 'alloy', '1', '46920-SM4-A03',
      ['Bomba del clutch', 'Convierte la fuerza de tu pie en presión de líquido.', 'En la pared que separa el motor de la cabina, del lado del conductor.', 'El pedal empuja su pistón. Un depósito le da líquido y una tubería lo lleva a la caja.', 'Su pistón entra al pisar el pedal.'],
      ['Clutch master cylinder', 'It turns the force of your foot into fluid pressure.', 'On the wall between engine and cabin, on the driver’s side.', 'The pedal pushes its piston. A reservoir feeds it and a pipe carries the fluid to the gearbox.', 'Its piston goes in when you press the pedal.']),
    P('clutchPipe', ['clutchPipe'], [0, 60, 0], 'rubber', '1', '46960-SM4-A03, 46961-SM4-910',
      ['Tubería del clutch', 'Lleva el líquido desde la bomba hasta el cilindro esclavo.', 'Cruza el compartimiento del motor por atrás.', 'Une la bomba con el cilindro esclavo. El último tramo es flexible.', 'El tubo no se mueve. El líquido de adentro sí.'],
      ['Clutch pipe', 'It carries the fluid from the master cylinder to the slave cylinder.', 'It crosses the back of the engine bay.', 'It joins the two cylinders. The last stretch is flexible.', 'The pipe does not move. The fluid inside does.']),
    P('gearLever', ['gearLever'], [120, 160, 0], 'plastic', '1', '54101-SM4-020, 54102-SM4-003ZA',
      ['Palanca de cambios', 'Con ella eliges la marcha.', 'Entre los dos asientos delanteros.', 'Mueve dos cables: uno elige la fila y el otro mete la marcha.', 'Se inclina adelante, atrás y a los lados.'],
      ['Gear lever', 'You choose the gear with it.', 'Between the two front seats.', 'It moves two cables: one selects the row and the other engages the gear.', 'Tilts forward, back and sideways.']),
    P('cables', ['cables'], [60, -60, 0], 'cable', '2', '54310-SM4-003',
      ['Cables de cambio', 'Llevan el movimiento de tu mano hasta la caja.', 'Van de la palanca a la caja, por debajo del tablero.', 'Un extremo se une a la palanca y el otro a los brazos de la caja.', 'El cable interior se desliza dentro de su funda.'],
      ['Shift cables', 'They carry the movement of your hand to the gearbox.', 'They run from the lever to the gearbox, under the dashboard.', 'One end joins the lever and the other the arms on the gearbox.', 'The inner cable slides inside its sheath.']),
  ],
};
/** where each named group goes when the gearbox is taken apart; pieces made of several groups are spread here */
export const SPREAD = {m1: [0, 0, 0], m2: [0, 0, 0], m3: [0, 0, -190], r34: [0, 0, -205], s34: [0, 0, -225], m4: [0, 0, -245], m5: [0, 0, -290], r5: [0, 0, -315], s5: [0, 0, -340],
  c1: [90, 190, -262], r12: [0, 0, -280], s12: [90, 190, -300], c2: [90, 190, -325], c3: [90, 190, -345], c4: [90, 190, -345], c5: [90, 190, -365],
  mainNear: [0, 0, 60], mainFar: [0, 0, -400], counterNear: [0, 0, 70], counterFar: [0, 0, -390], diffNear: [0, 0, 80], diffFar: [0, 0, -190],
  ringGear: [0, 0, 40], diffCase: [0, 0, -110], bevels: [0, 0, -220], diff: [150, -190, 0], f12: [-110, 210, -60], f34: [-190, 150, -160], f5: [-260, 90, -260]};
export const LIST = GROUPS.flatMap(([g]) => PIECES[g]);
export const NODE = Object.fromEntries(LIST.flatMap(p => p.nodes.map(n => [n, p.id])));
for (const p of LIST) for (const n of p.nodes) SPREAD[n] ??= p.away;
