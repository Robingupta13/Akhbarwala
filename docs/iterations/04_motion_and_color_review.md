# Iteration 04 — Bazaar in Motion

**31 December 2026 · Three.js prototype v0.4.0**

## Review: character and movement readability

The available 48-second mobile concept video is an illustrated, scripted concept, not recorded runtime footage. The earlier v0.3 actual-mesh lineup, source review and owner playtest feedback are the evidence for the baseline. The scores below are a subjective production-quality rubric, not a measured current browser playtest. The professional stylized mobile-runner benchmark (e.g. Subway Surfers) is normalized to 5; no existing assets, UI or characters are copied.

| Dimension | v0.3 baseline /5 | v0.4 provisional /5 | Benchmark /5 |
| --- | ---: | ---: | ---: |
| Human character design and silhouette | 2.0 | 3.0 | 5 |
| Animal recognition | 2.0 | 3.5 | 5 |
| Character movement and gestures | 1.5 | 3.0 | 5 |
| Bicycle and newspaper presentation | 2.0 | 3.5 | 5 |
| Cheerful color and contrast | 2.5 | 3.5 | 5 |
| Gameplay tempo | 2.5 | 3.5 | 5 |

## Implemented changes

- Cruise 10.6–12.2 m/s (~38–44 km/h), up from 8.2–9.0 m/s; extend delivery slowdown lead to 16 m. Preserve six stops, 180 s shift, lane easing, crossing pause, delivery speed caps and score model.
- Separate articulated human shoulders, elbows, wrists, hips, knees and feet; coordinated arm/leg cycles, body sway and head movement. Vendor hands own props: chai seller lifts kettle and cup, flower merchants adjust garlands, news vendor handles paper; greeting arm blends on successful delivery.
- Sidewalk actors retain stable world-tile identities instead of shifting position every tile rebuild. Moving residents patrol their own blocks; vendors remain at work. Sidewalk actors beyond the near/mid view are culled to reduce render work.
- Dog and cow have distinct proportions, ears/horns, muzzle, coat markings, paws/hooves, independent heads and tails. Dog uses diagonal trot; cow uses four-beat gait. Safe yield remains nonviolent. Add a second cow encounter; no goat added.
- Classic Indian roadster-inspired utility bicycle: dark green enamel, spoke wheels, mudguards, twin top tube, chain cover, handlebar, saddle, lamp, reflector and rear rack. Khaki delivery uniform, helmet retained for design safety. No brand logo copied.
- Pedals and crank are live visual components, leg positions computed from pedal locations using two-bone IK; wheels roll in travel direction. Six visible newspapers, invalid throws do not consume cargo. Successful handoff: reach to rack, lift, release from hand, ballistic arc, follow-through, and customer reaction. The HUD reports remaining papers.
- Cheerful bright daytime palette, sky blue/peach horizon, colorful painted facades, striped awnings, greener foliage and slate road contrast. Chai, flower, grocery and paper counters support visual identification; canopies raised above vendor faces.
- Actual runtime geometry diagnostics exported to offline studio/camera renders. These are not gameplay screenshots and cannot demonstrate framerate.

## Validation

30 tests pass, including both full-shift manual/assist routes, stepped traffic collision, cargo counting, replay, pedal anchoring, 2-bone geometry, citizen hand attachments, stable pooling, dog trot and cow gait, and reduced-motion state. Vite production build and self-contained HTML package pass. Chromium executable target is absent in the environment; a live WebGL browser session, visual flow across multiple frames, keyboard/touch acceptance on a device and 60 FPS remain unverified. Dynamic joint geometry increases draw calls; profile mobile performance before claiming a target frame rate.

## Remaining quality gap

Current characters are still procedural assembled rigs, not production-grade subdivided skinned meshes. The next art milestone should use original sculpted and retopologized meshes, continuous joint deformation, custom rig/animation clips (walk, run, pour, handover, idle, bicycle mount/brake), UV mapped clothing and face texture details, distinctive body proportions, and targeted close-camera/mobile-size readability QA. Add actual browser-captured footage and device telemetry. Do not interpret a visual rating or studio render as evidence of production-quality animation.
