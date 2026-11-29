# F11 V64 — Relative anatomy relief + low-poly leg outline

## New geometry, not merely a validation pass

Source: published V63 F11 GLB (2,098 triangles), V62 model and V62 anatomical-patch placements, with high-density V60 as leg-outline geometry guidance.

V63 applied equal-and-opposite world-Y shifts to pairs of anatomical tips. Because the actual source mesh has significantly different underlying left/right body depths near the upper labial pair, this could push a relief tip behind its *own* base face, despite making the absolute tip Y values closer. V64 replaces the misleading objective (matching absolute depth) with a local one: each tip's projection relative to its independently measured V62 base surface is restored to a modest positive relief. Intermediate rings follow the same local base and the original triangle outer boundaries are untouched.

V64 also moves existing extreme leg silhouette vertices towards corresponding heights' **V60 high-resolution x-extents**, subject to tight displacement clamps, band filters and per-face winding/area safety. No polygons, mesh primitives, skeleton joints, or UVs are added. The output retains the exact V63 face count (2,098) and all 63 joints. The original central opening remains without a bridging primitive.

The 320×200 F11 game sprite remains the target visual silhouette; the V60-to-V63 outline comparison serves only as reference. Actual S2 game animation and sprite alignment still require in-game checking. The published CPU captures use a static bind pose and are not screenshots from S2.
