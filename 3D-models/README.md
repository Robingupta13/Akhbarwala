# 3D Models & Material Assets

Versioned archive of the **actual** authored game models: 26 GLB exports, one editable Blender master, material masks, texture maps and manifests. Earlier iterations are kept intact. These folders reference the same Git objects as the canonical runtime assets; they are not concept images or newly generated placeholder models.

## Current build (v0.16 Pink City)

- [v16 runtime camel and twelve regional cast models, source and rendered evidence](v16/README.md)
- [v15](v15/README.md) — prior Pink City and buffalo revisions.

## Retained v0.13 Living Streets assets

| Asset | Model | Associated files / evidence |
|---|---|---|
| Courier | [courier.glb](v13/hero/courier.glb) | [2K albedo](v13/hero/courier_albedo_2048.png), [1K packed finish](v13/hero/courier_finish_1024.png), [manifest](v13/hero/manifest.partial.json), [cap study](../media/art-review/v13/courier_folded_cap_studio.jpg), [bicycle contact poses](../media/art-review/v13/bicycle_contact_poses.jpg) |
| Indian street dog | [dog.glb](v13/animals/dog.glb) | [Animal manifest](v13/animals/manifest.partial.json), [trot model render](../media/art-review/v13/animals_dog_trot.jpg) |
| Native cattle-inspired cow | [cow.glb](v13/animals/cow.glb) | [Grazing model render](../media/art-review/v13/animals_cow_graze.jpg), [standing model render](../media/art-review/v13/animals_cow_standing.jpg) |
| Supporting Indian cast (12 retained roles) | [v05 cast](v05/) | [v12 dedicated background masks](v12/background/finish-masks.json) |

## Previous model iterations

- [v05](v05/) — original 15-character rigged cast.
- [v06](v06/) — courier redesign.
- [v09](v09/) — refined courier.
- [v10](v10/) — dog and cow refinement.
- [v11](v11/) — material-masked courier, dog and cow.
- [v12](v12/) — courier unique UV paint, finish map and background masks.
- [v13](v13/) — re-authored hero cap and Indian animals, current build.
- [Editable Blender source master](editable-source/v05/Khabarwala_v0.5_Rigged_Cast.blend) — original v0.5 rigged cast.
- [Full model inventory with blob SHA and byte size](asset-manifest.csv) — identify every binary and its canonical location.

## Procedural 3D objects

The roadster bicycle, autos, scooters, street buildings, market carts, foliage and props are generated from original Three.js geometry. They are not standalone GLB files. See [bicycle](../game/src/v09/bicycle.js), [props](../game/src/v09/props.js), [street](../game/src/v09/street.js), [foliage](../game/src/v09/foliage.js), [character/vehicle geometry](../game/src/characters.js) and [material implementation](../game/src/v09/materials.js). [Character authoring](../tools/character-authoring/) and [material authoring](../tools/material-authoring/) contain the editable generation scripts.

## Source of truth

The game loads assets from [game/assets/characters](../game/assets/characters/), with version selection in [character-assets.js](../game/src/character-assets.js). The archive here mirrors those committed assets byte-for-byte for convenient direct downloads. It is not another runtime dependency; update both references when adding a model revision. No additional asset license is implied. See the root README for publication and licensing details.

[Iteration index](../docs/iterations/README.md) · [v0.13 audit](../docs/iterations/14_living_streets_v13.md) · [Art review renders](../media/art-review/v13/)
