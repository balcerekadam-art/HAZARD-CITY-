# HAZARD CITY
Emergency in Hazardovice!

**RESPOND. RESCUE. REBUILD.**

Original browser-based emergency response adventure and English-language educational game, directed by Ada. Build 015 is an experimental living-city driving, pedestrian and fire-station sandbox in THE HEART, not a finished game or real operational training simulator.

## Play

[Play HAZARD CITY on GitHub Pages](https://balcerekadam-art.github.io/HAZARD-CITY-/)

- W / Up: accelerate
- S / Down: brake, then reverse
- A / D or Left / Right: steer (while moving)
- Space: handbrake
- B: toggle blue lights
- H: toggle the synthesised siren
- E / EXIT VEHICLE: exit a stopped fire engine through an available cab door; E / ENTER VEHICLE: board again from nearby a cab door. Door opening, walking and closing are animated. A disabled unit can be abandoned but cannot be driven.
- Walk to the marked ENTRANCE by the fire station and press E / ENTER STATION. Inside, E inspects highlighted fixtures or exits through the marked EXIT. Five draft British English vocabulary terms, with Polish hints, are stored in editable education data.
- On foot, WASD / arrows move in world directions; the same directional touch buttons work.
- R / Reset: restart the field test (repair vehicle, reset traffic, lights, siren, player position and inspected-equipment progress)
- On tablets/phones, hold the on-screen steering and pedal buttons together; landscape is recommended. Tap BLUE LIGHTS or SIREN to toggle them.

Vehicle condition starts at 100%. Impacts cause damage according to relative normal impact speed; glancing contacts preserve some momentum. Serious damage reduces performance. Visible damage art selects the most damaged corner, or the heavily damaged sprite at 30% or below. At 0% the unit is immobilised; exit and continue on foot or reset to repair it. Exiting switches off both emergency signals for this prototype. Some civilian drivers steer along a smooth forward-moving curve towards the roadside when both emergency signals are active and an approaching vehicle is detected. Others slow or stop. Cars cannot drift sideways while stationary; they rejoin their lane using a forward-driving manoeuvre. These are simplified fictional gameplay behaviours, not real traffic or emergency-response instructions.

From the fire station, drive east along Station Road to Central Roundabout. Factory Lane connects Kopernik Street and Station Road diagonally; follow the painted one-way arrows. Estate Access branches off Central Avenue. The orange building on the minimap is the fire station; the orange arrow is your fire engine, the yellow dot marks the firefighter on foot, the light dots are civilian vehicles, and the outlined rectangle shows the camera view.

## Edit and test

- `data/maps/the-heart.json` contains the experimental map, spawn point, roads, obstacles and vehicle tuning.
- `data/traffic/the-heart.json` contains civilian definitions, driver behaviour, intersections, signal timings, emergency reaction tuning and route corners.
- `engine/vehicle.js` preserves the fixed-step driving model and implements condition, impact response and damage.
- `engine/pedestrian.js` implements swept walking and running.
- `engine/vehicle-interaction.js` plans and samples timed cab-door interactions.
- `engine/game-state.js` shares session location, health, inventory and inspection progress between scenes.
- `data/maps/station-01.json` contains the editable station layout, walls and fixtures; `data/education/station-vocab.json` contains independent draft vocabulary.
- `scenes/interior.js` is the closer overhead fire station scene.
- `engine/damage.js` tracks approximate impact regions and selects artwork.
- `scenes/environment.js` draws replaceable ground and building artwork.
- `scenes/pedestrian-visuals.js` renders the original Graphics Studio firefighter or a temporary fallback.
- `engine/collision.js` contains swept movement, oriented collision contacts and normals.
- `engine/traffic.js` simulates traffic, car following, signal phases, roundabout reservations, merges and simplified emergency yielding independently from rendering.
- `engine/road-network.js` compiles editable direction-aware lanes, smooth turns, diagonal roads and roundabout routes.
- `scenes/road-visuals.js` draws provisional linked roads and roundabout markings.
- `engine/input.js` handles keyboard and multi-pointer touch controls.
- `engine/emergency.js` handles independent beacons and original synthesised audio.
- `engine/minimap.js` draws a compact map using game data.
- `scenes/city.js` handles scene rendering and camera.
- `scenes/traffic-visuals.js` contains replaceable experimental vehicle artwork, fallback sprites and signals.
- `docs/BUILD-001.md`, `docs/BUILD-002.md`, `docs/BUILD-003.md`, `docs/BUILD-003.1.md`, `docs/BUILD-004.md`, `docs/BUILD-005.md` and `docs/BUILD-006.md` record technical decisions, test results and limitations.

Run `npm test` (Node.js 18+; no npm dependencies) to verify driving, animated boarding, walking, interior geometry, damage artwork and traffic. For local browser play, run `python3 -m http.server 8000` from the repository root and visit `http://localhost:8000`. Do not open index.html directly as a file, because it loads map data using HTTP. Phaser 3.90.0 is loaded from a pinned CDN, so internet access is required.

Accepted builds are preserved on `archive/build-001`, `archive/build-002`, `archive/build-003`, `archive/build-003-1`, `archive/build-004` , `archive/build-005` and `archive/build-006`. Build 007 is accepted on `archive/build-007`; Build 008 uses `experiment/build-008` for development. Experimental Graphics Studio assets are in `assets/vehicles`, `assets/environment` and `assets/characters`; source attribution and technical preparation are recorded in `assets/vehicles/README.md`, `assets/BUILD-005-ARTWORK.md` and `assets/BUILD-006-ARTWORK.md`. No final artwork, map layout, asset dimensions, educational content or real-world emergency procedures have been approved.

The city scene sleeps while inside the station, preserving vehicle condition, precise parked pose and traffic state. Returning wakes the city. Inspection progress persists across scene visits during the session, not across page reloads. No real operational procedure or training assessment is included.

Vehicle size is configurable without retuning driving physics: `vehicle.scale` in `data/maps/the-heart.json` (fire engine), `vehicleScales` in `data/traffic/the-heart.json` (civilian types), optional `scale` on individual traffic and parked cars. Defaults are 1.0. Collision footprints and cab interaction positions follow the scaled dimensions; larger vehicles need route-clearance testing before changing defaults.

## BUILD 007 — LOADOUT

Hold Shift (keyboard) or RUN (touch) while moving to run. Walking and running use distinct speeds and cadence on the same six existing Graphics Studio frames; dedicated run poses are pending. The health bar is separate from vehicle condition. Sudden pedestrian contact with a moving civilian can reduce health, with traffic trying to brake. At zero health restart the test.

On foot, use I / INVENTORY to open a contextual inventory. At a station fixture, inspect with E and select TAKE / RETURN EQUIPMENT or open inventory directly. Carry at most two items, DROP onto the ground and PICK UP from nearby, or RETURN to the original fixture. At the side/rear of the stopped fire engine, the inventory becomes COMPARTMENT; STORE or TAKE items. Load the four listed items into Unit 01 to reach READY. This is a fictional inventory exercise, not an operational equipment checklist. Session state survives scene transitions but resets on R or reload.

Editable equipment: `data/equipment/loadout-01.json`. See `docs/BUILD-007.md`.

## BUILD 008 — DISPATCH

While stopped, tap DISPATCH and ACCEPT CALL. Load the four existing items into Unit 01; board, stop and tap DISPATCH / RESPOND. Follow the amber world and minimap marker to the residential block, stop within the marked area and open DISPATCH for your arrival report. The response timer starts at RESPOND. Replay with NEW CALL or reset the field test. The incident and required equipment are editable in `data/missions/dispatch-01.json`. This is a fictional game mechanic, not an operational procedure. See `docs/BUILD-008.md`.

## BUILD 009 — FIRST FIRE

The active call is now data/missions/first-fire.json. After arrival, exit, access COMPARTMENT by the rear or side and TAKE the hose. Close inventory, CONNECT HOSE there, walk within reach and HOLD TO SPRAY. Open DISPATCH for the incident report. Store the hose before another response. Reset restores the field test after failure.

Prototype only. Automatic aim, straight hose with distance checks, simplified water and growth, procedural fire and smoke. No obstacle routing, refilling or real operational guidance. BUILD 008 preserved on archive/build-008, pending field feedback.

## BUILD 010 — Water supply
BUILD 009 field test passed, archived on archive/build-009. On foot tap the pace button or press F to cycle BRISK (previous run), SPRINT and WALK. Hold Shift to override with sprint. Pace stays selected across scenes. World speeds 64/112/28 px per second are prototype values.
At First Fire, approach the blue hydrant west of the flames and tap CONNECT HYDRANT. The simulated supply refills Unit 01 even during spraying. Moving the truck beyond supply range disconnects it. Empty tank pauses spraying without failing the call. Single test hydrant, abstract supply line, no real operational procedure.

Engineering handover and test command: [development status](docs/DEVELOPMENT_STATUS.md). Run `npm run verify` with Node 24.

## BUILD 013 — Hose routing

Both lines bend around building footprints. Follow the percentage on the DISCONNECT button. At the limit, retrace your route or disconnect and return to the compartment to reconnect. The blue supply line releases if the truck drives beyond its routed reach. A wall also blocks the water jet. This is a simplified taut-line game model. It excludes slack, hose collisions with traffic or props and hydraulic simulation. See docs/DEVELOPMENT_STATUS.md for QA scope.

## BUILD 014 — Fire dynamics (experimental)

First Fire starts with two burning zones outside the residential block. Flames can heat a nearby third zone until it catches. Hold the existing spray button to target the nearest visible flame or hot spot within reach. Keep spraying a smoking hot spot after its flames disappear. Residual heat can restart the fire after two seconds. The call closes once every flame is out and every zone is below ignition heat.

The panel counts flames and hot spots separately. Smoke fades as zones cool. Zone positions, starting intensity, spread distance and cooling strength are editable in `data/missions/first-fire.json`. These values are fictional gameplay settings.

## BUILD 015 — Rescue and mission selection

Open DISPATCH while stopped. Select **First fire** or **Courtyard rescue**, then ACCEPT CALL. For Courtyard rescue, load the radio into Unit 01, board and select RESPOND. Drive to the amber arrival ring and stop. Exit the cab and follow the CASUALTY marker. Use E or the interaction button to pick up the casualty, then walk to the SAFE AREA and use the same control to put them down. Open DISPATCH and select SUBMIT REPORT. NEW CALL returns to mission selection. If Unit 01 is disabled or the firefighter is incapacitated, open DISPATCH for the failure report and use Reset to restore the crew and vehicle.

Mission locations, equipment requirements and report text are editable in `data/missions/first-fire.json` and `data/missions/courtyard-rescue.json`. These rescue mechanics are fictional gameplay.

## BUILD 016 — Career

Open **Career** in the top bar to edit your player name and view your level, XP, PLN balance and incident history. Each completed call earns the configured reward once. A replay counts as a new call. Failed calls appear in the history without payment. For Courtyard Rescue, the reward is recorded when the report is submitted.

Career progress saves locally when a call ends. **Save locally** stores edits immediately and **Load local save** restores the last save. **Export JSON** downloads a backup. **Import JSON** replaces the current profile with a valid backup and saves it locally. **New career** asks for confirmation before replacing progress. The vehicle reset leaves the career intact.

Level thresholds and mission rewards are editable in `data/career/progression.json`. Saves are specific to the browser and site. Export a backup before clearing site data or switching browsers.

## BUILD 017 — Hazardovice expansion

Drive east from **The Heart** to **The Villainov** and **The Bottom**. Across the southern roads are **The Ironworks**, **The Pig District** and **The Leak**, from west to east. The top bar changes with your district, and the minimap shows the whole city, district boundaries and active incident marker. The original fire station remains in The Heart.

DISPATCH offers seven incidents. The new calls are Estate Rescue, Housing Yard Fire, Workshop Fire, Farmyard Rescue and Quayside Rescue. The equipment requirements appear before departure.

Keep the original neighbourhood in `data/maps/the-heart.json` and edit the expansion in `data/maps/hazardovice.json`. Its shared layout defines roads, junctions, route corners, parking and arrival points. Each district specifies its grid cell, buildings, surfaces, trees and incident in local coordinates. The map builder translates them into world coordinates. Career rewards are keyed by mission ID in `data/career/progression.json`.

## BUILD 018 — Fire Service HQ

Enter Fire Station 01 on foot and open **FIRE SERVICE HQ**. The station belongs to your career from the start. Park the engine near the station entrance to service it or select another engine. Unit 02 reuses the existing fire engine artwork and has independent condition during the session.

| Purchase | Price | Effect |
| --- | ---: | --- |
| Vehicle servicing | 250 PLN | Restores a damaged engine to full condition. Repeatable after further damage. |
| Water tank upgrade | 800 PLN | Carries 50% more water. |
| Extended hose | 600 PLN | Adds 60 world pixels to the attack line. |
| Improved pump | 1,200 PLN | Delivers water 50% faster, increasing suppression and cooling per second. |
| Garage expansion | 2,500 PLN | Adds a second bay. |
| Reserve fire engine | 5,000 PLN | Adds Unit 02 after the garage expansion. |

Edit the catalogue in `data/career/station-shop.json`. All equipment figures and prices are fictional gameplay settings. The tank, hose and pump upgrades apply to either vehicle when a fire call reaches the scene. The shared loadout continues to use the existing inventory.

Career JSON version 2 records station expenses separately from incident rewards. Version 1 saves from BUILDs 016 and 017 load with their original progress and an empty station expense ledger. Export and import still work. Reset repairs the field-test vehicle and keeps the garage, upgrades and selected unit. The active unit follows a loaded profile when you reset the vehicle or open HQ with the engine parked nearby.

## BUILD 019 — Living City

While the city is active and you are available, DISPATCH periodically shows **Incoming call**. Open dispatch and select **Review incoming call** to see the location, difficulty, response time limit and reward. Accept or decline the offer. The seven original calls are still available under **Training incident**. Only one call can be active. A live call's response clock starts when you select RESPOND.

Minor, Moderate and Major calls vary in fire intensity, carrying distance, response time and reward. Locations come from predefined clear sites in all six districts. Edit the timing, templates, site list, difficulty and rewards in `data/city/live-incidents.json`. Ambient walkers are decorative and use short, checked paths.

Open **Career → Vocabulary journal**. Visit districts, inspect equipment and complete fire or rescue calls to discover terms. Each entry has a Polish translation, British English definition and example sentence. Entries are defined in `data/education/journal.json` and discovered terms are included in exported career saves. The examples describe terminology and fictional situations.

## ALPHA 0.1.0 / BUILD 020

The first patrol starts from the Alpha menu. Choose **How to play** for the short walkthrough, or follow the [player guide](docs/PLAYER_GUIDE.md) for a complete rescue. The [release notes](docs/ALPHA-0.1.0.md) record verification and the physical iPad checklist. See [credits and licensing](assets/CREDITS-AND-LICENSING.md) for artwork provenance and third-party notices.
