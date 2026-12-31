# v0.5 actual runtime asset previews

Studio images were rendered from the exported GLBs used in the playable prototype, not generated concept art.

- [Main cast](01_main_character_lineup.png) — courier and six recipients
- [Courier and marigold aunty](02_courier_and_marigold_detail.png) — close detail
- [Supporting cast](03_supporting_cast.png) — pedestrians, dog and cow
- [Delivery diagnostic](04_runtime_delivery_diagnostic.png) — offline geometry/camera export of the game scene, not browser footage

Reproduce studio images from repository root:

```sh
for view in main detail support; do
  blender -b --python tools/character-authoring/render_cast.py -- game/assets/characters/v05 media/concept-art/iteration-05-skinned-cast "$view"
done
```

Driver rigs are in the editable master and runtime assets, not the current studio sheets.
