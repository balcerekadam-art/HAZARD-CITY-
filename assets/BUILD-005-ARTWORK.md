# BUILD 005 — experimental artwork

Original project-generated assets produced by HAZARD CITY Graphics Studio for Ada, 20 December 2026. Source originals remain in Ada's Library, no external game art or third-party source files were used. Experimental only; no permanent visual specifications established.

| Runtime path | Source filename | SHA-256 of source |
| --- | --- | --- |
| `assets/environment/asphalt.png` | HC_TEX_ASPHALT_v0.1_SOURCE.png | 031579b6d79e1b4b15b11464a8c2d3129bcb0c3330a5636e8f94ecc30325ee61 |
| `assets/environment/grass.png` | HC_TEX_GRASS_v0.1_SOURCE.png | bf498da9470842bb895ba7e47d9bec8b75c73c08c1fc04f9ffba23d2bc732d68 |
| `assets/environment/pavement.png` | HC_TEX_PAVEMENT_v0.1_SOURCE.png | 7cef61e13a83f78d6f78edc5a2eabd645220796b630fd3a50735db979e731cd3 |
| `assets/environment/cobblestone.png` | HC_TEX_COBBLESTONE_v0.1_SOURCE.png | b14fb7d2ade69564d862b6553755fd43e092f0fad6b165fdc37de81277f038c2 |
| `assets/environment/shop.png` | PRL Neighborhood Grocery Roof.png | 4f909f2648b709524963a61c3e9b38fa36c6bdc083ae89f0e53b686cf381c4e4 |
| `assets/environment/station.png` | Retro Polish fire station roof.png | cd9b2ebeac95f1a3523f235f4f79ba8b19fa7b276961c1ca760df3394ad64685 |
| `assets/environment/flats.png` | Retro Polish Slab Block Rooftop.png | 8bc3c86834a384b2d172f20b2e8fa1c87a71eae6191d2b0357337e067d2f2ba9 |
| `assets/vehicles/damage/front-left.png` | HC_STAR_DAMAGE_FRONT_LEFT_v0.1_SOURCE.png | b1d5a089d10676c222fd2b56bd4b994a4b4b5116d62529334b95b5f204338ce2 |
| `assets/vehicles/damage/front-right.png` | Crumpled front-right fire engine sprite.png | 538fe7861b58129c069cfdb6e0427caf8c3ee4812a1a83c15bc2d144876c2cb5 |
| `assets/vehicles/damage/rear-left.png` | Crumpled Rear Corner Fire Engine.png | f55fe727b4d70301330dbb755b6d76ae820884699d87d5439b408bd93bf9ff73 |
| `assets/vehicles/damage/rear-right.png` | HC_STAR_DAMAGE_REAR_RIGHT_v0.1_SOURCE.png | 835ab989943e8179d8e917c7800150b6cda6643d4132daef6d278bda49429a90 |
| `assets/vehicles/damage/heavy.png` | Heavily Damaged Fire Engine Sprite.png | 7f48211a05a482578a1a2046c3c10754ae16d968468c26347b9829ab65033c9e |

Originals are unmodified. Surface runtime copies are 96 × 96 RGB PNGs, tiled with a muted base colour. Roofs are cropped to remove transparent margins and resampled to 256 px wide RGBA PNGs. Roof artwork is fitted/rotated to existing collision footprints; longer or squarer footprints can stretch the image, so final roof assets may need variants. Vehicle damage copies use the same crop and 256 × 108 RGBA canvas as the undamaged Star, facing right. Damage visuals use the dominant accumulated corner or heavy damage at 30% condition and below; this does not change hitboxes. Not a real damage simulation. All asset references are editable in map JSON. Missing textures fall back to procedural artwork.
