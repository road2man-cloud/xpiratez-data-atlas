# F11 V63 — source-guided leg curvature and paired surface depth

Input 1: **published V62 GLB (2,062 triangles)**, not a fresh 516k-triangle remesh.
Input 2: published V60 GLB for high-resolution surface guidance.
Input 3: published V62 sculpt report for attached patch vertex order.

## Changes produced in the actual model

- The paired nipple/hood/labial patches keep their original triangle boundaries, but their **interior ring and tip depths** are gently harmonized left-to-right (maximum 9 mm at a tip), with matching pigment blending. This addresses the V62 right/left upper labial depth discrepancy without constructing a bridge across the original center opening.
- Add up to 18 **connected triangle centroid refinements** on the calves and thighs (max 36 additional triangles, resulting in at most 2,098 whole-model triangles). New vertices are displaced in their low-poly face normal directions towards nearby V60 surface positions with displacement caps (≤6.5 mm), rather than inventing a shape from a smooth sphere.
- Each added leg vertex gets interpolated UV, color, normal and normalized top-four 63-rig skin influences. Existing triangle boundary indices and source mesh structure are retained. No new floating primitive; no UV islands are invented.
- For each adjusted patch and leg site, compute actual generated coordinates, normal adjustment, source guidance residual, and provenance hashes.

**The original 320×200 F11 sprite remains the silhouette reference.** This version improves low-poly actual mesh geometry; it is not an exact 3D reconstruction of a single sprite image, and S2-native animation is not yet validated. For direct 3D preview use the published V63 front/oblique/chest/pelvis renders once GitHub Actions finishes.

The compiled entire character, *not only the body*, must have ≤2,100 triangles. The 63-bone skeleton and all six mesh primitives must survive compression.
