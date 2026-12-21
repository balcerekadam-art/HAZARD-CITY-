# BUILD 006 — firefighter artwork

Original Graphics Studio assets for Ada, 20 December 2026. Project-generated artwork; source originals retained in Library. No permanent artwork specification or third-party game art.

| Runtime path (assets/characters/) | Original filename | SHA-256 source |
| --- | --- | --- |
| firefighter-idle.png | HC_FIREFIGHTER_MODERN_PPE_IDLE_v0.1_SOURCE.png | bd2ee51654210fd937c688deda08196f949a1ded2639732594cd66f3eb7ab64f |
| firefighter-station-idle.png | HC_FIREFIGHTER_MODERN_STATION_IDLE_v0.1_SOURCE.png | d3d29eb8592874620a6fb8ef32dbd978ec1baa955dc1e8882c16e906cffc42f2 |
| firefighter-walk-01.png | HC_FIREFIGHTER_MODERN_PPE_WALK_01_v0.1_SOURCE.png | 2c62ab317e15a348e1d712108934a51aaeb1f2b4438ce7c92fde4c1f129482ea |
| firefighter-walk-02.png | HC_FIREFIGHTER_MODERN_PPE_WALK_02_v0.1_SOURCE.png | e8f23b70e65efb5853e59d5b7554a61a987940fbeee12b7ba2a8aec0f9b17ced |
| firefighter-walk-03.png | HC_FIREFIGHTER_MODERN_PPE_WALK_03_v0.1_SOURCE.png | b99f07c788cf8ff350d97b7c12bcbb6d376c7454b1d96727e275f1394e1c9479 |
| firefighter-walk-04.png | HC_FIREFIGHTER_MODERN_PPE_WALK_04_v0.1_SOURCE.png | 2f2d67b4a64c28e8e7ffca4e410e0188d08242b15b759383bb1d2aacd48d974e |
| firefighter-walk-05.png | HC_FIREFIGHTER_MODERN_PPE_WALK_05_v0.1_SOURCE.png | 9c6f44322ae158924a92654f4e310052594365b09af695334712ce3d0f5c1414 |
| firefighter-walk-06.png | HC_FIREFIGHTER_MODERN_PPE_WALK_06_v0.1_SOURCE.png | ed60ba5b7a5e432ea9f9070b5d12e918ac6e87796190c7ff769c61617bc27454 |

All eight 384 × 384 source RGBA files were identically cropped (300 × 300 at +36+70) and resampled to 96 × 96 RGBA PNGs. Runtime display dimensions are data-driven and fixed across animation frames. The supplied art faces right. The PPE idle and six movement frames are active outdoors and inside; station idle variant is prepared for future uniform changes, not active yet. The station furniture and alternate or damaged cab door remain original procedural placeholders.

## Graphics Studio handoff, 21 December

Five aligned individual Star composite frames (truck, cab door, firefighter) are integrated from the following Library originals. All use the same source crop (1600 × 1000 at +262+229), resampled to 320 × 200 with alpha. Truck silhouette alignment is measured independently from the protruding figure/door. Frame 06 is not a single pose (it is a multi-image sheet) and is excluded; the interaction sheet is retained in Library, not used as a single sprite. The combined artwork is used only for the undamaged driver-side cab; final steps, the opposite side and all damaged vehicles use the separate character and original temporary door panel. The floor is a separate 128 × 128 texture. Props, walls and equipment sheets are identified but not yet separated/aligned; existing interactive placeholders remain.

| Runtime path | Library original | SHA-256 source |
| --- | --- | --- |
| vehicles/cab/exit-01.png | HC_STAR_EXIT_01_v0.1_SOURCE.png | 8864ccb61bfa293721678b810c414f0f93c56a0a3308696e94c93852fc779f49 |
| vehicles/cab/exit-02.png | HC_STAR_EXIT_02_v0.1_SOURCE.png | 13e454b39efde4a81d922584b0edb0f7b514fbd8c32a146ea7c6bf7951415f3b |
| vehicles/cab/exit-03.png | HC_STAR_EXIT_03_v0.1_SOURCE.png | eb5634133f5b6320a6ca58c50369d28472543ec3f24ff35f6d467df0007128e5 |
| vehicles/cab/exit-04.png | HC_STAR_EXIT_04_v0.1_SOURCE.png | 0b1889bb88300b099e0d94cfc3568d658fa9a359057e1a1152d9a5a63afea630 |
| vehicles/cab/exit-05.png | HC_STAR_EXIT_05_v0.1_SOURCE.png | b612ffe19014ee19f9e758c42b9ab6b979a4fb800e19b50b7009906c4efa9e1b |
| interior/concrete.png | Pixelated fire station concrete floor.png | 91631e54b9d1eda90000445e2ac5cc47d60b9a5180706528c147b7ac9846fe48 |
