# BUILD 002 — A CITY THAT BREATHES

20 December 2026 · Experimental release 0.0.2

## Scope and approvals

- ACCEPTED by Ada: BUILD 001 launched on GitHub Pages and the initial playtest was positively received. The exact commit d335495720e087e84e34be4f526762907f331a87 is preserved on archive/build-001.
- APPROVED: Build 002 features proposed in ENGINEERING DEPARTMENT (lights, siren, civilian cars, traffic signals, minimap, integration of available approved graphics).
- IMPLEMENTED: eleven original provisional civilian car sprites (compact, estate, van); five closed traffic loops with lane offsets and rounded right turns; nine intersections with alternating horizontal and vertical signals, amber and all-red intervals; civilian stops at red/amber and queues behind obstacles/vehicles. Player collides with civilian cars.
- IMPLEMENTED: independent blue-light and siren toggles (B/H and touch buttons); the quiet siren is original Web Audio synthesis, not a sampled recording. Sound begins only after a deliberate user action and stops on page blur or concealment.
- IMPLEMENTED: minimap derived from the editable map and simulation, showing fire station, player heading, live traffic and camera bounds. Existing driving controls, map, camera, fixed-step physics and browser support remain.
- Routine engineering decisions: use separate editable traffic JSON and pure route simulation; all traffic is finite, deterministic and restarts when Reset is selected; reset also disables the siren and lights. No visual dimensions or palette are frozen.
- DEFERRED: no approved production-ready Graphics Studio asset was found in the accessible project files/Library title search. The build therefore uses original engineering placeholders; no concept artwork has been designated production art.
- OPEN: physical iPad/Safari test; subjective driving, siren sound and layout feedback; pedestrians, complex lane changing/yielding, traffic enforcement, emergency priority behaviour, shared saves, first mission and education.

## Testing

- Node test suite: 16/16 pass (9 driving regressions, 7 new traffic tests).
- Route samples clear scenery; every route has signal stops; perpendicular signal greens do not overlap; NPC spawns are clear; cars stop at red and resume, stop for a player in their lane and resume; 90 simulated seconds verify movement with no overlapping vehicle bounds; player cannot drive through an NPC car.
- Headless Chromium: launch, keyboard acceleration, camera follows, brake/reverse, steering, reset; all 11 cars and 9 signals loaded; traffic moved and minimap updated; B toggled blue lights, H started and stopped a running Web Audio context; reset cleared beacons.
- Emulated touch tablet: touch toggles for lights and siren; simultaneous steering and acceleration, release and reset. Layout visually checked in desktop, tablet and phone sizes. Audible sound quality and physical iPad performance have not been tested.

## Limitations

This is intentionally simplified arcade traffic, not a professional emergency response or road-safety simulator. Cars follow predefined loops, without overtaking, lane changes, emergency yielding or traffic violations. They use conservative rectangular collision bounds. Gridlock can occur if the player obstructs a junction; the player can reverse or Reset. Traffic signals have a simplified two-axis timetable, not a representation of all real Polish traffic rules. Beacon/siren controls do not grant any operational priority. No professional educational claims are made.

## First physical test

Drive around THE HEART, observe traffic at lights, approach another car, test braking and reversing, toggle B/BLUE LIGHTS and H/SIREN, check the minimap and Reset. Listen for sound and assess speed, responsiveness and camera on the actual iPad.
