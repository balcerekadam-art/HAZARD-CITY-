# BUILD 008 — DISPATCH
2026-12-21 · experimental milestone; BUILD 007 accepted by Creative Director (7/7 iPad checks), retained on archive/build-007.

- One configurable fictional incident, data/missions/dispatch-01.json: reported smoke, residential block, The Heart.
- Accept from either scene; prepare the existing four-item loadout, board the stationary, serviceable truck and explicitly RESPOND. The simulation stopwatch begins at departure; time continues in the station. Stop within the amber arrival ring, with all items still aboard. Report records response time, vehicle condition and firefighter health. No firefighting, real-world equipment prescriptions, or operational assessment yet.
- Active calls fail if firefighter is incapacitated or the vehicle is disabled. A completed call can be replayed; full reset clears session progress.
- Driving model, scale defaults, existing sprites and collision geometry are unchanged (module cache version advanced).
- Graphics Studio review: Library "Firefighter Pixel Art Sprite Sheet.png" (libfile_bef12efcaf3c8191a98aed183cb152a5) and "Hazard City Firefighter Sprite Sheet.png" (libfile_b9246ef521fc8191a97276540098acfe), 750×500 preview sheets. Improved elevated view but inconsistent orientation across frames and more visible legs/front than current overhead 96×96 frames. The first includes labels/panel background; the second includes labels and inconsistent facing. Neither is a ready aligned right-facing frame set. Existing artwork retained pending a true overhead, fixed right-facing, transparent frame set with consistent pivot and continuity with the cab animation. No new graphics claimed or shipped.
- Automated checks: 77/77 Node tests, all scene/engine JS syntax checked. Actual iPad/browser playthrough is a separate field test.
- No persistence across reloads or final art changes.
