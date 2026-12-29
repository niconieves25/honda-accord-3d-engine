# Landing story

`../index.html` is built from `landing/` by `node scripts/build-landing.mjs`. Scrolling moves one camera through the car and the same F22A6 model the explorer uses; nothing plays by itself.

The eleven parts, in the owner's order: body, engine, clutch and gearbox, front-wheel drive, suspension, steering, brakes and wheels, fuel and exhaust, cooling, electrical system, interior.

| File | Role |
| --- | --- |
| `landing/story-stage.js` | Camera path (`CAMERA`), crank angle (`CRANK`), lights, what is removed and when. `pose(t)` depends only on scroll position; each whole `t` is the start of a section. |
| `landing/charge.js` | Particles and flame inside cylinder 1. |
| `landing/car-lines.js` | The car and its wheels drawn as lines. |
| `landing/car-systems.js` | Every system outside the engine, drawn as lines, with what flows through it and the places the labels point to. |
| `landing/softboxes.js` | Studio light, shared with `app-simple/`. |
| `landing/lighten.js` | Joins pieces that never move, to cut draw calls. |
| `landing/copy.js` | Spanish and English text. |
| `landing/main.js` | Scroll, language, labels, section list. |

## What is and is not accurate

- The engine is the explorer's reconstruction, with the same limits. No geometry was changed.
- Everything in `car-systems.js` is a sketch: positions and shapes are approximate until the drawings for this exact car are in hand. Then each part is to be modelled from them.
- Sourced figures: 4704 mm length, 2720 mm wheelbase, 1476/1481 mm track, 4.06 final drive, 16.1:1 steering and 3.13 turns. Sources disagree on gears 3 to 5, so only rounded engine turns per wheel turn are shown.
- The car follows the overall length, width, height and wheelbase of the 1993 sedan. Every contour in between is drawn by eye.
- Particles and flame illustrate the four strokes. They are not a flow simulation.

## Access

- With reduced motion, each section shows one still view and the camera does not travel.
- Without WebGL, the text remains and a still picture replaces the model.
- The first link in the page, and the header, go straight to the engine page.

## Checking it

`tests/landing-shots.mjs` captures chosen points of the story at a given size and reports page errors and sideways overflow. `tests/engine-shots.mjs` does the same for the simple engine page. They need `playwright-core` and Chrome; see the comment at its top.
