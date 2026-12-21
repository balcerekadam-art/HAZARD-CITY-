# BUILD 006 — FIRE STATION
20 December 2026 — experimental field test.

## Scope
- Original new sand-tone PPE firefighter with idle and six movement frames, shared canvas/pivot and fixed display scale. The unused station-uniform idle is also prepared. All source provenance in assets/BUILD-006-ARTWORK.md.
- Instead of instantly switching control, E or touch starts a timed, fixed-step cab-door transition. For boarding, walk to the clear door first, swing open, move continuously into cab and close. Exiting reverses the sequence, choosing the driver side first or the other clear cab door if obstructed. Lock control and disable emergency signals during boarding; reserve the interaction corridor in traffic. Cannot exit a moving vehicle or drive a wreck. Reset cancels partial transition. Five aligned Graphics Studio composite cab frames play in both directions for undamaged driver-side interactions; separate character and provisional door panel complete the exit and handle damaged or opposite-side cabs.
- ENTRANCE by fire station, interact via E or touch to fade into independent INTERIOR scene. Layout: appliance bay, lockers/workbench, equipment store, control room. All fixtures and walls have editable positions and collision geometry. Empty Unit 01 bay avoids duplicating the player's parked truck outside.
- Inspect five draft vocabulary items (locker, fire hose, SCBA, fire extinguisher, radio). English definitions, optional Polish hints, unique inspected counter. No real operational procedure or educational assessment; terminology not curriculum-reviewed. Vocabulary data separate from engine.
- City scene sleeps while inside: traffic paused; parked vehicle, condition, damage, precise player return position, and all city state preserved. On exit, wake the city. Session inspection progress shared across repeated station visits. Reset clears it; refresh does not persist progress. Durable save/load, dispatch, equipment inventory, final walking/climbing sprites and building graphics remain future tasks.

## Verification
- 59 Node tests pass: 50 prior regression tests and 9 additional checks including same-size sprite frames, continuous boarding/exit, blocked cab access, wreck and moving vehicle constraints, reservations, entrance/fixture reachability, and shared progress.
- Desktop Chromium: start, timed exit and re-entry, movement to station, scene fade, inspect glossary item, exit to exact city state, revisit progress and reset from interior.
- Desktop and simulated tablet regression checks: steering, acceleration, braking and reversing, normal collision and visible condition damage, beacons and siren, two-finger touch driving, release and reset. Touch exit of cab, walking to station, entry, portrait resize and return to city also verified.
- Physical iPad/Safari still requires Ada's playtest. Placeholder station furniture/walls and door graphics are not final visual approval.

## 21 December completion
- Configurable scale: `vehicle.scale` in the map, `vehicleScales` by civilian kind and optional per-vehicle `scale` in traffic data, and optional per-parked-car `scale`. Defaults 1.0; physical footprint, rendering and cab interaction coordinates scale together, with parking centred. Driving constants are untouched. Large scale increases require map/route clearance tests before deployment.
- Original Graphics Studio concrete floor texture used inside station; walls and furniture remain temporary and editable.
- 62/62 Node tests passed on 21 December, including composite frame timing/fallback, new asset references and scaled collision/door positions. The previous working draft was browser-tested on 20 December; the fresh local Chromium attempt on 21 December was blocked by the missing executable. Physical iPad test remains outstanding.
