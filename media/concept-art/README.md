# Khabarwala — visual iteration archive

Original concept images supplied in project conversation, preserved as PNGs. These are visual references, not runtime assets or screenshots (except the labeled v0.2 mesh render). No existing game's character assets are included.

| Iteration | File | Purpose |
| --- | --- | --- |
| 01 — v0.2/exploration | [v0.2 runtime mesh lineup](iteration-01-exploration/00_v02_runtime_mesh_lineup.png) | Previous procedural-model render; baseline before revisions |
| 01 — exploration | [Character lineup poster](iteration-01-exploration/01_character_lineup_poster.png) | Early Indian cast exploration |
| 01 — exploration | [Street Delivery Dash](iteration-01-exploration/02_street_delivery_dash.png) | Gameplay composition and art mood reference; not a playable screenshot |
| 02 — refined 3D | [Character concept lineup](iteration-02-refined-3d/01_character_concept_lineup.png) | Latest user-selected direction for v0.3: smooth, expressive Indian cartoon models |

Runtime implementation keeps approved branding, a helmet for the rider, existing controls and six stops. Main visual cues: cream kurta/shirt and red scarf; brown paper satchel; yellow-green auto-rickshaw with open cabin and visible driver; white banyan/checked lungi and kettle at chai stall; checked lungi and marigold garlands for florist; stocky bespectacled kirana shopkeeper; helmeted blue scooter rider; stray dog and cow. Replace goat encounter with a second dog; replace snack chef stop with second flower merchant. The procedural draft approximates the concept, not a high-fidelity rigged sculpt. Final DCC meshes/texture work and performance profiling remain future tasks.

## Iteration 03 — runtime validation

[Procedural v0.3 mesh lineup](iteration-03-runtime-preview/01_runtime_mesh_lineup.png) is rendered from the actual Three.js geometry using an offline studio renderer, not gameplay footage. It provides a comparison against the refined concept sheet. Models remain simplified procedural assets; bespoke sculpted and rigged production models are outstanding.

Reproduce the preview locally using Node.js and Blender (optional; neither is part of the browser runtime):
```sh
cd game
node scripts/export-character-lineup.mjs /tmp/khabarwala-lineup.glb
cd ..
blender -b -P tools/art-qa/render_lineup.py -- /tmp/khabarwala-lineup.glb "$PWD/media/concept-art/iteration-03-runtime-preview/01_runtime_mesh_lineup.png"
```


## Iteration 04 — Bazaar in Motion

[Runtime art diagnostics](iteration-04-motion-and-color/README.md) — animated custom pose rig previews, khaki courier, roadster and distinct animal silhouettes. The current art direction supersedes the v0.3 cream-shirt courier. Earlier images remain archived.

## Iteration 05 — skinned Indian cast

[Actual exported GLB lineup and diagnostics](iteration-05-skinned-cast/README.md). These replace the previous primitive-jointed character path in the playable build; earlier references remain intact.

## Iteration 06 — Art direction proposal (concept-only)

[Four mood explorations, hero and cart sheet, six-shot storyboard, and animal pose reference](iteration-06-art-direction/README.md). These proposed visuals do not reflect changes in the playable version. The corresponding [art review](../../docs/iterations/06_art_direction_review.md) records measured gait playback rates, priorities, design specifications and acceptance gates.
