# Iteration 05 — Indian skinned cast

31 December 2026 · v0.5.0 · original game assets

## Art direction

The courier now wears khaki trousers and shirt with red postal-inspired shoulder strap and trim, protective helmet, red satchel, and a fictional insignia (not an official India Post logo). Marigold aunty deliberately has a fuller silhouette, a teal sari with pink blouse, golden jewelry, a prominent red bindi, basket and garland. Distinct attire, hair, faces, silhouettes and handheld props make the remaining Indian bazaar characters easier to recognize. The previous concepts remain archived.

## Asset pipeline

- 13 human and 2 animal character GLBs, all skinned; each has geometry, vertex colors, joint hierarchy, weights and embedded animation clips. The animal skeletons are quadruped-specific. Traffic drivers also have their own rigs.
- Custom DCC-authored contour surfaces and blended skin weighting replace the old runtime-assembled character geometry. Original pose-to-pose keyframes authored in Blender via the source script; 74 clips. Actual assets load before play.
- Main courier: Ride, ThrowL, ThrowR, Idle, Walk, Work, WaveL/R. Merchants/pedestrians: Idle, Walk, Work, WaveL/R, with role-specific prop motion. Auto and scooter: Drive. Animals: separate walk/trot and idle.
- The game maps clip timing to gameplay animation states, maintains independent skeletal clones, and constrains wrist and foot joints to existing paper-release and bicycle-pedal anchor positions. Cargo decrease, route and scoring rules are unchanged.

## Reproducibility

Runtime assets: `game/assets/characters/v05/`. Editable rig/action collection: `art-source/characters/v05/`. Character creation and animation authoring source: `tools/character-authoring/build_cast.py`. Lineup studio render: `tools/character-authoring/render_cast.py`. Master assembly: `tools/character-authoring/make_master.py`.

See the authoring script header for the generation command. Regenerate all 15 models together to rebuild the manifest. The Blender master has each role in its own collection with its animation strips muted initially for editing; unmute your chosen action track to preview it.

## Test evidence and limits

- 34 automated tests pass including imported glTF skin deformation, independent clones, paper-release, pedal contacts, driver integration, and prior full-route/scoring tests.
- Vite production build passes; offline pack verifies 21 embedded assets.
- Actual model renders are supplied in the art archive; the delivery diagnostic is an offline render of the game scene geometry/camera, not browser-rendered gameplay.
- No launchable Chromium here; live playtest and mobile GPU 60 FPS measurement remain unverified. Skinning increases asset payload, mesh triangles, initialization cost. The scripted custom sculptures and keyed clips are a genuine intermediate DCC/rig pipeline, not a claim that a professional human artist manually sculpted or finished them. Shared facial style, cloth transitions, facial expressions, materials, groom, hand articulation, animation anticipation and polish still need studio work.
- Private repo and local Git history only; do not publish without authorization.
