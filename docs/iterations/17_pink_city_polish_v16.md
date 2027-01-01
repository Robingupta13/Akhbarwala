# Iteration 17 — Pink City identity, crash/restart and camel gait (v0.16.0)

**Date:** 2 January 2027 · successor to v0.15 · canonical game title: खबरवाला (Khabarwala).

## Requirements and acceptance

| ID | Director feedback | Implementation | Verification |
|---|---|---|---|
| PC-01 | Regional sideline characters stay Dilli | Explicit twelve-role Pink City cast, mandatory region IDs for roadside pedestrians, workers, recipients, crossing pedestrians and traffic drivers; route-specific GLB loading. | Actual GLBs parsed and scene roles asserted. |
| PC-02 | Region-specific shops and props | Six market types (kulhad chai, blue pottery, haveli, mithai, pagdi/textiles, bangles/flowers); matching vendor placed next to each corresponding stall. Regional facade ornamentation and shopfront color variation; suppress story stalls near a delivery stop. | Actual Three scene graph and deterministic market-role distribution. |
| PC-03 | Camel looks like basic geometry | Continuous voxel-unioned sculpt with smooth retopology, painted coat, 19-bone anatomy, blended skin, two-toed feet, ears, eyes, muzzle and draped embroidered saddle. | Actual Blender runtime GLB contact sheet; saddle clipping found and corrected. |
| PC-04 | Camel must have proper motion | Pacing walk with leg segment IK, planted stance and swing lift; distinct Idle, Walk and Look clips. Core crossing position and animation phase share travel. Camel crosses and clears at the curb; animal avoidance remains non-contact. | GLB tracks sampled, crossing travel tested. |
| PC-05 | Dramatic fall and recovery | 3.35 s impact/launch/ground/kneel/lift/remount sequence using rider joint poses and separate bike roll. | Numerical pose phases, scene graph and actual collision simulation. |
| PC-06 | Papers fall off the rack | Immediately empty remaining cargo, cancel pending throw, spawn paper copies with individual gravity/flutter/spin, settle and persist on road until restart. | Exactly one scatter event, count equals remaining stock; actual scene pool visible and cleared on restart. |
| PC-07 | Restart after fall | After recovery, same selected city begins a fresh shift: score, distance, deliveries, timer, cargo and attempt ID reset. Both hard and soft obstacle impacts trigger this. Animal safety brakes are not crashes. | Both routes, hard/soft, recovery lock, fresh shift tests. |
| PC-08 | Red dot only nearby | Opens at 15–24 m (speed-dependent); 2.6 s timer maximum, closes on passing, throw, pause/finish or fall. No menu preview target. No delivery-induced slowdown. Tap exact recipient and correct lane. | Distance gate, timer, scene projection and both full route tests. |
| PC-09 | Loading transition on city selection | Immediate fullscreen arrival screen; actual per-GLB progress and scene-build stage; route choice persisted and URL carries city. | Browser smoke test visibly confirmed pink travel loader followed by Pink City menu. |
| PC-10 | Pink sky | Pink City has rose/pink day sky, peach horizon and rose fog; mauve/violet night with warm horizon. Dilli retains turquoise. Day/night/auto cycle retained. | Actual scene uniform checks and night intensity. |
| PC-11 | Organized revision | Versioned game/assets/characters/v16, game/src/v16, source scripts, model index, QA tests and this iteration folder; previous files preserved. | Git diff/commit. |

## Art-quality evidence

- [Camel walk poses, actual GLB](v16/camel-runtime-gait.png): Blender renders of three animation samples, not generated concept art.
- [Regional vendor cast](v16/pink-city-market-cast.png) and [regional roadside cast](v16/pink-city-street-cast.png): actual exported runtime GLBs.
- The camel is a custom authored fused **sculpt scaffold**, not an artist-hand-retopologized AAA model. Regional people are revisions of the existing rigged cast, not completely new hand-sculpted anatomy. Three.js materials remain stylized PBR, including regional light/fog, soft shadows and adaptive quality. Full device and subjective art director sign-off remain open.

## QA and release gate

- Automated 60 Hz rules and actual Three.js scene graph: 88 tests passing (includes five v16 dedicated tests).
- Full route automated pilot, all six deliveries, zero actual crash impacts: Dilli 40.68 s / 2,415 points / Gold; Pink City 37.80 s / 2,415 points / Gold. These are simulation outcomes, **not measured rendering FPS**.
- Vite production build successful. Vite warns about the ~900 kB uncompressed main JS bundle; regional GLB downloads are filtered by selected city but mobile networking/GPU validation remains required.
- Actual GLB studio renders reviewed; visual verification caught and corrected saddle clipping.
- Browser smoke test using the managed Chrome preview (2D compatibility): confirmed loader, pink sky, marker absent at 34 m and present near the recipient, pottery impact scattering six papers, zero cargo during recovery, and same-city restart with six papers and 03:00 timer. The browser lacks WebGL support; these screenshots do not represent the full 3D art. Pause city label and compatibility notice corrected after inspection.
- Production quality acceptance is not 100% certifiable without live hardware QA, actual gameplay capture, device FPS/frame-time measurement, and artistic sign-off. Canvas fallback is illustrative rather than full 3D.

## Reproduce

```sh
python tools/character-authoring/pink_city_v16.py
blender -b -t 4 -P tools/character-authoring/camel_v16.py
blender -b -t 6 -P tools/character-authoring/render_camel_v16.py
cd game && npm ci && npm test && npm run build
```

For local play: `cd game && npm run dev`. Choose Pink City at the main menu. The runtime source is the canonical build, not any older offline HTML.
