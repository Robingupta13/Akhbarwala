# v0.13.0 — Living Streets: animal art, rider physics and game feel

**Parent:** v0.12 `303b69273932e06ea4d238f30c729a7a3c567f0a`. This is a deliberate gameplay plus art revision, unlike the earlier visual-only passes. Original Indian town, six deliveries, two steering inputs and delivery button, original wordmark, sound and existing painterly rendering remain. Separate version; old playable build retained.

## Why v0.12 felt flat or odd

- Both animals used essentially the same approaching obstacle convention as traffic. A cow should behave like a local street animal, not a moving hazard pointed at the camera. A dog needs a coherent lateral journey, anticipation and grounded gait.
- Lane shifting was a short eased position interpolation with little physical consequence. Handle grip goals and rendered wheel assembly were insufficiently coupled, yielding perceptual wrist motion, little lean and a rigid upright silhouette.
- The previous 10.6→12.2 m/s cruise curve was narrow and skill rewards largely limited to delivery and a small near-miss bonus. The player could repeatedly change lanes without meaningful speed investment or timing tradeoff. There was no clearly communicated first-route difficulty escalation.
- The previous bovine looked like Western dairy cattle, and the cap silhouette did not match the latest rear-view concept. Reference: [hero gameplay concept](../../media/concept-art/iteration-07-studio-art-direction/01_hero_gameplay_target.png) and [courier/animal art references](../../media/concept-art/iteration-06-art-direction/README.md).
- A shader/material update alone cannot solve motion, character silhouette, challenge and responsiveness problems. This version targets measurable behavior before adding additional shader complexity.

## Implementation and audit

| ID | Reported issue | v0.13 response | Verification |
|---|---|---|---|
| A01 | Dog model looks strange | Brand-new desi street-dog sculpt, lean body, compact expressive head, explicit region paint/masks, natural forward-facing head. | New skinned runtime GLB, offline actual model render, anatomy and weighted rig checks. |
| A02 | Cow resembles Swiss dairy breed | Brand-new native Indian bovine-inspired dark grey-brown silhouette, hump, dewlap, curved horns and drooping ears, not a western patch-coated dairy cow. | Actual new skinned asset and isolated grazing/standing renders. |
| A03 | Dog looks up / moves toward player | Natural head posture; crossing-only distance-driven trot; orientation follows movement across road at a fixed route station. | Dog crosses ±4.68 m on independent clock; renderer follows the same authoritative pose as collision. |
| A04 | Cow moves toward player | Cow is stationary in authored lane, angled sideways, grazing with a lowering neck, moving jaw, planted feet, tail and ears; small feed patch. | Stationary pose and planted-foot/grazing animation tests, offline render. |
| A05 | Avoid animals fairly | Non-contact emergency clearance brake; no harmful hit animation or animal shoving. Rider can steer around cow; low-speed fallback safe bypass after a wait. Dog continues crossing even when player stops. | Simulated crossing and braking tests; no integrity pip lost for emergency animal brake. |
| B01 | Bike seems to slide sideways | Fixed-step smootherstep lane motion in .62 s, zero end velocity, lateral velocity drives actual steering/yaw and bank. | Core trajectory and renderer read same physical state. |
| B02 | Lane shifts should cost speed | Physical 2.8 m/s² acceleration, service and emergency brakes, lateral-speed-dependent speed penalty, recovery and held-brake posture. | Fixed-step tests and HUD speed/braking indicator. |
| B03 | No body bend / lean | Forward seated chest over frame; steering-dependent bank, braking crouch and recovery; linked fork, handlebar and front wheel pivot. | Direct physical rig poses, original proportions preserved. |
| B04 | Courier hands fluctuate | Rigid two-bone shoulder/elbow/wrist and leg IK; both grip anchors live on the steering assembly; stable orientation; anatomical segment lengths remain constant. | 361-frame steering/brake sweep and 120 Hz throws. |
| B05 | Rider's feet and wheels | Physical wheel travel drives wheels, crank and pedal cadence, stopped bike does not pedal. | Real bone/sole and grip marker tests; pause and resume. |
| B06 | Throw snaps or floats | Smooth C1 pickup→wind-up→release→follow-through→regrip; opposite hand fixed, feet stay constrained; paper sampled from actual hand at exact launch even on longer frames. | Release .43s, return .79s; both-arm pose and projectile regression. |
| B07 | Weird hat | Refolded khaki Gandhi-style side cap from the latest concept: long ridge, flatter side panels, contrast band, sewn side seam. Re-baked actual 2K UV albedo and 1K packed finish. | New courier GLB and actual textured studio render. |
| G01 | Progression not challenging | Warm-up → Traffic rhythm → Market rush during first route; cruise ramps 8.5→12.2 m/s; later traffic approaches faster. | Measured scripted full route: stage max speeds 9.03 / 10.81 / 12.15 m/s. |
| G02 | Repeated lane swapping isn't engaging | Speed loss and recovery create tradeoffs; lane entry has momentum, so anticipation matters. | Core tests verify bounded motion, deceleration, acceleration and queue. |
| G03 | Delivery lacks mastery | Progressively tighter perfect/great windows; Great +20, perfect +50; full ordinary delivery window remains accessible. | Timing and score tests, Gold run reachable. |
| G04 | Obstacles don't reward skilled avoidance | Safe clean-line points +5 and existing near-miss +15 for non-animal moving traffic; chains shown at milestones, no points incentivize danger to animals. | Scoring tests and score breakdown; stage label on HUD. |
| G05 | Fairness / accessibility | Existing assist mode, keyboard/touch controls and checkpoint recovery retained. Progressive challenge is deterministic, no surprise random spikes. | Both scripted manual and assisted profiles complete six deliveries. |
| V01 | Visual quality overall | New silhouette and animation assets, existing 15-material painterly palette, 2K character paint, AO/fog/bloom as previously implemented. | Actual 3D asset/scene and shader validation; GPU/device visual sign-off remains. |

**Scripted 60 Hz optimal-route simulation:** 40.90 s, all six perfect deliveries, 0 hard hits, one nonviolent animal brake, score 2,640, Gold, nine clean lines. This proves the route is technically solvable; it does not prove average human players find it fun. No new 5/5 quality certification is claimed.

## Art and gameplay evidence

- [Courier with refolded cap (actual exported model offline)](../../media/art-review/v13/courier_folded_cap_studio.jpg)
- [Actual runtime bicycle poses: cruise, bank/brake and paper release](../../media/art-review/v13/bicycle_contact_poses.jpg)
- [Native bovine grazing (actual runtime GLB offline)](../../media/art-review/v13/animals_cow_graze.jpg)
- [Desi dog trot (actual runtime GLB offline)](../../media/art-review/v13/animals_dog_trot.jpg)
- [Native bovine standing (actual runtime GLB offline)](../../media/art-review/v13/animals_cow_standing.jpg)

These are diagnostic offline model renders, not live gameplay screenshots. Gesture, visual transitions and challenge still require human playtest of the version-pinned game on real Android WebGL and desktop.

## Run / acceptance

```sh
cd game
npm ci
npm test
npm run build
npm run dev
```

Play early, middle, and late sections; confirm the game reports WebGL 3D (not Canvas compatibility), observe whether the revised animals read naturally in the lane, confirm non-contact braking, check both throw hands, braking and bank, and rate challenge/readability. Record a brief capture and actual frame times on target phone. Compare with concept art instead of assuming the source feature equals AAA visual output.

**Bicycle measured contact audit:** 361 steering/braking samples: grip and sole-marker errors below 2e-11 m in the rig-coordinate test, stable bone lengths and scales, maximum wrist step 0.0147 rad/frame at 60 Hz. Both 120 Hz throw sweeps preserve the opposite-hand and feet contacts and return to grips; release palm velocity about 2.61 m/s in the trajectory sample. These are deterministic constraint-marker measurements, not claims of sub-pixel animated mesh contact or a device framerate.

**Final engineering validation:** 76/76 automated tests pass and production build passes. Six representative actual expanded Three.js shader variants compile/link on Mesa OpenGL ES 3.2 software graphics. New desi dog: 17,276 authored vertices, 34,408 triangles, 20 bones; bovine: 19,866 vertices, 39,596 triangles, 20 bones. Dog in model-space Walk/Trot stance: vertical error ~1.13/0.86 cm and longitudinal error ~0.44/0.58 cm; cow's grazing muzzle height ~0.111–0.143 m while planted-foot markers have zero slip. Full device visual quality is not inferred from these tests.

**Live browser smoke test (local exact production build):** one-click Play, two-button assist, repeated lane shift, three successful deliveries, perfect +150 display and decreasing paper count, real brake/speed HUD, clean route chain, pedestrian auto-stop, all three stage notifications and pause menu were observed. Cloud Chrome used the 2D compatibility renderer (not WebGL 3D); this validates real gameplay input and progression, not the 3D visual look or sustained performance.
