# खबरवाला (Khabarwala) — Technical Architecture

> Baseline v1.2, branding and award presentation revision, 31 December 2026. The canonical title is खबरवाला (Khabarwala). Core scoring and gameplay rules remain unchanged.

This is an editable export of the latest source data in `tools/documentation/quickplay_theme.py`.

## Current runtime supplement — v0.16

The current gameplay and implementation supersede the older cyan-zone and automatically selected route mockups. See [Iteration 17](iterations/17_pink_city_polish_v16.md) for the authoritative regional asset selection, city loader, near-recipient timer, camel gait, day/night settings, paper loss and same-city restart. All actual obstacle falls reset the attempt after recovery; safety braking for animals is nonfatal.

## 01. Technical overview & architecture

*A portable architecture with strict gameplay ownership and thin engine adapters.*

**Illustration:** Figure 01 | Runtime layers and communication boundaries.

### Platform assumptions

Engine-independent game architecture with browser-first delivery: mobile web portrait/landscape and PC web landscape, optional PC native adapter. Standard web runtime can use JS/WASM with WebGL2-class rendering; WebGPU optional only after capability test. No account/install requirement. Reference targets mobile 30fps and PC 60fps; confirm baseline devices.

### Architecture

Presentation (browser DOM/canvas or engine UI + world render) consumes immutable snapshots. Application owns QuickPlay, flow and run session orchestration. Domain owns auto-route, lanes, cargo, scoring, progression. Infrastructure ports abstract asset loading, clock, input, physics, render, storage, audio and browser lifecycle; no specific engine concepts required.

### Ownership

QuickPlayCoordinator selects playable contract and validated default cargo/module. RunSession owns authoritative time/state; AutoRideMotor follows spline and lane slot; DeliveryService validates one tap; HazardDirector owns schedules. UI commands never mutate score, cargo or motor directly.

### Constraints

One Play activation -> one pending session -> auto-enter ride when ready, no confirmation/briefing/tutorial gate. Three default gameplay intents (Left/Right/Deliver), optional two-button assist. Offline-capable local data if cached; initial URL may need network. No online services required for core loop.

## 02. Project layout & dependencies

*Keep assets, code and editor tooling isolated.*

**Illustration:** Figure 02 | Proposed project and assembly dependency topology.

### Folder layout

game/{core,features,presentation,infrastructure,content,worlds,tools,tests}; feature folders: Bike, Delivery, Route, Hazard, Score, Progression, UI, Audio. content/{definitions,templates,materials,meshes,textures,animation,lighting}. Resource bundles optional after profiling; local worlds first.

### Modules / libraries

Domain has no engine dependencies; Application references Domain; EngineAdapters implements portable interfaces; Presentation references Application/adapter view interfaces; AuthoringTools references data schema only; tests split unit + runtime integration. No circular dependencies.

### Packages & version control

Pin toolchain/compiler/engine version and dependency lockfile. Commit source, content definitions, configuration and package manifests; ignore build caches, generated objects, logs and local outputs. Git LFS or equivalent for binary textures/audio/meshes. CI checks dependency drift.

### Build configurations

Dev adds diagnostics; QA release-like web with lane/handoff fixtures; Release mobile/desktop web bundle with hashed assets and capability-based rendering. Optional native PC build via adapter. Quality Auto/Low/High affects only visual detail, never gameplay. Lock dependencies and validate asset manifest.

## 03. Bootstrap, scenes & lifetime

*Only the composition root constructs cross-scene services.*

**Illustration:** Figure 03 | Scene lifecycle and runtime composition.

### World structure

Bootstrap loads small WebShell (title UI, settings, manifest, lightweight hero). Frontend hosts optional districts/settings. District world streaming loads geometry, routes, hazards and UI. GameplaySystems binds run session, auto motor, pad and HUD. Results overlay renders final snapshot. Unload district bundles safely.

### Initialization order

Bootstrap adapters, local settings/profile, manifest/catalog validation and minimal UI. Prefetch first/next district when allowed. Play intent -> select default contract/module/cargo -> async load/validate world -> bind route/motor/hazards/session -> switch input context to Ride -> interactive and clock start. No briefing/countdown state.

### Lifetime contract

Initialize(context), BeginRun(), Freeze(), Resume(), Shutdown(); disposal idempotent, cancellation/generation IDs reject stale loads. Browser background and page hide freeze session; clear pending edges. Release handles and pools before unloading; persistent services store IDs not engine/DOM objects.

### Fault handling

If required bundle or catalog invalid, show Retry/Back with explicit reason, no false success. Retry uses same QuickPlay intent and auto-enters on readiness. Double taps collapse into one operation. If storage/audio blocked, gracefully run without persistence/audio; never force sign-in/install.

## 04. Game flow state machine

*Explicit transitions eliminate menu and restart race conditions.*

**Illustration:** Figure 04 | Application states, run states and allowed transitions.

### States

Boot -> Home -> LoadingRun (skip visible loader if ready) -> Playing <-> Paused; Playing -> Recovery -> Playing; Playing/Recovery -> Finalizing -> Results. Results primary QuickPlay repeats loading/playing automatically. Optional Districts/Settings pushed over Home/Pause. No mandatory Briefing, Loadout or Countdown.

### State invariants

Clock starts once on first playable tick. Only Playing/Recovery advance clock; Paused preserves prior state and input cleared. Input Ride enabled Playing only; menu contexts exclusive. Finalizing snapshots once when all required complete or time zero. No extra depot return or confirm.

### Transition authority

QuickPlayCoordinator accepts Click/Touch/Enter one edge with idempotency key and generation; sets Pending flag synchronously; auto-selects valid suggested contract and default equipment; transition when worldReady=true. FlowController validates adjacency, queues transitions at safe frame boundary; no nested double starts.

### Browser edge cases

Visibility hidden, page hide or lost focus -> pause; resume explicitly to avoid unattended play. Resize/orientation reflows view, no state reset. Loading cancellation via Back invalidates generation; timeout -> Retry/Back. Audio gesture failure remains muted. Results duplication ignored.

## 05. Unified three-action input adapter

*Mobile touch and PC keyboard converge to the same three discrete gameplay intents.*

**Illustration:** Figure 05 | Pointer/keyboard/gamepad signals normalize to Left, Right, Deliver.

### Action map

Ride: ShiftLeft(edge), ShiftRight(edge), Deliver(edge). Utility Pause(edge) is separate UI command. PC: A/D or arrows and Space; mobile: three actual on-screen buttons; controller optional D-pad/X or equivalent. Menu context: focus navigation, Submit, Cancel, pointer. No pedal/brake/analog steer/bell/route map.

### Touch / keyboard normalization

On each pointer-down or non-repeat keydown buffer Intent {kind,seq,captureTime,pointerId?}. Button pressed visual state on down; release clears state, no gameplay repeat. Prevent scrolling/Space page jump only while ride active and input target game. Pointercancel/lost capture releases visual and clears unconsumed edges. No gesture or hold requirement.

### Deterministic conflict rules

In same tick opposing shifts cancel; repeated keydown ignored; one next shift can queue while lane transition active. Deliver independent edge, dedup by seq, accepted only with stable eligible lane/no hard hit. Optional auto-deliver assist generated by domain at valid center, no physical Deliver control. Pause wins over ride intents.

### Device and tests

Track input mode; update UI hints. Resize/reflow does not change intents. Clear held/pending edges on blur/pause/orientation gesture cancel. Tests: tap left, right, space; two-finger simultaneous; press-repeat; touch cancellation; keyboard focus; no accidental browser scroll; assist with two controls.

## 06. Auto-ride lane motor & physics

*No throttle or steering axis; deterministic route follow and safe lateral slot transitions.*

**Illustration:** Figure 06 | Auto-forward progress along spline and three lateral lane slots.

### Motor state

Route sample by arc-length s -> center P(s), tangent T(s), lateral N(s), legal lane set. State {routeId,s,laneCurrent,laneTarget,laneProgress,v}; fixed 50 Hz. Desired pose = P(s)+N(s)*offset(lane) interpolated via smoothstep across ~0.32 s for shift. Bike visual lean from lane interpolation derivative; collider stays upright.

### Automatic speed

Target speed min(module max, curve/grade/grip limit, approach pad cap, crossing limit, hazard safety cap). v approaches target with bounded accel/decel (4/8 m/s² initial); s += v*dt. Original cruise ~5 m/s, max 8; v0.4 arcade tuning 10.6–12.2 m/s with 16 m approach lead, fragile pad cap 3.5. Red crossing no safe lane -> target 0 before stop line; resume automatically when clear.

### Lane shift validity

Tap delta ±1 only legal neighboring slot and swept clearance; reject if at boundary or blocked. One queued next shift max. Narrow segments preview/merge via authored transition with required path and no forced collision. Auto-follow junction direction and loop spline; no steering angle or reverse.

### Collision response

Sweep capsule from prior pose to next, classify soft/hard by collider and actual normal speed. Soft slowdown; hard event immunity/collision recovery as before, disarm delivery. Keep no manual speed decision. If ground/path unavailable, safe checkpoint fallback. Use adapter collision tests with tolerances.

## 07. Camera, visibility & rendering

*Stable framing and occlusion rules preserve playability.*

**Illustration:** Figure 07 | Camera target, damping, look-ahead and occlusion ray.

### Camera rig

Follow anchor P(s)+T(s)*lookahead (2-5m). Portrait camera centered along tangent about 50-55° down; landscape 55° down/30° diagonal. Use orthographic or perspective framing chosen by test; ensure all legal lanes and 12+ m anticipation visible. Adapter provides safe-area aspect, dynamic FOV and smooth rotation. Snap only on recovery warp.

### Occlusion management

Sphere sweep camera-to-rider and forward preview anchors against Occluder layer; fade tagged meshes using per-instance material properties or shader dither. Restore after clear using hysteresis 0.15 s; no instantiated materials. Never fade barriers or active pad/rule markers.

### Visual feedback

Visual lane lean from lateral interpolation, pedal/wheel angle from traveled distance, speed blend normalized. No camera snaps at aspect change; interpolate framing and fade scenery. Reduced-motion cuts shake. Camera presentation independent of simulation; mobile portrait retains lane visibility.

### Render budgets

Forward or deferred renderer with baked lighting/light probes, limited shadow cascades, bounded dynamic shadows; GPU instancing/static batching for modular props. Target <250 draw calls and <1.0M visible triangles in baseline scene; verify with GPU capture and engine profiler. Quality lowers shadows, foliage, particles, not gameplay visibility.

## 08. Contract data & validation

*Authoring assets become immutable runtime specifications.*

**Illustration:** Figure 08 | Definition relationships and object IDs.

### Definitions

ContractDef {id,districtId,mode,durationSec,seed,minRequired,thresholds,routeId,stopRefs,defaultModuleId,deadlinePolicy}; StopDef {id,routeArcRange,targetLane,radius,type,required,deadline?,basePoints,autoSpeedCap}; RouteDef {spline/arc samples,legalLaneSets,merge windows,loop,checkpoints}; DistrictDef {id,worldKey,bundleKey,routeIds,hazards}.

### Module & tuning definitions

BikeModuleDef {id,slotCapacity,maxSpeedMps,cruiseMps,accelMps2,brakeMps2,laneShiftSec}; ParcelTypeDef {id,slotCost,basePoints,maxHandoffSpeed,icon}; HazardDef {id,type,colliderClass,pathId,telegraphSec,cycle,speed,cooldown}; ScoringProfile {medal thresholds,rewards,caps}.

### Validation rules

Unique stable IDs and references; valid route samples and legal target lanes; reachable sequence and safe lane transitions; ready window around 1.2 s at speed cap; auto-default module fits all required cargo; deadline<duration, minRequired<=count, ordered thresholds. No required user loadout. Every route starts on safe 5 s section.

### Editor workflow

Validate records on import/CLI validate-all with clickable issue IDs in authoring tools. Bake spline arc samples, lane masks, stop corridors and checkpoints. At runtime copy immutable definitions and reject invalid contract before session start; automatically choose default cargo/module, no user confirmation.

## 09. Auto-route & lane authoring

*A fixed route circuit removes route decisions from the three-button MVP.*

**Illustration:** Figure 09 | Authored spline with left/center/right slots, pad lanes and automatic loop.

### Route model

RouteDef spline with sampled arc length s, tangent/normal, lane offsets, legal lane masks, curve speed cap, checkpoints, pad corridors and crossing stop lines. Route loops automatically at end if unfinished. Junction direction encoded; no player path overlay, branch menu or route control.

### Lane and stop placement

Three slots when width allows; narrow bits carry merge schedule and preview. Stop corridor has start/end arc length, target lane, speed cap, stop ID and priority. Validate no unavoidable gap: sample coverage, lane width/collider margins, allowed shift durations, min spacing and all required stops reachable.

### Navigation state

RouteService exposes current s, lane, next incomplete stop, distance, active beacon and loop count. Auto-select next reachable incomplete stop by traversal order; no manual stop cycling. World cues: cyan arrow/pad, amber telegraph. Missed stop revisitable on next lap until timeout.

### Offline content validator

Simulate path with legal lane graph per segment and dynamic hazard schedules; ensure at least one sequence reaches every required stop and safe start. Assert merging transitions; minimum reaction simulation. Validate no route contains required manual brake, turn choice or forced collision. Report errors by stable route ID.

## 10. Single-tap delivery transaction

*Eligibility based on route position; exactly one completed parcel per accepted tap.*

**Illustration:** Figure 10 | Pad approach -> tap -> atomic commit -> score, with no hold/release state.

### Cargo and defaults

QuickPlay chooses validated defaultModuleId and loads required parcel units automatically. CargoInventory immutable unit IDs/type/stop/status. Optional parcels fit capacity when allowed; no UI management. Match next completed-false target stop via lane and corridor; no manual inventory selection.

### Eligibility / phase

At stable lane equal targetLane and s inside [startS,endS], speed <=cap, loaded correct unit, not completed, no recovery: ready=true. phase=(s-startS)/(endS-startS), clamped 0..1. Auto-speed shapes corridor duration ~1.2 s. Valid tap anywhere phase 0..1; perfect [0.375,0.625]. Button ready cyan, perfect gold rim.

### Atomic commit

On Deliver edge (or assist at phase center), revalidate session Playing, lane, corridor, speed, cargo and no hard collision. Idempotency key (runId,stopId,seq): consume one unit, mark completion, calculate score, publish event once. 0.35 s cooldown. Invalid/early tap reject reason no score/cargo mutation; no combo penalty.

### Exit and assist tests

Passing required stop without completion emits MissedStop once per pass and clears streak. Assisted auto-delivery emits one synthetic intent at midpoint if still eligible; optional wider perfect band. Unit test boundary phase, wrong lane, duplicate sequence, pause, hard-hit priority, auto pass and replay.

## 11. Scoring, combo & rewards

*Deterministic calculations with idempotent results.*

**Illustration:** Figure 11 | Score calculation tree and result transaction.

### Score function

floor(base*(4+min(streak,4))/4)+(perfect?50:0)+(priorityOnTime?30:0). Capture streak before increment. Reset on hard collision, expired priority or missed required stop on exit. Invalid/early tap does not reset. DeliveryCommitted owns quality and time. No duplicate score.

### End calculation

final=max(0,deliveries+15*min(60,max(0,floor(secondsRemaining)))+(noHardHit?300:0)+(allRequired?200:0)). Finish immediately when all required delivered or at timer zero. Medal eligible if contract minimum (>=60% required) achieved, plus thresholds; gold all required and <=1 hard collision. No depot finish condition.

### Rewards

XP = 20*required + 10*optional + medalBonus (0/50/100/150). Coins = min(floor(final/100), incomplete?10:50). Result event contains UUID runId, contractId, seed, score, medal, stats, mode, assist flags. ProfileStore stores last processed result IDs to prevent duplicate reward.

### QA boundaries

Score 230 for standard/streak2/perfect/on-time, capped streak, time floor and completion gates. All delivered -> final instantly; timeout with minimum can medal, below minimum none. Gold with two hard hits capped if silver qualifies. Early tap no streak reset; missed pass reset. Duplicate result UUID no extra reward.

## 12. Hazards, NPCs & scheduling

*Authored schedules and safe gaps, not random unavoidable collisions.*

**Illustration:** Figure 12 | Hazard state timeline and collision routing.

### Scheduling

HazardDirector creates deterministic per-run RNG from contract seed (separate streams for cosmetic and gameplay). Hazard states Idle -> Telegraph -> Active -> Cooldown -> Idle. Schedule time uses run clock; pause freezes. No random chosen engine global state for gameplay.

### NPC movement

Spline/waypoint runner with speed, wait, state; optional local separation via simple overlap. Avoid general-purpose navigation mesh overhead for predictable lanes. Pedestrians stop at crossing signal, service carts wait at endpoints. Use object pooling for respawn/ambient NPCs.

### Fairness checks

Before activation/spawn: at least 8 m forward notice, validate one safe reachable neighboring lane or automatic pre-crossing wait. Never spawn inside safety corridor. Crossings stop motor safely if none open. Gates stay open while occupied. Authoring simulation verifies lane transitions and no unavoidable contact.

### Collision pipeline

Collider tags Soft/Hard/NonCollision. Motor sweeps longitudinal/lateral poses, dedupes/sorts contacts; one hard event per immunity. Hard event overrides Deliver on same tick and clears pending lane transition as appropriate. Recovery auto-resumes path; no steer or brake input.

## 13. Clock, checkpoint & recovery

*A consistent simulation clock with recoverable failures.*

**Illustration:** Figure 13 | Timer ownership, stability reducer, checkpoint relocation.

### Clock abstraction

IClock monotonic delta; fixed ticks advance only Playing/Recovery; starts on first interactive frame, not loading. Background/blur/paused freeze. Auto wait at crossing counts run time; load does not. Timer expiry wins safely before delivery at terminal tick. UI ceil(remaining). Tests injected clock.

### Stability handling

3 pips; hard contact reduces 1, clears combo/pending delivery, sets immunity 1.1 s and Recovery. Motor slows/disables lane change while recovering then resumes auto-route. At zero checkpoint relocation safe pose, pips 1 and 12 s penalty; keep completed cargo/score.

### Checkpoint policy

Track activated checkpoint IDs; when pips reach 0 choose nearest activated checkpoint by route distance, fallback depot. Relocate to safe spawn pose, clear velocity, snap camera, set pips=1, add 12 seconds elapsed. Completed stops/inventory/score persist. Run may finish if penalty expires timer.

### Test cases

Collision at pips1; checkpoint obstructed -> alternate safe pose; timer expires mid recovery; double collision same tick; pause during recovery; repair patch only at depot once; reset on retry; restore no completed stop. Check no negative remaining or stability.

## 14. Responsive screen architecture

*One-click Play, original bazaar UI and three responsive controls.*

**Illustration:** Figure 14 | One-click screen state, responsive layout and immutable HUD snapshot.

### Screen contracts

HomeVM: PlayEnabled, suggested route, optional Districts/Settings. LoadingVM: actual progress/indeterminate and failure Retry/Back. HudVM: parcelsDone/required, remaining, score, multiplier, pips, deliverReady/perfect, hint, paused. PauseVM Resume/Restart/Home/Settings. ResultsVM: score, delivered, medal, rewards, PlayAgain target. Trigger one original reward fanfare per committed completion UUID; respect mute and reduced-motion settings. No briefing/loadout VM.

### Responsive presentation

DOM overlay or engine UI adapter uses input mode + CSS viewport safe insets and layout breakpoints. Portrait phone: left/right thumb cluster, separate Deliver bottom-right; PC: compact keycaps, keyboard and pointer menu. Landscape mobile maintains touch. Render scale independent of CSS UI targets. Three ride commands only.

### One-click launch

UI submits QuickPlay once; pending latch disables Play, dispatches coordinator. Ready -> enter ride automatically; cold -> loader auto completes. First playable tick starts timer. Home/settings/districts optional; district Play selects and launches directly. Results main action same path.

### Accessibility and UX tests

Focus order and enter/escape; buttons real accessible names; 44 CSS px menu/56 gameplay targets; 12 px gaps; color and icon states; reduced motion. No horizontal scroll or hidden overlay on 360×800, 740×360, 1280×720. Browser background pause, orientation reflow, pointercancel and one-click cold/warm tests.

## 15. Save system & progression

*Versioned local JSON with crash-safe writes.*

**Illustration:** Figure 15 | Profile persistence, temporary write, backup and recovery.

### Schema

ProfileSave {schemaVersion,profileId,revision,bestMedalsByContract,bestScoreByMode,unlockedCosmetics,equippedCosmetics,xp,coins,seenHintIds,lastPlayableContractId,processedRunIds}; no active run save. Settings separate: audio, quality, reduced motion, autoDeliverAssist, input bindings, control side. Profile auto-created locally, no login.

### Write protocol

Browser IFileStore adapter: IndexedDB transaction or equivalent durable local storage; local key fallback for small profile/settings if supported. Validate schema/checksum (corruption only); preserve prior good revision/backup. Native adapter may use atomic temp/replace. If blocked/quota fails, allow session and visibly notify save unavailable; no play gate.

### Progression logic

Compute district gate from authoritative medal records, not redundant unlock flags. Update best medal and score only on qualified result; separate standard/relaxed/assist board keys. Process result ID once; cap recent IDs to reasonable bound and commit before enabling result actions.

### Migration & QA

Migrate version N to N+1 with pure functions and fixtures, keep backup before migration. Reject unsupported newer version, do not overwrite. Test crash between temp write/replace, invalid JSON, duplicate UUID, permission error, disk full and old schema. Saving failure offers Retry/Continue without save.

## 16. Art pipeline & toon shader integration

*A portable cartoon-rendering specification for vibrant Indian old-town modular assets.*

**Illustration:** Figure 16 | DCC export, import preset, entity template assembly and validation.

### 3D conventions

Canonical meter scale, Y-up, bicycle forward +Z; adapters convert axes. DCC exports glTF or FBX with transformations applied, mesh/LOD groups, simplified collision and stable asset IDs. Modular old-town bays, roofs, shutters, arched façades, awnings and shop props use snap-grid and ground pivots.

### Engine-independent toon shading

Material model separates base albedo, shadow tint, ramp texture or smoothstep, rim amount, roughness, AO and optional emissive. Diffuse uses broad two/three-band gradient softened by a ramp; ambient contributes readable cool shadows. Specular restricted to metal/glazed details. Optional rim accent, no hard requirement for outlines. Store shader parameters in portable material definitions.

### Animation and look

Bike visual separate from collider; animation graph speed, steer, handoff, recovery and success. Wheel/crank from distance, lean from steer; constraints keep hands/feet placed. Customers wave/accept on committed events. Background steam, banners and cook gestures are cosmetic, pooled, and never authoritative.

### Production and QA

Shared 1K/2K atlases/trim sheets, palette variants and instancing/LOD. Browser-ready texture compression supported per capability; fallback lower-res atlas. Keep memory and download bounded. Validate collider classes, pad anchor/lane, shader ramp, rig/root motion, asset origin/license. Noon/dusk and low-tier contrast tests.

## 17. Audio, haptics & VFX

*Event-driven sensory feedback with explicit pooling.*

**Illustration:** Figure 17 | Committed gameplay events mapped to effects, audio and haptics.

### Audio routing

Mixer buses Master/Music/SFX/UI/Ambience; original menu/run/last20s/results loops. Web adapter requests resume audio context in initial Play click/tap; if blocked, remain muted and optional sound button. Bounded spatial sounds for bicycle bell (automatic), chai kettle, market murmur and cart warning.

### VFX mapping

DeliveryCommitted -> cyan ring, floating points, vendor wave and parcel sparkle; Rejected -> amber icon/click; HardCollision -> small dust and thud; PriorityLow -> pulse and subtle beep. Cosmetic steam, awning and flag loops use separate budget. FX never determines score/contact/state.

### Pooling

Warm pools: 12 rings, 12 point toasts, 16 dust bursts, 8 icons, bounded ambient FX. Return by lifetime or shutdown. Cap voices and particle emitters; drop decorative FX first during performance pressure. Optional brief haptic patterns for success or hit.

### Accessibility

Reduced motion eliminates shake and large particles; disable vibration independently. Visual equivalent for all audio/haptic cues. Mix volume logarithmically with zero as mute. Test at zero volume, colorblind palette and reduced FX; ambient props never occlude active pad.

## 18. Mobile web & PC performance budgets

*Fast first playable run and responsive UI on two distinct reference tiers.*

**Illustration:** Figure 18 | Web shell and bundle warm-up, mobile 30fps and PC 60fps target tiers.

### Initial targets

Mobile web baseline reference agreed Android/iOS phone: 30 fps p95 <=33.3 ms; desktop reference 1080p 60 fps p95 <=16.67 ms. No assumed measured results. Fixed gameplay 50 Hz independent of render FPS. Dynamic resolution/quality lowers decorative shadow/foliage/FX; no hazard removal or control/timer changes.

### Startup budget

Lightweight shell (HTML/CSS/runtime bootstrap) aim <=1 MB compressed excluding streamed district. First playable district target <=12 MB compressed with progressive textures/resources; prefetch while title visible if network/device permits. Warm Play -> interactive p95 <=1.5s target; cold time measured separately, show real progress and auto-start.

### Runtime memory and GPU

Mobile target peak <350 MB app resources where feasible; desktop <1.2 GB process budget. Atlas/LOD and instancing, bounded voices, pooled NPC/FX, compressed texture capability, fewer shadows on low tier. Profile visible camera lane geometry; avoid per-frame allocations, batch UI changes.

### Test matrix

Low/mid Android Chrome-class and iOS Safari-class browsers, portrait 360×800 + landscape, PC Chrome/Edge/Firefox-class keyboard/mouse; verify selected actual browser versions and devices before signoff. Test network slow/blocked, launch warm/cold, 10 replays, blur/resume and 180 s run CPU/GPU/GC/p95.

## 19. Testing strategy & acceptance

*Automated domain tests plus scene, UI and playtest coverage.*

**Illustration:** Figure 19 | Test pyramid and release acceptance gates.

### Unit tests

Pure rules: QuickPlay contract/default module selection, idempotent launch, lane move validity and cancellation, auto-speed clamp, pad phase single-tap boundaries, missed stop, score/medal/reward, time/finalization, save migration. Fake clock/input; no engine dependency.

### Runtime integration tests

Browser-like world load, click/tap Play -> interactive without second input, auto-motion first frame, left/right/Deliver edges, 2-button assist, collision, timeout/all required completion, pause/visibility/focus and orientation reflow. Retry/Play again, no duplicate workers/events after ten launches.

### QA & UX

Manual matrix mobile portrait/landscape touch, PC keyboard/mouse, device resize, orientation, safe insets, audio blocked, local storage blocked, slow network, first-time and returning, no forced menu, focus/accessibility, reduced effects. Test multi-touch, repeat keys, pointercancel and browser Back.

### Acceptance gates

One Play activation starts interactive session automatically under normal readiness; no required subsequent tap, briefing or countdown. <=3 default ride controls, 2 assist. All required stops reachable, no duplicate cargo/score. p95 mobile 33.3ms and PC 16.67ms goals on agreed baseline; actual measurement required.

## 20. Build, release & telemetry

*Reproducible builds and minimal privacy-sensitive data.*

**Illustration:** Figure 20 | CI pipeline and release artifacts.

### CI pipeline

Locked checkout -> schema/route validator -> unit -> headless browser runtime integration -> produce mobile/PC web build -> test hosting/static served bundle -> smoke one-click launch, lane and delivery -> audit license/assets and publish artifact with commit/version/test report. Optional native PC output separate.

### Build settings

Web entry shell + versioned hashed bundles, manifest, cache strategy, asset compression and capability detection. Serve over supported secure origin; cache shell/district when appropriate, invalidate stale manifest coherently. No mandatory install/PWA onboarding. Native PC optional via adapter. Release debug disabled.

### Telemetry

MVP has local session debug summary only: contract, seed, duration, frame stats, outcomes, failure codes. No third-party SDK required. If analytics later approved, request consent, aggregate events, document retention, avoid player names or precise location. Offline game works without service.

### Distribution & compliance

Host game URL for mobile and PC; optional native build separate. Responsive no-install landing and browser-supported audio/local storage fallbacks. Ship license notices, accessibility/control guide, release notes and target browser/device matrix. Do not reuse existing game interface/assets/music.

## 21. Risks, decisions & implementation plan

*Prioritize the vertical slice and prove uncertain mechanics early.*

**Illustration:** Figure 21 | Development sequence, decision gates and technical risks.

### Milestones

W1-2 browser shell and one-click coordinator, auto lane motor, touch/keyboard intents, pad. W3-4 HUD/menu/result, art/score/save/perf vertical slice. W5-7 districts/TOON quality tiers and browser testing. W8-9 polish, accessibility and deployment; estimates not commitments.

### Risk register

High: browser first load -> prefetch/cache/progressive bundles; portrait visibility -> lane-aware camera and phone mockups; touch scroll/cancel -> Pointer adapter tests; lane timing -> validated corridors and assist; frame latency -> quality tiers. Medium: audio permissions/storage failures -> graceful muted/session-only play.

### Open decisions

Engine/platform adapter choice; rendering backend; UI toolkit; kinematic motor vs dynamic after playtest; Windows baseline GPU; mobile scope; route graph baking tool; texture compression and audio procurement. Record ADR with context, decision, alternatives, impact and owner.

### Definition of done

Feature has code, unit/scene tests, data validation, UX/accessibility, profiling where hot, reviewed PR and documentation. Design numerical targets are hypotheses until validated. No change to rule formula without updating GDD, implementation tests and tuning definitions.

## 22. Portable interface contracts

*Separate stable gameplay APIs from engine-specific adapters.*

**Illustration:** Figure 22 | Dependency inversion: application owns the interfaces, adapters implement them.

### Clock and input ports

IClock.Now() monotonic; IRunClock.Advance(dt,state); IInputSource.PollEdges()->Intent[] {kind:Left/Right/Deliver,seq,captureTime}; SetContext(Menu/Ride/Disabled); Clear(); optional Pause utility separated. Browser pointer/keyboard and native adapters implement same contract. Fake ports test quickplay.

### World and physics ports

IWorld.LoadAsync(worldId,cancel)->WorldHandle; UnloadAsync; ResolveAnchor; IRoute.Sample(s)->{pose,tangent,laneMask,speedLimit}; IPhysicsQuery.SweepCapsule; IBody.Move(pose). Adapter owns renderer and handles; domain sees values only. IViewport.Size/SafeInsets/Mode for UI.

### Data and storage ports

ICatalog.SuggestRoute(profile,requested?)->ContractDef; Load default validated module; IFileStore.Read/WriteAtomic (browser transaction/native replace); IResourceStore.AcquireAsync(bundleKey,cancel,progress)->handle. IAudioPort.ResumeFromGesture best-effort. All errors explicit; loader auto starts after readiness.

### Presentation and implementation

IEventSink.Publish(EventEnvelope); IViewHost.Render(ViewSnapshot); IAudioPort.Play(key, position?, volume); IHapticPort.Pulse(patternId); IResourceStore.Acquire(assetId) -> handle and Release(handle). Adapters own engine resource lifecycle; application owns orchestration. Contract tests run against real and fake adapters.

## 23. Simulation tick & event ordering

*Define authoritative ordering even when render and simulation rates differ.*

**Illustration:** Figure 23 | Fixed simulation order; presentation reads the completed snapshot.

### Frame phases

Browser event adapter buffers inputs; scheduler fixed ticks; presentation interpolation + camera + reactive responsive DOM/canvas HUD; process event FX; render. Rendering 30/60/120 Hz independent of clock. Browser hidden freezes rather than catch up; resize updates UI/camera only.

### Tick algorithm

1 Consume Left/Right/Deliver edges; 2 advance clock, expire deadline/terminate at zero; 3 update hazards; 4 automatic speed + lane/spline movement and sweeps; 5 hard contact/recovery wins; 6 derive eligible pad and phase, apply tap/assist; 7 commit score/cargo, mark missed exits; 8 finish if all required; 9 publish ordered snapshot.

### Determinism boundary

Domain uses tick index, seeded RNG streams and integer points. Floating point geometry from physics adapters may differ slightly by backend; avoid promising cross-engine bitwise replay. Use tolerance-based geometry tests. Record seed and input trace for same-engine diagnostic replay.

### Concurrency policy

All authoritative domain mutations on one simulation thread. Background asset loads/storage can queue immutable completion notices; use generation IDs and cancellation. Never call UI or save write while holding simulation locks. Cap catch-up at 4 ticks/frame; log overload and prefer slowing simulation over dropped gameplay events.

## 24. Runtime data examples

*Schema examples make content integration unambiguous.*

**Illustration:** Figure 24 | Contract, stop and module examples with stable identifiers.

### Contract definition example

id:dilli.morning.01; districtId:dilli; mode:Standard; durationSec:180; seed:18421; minRequired:4 of 6; routeId:dilli.loop.a; requiredStopIds:[s01..s06]; optional:[]; defaultModuleId:balanced; thresholds:{bronze:850,silver:1450,gold:2300}. Validated default cargo; no player setup.

### Stop definition example

id:s03; routeId:dilli.loop.a; targetLane:Right; startS:68.0; endS:72.2; parcelType:Fragile; speedCapMps:3.5; required:true; deadline:null. Corridor ~1.2s at cap; canonical meter arc-length. Engine adapter converts coords. Eligible only stable correct lane, selected cargo and valid phase.

### Module / surface example

balanced {capacitySlots:8,maxSpeedMps:8,cruiseMps:5,accelMps2:4,brakeMps2:8,laneShiftSec:.32}; laneOffsetsM:[-1.6,0,1.6]; wetRoad {grip:.8,speedFactor:.9}. Legal lane mask & merge windows authored per route. Module selected by contract, not manual.

### Data lifecycle

Definition versioned immutable after validation. RunState {sessionId,tick,elapsed,s,laneCurrent,laneTarget,v,inventory,completedSet,points,streak,pips,dedupKeys,loopCount}; profile persist result once. No active run save/mandatory profile. Input actions stored as edges for diagnostic replay.

## 25. Event contracts & integration

*Typed events communicate what occurred, never ask consumers to guess.*

**Illustration:** Figure 25 | Domain commits facts; presentation, progression and diagnostics subscribe.

### Envelope

EventEnvelope{type,runId,tick,seq,payload}. QuickPlayRequested{requestId,requestedContract?}; RunReady{contractId,seed}; LaneShifted{from,to}; DeliverReadyChanged{stopId,phase,ready}; DeliveryCommitted{stopId,parcelId,quality,points,streakAfter}; DeliveryRejected{reason}; MissedStop{stopId,pass}; HardCollision; TimerExpired.

### Additional events

RunStarted {contractId,seed,moduleId}; StopChanged {activeId,pathVersion}; StabilityChanged {value,cause}; CheckpointActivated {id}; RunFinalized {resultId,score,medal,stats}; ProfileSaved {revision,status}. Preserve event order; immutable payloads contain values/IDs, not entity references.

### Delivery sequence example

Tap/Space -> Intent Deliver(seq143) -> fixed tick motor/hazard resolution -> eligibility from lane/corridor -> ScoreCalculator -> RunSession atomic commit -> DeliveryCommitted -> HUD score pop, vendor FX/audio; if all required then RunFinalized. Duplicate request or intent does not mutate. No hold/release state.

### Reliability

Subscribers cannot mutate domain directly; enqueue commands for next safe tick. Per-run sequence monotonic, subscribers idempotent where side effects matter. If a cosmetic consumer fails, log and continue; if authoritative commit fails, roll back or reject before mutation. Result saves use result UUID.

## 26. Requirements traceability & quality gates

*Map design promises to systems, tests and measurable outcomes.*

**Illustration:** Figure 26 | Requirement-to-system-to-test-to-release acceptance chain.

### R-01 ride and route

GDD one-click and lane rules -> QuickPlayCoordinator/AutoRideMotor/RouteService; test cold/warm Play, no confirmation, lane tap/queue/blocked edge, safe speed, reachable pad, first 5 s safe. R-02 delivery: valid single tap commits once; early/invalid preserves cargo and streak; missed stop resets; assist 2-button mode.

### R-03 scoring and session

ScoreCalculator + RunSession: 100 base, streak2, perfect+priority ->230; time only playing/recovery; finish instantly all required or expiry; hard collision wins same tick. Stability recovery/checkpoint penalty and no duplicate result UUID. No manual depot condition.

### R-05 UI and progression

FlowController/ViewModels/Profile: single Play to ride; one Play Again to ride; no obligatory setup; optional district launches directly. Mobile portrait/landscape and desktop UI safe areas, 3 ride targets, focus/keyboard, visibility pause, save blocked handling. Profile auto-creates; progression preserved.

### R-06 performance and resilience

Mobile/PC browser startup and p95 frame budgets; warm Play <=1.5s target, cold loads automatically start; test slow/no network with cache policy, audio gesture, storage quota, 10 replays and no leaks. Every design requirement maps to fixture/test ID.

## 27. Web runtime & responsive deployment

*Portable browser adapter supports mobile and PC without a native install.*

**Illustration:** Figure 27 | Shell, capability detection, cached bundles, world load and one-click session.

### Web shell contract

HTML document + lightweight render surface; CSS responsive UI or equivalent accessible overlay; browser adapter wraps pointer/keyboard, visibility, orientation, storage, audio and async resource loading. Render choice through capability probe and measured device tests; no required specific engine or API.

### Loading strategy

Initial shell shows Play as soon as possible; manifest validates version, prefetch selected first district opportunistically. Click/Enter latches request and unlocks audio best-effort. Ready bundle -> bind world -> auto-start. Cold load real progress, cache verified assets, failure only Retry/Back. Do not gate play on service worker or login.

### Mobile browser behavior

Use CSS safe-area insets, dynamic viewport dimensions and device pixel ratio cap; page scroll disabled only in ride focus. Touch targets mapped to actual pointer events, never screen-space physics. Orientation reflow retains session and camera. Visibility pause clears input; Resume explicitly on return.

### Deployment and resilience

Host versioned static assets and cache manifest; validate fallback for unsupported render features, asset corruption, storage disabled, audio blocked or offline initial load. Avoid downloading entire five district catalog upfront. Cache policy must match version; no mandatory PWA/installation. Optional native PC adapter shares same domain.

## 28. Quick-play sequence & UI acceptance

*Single user action is the sole prerequisite for starting a normal run.*

**Illustration:** Figure 28 | Click Play -> select default -> load/validate -> activate ride -> auto-motion.

### Pseudocode

OnPlay(requestId,requestedDistrict?){ if pending or active return; pending=true; pick healthy contract and module; begin async EnsureBundle; when current generation valid + world initialized: create RunSession, switch Ride input, start first tick, hide loader; pending=false; }. If error -> Retry/Back. No additional button required on success.

### One-click result retry

OnPlayAgain(resultUUID): select current if incomplete else next available; finalize local transaction once; invoke same QuickPlay path. Use result UUID dedup for rewards and click request UUID for start; no forced share, shop or animation wait. District Play passes selected route into same path.

### UI state and target checks

Only 3 default ride inputs and pause utility. Mobile 360×800+ landscape: >=56 CSS px ride targets, >=44 menu, 12 px gaps, no clipping. Desktop keyboard A/D/Space and Enter Play. Touch and mouse menus same commands, no forced profile/district/settings. No mini-map or cargo select during normal ride.

### Test scripts

Cold fresh URL -> click Play -> automatic active movement without second click. Warm replay -> one Play Again -> active motion. Double-click Play -> one session. Rotate phone while moving -> pause/reflow if needed, same run; return browser focus -> one Resume. Audio denied or storage quota -> still playable; slow bundle -> meaningful progress and auto-start.

## Prototype asset implementation — v0.5

The Three.js adapter preloads original glTF binary models with skin indices, blend weights, inverse-bind matrices and named actions. Skeleton cloning isolates the independently animated reused actors. Courier rig clip blending preserves the original physics-driven hand/paper release and pedal positions by end-effector constraints; route and delivery logic remain engine-independent. Runtime asset manifest is in game/assets/characters/v05. The editable Blender master and scripted authoring tools are separate from the runtime build. This is an intermediate art pipeline; measure GPU skinning, triangles, draw calls, and frame intervals before a production-quality/60 FPS claim.


## Current runtime amendment — v0.14 (Iteration 15)

Overrides older assist/generic-delivery presentation rules. `GameRun.tapRecipient(id)` is the active gameplay entry point; only matching `nextStop` and lane, range, speed, cooldown, and unblocked state accept the transaction. `deliver()` remains an internal legacy/test interface, not bound to live inputs. `pendingDelivery` carries the immutable acceptance event and simulation start time. Fixed-step advance commits on arrival, cancels before release on crash, deduplicates via completed IDs, defers final results until remount if required. DOM target is projected from actual recipient bounds by `StudioScene.recipientTarget` and validated again by core; Canvas presents an approximate screen-space equivalent. Generic road taps only steer/swipe.

`v14-recovery.js` holds shared timing, role scale targets, bounded screen projection and deterministic pose keys. WebGL blends current courier mounted IK with articulated recovery poses, independent body and bicycle transforms, plus scaled wheel radius. No new GLB exports required for this implementation; the existing rig is animated at runtime rather than adding authored fall clips. `GameRun.crash` locks forward/steering movement; recovery resumes the current non-intersecting lane. Audio uses existing original fanfare, brief soundtrack ducking, with acknowledgement upon actual delivery events. New diagnostics expose crash, pending delivery and recipient target state read-only. Legacy PDFs remain archival; these editable requirements supersede them.
