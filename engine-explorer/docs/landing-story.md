# Landing story

`../index.html` is built from `landing/` by `node scripts/build-landing.mjs`. Scrolling moves one camera through the car and the same F22A6 model the explorer uses; nothing plays by itself.

The eleven parts, in the owner's order: body, engine, clutch and gearbox, front-wheel drive, suspension, steering, brakes and wheels, fuel and exhaust, cooling, electrical system, interior. After them the bodywork closes over everything and the story ends with the whole car.

Each part has its own ground colour (`GROUNDS` in `story-stage.js`). A system stays in the car once its section is over: it steps back towards the ground colour and is drawn only where the current system is not (`stand` in `solids.js`), so it can never cover it. The page opens with the name sliding in from the left and then the car being drawn; any scroll, tap or key skips it, and reduced motion never shows it.

| File | Role |
| --- | --- |
| `landing/story-stage.js` | Camera path (`CAMERA`), crank angle (`CRANK`), lights, what is removed and when. `pose(t)` depends only on scroll position; each whole `t` is the start of a section. |
| `landing/charge.js` | Particles and flame inside cylinder 1. |
| `landing/body-shape.js` | The outside shape of the car as functions, read off Honda's dimensioned four-view drawing. The drawing and the solid body share it. |
| `landing/solid-body.js` | Hood, fenders, body sides, doors, roof, trunk lid, glass, bumpers, grille, mirrors, mouldings and emblems, one group per panel. |
| `landing/car-lines.js` | The car and its wheels as a line drawing. The unseen body hides the lines behind it and gives the outer contour. |
| `landing/car-drawing.js` | The lines themselves, traced from the solid body and lamps by `scripts/trace-car.mjs`. Run it after changing the body; `npm run build` does. |
| `landing/car-systems.js` | Every system outside the engine, drawn as lines, with what flows through it and the places the labels point to. |
| `landing/solid.js` | Workshop for solid parts: castings and forgings as distance fields meshed in the browser, plus turned parts, springs, bolts and finishes. |
| `landing/solid-corners.js` | Front and rear suspension of one side, with hubs, discs and calipers. The other side is its mirror image. |
| `landing/solid-brakes.js` | Wheel and tyre, booster, master cylinder, ABS unit, pipes and pedal. |
| `landing/solid-gearbox.js` | Five-speed gearbox: gears, synchronisers, forks, differential, both housings, clutch release, pipes and cables. |
| `landing/solid-drive.js` | Half-shafts, joints and intermediate shaft; steering rack, tie rods, column, wheel, pipes and reservoir. |
| `landing/solid-fuel.js` | Tank, straps, filler, fuel pipes, filter, canister, air box; exhaust from the manifold flange to the tips. |
| `landing/solid-cooling.js` | Radiator, fans, hoses, coolant bottle, water valve; condenser, compressor, A/C pipes, heater, evaporator, blower. |
| `landing/solid-electric.js` | Battery, starter, relay and fuse boxes, looms, horns, washer; lamps and wipers as a separate job, since the body needs them too. |
| `landing/solid-cabin.js`, `landing/dials.js` | Dashboard, console, seats, belts, carpet, door and roof linings; the printed gauge faces and their needles. |
| `landing/solid-jobs.js` | Runs in a worker: builds the parts, then removes triangles from flat faces (meshoptimizer). The body is asked for first, because it is the first section. |
| `landing/solids.js` | Puts the finished parts on the page, turns the drawing into metal and moves them. |
| `landing/softboxes.js` | Studio light, shared with `explorer/`. |
| `landing/lighten.js` | Joins pieces that never move, to cut draw calls. |
| `landing/copy.js` | Spanish and English text. |
| `landing/main.js` | Scroll, language, labels, section list. |

## What is and is not accurate

- The engine is the explorer's reconstruction, with the same limits. No geometry was changed.
- Clutch controls, gearbox, driveshafts, steering, fuel, exhaust, cooling, electrics, suspension, brakes and wheels are solid parts modelled from the factory frame chart and the 1993 EX 5-speed parts catalogue. The comment at the top of `solid-corners.js`, `solid-brakes.js`, `solid-gearbox.js`, `solid-drive.js`, `solid-fuel.js`, `solid-cooling.js` , `solid-electric.js` and `solid-cabin.js` lists the sources and names every dimension that is approximate.
- The other systems in `car-systems.js` are still sketches: positions and shapes are approximate until each one is modelled from its drawings.
- No Honda drawing, plate or manual page is stored here; only shapes and measurements read from them.
- To stay smooth, systems that have stepped back use a much lighter mesh and cast no shadow, those shut inside the finished car are not drawn, phones get a coarser mesh, and engine parts sealed inside the closed engine are not drawn.
- On tall screens (phones) the text stays fixed in place and cross-fades, `measure()` in `main.js` reports the space it leaves free, and the camera fits the subject into that space. `TALL` in `story-stage.js` holds the phone's own angles and zoom. Labels stand in the side margins with a line to their part.
- Up to three workers build the solid parts at once. A phone that stays below 25 frames a second lowers its picture resolution in steps.
- Check phone layouts with `tests/landing-shots.mjs OUT 393x650 TIMES safari`, which imitates Safari with its bar open.
- Sourced figures: 4704 mm length, 2720 mm wheelbase, 1476/1481 mm track, 4.06 final drive, 16.1:1 steering and 3.13 turns. Sources disagree on gears 3 to 5, so only rounded engine turns per wheel turn are shown.
- The body follows Honda's four-view drawing of the 1993 sedan, scaled axle to axle; a point can be off by about 10 mm. How full each panel is between the drawn lines, panel gaps, paint colour and lettering are approximate. Lamps, mouldings, badges, paint colour, gauges, heater controls and the grey interior were checked by eye against photographs of 1993 EX 5-speed sedans; no photograph is in the repository.
- Particles and flame illustrate the four strokes. They are not a flow simulation.

## Access

- With reduced motion, each section shows one still view and the camera does not travel.
- Without WebGL, the text remains and a still picture replaces the model.
- The first link in the page, and the header, go straight to the engine page.

## Checking it

`tests/landing-shots.mjs` captures chosen points of the story at a given size and reports page errors and sideways overflow. `tests/engine-shots.mjs` does the same for the simple engine page. They need `playwright-core` and Chrome; see the comment at its top.
- Grounds are flat and matte: `matte` in `story-stage.js` greys each colour a little, and `.grain` adds a fine grain. No gradients or glows.
- The giant outlines behind the sections are `assets/landing/plans/*.webp`, drawn from our own model by `scripts/trace-parts.mjs` (run it again after changing a part). `PLANS` in `main.js` says which sections show each one. They load only when the reader gets near.

## The whole-car explorer

`explorer/` builds `engine-explorer/index.html`. It uses the landing's own parts and has two levels: the whole car, and any of the eleven systems (`?system=clutch`). Both offer the same four views: whole, cut open, inside and taken apart.

- `systems.js` says which parts each system uses, its ground colour and its views.
- `pieces/` holds one bilingual sheet per piece (`sheet.js` explains the fields); clutch and gearbox keep theirs in `gearbox-pieces.js`, the engine in `src/parts.js`. A fact the sources do not give is `null` and shows as not available. Materials show as approximate.
- The `landing/solid-*.js` files name each piece while they build it (`Kit.part(name)`). The explorer draws those pieces separately only when a system is apart, seen inside or has a piece chosen.
- `stage.js` holds the scene. A system's parts are made the first time it is opened. Phones get no cast shadows, lighter wheels in the whole car, and a wider touch area.
- Check it with `node tests/engine-shots.mjs OUT 1440x900` and `393x740`.

## Phones

A phone never runs the 3D scene. It shows about 1300 pictures of it, made in advance from the same models. The scroll says which move comes next and the move plays by itself in about a second, forwards or backwards, so it never stops with the car half built. The scene draws one to four million triangles a frame, which made real phones stutter; copying one picture costs almost nothing.

- `landing/film-steps.js` is the phone's story: each step moves the picture, then rests while the words and names are shown. Change distances and pauses there.
- `landing/phone-film.js` plays it, mixing each picture with the next. `film/sketch.bin` holds tiny versions for flicks that outrun the download. It fetches one file per section, a little ahead, and decodes a few pictures at a time in a worker.
- `scripts/film.mjs` makes the pictures (`assets/landing/film/*.bin`, `landing/film-data.json`). **Run it after changing a model, the camera, a ground colour or the steps**; `npm run build` does not. It takes section ids to redo only some.
- `assets/landing/stage.js` is the 3D scene for computers and tablets, built by `npm run build` and never downloaded by phones.
