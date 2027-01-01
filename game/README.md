# खबरवाला · Khabarwala — Three.js v0.16.0

An original, browser-based newspaper courier game. This is the visual refinement prototype iteration, not a finished release.

## Run locally

Use Node.js 22.12+ (validated with Node.js 24.24.0). From the repository root:

```sh
cd game
npm ci
npm run dev
```

Open the local URL printed by Vite (normally http://127.0.0.1:5173). For phone testing on a trusted local Wi-Fi network, run `npm run dev -- --host 0.0.0.0` and open the computer's local IP and printed port on the phone.

```sh
npm test
npm run build
npm run preview
```

The build output is `game/dist/`; deploy that directory to a static web server. No account or backend is required. WebGL 2 is recommended for the full 3D experience. Canvas compatibility mode starts automatically where WebGL is unavailable.

## Controls

- Start: click/tap Play, or press Enter, Space or Tab when Play has focus.
- Left / Right: tap the steering buttons or use A/D or the left/right arrows. The bike rides automatically.
- Deliver: tap the nearby red timed icon above the actual recipient on the correct side; Space selects that same visible recipient. Score is credited on arrival.
- Escape / Pause: freeze the route and timer; resume with one action. Losing browser focus pauses the game.
- Settings: audio mute, reduced motion, graphics resolution and optional FPS readout.

## Implemented

One original Dilli Bazaar shift; six newspaper delivery stops; three lanes; a 180-second timer; missed deliveries reappear on the next lap. Hard obstacles include open manholes, carts, gates, oncoming tuk-tuks and scooters. Hard contacts initiate a 2.4-second fall/recovery; cones and puddles initiate a 1.65-second stumble/recovery. Animals trigger non-contact emergency braking. A pedestrian crossing automatically waits and resumes. Three stability pips, safe recovery, combo/precision/priority points, completion and time bonuses, named medals, separate base/medal XP, coins, instant replay and local progress.

The scene uses original rounded, batched street, bicycle and shop geometry plus exported skinned GLB characters; the v07 renderer follows a real arc-length horizontal route with curved curbs, sidewalks and lane markings. Original project wordmark, licensed bundled fonts and previously generated original ride soundtrack/fanfare are reused. No third-party game assets.

## v0.7 — Morning Route

- `src/v07/`: arc-length route, modular four-district streets, original vehicles, six differentiated stalls, shaded materials, roadster with wheel/crank movement and diminishing paper bundles, red target pins, visible throw arc, animated vendor/crossing characters, animal gaits and safe reactions, crate-break debris.
- `assets/characters/v06/courier.glb`: newly authored weighted khaki courier, Nehru cap and moustache; the remaining 14 v05 GLBs retain real bones and pose clips.
- `src/v07/compat.js`: illustrative Canvas fallback sharing core gameplay; does not represent full 3D visual quality.
- 37 passing automated tests including the v07 real GLB scene graph, route geometry and integration; production build passes. GPU rendering and real-device performance still require validation.
- [Iteration report](../docs/iterations/08_studio_rebuild_v07.md).

## Architecture and performance

- `src/core.js`: pure game rules and static route data, fixed 60 Hz simulation (no Three.js or DOM dependency).
- `assets/characters/v05/`: independently rigged, weighted GLB models and manifest.
- `src/character-assets.js` and `src/animation/skinned-cast.js`: preload, clone and blend skeletal assets, constrain courier hand/foot contacts.
- `src/characters.js`: original vehicles, props and legacy procedural constraint anchors.
- `src/animation/motion.js`: joint pose controllers, four-beat/trot gait, pedal IK and motion blending.
- `src/scene.js`: Three.js WebGL 2 rendering, curved render-space horizon, procedural instanced batches, baked vertex-colored static geometry, bounded recycled street chunks, no dynamic shadows and adaptive render resolution.
- `src/main.js`: application state, keyboard/touch edges, HUD, audio, storage and frame scheduling.
- `src/style.css`: responsive portrait/landscape UI and reduced motion rules.
- `tests/core.test.js`: unit and full six-stop simulation tests.
- `tests/arcade.test.js`: arcade encounter, geometry and render-adapter tests.
- `tests/motion.test.js`: joint poses, hand-attached props, pedal IK, distinct animal gaits and cargo regressions.

Target 60 FPS on capable mobile and desktop devices. The optional HUD FPS counter and read-only `window.__KHABARWALA__.snapshot()` expose frame rate, p95 frame interval, draw calls and triangles for manual verification. Rendering performance has not been measured on real devices; this is a target, not a guarantee. The v07 design uses an original winding road with four thematic districts, one fixed six-stop contract, provisional medal thresholds and a six-paper cargo model. True-device GPU profiling, final custom sculpt and retopology for supporting assets, refined textures, extended routes and studio-grade animation acting remain outstanding.

## QA status

- Previous v05 automated suite: 34 passing tests, including collision recovery, pause, scoring, timeout, duplicate-reward protection, complete hazard-free routes in both manual and assisted modes.
- Production build: passes; Vite reports a >500 kB minified JS chunk (about 191 kB gzip).
- Browser compatibility-mode acceptance and real-device WebGL profiling are separate: the cloud browser cannot create a WebGL context. See the v07 iteration report.

Manual acceptance matrix: desktop Chrome/Edge at 1280×720; desktop Firefox/Safari where available; Android Chrome and iOS Safari at portrait and landscape sizes. Verify one-click/Tab start, touch/keyboard steering, delivery windows, manhole contact, pause on blur, full-shift completion/replay, sound/mute, assist, reduced motion, fresh/reloaded local storage, and FPS/p95 frame interval/quality response. Record device/browser/resolution/average and p95 frame time before claiming 60 FPS.

## v0.2 — Bazaar Rush

- Cruise increased to 8.2–9.0 m/s (approximately 30–32 km/h); automatic delivery/crossing slowdowns and lane controls preserved.
- Original rounded character meshes: courier and six named customer archetypes, pooled sidewalk residents and animated crossing pedestrians.
- Oncoming tuk-tuks, helmeted scooters, stray dogs, cows and goats. The deterministic encounter model moves each actor toward the rider in proportion to route progress, so camera-space positions and collision windows agree. They stop during the automatic pedestrian wait. Animal encounters trigger emergency braking and an avoidance reaction, without depicting harm.
- A successful delivery generates an arm throw and a visible folded-paper projectile following a target-relative arc. The score commits immediately; assist and reduced-motion settings remain supported, and replay never waits on animation. Portrait framing follows the active delivery side to keep the customer and throw visible.
- 25 automated tests, including Three.js geometry/scene construction and per-frame updates using a renderer stub (not a GPU benchmark). Device WebGL performance/60 FPS requires live testing.

## v0.3 — Indian bazaar character revision

- Reference: [iteration 02 character concept sheet](../media/concept-art/iteration-02-refined-3d/01_character_concept_lineup.png). The archive preserves earlier concepts and the v0.2 mesh render.
- Courier has a cream shirt, red scarf, brown newspaper satchel and cream protective helmet (retaining the GDD's helmet requirement).
- Chai seller and two flower merchants wear white banyans, checked lungis, sandals and distinct kettle/marigold props; the kirana shopkeeper has a collared shirt, moustache, glasses and a broader silhouette.
- Auto-rickshaw now has a rounded green body, yellow roof, open-sided cabin, framed windscreen aperture, distinct driver, front fender and twin headlights. Scooter fairing is rounded and blue. Dog and cow silhouettes refined; goat and chef removed.
- Sixth stop is a second flower merchant (Marigold stall). A stray dog replaces the goat encounter. Six-stop route, priorities, scoring, traffic cadence and throw animation remain intact.
- 26 automated tests. Actual runtime geometry is still a procedural approximation, not sculpted concept-quality production art. Real browser and device profiling remain pending.

## v0.4 — Bazaar in Motion

- Faster 10.6–12.2 m/s (38–44 km/h) cruise, longer auto-deceleration lead, same scoring and control inputs.
- Jointed animated citizen rigs, independent vendor tasks and hand-owned props; stable sidewalk patrols and visible contextual stalls.
- Improved cow and dog shapes, four-beat walk and diagonal trot with head/tail motion.
- Khaki courier; Indian utility roadster-inspired cycle with spokes, fenders, enclosed chain guard, working pedals and rear newspaper stack. Six visible papers are depleted on accepted throws; the player HUD shows remaining cargo.
- Reach, raise, release, fly, and follow-through animation. Bright daytime sky and colorful buildings/awnings.
- [Review and QA limitations](../docs/iterations/04_motion_and_color_review.md); [runtime art diagnostics](../media/concept-art/iteration-04-motion-and-color/README.md).

### Offline edition

```sh
npm run build
node scripts/package-offline.mjs /path/to/Khabarwala_v0.5_Offline_Playable.html
```

The single HTML embeds fonts, original game audio, wordmark, and the 15 skinned GLBs, and complete compiled JS/CSS. Open it locally in a WebGL 2-capable browser. The authorized game and assets may be published to the canonical repository.

## v0.5 — Indian skinned cast

- 15 original weighted character meshes, 74 embedded animation clips: postal-inspired khaki courier, six named merchants/customers, four pedestrians, dog, cow and two traffic drivers.
- Marigold aunty has a fuller body shape, bright sari, large red bindi, gold jewelry and a basket with flower garland. Chai and flower sellers retain banyans, lungis and role-specific props.
- Courier Ride and ThrowL/ThrowR blend with exact hand/pedal constraints; independent vendor Work, Wave and Idle poses and walk loops. Dog Trot and cow Walk. All model clones have their own skeletons.
- Build ships the same GLBs used by the rigged lineup renders. No external asset downloads.
- See [iteration 05](../docs/iterations/05_skinned_indian_cast.md) and [actual GLB previews](../media/concept-art/iteration-05-skinned-cast/README.md).

## v0.10 — visual-only art refinement

New original dog and zebu meshes and grounded gaits; new three-wheel rickshaw silhouette; building-aware foliage; less intrusive HUD; adaptive rendering. The game engine rules remain unchanged. See the [complete 56-item audit](../docs/iterations/11_visual_refinement_v10.md), [CSV checklist](../docs/iterations/11_visual_acceptance_v10.csv), and [runtime asset studio render](../media/art-review/v10/01_runtime_animal_lineup.png). This is an engineering iteration, not a certified AAA release.

## v0.11 — painterly material and lighting refinement

Three authored semantic material-masked GLBs, 15 periodic RGBA finish cells, triplanar painted breakup/roughness/height/wear, architectural cavities, refined warm/cool lighting and more detailed obstacle geometry. [Implementation and remaining QA gates](../docs/iterations/12_painterly_materials_v11.md) · [Exact atlas channel swatches](../media/art-review/v11/01_surface_finish_atlas.png). Original gameplay remains unchanged.

## v0.12 — purpose-built courier paint and custom prop pass

Unique 2K courier UV paint and 1K packed finish, whole-cast explicit semantic masks, refined vehicle/market prop geometry and lower flower/cart geometry budget. [Implementation & QA](../docs/iterations/13_hero_finish_props_v12.md) · [Textured studio render](../media/art-review/v12/02_courier_textured_studio.jpg).

## v0.13 — Living Streets

Re-authored Indian dog and bovine, lateral dog crossing and stationary grazing cow sharing the collision pose, linked roadster steering and rigid rider hand/foot contact, lane-change speed tradeoff, first-route difficulty stages, delivery precision and clean-line scoring. [Issue-by-issue art and gameplay audit](../docs/iterations/14_living_streets_v13.md).


## v0.14 — Recipient & Recovery

- Blue target bounds follow the projected recipient; a click on empty roadway never throws. Auto-deliver and the generic Deliver button are removed from the live UI.
- Paper pick-up, release and arrival use fixed simulation time. A collision before release saves the paper; after release the successful delivery is still credited.
- Rigged courier fall/down/get-up/lift/remount poses blend to the hand/pedal contact pose. Steering and forward movement lock during recovery; acceleration resumes after remount.
- Mounted hero assembly is uniformly 83% of prior size, wheel spin uses the scaled radius; pedestrians use role-specific adult height targets.
- Per-delivery original project fanfare, recipient acknowledgement and controlled celebration. See [iteration checklist](../docs/iterations/15_recipient_recovery_v14.md).

## v0.15 update

Select Dilli Bazaar or Pink City before Play. Settings: Day, Night, Auto Cycle. Red recipient countdown 2.6s; steer to the correct side and tap the person, without delivery slowdown. See [iteration 16](../docs/iterations/16_pink_city_v15.md).

## v0.16 — Pink City identity and crash restart

Choose the city, watch its arrival loader, then Play. All twelve human roles remap to Rajasthan on Pink City; the scene uses city-specific stall props, rose sky and mauve night lighting. The camel is now a continuous sculpt with 19 bones, embroidered saddle and distance-sampled pacing gait. Near-only red marker (15–24 m, 2.6 s maximum). Actual obstacle impact scatters all remaining newspapers, locks controls through a 3.35-second fall/recovery, then restarts the same route from zero with full cargo. Animal emergency braking remains nonfatal. [Implementation and QA](../docs/iterations/17_pink_city_polish_v16.md).
