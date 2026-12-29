<p align="center">
  <a href="https://accord.jniconieves.me"><img src="engine-explorer/docs/readme/engine.webp" width="880" alt="El motor en 3D gira, se separa en sus partes principales y se vuelve a armar mientras el cigüeñal da vueltas"></a>
</p>

<h1 align="center">Honda Accord 1993, parte por parte</h1>

<p align="center">
  Un Accord EX 1993 completo y su motor F22A6, reconstruidos en 3D en el navegador.<br>
  <b><a href="https://accord.jniconieves.me">Abrir el sitio</a></b> · <a href="README.md">Read in English</a>
</p>

Este es un modelo interactivo de un Honda Accord EX sedán 1993 con caja manual de 5 velocidades. Recorre el carro desde la carrocería hasta el puesto del conductor, y después abre el motor y explóralo a tu ritmo. Todo funciona en español y en inglés.

<p align="center"><img src="engine-explorer/docs/readme/car.webp" width="880" alt="Un Accord sedán 1993 color vinotinto se abre: capó, guardafangos, puertas y techo se separan, dejan ver el motor y se vuelven a cerrar"></p>

## Qué puedes hacer

- **Recorrer el carro.** Once partes en un solo recorrido: carrocería, motor, clutch y caja, tracción delantera, suspensión, dirección, frenos y ruedas, gasolina y escape, enfriamiento, sistema eléctrico e interior.
- **Explorar el motor.** Gíralo, córtalo, desármalo y toca una pieza para leer o escuchar qué hace.
- **Ir más a fondo.** El explorador completo tiene ocho vistas, movimiento paso a paso y un montaje guiado que arma el motor en 388 pasos.
- **Leerlo con comodidad.** Texto más grande, control por teclado, descripciones habladas y movimiento reducido. Está pensado para personas con baja visión.

## Cuatro tiempos, un cilindro

<img src="engine-explorer/docs/readme/cutaway.webp" width="420" align="right" alt="Corte del cilindro 1 pasando por explosión, escape, admisión y compresión">

La vista en corte atraviesa el cilindro 1. El color muestra el tiempo:

| Color | Tiempo | Qué pasa |
| --- | --- | --- |
| Azul | Admisión | Entran aire y gasolina |
| Verde | Compresión | El pistón comprime la mezcla |
| Naranja | Explosión | La mezcla se quema y empuja el pistón |
| Gris | Escape | Salen los gases quemados |

Los cilindros encienden en el orden 1-3-4-2. El árbol de levas gira a la mitad de la velocidad del cigüeñal, y los ejes de balance giran al doble.

<br clear="both">

## El carro

| | |
| --- | --- |
| Carro | Accord EX sedán 1993, manual de 5 velocidades |
| Largo | 4,704 mm |
| Distancia entre ejes | 2,720 mm |
| Motor | Honda F22A6, 4 cilindros en línea, un árbol de levas a la cabeza, 16 válvulas |
| Cilindrada | 2,156 cc |
| Diámetro × carrera | 85 × 95 mm |
| Relación de compresión | 8.8:1 |

## Abrirlo en tu computador

Necesitas Node.js 22 o más reciente.

```sh
git clone https://github.com/niconieves25/honda-accord-3d-engine.git
cd honda-accord-3d-engine/engine-explorer
npm ci
npm run build
npm test
cd dist && python3 -m http.server 8765
```

Después abre <http://localhost:8765>.

## Cómo está hecho

El modelo está escrito en JavaScript con [Three.js](https://threejs.org). Toda su geometría se genera con código, y un solo ángulo del cigüeñal mueve las piezas del motor. No usa ningún framework: esbuild genera páginas estáticas.

| Dónde | Qué hay |
| --- | --- |
| [`engine-explorer/src/engine.js`](engine-explorer/src/engine.js) | El modelo del motor |
| [`engine-explorer/src/kin.js`](engine-explorer/src/kin.js) | Cómo se mueven las piezas |
| [`engine-explorer/src/engine-spec.js`](engine-explorer/src/engine-spec.js) | Las medidas, y cuáles están confirmadas o supuestas |
| [`engine-explorer/src/assembly/`](engine-explorer/src/assembly) | El montaje guiado |
| [`engine-explorer/landing/`](engine-explorer/landing) | El recorrido por el carro y todas las partes fuera del motor |
| [`engine-explorer/app-simple/`](engine-explorer/app-simple) | La página del motor |
| [`engine-explorer/tests/`](engine-explorer/tests) | Pruebas de sincronización, geometría, traducciones y diseño |

El [README técnico](engine-explorer/README.es.md) explica en detalle los controles, las fuentes y la compilación.

## Qué tan exacto es

Es una reconstrucción educativa, no un manual de taller.

- **Motor.** El diámetro, la carrera, la cilindrada y la relación de compresión son datos publicados por Honda. Otras medidas, como el largo de las bielas, la distancia entre cilindros y el levantamiento de las válvulas, son estimaciones para mostrar cómo trabaja el motor.
- **Resto del carro.** La carrocería sigue las medidas publicadas por Honda, y algunos puntos pueden variar unos 10 mm. Cuando no había una medida para una pieza, su tamaño y su forma son aproximados.

[`engine-explorer/docs/landing-story.md`](engine-explorer/docs/landing-story.md) detalla qué tiene fuente y qué no (en inglés).

## Créditos

Un proyecto de Nico Nieves. Los íconos y las fuentes conservan sus propias licencias, incluidas en [`assets/icons`](engine-explorer/assets/icons) y [`assets/fonts`](engine-explorer/assets/fonts). Es un proyecto independiente, sin afiliación ni respaldo de Honda. Honda y Accord son marcas de Honda Motor Co., Ltd.
