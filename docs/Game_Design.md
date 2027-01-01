# खबरवाला (Khabarwala) — Game Design Document

> Baseline v1.2, branding and award presentation revision, 31 December 2026. The canonical title is खबरवाला (Khabarwala). Core scoring and gameplay rules remain unchanged.

This is an editable export of the latest source data in `tools/documentation/quickplay_theme.py`.

## Current runtime supplement — v0.16

The current gameplay and implementation supersede the older cyan-zone and automatically selected route mockups. See [Iteration 17](iterations/17_pink_city_polish_v16.md) for the authoritative regional asset selection, city loader, near-recipient timer, camel gait, day/night settings, paper loss and same-city restart. All actual obstacle falls reset the attempt after recovery; safety braking for animals is nonfatal.

## 01. Game vision & concept

*A cheerful cycle courier races the clock through India-inspired old-town lanes.*

**Illustration:** Illustration 01 | Gameplay concept: courier approaches a cyan delivery mat outside an old-town shop.

### High concept

KHABARWALA is an original single-player quick-play bicycle courier game set in fictional Indian old-town streets. The bike automatically moves forward. Tap left or right to change lane, then tap Deliver when a shop drop zone lights up. One Play tap starts an automatically selected route. Friendly vendors, colorful storefronts and instant parcel rewards bring each bazaar to life.

### Design pillars

One-tap entry, three playable inputs, and a clear street ahead. Readable at speed: bold shapes, clear lanes and color-coded objectives. Joyful mastery: perfect delivery timing, clean streaks and expressive shopkeepers. Invented locations, original characters and a vibrant soft-toon aesthetic; never copy another game’s specific interface or assets.

### Audience and positioning

Players aged 10+; casual arcade, cycling and route-planning fans. Standard run 3-5 minutes; campaign session 15-30 minutes. Friendly controls, vivid stylized buildings and tiny animated details encourage replay. Skilled players optimize route order, combos and cornering.

### Product scope

Mobile web first (portrait, landscape adaptive) and PC web (landscape; keyboard or mouse). Play directly in the browser, no install, account, character selection or pre-run configuration. Target 30 fps mobile and 60 fps desktop on agreed baseline devices. Optional PC native build may reuse the same portable systems. Five Indian-inspired fictional districts.

## 02. Core loop & session flow

*Press Play once, automatically ride, dodge and deliver, then replay.*

**Illustration:** Illustration 02 | One-click core loop, with no blocking tutorial or pre-run menu.

### One-click entry

Visit game URL -> lightweight title screen -> tap/click PLAY (or Enter) -> gameplay automatically. Pick the first available Dilli Bazaar contract for a new player; otherwise choose next unlocked, uncompleted contract or last played route. Auto-select compatible cargo and module. No login, route selection, briefing, loadout, mandatory tutorial, or countdown.

### Second-to-second loop

Bike auto-cruises along the authored street route. Tap Left/Right to shift one lane, dodge cones and carts, line up with glowing shop pads, then tap Deliver once while active. Normal or perfect handoff commits immediately; customer waves and points pop. Auto-continue after every delivery.

### Run loop

A 180 s maximum standard shift begins once the world is interactive. Six stops in first contract; later 8-10. Complete all required deliveries -> immediate celebration/results; or timer expiry -> results. Missed stops may reappear during automatic route loop if time remains.

### Replay loop

Results shows delivery progress, score, medal and one large PLAY AGAIN / NEXT SHIFT action. Tap it once to begin next suggested run, no intermediate menus. Optional district choice and settings remain on home/pause; no required navigation. Automatic safe stopping, restart and recovery keep the ride simple.

## 03. Camera & player readability

*The road must be readable before the player commits.*

**Illustration:** Illustration 03 | Camera framing, forward look-ahead, route edges and approach cone.

### Camera model

Elevated trailing three-quarter camera follows authored route tangent. PC landscape: approximately 55° downward and 30° diagonal, balanced field of view. Mobile portrait: near-centred 50-55° downward to show rider lower-middle and 12+ m ahead; preserve all available lane slots in view. Smooth rotation on bends.

### Framing

Rider in lower-middle, forward street clear, obstacle and delivery pad anticipation visible. Look-ahead based on auto-speed (2-5 m). Fade occluding foliage and awnings. In portrait, crop peripheral building dressing before hiding road; in landscape, reveal extra scenery without changing mechanics.

### Visual hierarchy

Cyan chevrons/pad = upcoming eligible delivery, amber warning plus shape = obstacle, coral = contact, gold rim = perfect timing feedback, violet = optional bonus. HUD is sparse, never obstructs upcoming lane gaps. The art palette supports these cues rather than competing with them.

### Accessibility

Reduced motion removes shake and large sweeps; optional fixed camera, UI scaling, high contrast markers, and widened delivery timing. A 2-button assist automatically delivers in a valid lane. No pause-on-first-handoff tutorial; brief contextual hint overlays only.

## 04. Three-button controls & auto-ride

*Left. Right. Deliver. The bicycle handles forward movement automatically.*

**Illustration:** Illustration 04 | PC keyboard controls and mobile touch buttons, with optional two-button mode.

### Exactly three ride inputs

Mobile WEB: large LEFT and RIGHT thumb buttons plus one DELIVER button on bottom-right. PC WEB: left/right arrows or A/D; Space for Deliver. Tap one lane at a time; one tap is one action. Escape or the small pause icon is a menu utility, not a ride action. No pedal, brake, gear, bell, route-map, cargo or aim button.

### Auto-ride model

Follow authored route centerline and tangent. Three lateral slots when width allows: left, center, right. Original design target: initial cruise 5.0 m/s, max 8.0 m/s; v0.4 arcade tuning uses 10.6–12.2 m/s with a 16 m delivery slowdown lead. Lane changes ease over 0.28-0.36 s; no reverse. Auto-reduce speed for curves, narrow sections, red crossings, eligible pad and fragile cargo.

### Simple input rules

Single press edge shifts one legal lane, no repeated shift from held key. If both left/right pressed in same tick, cancel lateral request. One queued next shift allowed until current move settles. Reject boundary or blocked lane gently with icon pulse; no score penalty. Delivery tap independent of lane change but succeeds only in eligible stable lane.

### Two-button assist

Optional Accessibility toggle: Deliver becomes automatic at valid pad center, leaving LEFT and RIGHT only. Default three buttons retain skill timing. Touch targets at least 56 CSS px, keyboard rebind and left-handed mirrored optional layout. Large touch controls, no multi-gesture requirements.

## 05. Rider & bicycle concept

*A recognizable courier silhouette with modular equipment.*

**Illustration:** Illustration 05 | Original courier and cargo-cycle character development plate.

### Rider design

Original courier character (player-customizable): friendly adult Indian rider, khaki shirt and trousers with red postal-inspired trim, protective helmet, red satchel, practical shoes, expressive eyebrows and rounded limbs. Distinct friendly 1:5 head-to-body stylization; avoid existing characters, celebrity likenesses and brand logos. Gear has purposeful silhouette. Concept variants show cap/helmet and different outfit proportions; unify final rider asset and always equip a helmet during gameplay.

### Bicycle design

v0.4 update: classic Indian utility roadster-style diamond frame, dark green enamel, spoked wheels, mudguards, chain cover, rear rack, lamp and reflectors. Rear rack, crate and lightweight bag are swappable modules. Wheel and crank animations support arcade speed; visible handlebar silhouette and consistent collider.

### Animation states

Idle foot down; push-off; cruise; sprint lean; brake lean back; left/right turn; handoff reach; stumble recovery; success gesture; relaxed results pose. Use blended speed/steer parameters and hand/foot IK or equivalent constraints. Keep recovery light, no injury depiction.

### Customization

Jacket palettes inspired by marigold, teal, indigo, rose and leaf; helmet colors, reflective stripes, basket styles and decals. Colors do not replace route UI semantics. Cosmetics change appearance only and are optional outside quick-play. Contract selects all gameplay stats automatically.

## 06. Parcel & equipment catalog

*Each item changes the handling or decision, not the basic input.*

**Illustration:** Illustration 06 | Original parcel silhouettes, cargo modules and support tools.

### Delivery cargo

Standard box base 100; fragile crate base 150 and requires auto-slow <=3.5 m/s; chilled pouch base 130 before deadline; oversized tube base 160 requires broad pad. Cargo assigned to required/optional stops automatically. Show only active parcel icon near pad; no player cargo management.

### Automatic bike modules

Balanced rack, light bag, cargo basket remain internal tuning presets (capacity and maximum cruise). Contract selects a validated module that fits required cargo; auto-reserve optional parcels only if capacity allows. New player never sees a loadout screen. Refill at depot only if route data explicitly supports auto-refill.

### Automatic helpers

Safety-aware auto-speed cap for curves, crossings, fragile pads; bell/background cue can play automatically when approaching a designated interaction, no button. Recovery/repair patch at safe checkpoint applies automatically once if enabled. Cosmetic gear chosen outside quick-play, not required.

### Object readability

Parcel silhouette, type pictogram and cyan target beacon identify delivery. Eligible stop automatically selects matching cargo unit; one tap commits once. All stops reachable, correct cargo assured by content validation, no manual cycling or route overlay.

## 07. Single-tap delivery interaction

*Align with the cyan pad and press Deliver once.*

**Illustration:** Illustration 07 | Ready glow, one-tap delivery, and immediate celebration.

### Approach window

Each stop has an authored target lane and approach corridor. Auto-cruise slows to <=5 m/s normal or <=3.5 m/s fragile; target beacon turns cyan when in eligible lane, correct cargo, approach and speed. Ready corridor traverses in about 1.2 s, validated during route authoring.

### Single tap

Tap Deliver or Space once while button is glowing cyan; no hold, release, aim or throwing gesture. Within normalized approach phase 0..1, valid tap completes normal delivery; center phase 0.375..0.625 earns perfect bonus (gold rim). Timing measured by position along corridor, not user-held duration.

### Success and recovery

On valid tap, short cheerful parcel transfer animates to shop mat, vendor waves, one score event, stop complete, next beacon activates. Debounce 0.35 s. Auto-continue forward. Wrong lane or early tap: small amber hint, no cargo consumption or combo penalty. Passing entire eligible stop without success breaks streak; loop can revisit.

### Assist

Two-button mode auto-delivers at midpoint when aligned. Optional widened perfect band (45%) and reduced motion. Assist-specific personal best category if desired; campaign progression unchanged. Hard collision in same tick takes priority over handoff.

## 08. Scoring & medals

*Transparent performance: skill, safety and route decisions.*

**Illustration:** Illustration 08 | Score breakdown dashboard and medal scale.

### Formula

Per successful delivery: base(type) × combo multiplier + precision bonus + on-time bonus. Precision: normal +0, perfect +50. On-time priority +30. Combo multiplier = 1 + min(streak before success, 4) × 0.25; apply floor to multiplied base. Example: standard, streak 2, perfect, on-time = 230 points.

### End-of-run calculation

Final score = total delivery points + 15 × eligible seconds remaining (cap 60 s) + safety bonus (300 if no hard collisions) + completion bonus (200 if all required stops complete). Clamp at >=0. No double bonus after retry or checkpoint replay.

### Medals

Contract-specific Bronze/Silver/Gold via calibrated thresholds. Bronze also needs >=60% required stops; gold requires all required stops and <=1 hard collision. A route completes immediately when all required deliveries are done; time-out results may qualify if minimum achieved. No mandatory depot return. Initial 8-stop thresholds 850/1450/2300.

### Combo & feedback

Completed delivery increases streak by 1; hard collision, expired priority or passing a missed required stop resets it. Early or invalid Deliver taps do not reset streak and never consume cargo. Quick score pop on success, gold rim on perfect; combo shown as small multiplier near score.

## 09. Run rules & regulations

*Consistent rules define a fair arcade contract.*

**Illustration:** Illustration 09 | Road rules, stop restrictions, safety and recovery signs.

### Win / end conditions

Run ends immediately on all required stop deliveries or timer expiry. Bronze or higher needs contract minimum completion (at least 60% required) plus score threshold. No manual return-to-depot objective. Below minimum, show earned points and capped rewards, no medal; one tap Play Again.

### Stability and recovery

Start with 3 pips; hard collision costs one, auto-slow/1.1 s recovery and immunity. At zero, teleport to nearest safe activated checkpoint, restore one pip, add 12 s time penalty and clear combo while retaining completed deliveries and remaining cargo. No manual respawn screen.

### Traffic safety

Soft contact slows only; hard barrier or designated cart impact recovers. Auto-brake before red crossing if all legal paths closed, resume automatically when open. Lane shift blocked if no safe legal slot. Always telegraph hazards; no intentional harm or collision score.

### Timing and pause

Clock counts active ride/recovery only (including automatic waiting within route schedule). Background browser tab, loss of focus and manual pause freeze time. Resume with one tap. Retry resets cargo/score by same seed. Replayed or duplicate result never awards twice.

## 10. Contract progression & difficulty

*Unlock skill challenges in a predictable progression.*

**Illustration:** Illustration 10 | District progression path with medal gates and challenge variants.

### District structure

Five districts, each with three authored contracts and optional repeatable challenge. One click Play auto-selects next uncompleted available contract; first Dilli Bazaar always works. Earn bronze on two contracts to open next district. District selection is optional, not required to launch.

### Difficulty curve

D1 Dilli Bazaar: 6 stops, wide safe bends. D2 Pink City Lanes: 8 stops, shop crossings. D3 Ghat Quarter: sloped lanes and tight turns. D4 Pete Market: lively carts and gates. D5 Lantern Chowk: dusk, priorities and mixed surfaces. All are fictional layouts inspired by regional architecture.

### Challenge variants

Standard 180 s shift by default; relaxed +60 s, practice and express modes may open from optional district screen after core launch. No choice required for Play. Easy first 5 s and safe first delivery. Optional dhaba loop uses same controls.

### Tuning knobs

Per contract: required/optional stops, duration, pad width, priority deadlines, hazard frequency, traffic schedules, grip and medal thresholds. Teach a single new interaction before pairing with another. Ambient decoration is never a required hazard.

## 11. District & route design

*Compact, branching neighborhoods favor route literacy.*

**Illustration:** Illustration 11 | Original top-down Dilli Bazaar route sketch with depot, branches and pads.

### Lane metrics

Design authored one-direction route spline/circuit through a fictional street grid. Rideable road width roughly 4.8-6.0 m for three slots, each lane center spacing 1.4-1.8 m; narrow areas may use two/one slots with advance merging. Bike capsule radius ~0.55 m. 2.2 m customer pad clearance.

### Authoring pattern

Path follows one main loop with six to ten stop corridors attached to left/right lane IDs. Curved road, lane shift windows, hazard telegraphs and safe recovery anchors. Auto-follow junction direction; no map choice in MVP. Later branches only if automatically chosen by authored rules, with same inputs.

### Route validation

All required pads reachable with valid lane transitions, physical clearance and auto-speed caps. Never reduce lane count without preview/merge transition. Hazards enforce at least one safe lane or an automatic stop and safe restart. Ensure ready windows ~1.2 s at capped speed.

### Navigation affordances

Large world-space route chevrons, cyan active pad icon and next shop silhouette. Input is lateral lane slot only. Stop ID hidden unless needed in debugging. No mini-map, manual route selection, or waypoint overlay during normal play; show progress 3/6 instead.

## 12. District concept: Dilli Bazaar

*Old Delhi-inspired fictional lane: arched storefronts, bustling shops and warm colors.*

**Illustration:** Illustration 12 | Dilli Bazaar: original old-town buildings and a welcoming bicycle delivery lane.

### Visual setting

Weathered plaster, sandstone arches, balcony jharokhas, narrow painted shutter fronts, small chai and snack stalls, fabric awnings, rooftop tanks and balcony plants. Marigold, cream, coral and teal give an energetic look. Stylized architecture is inspired by old Delhi, not an exact street.

### Gameplay ingredients

Six stops: tea kiosk, kirana, home, parcel counter, flower seller and snack shop. Wide lanes, obvious depot landmark, walkers behind sidewalks and a safe opening stretch. First-run teaches two lane taps and single-tap delivery during live ride. Auto-slow near first pad; no briefing or manual brake.

### Modular art kit

2 m/4 m ground shop bays, repeatable upper-floor plaster panels, inset arches, metal shutter, wood balcony rail, awning, door, weathered decals and roof trim. Use gentle shape exaggeration and grounded contact shadows. Decorations do not obscure pad rings.

### Sound and fun

Chai kettle hiss, light market murmur, bicycle bell, cloth-flap loops and an original bouncy percussion/melody. Friendly proprietor reacts to accepted package; no real brands or existing music. Background characters are noncolliding unless designated hazard.

## 13. District concept: Pink City Lanes

*Jaipur-inspired pastel heritage architecture, arcades and textile stalls.*

**Illustration:** Illustration 13 | Pink City Lanes: painted pink façades, ornamental balconies and curved courier street.

### Visual setting

Rose and terracotta plaster, ornate arched windows, sandstone lintels, stylized jaali lattice, painted wooden shutters and colorful textiles. Teal accents and marigold garlands separate interactable shops from scenery. Fictional district, not a copied monument or historical layout.

### Gameplay ingredients

Eight stops, signal-controlled crossings, pedestrians on perimeter paths, temporary market setup zone and marked safe lane gaps. Transition telegraphs appear at least one second ahead; bicycle automatically waits if all lanes blocked. Left/right inputs shift to safe opening.

### Level logic

Authored crossings have guaranteed safe gaps. Sidewalk NPCs remain background unless designated hazards. Curvature changes automatic cruising speed; lane shift slots remain readable. Active drop is beside doorway with clear cyan pad, correct lane and ready interval.

### Asset production

Modular arch tops and pillars, carved-window silhouette, stone trim, bright doors, textile racks, fabric canopies, small planters and painted shop symbols. Keep ornate details in color/normal maps while preserving a bold chunky outline. Gold trails in mood studies are illustrative only; use cyan for active in-game routing.

## 14. District concept: Ghat Quarter

*Varanasi-inspired sloping old-town homes, narrow curves and terraced skyline.*

**Illustration:** Illustration 14 | Ghat Quarter: fictional stone terraces, clay pots and a protected riverside route.

### Visual setting

Stacked cream and rust-colored homes, clay pots, terraced background steps, warm stone walls, railings, shaded chai kiosk and distant water. The river and ceremonial areas are scenery, never obstacles or delivery platforms; portray cultural landmarks respectfully.

### Gameplay ingredients

Automatic slope/curvature speed modifier; gradual climbs and descent curves vary rhythm. Broad protected route stays physically separate from steps and river edges. Narrow track merges supported with visual lead time; no manual throttle or brake.

### Rules and hazards

Parapets block unsafe edges; ground marks warn of wet cobbles. Automatic safe speed cap before curves. Tire streak and warning icon as traction cue. Initial maximum slope 12 degrees for standard routes; narrow sections always have safe lane or automatic wait.

### Readability

Keep a clear camera corridor with occlusion fades for tall houses and awnings. Place directional pictograms before switchbacks. Terraced building silhouettes distinguish elevation. Optional photo landmark stop is safely placed near a broad plaza.

## 15. District concept: Pete Market

*Bengaluru-inspired old market pocket with flower sellers and produce carts.*

**Illustration:** Illustration 15 | Pete Market: tiled storefronts, flower baskets and a safe market-side courier lane.

### Visual setting

Traditional tiled or corrugated roofs, painted metal shutters, flower garlands, vegetable crates, banana leaves, banyan foliage, old shopfronts and local roadside eatery counters. Rich greens, yellow-orange flowers, turquoise doors and warm pavement catch sunlight.

### Gameplay ingredients

Eight to ten stops, flower cart pullouts, service cart cycles and wide delivery pads. Moving carts use authored tracks. Market loop with obvious side gaps and automatic junction routing. Player only shifts lane and taps Deliver; no alternate route menu.

### Hazard specification

Service cart activates with beacon, fixed start/end waits, and no spawn within unsafe rider radius. Parked auto-rickshaws and scooters occupy designated bays. Gates remain open while rider is inside threshold; alternate route available when lane blocked.

### Asset kits

Flower stall, produce cart, covered eatery, metal serving vessels, service cart, curb paint, tiled roof pieces, painted pillar, lamp post, tree canopy, crates and road mat. Main delivery lane remains intentionally uncluttered even in busy market art.

## 16. District concept: Lantern Chowk

*Lucknow-inspired old-town dusk with festive warm lighting.*

**Illustration:** Illustration 16 | Lantern Chowk: dusk street with carved arches, little restaurants and glowing lights.

### Visual setting

Sandstone-inspired arches, old painted storefronts, warm glowing snack shops, string lights, festive flags and amber windows. Indigo sky and violet shadows complement saffron highlights. Keep generous ambient light so navigation never depends on glow alone.

### Gameplay ingredients

Ten stops, three priority windows, mixed grip surfaces, alternating crossings and two shortcut branches. Combine previous interactions without introducing unseen hazards. An optional dhaba at route end offers a cheerful visual finale.

### Lighting rules

Baked or precomputed indirect light for façades, carefully bounded real-time shadow near rider, emissive sign accents and small bloom. Color-coded objective mat always cyan; warning amber with shape cues. Reduced-motion disables flashing and strong pulse.

### Mastery challenge

Gold asks clean lane changes, precise priority handoffs and fast completion before timeout. Timer ends on all required deliveries; no manual depot return. Optional relaxed/assist mode uses same one-click entry and controls. Dusk routes retain safe readable gaps.

## 17. NPCs, hazards & behavior

*All threats telegraph and recover; no harmful gameplay.*

**Illustration:** Illustration 17 | Safe roadside encounter with parked auto-rickshaw, cart and clear path.

### NPC roster

Friendly customers, chai vendors, flower sellers, cooks, grocery shoppers and walkers follow authored sidewalk routes. Cyclists and service carts travel assigned paths. Delivery customer waves while bike approaches valid pad. No NPC is a target; animals remain behind barriers or in scenery.

### Static hazards

Cones/puddles: soft slowdown. Bollards/fences: hard collision if above threshold. Parked rickshaw or scooter: designated hard obstacle outside safe lane. Closed gate: visible early warning. Decorative items such as pots and flower bundles use noncollision layers unless deliberately marked.

### Dynamic hazards

Crossing amber countdown; pedestrians stop at marked endpoints. Service cart uses beacon and short horn cue. Spawn outside safety radius and reserve corridors. Apply hard collision before handoff when same tick. Treat vehicles as playful predictable hazards, not actual street chaos.

### Fairness

Never spawn obstacle within 8 m of immediate path. Deterministic schedules and safe gaps or alternate routes. Test palette variants, reduced motion, audio-off. Keep traffic icon and warnings readable over colorful buildings and bustling visual dressing.

## 18. Live gameplay HUD: PC and mobile

*The bazaar fills the screen. Only three large touch controls and essentials remain.*

**Illustration:** Illustration 18 | Desktop 16:9 and mobile portrait HUD, delivery-ready state; original menu art and labels.

### Top glanceable HUD

Top-left parcel progress 3/6 and timer; top-right score 1,240 + small x1.5 multiplier and Pause utility. Stability: three compact pips near score only; hide complex inventory, map and gear stats; v0.4 adds a compact remaining-paper count and retains the prototype speed readout. No decorative badges if no meaningful state.

### Mobile control layout

Two thumb controls Left/Right at bottom-left, large round Deliver at bottom-right. Inactive neutral icon; cyan READY ring and gold rim for perfect phase. Keep minimum 56 CSS px hit targets, 12 px gaps, browser safe insets and unobstructed route area between.

### PC control layout

Keyboard A/D or arrows, Space = Deliver. Compact keycap hints shown for first run or on focus change; no giant mouse steering overlay unless touch device detected. Pause icon accessible to mouse or Esc. Keep route cues on road rather than a mini-map.

### Instant feedback

Score pop and perfect sparkle last <1 s; soft amber hint for invalid tap. Customer wave and parcel transfer are cosmetic. Priority warning only near deadline. Never block normal play; show one contextual hint at a time. Reduced effects maintains all essential cues.

## 19. Home menu: one-click Play

*The primary action starts gameplay immediately; all other actions are optional.*

**Illustration:** Illustration 19 | Original mobile portrait and PC landing screens with a single prominent Play action.

### Primary entry

On page load show hero art with the bilingual Khabarwala wordmark, one large marigold PLAY button, and minimal optional Districts and Settings actions. No profile prompt, tutorial gate, difficulty chooser, loading confirmation, or character selection. First focus = Play; Enter activates it.

### First-time and return flow

Default: Dilli Bazaar/Morning Parcel Run. Returning player: auto-next unlocked incomplete route, otherwise last playable. Click/tap Play -> preload/validate if needed -> auto ride directly; no second confirmation or Start Shift button. No sign-in or install required.

### Visual direction

Original ornamental arch logo with hand-painted teal, marigold and rose accents; Indian architectural hero image, warm color gradients, bold chunky type, large friendly primary action, restrained corner buttons. All copy actionable; open background remains visible.

### Browser launch behavior

Play activation requests audio permission through user gesture and starts exactly one pending run. If assets already ready, transition directly; cold loads display inline progress then auto-enter as soon as ready. No mandatory countdown. Reduced motion instant transition.

## 20. Districts: optional side screen

*Choose an Indian city-inspired neighborhood only when the player wants to.*

**Illustration:** Illustration 20 | Optional district carousel/list, lock states, direct route Play in PC and mobile layouts.

### Optional exploration

Home secondary Districts launches a simple illustrated district picker. Show five region cards: Dilli Bazaar, Pink City Lanes, Ghat Quarter, Pete Market, Lantern Chowk. Display selected card artwork, medals and unlock status; no forced map preview or contract setup.

### Direct start

Selecting an unlocked card’s PLAY button starts its suggested contract immediately. Card selection alone preview updates art; no separate briefing or confirmation. Locked card explains requirement (2 bronzes in previous district); button disabled. Default Play remains fastest path.

### PC / mobile layout

Desktop: two to three cards or a horizontal scroller with district title and direct Play. Mobile: one selected art card with touch swipe/left-right optional picker; all navigation also accessible through visible prev/next controls. Maintain distinct ride controls only in actual game.

### Best and error states

Present medal/progress only if meaningful, e.g. 2/3 shifts completed or locked. Invalid route data: disabled Play with clear error and Back; default route still available. No empty save prompt, no login requirement.

## 21. One-click loading & automatic start

*A loading state is not a second confirmation; gameplay starts itself when ready.*

**Illustration:** Illustration 21 | Cold-load progress state followed automatically by the first safe riding section.

### Warm path

If shell and district bundle ready, Play immediately creates session, selects auto cargo, enables simulation at spawn and starts clock. Initial route has safe 5 s, short contextual auto-ride hint. No countdown, separate Start, or mandatory briefing. Aim warm start <=1.5 s from Play to interactive, subject to profiling.

### Cold path

If assets not prepared, use a lightweight progress overlay over colorful bazaar scene with actual load progress or indeterminate bar. Show one concise message: “Opening the bazaar…”; suppress gameplay controls until ready. Auto-enter gameplay after load completes without another tap.

### Error handling

Only genuine failure presents Retry or Back. Retry repeats pending start with one click; success auto-plays. If browser requires audio interaction, initial Play is user gesture; game remains playable muted if audio blocked. No blocking permissions popup, no install prompt.

### Session integrity

Disable Play immediately after click to stop duplicate runs; use generation/cancellation on repeated actions. Save is read locally before route choice. Clock begins only when playable, pauses on browser background. A warm or cold route must reach the same initial state.

## 22. Pause and resume: keep it simple

*A small pause utility freezes the run and gives one-tap Resume.*

**Illustration:** Illustration 22 | Paused game overlay on PC and mobile: Resume, Restart, Settings, Home.

### Pause overlay

Freeze sim, timer, input and hazard schedules. Screen overlay over dimmed live scene. Main action RESUME in marigold; secondary Restart and Home (confirm loss only for abandonment), Settings as small link. Escape or pause icon resumes. No complex in-run menus.

### Resume behavior

Resume same run/position with a short safe input reset, no countdown. Browser background or focus loss automatically pauses; on return show Resume so user does not accidentally drive while tab not focused. Holding old input does not carry through.

### Device adaptation

Pause button top-right outside ride control region, large enough for touch. Keyboard Esc and mouse; allow focus trap and screen-reader label in menu. Overlay and controls remain inside safe areas, scaled on orientation change.

### Settings remain optional

Audio, accessibility, visual quality and control layout accessible outside gameplay. No required choices before Play. A selected 2-button assist applies on resume at next safe simulation boundary. Save preferences locally; no account.

## 23. Results: one-click replay

*Reward the run, show the score and invite immediate next shift.*

**Illustration:** Illustration 23 | Rich but minimal result screen with medal, deliveries, score and Play Again.

### Results essentials

Show medal or shift complete, large final score, parcels delivered and best improvement if any. Show earned coins/XP only when useful; detailed breakdown under optional details. Incomplete still friendly; highlight next actionable tip, not punishment.

### Reward economy

XP = 20×required + 10×optional + medal bonus (50/100/150). Coins = min(floor(score/100), 50); incomplete cap 10. Unlock cosmetic assets only. Result commit idempotent by run UUID; no ad, shop or account gate before replay.

### Primary action

PLAY AGAIN starts next recommended route if completed or same route if incomplete; one click/tap from results to auto ride. Secondary Home and Details; optional Next district through district screen. If save fails, allow retry of save or replay without persistence; no duplicate rewards.

### Friendly feedback

Celebrate completed shifts with a trophy and original 4.8-second festive fanfare; earned medals get a clearly named bronze, silver or gold badge. Show reward amount and confetti with a static reduced-motion alternative; respect audio mute. Play Again is active immediately after the result commits.

## 24. Learn during the first ride

*A contextual tutorial that never blocks the one-click game start.*

**Illustration:** Illustration 24 | In-world first pad hint and the three ride controls during normal gameplay.

### Immediately playable

New player enters first contract after Play with automatically moving bicycle. First 5 seconds safe and clear. Tiny “Tap LEFT / RIGHT” hint when safe lane shift appears; first slow wide pad displays “Tap DELIVER” when ready. No separate tutorial level, mandatory completion, dialog, or countdown.

### Teach by feedback

Successful lane move -> hint disappears; successful handoff -> celebratory point pop. If player misses first pad, automatically continue loop and show brief next opportunity; after repeated misses offer timing assist in pause/settings, not blocking gameplay.

### Adaptive hints

Touch labels match buttons; keyboard shows A/D and Space. Show one hint only, dismiss after action or timeout; never cover road, arrows or pause. Auto-delivery assist replaces Deliver instruction with “Ride through glowing pad.”

### Acceptance

Play without prior instruction within one click. First 10-second observation validates users understand auto-forward and can change lanes. No gating route unlock or settings on tutorial completion. Store seen hint IDs locally and permit reset in Settings.

## 25. Art, VFX & audio guide

*A cohesive original low-poly visual language.*

**Illustration:** Illustration 25 | Original regional building kit with arches, windows, parapets and saturated toon materials.

### 3D cartoon style

Chunky rounded proportions, bevel accents, broad painterly color blocks, subtle hand-painted variation and expressive objects. Soft diffuse/cel ramps, baked or real-time ambient occlusion, gentle rim light, warm highlights/cool shadow palette and minimal specular streaks. No exact imitation of a released game shader or assets.

### Palette and readability

Marigold #F9B83D, mango #F47D47, turquoise #27A7A2, terracotta #BE5947, indigo #37567F, rose #E77995, leaf #73AF73 and warm sand #F3D2A0. Route/cyan, warn/amber with pictograms, collision/coral, optional/violet remain reserved UI semantics.

### Asset targets

Rider 8-12k triangles, bike 3-5k, buildings 1-3k, props 100-700, NPCs 2-4k. Use modular bays, roofs, arches, trim and decals, 1K/2K atlases and shared material families. Use LOD/instancing, bounded shadows and simplified colliders. Fine texture detail must not distract.

### VFX and audio

Delivery: expanding ring, parcel sparkle, vendor wave. Brake: small stylized dust, softened haptic. Warning: gentle visual chevron. Original music and ambience with light rhythmic accents, kettle/soft bells, market murmur. Produce/license art, fonts, icons and audio; no reused game recordings.

## 26. Production scope & acceptance

*A practical roadmap from vertical slice to content-complete.*

**Illustration:** Illustration 26 | Milestone timeline with vertical slice, content, polish and release.

### MVP scope

Web-first mobile portrait/landscape and PC browser landscape: Dilli Bazaar, three contracts, 6 stops minimum, auto-ride lane motor, 3 ride inputs, one-tap handoff, three hazard families, home/HUD/pause/results/loading/optional districts/settings and local save. No pre-run briefing/loadout.

### Production phases

Weeks 1-2 blockout: browser boot, auto lane, single-tap pad, orientation and touch. W3-4 vertical slice: score, hazards, one-click UI, local save, original art. W5-7 district content, shader tier, browser perf. W8-9 QA/accessibility and deployment. Estimates subject to team/asset decisions.

### Acceptance

First-time Play opens interactive run without additional required input; warm p95 <=1.5 s target. Exactly three default gameplay actions; two with assist. Phone/desktop no clipped buttons; all stops reachable, no duplicate reward, pause/background safe. Target mobile 30fps and PC 60fps on agreed devices.

### Open decisions

Baseline Android/iOS browser and PC hardware, render backend and engine adapter, asset bundle budgets, shift timing, final route count, analytics consent, audio rights. Validate data and assist behavior by playtest. No finished game or measured performance is assumed.

## 27. Roadside dhaba concept

*Indian roadside food stop with a welcoming delivery bay.*

**Illustration:** Illustration 27 | Dhaba concept: charpai seating, tandoor corner, steel utensils and colorful shade canopy.

### Art brief

Fictional rustic Punjabi-style dhaba near old-town connector road. Use warm lime-washed brick, saturated green and yellow painted trim, red cloth canopy, charpai seating, stools, steel thali, tumblers, earthen pots and a shaded counter. Tandoor is visual-only behind a safe wall; no gameplay involving flames.

### Gameplay integration

Wide curve opens toward a curbside pad. Cook waves on success; optional fragile spice crate triggers automatic low speed. Tap Deliver once when cyan ring active. Painted pad separate from furniture and parked vehicles; auto-checkpoint repair if route enables.

### Modular set

Open-front kitchen bay, counter unit, roof/awning, leaning stool, charpai, truck parking bay prop, kettle, food tray and wall tile. Keep distinctive silhouettes and visible color blocks. Layer colliders on perimeter/posts only; seating is behind marked buffer.

### Fun beats

Steam puff above kettle, cook flips a flatbread in background, customers nod or wave, playful parcel sparkle. All animated dressing cosmetic and pooled; never forces unsafe contact.

## 28. Chai and snack kiosk

*A small shopfront with instantly readable props and delightful animations.*

**Illustration:** Illustration 28 | Chai kiosk concept: kettle, tumblers, samosa and jalebi counter, painted door.

### Art brief

Compact corner kiosk with blue or teal shutters, worn cream plaster, wooden display counter, brass or steel kettle, glass tumblers and sweet/snack shapes. Keep storefront scale stylized: exaggerated kettle, cloth band and warm glow.

### Gameplay integration

Standard and chilled pouch stop. Auto-select cargo and tap Deliver when cyan marker active; proprietor smiles and tiny sparkle. Icon order board optional ambience. Core timing indicated through button state and pad, not unreadable shop textures.

### Modular set

One 2 m kiosk mesh, 2 shutter variants, counter, snack display, kettle, tray, bench, bulb, awning and decorative signs. Use simple geometry for food shapes; avoid real brand labels and repeated clutter.

### Shader notes

Matte painted plaster, slightly brighter satin kettle, warm low-cost interior glow, stylized soft shadows. Use muted ambient dust and a short looping steam effect with option to reduce particles.

## 29. Kirana shop and general store

*A colorful miniature neighborhood grocery delivery destination.*

**Illustration:** Illustration 29 | Kirana shop concept: shelves, jars, sacks, wooden counter and painted shutters.

### Art brief

Open storefront under faded cream and emerald paint; shelves of fictional household packs, sacks, oversized retro jars, tin containers and crates. Use bold simple color blocks rather than tiny text. Shopkeeper with a friendly expression, no brand logos.

### Gameplay integration

Nearby shop accepts standard box or tube. Artist authors lane and clear delivery corridor; bike automatically slows. Player taps Deliver once when ready. Correct parcel selected automatically; no cargo screen.

### Modular set

3 m storefront, shelf inserts, shutter variants, wooden counter, jars, sacks, delivery mat, storage racks. Add removable prop clusters controlled by density setting and visibility budget.

### Readability

Place cyan pad on clear pavement; keep shop colors from mimicking pad/warning color. Window silhouettes help players locate shop quickly from camera above the road. Ambient packets/containers are decorative, not collectible clutter.

## 30. South Indian roadside eatery

*A bright local canteen and tiffin-stop visual kit.*

**Illustration:** Illustration 30 | Eatery concept: tiled roof, open counter, idli/dosa cues and stainless steel vessels.

### Art brief

Fictional small roadside vegetarian eatery with tiled roof, warm yellow or pink walls, banana-leaf food shapes, steel vessels, colorful shutters and simple outdoor tables. Exaggerate food serving shapes and warm counter glow for cartoon appeal.

### Gameplay integration

Chilled pouch and standard stop, optional express deadline. Marked rider lane and pad; auto-slow and one-tap delivery. Staff waves and success ring; seating behind sidewalk boundary.

### Modular set

Roof pieces, open-front counter, idli tray, dosa griddle silhouette, stainless pots, water jug, stools, banana-leaf decal and doorway. Avoid animated cooking gameplay; props are cosmetic, original forms.

### Art direction

Matte colors with smooth bevels; selective specular on steel vessels, broad shadow ramp, ambient bounce. Keep indoor/outdoor contrast balanced so storefront remains visually legible at noon and dusk.

## 31. Street prop and storefront kit

*Reusable assets to populate distinct Indian-inspired old-town streets.*

**Illustration:** Illustration 31 | Prop kit: awnings, pushcarts, scooters, flower and fruit carts, crates and benches.

### Shopfront variants

2 m/4 m modules for shuttered shop, open counter, plain plaster store and balcony above. Recolor awning stripes, arch inserts, shutters and railings. Make unique landmarks through combinations, not dozens of bespoke meshes.

### Street props

Parked auto-rickshaw/scooter designated in safe bay; pushcart, flower cart, produce basket, milk can, crate, rope barrier, bollard, bench, roof tank, stair rail and curb decal. Provide collider class and hazard icon in asset metadata.

### Production rules

Snap grid 1 m, sensible floor-to-floor height and origin at ground contact; separate playable collider/pad anchor from visual mesh. Shared material families, palette variants, LODs, atlas UVs and instance IDs. Avoid tiny readable signage and actual commercial logos.

### Density budget

At run speed favor uncluttered road silhouette. Benchmark props per block based on draw calls and GPU frame time; use baked lighting and instance-heavy dressing. Quality tiers reduce decorative density only, never active hazards.

## 32. Friendly neighborhood cast

*Original expressive residents for the Indian setting.*

**Illustration:** Illustration 32 | NPC concept lineup: vendor, shopkeeper, shopper, mechanic and dhaba cook.

### Characters

Chai vendor with apron, flower seller, grocery shopper with cloth bag, bicycle mechanic with tool belt, dhaba cook with simple apron. Diverse adult ages and silhouettes; family-friendly, respectful expressions and invented character designs.

### Behavior roles

Customer: idle, wave, accept parcel, celebrate. Background vendor: idle, stir, arrange goods. Walker: follow sidewalk, wait at crossing, resume. Mechanic: scenic or checkpoint cue. Interactions communicate route opportunity rather than dialogue-heavy quest.

### Rig and animation

Shared body rig families with scalable silhouette; idle, walk, turn, gesture and accept-pose clips. Low-cost facial expression states; no individual physics on clothing. NPC paths and timing remain deterministic for active hazards.

### Readability and inclusion

Clothing palettes varied and warm; don't assign hazard status based on clothing, age or identity. Use explicit shape icons and marked crossing state. Keep crowd behind barriers except designated, telegraphed walkers.

## 33. Dhaba road and sunset connector

*A scenic mastery loop that feels playful without requiring extra game systems.*

**Illustration:** Illustration 33 | Panorama: roadside eateries, parked decorated truck, rooftop tanks and broad sunset route.

### Art brief

An original fictional town-edge panorama: rustic painted walls, old restaurants with open seating, banyan tree, rooftop tanks, parked decorated truck, warm sunset and long curved street. Bright shadow colors, friendly exaggerated architecture, broad usable roadway.

### Route opportunity

Optional scenic loop on a later district. Wide lane, two clear delivery approaches, a gentle automatic speed curve and readable safe lane slots. Parked truck scenery. Player follows route automatically; only lateral lane shifts and Deliver.

### Lighting and atmosphere

Golden directional light, cool lavender shadow ramp, soft ambient contact, low haze on background silhouettes. String lights and shop glow remain subordinate to the active pad. Dust particles bounded and unobtrusive.

### Production note

Reuse dhaba, kiosk, roadside prop, foliage and building kits. Route may be a stretch goal, not extra district requirement. Retain 180-second standard pacing and existing input, scoring, collision and save rules.

## 34. Settings and accessibility screen

*Optional adjustments, never a precondition to Play.*

**Illustration:** Illustration 34 | Original settings UI in desktop and mobile web layouts.

### Default-ready settings

Play works with sensible defaults. Settings: sound on/off, music/SFX levels, quality Auto/Low/High, reduced motion, control side, 2-button auto-delivery assist and keyboard rebind. Keep core settings simple; advanced controls hidden under accessible accordion.

### Mobile and PC layout

Mobile portrait vertical scroll sheet with safe-area padding, labeled switches and visible Back. Desktop centred panel with same settings and keyboard focus. No fullscreen/install request required. Orientation auto-adapts; allow fullscreen only as voluntary action.

### Two-button option

When Auto-deliver follows correct lane window, hide Deliver control and keep Left/Right. Default remains 3 buttons; option can be changed between runs or while paused, effective on safe resume. Explain score category if needed, not campaign restriction.

### Persistence and validation

Settings saved locally, fail gracefully if storage blocked. Use high contrast state + label, touch targets >=44 CSS px, arrows and keyboard focus. Back returns to home or pause without launch; Play remains available without visiting Settings.

## 35. Responsive UI design system

*One UI language, two responsive layouts, three ride actions.*

**Illustration:** Illustration 35 | Indian-inspired palette, typography, button states, and responsive layout tokens.

### Visual tokens

Deep ink #203747, marigold #F9B83D, rose #E77995, teal #128780, cyan #54D2CB, terracotta #E76D4B, sandstone #F3D2A0. Primary action marigold with deep text, secondary teal, objective cyan ring, perfect gold edge. Soft bevel, subtle shadow, decorative arch/pattern only where it aids identity.

### Touch and keyboard

Ride controls 56 CSS px minimum, preferred 68-76, 12 px gap; menu controls 44 CSS px minimum. PC supports keyboard and mouse, Enter activates Play, Escape pause/back, A/D or arrows and Space. Keycap hints optional after first run. Controls safe-area anchored, not tied to render pixels.

### Responsive behavior

Portrait 360×800 CSS test; landscape mobile 740×360; desktop 1280×720 plus 1366×768, ultrawide. Adapt aspect and FOV, not route rules. No horizontal scroll; lock outer scrolling during active ride only. Reflow HUD to avoid camera occlusion; landscape reuses touch buttons.

### Interaction rules

Buttons have idle/focus/pressed/disabled states, high contrast text, no inert decorations. Warm start direct; cold progress automatically enters. Loading and error meaningful. No second Play, forced menu, ad overlay, login or countdown. All screens maintain original Indian-world art direction.

## Prototype art update — v0.5

The Marigold stall customer is a full-figured Indian aunty in a bright sari, with a large red bindi, gold jewelry, marigold basket and garland. The chai and flower vendors retain banyans and checked lungis. The courier uses a fictional postal-inspired uniform with no official postal marks. Preserve the original characters, distinctive silhouettes and role-specific actions. See [the skinned cast iteration](iterations/05_skinned_indian_cast.md).


## Current gameplay amendment — v0.14 (Iteration 15)

This section supersedes conflicting legacy controls, assist, delivery pad and collision rules above.

1. One-click Play → automatic ride → steer left/right → identify red pin and blue recipient outline → line up with the person on that side → tap that person (or Space for that same visible target). Tapping empty street, wrong characters or the generic lane does not deliver. No auto-delivery in the live build.
2. Pick-up at 0.19 s, release at 0.43 s, recipient arrival at 0.82 s. Rack visually reduces on pickup; points/cargo commit exactly once on arrival. Failed pre-release throw restores the newspaper; a released paper can arrive during a fall.
3. Non-animal hard contact: fall → ground contact → get up → lift cycle → remount (2.4 s). Soft contact gets a shorter recovery (1.65 s). Bike halts, steering locks, shift time continues and the previous stability/penalty rules remain. Animals remain protected through emergency braking, not violent contact. Resume acceleration after recovery.
4. Recipient waves, visual celebration, short original fanfare and score feedback at actual arrival. Full completion trophy/fanfare stays separate; mute/reduced-motion respected.
5. Human proportions: courier and roadster as a mechanically coherent assembly at 83% of former scale. Vendor/pedestrian role targets 1.56–1.77 m. Volume and shape diversity preserved. Cars, dog and cow retain v0.13 behavior/assets. Gameplay weight derives from slowed lane transitions, impact pause, remount and acceleration — not simply higher top speed.
6. Exact Latin game title: **Khabarwala**; retain the approved bilingual brand graphic. Target: sustained 60 FPS on mobile; manual QA must verify actual WebGL screen proportions, action readability and performance.
