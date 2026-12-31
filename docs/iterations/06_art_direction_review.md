# Khabarwala · v0.6 concept-only art direction review

31 December 2026 · PaperBoy project · Baseline: v0.5.0, commit `a70e21c`

**Status: proposed, not implemented.** Review of the actual v0.5 character lineup, delivered geometry/camera diagnostic and live source; the diagnostic is an offline geometry render with different illumination from the browser. No current gameplay recording or WebGL capture was supplied, so this is not a live-browser visual or performance certification. New concept boards are aspirational art targets, not actual game frames. Preserve the original identity, private sharing restriction and prior versions.

## Art director's verdict

The rigging upgrade created a workable technical foundation, but it did not resolve the art direction. The street reads as a generic corridor made from repeated blocks, and the hero, roadster, vendors and animals do not achieve the playful silhouette, lighting, materials, animation and color separation expected from polished mobile arcade art. **Do not approve v0.5 as the final visual baseline.** Benchmark is the general polish of high-quality stylized mobile runners such as Subway Surfers, not a request to reproduce their protected designs.

| Area | v0.5 art score /5 | Main issue | v0.6 approval target /5 |
|---|---:|---|---:|
| Courier identity and gesture | 2.5 | Similar head/shoulder proportions to NPCs, khaki blends into background; rigid back profile | 4.0 |
| Bicycle and newspaper cargo | 2.0 | Rear camera hides frame, pedals and wheel profile; procedural shapes | 4.0 |
| Environment / architecture | 2.0 | Repeated facade geometry and same roof/awning language | 4.0 |
| Vendor carts and stalls | 1.5 | Same counter shell reused, role props are tiny | 4.0 |
| Palette and lighting | 2.0 | Muted contrasts and dominant gray-blue road; visual diagnostic is especially desaturated | 4.0 |
| Dog/cow identity | 2.5 | Front-facing foreshortening, indistinct legs at distance | 4.0 |
| Locomotion | 1.5 | Inappropriately fast animal cycles, translation unconstrained by feet, no turn/crossing states | 4.0 |
| Delivery destination clarity | 2.0 | Cyan beacon belongs to road pad, not customer or building; small in portrait | 4.5 |

Mean baseline: 2.0/5 (rounded). Scores are subjective art-direction ratings, not playtest metrics.

## Palette comparison: same street/camera, four moods

Palette values below are design specifications; the generated mockup colors are approximations. Keep the red destination glyph and cream outline consistent across every palette. Aim for 60% warm neutral/road/sky, 30% distinctive building and cart color blocks, 10% saturated focal point accents. Do not apply saturation uniformly: pedestrian silhouettes, delivery target and hazards need priority.

| Mood | Sky | Facade primary | Facade trim | Road | Accent | Direction |
|---|---|---|---|---|---|---|
| A – Marigold Morning | #53CEFF | #FFD35A | #00B9AB | #7488A5 | #FF8C25 | Recommended launch district: bright, playful, highest day readability |
| B – Monsoon Pop | #8BB8E8 | #A394EC | #02A69B | #5D7594 | #FFCF36 | Later variation: tropical rain, color-pop umbrellas, modest reflections; protect edge contrast |
| C – Pink City Festival | #78DDFF | #FF9EA5 | #167FAD | #8191A5 | #E84EA3 | Strong Indian architecture and festive identity; reserve vivid red for UI |
| D – Mango Sunset | #FFC28C | #FFC064 | #24C0B2 | #727397 | #F66A55 | Warm cinematic variation; maintain bright foreground and readable shadows |

Destination red #EF3038, icon ivory #FFF7E9, completed green #26C875, warning amber #FFB52E, deep outline #27394A. Keep warning orange chevrons visually distinct from the red location pin; no hue-only cues.

## Delivery marker design

- Primary: a red pin with a crisp white envelope/newspaper symbol and cream outer stroke, floating over the **next unserved recipient or building**. Ground the attached pin visually with a short stem/leader and avoid covering the character's face. Account for off-screen target, near-camera occlusion and graphics-scale changes.
- Early visibility at an illustrative 25–35 m; slightly pulse during approach. Screen-space clamp to roughly 36–48 px on a 390 px mobile viewport; do not grow into the HUD. Reduced motion: static glyph.
- Ready: marker fills or pulses, dedicated red/cream curb landing ring appears, keep existing control/delivery-state handling and lane/speed eligibility. Shift to the correct side; never draw a delivery ring across unsafe traffic.
- Success: switch to a green tick, short warm confetti/feedback and a customer catch/react clip. Remove marker after confirmation. If delivery is missed, do not mark complete. Keep color and shape dual-coded and allow no duplicate success.
- Current source: `game/src/scene.js:206–251`. The beacon is parented to the lane pad, centered at its local X=0, and therefore floats over the lane. It should be attached to the recipient or shop anchor. Current cyan pad may remain a subtle approach cue if desired, not the primary target.

## Hero and bicycle approval sheet

The cyclist should be a clearly adult Indian courier, athletic rather than stocky, with original face and distinct profile, smile, curved brow, deep charcoal hair, fitted khaki work uniform/red postal-inspired shoulder accents, red canvas satchel, sturdy footwear and protective red-accent helmet; no official postal marks. Shape the back of the uniform and satchel for the camera. Use original dark enamel Indian utility-roadster design rather than branded replica: thin full-sized spoked tires, bright enough rims, curved handlebar, diamond/double top tube steel frame, full mudguards, enclosed chain cover, brake cables, sprung saddle, carrier and layered folded papers. Preserve the cargo depletion mechanic. Tilt toward forward effort, weight on saddle, subtle hip/shoulder bob, bend elbows, alternate crank contact, brake/lean into lane changes, release a paper with one hand while the other grips the bar. Do not bend or stretch limbs merely to fit the bicycle; fit rider and bicycle as a single authored rig assembly.

Current roadster has actual wheel/spoke/frame/rack geometry and exact ankle/palm constraints; the problem is design readability and motion fit. `game/src/scene.js:102–205,551–595` currently sets the crank phase to -distance/0.75 radians, equivalent to ~135–155 rpm at 10.6–12.2 m/s. Tune authored cycling cadence and gear ratio for readability (proposed 75–105 rpm at normal arcade cruise with clear leg alternation) and verify that tire roll and pedal contacts remain coherent. Reframe closer rear three-quarter in portrait; show courier, both wheel profiles and upcoming hazards without removing reaction lead. During delivery, a controlled side bias can reveal throw arc and recipient. Keep speed sensations with road movement and subtle edge accents (reduced-motion off only).

## Vendor/environment kit

Each vendor cart must have a different body, roof, wheelbase and prop silhouette—not only a paint swap.

| Role | Model/cues | Character work loop |
|---|---|---|
| Chai stall | Blue painted metal tea trolley, open worktop, large kettle/samovar, tea glasses | Pour, pass cup, glance toward rider |
| Marigold aunty | Green timber pushcart, scalloped turquoise canopy, orange garlands, woven baskets | Gather flowers, thread garland, catch paper and smile |
| Phool seller | Low wicker flower barrow, open awning/no tall kiosk, vivid mixed blossoms | Arrange bouquet and wave |
| Kirana seller | Tall mint/yellow cart/shop counter with jars, sacks, weighing scale, produce baskets | Refill jar, weigh goods |
| News vendor | Short scarlet newspaper stand with upright newspaper display and strapped bundles | Fold, sort, handover |
| Verma residence | Distinct teal door and window, balcony, doorstep/rail | Open door or greet |

For each stop, author storefront and cart as one composition against a different architectural module. Create at least 5 recognizable facade silhouettes with pillared entry, jali screen, rounded balcony, carved trim, shuttered frontage, arched recess or painted shop fascia; tune height and spacing. Group facade colors by block. Add clean contact shading, rounded bevels, warm sun/blue sky fill, readable materials (canvas, painted steel, cane, stone) and value-separated road margins. Keep obstacle lane clear; silhouette test at 25% preview scale. Use restrained decals, not over-noisy procedural detailing.

Current source `game/src/scene.js:228–243` reuses the same round counter body/top for most stops and reuses the paper-like prop branch for kirana and press; flower stalls share identical construction. `scene.js:425–467` repeats the same basic facade/window modules across sections. Some randomized colors and balcony parameters exist but not distinct architecture. Bright values are already specified in the source palette; simply increasing color saturation is not sufficient.

## Animal animation investigation

Measured clips using Three.js GLTF parsing and 61 samples across each loop: dog Trot 0.8 s/48 tracks, cow Walk 1.333 s/48 tracks. Front-left upper-leg rotation traveled 1.67 rad per dog loop, 1.22 rad per cow loop. Front-left ankle pivot vertical excursion ~0.06 m dog and ~0.042 m cow; these are bone pivots, not hoof/ground-contact measurements. Clip tracks exist and poses change; they do not establish convincing motion on-screen.

`game/src/scene.js:516` calls animal animation with `distance*approach`; `game/src/animation/skinned-cast.js:78–81` converts it to one complete cycle per 0.84 m dog or 1.15 m cow. At cruise of 10.6–12.2 m/s, that yields **4.80–7.99 cycles/sec dog**, **2.49–3.18 cycles/sec cow**, greatly reducing readable contact and swing. Current `hazardX` in `core.js:52` gives animals no lateral trajectory because only the cart has `moves`; `hazardDelta` is straight oncoming relative motion. This is a confirmed design/implementation gap, not proof of any specific browser failure. Reduced-motion setting `scene.js:516`, `main.js:11` explicitly forces static sampling at Idle time zero for skinned animals; check whether it is enabled during playtesting.

Proposed v0.6:
1. Separate actual world animal movement from camera/rider relative velocity (player can be fast, cow slow). Design hazard movement as anticipation at curb, entry, cross or oncoming approach, yield/clear and exit; use same trajectory sampling for visuals and collision. Maintain playable safe gaps and emergency braking, no animal harm.
2. Retarget dog rig with true front/hind anatomy, shoulder and haunch compression, upright ears and tail sway, clear alternating diagonal trot, proposed 1.8–2.8 cycles/sec. Cow with hump, dewlap, horns, hooves, slow 4-beat walk, proposed 0.8–1.3 cycles/sec. Exact cadence set after matching natural leg stride to trajectory distance.
3. Author contact, recoil, passing and reach/lift poses, use planted-foot IK during stance and swing lift; avoid over-flexed unnatural knees and hovering. Add idle, head turn, start, stop, evasion turn and stable blend states. Reveal animal side profile as it crosses; provide amber warning without red delivery confusion.
4. Reduced-motion mode should retain a readable low-amplitude essential locomotion pose cycle or an explicit clear alternate cue; suppress camera shake, VFX and unnecessary bob. Preserve player preference and no excessive flashing.
5. QA: inspect 8–12 evenly spaced time samples in side and rear gameplay cameras, compare projected hoof contact versus world motion; no foot slip greater than ~5 cm during a stance in a representative ground-plane test, no visible hovering/intersection, verify visual/collider agreement through cross/slowdown/replay; verify at 30/60 FPS on phone and desktop.

## Six-shot storyboard

1. SPOT — at distance, red pin over the visible flower cart marks the *recipient*; street reads brightly with several storefront styles.
2. ALIGN — follow left/right lane cue and reach delivery window; curb ring and filled white paper icon communicate readiness.
3. THROW — hand retrieves from rack, arm winds up, releases newspaper, follows through; face turns with anticipation, one hand remains on the handlebar.
4. DELIVERED — aunty visibly catches paper/reacts, red pin becomes green tick, paper stack reduces, brief reward cue.
5. DOG CROSSING — dog anticipates, trots across with visible alternating limbs; steer to safe lane, dog clears unharmed.
6. COW CROSSING — cow walks visibly across in a slow four-beat gait; head bobs, hooves plant, rider slows and yields.

## Implementation gates

1. Owner approves palette and concept boards (this phase). Do not change playable game yet.
2. Author hero+roadster, five vendor stalls, facade kit and animals using smooth game-ready GLBs, UVs/materials and proper rigging; preserve v0.5 assets and author versioned v0.6 folders.
3. Build marker state machine and camera readability first, then author and test foot-locked gait and crossing paths.
4. Establish actual device visual benchmark and 60 FPS target, use meshes and LOD/instancing wisely; capture live gameplay at portrait and landscape and at actual phone sizes. Compare same framing, movement, and lighting to approved concepts—not just studio renders. Approve only after visible in-motion improvement; no claim of achieving the benchmark until then.

No code or game build has been changed in this concept-review pass. No external GitHub push or public deployment.
