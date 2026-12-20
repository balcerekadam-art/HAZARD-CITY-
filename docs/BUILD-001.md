# BUILD 001 — THE FIRST RESPONDER

20 December 2026 · Experimental release 0.0.1

## Decision register

- APPROVED: browser-first modular game; JavaScript + Phaser 3 + GitHub Pages (Ada, 20 December 2026).
- IMPLEMENTED: pinned Phaser 3.90.0, Canvas renderer; experimental THE HEART map; single vehicle, fixed-step lightweight driving, braking, reverse, steering, handbrake, vehicle/world collision and follow camera; reset; keyboard and independent touch controls.
- IMPLEMENTED: JSON map and tuning, separate physics and input modules, single CITY scene. Replacement vehicle images supported via the JSON vehicle.sprite field (relative URL, ideally PNG with transparency, vehicle facing right; display dimensions are experimental). In-game art is original procedural engineering placeholder geometry and is not approved production artwork.
- TESTED (automated): nine Node model tests for spawn, acceleration, coast, braking and reverse, steering, handbrake, obstacles and escape, world edges, rotation collisions, reset.
- TESTED (headless Chromium, emulated tablet): page launch, keyboard acceleration, camera follows, braking/reverse, steering, reset; simultaneous touch acceleration and steering, touch release, touch reset. Real iPad hardware remains untested.
- OPEN: live GitHub Pages publishing, physical iPad/Safari test, subjective handling and camera review, production assets, shared game state and persistent saves, scene transitions, education and all missions.

## Design choices

Tile dimensions are not frozen. Map geometry is rectangular world coordinates in pixels, to allow easy editing independent of the scene code. A responsive Phaser RESIZE viewport fills the available area; zoom is based on a nominal 960×540 reference, with a lower zoom limit to preserve vehicle readability in portrait mode. Motion uses a fixed 1/120 s simulation step, oriented rectangular vehicle collision against rectangular scenery, and a 10 px/m provisional display conversion. This is arcade physics, not a vehicle simulator. Collision stops the engine instead of simulating damage. Tree collision uses a small rectangle around its trunk; foliage is decorative. All artwork is original procedural geometry; no assets copied from existing games. Phaser is MIT-licensed third-party software and is loaded from a pinned CDN, not redistributed in this repository.

## First physical playtest

Launch Pages, accelerate, brake, reverse, turn through the junction, collide gently with a building, reverse out, reset. On iPad hold two touch buttons at once. Check steering response and camera framing. Record any stutter, overlap or stuck input. No missions or educational terminology are presented in this driving-only experiment.
