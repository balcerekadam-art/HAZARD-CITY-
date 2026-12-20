# BUILD 003 — IMPACT & RESPONSE

20 December 2026 · Experimental release 0.0.3

## Scope and approvals

- ACCEPTED by Ada: BUILD 002, including driving controls and live play. The exact commit 33c59bee881c31e9172c13b575497a2bc7a1d7f2 is preserved on archive/build-002.
- APPROVED: Build 003 improvements — better collision reaction, vehicle condition and disabling damage; some drivers react to the fire engine using both audible and visual emergency signals.
- IMPLEMENTED: swept/subdivided movement, oriented rectangular contact geometry for static and moving bodies, contact normals and relative normal-speed damage, light rebound and tangential sliding, condition 100–0% and impact cooldown to prevent repeated frame-by-frame damage. Below 65% condition, maximum speed and acceleration reduce gradually. At 0% the truck stops, emergency controls are disabled and the driving-test restart is offered. Small impact and low-condition smoke effects use provisional original geometry. The initial steering, acceleration, braking and camera tuning remain unchanged when undamaged and free of contacts.
- IMPLEMENTED: four individual reaction profiles (attentive, average, distracted, panicked), approach detection using both signals and heading/speed/distance; bounded gradual roadside shift where there is room, slow-down, delayed response, safe rejoining. Panicked drivers brake rather than changing position. No new lane shift is initiated in a junction; the player must still avoid collisions. Traffic remains route-based.
- Editable settings: impact tuning in data/maps/the-heart.json; yielding parameters and driver profiles in data/traffic/the-heart.json.
- OPEN: real iPad/Safari test; subjective collision difficulty and handling; approved vehicle artwork forthcoming from Graphics Studio; independent damage/response of civilian vehicles, towing and repair economy; roundabouts and atypical road junctions are planned for BUILD 004.

## Test evidence

- Node test suite: **30/30 PASS**. All 16 earlier driving/traffic tests pass (reset assertion extended for the new condition fields), eight collision tests, five yielding tests, one 45-second combined stress test.
- Collision tests: harmless gentle contact; damage increasing with normal impact speed and relative vehicle speed; rebound; glancing momentum; cooldown; reduced damaged performance; destroyed immobilisation and reset; swept contact preventing crossing an artificially thin obstacle.
- Yielding tests: both signals required; direction/range checked; gradual shift and return; four reaction styles; protected shoulder; no shift initiated in a junction.
- Combined stress test: player, scenery and traffic remain non-penetrating during scripted driving and emergency mode; damage remains bounded.
- Headless Chromium, actual map: launch, keyboard acceleration and reversing, steering, following camera, minimap, lights and siren, actual collision reduces condition from 100% to 66%, reset restores 100%. Simulated tablet multi-touch controls, release, reset. Desktop/tablet/phone layouts inspected.
- Isolated browser fixtures (not deployed): attentive civilian starting ahead responded with visible roadside movement and HUD "Traffic yielding"; temporarily higher damage tuning produced 0% condition, disabled emergency controls, wreck card, and functioning restart. Production tuning unchanged. Audio context was checked previously; audible quality/physical tablet performance remain for Ada's test.

## Limitations

This is intentionally fictional arcade gameplay, not a simulator for professional emergency response or real European traffic law. Collisions treat scenery and civilian cars as obstacles with relative velocity; the fire engine receives damage and impact response, while civilian vehicles do not yet have independent damage or mutual impulse dynamics. No occupants are modelled. Traffic drivers execute simplified lane-offset adjustments only where space permits; this does not represent every real emergency-access situation or establish a real-world right of way. A real traffic corridor lesson requires professional verification by Education Lab. Reset repairs and restarts the experimental session without economy or progress penalties.

## Test priorities for Ada

Try a gentle scrape, then a faster direct impact. Check the different damage and movement, the health bar and whether the truck still feels like BUILD 002 when it is undamaged. Turn on both blue lights and siren and approach civilian traffic; watch for slowing or gradual sideways motion, and the status "Traffic yielding". Make a safe route using the space; don't treat this as real driving instruction. When disabled, select restart to restore test conditions. If handling is too forgiving, too punishing or gets trapped, report what happened.
