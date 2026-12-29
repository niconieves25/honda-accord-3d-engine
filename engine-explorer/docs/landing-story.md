# Landing story

`../index.html` is built from `landing/` by `node scripts/build-landing.mjs`. Scrolling moves one camera through the same F22A6 model the explorer uses; nothing plays by itself.

| File | Role |
| --- | --- |
| `landing/story-stage.js` | Camera path (`CAMERA`), crank angle (`CRANK`), lights, what is removed and when. `pose(t)` depends only on scroll position; each whole `t` is the start of a section. |
| `landing/charge.js` | Particles and flame inside cylinder 1. |
| `landing/car-lines.js` | The car drawn as lines. |
| `landing/lighten.js` | Joins pieces that never move, to cut draw calls. |
| `landing/copy.js` | Spanish and English text. |
| `landing/main.js` | Scroll, language, labels, section list. |

## What is and is not accurate

- The engine is the explorer's reconstruction, with the same limits. No geometry was changed.
- The explorer's valve-cover texture reads backwards. The landing mirrors it so 16 VALVE is legible; the explorer itself is unchanged.
- The car follows the overall length, width, height and wheelbase of the 1993 sedan. Every contour in between is drawn by eye.
- Particles and flame illustrate the four strokes. They are not a flow simulation.

## Access

- With reduced motion, each section shows one still view and the camera does not travel.
- Without WebGL, the text remains and a still picture replaces the model.
- The first link in the page, and the header, go straight to the explorer.

## Checking it

`tests/landing-shots.mjs` captures chosen points of the story at a given size and reports page errors and sideways overflow. It needs `playwright-core` and Chrome; see the comment at its top.
