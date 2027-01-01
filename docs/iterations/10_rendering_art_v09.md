# Iteration 10 / v0.9 — production art and renderer pass

The target is an original, vibrant, premium stylized Indian street-delivery game. All changes are actual game source, not just concept art. This is a vertical-slice candidate; approval of release-quality art and target-device performance still requires captures and testing. No reference-game assets, private review files or footage are included.

## Source map

- `game/src/v09/stylized.js`: original hybrid cartoon/GGX PBR shader. Fifteen roughness/metalness profiles (plaster, wood, cloth, skin, paper, paint, metal, rubber, glass, leaf, water, stone, ceramic, hair, soil); per-vertex surface tags and local cavity; cloth micro-weave, wood grain, paper, skin variation and foliage; soft light bands, cool shade and selective rim. 
- `render-pipeline.js`: linear half-float HDR render target; depth-reconstructed eight-tap contact AO; quarter-resolution threshold and separable blur bloom; final color grade with warm highlights/cool shadows; adjustable tier; procedural PMREM lighting/reflections. Hardware without float render target renders direct.
- `scene.js`: warm directional and cool hemisphere lighting, dedicated character rim directional light, dynamic shadow camera and soft PCF shadows, atmospheric dome and distance fog. Adaptive resolution and optional post effects; diagnostics expose actual frame interval, draw calls, triangle count and allocation counts.
- `foliage.js`: five mesh varieties (banyan, gulmohar, neem, palm, mango), two bush varieties including flowers, sculpted branch curves, individual canopy masses and palm leaf ribbons; near/far LOD, instanced wind, ground contacts, reduced motion.
- `street-art.js`, `street.js`: layered building silhouettes in two setbacks, distinct district styling, local signboards, jali, pottery, veranda, draped striped awnings, market stalls, woven baskets, modeled produce and tea, park landscaping, bus shelter, cycle stand, drains, curb strips, patched roads, utility lines and street-life detail.
- `props.js`, `bicycle.js`: softened lofted auto-rickshaw, scooter body, varied carts, metal kettles, newspaper stacks, brake cables, saddle springs, frame paint and rubber tires; crate/cart debris and puddle rings; delivery stock depletes with accepted throws.
- `tools/character-authoring/hero_v09.py` and `build_cast_v06.py --art09`: revised original Blender source for hero mesh, uniform folds, face and cap, satchel stitching, back patch and hem; `game/assets/characters/v09/courier.glb`: 18,343 vertices, 36,210 triangles, 19 bones, 14 named animation clips; additional Brake, Accelerate, BankL, BankR, Recover, RideIdle. Other cast retains original v05 authored rigged meshes, now classified into distinct surface profiles and shaded consistently.
- `game/src/animation/skinned-cast.js`: action blending and exact pedal/palm grip constraints still control the final pose.
- `compat.js`: explicit Canvas 2D compatibility mode with richer illustrated sky and distant skyline; does NOT render the 3D shader.
- `tests/art-rendering-scene.test.js`, `tests/renderer-v09.test.js`: real assets, character material attributes, foliage pools, delivery hand alignment, crate effects, shader patch contract, post pass sizing/fallback, bigger camera envelope.

## Director feedback acceptance matrix

Percentages below are engineering-review estimates, not an external art director approval. Weights preserved from the preceding scorecard. All 15 categories are addressed in source; approval requires actual visual/device evidence. 

| Gate | Weight | v08 | v09 estimate | Evidence / remaining condition |
|---|---:|---:|---:|---|
| Consistent premium cartoon art | 11 | 25 | 65 | Original hybrid PBR shader + coherent art kit; real GPU art review |
| Recognizable distinct neighborhoods | 7 | 50 | 80 | Six districts with street kits and two skyline layers; screenshot review |
| Premium hero and cycle | 10 | 25 | 75 | New authored hero, 19-bone rig, roadster detailing; close-up approval |
| Lighting and material quality | 10 | 25 | 80 | Material functions, PMREM, directional/rim, PCF, AO, bloom, grading, fog; GPU QA |
| Limited perceptible repetition | 6 | 50 | 70 | varied architecture, foliage and props; repeated-tile review |
| Full rider/body safe frame | 8 | 75 | 90 | projection test, enlarged v09 body/throw bound; real device capture |
| Blended motion | 9 | 50 | 80 | additional keyed clips + existing grip/pedal/cast/animal animation; visual foot contact QA |
| Paper delivery feedback | 7 | 75 | 90 | exact grip, flight, diminishing cargo, target wave and FX; timing capture |
| Hazard warning | 6 | 75 | 90 | existing conservative time-based yellow marker and HUD; user/device validation |
| NPC and vehicle quality | 6 | 50 | 70 | authored cast, material separation, detailed vehicle models and moving wheels; new NPC sculpt/clip refinements |
| Sustained 60 fps | 6 | 25 | 35 | instancing, batching, LOD, adaptive tiers, fixed simulation; device profiling required |
| No spawn/load artifacts | 4 | 25 | 50 | distance LOD, idle prewarm; long-run seamless capture required |
| Fullscreen and safe-area | 3 | 50 | 65 | prior manifest, fullscreen and CSS safe-area; device QA |
| Touch/swipe controls | 4 | 75 | 85 | prior controls and assistant path; physical device QA |
| Memory and thermal | 3 | 0 | 25 | bounded tiles, shared instance buffers, geometry disposal and allocation diagnostics; physical profiling required |

Weighted source-readiness estimate = 72.95/100 (rounded 73%); calculate again after target-device verification. Not a 73% visual similarity rating.

## Remaining release gates
- [ ] Run actual WebGL 2 on real Android/iOS/desktop GPUs; inspect driver shader compilation, shadows, color grade, depth AO and bloom; approve visual style with the art director.
- [ ] Capture a complete 30–60 second scenario at 390x844 plus landscape, verify actual silhouette, gaze, pedal/hand contact, throw, NPC animation, cow and dog gait, all six districts, warning icons, streamed tile and LOD transitions.
- [ ] Profile sustained 60 FPS / 16.67 ms frame budget, P95, draw and triangle counts, GPU/CPU memory, battery / thermal over extended play.
- [ ] Physically test touch/safe areas/fullscreen/standalone on target phones. Full offline PWA is not included.
- [ ] Review remaining NPC meshes, manual texture painting, cloth/fur materials and bespoke authored reactions; GLB mesh/texture compression remains open (Blender Draco binary unavailable).
- [ ] Final art lead and production/signoff at 100%. Do not claim equivalence to a commercial title or visual acceptance from implementation alone.

## Run
`cd game && npm ci && npm test && npm run build && npm run dev`. Settings includes performance diagnostics and high/auto/low tiers.
