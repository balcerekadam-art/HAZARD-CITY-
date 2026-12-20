# BUILD 004 — EUROPEAN STREETS

20 December 2026 · Experimental release 0.0.4

## Approved scope

Ada accepted BUILD 003.1 and approved the next playable road-network experiment: a roundabout, atypical junctions, wider/narrower streets and a one-way street. Original size of the neighbourhood, previous player steering, condition, emergency yielding and Graphics Studio vehicle artwork are preserved. BUILD 003.1 is archived at c9aae440ce248528ccb3faad91310de1904fec93 on archive/build-003-1.

## Implemented

- CENTRAL ROUNDABOUT replaces the central signal-controlled crossroad. Painted anticlockwise circulation arrows, give-way marks, a planted island and round kerb with exact circle/rectangle collisions. Three civilian route types: right, straight and left turns. The path consists of a smooth approach, circular arc and smooth exit; speed is reduced through the controlled zone. Avoid roadside shifts within the junction.
- FACTORY LANE is a narrow, diagonal, one-way connection from Kopernik Street to Station Road. It creates two oblique T-junctions and carries two of the eleven civilian vehicles. The exit feeder yields to nearby traffic on the main road. Route compiler rejects a reversed one-way connection.
- ESTATE ACCESS is a narrow residential access road with a bend; presently available to the player, with no scheduled civilian route.
- Data-driven general lane-centre offset intersections, unequal lane offsets on designated links, smooth turning, roundabout arcs and controlled route zones in engine/road-network.js. Existing signal-controlled junctions remain; eight signals rather than nine.
- Map and minimap draw the same diagonal links, roundabout island and access road. The art is original provisional geometry, not approved road or building artwork.
- Buildings/vegetation were moved around Factory Lane for clearance. Map remains 2200×1600 logical pixels. The selected roads, junction names and geometry are experimental, not permanent geography.
- The roundabout geometry is split between map (render and island collision) and traffic data (centre, approach distances, lane radius, speed). The tests check matching centre and outer radius.

## Test evidence

- Node: 41/41 PASS, including unchanged driving, damage and yielding regressions (updated traffic tests for the changed signal count).
- Every civilian route's vehicle footprint is within a drivable road surface, including diagonal and roundabout entries/exits. Collision geometry verified clear of static scenery; all 11 vehicles spawn without overlap.
- Confirmed continuous anticlockwise progression on right, straight and left routes, reverse-direction rejection on the one-way link, and circle kerb contact preventing crossing.
- In specific simulation fixtures, a car waits at the roundabout until the player or circulating NPC clears it, and the diagonal feeder waits for a main-road vehicle before merging.
- Three-minute actual-network simulation: no overlapping civilian rectangles or scenery collisions, no more than one NPC in the initial roundabout reservation, all new junction route types used. Previous combined player/traffic stress test also passes.
- Headless Chromium: actual map keyboard acceleration, camera, reverse, reset, steering, lights and siren, collision damage (100% to 65%), simulated tablet multitouch and phone layout passed. New map and assets loaded.
- Isolated browser fixtures moving only initial player spawn: roundabout and diagonal road visuals inspected, vehicle driven along the diagonal. With NPC traffic temporarily removed in an isolated test, direct contact with the island reduced condition from 100% to 54%, without entering the island. Gameplay damage tuning unchanged. Physical iPad/Safari and subjective steering remain for Ada's tests.

## Simplifications and next tasks

- Fictional arcade traffic, not a simulator of Polish/EU law or emergency driving. The first roundabout uses a conservative one-NPC-at-a-time reservation; this is deliberately simpler than real gap acceptance, can create queues, and will be refined with playtesting. The player remains free to drive the wrong way or off-road; no penalties or automatic lane enforcement. A future general routing graph can choose paths dynamically; currently civilian routes are explicit editable loops.
- Existing graphics remain experimental. Ada proposed local dents visible on affected corners: Graphics Studio requested to produce aligned damage variants. Later the engine must map actual contact location to vehicle-local regions, preserve damage per region, and composite or switch those assets. No dent graphics implemented in this release.
- BUILD 005 proposal: leave/re-enter the fire engine, pedestrian movement and interaction; await the Creative Director's acceptance of BUILD 004.
