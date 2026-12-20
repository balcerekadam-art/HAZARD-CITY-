# BUILD 005 — BOOTS ON THE GROUND
20 December 2026 — experimental field test.

## Implemented
- Same approved vehicle physics, traffic, roundabouts and original siren/blue lights.
- E / touch EXIT VEHICLE and ENTER VEHICLE transition between driving and walking. Stop first (including lateral drift). Alternative clear exit position is selected around the truck; reject exit when no candidate is clear. Boarding requires a clear near-vehicle approach, no boarding through walls or into a disabled unit.
- Parked vehicle stays at its last location with its condition and damage. Emergency signals are switched off for the prototype on exit. Camera follows the currently controlled entity and zooms 1.25× on foot; minimap marks the firefighter.
- WASD/arrows and touch walk in world directions, with normalised diagonal speed and swept collision/axis sliding. Traffic conservatively reserves pedestrian space; no injury model.
- Wreck still immobilises the fire engine, but player can exit and explore. Reset restores the spawn, initial condition, image, mode and traffic.
- Four corner variants and one heavy-damage variant based on approximate nearest impact location and cumulative damage by corner. Display the dominant damaged corner; heavy artwork at 30% condition or below. No dynamic mesh deformation or multiple-corner compositing.
- Four tiled surface textures and three roof textures from Graphics Studio, selected by editable map data. Keep exact previous map geometry and colliders. Asset provenance is documented in assets/BUILD-005-ARTWORK.md.
- Temporary original procedural firefighter and movement cycle. To integrate new art, specify optional pedestrian.idleSprite and pedestrian.walkSprites (array of paths) in map JSON. Supply consistent right-facing overhead PNG frames with centred pivots; existing fallback remains. Dimensions/speeds are experimental, not permanent design standards.

## Verification
- 50 automated Node checks pass (41 prior regression tests plus nine tests for asset references, pedestrian movement, safe exit/boarding, avoidance and damage region).
- Chromium desktop: launch, accelerate, reverse, steer, actual map collision, condition display, damage sprite selection/reset, walk, camera follows, re-entry, blocked boarding at distance, blocked exit while moving and condition/sprite persistence.
- Simulated tablet touch acceleration/steering, exit, walk, release and reset. Phone portrait layout inspected; a physical iPad/Safari test is still needed.
- Artwork screenshots inspected; textured city, temporary character and HUD are visible; roof textures can stretch to non-matching footprints.

## Boundaries
This is a fictional arcade prototype, not a simulator or educationally validated emergency procedure. No realistic pedestrian injuries, building interiors, inventory, missions or persistent save system yet. No final art specs approved. BUILD 004 archived separately.
