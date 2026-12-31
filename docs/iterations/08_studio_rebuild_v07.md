# Iteration 08 — v0.7.0 Morning Route studio rebuild
Date: 1 January 2027. Original art direction, using only general visual principles from the supplied quality benchmark. No reconstruction of its levels, UI, characters or vehicle assets.

## Implementation
| Area | Working implementation |
|---|---|
| Main courier | New original v06 weighted GLB: post-inspired khaki shirt/trousers, Nehru cap, moustache, facial anatomy and independently authored meshes; 17 joints, eight clips. |
| NPCs | 14 other previously authored GLBs with costumes, role props, independent animation clips and skeletons. White banyan/lungi chai and phool sellers; full-figured sari marigold seller with bindi. |
| Road and districts | True integrated arc-length continuous horizontal winding curve, curb/sidewalk/lane geometry, marketplace, banyan avenue, civic and indigo neighborhoods, depth-separated skyline and warm haze. |
| Props and vehicles | Six distinct vendor cart/stall profiles, open-cabin green/yellow auto-rickshaw and driver, scooters and helmeted drivers, manholes, cones, crates, puddles and gates. Rounded original mesh components and batched painted material variations. |
| Bike and delivery | Utility roadster frame, spoked rolling wheels, working pedals, chain guard, fenders, rear rack, six bundled newspapers. Skeletal contact targets, grab/reach/release/follow-through, airborne paper, decreasing cargo, glowing delivery lane and red marker, vendor response. |
| Movement/effects | Distance-coupled dog trot and cow walk, changing traffic-relative speed, pedestrian crossing, animated worker movements, safe animal avoidance, debris on crate impact, celebration effects and original audio. |
| Accessibility | Mobile controls, keyboard, assist, reduced motion, pause, mute, quality selector, frame-rate display; Canvas 2D fallback for browsers without WebGL 2. |
| Technical | Three.js; separate pure 60 Hz core. Geometry batching, recycled modules, textured roads, adaptive resolution, no full dynamic shadows in Auto/Low, High optional. |

## Validation
- 37 passing Node tests including deterministic six-stop completion, game state and rewards, actual 15 weighted GLB assets, new courier, curve continuity, scene assembly with a renderer stub, paper and crate effects.
- Vite production build passes. The preview cloud browser cannot create WebGL 2; it uses the separate Canvas compatibility renderer. Browser acceptance passed: Play, left steering, manual newspaper throw, +100 points, delivery 1/6, cargo 5 papers and Pause. Full GPU render, 60 FPS on physical mobile hardware, and art target matching remain unverified.
- The four v07 concept boards express the target, not screenshots of the actual game. The present build is a playable art/engineering alpha; character and environment assets are not yet a complete studio sculpt, UV-bake, material and professionally animated production set.
- Keep GLB and editable art sources versioned; do not stage caches, credentials, generated local output or unrelated references.
