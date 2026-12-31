# खबरवाला (Khabarwala) — brand and celebration

![Official bilingual wordmark](../media/branding/Khabarwala_Wordmark.png)

## Identity

- Primary display title: **खबरवाला**. Latin transliteration: **Khabarwala**. Keep this spelling in home and splash screens, store-facing materials and all new documentation.
- The original title mark draws on neighborhood painted signboards: arched deep-teal plaque, marigold lettering and gold trim, with a small Roman subtitle. Use it at full opacity over a high-contrast area.
- Use the transparent PNG above, or regenerate it with `tools/gameplay_concept/build_wordmark.py`. Maintain the original aspect ratio and generous clear space; never distort or recolor the mark into a low-contrast palette.
- Eczar Bold (Devanagari headline), Barlow Condensed Bold (Latin display and numerals), DM Sans (readable controls/body). Font files and their SIL Open Font License notices are in `fonts/`. Shape Hindi with a Devanagari-capable layout engine; do not render the letters individually.

| Color | Value | Role |
|---|---|---|
| Marigold | `#FFCE5B` | Main title and Play/reward accents |
| Deep teal | `#0F4D56` | Wordmark and reward panels |
| Ink | `#172F3C` | Text, outlines and contrast |
| Cream | `#FFF4D6` | Secondary titles and content |
| Cyan | `#5AF4F2` | Ready-to-deliver state |
| Coral | `#FA745F` | Decorative ribbons and caution accents |

## Celebrations & awards

- Complete shift: prominent trophy, ribbons, warm gold highlight and short confetti celebration. Show completed deliveries, final score, earned coins and base/bonus XP. Name any earned bronze/silver/gold medal explicitly; do not represent every completion as gold.
- Play the [original 4.8-second victory fanfare](../media/gameplay-concept/Khabarwala_Victory_Fanfare.m4a) once after completion is committed. It is an original festive game cue; fade background ride music and avoid duplicating the sound on reload.
- Keep rewards deterministic according to the GDD; never add economy benefits solely because the celebration plays. A failed save offers recovery without rewarding twice.
- Mute and reduced-motion settings apply to fanfare and effects. Reduced motion uses the static badge; the reward and replay button remain available. An incomplete shift gets supportive feedback rather than a false award.
- Replay must be actionable as soon as result state commits. No forced wait, ad, purchase, share or animation gate.

The [mobile concept footage](../media/gameplay-concept/Khabarwala_Mobile_Gameplay_Concept_Web.mp4) demonstrates the new title and trophy sequence. The showcased sample has 6/6 deliveries, 2,180 points, 21 coins and 120 base XP; the six-stop demo has no calibrated medal threshold. The UI book independently illustrates a sample earned gold medal and 270 XP (120 base + 150 bonus). These are mockups, not an implementation.
