# v0.10.0 — visual-only art director refinement

**Baseline:** feature/art-rendering-v09, commit 0f14be793cf283b004187649a96b3b7a25cda2a3.  
**Target:** an original Indian town runner with readable rounded forms, warm/cool color hierarchy, expressive animals, clear obstacle silhouettes, and smooth mobile motion, inspired by the production values of Subway Surfers and Crash Bandicoot 4 (not their assets).

## Scope and evidence

- New original authored GLBs replace the active v05 dog and cow. Each has 18 bones and smooth vertex-painted contours; the dog has 18,844 triangles and six clips, the cow 16,900 triangles and five clips. The dog/cow are recognizable, compact animals rather than boxes. Source: `tools/character-authoring/animal_v10.py`.
- The exact runtime assets are shown in [studio render](../../media/art-review/v10/01_runtime_animal_lineup.png). This is an offline Blender render, not a game screenshot. It does not verify the game shader.
- Distance-matched articulated gaits use contact-phase two-link IK sampled into 30 fps animation clips, with independent idle and ear/head/tail motion. Foot-ground datum tests measure ankle tracking rather than every deforming mesh vertex. The game still uses its original encounter speeds, lane rules and safe recovery.
- Auto-rickshaw reauthored as a compact three-wheeler with a curved yellow roof, green lower body, visible driver and rear bench, central front lamp and three separate grounded wheels.
- Vegetation is restricted by building-local bounds, including canopy clearance at neighboring tiles. Non-park shrubs are kept on the curb-side of the pavement instead of full-sized trees inside shops.
- No floating hazard triangles or predictive warning bar. Delivery guidance remains. Material shading bands strengthened, animal surfaces differentiated, adaptive quality drops expensive post effects before resolution, empty foliage pools hidden and shadow traversals reduced.
- Existing rule engine, route/scoring, progression, controls, wordmark and sound unchanged.

## Audit scoring

V = engineering criterion verified by source/asset/automated test (not blanket art approval). P = implemented partially or retained from baseline; requires visual or hardware validation. N = not verified/not done. D = deferred by visual-only scope. Weighted engineering-readiness score uses V=1, P=0.5, N/D=0 with equal items within each category. **Not an AAA-fidelity percentage.** 

**56 items:** 15 verified engineering criteria, 38 partial/pending, 2 not verified, 1 explicitly deferred. **Weighted engineering readiness: 60.58%**. 100% visual acceptance requires a new game capture, same-camera comparisons, renderer validation and real device measurements; it has not been reached.

## All 56 acceptance criteria

### A. Art direction (9%)

| ID | Status | Criterion | Evidence / next step |
|---|---|---|---|
| A01 | P | Consistent palette and art bible | Original warm marigold/teal palette preserved; stronger light band shaping; final reference match needs game captures. |
| A02 | P | Rounded, authored silhouettes | New curved animal meshes and auto; full cast, props and architecture have not been reauthored. |
| A03 | P | Consistent model scale | Animal heights and auto wheel heights tested; full cast lineup and screen occupancy still need review. |
| A04 | P | Mobile readability and restrained background saturation | Existing fog, palette and framing retained; live mobile readability not proven. |

### B. Courier and bicycle (11%)

| ID | Status | Criterion | Evidence / next step |
|---|---|---|---|
| B01 | P | Appealing expressive Indian newspaper boy | Existing v09 original sculpt and approved brand retained; no new hero art in this pass. |
| B02 | P | Authentic Indian roadster | Existing bike retained; not newly rendered or approved in this revision. |
| B03 | V | Grips/pedals with physically aligned hand and foot contact | Existing exact grip and pedal pose regression tests pass. |
| B04 | P | Cloth seams, skin, face and delivery bag detail | Existing vertex-painted courier and material separation preserved; art-director approval pending. |
| B05 | V | Visible diminishing stack of newspapers | Existing cargo count and scene tests preserved. |

### C. Cow and street dog (11%)

| ID | Status | Criterion | Evidence / next step |
|---|---|---|---|
| C01 | P | Original rounded, appealing animal sculpt | New skinned dog and zebu; exact runtime GLBs rendered in studio. Needs in-game style/appeal sign-off. |
| C02 | V | Correct relative animal scale | Dog and cow height bounds tested; measured relative to original metre-scale courier. |
| C03 | P | Dog idle, walk, trot, turn, alert and yield | Six authored GLB clips validated; runtime trot and idle plus joint-level yielding; walk/turn/alert tracks not selected as distinct states. |
| C04 | P | Cow four-beat gait, head, tail, ears, idle and chew | Five authored tracks; four-beat walk, animated head/ears/tail/idle. Dedicated jaw/chew cycle not implemented. |
| C05 | V | Ground contact and distance-based stride (no obvious foot skating) | 36 samples/gait: dog Walk 2.7mm y / 1.2mm z; dog Trot 2.2mm / 1.1mm; cow Walk 9.4mm / 3.5mm at ankle; in-place model-space stance test, not full gameplay motion capture. |
| C06 | P | Friendly reaction and safe yielding | Existing nonviolent yield event retained; head/neck/tail reaction over locomotion. Visual collision/yield capture pending. |

### D. Traffic and market props (7%)

| ID | Status | Criterion | Evidence / next step |
|---|---|---|---|
| D01 | P | Recognizable green-yellow three-wheel auto, visible driver | Original compact rounded geometry, arched canopy, passenger apertures, central lamp, mirrors, driver and seat. No live raster sign-off. |
| D02 | V | Correct 3-wheel layout, ground contact and rotation | 3 wheels verified, centered front, rear pair, center height equals radius; driver parented to body. |
| D03 | P | Scooter, bicycle, prop painted wear | Existing original materials retained; individual texture wear art pass remains. |
| D04 | P | Carts, baskets, kettles, produce silhouette/collision | Existing street kit retained; collider behavior unchanged; prop close-up review pending. |

### E. Animation polish (10%)

| ID | Status | Criterion | Evidence / next step |
|---|---|---|---|
| E01 | V | Bike cadence synchronized with travel | Existing route/cadence regression tests pass. |
| E02 | P | Acceleration, braking, banking, recovery transitions | Existing camera/rider response unchanged; new transition tuning not done. |
| E03 | V | Grip, throw release and paper flight | Integrated scene verifies paper at palm socket and then release/arrival. |
| E04 | P | Secondary cloth/ear/tail motion | New animal ears, tail and head; existing cloth/foliage shader. Full character secondary simulation not validated. |
| E05 | P | Vendor-specific activity | Existing Work/Wave animations retained; no new vendor action assets. |
| E06 | P | NPC clips and no T-pose/pop | Skinned asset clips and clone independence tested; continuous game capture pending. |

### F. Environment and foliage (10%)

| ID | Status | Criterion | Evidence / next step |
|---|---|---|---|
| F01 | V | Resolve vegetation-building intersections | Oriented building-local bounds and canopy clearance, curb-side shrub placement; sampled route integration tests reject intersecting instances. |
| F02 | V | Continuous real spline route | Existing unit tangents, aligned ribbons and grade continuity tests pass. |
| F03 | V | Distinct districts | Existing six district route/material identities preserved and tested. |
| F04 | P | Organic and varied foliage | Five original species/two bushes retained; revised placement prevents façade overlap, but variation polish not visually signed off. |
| F05 | P | Layered skyline and depth | Existing skyline/proxies retained; no latest game view verified. |
| F06 | P | Authentic Indian street storytelling | Original shops/vendors and props preserved; new location dressing not added. |

### G. Lighting, shader, materials (12%)

| ID | Status | Criterion | Evidence / next step |
|---|---|---|---|
| G01 | P | Cartoon shader validated in real WebGL | Band mix .23→.36, per-region animal profiles revised. Shader source/tests pass; actual WebGL pixel validation unavailable. |
| G02 | P | Warm directional light and cool ambient | Existing lighting rig preserved; tune against comparable game footage pending. |
| G03 | P | Grounded contact shadows | Existing shadows retained; front wheel ground geometry verified, raster shadow acceptance pending. |
| G04 | P | Selective ambient occlusion | Existing depth AO retained; adaptive fallback disables AO/bloom earlier. Real visual quality pending. |
| G05 | P | Differentiated material response | Animal coat, dark muzzle/eye and hoof regions plus existing PBR profiles. Existing shader profile tests pass. |
| G06 | P | Rim, atmospheric fog, bloom and colour grade | Original pipeline retained; banding adjusted; actual output not verified. |

### H. Obstacle and road readability (8%)

| ID | Status | Criterion | Evidence / next step |
|---|---|---|---|
| H01 | V | Remove intrusive hazard triangles and warning banner | Removed world marker objects and Canvas warning triangles; HUD warning banner permanently hidden; delivery cues remain. |
| H02 | P | Readable anticipation at all speed tiers | Existing distance horizon logic retained; visual recognition without markers requires gameplay capture. |
| H03 | P | Manhole depth and irregular puddles | Existing geometry/reaction ripples unchanged; no newly authored surfaces. |
| H04 | P | Street detail without visual noise | Existing road textures, lane markings and seams preserved; façade vegetation cleaned up; mobile rating pending. |
| H05 | V | Lane and collision regression | Core game file byte-identical; existing obstacle/collision tests pass. |

### I. Visual feedback and game feel (8%)

| ID | Status | Criterion | Evidence / next step |
|---|---|---|---|
| I01 | V | Signature delivery, paper stock and reaction | Existing delivery grip, release, diminishing stock and recipient effects validated in scene tests. |
| I02 | P | Combo and reward presentation | Existing score/medal effects preserved; no new reward presentation this pass. |
| I03 | P | Wheel dust and puddle splash | Existing particle effects preserved; new wheel dust treatment not implemented. |
| I04 | P | Impact wobble, debris and safe animal reaction | Crate debris replay/reset tests pass; animal joint reaction added. Actual motion visual sign-off pending. |
| I05 | D | Tempo, difficulty, risk-reward, retry mechanics | Explicitly deferred: visual-only request; core rules and progression untouched. |

### J. Camera and HUD (6%)

| ID | Status | Criterion | Evidence / next step |
|---|---|---|---|
| J01 | V | Full rider silhouette framed | Existing narrow phone/tablet/wide camera envelope tests pass. |
| J02 | P | Damped follow, look-ahead, speed FOV | Original camera retained; dynamic visual feel not reviewed in new footage. |
| J03 | P | Compact HUD, delivery markers and safe area | Hazard markers removed; FPS line compacted. Device-level safe area/rendering needs validation. |
| J04 | V | FPS/frame-time diagnostics and graphics settings | Default FPS for fresh settings; opt-out; p95 frame time, WebGL draw count / 2D label; low/auto/high and motion settings retained. |

### K. Performance and release gates (8%)

| ID | Status | Criterion | Evidence / next step |
|---|---|---|---|
| K01 | N | Sustained 60 FPS Android and stable 30 FPS fallback | No real Android measurements; must profile actual handset before approval. |
| K02 | P | CPU/GPU draw, textures and memory profiling | Engine logs true draws/triangles, p95 and available memory counts; no hardware profiling session. |
| K03 | P | Instancing, LOD, culling, pooling and adaptive tiers | Existing LOD/instancing retained; avoid repeated shadow traversal, hide empty pools, staged degradation before reducing resolution; no-pop-in playback not verified. |
| K04 | N | Thermal/memory stress and device matrix | Not done; require 10-20 minute sessions on target phones/desktops. |
| K05 | P | Same-camera before/after, complete art acceptance | Exact new GLB studio render available; latest video unavailable, no real before/after gameplay or final AAA approval. |

## Release gate

Run `cd game && npm ci && npm test && npm run build`. Inspect the 3D mode, not the Canvas fallback. Capture matching gameplay at 1080p and 60 fps where the device permits, especially the cow/dog encounters and auto. On actual Android and desktop, record median FPS, p95 frame time, render mode, draw calls, resolution, thermal behavior and long-run memory. Target 60 fps on capable mobile hardware, 30 fps floor on low-tier devices; use a minimum 10-minute run per tier. Inspect full frame, wet surfaces, lighting, clear lane readability, intersections, animal foot contact and transitions in live motion. Resolve remaining P/N criteria before claiming AAA-grade quality.

The original latest footage was not accessible for this iteration. No private recording has been published. No hosted build or release branch was overwritten. The audio, mechanics, scoring and controls are deliberately preserved.
