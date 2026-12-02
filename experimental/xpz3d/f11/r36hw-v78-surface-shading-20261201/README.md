# F11 V78 — surface shading and topology repair

Derived from V77 (`41e5041247be4cc0523926986ffa0b566bf07ebe`). Removed two opposing duplicate faces and repaired the four-face edge without changing existing boundary edges. Local authored-normal corrections on 31 vertices and shared wrist normals preserved. Hand/neck roughness matched to body. All vertex positions, UVs, skinning, textures and eye data preserved. 2098 triangles, 1116 stored vertices, 63 joints, zero embedded animation.

Reproduce: `node source/build.cjs V77.glb output/R36HW_F11_V78_SURFACE_SHADING_2098.glb`.

Six negative face-corner normal dot products remain in the body (two below -0.25). The face mean normal dot decreased slightly despite eliminating negative corners. The orphan body vertex and previous unused data are retained for later compaction. No native S2 render or import tested. See reports/build.json for full metrics.

## Shared F11 head component

`output/F11_SHARED_HEAD_V78.glb` is the canonical reusable face, hair, and eye component for compatible clothed F11 character variants. It retains the original 63-joint rig, skin weights, inverse bind matrices, UVs and textures. It contains no body geometry and no animations. Reuse the original skeleton when assembling variants rather than importing duplicate armatures.

Reproduce from this directory:

```sh
node source/extract-shared-head.cjs output/R36HW_F11_V78_SURFACE_SHADING_2098.glb output/F11_SHARED_HEAD_V78.glb reports/shared-head.json
```

190 triangles, 146 stored vertices, 96,508 bytes. See `reports/shared-head.json`. The extracted buffer view bytes were compared to the source; native S2 import, visual render and sprite matching remain untested.

## Sprite-reference shared head palette

`output/F11_SHARED_HEAD_V78_SPRITE_PALETTE.glb` is a material-only, standalone head variant for clothed F11 characters. It uses measured face and eye colors from the supplied sprite head; green hair and all binary mesh/rig/texture data are unchanged. See `reports/head-palette-profile.json` for sampling masks and `reports/head-palette-build.json` for results. The two-pixel eye sample is tentative. Visual match and S2 import are untested.

```sh
node source/apply-head-palette.cjs output/F11_SHARED_HEAD_V78.glb reports/head-palette-profile.json output/F11_SHARED_HEAD_V78_SPRITE_PALETTE.glb reports/head-palette-build.json
```

## Shared-head clothed full character assembly

`output/F11_V25_V78_CLOTHED.glb` assembles the canonical sprite-palette head with the existing V25 opaque athletic-wear body. The original V25 skeleton is retained as the single rig. The head uses only the Head joint; its joint index, ancestor transforms, inverse bind matrix and mesh transform are identical between the sources. No limb pose or geometry is altered. The garment is opaque slate blue to distinguish it from skin; existing normal texture is retained. Exposed skin material uses the canonical head palette. Only referenced source buffer views are copied, byte-for-byte. No animations are embedded.

Reproduce from this directory:

```sh
node source/assemble-clothed-f11.cjs ../r36hw-athletic-v25-smooth-center-20261129/output/R36HW_F11_ATHLETIC_SUIT_V25_SMOOTH_CENTER.glb output/F11_SHARED_HEAD_V78_SPRITE_PALETTE.glb output/F11_V25_V78_CLOTHED.glb reports/clothed-assembly.json
```

2,448 triangles, 1,719 stored vertices, 63 joints, one skin, 410,696 bytes. This is a clothed full-character variant, not a nude model. V35/V38 files exceed the connector's accessible binary size. The 2,100-triangle budget is not yet met, neck seam has not been welded, and native rendering/S2 import remain untested. See `reports/clothed-assembly.json`.

## Sprite-aligned clothed pose (preferred visual refinement)

`output/F11_V25_V78_SPRITE_POSE_CLOTHED.glb` refines the existing assembled character against the supplied `body500_F11_pir.gif` foreground silhouette. It retains opaque training wear, uses a muted olive textile instead of blue, and fits bilateral limb rotations by actual CPU skinning and orthographic triangle rasterization. All geometry, skin weights, inverse bind matrices and embedded texture bytes are unchanged. No animation is embedded. This is a posed clothed variant, not a re-bound rest mesh or a native S2-validated asset.

The reference has 2,650 foreground pixels and is 60 by 107 pixels. At equal normalized height, silhouette IoU improves from 34.16% to 63.39%, and model width from 94 to 68 pixels. The score is an outline comparison, not visual identity or full texture agreement. A 2,100-triangle target remains unmet; visual fidelity takes priority. `reports/sprite-pose-comparison.svg` shows CPU-skinned material-ID masks, not a game render. The original assembly is preserved.

```sh
node source/fit-sprite-pose.cjs output/F11_V25_V78_CLOTHED.glb reports/sprite-silhouette-profile.json output/F11_V25_V78_SPRITE_POSE_CLOTHED.glb reports/sprite-pose-fit.json reports/sprite-pose-comparison.svg
```

## Shared head sprite hair refinement

`output/F11_SHARED_HEAD_V78_SPRITE_HAIR.glb` refines all 44 existing hair vertices and associated normals against the supplied GIF head crop. Face and eye geometry, original rig, UVs, textures, indices and other binary data remain unchanged. Head outline IoU increases from 69.10% to 88.05%; hair material mask IoU from 47.89% to 73.18%. Face mask IoU decreases slightly from 73.74% to 73.47%. These are front orthographic material-ID comparisons, not textured renders or native S2 acceptance. The prior clothed full-character assembly is a separate asset, not a completed NUDIST model.

```sh
node source/refine-sprite-hair.cjs output/F11_SHARED_HEAD_V78_SPRITE_PALETTE.glb reports/sprite-head-profile.json output/F11_SHARED_HEAD_V78_SPRITE_HAIR.glb reports/sprite-hair-refinement.json reports/sprite-hair-comparison.svg
```

## Preferred shared head: local sprite hair contour

`output/F11_SHARED_HEAD_V78_SPRITE_HAIR_CONTOUR.glb` directly refines 14 hair vertices from SPRITE_HAIR, retaining 190 triangles, 146 stored vertices, 63 joints, all non-hair binary data, topology and UV seam coincidence. Front material-mask IoU: outline 88.05% → 94.90%, hair 73.18% → 86.76%, face 73.47% → 84.27%. At 2x sampling the corresponding final values are 93.36%, 84.81%, 83.29%. Baked vertex positions and normals are recorded in `reports/sprite-hair-contour-vertices.json`; metrics and comparison are in `reports/sprite-hair-contour.json` and `reports/sprite-hair-contour.svg`. This supersedes SPRITE_HAIR for head-only visual refinement, not the full character. Native S2 and textured visual quality remain untested. No new production script was added.

## Shared head sprite face atlas

`output/F11_SHARED_HEAD_V78_SPRITE_FACE_ATLAS.glb` extends the previous hair contour asset with a 128x128 face atlas derived from 85 non-green pixels of the supplied sprite head crop. All 127 face triangles and original positions, normals, joint weights and colors are retained; UV chart splits increase face stored vertices from 82 to 101. 94 front triangles receive the projected atlas and 33 side/rear triangles receive neutral color. Hair, eyes and rig remain unchanged. Total: 190 triangles, 165 stored vertices, 63 joints, 156444 bytes. The source sprite samples, baked UVs, texture and CPU preview are under `reports/sprite-face-atlas*`. This is a head component only; preview uses flat hair/eye colors and no native lighting. Side/rear appearance, UV seams under lighting, and native S2 import remain untested. No additional production script was added.

## Preferred shared head: sprite eye refinement

`output/F11_SHARED_HEAD_V78_SPRITE_EYES.glb` extends SPRITE_FACE_ATLAS by adjusting the 20 existing eye vertices, normals and UVs, and embedding a 64x32 dark eye atlas. The previous hair, face texture, non-eye binary data, topology and 63-joint rig are retained. Eye mask IoU against the two archived sprite eye pixels improves from 10.63% to 63.91%; iris-only IoU from 1.98% to 36.16%, using a depth-tested front projection at 12x sampling. These limited two-pixel targets do not establish overall visual accuracy. Side-view eyelid intersection and native S2 import remain untested; sclera shading is an artistic estimate. 190 triangles, 165 vertices, 63 joints, 163340 bytes. Baked edits, atlas, report and material-mask preview are under `reports/sprite-eyes*`. No new production script. This is a head component, not a full character.

## Preferred shared head: compact sprite asset

`output/F11_SHARED_HEAD_V78_SPRITE_COMPACT.glb` repacks the SPRITE_EYES asset with only its referenced accessors, textures and buffer views. All retained binary data is copied byte-for-byte. 190 triangles, 165 vertices, 63 joints, three active textures. Size: 163340 → 143108 bytes (20232 bytes saved). This replaces SPRITE_EYES as the preferred compact head component while preserving the previous asset. No additional production script. Native S2 import and rendered appearance have not been tested. See `reports/shared-head-compact.json`.

## Preferred shared head: lossless sprite asset

`output/F11_SHARED_HEAD_V78_SPRITE_LOSSLESS.glb` retains the compact head geometry, rig, UVs, material settings and hair image. Only the two formerly uncompressed face/eye PNG IDAT streams are losslessly recompressed using fixed-Huffman LZ77; decompressed scanlines were compared byte-for-byte with the original. Face PNG 49,348 → 6,321 bytes; eye PNG 6,244 → 1,266 bytes. GLB 143,108 → 95,316 bytes (33.40% smaller). 190 triangles, 165 vertices and 63 joints remain. Earlier files are preserved. This is the preferred lightweight shared head, not a full NUDIST character. Actual renderer and S2 import remain untested. See `reports/shared-head-lossless.json`. No new production script was added.

## Preferred shared head: sprite-derived hair atlas

`output/F11_SHARED_HEAD_V78_SPRITE_HAIR_ATLAS.glb` retains the lossless head geometry and rig, face and eye resources while replacing the previous repeated-strand hair atlas with a 128x64 texture using 196 green pixels sampled from the original sprite head crop. 32 front-facing visible hair triangles use projected source-color interpolation; the remaining 19 hair triangles use an estimated rear strand chart. Hair UV seams are split without changing triangle geometry, increasing stored vertices from 165 to 177; triangles and joints remain 190 and 63. The previous model is preserved. The source rear appearance is not available; visual rendering and native S2 import have not been tested. This is the preferred head-only candidate, not a full character. See `reports/sprite-hair-atlas.json`, `reports/sprite-hair-atlas-uv.json` and `reports/sprite-hair-atlas.png`. No additional production script.

## Shared head: volumetric hair lock candidate

`output/F11_SHARED_HEAD_V78_SPRITE_LOCK_VOLUME.glb` extends the sprite hair atlas model by adding tapered back and edge geometry to the three previously planar disconnected hair locks. Original front vertex positions, skin weights, all texture bytes and non-hair buffers are retained. Each added lock shell has 12 triangles and is closed after positional welding; the full head is not claimed watertight. Total 220 triangles, 237 stored vertices, 63 joints, 71,276 bytes. The thickness is an artistic estimate; cap overlap, actual rendering and native S2 import remain untested. This is a head-only geometry candidate; the prior HAIR_ATLAS asset remains the lower-poly fallback. See `reports/sprite-hair-lock-volume.json`. No new production script.

## Shared head: rigged neck adapter candidate

`output/F11_SHARED_HEAD_V78_SPRITE_NECK_ADAPTER.glb` adds 40 triangles and 33 stored vertices using the V25 neck end rings, tapered middle ring and upper cap. 260 triangles, 270 vertices, 63 joints, 74,324 bytes. Existing head binary preserved. Eight intentional lower boundary edges; zero nonmanifold or inconsistent winding edges in adapter. Neck/Head weights: lower 100/0, middle 65/35, upper 0/100. Separate adapter, not welded to face. Remove old neck before assembly. Rendering and S2 untested. See `reports/shared-head-neck-adapter.json`. No new production script.

## Unified sprite clothed candidate

`output/F11_V25_V78_UNIFIED_SPRITE_CLOTHED.glb` replaces the older head and 32-triangle neck in the sprite-pose clothed model with the current 260-triangle shared head and rigged neck adapter. Retains opaque olive training wear, original cloth geometry, textile normal map and posed 63-joint skeleton. The active head and neck inverse bind matrices match numerically (maximum difference zero). The source head binary prefix is preserved; unused old skin vertices are removed. Total 2,486 triangles, 1,659 stored vertices, 383,200 bytes, 7 primitives, 4 embedded images. This is the preferred clothed integration candidate, not a completed NUDIST model. Head/neck welding, collar fit under animation, 2,100-triangle target and S2 import remain unresolved. See `reports/unified-sprite-clothed.json`. No new production script.

## Unified clothed candidate: fitted collar seam

`output/F11_V25_V78_UNIFIED_COLLAR_FIT_CLOTHED.glb` replaces the previous eight-sided lower neck with a 16-vertex ring derived exactly from the existing opaque olive garment neckline. The 16 paired boundary edges coincide and have opposite winding after positional welding; collar and neck use 100% Neck weights at the interface. Intermediate eight-vertex ring uses 65% Neck / 35% Head; original upper ring and 100% Head weights are retained. 48 neck triangles, 41 neck stored vertices; whole asset 2,494 triangles, 1,667 stored vertices, 63 joints, 383,636 bytes. All 48 non-neck buffer views are unchanged. Neck and garment are separate material primitives; the head/neck interface is still overlapping, not welded. Actual rendering and S2 import untested. This is the preferred clothed integration candidate for collar fit; previous assets remain intact. See `reports/unified-collar-fit-clothed.json`. No new production script.

## Unified clothed candidate: jaw-to-neck surface connection

`output/F11_V25_V78_UNIFIED_JAW_NECK_CLOTHED.glb` replaces the overlapping capped neck with an open surface connected to a five-edge patch cut from the actual underside of the head. Three underside face triangles and the former neck cap are removed, and a new 37-triangle neck bridges the preserved 16-edge garment collar to the five-edge jaw interface. Both interfaces have matching positions, opposite boundary winding and matching skin weights; seven stored face normals at the jaw seam are updated to match the neck. All face positions and 46 unrelated buffer views remain unchanged. Total 2,480 triangles, 1,655 stored vertices, 63 joints, 382,976 bytes. Material primitives remain separate (not index-welded); global self-intersections, material transition, actual animation and S2 import are untested. Preferred clothed geometry candidate; previous variants retained. See `reports/unified-jaw-neck-clothed.json`. No new production script.

## Unified clothed candidate: shared skin atlas

`output/F11_V25_V78_UNIFIED_SKIN_ATLAS_CLOTHED.glb` combines the face, neck and existing exposed skin into one 241-triangle textured primitive with one skin material. The original 128x128 face pixels are preserved exactly in the left half of a 256x128 atlas; the new neck chart samples the five existing jaw boundary edges and blends toward the established skin palette. Exposed skin preserves its former material factor via vertex colors over a white atlas patch. Five primitives/materials replace seven; the model retains 2,480 triangles, 1,658 stored vertices, 63 joints, and all opaque clothing. File size is 380,436 bytes; 33 other referenced buffer views are copied byte-for-byte, with obsolete buffers omitted. The atlas is losslessly decoded and compared; 75 interior jaw-edge sample positions have linear RGB RMSE 0.000699 and maximum channel error 0.002712. This excludes endpoints and is not a rendering test. UV seam vertices remain split; inherited face material is double-sided. The 2,100-triangle target, rendered material transitions, animations and S2 import are untested or unresolved. Preferred clothed material-unification candidate; previous geometry variants remain available. See `reports/unified-skin-atlas-clothed.json`. No new production script.

## Unified clothed candidate: 2,100-triangle LOD

`output/F11_V25_V78_UNIFIED_LOD2100_CLOTHED.glb` meets the established 2,100-triangle target. Only the opaque garment is simplified: 190 constrained internal edge collapses reduce 2,146 garment triangles to 1,766. All 520 stored seam/boundary vertices, 520 original raw boundary edges and 24 positional-welded boundary edges are retained; no nonmanifold edges, inconsistent winding or duplicate faces are introduced. Total 2,100 triangles, 1,468 stored vertices, 63 joints, 361,452 bytes. All 33 other buffer views (including skin atlas, head, neck, skeleton and textures) are byte-identical. The unskinned garment's 256-pixel-high orthographic silhouette IoU is 99.81% front and 99.94% side versus the previous variant. Maximum retained-cluster positional displacement is 0.028964 model units, and maximum surviving triangle normal deviation is 19.46 degrees. This is not a textured or animated render; actual deformation, clipping and S2 import remain untested. Preferred low-poly clothed candidate; the 2,480-triangle source remains available as the higher-detail fallback. See `reports/unified-lod2100-clothed.json`. No new production script.

## Unified clothed candidate: shared-rig motion clips

`output/F11_V25_V78_UNIFIED_LOD2100_MOTION_CLOTHED.glb` extends the 2,100-triangle static integration candidate with three authored glTF animation clips on its existing 63-joint hierarchy: `F11_IDLE_LOOP` (3.2 s, 10 channels), `F11_LOOK_AROUND_LOOP` (4.0 s, 4 channels), and `F11_WALK_IN_PLACE_LOOP` (1.2 s, 20 channels). The complete original binary buffer prefix, accessors, static node pose, mesh and textures are retained. 34 animation channels and 37 appended accessors/buffer views, with equal first and last keyframes and maximum quaternion norm error below 3e-8. Total 381,664 bytes, 2,100 triangles and 1,468 vertices. The walk is a prototype without IK or foot-ground locking; textured playback, clipping and native S2 import remain untested. Static and higher-detail variants are preserved. See `reports/unified-lod2100-motion-clothed.json`. No new production script.

## Preferred static clothed LOD2100: shared color atlas

`output/F11_V25_V78_UNIFIED_LOD2100_COLOR_ATLAS_CLOTHED.glb` is a static-only refinement of the 2,100-triangle model, not the motion variant. Combines skin and hair into one material/primitive and the two eye primitives into another; keeps eye roughness 0.93 distinct from skin/hair roughness 0.90, and preserves the separate opaque garment material and its original normal map. Three original color images are packed losslessly into one 256x256 atlas with replicated chart borders and remapped UVs. All 43,008 original source pixels are unchanged; 2,338 CPU bilinear sampling positions across triangles have maximum linear RGB channel error 8.48e-8. Geometry, skin weights, original vertex attributes other than UVs, triangle topology and 63-joint rig are preserved. Five primitives/materials become three, four textures become two, four identical samplers become one. 339,028 bytes, 2,100 triangles, 1,468 vertices, no animation. The original cloth and rig buffer views remain byte-identical. Native rendering, sampler overrides/mipmaps and S2 import remain untested. This is the preferred static integration candidate; previous static and motion assets are retained. See `reports/unified-lod2100-color-atlas-clothed.json`. No production script added.

## Static LOD2100: compact shared head and exact roughness

`output/F11_V25_V78_UNIFIED_LOD2100_COMPACT_HEAD_CLOTHED.glb` combines skin, hair and eyes into one shared head primitive and one PBR material, leaving the opaque garment separate. An added 938-byte RGB roughness map (128x128) preserves the original roughness values exactly: factor 0.95625 multiplied by green 240/255 or 248/255 yields 0.90 or 0.93. All 334 head triangle UV bounding boxes have the expected constant texels across their bilinear sampling support; 2,338 sample positions agree to numerical precision. All 5,872 stored joint indices are converted from unsigned short to unsigned byte without changing values. Original geometry, UVs, weights, color atlas, garment normal map and 63-joint hierarchy remain unchanged. Total 2,100 triangles, 1,468 stored vertices, two primitives/materials, three textures and 332,804 bytes. Static only; no animation changes. The new roughness lookup trades one additional texture for one fewer material/primitive; actual rendering and performance, S2 import, and engine sampler overrides remain untested. Previous color-atlas static asset remains the compatibility fallback. See `reports/unified-lod2100-compact-head-clothed.json`. No production script added.

## Static LOD2100: lossless normal-map packing

`output/F11_V25_V78_UNIFIED_LOD2100_LOSSLESS_PACK_CLOTHED.glb` retains the compact two-material static asset and replaces only its garment normal PNG with an exact indexed-color encoding. The 512x512 source uses 47 unique RGB triples; the 8-bit palette PNG is 34,482 bytes instead of 167,703 bytes. All 262,144 decoded RGB pixels match exactly; the other 18 buffer views are byte-identical. The entire asset is 199,584 bytes (previously 332,804), with the same 2,100 triangles, 1,468 stored vertices, 63 joints, two materials, three textures and no animations. Float vertex colors were retained rather than quantized because lossless normalized-integer conversion was not possible. Actual S2 indexed-PNG decoding and runtime performance remain untested; keep the preceding RGB asset as an import fallback. Preferred compact static candidate where indexed PNG is supported. See `reports/unified-lod2100-lossless-pack-clothed.json`. No production script added.

## Static LOD2100: sculpted hair-lock relief

`output/F11_V25_V78_UNIFIED_LOD2100_HAIR_RELIEF_CLOTHED.glb` refines the three previously volumetric hair locks by subdividing each two-triangle outer patch into a four-triangle fan and adding depth relief (0.008, 0.009, 0.007 model units) at the former diagonal midpoint. All existing head vertex positions, the original patch boundaries, the rig, and the three texture images are preserved. New outer normals are computed from the new surfaces. Hair adds six triangles; three constrained garment edge collapses with identical endpoint skin weights remove six triangles and preserve garment boundaries. The asset remains 2,100 triangles, 1,468 stored vertices, two materials, 63 joints, no animation, and 199,532 bytes. The old and new hair-front and garment-front/side orthographic triangle-union masks match exactly at the tested resolutions; this is not a textured or occlusion-aware render. Relief depth is an artistic estimate; actual cap intersection, visual quality, and S2 import remain untested. Previous lossless-pack asset retained as fallback. See `reports/unified-lod2100-hair-relief-clothed.json`. No production script added.

## Static LOD2100: facial depth relief

`output/F11_V25_V78_UNIFIED_LOD2100_FACE_RELIEF_CLOTHED.glb` improves the nose, cheekbones and lower-face depth of the hair-relief static candidate. Eleven face vertex Y coordinates change; all X/Z positions, eye and jaw-seam geometry, indices, UVs, weights, textures, and rig are retained. Twenty-seven local face normals are rotated using the geometric-normal change. The first depth proposal introduced a proper crossing pair and was rejected; the 80% alternative introduces no new crossing pairs in the affected-face versus nonadjacent-head test (23 existing pairs before, 21 after). The clipped front depth/class projection at 800 pixels/model unit preserves foreground IoU 1.0 and all 425 visible eye pixels; face and hair IoU are 0.998586 and 0.999456. Existing crossings remain; neither global intersection-freedom nor original-sprite equivalence is claimed. The side depth is artistic estimation and textured rendering/native S2 import are untested. 2,100 triangles, 1,468 stored vertices, 63 joints, two materials, no animations, 199,532 bytes. See `reports/unified-lod2100-face-relief-clothed.json`. Previous variant retained. No production script added.

## Static LOD2100: internal mouth clearance

`output/F11_V25_V78_UNIFIED_LOD2100_INTERNAL_CLEARANCE_CLOTHED.glb` translates only the 13 stored vertices (59-71) of the separate internal mouth cavity by +0.03 model units along the depth axis. This removes all 23 detected proper crossing pairs between the cavity and mouth detail shell, reducing the detected nonadjacent crossing pairs in the 340-triangle head/skin primitive from 112 to 89 with no new pairs. Eye-socket modifications were not accepted under the visibility and intersection constraints. Five unskinned orthographic depth projections (0, +/-45, +/-90 degrees, 900 pixels/model unit) show identical visible triangle IDs, foreground and eye coverage. All 18 other buffer views are unchanged, including normals, UVs, indices, weights, textures and rig. Total 2,100 triangles, 1,468 stored vertices, 63 joints, two materials, no animations, 199,548 bytes. Intersection tests exclude coplanar/boundary contacts and shared-position triangle pairs; 89 detected crossing pairs remain, including hair and eye-socket overlaps. Actual rendering and native S2 import are untested. Previous static asset retained. See `reports/unified-lod2100-internal-clearance-clothed.json`. No production script added.

## Static LOD2100: localized hair clearance

`output/F11_V25_V78_UNIFIED_LOD2100_HAIR_CLEARANCE_CLOTHED.glb` repositions three coincident-position hair vertex groups (seven stored vertices), each by approximately 0.004 model units, and updates 24 normals. Ten hair/hair and four outer-face/hair proper crossing pairs are removed; detected head/skin crossings decrease from 89 to 75, with no new pairs in the same test. All non-hair positions, topology, UVs, weights, textures, and rig remain unchanged. Six unskinned orthographic depth/class projections (0, +/-45, +/-90, 180 degrees, 900 pixels/model unit) preserve all eye coverage; front and rear silhouettes are unchanged, minimum foreground IoU 0.999227. Visible triangle IDs differ; at +90 degrees the maximum hair depth change is 0.087689 model units, so actual side render quality is unverified. This is local clearance, not a Boolean union or a watertight weld. The remaining 75 detected pairs, textured rendering, and S2 import are unresolved. 2,100 triangles, 1,468 stored vertices, 63 joints, two materials, no animations, 199,540 bytes. Previous model retained. See `reports/unified-lod2100-hair-clearance-clothed.json`. No production script added.

## Static LOD2100: exact hair vertex welding

`output/F11_V25_V78_UNIFIED_LOD2100_HAIR_TOPOLOGY_CLOTHED.glb` unifies two fully identical hair vertex pairs (183->180 and 185->182), actually sharing their indices while retaining every vertex attribute and all triangle positions. Head storage decreases from 318 to 316 vertices, total stored vertices from 1,468 to 1,466, raw indexed boundary edges from 230 to 228; positional-welded boundaries remain 78, including nine hair boundaries. All 126 sampled unskinned orthographic depth/class projections at 800 pixels/model unit are identical, with zero depth difference and unchanged triangle visibility. Six candidate diagonal changes were considered but none reduced proper crossings without introducing a new pair. The 75 detected proper crossing pairs remain; this is exact welding, not a Boolean union. Three interior triangles were identified as invisible in an 86-view scan, but no trim asset was adopted; a subsequent binary retrieval failed with a UTF-8 decoding error. 2,100 triangles, 1,466 stored vertices, 63 joints, two materials, no animations, 199,400 bytes. Previous variant retained. Native S2 and textured rendering remain untested. See `reports/unified-lod2100-hair-topology-clothed.json`. No production script added.

## Static LOD2100: experimental hidden hair interior trim

`output/F11_V25_V78_UNIFIED_LOD2100_HAIR_INTERIOR_TRIM_CLOTHED.glb` removes hair triangle 310 (source stored vertices 257/258/259) and compacts one orphan vertex from the exact-weld static model. It was not visible in 266 sampled orthographic views at 1,000 pixels/model unit; 38 additional before/after projections at 1,200 pixels/model unit show no visible triangle ID changes. Of the other two candidate faces, 311 was visible in 16 sampled pixels and 323 did not participate in a detected proper crossing; both are retained. One proper crossing pair (277/310) is removed, reducing head crossings from 75 to 74. Positional boundary edges increase from 78 to 81, with no nonmanifold edges. 2,099 triangles, 1,465 stored vertices, 63 joints, two materials, three textures, no animation, 199,340 bytes. All retained vertex attributes, textures, garment, and rig remain unchanged. This is an experimental trim, not a watertight union; retain `F11_V25_V78_UNIFIED_LOD2100_HAIR_TOPOLOGY_CLOTHED.glb` as the conservative preferred model until actual rendering and S2 import are checked. See `reports/unified-lod2100-hair-interior-trim-clothed.json`. No production script added.
