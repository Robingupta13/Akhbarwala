# Iteration 06 — Art direction concepts (not implemented)

Base: v0.5.0, commit a70e21c. Review: [art direction review](../../../docs/iterations/06_art_direction_review.md).

- `01_four_palette_gameplay_moods.png` — four alternative mood mockups using the same intended street composition. The colors are approximate; the spec lists design hex values.
- `02_courier_and_vendor_cart_design.png` — visual design target for the original postal-inspired courier and utility roadster, plus four distinct Indian market cart structures.
- `03_delivery_and_hazard_storyboard.png` — six-shot concept storyboard (spot, align, throw, delivered, dog crossing, cow crossing).
- `04_animal_gait_visual_reference.png` — shape, pose and anatomy direction; not a mechanically correct gait chart. Dog uses a **two-beat diagonal trot** (FL+HR, FR+HL), and cow uses a **four-beat walk** (example LH, LF, RH, RF). The generated label '4-contact' for dog indicates four feet, not four simultaneous or sequential beats; discard it for animation timing.

All four images are generated concept illustrations, not captures of the playable runtime or final game-ready assets. The storyboard has minor caption inconsistencies (the target shown is on the right, so align right; the illustrated throw uses the right arm with left hand on handlebar). In implementation, derive actual left/right cues from recipient position and keep the opposite hand attached to the handlebar. Restrict the delivery ring to the curb and scale pin to screen-space limits. Preserve the approved bilingual wordmark instead of the illustrative storyboard title. The concept-only pass makes no change to the runnable game or external repository.
