# HAZARD CITY
Emergency in Hazardovice!

**RESPOND. RESCUE. REBUILD.**

Original browser-based emergency response adventure and English-language educational game, directed by Ada. Build 005 is an experimental living-city driving and pedestrian sandbox in THE HEART, not a finished game or real operational training simulator.

## Play

[Play HAZARD CITY on GitHub Pages](https://balcerekadam-art.github.io/HAZARD-CITY-/)

- W / Up: accelerate
- S / Down: brake, then reverse
- A / D or Left / Right: steer (while moving)
- Space: handbrake
- B: toggle blue lights
- H: toggle the synthesised siren
- E / EXIT VEHICLE: exit a stopped fire engine; E / ENTER VEHICLE: board again from nearby. A disabled unit can be abandoned but cannot be driven.
- On foot, WASD / arrows move in world directions; the same directional touch buttons work.
- R / Reset: restart the field test (repair vehicle, reset traffic, lights, siren and player position)
- On tablets/phones, hold the on-screen steering and pedal buttons together; landscape is recommended. Tap BLUE LIGHTS or SIREN to toggle them.

Vehicle condition starts at 100%. Impacts cause damage according to relative normal impact speed; glancing contacts preserve some momentum. Serious damage reduces performance. Visible damage art selects the most damaged corner, or the heavily damaged sprite at 30% or below. At 0% the unit is immobilised; exit and continue on foot or reset to repair it. Exiting switches off both emergency signals for this prototype. Some civilian drivers steer along a smooth forward-moving curve towards the roadside when both emergency signals are active and an approaching vehicle is detected. Others slow or stop. Cars cannot drift sideways while stationary; they rejoin their lane using a forward-driving manoeuvre. These are simplified fictional gameplay behaviours, not real traffic or emergency-response instructions.

From the fire station, drive east along Station Road to Central Roundabout. Factory Lane connects Kopernik Street and Station Road diagonally; follow the painted one-way arrows. Estate Access branches off Central Avenue. The orange building on the minimap is the fire station; the orange arrow is your fire engine, the yellow dot marks the firefighter on foot, the light dots are civilian vehicles, and the outlined rectangle shows the camera view.

## Edit and test

- `data/maps/the-heart.json` contains the experimental map, spawn point, roads, obstacles and vehicle tuning.
- `data/traffic/the-heart.json` contains civilian definitions, driver behaviour, intersections, signal timings, emergency reaction tuning and route corners.
- `engine/vehicle.js` preserves the fixed-step driving model and implements condition, impact response and damage.
- `engine/pedestrian.js` implements walking, safe exit and proximity boarding.
- `engine/damage.js` tracks approximate impact regions and selects artwork.
- `scenes/environment.js` draws replaceable ground and building artwork.
- `scenes/pedestrian-visuals.js` draws the temporary animated firefighter.
- `engine/collision.js` contains swept movement, oriented collision contacts and normals.
- `engine/traffic.js` simulates traffic, car following, signal phases, roundabout reservations, merges and simplified emergency yielding independently from rendering.
- `engine/road-network.js` compiles editable direction-aware lanes, smooth turns, diagonal roads and roundabout routes.
- `scenes/road-visuals.js` draws provisional linked roads and roundabout markings.
- `engine/input.js` handles keyboard and multi-pointer touch controls.
- `engine/emergency.js` handles independent beacons and original synthesised audio.
- `engine/minimap.js` draws a compact map using game data.
- `scenes/city.js` handles scene rendering and camera.
- `scenes/traffic-visuals.js` contains replaceable experimental vehicle artwork, fallback sprites and signals.
- `docs/BUILD-001.md`, `docs/BUILD-002.md`, `docs/BUILD-003.md`, `docs/BUILD-003.1.md`, `docs/BUILD-004.md` and `docs/BUILD-005.md` record technical decisions, test results and limitations.

Run `npm test` (Node.js 18+; no npm dependencies) to verify driving, walking, damage artwork and traffic. For local browser play, run `python3 -m http.server 8000` from the repository root and visit `http://localhost:8000`. Do not open index.html directly as a file, because it loads map data using HTTP. Phaser 3.90.0 is loaded from a pinned CDN, so internet access is required.

Accepted builds are preserved on `archive/build-001`, `archive/build-002`, `archive/build-003`, `archive/build-003-1` and `archive/build-004`. Build 005 uses `experiment/build-005` for development. Experimental Graphics Studio assets are in `assets/vehicles` and `assets/environment`; source attribution and technical preparation are recorded in `assets/vehicles/README.md` and `assets/BUILD-005-ARTWORK.md`. No final artwork, map layout, asset dimensions, educational content or real-world emergency procedures have been approved.
