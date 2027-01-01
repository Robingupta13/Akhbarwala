# Iteration 09 — v0.8 production-polish response

This version translates the private gameplay-art review into a public-safe engineering action log. No private recordings, screenshots or shared-review URL are committed. The earlier v0.7 implementation remains in its own folder; the v0.8 renderer is active. This is a vertical-slice candidate, not an AAA release certification.

## Art-direction target

Original cheerful Indian street-delivery game: warm sunshine, cool turquoise sky, localized colorful shop fronts, readable slate road, saturated fruit/flowers, khaki newspaper courier on a dark-green roadster, red delivery pins and yellow hazard indicators. Preserve the existing six-stop scoring loop and authored, skinned original models rather than copying another game's assets or HUD. 

## Feedback traceability
| Review requirement | v0.8 change | Validation / remaining gap |
| --- | --- | --- |
| Rider clipped on lane changes; camera horizon/framing | Dedicated screen-space FollowCamera, damped position/side and speed FOV; conservative full-body/throw envelope, reduced-motion and directional recovery impulse | Automated stress projection across seven aspect ratios, both motion modes; real mobile GPU visual review pending |
| Late hazard warnings | Relative-time collider-edge hazard cue at 3.25s conservative max cruise; prominent world markers and HUD time; threats distinguished by lateral distance | Deterministic warning regression test for every hazard; user can switch lanes before contact |
| Courier / cycle identity, rigid movement | Existing original v06 khaki authored GLB retained; rotational front wheel/handlebar, acceleration/body shift, bank based on lateral velocity, grip and pedal constraints, reducing newspaper load | Existing skinned rig and actual scene-graph tests; new hand-authored DCC cloth and facial clip pass still needed |
| Throw feedback | Pickup/windup/release/follow-through clip, rotating ballistically arcing paper, trail, scheduled target spark burst and recipient wave; final result delayed for last throw | Tests check in-hand position before release and completion; capture visual timing on actual device |
| Repetitive streets, excessive sameness | Bazaar, residential colony, park, heritage chowk, temple courtyard, modern market; varying masses, colors and rooflines; gates, steps, shutters, windows, shop awnings, balconies, water tanks, cloth washing, bus shelters, kiosks, signage and overhead cables | Six IDs and grade continuity test; visual direction is stylized modular architecture, not a commissioned sculpted environment kit |
| Vegetation | Five forms (banyan, pink bloom, neem, palm, broad mango), irregular placement, planters and park fences | Distinct model shapes; authored foliage motion, full botanical variety and shader wind remain next pass |
| Road / curves | Shared arc-length horizontal spline and grade function, raised sidewalk, vertically faced curb, pavement seams, repaired asphalt and drains; zebra crossing grade aligned | Unit tests verify grade and exact seam coordinates; multi-device review for visible seams |
| Lighting/materials | Warm directional sun, cool hemisphere, haze, procedural sky cloud field, painted vertex AO gradient; roughness-aware water and vehicle finishes | Base renderer supports quality-gated sun shadow; true environment reflection / baked AO atlas and custom production shading remain |
| Vehicles / animals / collision | Earlier separately authored dog, cow and vendor rigs; travel-driven gait, corrected animal scale, driver clips and spinning wheels, suspension movement; safe crossing extended to 3.5s with pre-brake; irregular puddle and inset manhole; cart/crate debris, falloff impulse, water splash particles | Core and real GLB scene tests; detailed authored collision/recovery, fur and physical water remain |
| Reward / feel | Target-side gold particle burst, paper flight trail, animated score/combo, vehicle-only near miss +15, pooled directional impact/brake dust, non-violent animal yield | Near miss once per hazard tested; terrain-dependent splash and extra bespoke celebration clips remain |
| UI and mobile | Existing cream/teal newspaper ticket heritage; district display, time-to-hazard, more compact informational hierarchy, optional diagnostics; swipe/tap steering, configurable left-handed controls and large buttons, fullscreen control, standalone manifest, reduced motion | Browser compatibility path tested locally; installable full offline PWA and touch-device validation remain |
| Runtime efficiency | Per-tile world mesh batching, near/far street proxy detail, pooled particles, shared materials, adaptive render resolution, fixed-step simulation, quality-controlled shadows | Tests and production build pass; Vite reports ~800 KB minified JS. Real mobile/desktop WebGL timing, GPU memory, thermal profiling, glTF mesh compression, KTX2 atlases, instancing and baked lightmaps not certified |
| Capture / acceptance | Retain prior stable branch; new source, docs, test cases and private deployed build. All review categories have explicit status. | No new AAA score claimed without actual screen capture on target devices; release checklist below remains a gate |

## Release gates (not claims)
- [x] Six district themes and continuously curved/graded route.
- [x] Deterministic 60 Hz simulation; actual GLB rig integration and constraints.
- [x] Full-body conservative camera projection stress test.
- [x] Hazard warning, crossing timing and vehicle near-miss regression coverage.
- [x] Browser build and modular source structure.
- [ ] Art lead visual signoff on all six neighborhoods and all hero/animal closeups.
- [ ] Record 30–60 sec actual WebGL gameplay on mid-range Android and iOS, inspect every lane transition and delivery.
- [ ] Verify 60 FPS target / 16.67 ms frame budget, P95, draw-call target, texture allocation, thermal performance and LOD transitions. 
- [ ] Device QA for multi-touch, safe area, fullscreen and reduced motion.
- [ ] Author remaining premium DCC animation/texture assets, compress geometry/texture atlases and implement offline install/cache if desired.

## How to run and verify
`cd game && npm ci && npm test && npm run build && npm run dev`
Use Settings to enable developer diagnostics; hardware-dependent FPS is not a guaranteed claim.
