# Iteration 16 — Khabarwala v0.15: Pink City, timed delivery and lighting
**2 January 2027**

## Gameplay requirements
- Main menu route selector: Dilli Bazaar or Pink City (Rajasthan-inspired). The selected route is persisted; switching routes reloads the game to release the prior GPU scene.
- Settings: Day, Night or Auto Cycle, persisted independently of route. Auto Cycle progresses from day to night at 90 seconds and back to day at 180 seconds based on simulation time; fixed selections do not change. Pause freezes run clock.
- Delivery: a red circular countdown anchored above the target person. The 2.6-second window starts at a speed-dependent approach distance. Tap the intended recipient from the correct lane; wrong person or incorrect lane rejects delivery. No delivery-induced braking. Expiration is a miss, resets the streak and offers a later-lap retry without consuming paper. Points and cargo commit once at paper landing; a collision before release cancels the throw.
- Dramatic collision: airborne separation, tip-over, ground contact, get-up and remount with camera impulse/dust. Hard recovery 2.65 s, soft recovery 1.65 s; animal avoidance uses nonviolent emergency braking, not animal collision damage. A stationary camel/buffalo is safely bypassed after a delay.
- Recipient celebration: original fanfare, authored wave, four-color particle burst at the recipient on delivery. Reduced motion removes decorative particle/impact motion.
- The newspaper is a thin layered folded sheet, curved edges and ink columns, thinner rack stack reducing after pickup/landing.
- Dilli retains the fuller charcoal buffalo (geometry deformation from the weighted v13 mesh), while Pink City substitutes a newly built single-hump camel GLB: weighted mesh, original saddle, Idle and Walk clips. The camel remains stationary in gameplay; its Idle clip moves head, neck and tail. Dog lateral crossings and animal clearance are retained.

## Pink City art direction
Rose/terracotta facades, cream borders, arched and lattice windows, projecting jharokhas, chhatri skyline, painted market awnings, sweet stalls with trays, blue pottery, textiles and bangles. Six regions named Johari Bazaar, Haveli Lane, Chhatri Chowk, Rose Palace Road, Bangle Market, Saffron Gate. Six themed recipients (including mithai seller), pagdi variants, sari vendor. Pottery, textile carts and market barriers replace selected hazards; camel replaces buffalo. The region uses the existing curved road and obstacle timing framework, not a completely unique spline.

The original art board is aspirational concept art, not a rendered gameplay screenshot. Actual cast sheet renders runtime GLBs. Regional human models reuse weighted base anatomy and authored animations with new color/accessory geometry; the camel is a smooth-part, skin-weighted new model, not a hand-sculpted final character. Pink architecture and stall kit are programmatically authored Three.js models.

## Implementation and QA
- Runtime assets: game/assets/characters/v15
- Authored building/prop kit: game/src/v15/pink-city.js
- Authoring scripts: tools/character-authoring/pink_city_v15.py, camel_v15.py, render_pink_v15.py.
- Runtime cast sheet and concept boards: media/art-review/v15.
- npm test: 83/83 passing, including actual GLB parse, scene graph, red marker projection, both routes six completed deliveries, no delivery slowdown, clock expiration, thin-paper bound, stationary camel clearance, lighting endpoints. Fixed-step scripted run Dilli 60.47 s and Pink City 60.48 s; both six deliveries; one hard hit and four perfect deliveries per route in scripted policy.
- npm run build: success. Vite warns about the JS bundle size. Render validation in CPU/Three scene graph; full native WebGL/mobile performance, screenshot comparison, final texture and animation polish require device QA. Local Chromium executable missing; no 60-fps or AAA-quality claim.
