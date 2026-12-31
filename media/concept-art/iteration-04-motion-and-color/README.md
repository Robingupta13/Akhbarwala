# Iteration 04 — Bazaar in Motion

Both images are generated from original runtime geometry, not concept art or screenshots from a live browser:

1. [01_runtime_mesh_lineup.png](01_runtime_mesh_lineup.png) — actual posed character, bicycle, auto-rickshaw, scooter, dog and cow meshes; offline studio light and composition.
2. [02_delivery_camera_diagnostic.png](02_delivery_camera_diagnostic.png) — scene camera and character pose at the first delivery, visual horizon curvature and actual scene instance colors exported from the Three.js runtime into an offline renderer. Blender lighting and background differ from the WebGL output; HUD is omitted.

The assets show the prototype art fidelity only, not actual frame rate or smoothness. See [QA review](../../../docs/iterations/04_motion_and_color_review.md).

## Reproduction

From the repository root, after `npm ci` in `game`:

```sh
cd game
node scripts/export-character-lineup.mjs /tmp/lineup.glb
node scripts/export-gameplay-frame.mjs /tmp/delivery.glb delivery
cd ..
blender -b -P tools/art-qa/render_lineup.py -- /tmp/lineup.glb "$PWD/media/concept-art/iteration-04-motion-and-color/01_runtime_mesh_lineup.png"
blender -b -P tools/art-qa/render_gameplay_frame.py -- /tmp/delivery.glb "$PWD/media/concept-art/iteration-04-motion-and-color/02_delivery_camera_diagnostic.png"
```
