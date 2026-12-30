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
1. Add a repeatable browser smoke test for pace selection across scene transitions and the hydrant prompt. Check the touch layout on small screens. Keep any physical-device findings separate.
2. Prototype hose routing on an experimental branch. Cover building corners, retracing and length limits with tests before touching the driving model. Present substantial gameplay choices to Ada.
3. Keep the world editor, save format and broader architecture proposals open for creative approval. There is no need to migrate the engine to start the first two tasks.

Known limitations include straight hose segments, automatic aim, a single test hydrant, procedural effects, and loss of progress on reload. These are fictional balancing rules.
