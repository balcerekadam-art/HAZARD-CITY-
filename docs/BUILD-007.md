# BUILD 007 — LOADOUT
21 December 2026 — experimental field test.

- Accepted BUILD 006 preserved at 68eadb1ec143588b5f0780305b80598d2ab4d772 on archive/build-006. No modification to the player's vehicle physics, collision tuning, road geometry or artwork.
- Walking now 28 logical px/s, running 64 px/s, both normalised diagonally. Hold Shift or RUN touch control. Distance-driven animation phase advances continuously through gait changes at 3.4 px/frame walking and 4.8 px/frame running. Uses the six existing walking poses; no new run artwork claimed.
- Separate arcade firefighter health, contact-speed injury, one-second damage cooldown, non-graphic red impact cue and restart at zero. NPCs try to brake after a short reaction delay when a pedestrian enters their path, and stop without penetrating the player. Cab and building transitions use the original protected reservation. No real medical or driving instruction.
- Four session-owned item instances with editable fixture/vocabulary references, two-item carried capacity, eight-item vehicle capacity. Take/return from fixture, drop/pick up at a location, store/retrieve from stationary non-disabled vehicle rear/side. Each instance has one location. Ground markers are provisional geometry. Inventory modal locks player walking; traffic outside continues. A fictional four-item preparation task completes only while required items are in the truck. No gear effect/weight, dispatch or persistence beyond session yet.
- 70/70 Node tests passed: 62 previous checks (walking distance tests adjusted for the intentional speed change) and eight additional checks, including successful sudden-contact injury without penetration, early braking, loadout conservation/capacity/completion, scaled compartment access, running and health reset. All JavaScript syntax checked.
- Physical iPad playtest remains for Ada. Local Chromium executable unavailable; end-to-end live interface verification is separate.

- Versioned module, stylesheet and data URLs prevent mixing cached BUILD 006 resources with BUILD 007 on GitHub Pages.
