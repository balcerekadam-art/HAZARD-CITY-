# BUILD 003.1 — MOTOR TRAFFIC

20 December 2026 · Experimental maintenance release

## Changes
- Ada reported successful play and destruction of the fire engine in Build 003, but criticised stationary side-sliding by yielding civilians.
- IMPLEMENTED: a forward-distance-driven smooth roadside manoeuvre. A cubic S-curve changes lane offset gradually; heading follows its tangent, including the opposite steering angle on return. No elapsed-time sideways drift, including when traffic stops midway. Collision velocity derives from actual displacement. A manoeuvre checks its proposed path against surrounding vehicles and static obstacles. The car slows in its lane if a new path is blocked, waits if necessary, and avoids initiating pull-overs without room before a junction.
- Editable settings: shift distance, manoeuvre length and speed and existing driver reactions in data/traffic/the-heart.json.
- IMPLEMENTED: Graphics Studio's four experimental sprites (Star-inspired fire engine, Maluch-inspired compact, Polonez-inspired hatchback, Żuk-inspired van) loaded via JSON for moving and parked vehicles, with preserved proportions and original collision sizes. Prepared compact runtime copies and documented sources in assets/vehicles/README.md. Blue light effect aligned to the experimental fire-engine sprite. Procedural fallbacks retained.
- No changes to the player's handling, damage tuning, street geometry or underlying Phaser architecture.
- Build 003 preserved on archive/build-003 (2692aa20880a98374f5ec3363a4f4d2a393e4a79).

## Evidence
- Node tests: 33/33 pass; prior regression suite plus heading/forward-motion and stationary-vehicle tests and PNG asset-path validation. Updated yielding timing test for forward-distance-based motion.
- Headless Chromium: actual map launched with all four PNG requests succeeding. Keyboard acceleration, camera, reverse, steering, collision (100% to 66%), lights, siren, reset and simulated multitouch passed. Desktop/tablet/phone layouts inspected.
- Isolated browser fixture with a single attentive driver ahead: visible slanted Polonez during a pull-over and status Traffic yielding; parked vehicles also display graphics. Separate high-damage test fixture verified disabled state and restart (production damage unchanged).
- Production physical iPad/Safari and subjective visual/handling acceptance remain pending.

## Limits
Route-based fictional traffic, not a professional simulator or authoritative emergency corridor lesson. No new roads, roundabouts or junctions; planned for Build 004. Cars reuse original sprite colours; variation and production visual standards remain open. No civilian damage. The user can test on the existing Pages URL.
