# v0.12.0 — unique courier paint, background-cast masks and custom prop pass

**Parent source:** v0.11 `5d12217d50266ae81c2a6025c853735e18e4396d`.  
**Scope:** original art improvement and QA; prior route, core rules, scoring, delivery mechanics, collision data, controls, branding and soundtrack preserved.

## Implemented

| Criterion | Source evidence | Validation status |
|---|---|---|
| Unique hero base paint | 2048×2048 sRGB courier UV albedo, painted tonal masses around cheeks, nose, cap, sleeves, stitching, waist, shoulder, satchel and shoes. Rest-space author-directed strokes rasterized into actual exported UV atlas, no borrowed art. | Generated real PNG; tests inspect actual GLB UV and texture dimensions. Offline studio render uses actual new texture on the exported mesh. |
| Unique finish map | 1024×1024 packed linear roughness / cavity / height map, material-specific gloss, subtle relief, and baked contact gradients. | Shader samples both maps; six actual expanded shader variants compile/link on Mesa GLES 3.2 (software). |
| Hero silhouette refinement | Continuous flattened leather shoulder sling wrapped across the shirt; original courier identity and 19-bone/14-action rig retained. | Model and scene integration tests; offline studio render. |
| Background-character semantic masks | All twelve active v05 NPCs have source-part authored RLE finish IDs mapped to actual vertex positions and colours, fingerprinted against source GLBs. 21.4 KB total. Existing dog/cow explicit masks preserved. | All twelve masks, animation identity, exact vertex entries, stale-mask rejection tested. |
| Vehicle silhouettes | Reworked rickshaw and scooter bodywork, actual open wheel arches, tyre/hub detailing, stepped scooter chassis, steering, trim and lights. | Wheel/ground/extent tests; no change to lane hazard data. |
| Distinct market props | Original hollow ceramic pots, woven bowls, sculpted painted flowers/pollen, shaped fruits, spice tins, sacks, varied decorative cart panels, rounded post box and kettle lip. | New geometry tests; actual triangle counts measured. |
| Prop mesh budget | Florist ~213,494 → 50,682 tris (-76%), phool cart ~87,026 → 28,514 (-67%), street-flower ~50,342 → 14,198 (-72%); 2 draws each. Rickshaw ~22,368 tris / 7 meshes, scooter ~12,960 tris / 3 meshes. | Source geometry counts; not an FPS guarantee. |
| Real-time game controls | Browser preview starts v0.12, visible route/timer advances, steering input, recovery status, pause, restart and return menu tested. | Actual cloud Chrome ran Canvas 2D compatibility, not real 3D GPU. Cloud-reported short diagnostic samples ~11–25 FPS; not a target-device benchmark. Automated scene tests exercise active GLBs and gameplay events. |

## Art assets

- [Unique courier UV albedo preview](../../media/art-review/v12/01_courier_unique_uv_atlas.jpg)
- [Textured courier studio render](../../media/art-review/v12/02_courier_textured_studio.jpg). Uses exported runtime UVs and maps in Blender; **not an in-game screenshot**.
- `game/assets/characters/v12/courier_albedo_2048.png`: actual base paint; `courier_finish_1024.png`: packed finish.
- `game/assets/characters/v12/background/finish-masks.json`: real background material mask data.
- Original 15-cell global finish library, material differentiation, warm/cool light, depth fog, selective AO, grade and bloom retained.

## Reproduction

```sh
blender -b --python tools/character-authoring/build_cast_v06.py -- game/assets/characters/v12 --art12 --only courier
python tools/material-authoring/bake_hero_paint.py /tmp/khabarwala-v12-hero-uv.npz game/assets/characters/v12
cd game && npm ci && npm test && npm run build
```

Run the shader compile/link check from the repository root with `node tools/material-authoring/export-shaders.mjs /tmp/khabarwala-shaders` followed by `python tools/material-authoring/egl_compile.py /tmp/khabarwala-shaders` (Linux Mesa software driver).

## Acceptance gate — not a claim of 5/5

The v0.12 code changes address the four requested workstreams. Source/asset/automated and compatibility gameplay validation cannot establish reference-quality WebGL art, stable 60 FPS, device thermal performance or actual on-screen animation and material appearance. To reach and certify 5/5, capture the pinned playable build at matching camera/distance for courier, dog/cow and bazaar/traffic with WebGL 3D confirmed, compare previous versions, review animated footfalls/props/grounding and run a full shift on real Android and desktop devices. Use the [56-point visual audit](11_visual_refinement_v10.md) as the acceptance baseline. No previous hosted build or release branch overwritten.

**Final regression run:** 61/61 tests passed; Vite production build completed. Six shader variants compiled and linked. Final courier geometry: 36,558 triangles, with 48.96% actual texel UV coverage and 80.79% including gutters. Distinct maps and material masks are bundled by the actual application entry.
