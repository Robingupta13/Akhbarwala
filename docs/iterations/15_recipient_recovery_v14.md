# Khabarwala — Iteration 15 / v0.14.0

Date: 2 January 2027. Base: feature/v13-living-street, remote commit dc161b48201fddc8ca2a48f9b8fb420d9661fffd. This is a gameplay/character-scale iteration, not a claim of a new AAA asset production pass.

| Requirement | Implementation | Acceptance |
|---|---|---|
| Exact title | HTML/PWA metadata Khabarwala; approved bilingual brand mark retained | Inspect title |
| Actual recipient | Blue per-person screen rectangle, correct lane/speed/range, wrong ID rejected | Left/right targeting; no blank street delivery |
| Newspaper | Staged pickup/release/arrival; rack decreases; duplicate click ignored | Score/cargo only on arrival; cancellation restores paper |
| Collision | Hard/soft recovery, independent body/bike pose | Fall, ground pause, get-up, lift and remount |
| Controls | Input locked during recovery; momentum resumes after remount | Frame-rate-independent fixed step |
| Successful delivery | Existing original short fanfare, recipient wave, particles, score | One celebration per successful transaction, mute honored |
| Proportions | Hero/bike 83% previous uniform scale, wheel radius adjusted, human-role heights | IK contact preserved; sensible size relationship |
| Preserve existing street | v13 dog crossing, grazing cow, traffic, foliage, painted hero, quality settings and FPS diagnostics retained | Regression suite |
| Documentation | Editable GDD, TDD, readmes and iteration index | Requirements supersede archival PDF rules |
| Verification | Automated gameplay and real asset scene-graph tests; production build | Live browser and real-device QA separately reported |

User-facing flow: Play → steer → see selected recipient → line up → tap projected person → paper travels → acknowledgement/fanfare → next recipient. A crash interrupts the ride; before release it cancels the throw without consuming paper; after release it does not erase the delivery. The player recovers automatically and resumes. No new sculpted assets or animation clips were authored in this specific pass. The crash pose is a runtime rig blend, not a professionally authored motion-capture clip. Real-device WebGL art approval and 60 FPS are still acceptance gates.

## Automated verification

81/81 automated tests passed, including real skinned models and recipient bounds at 390×844 and 1280×720, both throw sides, physical contact sweeps, cancellation/arrival, and fall/remount state. Production build passed (Vite reports a large-chunk warning). WebGL GPU rendering on target phones, heard audio and subjective art acceptance are not covered by these headless tests.
