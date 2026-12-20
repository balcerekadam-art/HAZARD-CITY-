# HAZARD CITY
Emergency in Hazardovice!

**RESPOND. RESCUE. REBUILD.**

Original browser-based emergency response adventure and English-language educational game, directed by Ada. Build 003 is an experimental living-city driving sandbox in THE HEART, not a finished game or real operational training simulator.

## Play

[Play HAZARD CITY on GitHub Pages](https://balcerekadam-art.github.io/HAZARD-CITY-/)

- W / Up: accelerate
- S / Down: brake, then reverse
- A / D or Left / Right: steer (while moving)
- Space: handbrake
- B: toggle blue lights
- H: toggle the synthesised siren
- R / Reset: restart the driving test (repair vehicle, reset traffic, lights and siren)
- On tablets/phones, hold the on-screen steering and pedal buttons together; landscape is recommended. Tap BLUE LIGHTS or SIREN to toggle them.

Vehicle condition starts at 100%. Impacts cause damage according to relative normal impact speed; glancing contacts preserve some momentum. Serious damage reduces performance. At 0% the unit is immobilised; restart the driving test to repair it. Some civilian drivers slowly move aside when both emergency signals are active and an approaching vehicle is detected. Others slow or stop. These are simplified fictional gameplay behaviours, not real traffic or emergency-response instructions.

The orange building on the minimap is the fire station; the orange arrow is your fire engine, the light dots are civilian vehicles, and the outlined rectangle shows the camera view.

## Edit and test

- `data/maps/the-heart.json` contains the experimental map, spawn point, roads, obstacles and vehicle tuning.
- `data/traffic/the-heart.json` contains civilian definitions, driver behaviour, intersections, signal timings, emergency reaction tuning and route corners.
- `engine/vehicle.js` preserves the fixed-step driving model and implements condition, impact response and damage.
- `engine/collision.js` contains swept movement, oriented collision contacts and normals.
- `engine/traffic.js` simulates traffic, car following, signal phases and simplified emergency yielding independently from rendering.
- `engine/input.js` handles keyboard and multi-pointer touch controls.
- `engine/emergency.js` handles independent beacons and original synthesised audio.
- `engine/minimap.js` draws a compact map using game data.
- `scenes/city.js` handles scene rendering and camera.
- `scenes/traffic-visuals.js` contains provisional civilian sprites and signals.
- `docs/BUILD-001.md`, `docs/BUILD-002.md` and `docs/BUILD-003.md` record technical decisions, test results and limitations.

Run `npm test` (Node.js 18+; no npm dependencies) to verify driving and traffic. For local browser play, run `python3 -m http.server 8000` from the repository root and visit `http://localhost:8000`. Do not open index.html directly as a file, because it loads map data using HTTP. Phaser 3.90.0 is loaded from a pinned CDN, so internet access is required.

Accepted builds are preserved on `archive/build-001` and `archive/build-002`. Build 003 uses `experiment/build-003` as its development branch. No final artwork, map layout, asset dimensions, educational content or real-world emergency procedures have been approved.
