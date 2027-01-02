# Alpha 0.1.0 / BUILD 020

## Release notes

- Integrated the opening menu and a five-step, skippable patrol walkthrough.
- Added keyboard hold-to-spray alongside the existing pointer control.
- Protected unreadable and externally changed local saves from automatic replacement. Import and manual load ask before replacing progress. A failed import write leaves the active career intact.
- Kept the six connected districts, seven training calls and live incident variants. The local career format remains version 3 and accepts versions 1 and 2.
- Reduced repeated HUD writes and removed fire and hose snapshot copying while the dispatch card is closed. Cached map art, ambient pedestrian culling and the 120 Hz physics model are retained.

## Verification scope

- Node 24.22.3, `npm run verify`: syntax and references plus 19 passing test files. Coverage includes road connectivity in all six districts, completion of all seven training calls and all 72 live variants, loadout gates, rescue reporting and rewards, return-to-HQ servicing, vocabulary, migration, import failure and save-conflict protection.
- Chromium 156.0.8078.79 passed the full headless browser suite. Scenarios cover menu and tutorial, the original station, fire and rescue interaction, incident selection, district crossing, career backup and the HQ desk. Some scenarios seed equipment or adjust spawning and incident sites through test-only HTTP fixtures. The model-level career loop uses published incident coordinates and explicitly steps between locations. A continuous full-map player drive is a field test.

- Playwright WebKit 26.0 (build 2215) on Debian also passed the full browser suite with touch emulation and local runtime libraries. This exercises the WebKit engine. Device Safari, safe areas and physical touch remain field checks.

## Known limitations

Career saves live in browser storage, with manual JSON backups for portability. Field positions, active calls and vehicle wear are session-only. Traffic uses fixed routes and decorative walkers. Hoses use taut-line routing, and fire and rescue remain fictional arcade mechanics. Phaser is loaded from a pinned CDN in the published page. Physical iPad performance, sound and touch feel await field testing.

## Physical iPad checklist

Record the device model, iPadOS version, Safari version and build before starting. Use the deployed Alpha revision once available.

- [ ] Open the menu in landscape and portrait. Check safe areas, button reach, text scrolling, the tutorial and the file picker.
- [ ] Start a fresh or backed-up career. Use simultaneous pedal and steering touches, reverse, brake, walk and change pace. Background the app and check that held inputs and siren release.
- [ ] Load the radio from the station, respond to Courtyard Rescue, carry the casualty to safety, submit the report and confirm the reward appears once. Drive back and open HQ.
- [ ] Run First Fire. Connect the attack line and hydrant, round a corner and hold spray with one finger while moving with the other. Check the water gauge, hot spots and reconnection.
- [ ] Cross all six districts and observe traffic, walkers, minimap and camera. Record visible slowdowns or delayed input.
- [ ] Buy an affordable upgrade, check the ledger, export a backup, reload and import it. Cancel a replacement prompt and confirm progress is intact.
- [ ] Open the journal after an inspection and a completed call. Check Polish characters and navigation between panels.
