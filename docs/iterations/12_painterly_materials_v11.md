# v0.11.0 — Painterly material and lighting refinement

**Baseline:** v0.10 art-director refinement, GitHub commit `de52195d5517cf28a261000a443855ed40518fe7`.  
**Scope:** art only. The engine-independent gameplay rules, collision dimensions, score, progression, controls, original wordmark and audio are unchanged. No live deployment was overwritten.

## Art direction

Original stylized Indian town runner: warm sun against cool turquoise ambient fill, readable strong silhouettes, soft painterly colour masses, restrained material relief, and character-friendly eyes. The goal is comparable care to polished stylized commercial games, not reproduction of any reference game's assets.

## Shipped changes and evidence

| ID | Visual task | Implementation / verification |
|---|---|---|
| M01 | Explicit character material masks | Original courier, zebu and dog GLBs contain an authored per-vertex `_finish_id` attribute. The runtime prefers this to colour/height inference. Cloth, skin, glossy eye surfaces, hair/fur, rubber/hooves, metal, paint and ceramic/horn regions are distinguished as appropriate. Loader test checks every authored ID against the runtime surface profile and the manifest. |
| M02 | Material texture library | 15 distinct original, periodic surface finishes in one 256×256 RGBA data atlas; 256 KiB uncompressed. The 4 channels store painted value, roughness variation, height/relief, wear. Padded cells avoid atlas neighbour bleed. Deterministic, no third-party asset. |
| M03 | Painterly base value | Restrained material-specific pigment pooling, woven fabric, timber strokes, plaster flecks, hair clumps, clay throwing marks, rubbed rubber, paper fibers and water ripples. Tri-planar rest-space mapping adheres to moving skinned and instanced objects. Detail fades with projected footprint. |
| M04 | Roughness and material separation | Physical roughness/metalness remain per vertex, plus surface-specific roughness modulation and derivative microrelief (less on skin; no height effect on glass). Enamel/stone wear mixes warm dusty pigment; metal, glass, cloth and hair have differentiated finish. |
| M05 | Light and shade | Rebalanced warm key, cool hemisphere, warm ground bounce, brighter cool rim; restrained fabric/fur wrap sheen and warm grazing highlights for enamel, metal, and stone. Earlier fog, HDR bloom and grade pipeline remains. |
| M06 | Selectively authored AO | Explicit mesh cavity values for arches, glass recesses, shop interiors, doorway timber and cornice undersides. Cavity survives batching; ground-contact gradient remains even when optional screen-space AO is disabled. Test checks darkened inset and adjacent unaffected wood profile. Not a baked raytraced AO map for each wall. |
| M07 | Architectural bevels | Rounded window trims/shutters, explicit stone/wood/glass finishes, undersill/cornice depth. Existing foliage intersection tests preserved. |
| M08 | Obstacle silhouettes | Lathed cone and matching reflective band, more distinct cast-iron manhole/radial bolts, irregular puddle lip, rounded metal gate posts and slatted wood crate with nails. Original collision dimensions/rules preserved. |
| M09 | Animated character continuity | Existing courier 19-bone/14-action rig, dog/cow 18-bone rigs and locomotion clips retained. Integration scene now uses v11 assets. Existing gait, delivery, rider grip, framing and collision tests pass. |
| M10 | Shader compilation | Real Three.js WebGLProgram shader sources expanded using the actual renderer library, compiled and linked as five representative GLSL ES 3.0 variants on Mesa llvmpipe OpenGL ES 3.2: architecture, skinned courier, instanced foliage, glass and water. This is a software compile/link smoke test, not browser raster or real mobile performance evidence. |
| M11 | Surface swatch artifact | [Surface finish contact sheet](../../media/art-review/v11/01_surface_finish_atlas.png): exact texture channel previews with illustrative shaded swatches, explicitly not gameplay capture. Source generator is included. |

## QA

- `cd game && npm ci && npm test && npm run build`: 53 tests pass; production build passes.
- `node tools/material-authoring/export-shaders.mjs /tmp/khabarwala-shaders && python tools/material-authoring/egl_compile.py /tmp/khabarwala-shaders`: all five camera/material variants compile and link.
- Three v11 GLBs have authored mask metadata, correct rig/clip counts and unchanged triangle counts relative to v09 courier/v10 animals. Rebuild using:
  `blender -b --python tools/character-authoring/build_cast_v06.py -- game/assets/characters/v11 --art11 --only courier,dog,cow`.
- Original game rule file `game/src/core.js` is byte-identical to baseline. No new copyrighted reference-game assets.

## Remaining release checks

- Additional background NPC masks remain inferred; individually authored finish masks across the rest of the cast still pending.
- Full production 2K/4K hand-painted and baked texture maps for unique hero assets, custom sculpted replacement for every remaining prop, artist-reviewed per-building AO/lightmaps, and detailed facial animation are not complete.
- Confirm full WebGL raster rendering in the game, compare identical camera frames with v0.10 and target visual references, inspect material separation, real silhouette readability and animation at speed. Avoid declaring AAA quality from source or offline swatches.
- Actual Android sustained 60 FPS / frame-time, thermal, quality transitions, and performance on multiple hardware tiers remain release gates. The large original reference video was not accessible. The Canvas fallback intentionally does not represent the full render pipeline.

The [full 56-point checklist](11_visual_refinement_v10.md) remains the acceptance baseline. The v11 tasks above advance the material, lighting, silhouette and shader criteria; no complete visual-acceptance percentage is assigned without actual new gameplay footage.
