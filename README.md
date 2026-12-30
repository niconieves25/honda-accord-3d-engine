<p align="center">
  <a href="https://accord.jniconieves.me"><img src="engine-explorer/docs/readme/engine.webp" width="880" alt="The 3D engine turns, comes apart into its main components and goes back together while the crankshaft runs"></a>
</p>

<h1 align="center">Honda Accord 1993, part by part</h1>

<p align="center">
  A whole 1993 Accord EX and its F22A6 engine, rebuilt in 3D in the browser.<br>
  <b><a href="https://accord.jniconieves.me">Open the live site</a></b> · <a href="README.es.md">Leer en español</a>
</p>

This is an interactive model of a 1993 Honda Accord EX sedan with a 5-speed manual. Scroll through the car from the bodywork to the driver's seat, then open the engine and handle it yourself. Everything works in Spanish and English.

<p align="center"><img src="engine-explorer/docs/readme/car.webp" width="880" alt="A wine-red 1993 Accord sedan opens: hood, fenders, doors and roof move apart to show the engine, then close again"></p>

## What you can do

- **Go through the car.** Eleven parts, one scroll: body, engine, clutch and gearbox, front-wheel drive, suspension, steering, brakes and wheels, fuel and exhaust, cooling, electrical system and interior.
- **Handle the engine.** Turn it, cut it open, take it apart, and tap a part to read or hear what it does.
- **Go deeper.** The full explorer has eight views, step-by-step motion and a guided assembly that builds the engine in 388 steps.
- **Read it comfortably.** Larger text, keyboard control, spoken descriptions and reduced motion. It was designed with low vision in mind.

## Four strokes, one cylinder

<img src="engine-explorer/docs/readme/cutaway.webp" width="420" align="right" alt="Cutaway of cylinder 1 going through power, exhaust, intake and compression">

The cutaway view slices through cylinder 1. The color shows the stroke:

| Color | Stroke | What happens |
| --- | --- | --- |
| Blue | Intake | Air and fuel come in |
| Green | Compression | The piston squeezes the mixture |
| Orange | Power | It burns and pushes the piston down |
| Gray | Exhaust | The burned gas leaves |

The cylinders fire in the order 1-3-4-2. The camshaft turns at half the speed of the crankshaft, and the balance shafts turn at twice its speed.

<br clear="both">

## The car

| | |
| --- | --- |
| Car | 1993 Accord EX sedan, 5-speed manual |
| Length | 4,704 mm |
| Wheelbase | 2,720 mm |
| Engine | Honda F22A6, inline 4, single overhead cam, 16 valves |
| Displacement | 2,156 cc |
| Bore × stroke | 85 × 95 mm |
| Compression ratio | 8.8:1 |

## Run it on your computer

You need Node.js 22 or later.

```sh
git clone https://github.com/niconieves25/honda-accord-3d-engine.git
cd honda-accord-3d-engine/engine-explorer
npm ci
npm run build
npm test
cd dist && python3 -m http.server 8765
```

Then open <http://localhost:8765>.

## How it is made

The model is written in JavaScript with [Three.js](https://threejs.org). All its geometry is generated in code, and one crankshaft angle drives the moving parts of the engine. There is no framework: the build uses esbuild and produces static pages.

| Where | What is there |
| --- | --- |
| [`engine-explorer/src/engine.js`](engine-explorer/src/engine.js) | The engine model |
| [`engine-explorer/src/kin.js`](engine-explorer/src/kin.js) | How the parts move |
| [`engine-explorer/src/engine-spec.js`](engine-explorer/src/engine-spec.js) | Dimensions, and which ones are confirmed or assumed |
| [`engine-explorer/src/assembly/`](engine-explorer/src/assembly) | The guided assembly |
| [`engine-explorer/landing/`](engine-explorer/landing) | The scroll through the car, and every part outside the engine |
| [`engine-explorer/explorer/`](engine-explorer/explorer) | The whole-car explorer |
| [`engine-explorer/drive/`](engine-explorer/drive) | The drivable car: one simulation behind the key, pedals, gears and sound (`manejar.html`) |
| [`engine-explorer/tests/`](engine-explorer/tests) | Checks on timing, geometry, translations and layout |

The [technical README](engine-explorer/README.md) covers the controls, sources and build in detail.

## How accurate it is

This is an educational reconstruction, not a workshop manual.

- **Engine.** Bore, stroke, displacement and compression ratio are Honda's published figures. Other dimensions, such as connecting rod length, cylinder spacing and valve lift, are estimates chosen to show how the engine works.
- **Rest of the car.** The body follows Honda's published dimensions, and points can be off by about 10 mm. Where no measurement was available for a part, its size and shape are approximate.

[`engine-explorer/docs/landing-story.md`](engine-explorer/docs/landing-story.md) lists what is sourced and what is not.

## Credits

A project by Nico Nieves. The icons and fonts keep their own licenses, included in [`assets/icons`](engine-explorer/assets/icons) and [`assets/fonts`](engine-explorer/assets/fonts). This is an independent project, not affiliated with or endorsed by Honda. Honda and Accord are trademarks of Honda Motor Co., Ltd.
