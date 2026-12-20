# HAZARD CITY
Emergency in Hazardovice!

**RESPOND. RESCUE. REBUILD.**

Original browser-based emergency response adventure and English-language educational game, directed by Ada. Build 001 is an experimental driving sandbox in THE HEART, not a finished game or real operational training simulator.

## Play

Once GitHub Pages is enabled for `main` / `(root)`, the root of this repository is the game. Phaser 3.90.0 is loaded from the pinned jsDelivr CDN URL; an internet connection is required.

- W / Up: accelerate
- S / Down: brake, then reverse
- A / D or Left / Right: steer (while moving)
- Space: handbrake
- R / Reset: return to the fire station
- On tablets/phones, hold the on-screen steering and pedal buttons together; landscape is recommended.

## Edit and test

- `data/maps/the-heart.json` contains the experimental map, spawn point, roads, obstacles and vehicle tuning.
- `engine/vehicle.js` is the fixed-step driving and collision model.
- `engine/input.js` handles keyboard and multi-pointer touch controls.
- `scenes/city.js` handles scene rendering and camera.
- `docs/BUILD-001.md` records technical decisions and limitations.

Run `npm test` (Node.js 18+; no npm dependencies) to verify the pure driving model. For local browser play, run `python3 -m http.server 8000` from the repository root and visit `http://localhost:8000`. Do not open index.html directly as a file, because it loads map data using HTTP.

No final artwork, map layout, asset dimensions, educational content or real-world emergency procedures have been approved in this experiment.
