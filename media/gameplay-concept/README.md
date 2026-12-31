# खबरवाला (Khabarwala) — Mobile gameplay concept footage

**48 seconds · 720 × 1280 portrait · 24 fps · original instrumental soundtrack**

[Watch the mobile-optimized repository video](Khabarwala_Mobile_Gameplay_Concept_Web.mp4). The refreshed showcase uses the new Hindi title, bilingual wordmark, reward trophy, confetti and original victory fanfare.

This scripted visual prototype demonstrates the interaction model and HUD described in the v1.2 game design and UI Screen Book. It is **not a recording of an implemented game** or an engine selection. The original hero illustration is used on the home screen; the moving street scene, courier, obstacles and UI are original procedural perspective artwork. The abbreviated demonstration route brings several hazard families together for illustration; actual districts and their routes remain subject to the approved GDD.

## Sequence

| Video time | Demonstration |
|---|---|
| 0:00–0:03 | Bilingual title, one-click landing screen and Play action |
| 0:03–0:09 | Automatic forward ride, lane shifts, first newspaper delivery |
| 0:09–0:14 | Perfect and regular deliveries, cones and puddles |
| 0:14–0:19 | Moving produce cart, parked auto-rickshaw and safe gaps |
| 0:19–0:23 | Signal-controlled pedestrian crossing, automatic stop and resume |
| 0:23–0:28 | Narrow gate, merging and missed delivery / streak reset |
| 0:28–0:32 | Hard obstacle contact, automatic recovery and stability indicator |
| 0:32–0:38 | Fragile cargo auto-slow, wet cobbles and priority drop |
| 0:38–0:43 | Scooter avoidance, retry the missed stop and complete 6/6 |
| 0:43–0:48 | Completion trophy, score breakdown, 21 coins, 120 base XP, original fanfare and Play Again |

### Reproduction

Install Pillow and FFmpeg, then from the repository root run:

```sh
python tools/gameplay_concept/build_wordmark.py
sh tools/gameplay_concept/mix_soundtrack.sh
python tools/gameplay_concept/render_gameplay.py --audio media/gameplay-concept/Khabarwala_Showcase_Soundtrack.m4a
```

The renderer is deliberately engine-independent. It uses original artwork from `generated_images/`, bundled fonts, a deterministic timeline, and procedural perspective geometry. The original ride instrumental and victory fanfare (4.8 seconds) are stored as separate compressed production audio sources. The mixed soundtrack fades ride music and starts the victory fanfare at 43.25 seconds. The abbreviated six-stop route has no calibrated medal threshold, so the trophy is a completion celebration rather than a gold medal award. No third-party music or existing-game assets are used.
