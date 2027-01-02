# Engineering status

## Baseline
- BUILD 009 passed Ada's field test. BUILD 010 (ff0551429bf1fc17d040ed2b8ae19af282c740a9) is preserved on archive/build-010. Three movement speeds and hydrant supply shipped. Physical iPad feedback on these changes is pending.
- Engineering 011 adds verification and handover materials. The playable version stays at BUILD 010.
- Local verification uses Node 24 and npm run verify. This checks local literal references and script syntax, then runs the full Node test suite. Map checks cover static positions and reach, not every possible player route.

## Where to work
- engine/main.js loads the active JSON data and wires the city and interior to engine/game-state.js. State is session-only. engine/input.js handles touch and keyboard.
- engine/vehicle.js, collision.js and traffic.js own driving. Preserve the fixed-step simulation. See tests/integration.test.js.
- engine/dispatch.js and fire.js own incident state. scenes/fire-visual.js draws provisional effects. data/missions/first-fire.json contains tuning. The earlier dispatch-01.json is an arrival-only scenario.
- Existing art notes are in assets/BUILD-005-ARTWORK.md, assets/BUILD-006-ARTWORK.md and assets/vehicles/README.md.

## Next engineering tasks
1. Browser smoke checks implemented in tools/browser-check.cjs. The station uses the regular map. The isolated hydrant scenario overrides spawn, traffic and equipment requirements only inside the test. Physical iPad acceptance remains pending.
2. BUILD 013 implements building corner routing. Next, check hose handling during play and consider slack or extra obstacles only if needed.
3. Keep the world editor, save format and broader architecture proposals open for creative approval. There is no need to migrate the engine to start the first two tasks.

Known limitations include simplified taut hoses, automatic aim, a single test hydrant, procedural effects, and loss of progress on reload. These are fictional balancing rules.

## Engineering 012
Use Node 24, npm ci --prefix tools/qa --ignore-scripts, then NODE_PATH="$PWD/tools/qa/node_modules" CHROME_BIN=/usr/bin/google-chrome node tools/browser-check.cjs. GitHub Actions runs this after npm run verify. Tests use the pinned Phaser package locally instead of relying on the CDN. Touch emulation checks tap targets at 1180×820, 390×844 and 844×390. Movement uses keyboard input. This does not certify physical Safari, every device size, the CDN or a complete field mission. 

## BUILD 013 — Hose routing
Pre-change revision 6f3fe86 is retained on archive/pre-hose-013. The active runtime now uses engine/hose.js for both lines. The attack line rejects an overlength movement step and supports manual disconnection. The supply line detaches beyond range. Building rectangles are the only hose obstacles. Routing uses straight segments and local corner detours, without slack or a real-world pressure model. No driving tuning changes.

Local Chromium test passed using a fixture with modified spawn, target, hydrant, traffic and equipment. It takes the hose through the compartment UI, connects, rounds an existing block, reaches the limit, retraces, disconnects and resets. The published incident still uses the original map and mission. Physical iPad field test pending. Check how it feels to reverse direction when taut and whether the disconnect button is easy to use.

## BUILD 014 — Fire dynamics

Experimental branch `experiment/fire-dynamics-014` starts at BUILD 013 (`9dba0f5`). First Fire now tracks flames, heat and smoke separately in three editable zones. Heat can spread between close zones with an unobstructed segment. Water acts on one visible zone at a time. Dispatch retains the final zone states in the incident report. Single-point mission data still runs with the original suppression and completion rules.

Node regressions cover spread, walls, independent targeting, smoke, cooling, reignition and completion. Browser QA exercises the spray control with the incident fixture. Spread is limited to configured points and smoke is visual. Next field check on a physical iPad: play the residential incident from dispatch to closure and assess whether the remaining hot spots can be located with the touch HUD.

Integration review: the Codex branch initially failed browser QA at the spray assertion. The test now waits for HOLD TO SPRAY before pressing, and logs state on failure. Hot but unlit sites have an amber ring. Added a completion regression using the published building footprints. No fuel-consumption or player smoke-injury simulation is claimed. Next priorities: modular mission selection and a simple casualty rescue as a second complete gameplay loop; defer cosmetic refinements.

## BUILD 015 — Rescue and mission system

Experimental branch `experiment/rescue-015` is based on main at `6e16593` (BUILD 014). Dispatch takes a list of JSON definitions, from which the player selects a call before accepting it. Definitions share the preparation and arrival flow. Fire missions continue through suppression. Rescue missions track searching, carrying, safe arrival and report submission. A new call reuses session equipment. The game records the current incident and latest report in memory.

Browser QA uses controlled spawn, traffic and equipment fixtures. Rescue graphics use a Phaser circle and the existing world/minimap marker. Carrying does not adjust movement physics. Next field check is a full response from the station on a physical iPad, including loading the radio and using the touch interaction button.

## BUILD 016 — Career foundation

Based on main at `2d08736` (BUILD 015). Dispatch sends one final outcome per accepted incident to the separate career ledger. Each attempt has a unique ID. XP, PLN and statistics are derived from recorded outcomes; the reward amounts in old records survive balancing changes. A versioned JSON profile is stored in browser local storage. Invalid imports and loads preserve the current profile. If storage is unavailable, the current career can still be exported. A mission in progress remains session-only.

Node tests cover progression, deduplication, persistence, invalid saves and storage failure. Chromium checks the existing gameplay scenarios and completes a rescue before verifying the career UI, reset, reload, export, confirmation and import. Next field check is the career panel and backup flow on physical iPad Safari.

## BUILD 017 — Hazardovice expansion

Based on BUILD 016 main at `7587e68`. The continuous map grows from 2,200 × 1,600 to 6,600 × 3,200 world pixels. The Heart keeps its geometry, art, traffic and mission positions. New districts share a reusable road and traffic layout with district-local scenery and incident definitions. The expansion uses placeholder roofs and surfaces. Harbour water blocks driving and walking.

Each new district uses one cached half-resolution ground canvas. The minimap background is cached, and traffic adds one civilian per district to bound simulation cost. The career save format stays at version 1. Automated tests cover connections, incident completion with published coordinates and BUILD 016 save compatibility. Chromium checks the original gameplay and crosses the eastern seam into The Villainov. Physical iPad Safari performance and a complete city tour are pending field checks.

## BUILD 018 — Fire Service HQ

Based on BUILD 017 main at `84ff034`. HQ is available inside the existing station. The career ledger derives ownership and garage capacity from successfully saved purchases and subtracts expenses from historic earnings. Failed writes leave the balance and upgrades unchanged. Servicing is repeatable for a damaged parked appliance. Other purchases are one-off. The active unit is saved, while wear on each engine is session-only. Both units reuse the existing artwork and loadout.

The existing storage key reads both save versions. Version 1 is converted in memory, and the next successful save writes version 2. Invalid transactions, overspent or duplicate expense ledgers and unavailable vehicle selections are rejected. The seven incidents and six districts are retained. The next field check is HQ navigation and fleet switching on physical iPad Safari.

## BUILD 019 — Living City

Based on BUILD 018 main at `d4defff`. The dispatcher offers one live incident at a time from 12 predefined locations across six districts. The builder checks arrival clearance, walking routes and attack line reach. All three difficulties and both templates are available in each district. The seven training calls retain their original definitions and rewards.

The live scheduler runs while the city scene is active and dispatch is available. Walkers are kinematic decorations drawn in one camera-culled graphics layer. Five additional civilians share the district loops. Save version 3 adds discovered vocabulary IDs. Versions 1 and 2 load with existing rewards, expenses and vehicle selection intact. Exports include progress in the journal. Next field check is live dispatch, readability of the journal and busy district performance on physical iPad Safari.

## ALPHA 0.1.0 / BUILD 020

Integration candidate based on BUILD 019 main at `28204e0`. The start menu pauses city simulation until patrol begins. It provides the five-step walkthrough, career entry and confirmed replacement from a backup. The dispatch HUD reads the phase and elapsed time directly while closed. Health and vehicle labels update only when their values change, and the empty rescue marker is no longer cleared every frame.

Node 24.22.3 verification passed across 19 test files. Chromium 156 passed the automated browser suite, including the opening menu at 390 × 844 and 844 × 390, three established gameplay touch layouts and keyboard hold-to-spray. Playwright WebKit 26.0 on Debian passed the same headless suite with touch emulation. See [release notes and field checklist](ALPHA-0.1.0.md) for the scope of the fixtures and next physical iPad test.
